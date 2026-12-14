"""Gate do Meu Momento. Nenhuma resposta ou reflexão é enviada ou armazenada."""
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from routes.authz import authenticated_user_id

router = APIRouter(prefix='/meu-momento', tags=['meu-momento'])

@router.get('/acesso')
async def access(request: Request):
    uid = authenticated_user_id(request)
    enabled = True
    return JSONResponse({'enabled': enabled, 'user_id': uid}, headers={'Cache-Control': 'private, no-store'})
