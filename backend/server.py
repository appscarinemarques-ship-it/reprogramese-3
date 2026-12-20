from fastapi import FastAPI, APIRouter, HTTPException, Request, BackgroundTasks, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
from notifications import (
    NotificationPreferences, NotificationPreferencesCreate, NotificationPreferencesUpdate,
    PushSubscription, PushSubscriptionCreate,
    push_service, whatsapp_service, process_hotmart_webhook,
    get_ritual_message, get_random_quote, RITUAL_MESSAGES,
    verify_hotmart_hottok
)


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
is_production = os.environ.get("ENVIRONMENT", "").strip().lower() == "production"
app = FastAPI(docs_url=None if is_production else "/docs", redoc_url=None if is_production else "/redoc", openapi_url=None if is_production else "/openapi.json")

# Attach database to app state for access in routes
app.state.db = db

# Health check endpoint for Kubernetes - at root level AND under /api
@app.get("/health")
async def health_check():
    """Health check endpoint for Kubernetes liveness/readiness probes"""
    return {"status": "healthy", "service": "menopausa-sem-peso"}

@app.get("/ready")
@app.get("/api/ready")
async def readiness_check():
    try:
        await db.command("ping")
    except Exception:
        raise HTTPException(status_code=503, detail="MongoDB indisponível")
    return {"status": "ready", "database": "ok"}

# Create a router with the /api prefix
from routes.authz import authorize_request_user, require_owner
api_router = APIRouter(prefix="/api", dependencies=[Depends(authorize_request_user)])

# Health check also under /api for Kubernetes
@api_router.get("/health")
async def api_health_check():
    """Health check endpoint under /api prefix"""
    return {"status": "healthy", "service": "menopausa-sem-peso"}


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

# Questionário Metabólico Models
class QuestionnaireResponse(BaseModel):
    category: str
    question: str
    score: int  # 0-4

class QuestionnaireSubmission(BaseModel):
    user_id: str
    responses: List[QuestionnaireResponse]
    
class QuestionnaireResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    responses: List[Dict]
    total_score: int
    category_scores: Dict[str, int]
    result_level: str  # leve, moderado, alto, muito_alto
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserProfile(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    age: int
    whatsapp: Optional[str] = None
    wants_updates: bool = True
    has_completed_questionnaire: bool = False
    last_questionnaire_date: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserProfileCreate(BaseModel):
    name: str
    age: int
    whatsapp: Optional[str] = None
    wants_updates: bool = True

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate, request: Request):
    from routes.admin_access import require_admin
    await require_admin(request)
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks(request: Request):
    from routes.admin_access import require_admin
    await require_admin(request)
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks

# ==================== USER PROFILE ENDPOINTS ====================

@api_router.post("/user/profile")
async def create_user_profile(input: UserProfileCreate):
    user_obj = UserProfile(**input.model_dump())
    doc = user_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    return {"id": user_obj.id, "name": user_obj.name, "age": user_obj.age}

@api_router.get("/user/{user_id}")
async def get_user_profile(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return user

@api_router.put("/user/{user_id}/questionnaire-completed")
async def mark_questionnaire_completed(user_id: str):
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {
            "has_completed_questionnaire": True,
            "last_questionnaire_date": datetime.now(timezone.utc).isoformat()
        }}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    return {"success": True}

# ==================== QUESTIONNAIRE ENDPOINTS ====================

def calculate_result_level(total_score: int, responses: List[Dict]) -> str:
    """Calcula o nível do resultado baseado na pontuação e distribuição"""
    # Contar quantos 3s e 4s existem
    high_scores = sum(1 for r in responses if r.get('score', 0) >= 3)
    very_high_scores = sum(1 for r in responses if r.get('score', 0) == 4)
    
    if very_high_scores >= 5 or total_score >= 120:
        return "muito_alto"
    elif high_scores >= 8 or total_score >= 80:
        return "alto"
    elif total_score >= 40:
        return "moderado"
    else:
        return "leve"

@api_router.post("/questionnaire/submit")
async def submit_questionnaire(submission: QuestionnaireSubmission, request: Request):
    require_owner(request, submission.user_id)
    # Calcular pontuações por categoria
    category_scores = {}
    for response in submission.responses:
        category = response.category
        if category not in category_scores:
            category_scores[category] = 0
        category_scores[category] += response.score
    
    total_score = sum(category_scores.values())
    responses_dict = [r.model_dump() for r in submission.responses]
    result_level = calculate_result_level(total_score, responses_dict)
    
    # Criar resultado
    result = QuestionnaireResult(
        user_id=submission.user_id,
        responses=responses_dict,
        total_score=total_score,
        category_scores=category_scores,
        result_level=result_level
    )
    
    # Salvar no MongoDB
    doc = result.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.questionnaire_results.insert_one(doc)
    
    # Atualizar perfil do usuário
    await db.users.update_one(
        {"id": submission.user_id},
        {"$set": {
            "has_completed_questionnaire": True,
            "last_questionnaire_date": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {
        "id": result.id,
        "total_score": total_score,
        "category_scores": category_scores,
        "result_level": result_level
    }

@api_router.get("/questionnaire/results/{user_id}")
async def get_questionnaire_results(user_id: str):
    """Retorna todos os resultados de questionário do usuário"""
    results = await db.questionnaire_results.find(
        {"user_id": user_id}, 
        {"_id": 0}
    ).sort("timestamp", -1).to_list(100)
    return results

@api_router.get("/questionnaire/latest/{user_id}")
async def get_latest_questionnaire(user_id: str):
    """Retorna o resultado mais recente do questionário"""
    result = await db.questionnaire_results.find_one(
        {"user_id": user_id},
        {"_id": 0},
        sort=[("timestamp", -1)]
    )
    if not result:
        return None
    return result

@api_router.get("/questionnaire/can-retake/{user_id}")
async def can_retake_questionnaire(user_id: str):
    """Verifica se o usuário pode refazer o questionário (após 30 dias)"""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user or not user.get("last_questionnaire_date"):
        return {"can_retake": True, "days_remaining": 0}
    
    last_date = datetime.fromisoformat(user["last_questionnaire_date"])
    days_passed = (datetime.now(timezone.utc) - last_date).days
    can_retake = days_passed >= 30
    
    return {
        "can_retake": can_retake,
        "days_remaining": max(0, 30 - days_passed),
        "last_date": user["last_questionnaire_date"]
    }

# ==================== SYMPTOM TRACKING ENDPOINTS ====================

class DailySymptoms(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: str  # YYYY-MM-DD format
    inchaco: int = Field(ge=1, le=5)
    sono: int = Field(ge=1, le=5)
    energia: int = Field(ge=1, le=5)
    clareza: int = Field(ge=1, le=5)
    humor: int = Field(ge=1, le=5)
    morning_mood: Optional[str] = None  # otimo, bem, ok, dificil
    notes: Optional[str] = None
    rituals_completed: Optional[List[str]] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DailySymptomsCreate(BaseModel):
    user_id: str
    date: Optional[str] = None  # If not provided, uses today
    inchaco: int = Field(ge=1, le=5)
    sono: int = Field(ge=1, le=5)
    energia: int = Field(ge=1, le=5)
    clareza: int = Field(ge=1, le=5)
    humor: int = Field(ge=1, le=5)
    morning_mood: Optional[str] = None
    notes: Optional[str] = None
    rituals_completed: Optional[List[str]] = None

@api_router.post("/symptoms/daily")
async def save_daily_symptoms(input: DailySymptomsCreate, request: Request):
    require_owner(request, input.user_id)
    """Salva ou atualiza sintomas diários"""
    date_str = input.date or datetime.now(timezone.utc).strftime('%Y-%m-%d')
    
    # Check if entry exists for today
    existing = await db.daily_symptoms.find_one({
        "user_id": input.user_id,
        "date": date_str
    }, {"_id": 0})
    
    if existing:
        # Update existing entry
        update_data = input.model_dump(exclude_none=True)
        update_data["date"] = date_str
        update_data["timestamp"] = datetime.now(timezone.utc).isoformat()
        await db.daily_symptoms.update_one(
            {"user_id": input.user_id, "date": date_str},
            {"$set": update_data}
        )
        return {"success": True, "updated": True, "date": date_str}
    
    # Create new entry
    symptoms = DailySymptoms(
        user_id=input.user_id,
        date=date_str,
        **input.model_dump(exclude={'user_id', 'date'})
    )
    doc = symptoms.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.daily_symptoms.insert_one(doc)
    
    return {"success": True, "created": True, "id": symptoms.id, "date": date_str}

@api_router.get("/symptoms/history/{user_id}")
async def get_symptom_history(user_id: str, days: int = 30):
    """Retorna histórico de sintomas do usuário"""
    symptoms = await db.daily_symptoms.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("date", -1).limit(days).to_list(days)
    return symptoms

@api_router.get("/symptoms/today/{user_id}")
async def get_today_symptoms(user_id: str):
    """Verifica se usuário já registrou sintomas hoje"""
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    existing = await db.daily_symptoms.find_one({
        "user_id": user_id,
        "date": today
    }, {"_id": 0})
    
    return {
        "has_recorded_today": existing is not None,
        "data": existing
    }

@api_router.get("/journey/report/{user_id}")
async def get_journey_report(user_id: str):
    """Gera relatório completo da jornada do usuário"""
    # Get user profile
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    
    # Get last questionnaire result
    questionnaire = await db.questionnaire_results.find_one(
        {"user_id": user_id},
        {"_id": 0},
        sort=[("timestamp", -1)]
    )
    
    # Get symptom history (last 30 days)
    symptoms = await db.daily_symptoms.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("date", -1).limit(30).to_list(30)
    
    # Calculate statistics
    if symptoms:
        avg_inchaco = sum(s.get('inchaco', 3) for s in symptoms) / len(symptoms)
        avg_sono = sum(s.get('sono', 3) for s in symptoms) / len(symptoms)
        avg_energia = sum(s.get('energia', 3) for s in symptoms) / len(symptoms)
        avg_clareza = sum(s.get('clareza', 3) for s in symptoms) / len(symptoms)
        avg_humor = sum(s.get('humor', 3) for s in symptoms) / len(symptoms)
        
        # Calculate trends (comparing first and last week)
        first_week = symptoms[:7] if len(symptoms) >= 7 else symptoms
        last_week = symptoms[-7:] if len(symptoms) >= 14 else symptoms[:len(symptoms)//2] if len(symptoms) >= 2 else symptoms
        
        def calc_avg(data, key):
            return sum(s.get(key, 3) for s in data) / len(data) if data else 3
        
        trends = {
            'inchaco': calc_avg(first_week, 'inchaco') - calc_avg(last_week, 'inchaco'),
            'sono': calc_avg(first_week, 'sono') - calc_avg(last_week, 'sono'),
            'energia': calc_avg(first_week, 'energia') - calc_avg(last_week, 'energia'),
            'clareza': calc_avg(first_week, 'clareza') - calc_avg(last_week, 'clareza'),
            'humor': calc_avg(first_week, 'humor') - calc_avg(last_week, 'humor')
        }
    else:
        avg_inchaco = avg_sono = avg_energia = avg_clareza = avg_humor = 0
        trends = {'inchaco': 0, 'sono': 0, 'energia': 0, 'clareza': 0, 'humor': 0}
    
    # Count consecutive days (streak)
    streak = 0
    if symptoms:
        from datetime import timedelta
        current_date = datetime.now(timezone.utc).date()
        for s in symptoms:
            symptom_date = datetime.strptime(s['date'], '%Y-%m-%d').date()
            if symptom_date == current_date - timedelta(days=streak):
                streak += 1
            else:
                break
    
    return {
        "user": user,
        "questionnaire_result": questionnaire,
        "symptom_stats": {
            "total_records": len(symptoms),
            "streak": streak,
            "averages": {
                "inchaco": round(avg_inchaco, 2),
                "sono": round(avg_sono, 2),
                "energia": round(avg_energia, 2),
                "clareza": round(avg_clareza, 2),
                "humor": round(avg_humor, 2)
            },
            "trends": trends
        },
        "recent_symptoms": symptoms[:7]  # Last 7 entries
    }

# ==================== NOTIFICATION PREFERENCES ENDPOINTS ====================

@api_router.post("/notifications/preferences")
async def create_notification_preferences(input: NotificationPreferencesCreate, request: Request):
    require_owner(request, input.user_id)
    """Cria ou atualiza preferências de notificação"""
    existing = await db.notification_preferences.find_one({"user_id": input.user_id}, {"_id": 0})
    
    if existing:
        # Atualizar existente
        update_data = input.model_dump(exclude_none=True)
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.notification_preferences.update_one(
            {"user_id": input.user_id},
            {"$set": update_data}
        )
        return {"success": True, "message": "Preferências atualizadas"}
    
    # Criar novo - usar valores padrão se reminder_times não fornecido
    input_data = input.model_dump()
    if input_data.get('reminder_times') is None:
        input_data['reminder_times'] = ["06:00", "07:30", "12:00", "18:00", "21:00"]
    
    prefs = NotificationPreferences(**input_data)
    doc = prefs.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.notification_preferences.insert_one(doc)
    
    return {"success": True, "id": prefs.id}

@api_router.get("/notifications/preferences/{user_id}")
async def get_notification_preferences(user_id: str, request: Request):
    require_owner(request, user_id)
    """Retorna preferências de notificação do usuário"""
    prefs = await db.notification_preferences.find_one({"user_id": user_id}, {"_id": 0})
    if not prefs:
        # Retorna padrão
        return {
            "user_id": user_id,
            "push_enabled": False,
            "journey_reminders_enabled": False,
            "journey_reminder_time": "08:00",
            "whatsapp_enabled": False,
            "notifications_paused": False,
            "is_subscriber": False,
            "reminder_times": ["06:00", "07:30", "12:00", "18:00", "21:00"]
        }
    return prefs

@api_router.put("/notifications/preferences/{user_id}")
async def update_notification_preferences(user_id: str, input: NotificationPreferencesUpdate, request: Request):
    require_owner(request, user_id)
    """Atualiza preferências de notificação"""
    update_data = input.model_dump(exclude_none=True)
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.notification_preferences.update_one(
        {"user_id": user_id},
        {"$set": update_data},
        upsert=True
    )
    
    return {"success": True}

@api_router.post("/notifications/pause/{user_id}")
async def pause_notifications(user_id: str, request: Request, days: int = 7):
    require_owner(request, user_id)
    if not 1 <= days <= 30:
        raise HTTPException(status_code=422, detail="Prazo inválido")
    """Pausa notificações por X dias"""
    from datetime import timedelta
    pause_until = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()
    
    await db.notification_preferences.update_one(
        {"user_id": user_id},
        {"$set": {
            "notifications_paused": True,
            "pause_until": pause_until,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    return {"success": True, "pause_until": pause_until}

@api_router.post("/notifications/resume/{user_id}")
async def resume_notifications(user_id: str, request: Request):
    require_owner(request, user_id)
    """Retoma notificações"""
    await db.notification_preferences.update_one(
        {"user_id": user_id},
        {"$set": {
            "notifications_paused": False,
            "pause_until": None,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"success": True}

# ==================== PUSH SUBSCRIPTION ENDPOINTS ====================

@api_router.post("/notifications/push/subscribe")
async def subscribe_push(input: PushSubscriptionCreate, request: Request):
    require_owner(request, input.user_id)
    """Registra subscription de push notification"""
    # Verificar se já existe
    existing = await db.push_subscriptions.find_one({
        "user_id": input.user_id,
        "endpoint": input.endpoint
    })
    
    if existing:
        return {"success": True, "message": "Já inscrito"}
    
    sub = PushSubscription(**input.model_dump())
    doc = sub.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.push_subscriptions.insert_one(doc)
    
    return {"success": True, "id": sub.id}

@api_router.delete("/notifications/push/unsubscribe/{user_id}")
async def unsubscribe_push(user_id: str, request: Request, endpoint: Optional[str] = None):
    require_owner(request, user_id)
    """Remove subscription de push notification"""
    query = {"user_id": user_id}
    if endpoint:
        query["endpoint"] = endpoint
    
    await db.push_subscriptions.delete_many(query)
    return {"success": True}

# ==================== SEND NOTIFICATIONS ====================

@api_router.post("/notifications/send-test/{user_id}")
async def send_test_notification(user_id: str, background_tasks: BackgroundTasks, request: Request):
    require_owner(request, user_id)
    """Envia notificação de teste"""
    prefs = await db.notification_preferences.find_one({"user_id": user_id}, {"_id": 0})
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    
    results = {"push": False, "whatsapp": False}
    
    # Push notification
    if not prefs or prefs.get('push_enabled', True):
        subs = await db.push_subscriptions.find({"user_id": user_id}, {"_id": 0}).to_list(10)
        for sub in subs:
            success = await push_service.send_push(
                subscription_info={"endpoint": sub['endpoint'], "keys": sub['keys']},
                title="Teste de Notificação",
                body="As notificações estão funcionando! " + get_random_quote(),
                icon="heart"
            )
            if success:
                results["push"] = True
    
    # WhatsApp (apenas para assinantes)
    if prefs and prefs.get('whatsapp_enabled') and prefs.get('is_subscriber'):
        if user and user.get('whatsapp'):
            success = await whatsapp_service.send_whatsapp(
                user['whatsapp'],
                f"*Teste de Notificação* 📱\n\nAs notificações WhatsApp estão funcionando!\n\n_{get_random_quote()}_\n\n_Menopausa Sem Peso_"
            )
            results["whatsapp"] = success
    
    if not any(results.values()):
        raise HTTPException(status_code=503, detail="Envio de notificações indisponível")
    return results

@api_router.get("/notifications/rituals")
async def get_ritual_reminders():
    """Retorna todos os lembretes de rituais disponíveis"""
    return RITUAL_MESSAGES

# ==================== HOTMART WEBHOOK ====================

@api_router.post("/webhooks/hotmart")
async def hotmart_webhook(request: Request):
    """Webhook autenticado pelo hottok configurado; não usa JWT de usuário."""
    expected_token = os.environ.get("HOTMART_HOTTOK")
    try:
        payload = await request.json()
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="Payload inválido")
        header_token = request.headers.get("X-Hotmart-Hottok")
        if not verify_hotmart_hottok(payload, header_token, expected_token):
            if not expected_token:
                raise HTTPException(status_code=503, detail="Webhook não configurado")
            raise HTTPException(status_code=401, detail="Autenticação do webhook inválida")
        status = payload.get("status")
        if not isinstance(status, str) or status.lower() not in {
            "approved", "completed", "active", "refunded", "canceled", "cancelled", "expired", "overdue"
        } or not (payload.get("email") or payload.get("phone_number")):
            raise HTTPException(status_code=400, detail="Payload inválido")

        logger.info("Webhook Hotmart autenticado; evento de status recebido")
        result = await process_hotmart_webhook(payload, db)
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Erro interno ao processar webhook Hotmart", exc_info=True)
        raise HTTPException(status_code=500, detail="Não foi possível processar o webhook") from e

@api_router.get("/subscription/status/{user_id}")
async def get_subscription_status(user_id: str):
    from routes.commercial import status
    subscription = await status(db, user_id)
    prefs = await db.notification_preferences.find_one({"user_id": user_id}, {"_id": 0}) or {}
    return {**subscription, "is_subscriber": subscription["active"],
            "subscription_status": "active" if subscription["active"] else "inactive",
            "whatsapp_available": False, "whatsapp_enabled": False}

# Import and include NutriScan router
from routes.nutriscan import router as nutriscan_router
api_router.include_router(nutriscan_router, prefix="/nutriscan", tags=["nutriscan"])

# Import and include TTS router (ElevenLabs)
from routes.tts import router as tts_router
api_router.include_router(tts_router)

# Import and include Auth router
from routes.auth import router as auth_router, set_db as set_auth_db
set_auth_db(db)
api_router.include_router(auth_router, prefix="/auth", tags=["auth"])
from routes.privacy_requests import router as privacy_router, admin_router as privacy_admin_router
api_router.include_router(privacy_router)
api_router.include_router(privacy_admin_router)
from routes.legal_documents import router as legal_documents_router
api_router.include_router(legal_documents_router)

# Import and include Receitas router
from routes.receitas import router as receitas_router, set_db as set_receitas_db
set_receitas_db(db)
api_router.include_router(receitas_router, prefix="/receitas", tags=["receitas"])

# Import and include Jornada router
from routes.jornada import router as jornada_router
api_router.include_router(jornada_router)

# Import and include Perfil router
from routes.perfil import router as perfil_router
api_router.include_router(perfil_router)

# Import and include Relatorio router
from routes.relatorio import router as relatorio_router
api_router.include_router(relatorio_router)

# Import and include Planejamento router (Gerador de Dia Estratégico)
from routes.planejamento import router as planejamento_router
api_router.include_router(planejamento_router)

# Import and include Radar Diário router
from routes.radar import router as radar_router
api_router.include_router(radar_router, prefix="/radar", tags=["radar"])

# Import and include Painel do Dia router
from routes.painel import router as painel_router
api_router.include_router(painel_router, prefix="/painel", tags=["painel"])

# Import and include Favoritos router
from routes.favoritos import router as favoritos_router
api_router.include_router(favoritos_router, prefix="/favoritos", tags=["favoritos"])

# Import and include Insights router
from routes.insights import router as insights_router
api_router.include_router(insights_router, prefix="/insights", tags=["insights"])

# Import and include Painel Acesso Rápido router
from routes.painel_acesso_rapido import router as painel_acesso_rapido_router
api_router.include_router(painel_acesso_rapido_router, prefix="/painel", tags=["painel"])


# Import and include Retenção router (Sistema de Engajamento e LTV)
from routes.retencao import router as retencao_router, set_db as set_retencao_db
set_retencao_db(db)
api_router.include_router(retencao_router, prefix="/retencao", tags=["retencao"])

# Import and include Onboarding router
from routes.onboarding import router as onboarding_router
api_router.include_router(onboarding_router, prefix="/user/onboarding", tags=["onboarding"])

# Import and include Método 4R router
from routes.metodo_4r import router as metodo_4r_router, set_db as set_metodo_4r_db
set_metodo_4r_db(db)
api_router.include_router(metodo_4r_router, tags=["metodo-4r"])

# Import and include Configuração Inicial router (Fluxo Guiado Obrigatório)
from routes.configuracao_inicial import router as config_inicial_router, set_db as set_config_db
set_config_db(db)
api_router.include_router(config_inicial_router, prefix="/configuracao", tags=["configuracao"])

# Import and include Cora assistant router
from routes.cora import router as cora_router
api_router.include_router(cora_router)

# New journey state API; legacy routes remain registered and unchanged.
from routes.journey_v2 import router as journey_v2_router
api_router.include_router(journey_v2_router)

# Optional GLP-1 health tracking; handlers require explicit consent and scope records to JWT user.
from routes.glp1 import router as glp1_router
api_router.include_router(glp1_router)
from routes.glp1_seguranca import router as glp1_seguranca_router
api_router.include_router(glp1_seguranca_router)

# Reprograme V2 data APIs; additive only, preserving the approved frontend routes and flows.
from routes.reprograme_v2 import router as reprograme_v2_router, set_db as set_reprograme_v2_db
set_reprograme_v2_db(db)
api_router.include_router(reprograme_v2_router)
from routes.progresso import router as progresso_router
api_router.include_router(progresso_router)
from routes.account_sync import router as account_sync_router
api_router.include_router(account_sync_router)

# NOTA: Auth router já importado e registrado na linha 626-628 (removida duplicação)


# Include the router in the main app
from routes.biblioteca import router as biblioteca_router
api_router.include_router(biblioteca_router)

from routes.jejum import router as jejum_router
api_router.include_router(jejum_router)

from routes.meu_momento import router as meu_momento_router
api_router.include_router(meu_momento_router)

from routes.commercial import router as commercial_router
api_router.include_router(commercial_router)
from routes.private_content import router as private_content_router
api_router.include_router(private_content_router)
from routes.private_recipes import router as private_recipes_router
api_router.include_router(private_recipes_router)
from routes.community import router as community_router
api_router.include_router(community_router)
from routes.admin import router as admin_router, feedback_router
api_router.include_router(admin_router)
api_router.include_router(feedback_router)
from routes.freemium_metrics import router as freemium_analytics_router
api_router.include_router(freemium_analytics_router)
app.include_router(api_router)

# Middleware para no-cache em endpoints de auth
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

class NoCacheMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        # Nenhuma resposta da API deve permanecer em caches compartilhados.
        if request.url.path.startswith('/api/') or request.url.path == '/api':
            response.headers['Cache-Control'] = 'private, no-store, no-cache, must-revalidate, max-age=0'
            response.headers['Pragma'] = 'no-cache'
            response.headers['Expires'] = '0'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['Referrer-Policy'] = 'no-referrer'
        return response

app.add_middleware(NoCacheMiddleware)

@app.on_event("startup")
async def validate_security_configuration_and_indexes():
    # Falha cedo em produção quando a chave não foi provisionada.
    from routes.auth import validate_jwt_configuration
    validate_jwt_configuration()
    from routes.deployment import validate_deployment
    validate_deployment(os.environ)
    if is_production:
        from routes.private_content import validate_private_inventory
        validate_private_inventory()
    await db.founder_slots.create_index("user_id", unique=True)
    await db.commercial_orders.create_index("payment_id", unique=True, sparse=True)
    await db.commercial_orders.create_index([("user_id",1),("state",1)])
    await db.revoked_sessions.create_index("expires", expireAfterSeconds=0)
    await db.auth_attempts.create_index("expires", expireAfterSeconds=0)
    await db.freemium_analytics.create_index("expires", expireAfterSeconds=0)
    await db.privacy_deletion_requests.create_index([("created_at", 1), ("_id", 1)])
    await db.reprograme_progress.create_index([("user_id", 1), ("date", -1)], unique=True)
    await db.account_sync.create_index("user_id")
    from routes.query_indexes import ensure_query_indexes
    await ensure_query_indexes(db)
    # Índices de apoio à consulta; não únicos para não falhar em bancos antigos
    # que possam conter duplicatas legadas. A aplicação também deduplica inserções.
    try:
        await db.favoritos.create_index([("user_id", 1), ("tipo", 1), ("id_item", 1)], unique=True, name="favorito_usuario_recurso_unique")
        await db.insights_feedback.create_index([("user_id", 1), ("criado_em", -1)])
        await db.painel_tarefas.create_index([("user_id", 1), ("data", 1), ("id", 1)])
    except Exception:
        logging.getLogger(__name__).exception("Falha ao garantir índices auxiliares do painel")

cors_origins = [origin.strip() for origin in os.environ.get('CORS_ORIGINS', '').split(',') if origin.strip()]
cors_all_origins = cors_origins == ['*']

app.add_middleware(
    CORSMiddleware,
    allow_credentials=not cors_all_origins,
    allow_origins=cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
