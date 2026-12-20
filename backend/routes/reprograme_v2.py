"""Dados pessoais ReprogrAme-se v2; acesso exclusivamente por JWT válido."""
from datetime import datetime, timezone, timedelta, date
from pathlib import Path
import os
import math
import json
from typing import Literal, Optional
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from routes.auth import verify_jwt_token

router = APIRouter(prefix="/reprograme/v2", tags=["reprograme-v2"])
db = None

def set_db(database):
    global db
    db = database

async def authenticated_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Autenticação necessária")
    token = authorization[7:].strip()
    if token.count(".") != 2:
        raise HTTPException(status_code=401, detail="Token JWT necessário")
    payload = verify_jwt_token(token)
    user_id = payload.get("user_id")
    if not user_id or not await db.users.find_one({"user_id": user_id}, {"_id": 1}):
        raise HTTPException(status_code=401, detail="Sessão inválida")
    return user_id

class RecipeInteraction(BaseModel):
    recipe_id: str = Field(min_length=1, max_length=120)
    action: Literal["save", "pass", "unsave"]

CATALOG = json.loads((Path(__file__).resolve().parent.parent / "data" / "reprograme_catalog.json").read_text(encoding="utf-8"))
RECIPE_MAP = {item["id"]: item for item in CATALOG}
ALLOWED_ALLERGENS = {"leite", "ovo", "peixe", "soja", "trigo", "amendoim", "castanhas", "crustaceos", "gergelim"}

def validate_recipe(recipe_id):
    recipe = RECIPE_MAP.get(recipe_id)
    if not recipe:
        raise HTTPException(status_code=422, detail="Receita não encontrada no catálogo autorizado")
    return recipe

ALLOWED_THEMES = {"desinflamar", "reequilibrar", "fortalecer", "intestino", "saciedade", "hidratar", "movimento", "sustentar"}

class ThemePreference(BaseModel):
    theme_id: str = Field(min_length=1, max_length=40)

class RecipeSubstitution(BaseModel):
    recipe_id: str = Field(min_length=1, max_length=120)
    original: str = Field(min_length=1, max_length=120)
    alternative: str = Field(min_length=1, max_length=240)
    selected: bool = True

class PrivacyChoice(BaseModel):
    glp1_tracking_enabled: bool

class HealthConsent(BaseModel):
    accepted: bool
    policy_version: Literal["health-v1"] = "health-v1"

class ProfessionalReportPreference(BaseModel):
    # Consentimento para preparar relatório local; não autoriza acesso de terceiros.
    enabled: bool
    policy_version: Literal["professional-report-v1"] = "professional-report-v1"

@router.get("/professional-report/preference/me")
async def get_professional_report_preference(user_id: str = Depends(authenticated_user)):
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}, {"_id": 0, "professional_report": 1}) or {}
    return {"preference": prefs.get("professional_report", {"enabled": False})}

@router.put("/professional-report/preference/me")
async def put_professional_report_preference(data: ProfessionalReportPreference, user_id: str = Depends(authenticated_user)):
    # Nunca gera token de compartilhamento, URL pública ou acesso profissional.
    now = datetime.now(timezone.utc).isoformat()
    preference = {"enabled": data.enabled, "policy_version": data.policy_version, "updated_at": now}
    await db.reprograme_preferences.update_one({"user_id": user_id}, {"$set": {"professional_report": preference, "updated_at": now}}, upsert=True)
    return {"preference": preference}

@router.get("/professional-report/summary/me")
async def get_professional_report_summary(user_id: str = Depends(authenticated_user)):
    """Resumo privado, sem URL pública ou acesso a profissionais; requer escolha ativa."""
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    if not prefs.get("professional_report", {}).get("enabled", False):
        raise HTTPException(status_code=403, detail="Ative a preparação do relatório no aplicativo")
    since = (date.today() - timedelta(days=29)).isoformat()
    days = await db.reprograme_daily.find(
        {"user_id": user_id, "date": {"$gte": since}},
        {"_id": 0, "user_id": 0, "meal_note": 0}
    ).sort("date", 1).to_list(30)
    meals = await db.reprograme_nutrition_meals.find(
        {"user_id": user_id, "created_at": {"$gte": since}},
        {"_id": 0, "user_id": 0, "image": 0, "image_url": 0, "image_preview": 0}
    ).sort("created_at", 1).to_list(500)
    # Não retornar nomes, imagens ou observações livres no resumo nutricional.
    protein_by_day = {}
    period_end = date.today().isoformat()
    for meal in meals:
        created = meal.get("created_at")
        day = created[:10] if isinstance(created, str) else ""
        amount = meal.get("protein")
        # Não incluir datas fora do período, valores negativos ou números não finitos.
        if (since <= day <= period_end and isinstance(amount, (int, float))
                and not isinstance(amount, bool) and math.isfinite(amount) and amount >= 0):
            protein_by_day[day] = round(protein_by_day.get(day, 0) + amount, 1)
    # Dias sem lançamento não são interpretados como consumo zero.
    protein_days = len(protein_by_day)
    protein_mean = round(sum(protein_by_day.values()) / protein_days, 1) if protein_days else None
    glp_allowed = bool(prefs.get("glp1_tracking_enabled") and prefs.get("health_consent", {}).get("accepted"))
    applications, symptoms = [], []
    if glp_allowed:
        applications = await db.reprograme_glp1_applications.find(
            {"user_id": user_id, "date": {"$gte": since}},
            {"_id": 0, "user_id": 0}
        ).sort("date", -1).to_list(30)
        symptoms = await db.reprograme_glp1_symptoms.find(
            {"user_id": user_id, "date": {"$gte": since}},
            {"_id": 0, "user_id": 0}
        ).sort("date", -1).to_list(30)
    return {
        "period_start": since, "period_end": date.today().isoformat(),
        "daily": [{"date": d.get("date"), "weight": d.get("weight"),
                   "water_glasses": d.get("water_glasses"), "fiber_g": d.get("fiber_g"),
                   "strength_minutes": d.get("strength_minutes")} for d in days],
        "protein_by_day": protein_by_day,
        "nutrition_coverage": {"days_with_meals": protein_days, "period_days": 30,
                               "mean_protein_g_recorded_days": protein_mean},
        "glp1_included": glp_allowed,
        "applications": [{"date": a.get("date"), "medication": a.get("medication"), "dose": a.get("prescribed_dose")} for a in applications],
        "symptoms": [{"date": r.get("date"), "symptoms": r.get("symptoms", {})} for r in symptoms],
        "disclaimer": "Dados autorrelatados, sujeitos a erros e omissões. Não são diagnóstico, prescrição ou recomendação de dose."
    }

class AllergenPreference(BaseModel):
    allergens: list[str] = Field(default_factory=list, max_length=9)

class DailyCheckin(BaseModel):
    weight: Optional[float] = Field(default=None, ge=20, le=500)
    water_glasses: int = Field(default=0, ge=0, le=30)
    fiber_g: Optional[float] = Field(default=None, ge=0, le=150)
    strength_minutes: Optional[int] = Field(default=None, ge=0, le=600)
    meal_note: str = Field(default="", max_length=500)
    wellbeing: Literal["", "bem", "regular", "dificil"] = ""

class ApplicationReminder(BaseModel):
    enabled: bool = False
    timezone: str = Field(default="America/Sao_Paulo", max_length=80)
    time: str = Field(default="09:00", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")

@router.put("/preferences/me/application-reminder")
async def put_application_reminder(data: ApplicationReminder, user_id: str = Depends(authenticated_user)):
    # O lembrete só pode ser ativado após consentimento e escolha do dia habitual.
    try:
        ZoneInfo(data.timezone)
    except (ZoneInfoNotFoundError, ValueError):
        raise HTTPException(status_code=422, detail="Fuso horário inválido")
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    if data.enabled:
        if not (prefs.get("glp1_tracking_enabled") and prefs.get("health_consent", {}).get("accepted")):
            raise HTTPException(status_code=403, detail="Ative o acompanhamento das canetas emagrecedoras (GLP-1) e o consentimento")
        if prefs.get("application_weekday") is None:
            raise HTTPException(status_code=422, detail="Informe primeiro o dia habitual da aplicação")
    await db.reprograme_preferences.update_one(
        {"user_id": user_id}, {"$set": {"application_reminder": data.model_dump(), "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True
    )
    return {"application_reminder": data.model_dump()}

class PushSubscriptionV2(BaseModel):
    endpoint: str = Field(min_length=12, max_length=2048, pattern=r"^https://")
    keys: dict[str, str]

    @classmethod
    def validate_keys(cls, keys):
        if set(keys) != {"p256dh", "auth"} or any(not isinstance(v, str) or not 8 <= len(v) <= 512 for v in keys.values()):
            raise HTTPException(status_code=422, detail="Chaves de assinatura inválidas")

@router.get("/push/config")
async def push_config(user_id: str = Depends(authenticated_user)):
    public_key = os.environ.get("VAPID_PUBLIC_KEY", "")
    return {"available": bool(public_key and os.environ.get("VAPID_PRIVATE_KEY")), "public_key": public_key if os.environ.get("VAPID_PRIVATE_KEY") else ""}

@router.post("/push/subscription")
async def save_push_subscription(data: PushSubscriptionV2, user_id: str = Depends(authenticated_user)):
    data.validate_keys(data.keys)
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    reminder = prefs.get("application_reminder") or {}
    if not (prefs.get("glp1_tracking_enabled") and prefs.get("health_consent", {}).get("accepted") and reminder.get("enabled")):
        raise HTTPException(status_code=403, detail="Lembrete das canetas emagrecedoras (GLP-1) e consentimento necessários")
    await db.reprograme_push_subscriptions.update_one(
        {"user_id": user_id, "endpoint": data.endpoint},
        {"$set": {"keys": data.keys, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True}

@router.delete("/push/subscription")
async def delete_push_subscription(data: PushSubscriptionV2, user_id: str = Depends(authenticated_user)):
    await db.reprograme_push_subscriptions.delete_one({"user_id": user_id, "endpoint": data.endpoint})
    await db.reprograme_push_deliveries.delete_many({"user_id": user_id, "endpoint": data.endpoint})
    return {"ok": True}

class ApplicationWeekday(BaseModel):
    weekday: Optional[int] = Field(default=None, ge=0, le=6)

@router.get("/daily/me")
async def get_daily_checkin(user_id: str = Depends(authenticated_user)):
    today = date.today().isoformat()
    row = await db.reprograme_daily.find_one({"user_id": user_id, "date": today}, {"_id": 0, "user_id": 0, "date": 0})
    return {"entry": row}

@router.get("/daily/history")
async def get_daily_history(days: int = 30, user_id: str = Depends(authenticated_user)):
    """Historico autorrelatado; nao estima massa muscular nem metas clinicas."""
    if days < 7 or days > 90:
        raise HTTPException(status_code=422, detail="Periodo deve estar entre 7 e 90 dias")
    start = (date.today() - timedelta(days=days - 1)).isoformat()
    cursor = db.reprograme_daily.find(
        {"user_id": user_id, "date": {"$gte": start, "$lte": date.today().isoformat()}},
        {"_id": 0, "user_id": 0, "updated_at": 0, "meal_note": 0},
    ).sort("date", 1).limit(90)
    items = await cursor.to_list(length=90)
    return {"items": items, "period_days": days, "disclaimer": "Registros autorrelatados; minutos de força não medem massa muscular."}

@router.put("/daily/me")
async def put_daily_checkin(data: DailyCheckin, user_id: str = Depends(authenticated_user)):
    today = date.today().isoformat()
    await db.reprograme_daily.update_one({"user_id": user_id, "date": today}, {"$set": {**data.model_dump(), "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True}

@router.put("/preferences/me/application-day")
async def put_application_day(data: ApplicationWeekday, user_id: str = Depends(authenticated_user)):
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    if not (prefs.get("glp1_tracking_enabled") and prefs.get("health_consent", {}).get("accepted")):
        raise HTTPException(status_code=403, detail="Acompanhamento das canetas emagrecedoras (GLP-1) não está ativado")
    await db.reprograme_preferences.update_one({"user_id": user_id}, {"$set": {"application_weekday": data.weekday, **({"application_reminder.enabled": False} if data.weekday is None else {})}}, upsert=True)
    return {"ok": True}

class GlpApplication(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    time: Optional[str] = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    medication: str = Field(min_length=1, max_length=100)
    prescribed_dose: Optional[str] = Field(default=None, max_length=80)
    note: str = Field(default="", max_length=500)

async def require_glp_consent(user_id: str):
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    if not (prefs.get("glp1_tracking_enabled") and prefs.get("health_consent", {}).get("accepted")):
        raise HTTPException(status_code=403, detail="Ative o acompanhamento das canetas emagrecedoras (GLP-1) e aceite o consentimento específico")
    return prefs

def validate_application_date(value: str):
    try:
        parsed = datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=422, detail="Data inválida")
    if parsed > datetime.now(timezone.utc).date():
        raise HTTPException(status_code=422, detail="Não registre aplicações futuras como realizadas")
    if parsed < datetime.now(timezone.utc).date() - timedelta(days=730):
        raise HTTPException(status_code=422, detail="Data fora do período de 730 dias")
    return parsed

@router.get("/glp1/applications/me")
async def list_glp_applications(user_id: str = Depends(authenticated_user)):
    await require_glp_consent(user_id)
    rows = await db.reprograme_glp1_applications.find({"user_id": user_id}, {"_id": 0, "user_id": 0}).sort([("date", -1), ("created_at", -1)]).to_list(500)
    return {"items": rows}

@router.post("/glp1/applications/me")
async def add_glp_application(data: GlpApplication, user_id: str = Depends(authenticated_user)):
    await require_glp_consent(user_id)
    validate_application_date(data.date)
    from uuid import uuid4
    item = {**data.model_dump(), "id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.reprograme_glp1_applications.insert_one({"user_id": user_id, **item})
    return {"item": item}

@router.delete("/glp1/applications/me/{application_id}")
async def delete_glp_application(application_id: str, user_id: str = Depends(authenticated_user)):
    await require_glp_consent(user_id)
    result = await db.reprograme_glp1_applications.delete_one({"user_id": user_id, "id": application_id})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    return {"ok": True}


# Etapa 45 — controle administrativo de compras, sem estimativa de doses.
class MedicationPurchase(BaseModel):
    purchase_date: date
    medication: str = Field(min_length=1, max_length=100)
    package_count: int = Field(ge=1, le=100)
    total_cost_brl: float = Field(ge=0, le=1000000, allow_inf_nan=False)
    note: str = Field(default="", max_length=300)

@router.get("/glp1/purchases/me")
async def list_medication_purchases(user_id: str = Depends(authenticated_user)):
    await require_glp_consent(user_id)
    items = await db.reprograme_glp1_purchases.find(
        {"user_id": user_id}, {"_id": 0, "user_id": 0}
    ).sort("purchase_date", -1).to_list(500)
    return {"items": items}

@router.post("/glp1/purchases/me", status_code=201)
async def add_medication_purchase(data: MedicationPurchase, user_id: str = Depends(authenticated_user)):
    await require_glp_consent(user_id)
    if data.purchase_date > datetime.now(timezone.utc).date():
        raise HTTPException(status_code=422, detail="Data futura não permitida para compra realizada")
    from uuid import uuid4
    item = {**data.model_dump(mode="json"), "id": str(uuid4()), "created_at": datetime.now(timezone.utc).isoformat()}
    await db.reprograme_glp1_purchases.insert_one({"user_id": user_id, **item})
    return {"item": item}

@router.delete("/glp1/purchases/me/{purchase_id}")
async def delete_medication_purchase(purchase_id: str, user_id: str = Depends(authenticated_user)):
    await require_glp_consent(user_id)
    result = await db.reprograme_glp1_purchases.delete_one({"user_id": user_id, "id": purchase_id})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Compra não encontrada")
    return {"ok": True}

class SymptomCheckin(BaseModel):
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    symptoms: dict[Literal["Náusea", "Constipação", "Diarreia", "Refluxo", "Desconforto abdominal"], int] = Field(min_length=1)

@router.get("/recipes/me")
async def get_recipe_choices(user_id: str = Depends(authenticated_user)):
    rows = await db.reprograme_recipe_choices.find({"user_id": user_id}, {"_id": 0, "recipe_id": 1, "action": 1}).to_list(1000)
    return {"saved": [r["recipe_id"] for r in rows if r["action"] == "save"], "passed": [r["recipe_id"] for r in rows if r["action"] == "pass"]}

@router.post("/recipes/me")
async def update_recipe_choice(data: RecipeInteraction, user_id: str = Depends(authenticated_user)):
    recipe = validate_recipe(data.recipe_id)
    if data.action == "save":
        prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
        if set(prefs.get("allergens", [])).intersection(recipe.get("allergens", [])):
            raise HTTPException(status_code=422, detail="Receita incompatível com alergênicos declarados no perfil")
    if data.action == "unsave":
        await db.reprograme_recipe_choices.delete_one({"user_id": user_id, "recipe_id": data.recipe_id})
    else:
        await db.reprograme_recipe_choices.update_one({"user_id": user_id, "recipe_id": data.recipe_id}, {"$set": {"action": data.action, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True}

# Etapas 51–55: preferências alimentares e planejamento pessoal, sem duplicar o catálogo.
class FoodWorkspace(BaseModel):
    pantry: list[str] = Field(default_factory=list, max_length=60)
    avoid: list[str] = Field(default_factory=list, max_length=30)
    plan: dict[str, str] = Field(default_factory=dict)


def validate_food_workspace(data: FoodWorkspace):
    for item in data.pantry + data.avoid:
        if not item.strip() or len(item) > 80:
            raise HTTPException(status_code=422, detail="Ingrediente inválido")
    if len(data.plan) > 21:
        raise HTTPException(status_code=422, detail="Planejamento excede 21 refeições")
    for slot, recipe_id in data.plan.items():
        if not isinstance(slot, str) or not __import__('re').fullmatch(r"(?:seg|ter|qua|qui|sex|sab|dom)-(?:cafe|almoco|jantar)", slot):
            raise HTTPException(status_code=422, detail="Horário de refeição inválido")
        validate_recipe(recipe_id)
    return data

@router.get("/food-workspace/me")
async def get_food_workspace(user_id: str = Depends(authenticated_user)):
    row = await db.reprograme_food_workspace.find_one({"user_id": user_id}, {"_id": 0, "user_id": 0})
    return row or {"pantry": [], "avoid": [], "plan": {}}

@router.put("/food-workspace/me")
async def put_food_workspace(data: FoodWorkspace, user_id: str = Depends(authenticated_user)):
    validate_food_workspace(data)
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    allergens = set(prefs.get("allergens", []))
    for recipe_id in data.plan.values():
        if allergens.intersection(validate_recipe(recipe_id).get("allergens", [])):
            raise HTTPException(status_code=422, detail="Planejamento contém receita com alergênico declarado")
    doc = data.model_dump()
    await db.reprograme_food_workspace.update_one({"user_id": user_id}, {"$set": {**doc, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return doc

@router.get("/symptoms/me")
async def list_symptoms(user_id: str = Depends(authenticated_user)):
    # O acesso à leitura também exige consentimento ativo, assim como a gravação.
    await require_glp_consent(user_id)
    return await db.reprograme_glp1_symptoms.find({"user_id": user_id}, {"_id": 0, "user_id": 0}).sort("date", 1).to_list(365)

@router.post("/symptoms/me")
async def save_symptoms(data: SymptomCheckin, user_id: str = Depends(authenticated_user)):
    try:
        parsed = datetime.strptime(data.date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=422, detail="Data inválida")
    if parsed > datetime.now(timezone.utc).date():
        raise HTTPException(status_code=422, detail="Data futura não permitida")
    if parsed < datetime.now(timezone.utc).date() - timedelta(days=365):
        raise HTTPException(status_code=422, detail="Data fora do período de acompanhamento de 365 dias")
    if any(type(v) is not int or v < 0 or v > 5 for v in data.symptoms.values()):
        raise HTTPException(status_code=422, detail="Escala deve estar entre 0 e 5")
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    if not (prefs.get("glp1_tracking_enabled") and prefs.get("health_consent", {}).get("accepted")):
        raise HTTPException(status_code=403, detail="Ative o acompanhamento e aceite o consentimento específico antes de registrar sintomas")
    # Atualizar apenas os indicadores informados: editar náusea não apaga refluxo já registrado.
    updates = {f"symptoms.{name}": value for name, value in data.symptoms.items()}
    updates.update({"scale_version": 2, "updated_at": datetime.now(timezone.utc).isoformat()})
    await db.reprograme_glp1_symptoms.update_one({"user_id": user_id, "date": data.date}, {"$set": updates}, upsert=True)
    return {"ok": True}

@router.delete("/symptoms/me/{record_date}")
async def delete_symptom_day(record_date: str, user_id: str = Depends(authenticated_user)):
    """Remove apenas o dia selecionado, sem afetar outros dias ou usuários."""
    await require_glp_consent(user_id)
    try:
        datetime.strptime(record_date, "%Y-%m-%d")
        if datetime.strptime(record_date, "%Y-%m-%d").strftime("%Y-%m-%d") != record_date:
            raise ValueError("Formato não canônico")
    except ValueError:
        raise HTTPException(status_code=422, detail="Data inválida")
    result = await db.reprograme_glp1_symptoms.delete_one({"user_id": user_id, "date": record_date})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    return {"ok": True}


@router.delete("/symptoms/me")
async def delete_symptoms(user_id: str = Depends(authenticated_user)):
    result = await db.reprograme_glp1_symptoms.delete_many({"user_id": user_id})
    return {"deleted": result.deleted_count}


@router.get("/preferences/me")
async def get_preferences(user_id: str = Depends(authenticated_user)):
    row = await db.reprograme_preferences.find_one({"user_id": user_id}, {"_id": 0, "user_id": 0})
    return row or {"theme_id": "desinflamar", "glp1_tracking_enabled": False}

@router.put("/preferences/me/theme")
async def update_theme(data: ThemePreference, user_id: str = Depends(authenticated_user)):
    if data.theme_id not in ALLOWED_THEMES:
        raise HTTPException(status_code=422, detail="Tema inválido")
    await db.reprograme_preferences.update_one({"user_id": user_id}, {"$set": {"theme_id": data.theme_id, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True, "theme_id": data.theme_id}

@router.put("/preferences/me/glp1")
async def update_glp1_choice(data: PrivacyChoice, user_id: str = Depends(authenticated_user)):
    if data.glp1_tracking_enabled:
        prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
        if not prefs.get("health_consent", {}).get("accepted"):
            raise HTTPException(status_code=403, detail="Aceite o consentimento específico antes de ativar GLP-1")
    await db.reprograme_preferences.update_one({"user_id": user_id}, {"$set": {"glp1_tracking_enabled": data.glp1_tracking_enabled, **({"application_reminder.enabled": False} if not data.glp1_tracking_enabled else {}), "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True}

@router.get("/substitutions/me")
async def get_substitutions(user_id: str = Depends(authenticated_user)):
    rows = await db.reprograme_substitutions.find({"user_id": user_id}, {"_id": 0, "user_id": 0}).to_list(1000)
    return {"items": rows}

@router.put("/substitutions/me")
async def update_substitution(data: RecipeSubstitution, user_id: str = Depends(authenticated_user)):
    recipe = validate_recipe(data.recipe_id)
    valid_pairs = {tuple(pair) for pair in recipe["swaps"]}
    if (data.original, data.alternative) not in valid_pairs:
        raise HTTPException(status_code=422, detail="Substituição não aprovada no catálogo")
    prefs = await db.reprograme_preferences.find_one({"user_id": user_id}) or {}
    allergens = set(prefs.get("allergens", []))
    if allergens.intersection(recipe["allergens"]):
        raise HTTPException(status_code=422, detail="Receita contém alergênico indicado no perfil. Consulte um profissional antes de substituir ingredientes")
    key = {"user_id": user_id, "recipe_id": data.recipe_id, "original": data.original}
    if data.selected:
        await db.reprograme_substitutions.update_one(key, {"$set": {"alternative": data.alternative, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    else:
        await db.reprograme_substitutions.delete_one(key)
    return {"ok": True}

@router.delete("/account-data/me")
async def delete_reprograme_data(user_id: str = Depends(authenticated_user)):
    """Remove apenas dados v2; conta e dados legados não são alterados."""
    names = ["reprograme_progress", "reprograme_recipe_choices", "reprograme_glp1_symptoms", "reprograme_glp1_applications", "reprograme_preferences", "reprograme_substitutions", "reprograme_daily", "reprograme_profiles", "reprograme_nutrition_meals", "reprograme_push_subscriptions", "reprograme_push_deliveries", "reprograme_glp1_purchases", "reprograme_food_workspace"]
    for name in names:
        await db[name].delete_many({"user_id": user_id})
    return {"ok": True, "scope": "reprograme_v2"}


@router.put("/preferences/me/allergens")
async def update_allergens(data: AllergenPreference, user_id: str = Depends(authenticated_user)):
    if len(set(data.allergens)) != len(data.allergens) or any(a not in ALLOWED_ALLERGENS for a in data.allergens):
        raise HTTPException(status_code=422, detail="Lista de alergênicos inválida")
    # Legacy clients cannot silently replace the new explicitly consented preferences.
    prefs = await db.reprograme_preferences.find_one({"user_id":user_id}, {"food_profile":1}) or {}
    if prefs.get("food_profile") is not None:
        raise HTTPException(409, detail="Atualize suas restrições em Configurações > Meu perfil de saúde.")
    await db.reprograme_preferences.update_one({"user_id": user_id, "food_profile":{"$exists":False}}, {"$set": {"allergens": data.allergens, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    return {"ok": True, "allergens": data.allergens}

@router.put("/preferences/me/health-consent")
async def update_health_consent(data: HealthConsent, user_id: str = Depends(authenticated_user)):
    consent = {"accepted": data.accepted, "policy_version": data.policy_version, "recorded_at": datetime.now(timezone.utc).isoformat()}
    await db.reprograme_preferences.update_one({"user_id": user_id}, {"$set": {"health_consent": consent, "updated_at": datetime.now(timezone.utc).isoformat()}}, upsert=True)
    if not data.accepted:
        await db.reprograme_preferences.update_one({"user_id": user_id}, {"$set": {"glp1_tracking_enabled": False, "application_reminder.enabled": False}})
    return {"ok": True, "health_consent": consent}


async def ensure_indexes():
    """Índices por usuário e chave lógica; executar na inicialização do serviço."""
    if db is None:
        raise RuntimeError("Banco não configurado")
    await db.reprograme_recipe_choices.create_index([("user_id", 1), ("recipe_id", 1)], unique=True)
    await db.reprograme_glp1_symptoms.create_index([("user_id", 1), ("date", 1)], unique=True)
    await db.reprograme_glp1_purchases.create_index([("user_id", 1), ("purchase_date", -1)])
    await db.reprograme_preferences.create_index("user_id", unique=True)
    await db.reprograme_daily.create_index([("user_id", 1), ("date", 1)], unique=True)
    await db.reprograme_nutrition_meals.create_index([("user_id", 1), ("created_at", -1)])
    await db.reprograme_substitutions.create_index([("user_id", 1), ("recipe_id", 1), ("original", 1)], unique=True)


# Etapa 27 — perfil de entrada e metas de planejamento, sem prescrição clínica.
from enum import Enum

class ProfileSetup(BaseModel):
    age: int = Field(ge=18, le=100)
    height_cm: float = Field(gt=100, le=230)
    weight_kg: float = Field(ge=30, le=350)
    goal: Literal["perder_peso", "manter_peso", "composicao_corporal", "habitos"]
    target_weight_kg: Optional[float] = Field(default=None, ge=30, le=350)
    activity: Literal["baixa", "moderada", "alta"]
    meals_per_day: int = Field(ge=2, le=6)
    dietary_style: Literal["onivora", "vegetariana", "vegana", "outra"]
    clinical_flags: list[Literal["doenca_renal", "gestacao_amamentacao", "outra_condicao", "nenhuma"]] = Field(default_factory=list, max_length=4)
    experience_mode: Literal["jornada", "ferramentas"]
    journey_phase: Literal["emagrecimento", "estabilizacao", "manutencao"] = "emagrecimento"


def calculate_profile_targets(profile: ProfileSetup):
    flags = set(profile.clinical_flags)
    needs_review = bool(flags - {"nenhuma"})
    if "nenhuma" in flags and len(flags) > 1:
        raise ValueError("'nenhuma' não pode ser combinada com condições clínicas")
    # Estimativa educativa conservadora, não é prescrição de proteína ou energia.
    # A ausência de dados clínicos completos impede uma meta individual segura.
    protein = None if needs_review else round(profile.weight_kg * 1.0)
    return {
        "protein_g_day": protein,
        "protein_g_meal": round(protein / profile.meals_per_day) if protein is not None else None,
        "protein_basis": "Referência inicial educativa: 1,0 g/kg de peso atual; exige individualização profissional",
        "requires_professional_review": needs_review,
        "energy_kcal_day": None,
        "hydration_ml_day": None,
        "note": "Estimativa inicial para organização alimentar, não é prescrição. Necessidades energéticas, hídricas e proteicas exigem avaliação individual.",
    }

@router.get("/profile/me")
async def get_profile(user_id: str = Depends(authenticated_user)):
    row = await db.reprograme_profiles.find_one({"user_id": user_id}, {"_id": 0, "user_id": 0})
    return {"profile": row}

@router.put("/profile/me")
async def save_profile(data: ProfileSetup, user_id: str = Depends(authenticated_user)):
    try:
        targets = calculate_profile_targets(data)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    now = datetime.now(timezone.utc).isoformat()
    document = {**data.model_dump(), "targets": targets, "onboarding_completed": True, "updated_at": now}
    await db.reprograme_profiles.update_one({"user_id": user_id}, {"$set": document}, upsert=True)
    return {"profile": document}


# Etapa 29 — diário alimentar autenticado (estimativas, não prescrição).
class NutritionMeal(BaseModel):
    food_name: str = Field(min_length=1, max_length=160)
    calories: float = Field(ge=0, le=5000)
    protein: float = Field(ge=0, le=500)
    carbs: float = Field(ge=0, le=1000)
    fat: float = Field(ge=0, le=500)
    source: Literal["scan", "manual", "recipe"]
    recipe_id: Optional[str] = Field(default=None, max_length=120)


def validate_nutrition_meal(data: NutritionMeal):
    if data.source == "recipe":
        if not data.recipe_id:
            raise HTTPException(status_code=422, detail="Informe a receita do catálogo")
        validate_recipe(data.recipe_id)
    elif data.recipe_id:
        raise HTTPException(status_code=422, detail="ID de receita permitido apenas para receitas")
    return data

@router.get("/nutrition/meals/me")
async def get_nutrition_meals(user_id: str = Depends(authenticated_user)):
    rows = await db.reprograme_nutrition_meals.find(
        {"user_id": user_id}, {"_id": 0, "user_id": 0}
    ).sort("created_at", -1).to_list(200)
    return {"items": rows}

@router.post("/nutrition/meals/me")
async def add_nutrition_meal(data: NutritionMeal, user_id: str = Depends(authenticated_user)):
    validate_nutrition_meal(data)
    from uuid import uuid4
    now = datetime.now(timezone.utc).isoformat()
    meal = {**data.model_dump(), "id": str(uuid4()), "created_at": now}
    await db.reprograme_nutrition_meals.insert_one({"user_id": user_id, **meal})
    return {"item": meal}

@router.put("/nutrition/meals/me/{meal_id}")
async def edit_nutrition_meal(meal_id: str, data: NutritionMeal, user_id: str = Depends(authenticated_user)):
    validate_nutrition_meal(data)
    now = datetime.now(timezone.utc).isoformat()
    result = await db.reprograme_nutrition_meals.update_one(
        {"user_id": user_id, "id": meal_id},
        {"$set": {**data.model_dump(), "updated_at": now}},
    )
    if not result.matched_count:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    return {"ok": True}

@router.delete("/nutrition/meals/me/{meal_id}")
async def delete_nutrition_meal(meal_id: str, user_id: str = Depends(authenticated_user)):
    result = await db.reprograme_nutrition_meals.delete_one({"user_id": user_id, "id": meal_id})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Registro não encontrado")
    return {"ok": True}
