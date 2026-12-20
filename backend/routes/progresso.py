"""Registros diários independentes dos dados originais de cadastro e refeições."""
from datetime import date, datetime, timedelta
from uuid import uuid4
from zoneinfo import ZoneInfo
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from pymongo.errors import DuplicateKeyError
from routes.authz import authenticated_user_id
from routes.journey_v2 import journey_summary_for_user

router = APIRouter(prefix="/progresso", tags=["progresso"])


class Entry(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False, strict=True)
    weight: float | None = Field(None, gt=0, le=500)
    waist: float | None = Field(None, gt=0, le=400)
    hips: float | None = Field(None, gt=0, le=400)
    water: int | None = Field(None, ge=0, le=30000)
    sleep: float | None = Field(None, ge=0, le=24)
    mood: int | None = Field(None, ge=1, le=5)
    win: str | None = Field(None, max_length=240)
    revision: str | None = Field(None, max_length=36)


def bounds():
    today = datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    return today - timedelta(days=89), today


def identity(request, day):
    start, end = bounds()
    if not start <= day <= end:
        raise HTTPException(422, "Data fora dos últimos 90 dias.")
    uid = authenticated_user_id(request)
    stamp = day.isoformat()
    return {"_id": f"{uid}:{stamp}", "user_id": uid, "date": stamp}


@router.get("")
async def dashboard(request: Request, response: Response):
    uid = authenticated_user_id(request)
    db = request.app.state.db
    start, end = bounds()
    query = {"user_id": uid, "date": {"$gte": start.isoformat(), "$lte": end.isoformat()}}
    entries = await db.reprograme_progress.find(query, {"_id":0, "user_id":0}).sort("date",-1).to_list(90)
    daily = await db.reprograme_daily.find(query, {"_id":0,"date":1,"weight":1,"water_glasses":1,"wellbeing":1}).to_list(90)
    profile = await db.users.find_one({"user_id":uid}, {"_id":0,"perfil_saude.peso":1,"perfil_saude.peso_inicial":1,"configuracao_inicial.data_conclusao":1}) or {}
    latest = await latest_weight_record(db,uid)
    meals = await db.reprograme_nutrition_meals.find(
        {"user_id":uid, "created_at":{"$gte":start.isoformat()}},
        {"_id":0,"id":1,"created_at":1,"calories":1,"protein":1}).to_list(None)
    meals += await db.nutrition_meals.find(
        {"user_id":uid, "timestamp":{"$gte":start.isoformat()}},
        {"_id":0,"id":1,"timestamp":1,"calories":1,"protein":1}).to_list(None)
    summary = await journey_summary_for_user(request, uid)
    response.headers["Cache-Control"] = "private, no-store"
    return {"byWeek":summary["by_week"],"entries":entries,"daily":daily,"meals":meals,"today":end.isoformat(),
            "current": latest or {"weight":(profile.get("perfil_saude") or {}).get("peso"),"date":None},
            "initial": {"weight":(profile.get("perfil_saude") or {}).get("peso_inicial") or (profile.get("perfil_saude") or {}).get("peso"),
                        "date":(profile.get("configuracao_inicial") or {}).get("data_conclusao")}}


@router.put("/{day}")
async def save(day: date, data: Entry, request: Request):
    key = identity(request, day)
    values = data.model_dump(exclude_none=True, exclude={"revision"})
    if "win" in values:
        values["win"] = values["win"].strip()
        if not values["win"]:
            del values["win"]
    if not values:
        raise HTTPException(422, "Preencha ao menos um campo.")
    row = {**key, **values, "revision":str(uuid4())}
    collection = request.app.state.db.reprograme_progress
    try:
        if data.revision:
            result = await collection.replace_one({**key, "revision":data.revision}, row)
            if not result.matched_count:
                raise HTTPException(409, "Atualize o histórico antes de editar.")
        else:
            await collection.insert_one(row)
    except DuplicateKeyError:
        raise HTTPException(409, "Já existe um registro nesta data. Atualize o histórico.")
    if values.get("weight") or data.revision:
        await sync_profile_weight(request.app.state.db, key["user_id"])
    return {k:v for k,v in row.items() if k not in ("_id","user_id")}


async def latest_weight_record(db, uid):
    query = {"user_id":uid,"weight":{"$type":"number","$gt":0}}
    rows = []
    for collection in (db.reprograme_daily, db.reprograme_progress):
        record = await collection.find_one(query, {"_id":0,"weight":1,"date":1}, sort=[("date",-1)])
        if record and isinstance(record.get("date"),str):
            rows.append(record)
    return max(reversed(rows), key=lambda row: row["date"], default=None)


async def sync_profile_weight(db, uid):
    """Preserve baseline; recompute after revision/deletion, including legacy daily records."""
    await db.users.update_one({"user_id":uid,"perfil_saude.peso":{"$exists":True},"perfil_saude.peso_inicial":{"$exists":False}},
                              [{"$set":{"perfil_saude.peso_inicial":"$perfil_saude.peso"}}])
    user = await db.users.find_one({"user_id":uid},{"_id":0,"perfil_saude":1}) or {}
    health = user.get("perfil_saude") or {}
    latest = await latest_weight_record(db,uid)
    weight = latest["weight"] if latest else health.get("peso_inicial")
    if not isinstance(weight,(int,float)) or weight<=0:
        return
    height = health.get("altura")
    update = {"perfil_saude.peso":weight}
    if isinstance(height,(int,float)) and height>0:
        update["perfil_saude.imc"] = round(weight/((height/100)**2),1)
    await db.users.update_one({"user_id":uid,"perfil_saude":{"$type":"object"}},{"$set":update})


@router.delete("/{day}")
async def remove(day: date, revision: str, request: Request):
    result = await request.app.state.db.reprograme_progress.delete_one({**identity(request, day),"revision":revision})
    if not result.deleted_count:
        raise HTTPException(409, "Atualize o histórico antes de excluir.")
    await sync_profile_weight(request.app.state.db, authenticated_user_id(request))
    return {"ok":True}
