"""Insights semanais calculados somente a partir de dados do usuário autenticado.
Fontes: daily_symptoms, nutrition_meals, jornada_perfil/jornada e insights_feedback.
"""
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, ConfigDict
from routes.authz import require_owner
import uuid

router = APIRouter()

class Insight(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    tipo: str
    titulo: str
    descricao: str
    confianca: str
    dados_base: Optional[Dict] = None
    criado_em: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InsightsSemanal(BaseModel):
    insights: List[Insight]
    periodo: Dict[str, str]
    total_registros: int

@router.get("/semanais", response_model=InsightsSemanal)
async def get_insights_semanais(request: Request, user_id: str):
    owner = require_owner(request, user_id)
    db = request.app.state.db
    fim = datetime.now(timezone.utc).date()
    inicio = fim - timedelta(days=7)
    inicio_iso, fim_iso = inicio.isoformat(), fim.isoformat()
    symptoms = await db.daily_symptoms.find({"user_id": owner, "date": {"$gte": inicio_iso, "$lte": fim_iso}}, {"_id": 0}).sort("date", 1).to_list(100)
    meals = await db.nutrition_meals.find({"user_id": owner, "timestamp": {"$gte": inicio_iso}}, {"_id": 0}).to_list(1000)
    journey = await db.jornada_perfil.find_one({"user_id": owner}, {"_id": 0}) or await db.jornada.find_one({"user_id": owner}, {"_id": 0}) or {}
    insights = []
    if len(symptoms) >= 3:
        for field, label, favorable in (("energia", "energia", "alta"), ("sono", "qualidade do sono", "alta"), ("inchaco", "inchaço", "baixa")):
            values = [float(row[field]) for row in symptoms if isinstance(row.get(field), (int, float))]
            if len(values) >= 3:
                avg = round(sum(values) / len(values), 1)
                if (field == "inchaco" and avg <= 2.5) or (field != "inchaco" and avg >= 3.8):
                    insights.append(Insight(id=f"sym-{field}-{inicio_iso}", tipo="melhoria" if field == "inchaco" else "padrao", titulo=f"Registro de {label}", descricao=f"Nos {len(values)} registros desta semana, a média de {label} foi {avg}/5.", confianca="media", dados_base={"campo": field, "media": avg, "amostra": len(values)}))
    meal_days = len({str(m.get("timestamp", ""))[:10] for m in meals if m.get("timestamp")})
    if len(meals) >= 3:
        insights.append(Insight(id=f"nutrition-{inicio_iso}", tipo="padrao", titulo="Registros de alimentação", descricao=f"Você registrou {len(meals)} refeições em {meal_days} dias nos últimos sete dias.", confianca="alta", dados_base={"refeicoes": len(meals), "dias_com_registro": meal_days}))
    completed = journey.get("tarefas_concluidas")
    if isinstance(completed, list) and completed:
        insights.append(Insight(id=f"journey-{inicio_iso}", tipo="conquista", titulo="Progresso da jornada", descricao=f"Há {len(completed)} tarefas concluídas registradas na sua jornada.", confianca="media", dados_base={"tarefas_concluidas": len(completed)}))
    total = len(symptoms) + len(meals)
    return InsightsSemanal(insights=insights, periodo={"inicio": inicio_iso, "fim": fim_iso}, total_registros=total)

@router.post("/feedback")
async def enviar_feedback_insight(request: Request, insight_id: str, user_id: str, util: bool, comentario: Optional[str] = None):
    owner = require_owner(request, user_id)
    if not insight_id or len(insight_id) > 200 or (comentario and len(comentario) > 2000):
        raise HTTPException(status_code=422, detail="Feedback inválido")
    doc = {"id": str(uuid.uuid4()), "user_id": owner, "insight_id": insight_id,
           "util": util, "comentario": comentario,
           "criado_em": datetime.now(timezone.utc).isoformat()}
    await request.app.state.db.insights_feedback.insert_one(doc)
    return {"success": True, "insight_id": insight_id, "feedback_registrado": True}
