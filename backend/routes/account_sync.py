"""Sincronização entre aparelhos do diário NutriScan e do planejador semanal.
Cada chave guarda o valor do aparelho mais recente (por chave, último registro vence)."""
import re
from datetime import datetime, timezone
from typing import Dict, List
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
    u = re.escape(uid)
    if key.startswith('rp-audio-v1:'):
        return re.fullmatch(rf"rp-audio-v1:{audio_scope(uid)}:[a-z0-9-]{{1,40}}", key) is not None
    patterns = (
        rf"rp:v2:{u}:(?:nutriscan_history|nutriscan_today|receitas_favoritas)",
        rf"reprograme:planejamento-[a-z-]{{1,30}}:\d{{1,2}}:profile:{u}",
        rf"receitas_favoritas:profile:{u}",
        rf"shopping_list_v7:{u}(?::week:\d{{1,2}})?",
    )
    return any(re.fullmatch(p, key) for p in patterns)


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
        t = min(item.t, now_ms + 60_000)  # relógio adiantado não "vence" para sempre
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
        except Exception:
            pass  # já existe versão mais recente no servidor
    return {"accepted": accepted}
