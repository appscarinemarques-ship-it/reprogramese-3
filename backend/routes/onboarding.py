from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from datetime import datetime, timezone
from typing import Optional

router = APIRouter()

class OnboardingNome(BaseModel):
    user_id: str
    nome_preferido: str

class OnboardingWhatsApp(BaseModel):
    user_id: str
    whatsapp_opt_in: bool
    whatsapp_numero: Optional[str] = None

class IntroducaoConcluida(BaseModel):
    user_id: str

class RadarConcluido(BaseModel):
    user_id: str
    fase_atual: str

@router.post("/nome")
async def salvar_nome_preferido(input: OnboardingNome, request: Request):
    """Salva nome preferido do usuário"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    # Atualizar no perfil do usuário
    await db.users.update_one(
        {"user_id": input.user_id},
        {
            "$set": {
                "nome_preferido": input.nome_preferido,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "nome_preferido": input.nome_preferido}

@router.post("/whatsapp")
async def salvar_whatsapp(input: OnboardingWhatsApp, request: Request):
    """Salva preferência de WhatsApp"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    update_data = {
        "whatsapp_opt_in": input.whatsapp_opt_in,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    if input.whatsapp_numero:
        update_data["whatsapp_numero"] = input.whatsapp_numero
    
    # Atualizar no perfil do usuário
    await db.users.update_one(
        {"user_id": input.user_id},
        {"$set": update_data}
    )
    
    return {"success": True, "whatsapp_opt_in": input.whatsapp_opt_in}

@router.post("/complete")
async def completar_onboarding(user_id: str, request: Request):
    """Marca onboarding como completo"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    await db.users.update_one(
        {"user_id": user_id},
        {
            "$set": {
                "onboarding_completed": True,
                "onboarding_completed_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "onboarding_completed": True}

@router.post("/introducao/complete")
async def completar_introducao(input: IntroducaoConcluida, request: Request):
    """Marca introdução como concluída"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    await db.users.update_one(
        {"user_id": input.user_id},
        {
            "$set": {
                "introducao_concluida": True,
                "introducao_concluida_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "introducao_concluida": True}

@router.post("/radar/complete")
async def completar_radar(input: RadarConcluido, request: Request):
    """Marca radar como concluído e salva fase"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    await db.users.update_one(
        {"user_id": input.user_id},
        {
            "$set": {
                "radar_concluido": True,
                "fase_atual": input.fase_atual,
                "radar_concluido_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "radar_concluido": True, "fase_atual": input.fase_atual}

@router.get("/status/{user_id}")
async def verificar_onboarding(user_id: str, request: Request):
    """Verifica status completo do usuário"""
    db = request.app.state.db if hasattr(request.app.state, 'db') else None
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")
    
    user = await db.users.find_one(
        {"user_id": user_id},
        {
            "onboarding_completed": 1, 
            "nome_preferido": 1, 
            "whatsapp_opt_in": 1,
            "introducao_concluida": 1,
            "radar_concluido": 1,
            "fase_atual": 1,
            "_id": 0
        }
    )
    
    if not user:
        return {
            "onboarding_completed": False,
            "nome_preferido": None,
            "whatsapp_opt_in": False,
            "introducao_concluida": False,
            "radar_concluido": False,
            "fase_atual": None
        }
    
    return {
        "onboarding_completed": user.get("onboarding_completed", False),
        "nome_preferido": user.get("nome_preferido"),
        "whatsapp_opt_in": user.get("whatsapp_opt_in", False),
        "introducao_concluida": user.get("introducao_concluida", False),
        "radar_concluido": user.get("radar_concluido", False),
        "fase_atual": user.get("fase_atual")
    }
