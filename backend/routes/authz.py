"""Dependências compartilhadas para autenticação JWT e autorização por proprietário."""
from fastapi import HTTPException, Request
from typing import Optional
from routes.session_security import session_id, validate_session
from routes import auth
from routes.auth import verify_jwt_token


_PUBLIC_ROUTES = {
    ("GET", "/api/health"),
    ("GET", "/api/auth/legal-documents"),
    ("GET", "/api/commercial/plans"),
    ("POST", "/api/commercial/webhook"),
    ("GET", "/api/"),
    ("POST", "/api/auth/registrar"),
    ("POST", "/api/auth/login"),
    ("POST", "/api/auth/password-reset"),
    ("POST", "/api/auth/password-reset/confirm"),
    ("GET", "/api/receitas/"),
    ("GET", "/api/receitas/por-fase/{fase}"),
    ("GET", "/api/receitas/cardapio-fase/{fase}"),
    ("GET", "/api/receitas/count"),
    ("GET", "/api/receitas/fases-4r/list"),
    ("GET", "/api/receitas/{receita_id}"),
    ("GET", "/api/receitas/categorias/list"),
    ("GET", "/api/receitas/objetivos/list"),
    ("GET", "/api/notifications/rituals"),
    ("GET", "/api/tts/health"),
    ("GET", "/api/tts/voices"),
}


def authenticated_user_id(request: Request) -> str:
    """Retorna o user_id validado no JWT; nunca aceita token legado como user_id."""
    header = request.headers.get("Authorization", "")
    if not header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Autenticação necessária")
    token = header[7:].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Autenticação necessária")
    payload = verify_jwt_token(token)
    user_id = payload.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Token inválido")
    return str(user_id)


def require_owner(request: Request, requested_user_id: str) -> str:
    """Valida que o identificador solicitado pertence ao portador do JWT."""
    authenticated_id = authenticated_user_id(request)
    if requested_user_id != authenticated_id:
        raise HTTPException(status_code=403, detail="Acesso não autorizado")
    return authenticated_id


def _is_public_route(request: Request) -> bool:
    """Permite apenas rotas públicas declaradas por método e template FastAPI."""
    route = request.scope.get("route")
    route_path = getattr(route, "path", None)
    return (request.method.upper(), route_path) in _PUBLIC_ROUTES


async def authorize_request_user(request: Request) -> Optional[str]:
    """Exige JWT em /api e verifica IDs conhecidos em path, query e JSON.

    Webhooks ficam fora do JWT de usuário, mas devem autenticar o provedor dentro
    do handler. Rotas públicas são explicitamente enumeradas em _PUBLIC_ROUTES.
    Corpos JSON são lidos através de Request.json(), que mantém o body em cache;
    uploads/formulários/streams não são lidos por esta dependência.
    """
    if request.method.upper() == "POST" and request.url.path == "/api/webhooks/hotmart":
        return None
    # A rota de mídia valida um ingresso exclusivo, não um JWT de sessão.
    if request.method.upper() == "GET" and getattr(request.scope.get("route"), "path", None) == "/api/biblioteca/audio-stream/{book_id}/{track_id}":
        return None
    if request.method.upper() == "GET" and getattr(request.scope.get("route"), "path", None) == "/api/content/weekly/{filename}":
        return None  # Handler validates a purpose-bound cookie and subscription.
    from routes.freemium import enabled as freemium_enabled
    if _is_public_route(request) and not (freemium_enabled() and request.url.path.startswith("/api/receitas/")):
        return None

    uid = authenticated_user_id(request)
    token = request.headers["Authorization"][7:].strip()
    claims = verify_jwt_token(token)
    sid = session_id(token, claims)
    await validate_session(auth.db, uid, sid, claims['iat'])
    request.state.session_id = sid
    keys = {"user_id", "userId", "novo_user_id", "usuario_id"}

    def check(key, value):
        if key in keys and value is not None and str(value) != uid:
            raise HTTPException(status_code=403, detail="Acesso não autorizado")

    for key, value in request.path_params.items():
        check(key, value)
    for key, value in request.query_params.multi_items():
        check(key, value)
    if "application/json" in request.headers.get("content-type", "").lower():
        try:
            pending = [await request.json()]
        except (ValueError, UnicodeDecodeError):
            pending = []
        while pending:
            value = pending.pop()
            if isinstance(value, dict):
                for key, child in value.items():
                    check(key, child)
                    pending.append(child)
            elif isinstance(value, list):
                pending.extend(value)
    from routes.commercial import status, access_required
    path = request.url.path
    if path.startswith('/api/admin/'):
        from routes.admin_access import require_admin
        await require_admin(request)
        return uid
    if freemium_enabled():
        from routes.freemium import authorize_free_route
        await authorize_free_route(auth.db, uid, path, request.method.upper())
        return uid
    if access_required() and not path.startswith(('/api/auth/', '/api/commercial/', '/api/configuracao/status/', '/api/subscription/status/')):
        if not (await status(auth.db, uid))['active']:
            raise HTTPException(403, detail="Assinatura ativa necessária")
    return uid
