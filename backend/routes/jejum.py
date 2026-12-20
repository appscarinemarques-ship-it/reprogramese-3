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

@router.get('/perfil-seguranca')
async def profile_safety(request: Request):
    """Return minimal known safety signals; missing data is never clearance."""
    from datetime import date
    from routes.freemium import enabled, tier
    uid=authenticated_user_id(request)
    db=request.app.state.db
    row=await db.users.find_one({'user_id':uid},{'_id':0,'data_nascimento':1,'perfil_saude.uso_glp1':1}) or {}
    reasons=[]
    try:
        born=date.fromisoformat(row.get('data_nascimento') or '')
        today=date.today()
        age=today.year-born.year-((today.month,today.day)<(born.month,born.day))
        if age<18: reasons.append('idade')
    except (TypeError,ValueError): pass
    if (row.get('perfil_saude') or {}).get('uso_glp1')=='uso_atual': reasons.append('glp1')
    essential=enabled() and await tier(db,uid)=='essencial'
    return JSONResponse({'known_risk':bool(reasons),'recording_available':not essential,'reasons':reasons},headers={'Cache-Control':'private, no-store'})
