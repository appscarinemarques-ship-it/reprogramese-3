"""Acompanhamento GLP-1 opcional. Todos os registos são privados por utilizador e dependem de consentimento explícito."""
from datetime import date, datetime, timedelta, timezone
from typing import Dict, Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from routes.authz import authenticated_user_id

router = APIRouter(prefix="/glp1", tags=["glp1"])
CONSENT_VERSION = "health-v1"

class ConsentPayload(BaseModel):
    accepted: bool

class TrackingPayload(BaseModel):
    enabled: bool

class ApplicationDayPayload(BaseModel):
    weekday: Optional[int] = Field(default=None, ge=0, le=6)

class ApplicationPayload(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    medication: str = Field(min_length=1, max_length=100)
    prescribed_dose: Optional[str] = Field(default=None, max_length=80)
    note: str = Field(default="", max_length=300)

class SymptomPayload(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    symptoms: Dict[Literal["Náusea", "Constipação", "Diarreia", "Refluxo", "Desconforto abdominal"], int] = Field(min_length=1)

async def _prefs(database, user_id: str):
    return await database.reprograme_preferences.find_one({"user_id": user_id}, {"_id": 0}) or {}

async def _require_tracking(database, user_id: str):
    prefs = await _prefs(database, user_id)
    if not (prefs.get("health_consent", {}).get("accepted") and prefs.get("glp1_tracking_enabled")):
        raise HTTPException(status_code=403, detail="O acompanhamento requer consentimento activo")
    return prefs

def _parse_record_date(value: str, max_days: int) -> date:
    try:
        parsed = datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=422, detail="Data inválida")
    today = datetime.now(timezone.utc).date()
    if parsed.isoformat() != value:
        raise HTTPException(status_code=422, detail="Formato de data inválido")
    if parsed > today:
        raise HTTPException(status_code=422, detail="Não é permitido registar datas futuras")
    if parsed < today - timedelta(days=max_days):
        raise HTTPException(status_code=422, detail="Data fora do período de acompanhamento")
    return parsed

@router.get("/preferences/me")
async def get_preferences(request: Request):
    user_id = authenticated_user_id(request)
    prefs = await _prefs(request.app.state.db, user_id)
    return {
        "health_consent": prefs.get("health_consent", {"accepted": False}),
        "glp1_tracking_enabled": bool(prefs.get("glp1_tracking_enabled", False)),
        "application_weekday": prefs.get("application_weekday"),
    }

@router.put("/preferences/me/consent")
async def set_consent(payload: ConsentPayload, request: Request):
    user_id = authenticated_user_id(request)
    now = datetime.now(timezone.utc).isoformat()
    consent = {"accepted": payload.accepted, "policy_version": CONSENT_VERSION, "recorded_at": now}
    updates = {"health_consent": consent, "updated_at": now}
    if not payload.accepted:
        updates.update({"glp1_tracking_enabled": False, "application_reminder.enabled": False})
    await request.app.state.db.reprograme_preferences.update_one(
        {"user_id": user_id}, {"$set": updates}, upsert=True
    )
    return {"health_consent": consent, "glp1_tracking_enabled": False if not payload.accepted else None}

@router.put("/preferences/me/tracking")
async def set_tracking(payload: TrackingPayload, request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    if payload.enabled:
        prefs = await _prefs(database, user_id)
        if not prefs.get("health_consent", {}).get("accepted"):
            raise HTTPException(status_code=403, detail="Aceite o consentimento específico antes de ativar o acompanhamento")
    await database.reprograme_preferences.update_one(
        {"user_id": user_id}, {"$set": {"glp1_tracking_enabled": payload.enabled, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True
    )
    return {"glp1_tracking_enabled": payload.enabled}

@router.put("/preferences/me/application-day")
async def set_application_day(payload: ApplicationDayPayload, request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    await _require_tracking(database, user_id)
    await database.reprograme_preferences.update_one(
        {"user_id": user_id}, {"$set": {"application_weekday": payload.weekday, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True
    )
    return {"application_weekday": payload.weekday}

@router.get("/summary/me")
async def get_summary(request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    prefs = await _prefs(database, user_id)
    active = bool(prefs.get("health_consent", {}).get("accepted") and prefs.get("glp1_tracking_enabled"))
    if not active:
        return {"enabled": False, "health_consent": bool(prefs.get("health_consent", {}).get("accepted")), "initial_weight": None, "current_weight": None, "initial_bmi": None, "total_lost": None, "last_application": None, "next_application": None}

    profile = await database.perfil_nutricional.find_one({"user_id": user_id}, {"_id": 0, "peso_inicial": 1, "peso_atual": 1, "altura": 1}) or {}
    v2_profile = await database.reprograme_profiles.find_one({"user_id": user_id}, {"_id": 0, "weight_kg": 1, "height_cm": 1}) or {}
    daily_rows = await database.reprograme_daily.find(
        {"user_id": user_id, "weight": {"$type": "number"}}, {"_id": 0, "weight": 1, "date": 1}
    ).sort("date", -1).limit(1).to_list(1)
    user_health = ((await database.users.find_one({"user_id": user_id}, {"_id": 0, "perfil_saude": 1})) or {}).get("perfil_saude") or {}
    progress_rows = await database.reprograme_progress.find(
        {"user_id": user_id, "weight": {"$type": "number"}}, {"_id": 0, "weight": 1, "date": 1}
    ).sort("date", -1).limit(1).to_list(1)
    first_progress = await database.reprograme_progress.find(
        {"user_id": user_id, "weight": {"$type": "number"}}, {"_id": 0, "weight": 1}
    ).sort("date", 1).limit(1).to_list(1)
    # Mesmo critério do Meu Progresso: data mais recente; no empate, o registro do Meu Progresso.
    latest = max([(str(r.get("date") or "")[:10], 0, r) for r in daily_rows] + [(str(r.get("date") or "")[:10], 1, r) for r in progress_rows], key=lambda x: (x[0], x[1]), default=(None, None, None))[2]
    initial_weight = user_health.get("peso_inicial") or profile.get("peso_inicial") or v2_profile.get("weight_kg") or user_health.get("peso") or (first_progress[0]["weight"] if first_progress else None)
    current_weight = (latest.get("weight") if latest else None) or user_health.get("peso") or profile.get("peso_atual") or v2_profile.get("weight_kg")
    height_cm = user_health.get("altura") or profile.get("altura") or v2_profile.get("height_cm")
    initial_bmi = round(initial_weight / ((height_cm / 100) ** 2), 1) if isinstance(initial_weight, (int, float)) and isinstance(height_cm, (int, float)) and height_cm > 0 else None
    total_lost = round(initial_weight - current_weight, 1) if isinstance(initial_weight, (int, float)) and isinstance(current_weight, (int, float)) else None
    rows = await database.reprograme_glp1_applications.find(
        {"user_id": user_id}, {"_id": 0, "user_id": 0}
    ).sort([("date", -1), ("created_at", -1)]).to_list(500)
    last = rows[0] if rows else None
    next_application = None
    weekday = prefs.get("application_weekday")
    if last and isinstance(weekday, int) and 0 <= weekday <= 6:
        last_date = datetime.strptime(last["date"], "%Y-%m-%d").date()
        last_js_weekday = (last_date.weekday() + 1) % 7
        days_ahead = (weekday - last_js_weekday) % 7 or 7
        next_application = (last_date + timedelta(days=days_ahead)).isoformat()
    return {
        "enabled": True,
        "health_consent": True,
        "hide_weight": prefs.get("hide_weight") is True,
        "initial_weight": None if prefs.get("hide_weight") else initial_weight,
        "current_weight": None if prefs.get("hide_weight") else current_weight,
        "initial_bmi": None if prefs.get("hide_weight") else initial_bmi,
        "total_lost": None if prefs.get("hide_weight") else total_lost,
        "last_application": {"date": last.get("date"), "medication": last.get("medication")} if last else None,
        "next_application": next_application,
        "application_weekday": weekday,
        "schedule_disclaimer": "Estimativa baseada no dia da semana que você informou. Siga a frequência prescrita pela sua equipe de saúde.",
    }

@router.get("/applications/me")
async def list_applications(request: Request):
    user_id = authenticated_user_id(request)
    await _require_tracking(request.app.state.db, user_id)
    items = await request.app.state.db.reprograme_glp1_applications.find(
        {"user_id": user_id}, {"_id": 0, "user_id": 0}
    ).sort([("date", -1), ("created_at", -1)]).to_list(500)
    return {"items": items}

@router.post("/applications/me", status_code=201)
async def add_application(payload: ApplicationPayload, request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    await _require_tracking(database, user_id)
    _parse_record_date(payload.date, 730)
    item = {**payload.model_dump(), "id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat()}
    await database.reprograme_glp1_applications.insert_one({"user_id": user_id, **item})
    return {"item": item}

@router.delete("/applications/me/{application_id}")
async def delete_application(application_id: str, request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    await _require_tracking(database, user_id)
    result = await database.reprograme_glp1_applications.delete_one({"user_id": user_id, "id": application_id})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Registo não encontrado")
    return {"ok": True}

@router.get("/symptoms/me")
async def list_symptoms(request: Request):
    user_id = authenticated_user_id(request)
    await _require_tracking(request.app.state.db, user_id)
    items = await request.app.state.db.reprograme_glp1_symptoms.find(
        {"user_id": user_id}, {"_id": 0, "user_id": 0}
    ).sort("date", -1).to_list(365)
    return {"items": items}

@router.post("/symptoms/me")
async def save_symptoms(payload: SymptomPayload, request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    await _require_tracking(database, user_id)
    _parse_record_date(payload.date, 365)
    if any(type(value) is not int or value < 0 or value > 5 for value in payload.symptoms.values()):
        raise HTTPException(status_code=422, detail="A intensidade deve estar entre 0 e 5")
    updates = {f"symptoms.{name}": value for name, value in payload.symptoms.items()}
    updates.update({"scale_version": 2, "updated_at": datetime.now(timezone.utc).isoformat()})
    await database.reprograme_glp1_symptoms.update_one(
        {"user_id": user_id, "date": payload.date}, {"$set": updates}, upsert=True
    )
    return {"ok": True}

@router.delete("/symptoms/me/{record_date}")
async def delete_symptom_day(record_date: str, request: Request):
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    await _require_tracking(database, user_id)
    _parse_record_date(record_date, 365)
    result = await database.reprograme_glp1_symptoms.delete_one({"user_id": user_id, "date": record_date})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Registo não encontrado")
    return {"ok": True}

@router.delete("/records/me")
async def delete_records(request: Request):
    """Apaga exclusivamente registos GLP-1 do utilizador autenticado."""
    user_id = authenticated_user_id(request)
    database = request.app.state.db
    applications = await database.reprograme_glp1_applications.delete_many({"user_id": user_id})
    symptoms = await database.reprograme_glp1_symptoms.delete_many({"user_id": user_id})
    purchases = await database.reprograme_glp1_purchases.delete_many({"user_id": user_id})
    subscriptions = await database.reprograme_push_subscriptions.delete_many({"user_id": user_id})
    deliveries = await database.reprograme_push_deliveries.delete_many({"user_id": user_id})
    await database.reprograme_preferences.update_one(
        {"user_id": user_id}, {"$set": {"glp1_tracking_enabled": False, "application_reminder.enabled": False, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {
        "deleted_applications": applications.deleted_count,
        "deleted_symptom_days": symptoms.deleted_count,
        "deleted_purchases": purchases.deleted_count,
        "deleted_push_subscriptions": subscriptions.deleted_count,
        "deleted_push_deliveries": deliveries.deleted_count,
    }
