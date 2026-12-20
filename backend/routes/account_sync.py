"""Sincronização entre aparelhos do diário NutriScan e do planejador semanal.
Cada chave guarda o valor do aparelho mais recente (por chave, último registro vence)."""
import re
from datetime import datetime, timezone
from typing import Dict, List
from pymongo.errors import DuplicateKeyError
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field
from routes.authz import authenticated_user_id

router = APIRouter(prefix="/sync", tags=["sync"])
MAX_VALUE = 2_000_000
MAX_ITEMS = 60


def audio_scope(uid: str) -> str:
    import hashlib, hmac
    from routes.biblioteca import media_key
    return hmac.new(media_key(), uid.encode(), hashlib.sha256).hexdigest()[:32]


def allowed_key(key: str, uid: str) -> bool:
    from urllib.parse import quote
    u = re.escape(uid)
    encoded = re.escape(quote(uid, safe="-_.!~*'()"))
    if key.startswith('rp-audio-v1:'):
        return re.fullmatch(rf"rp-audio-v1:{audio_scope(uid)}:[a-z0-9-]{{1,40}}", key) is not None
    patterns = (
        rf"rp:v2:{encoded}:(?:nutriscan_history|nutriscan_today|receitas_favoritas|ponto_de_partida_v1|ultima_fase_celebrada_v1|cora_intro_v2)",
        rf"reprograme:planejamento-[a-z-]{{1,30}}:\d{{1,2}}:profile:{u}",
        rf"receitas_favoritas:profile:{u}",
        rf"reprograme:nutricao-guiada:v1:{u}:semana-\d{{1,2}}",
        rf"shopping_list_v7:{u}(?::week:\d{{1,2}})?",
    )
    return any(re.fullmatch(p, key) for p in patterns)


def merge_meals(incoming, stored):
    import json
    try:
        a = json.loads(incoming or "[]"); b = json.loads(stored or "[]")
    except (TypeError, ValueError):
        return None
    if not isinstance(a, list) or not isinstance(b, list):
        return None
    seen, out = set(), []
    for entry in a + b:
        ident = entry.get("id") if isinstance(entry, dict) and entry.get("id") is not None else json.dumps(entry, sort_keys=True)
        if ident in seen:
            continue
        seen.add(ident); out.append(entry)
    out.sort(key=lambda e: str((e.get("timestamp") or e.get("date") or "") if isinstance(e, dict) else ""), reverse=True)
    return json.dumps(out, ensure_ascii=False, separators=(",", ":"))


class SyncItem(BaseModel):
    key: str = Field(max_length=200)
    value: str | None = Field(None, max_length=MAX_VALUE)  # None = removido
    t: int = Field(gt=0)  # epoch ms do aparelho que alterou


class SyncPush(BaseModel):
    items: List[SyncItem] = Field(max_length=MAX_ITEMS)


@router.get("/state")
async def pull(request: Request, response: Response) -> Dict[str, list]:
    uid = authenticated_user_id(request)
    rows = await request.app.state.db.account_sync.find({"user_id": uid}, {"_id": 0, "key": 1, "value": 1, "t": 1}).to_list(500)
    response.headers["Cache-Control"] = "private, no-store"
    return {"items": rows}


@router.put("/state")
async def push(data: SyncPush, request: Request):
    uid = authenticated_user_id(request)
    db = request.app.state.db
    accepted = 0
    now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)
    for item in data.items:
        if not allowed_key(item.key, uid):
            raise HTTPException(400, "Chave não sincronizável.")
        if item.key.endswith(":cora_intro_v2") and item.value != "yes":
            raise HTTPException(400, "Apresentação inválida.")
        if item.key.endswith(":ultima_fase_celebrada_v1") and item.value not in ("3", "6", "9", "12"):
            raise HTTPException(400, "Fase inválida.")
    for item in data.items:
        if item.key.endswith(":ultima_fase_celebrada_v1"):
            # Atomic monotonic milestone; stale devices cannot replay an earlier phase.
            await db.account_sync.update_one({"_id": f"{uid}|{item.key}"}, [
                {"$set": {"user_id": uid, "key": item.key,
                          "value": {"$toString": {"$max": [{"$convert": {"input": "$value", "to": "int", "onError": 0, "onNull": 0}}, int(item.value)]}},
                          "t": {"$max": [{"$ifNull": ["$t", 0]}, now_ms]}}}
            ], upsert=True)
            accepted += 1
            continue
        t = min(item.t, now_ms + 60_000)  # relógio adiantado não "vence" para sempre
        if item.key.endswith((":nutriscan_history", ":nutriscan_today")):
            # Diário só recebe novas refeições: junta os aparelhos por id em vez de sobrescrever.
            current = await db.account_sync.find_one({"_id": f"{uid}|{item.key}"}, {"value": 1, "t": 1})
            merged = merge_meals(item.value, (current or {}).get("value"))
            if current and merged is not None:
                new_t = max(t, int(current.get("t") or 0)) + (0 if merged == item.value else 1)
                await db.account_sync.update_one({"_id": current["_id"]}, {"$set": {"value": merged, "t": new_t}})
                accepted += 1
                continue
        result = await db.account_sync.update_one(
            {"_id": f"{uid}|{item.key}", "$or": [{"t": {"$lt": t}}, {"t": {"$exists": False}}]},
            {"$set": {"user_id": uid, "key": item.key, "value": item.value, "t": t}},
            upsert=False,
        )
        if result.matched_count:
            accepted += 1
            continue
        try:
            await db.account_sync.insert_one({"_id": f"{uid}|{item.key}", "user_id": uid, "key": item.key, "value": item.value, "t": t})
            accepted += 1
        except DuplicateKeyError:
            pass  # já existe versão mais recente no servidor (outras falhas viram erro e o aparelho tenta de novo)
    return {"accepted": accepted}
