"""Persistência da Jornada ReprogrAme-se V2.

A rota usa o utilizador autenticado no JWT e guarda um documento por
utilizador/jornada/semana. Não substitui nem altera a API legada /jornada.
"""
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from routes.authz import authenticated_user_id

router = APIRouter(prefix="/journey-v2", tags=["journey-v2"])


class JourneyStatePayload(BaseModel):
    state: Dict[str, Any] = Field(default_factory=dict)


def _safe_state(state: Dict[str, Any]) -> Dict[str, Any]:
    """Limita o tamanho do estado e remove a possibilidade de guardar IDs."""
    if len(str(state).encode("utf-8")) > 250_000:
        raise HTTPException(status_code=413, detail="O registo da semana é demasiado grande")
    cleaned = dict(state)
    cleaned.pop("user_id", None)
    cleaned.pop("userId", None)
    return cleaned


@router.get("/state/{week_id}")
async def get_journey_state(week_id: int, request: Request):
    if week_id < 1 or week_id > 12:
        raise HTTPException(status_code=400, detail="Semana inválida")
    user_id = authenticated_user_id(request)
    document = await request.app.state.db.journey_v2_states.find_one(
        {"user_id": user_id, "journey_id": "reprograme-se-v2", "week_id": week_id},
        {"_id": 0},
    )
    if not document:
        return {"exists": False, "week_id": week_id, "state": None}
    return {
        "exists": True,
        "week_id": week_id,
        "state": document.get("state", {}),
        "updated_at": document.get("updated_at"),
    }


@router.get("/summary")
async def get_journey_summary(request: Request):
    """Devolve apenas contagens de progresso; nunca devolve notas pessoais."""
    return await journey_summary_for_user(request, authenticated_user_id(request))


async def journey_summary_for_user(request: Request, user_id: str):
    cursor = request.app.state.db.journey_v2_states.find(
        {"user_id": user_id, "journey_id": "reprograme-se-v2"},
        {"_id": 0, "week_id": 1, "state": 1},
    )
    documents = await cursor.to_list(length=12)
    by_week = {week_id: 0 for week_id in range(1, 13)}
    for document in documents:
        week_id = document.get("week_id")
        if not isinstance(week_id, int) or not 1 <= week_id <= 12:
            continue
        state = document.get("state") or {}
        completed_days = state.get("completedDays", [])
        if isinstance(completed_days, list):
            count = sum(1 for value in completed_days if bool(value))
        elif isinstance(completed_days, dict):
            count = sum(1 for value in completed_days.values() if bool(value))
        else:
            count = 0
        if state.get("legacyCompleted") or state.get("completedWeek"):
            count = 7
        by_week[week_id] = min(7, count)

    completed_weeks = [week_id for week_id, count in by_week.items() if count >= 7]
    next_week = next((week_id for week_id, count in by_week.items() if count < 7), 12)
    return {
        "has_progress": bool(documents),
        "current_week": next_week,
        "completed_days": sum(by_week.values()),
        "completed_weeks": completed_weeks,
        "by_week": {str(week_id): count for week_id, count in by_week.items()},
    }


@router.put("/state/{week_id}")
async def save_journey_state(week_id: int, payload: JourneyStatePayload, request: Request):
    if week_id < 1 or week_id > 12:
        raise HTTPException(status_code=400, detail="Semana inválida")
    user_id = authenticated_user_id(request)
    state = _safe_state(payload.state)
    now = datetime.now(timezone.utc).isoformat()
    await request.app.state.db.journey_v2_states.update_one(
        {"user_id": user_id, "journey_id": "reprograme-se-v2", "week_id": week_id},
        {
            "$set": {"state": state, "updated_at": now},
            "$setOnInsert": {
                "user_id": user_id,
                "journey_id": "reprograme-se-v2",
                "week_id": week_id,
                "created_at": now,
            },
        },
        upsert=True,
    )
    return {"saved": True, "week_id": week_id, "state": state, "updated_at": now}


@router.put("/completed/{week_id}")
async def mark_completed_week(week_id: int, request: Request):
    """Merge only the completion flag. A concurrent edit to the notes survives."""
    if not 1 <= week_id <= 12:
        raise HTTPException(status_code=400, detail="Semana inválida")
    user_id = authenticated_user_id(request)
    now = datetime.now(timezone.utc).isoformat()
    await request.app.state.db.journey_v2_states.update_one(
        {"user_id": user_id, "journey_id": "reprograme-se-v2", "week_id": week_id},
        {"$set": {"state.legacyCompleted": True, "updated_at": now},
         "$setOnInsert": {"created_at": now}},
        upsert=True,
    )
    return {"saved": True, "week_id": week_id}
