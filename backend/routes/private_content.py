"""Serve only the 37 build-staged weekly assets, never arbitrary paths."""
import re
from pathlib import Path
from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import FileResponse
from routes.auth import get_jwt_secret, verify_jwt_token
from routes.commercial import access_required, status
from routes.session_security import issue_grant, read_grant, validate_session

router = APIRouter(prefix='/content', tags=['private-content'])
ROOT = Path(__file__).resolve().parents[1] / 'data' / 'private_weekly'
COOKIE = '__Host-rp_weekly'
PURPOSE = 'rp-weekly'
FILENAME = re.compile(r'semana-(?:[1-9]|1[0-2])-[a-z0-9-]+\.(?:html|js|css)')
def validate_private_inventory():
    files = [p for p in ROOT.glob('*') if FILENAME.fullmatch(p.name) and p.is_file() and not p.is_symlink()]
    if {ext:sum(p.suffix == ext for p in files) for ext in ('.html','.js','.css')} != {'.html':12,'.js':13,'.css':12}:
        raise RuntimeError('Conteúdo exclusivo não preparado: execute npm run build antes de iniciar o backend em produção.')

HEADERS = {'Cache-Control':'private, no-store, max-age=0', 'X-Content-Type-Options':'nosniff', 'Content-Security-Policy':"frame-ancestors 'self' https://*.emergentagent.com https://*.emergent.sh https://*.emergent.host", 'Referrer-Policy':'no-referrer'}

async def require_paid(db, uid, filename=None):
    from routes.freemium import enabled, tier
    if enabled():
        if await tier(db, uid) == 'premium':
            return
        if filename and filename.startswith('semana-1-'):
            return
        raise HTTPException(403, 'Conteúdo Premium')
    if access_required() and not (await status(db, uid))['active']:
        raise HTTPException(403, 'Assinatura ativa necessária')

@router.post('/session')
async def content_session(request: Request, response: Response):
    # The shared API dependency already validated the Bearer and subscription.
    token = request.headers.get('Authorization', '')[7:].strip()
    claims = verify_jwt_token(token)
    grant = issue_grant(get_jwt_secret(), PURPOSE, claims, request.state.session_id, 600)
    response.set_cookie(COOKIE, grant, max_age=600, path='/', secure=True, httponly=True, samesite='strict')
    return {'ready': True}

@router.get('/weekly/{filename}')
async def weekly_asset(filename: str, request: Request):
    if not FILENAME.fullmatch(filename):
        raise HTTPException(404, 'Conteúdo não encontrado')
    claims = read_grant(get_jwt_secret(), PURPOSE, request.cookies.get(COOKIE, ''))
    db = request.app.state.db
    uid = await validate_session(db, claims['sub'], claims['sid'], claims['session_iat'])
    await require_paid(db, uid, filename)
    path = ROOT / filename
    if not path.is_file() or path.is_symlink():
        raise HTTPException(404, 'Conteúdo não encontrado')
    return FileResponse(path, headers=HEADERS)
