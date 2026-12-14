"""Acesso ao módulo opcional de educação e registro de intervalos. Sem armazenar dados de saúde."""
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from routes.authz import authenticated_user_id
from routes.journey_v2 import journey_summary_for_user

router = APIRouter(prefix='/jejum', tags=['jejum'])

@router.get('/acesso')
async def access(request: Request):
    uid = authenticated_user_id(request)
    week = None
    try:
        value = (await journey_summary_for_user(request, uid)).get('current_week')
        if isinstance(value, int) and 1 <= value <= 12:
            week = value
    except Exception:
        pass
    return JSONResponse({'enabled': True, 'current_week': week, 'user_id': uid}, headers={'Cache-Control': 'private, no-store'})
