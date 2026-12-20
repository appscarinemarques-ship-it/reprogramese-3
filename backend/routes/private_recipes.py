"""Catalog export served by authenticated entitlement. No static public fallback."""
import json
from functools import lru_cache
from pathlib import Path
from fastapi import APIRouter, Request, Response, HTTPException
from routes.authz import authenticated_user_id
from routes.freemium import enabled, tier
from routes.commercial import access_required, status
router = APIRouter(prefix='/nutrition', tags=['private-recipes'])
ROOT=Path(__file__).resolve().parents[1]/'data'
@lru_cache(maxsize=1)
def inventory():
    data=json.loads((ROOT/'private_recipe_catalog.json').read_text())
    free=set(json.loads((ROOT/'freemium_recipe_ids.json').read_text()))
    ids={str(x['id']) for x in data['recipes']}
    if len(ids)!=593 or len(free)!=50 or not free<=ids or set(data['plans'])!={str(i) for i in range(1,10)}:
        raise RuntimeError('Inventário alimentar incompleto')
    return data,free

def entitled_catalog(essential):
    data,free=inventory()
    if not essential:
        return data
    week=data['plans']['1']
    return {'recipes':[x for x in data['recipes'] if str(x['id']) in free], 'basic_ids':[x for x in data['basic_ids'] if x in free], 'plans':{'1':{'plan':{'1':week['plan']['1']},'shopping':[]}}}

@router.get('/catalog')
async def catalog(request:Request,response:Response):
    uid=authenticated_user_id(request);db=request.app.state.db
    response.headers['Cache-Control']='private, no-store, max-age=0'
    if enabled():
        essential=await tier(db,uid)!='premium'
    else:
        if access_required() and not (await status(db,uid))['active']:
            raise HTTPException(403,'Assinatura ativa necessária')
        essential=False
    return entitled_catalog(essential)
