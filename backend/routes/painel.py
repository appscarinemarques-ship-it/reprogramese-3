"""Painel diário. Collections: users, perfil_nutricional, nutrition_goals,
nutrition_meals, daily_symptoms, radar_diario, jornada_perfil e painel_tarefas.
Tarefas geradas sob demanda ficam em painel_tarefas, chaveadas por usuário/data.
"""
from datetime import datetime, timezone
from typing import Optional, List, Dict
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, ConfigDict
from routes.authz import require_owner

router = APIRouter()

class TarefaDoDia(BaseModel):
    id: str
    titulo: str
    tipo: str
    concluida: bool = False
    prioridade: int = 1

class ResumoRadar(BaseModel):
    respondido_hoje: bool
    energia: Optional[str] = None
    humor: Optional[str] = None

class JejumStatus(BaseModel):
    ativo: bool
    inicio: Optional[str] = None
    fim: Optional[str] = None
    horas_restantes: Optional[int] = None

class PainelDoDia(BaseModel):
    model_config = ConfigDict(extra="ignore")
    fase_ativa: Optional[Dict] = None
    tarefas_do_dia: List[TarefaDoDia] = Field(default_factory=list)
    meta_calorias: Optional[int] = None
    meta_proteina: Optional[int] = None
    jejum_ativo: JejumStatus = Field(default_factory=lambda: JejumStatus(ativo=False))
    resumo_radar_diario: ResumoRadar = Field(default_factory=lambda: ResumoRadar(respondido_hoje=False))
    data: str = Field(default_factory=lambda: datetime.now(timezone.utc).date().isoformat())


def _phase(user: dict, journey: dict) -> Optional[dict]:
    phase = journey or user.get("jornada_perfil") or {}
    week = phase.get("semana_atual") or phase.get("semana") or phase.get("semana_atual_numero")
    if not week:
        return None
    return {"nome": phase.get("fase_ativa") or phase.get("fase") or f"Semana {week}",
            "status": phase.get("status", "ativa"), "etapa": week,
            "total_etapas": 8, "progresso": phase.get("progresso", 0)}

@router.get("/hoje", response_model=PainelDoDia)
async def get_painel_hoje(request: Request, user_id: str):
    owner = require_owner(request, user_id)
    db = request.app.state.db
    today = datetime.now(timezone.utc).date().isoformat()
    user = await db.users.find_one({"user_id": owner}, {"_id": 0}) or {}
    journey = await db.jornada_perfil.find_one({"user_id": owner}, {"_id": 0}) or {}
    perfil = await db.perfil_nutricional.find_one({"user_id": owner}, {"_id": 0}) or {}
    goals = await db.nutrition_goals.find_one({"user_id": owner, "date": today}, {"_id": 0}) or {}
    if not goals:
        goals = {"target_calories": perfil.get("calorias_diarias_meta"), "target_protein": perfil.get("proteina_diaria_meta")}
    tasks = await db.painel_tarefas.find({"user_id": owner, "data": today}, {"_id": 0}).to_list(100)
    if not tasks:
        # Apenas tarefas derivadas de dados efetivamente existentes; sem inserir na consulta.
        tasks = []
        symptom = await db.daily_symptoms.find_one({"user_id": owner, "date": today}, {"_id": 0})
        if not symptom:
            tasks.append({"id": "registrar-sintomas", "titulo": "Registrar sintomas no Radar", "tipo": "medicao", "concluida": False, "prioridade": 1})
        meals = await db.nutrition_meals.count_documents({"user_id": owner, "timestamp": {"$gte": today}})
        if not meals:
            tasks.append({"id": "registrar-refeicao", "titulo": "Registrar uma refeição no NutriScan", "tipo": "habito", "concluida": False, "prioridade": 2})
        for task in tasks:
            await db.painel_tarefas.update_one(
                {"user_id": owner, "data": today, "id": task["id"]},
                {"$setOnInsert": {**task, "user_id": owner, "data": today}},
                upsert=True,
            )
        tasks = await db.painel_tarefas.find({"user_id": owner, "data": today}, {"_id": 0}).to_list(100)
    radar = await db.daily_symptoms.find_one({"user_id": owner, "date": today}, {"_id": 0})
    if not radar:
        radar = await db.radar_diario.find_one({"user_id": owner, "data": today}, {"_id": 0})
    fast = user.get("jejum_ativo") or {}
    if not isinstance(fast, dict):
        fast = {}
    return PainelDoDia(fase_ativa=_phase(user, journey), tarefas_do_dia=tasks,
        meta_calorias=goals.get("target_calories"), meta_proteina=goals.get("target_protein"),
        jejum_ativo=JejumStatus(ativo=bool(fast.get("ativo", False)), inicio=fast.get("inicio"), fim=fast.get("fim"), horas_restantes=fast.get("horas_restantes")),
        resumo_radar_diario=ResumoRadar(respondido_hoje=bool(radar), energia=str(radar.get("energia")) if radar and radar.get("energia") is not None else None,
                                        humor=str(radar.get("humor")) if radar and radar.get("humor") is not None else None), data=today)

@router.post("/tarefa/{tarefa_id}/concluir")
async def marcar_tarefa_concluida(tarefa_id: str, request: Request, user_id: str):
    owner = require_owner(request, user_id)
    db = request.app.state.db
    today = datetime.now(timezone.utc).date().isoformat()
    result = await db.painel_tarefas.update_one({"user_id": owner, "data": today, "id": tarefa_id}, {"$set": {"concluida": True, "concluida_em": datetime.now(timezone.utc).isoformat()}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    return {"success": True, "tarefa_id": tarefa_id, "concluida": True}
