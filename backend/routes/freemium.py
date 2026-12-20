"""V11 phase 1: opt-in staging policy. Never infer paid access from the client.
Production activation is intentionally forbidden until all content is protected.
"""
import os
from fastapi import HTTPException

FREE_AI = {'cora': 3, 'nutriscan': 1, 'tts': 0}
FREE_BOOK = 'peso-invisivel'
# Approved product policy, not a claim that all these features are implemented.
PRODUCT_POLICY = {
    'free_weeks': 1, 'free_recipes': 50, 'free_planning_days': 1,
    'free_behavior_tools': 2, 'free_books': [FREE_BOOK],
    'free_ai_lifetime_attempts': FREE_AI,
    'annual_price_cents': 14700, 'annual_months': 12,
    'free_expiry': None, 'free_card_required': False,
    'web_auto_renew': False,
}

def enabled(env=None):
    env = os.environ if env is None else env
    return env.get('RP_FREEMIUM_STAGING', 'false').strip().lower() == 'true'

def validate_mode(env):
    if not enabled(env):
        return
    if env.get('ENVIRONMENT', '').strip().lower() != 'staging':
        raise RuntimeError('Freemium V11 parcial: somente ENVIRONMENT=staging.')
    if env.get('ENABLE_CHECKOUT', '').strip().lower() == 'true':
        raise RuntimeError('Freemium V11 parcial: checkout deve permanecer desativado.')
    if env.get('REQUIRE_PAID_ACCESS', 'true').strip().lower() != 'true':
        raise RuntimeError('Não desative a proteção legada para testar Freemium.')

async def tier(db, uid):
    from routes.commercial import status
    return 'premium' if (await status(db, uid))['active'] else 'essencial'

async def require_premium(db, uid):
    if enabled() and await tier(db, uid) != 'premium':
        raise HTTPException(403, 'Recurso Premium. Seus registros pessoais permanecem disponíveis.')

# These families are owner-authenticated by the existing authz and handlers.
# Unclassified routes remain blocked for free accounts, rather than opening them
# indiscriminately. Catalog/advanced planning are intentionally not yet released.
FREE_FAMILIES = (
    '/api/auth/', '/api/commercial/', '/api/configuracao/', '/api/subscription/',
    '/api/perfil/', '/api/progresso', '/api/notifications/', '/api/symptoms/',
    '/api/user/', '/api/questionnaire/', '/api/sync/', '/api/glp1/',
    '/api/glp1-seguranca/', '/api/cora/', '/api/jejum/', '/api/meu-momento/',
    '/api/favoritos/', '/api/community/', '/api/content/session', '/api/nutrition/catalog',
    '/api/biblioteca/acesso', '/api/biblioteca/livros/', '/api/biblioteca/audio-ticket/', '/api/biblioteca/samples/',
    '/api/nutriscan/package-reader/access', '/api/nutriscan/package-reader/product/', '/api/nutriscan/meals/', '/api/nutriscan/goals/', '/api/nutriscan/analyze',
    '/api/reprograme/v2/preferences/', '/api/reprograme/v2/profile/',
    '/api/reprograme/v2/daily/', '/api/reprograme/v2/glp1/',
    '/api/reprograme/v2/symptoms', '/api/reprograme/v2/nutrition/meals/',
    '/api/reprograme/v2/account-data/', '/api/journey-v2/summary',
    '/api/journey-v2/state/', '/api/journey-v2/completed/',
    '/api/receitas/favoritos/', '/api/receitas/lista-compras/',
)

def free_route(path, method):
    # A former subscriber can read existing personal journey records, but not
    # mark additional premium weeks completed. Actual content has a separate gate.
    if path.startswith(('/api/journey-v2/state/', '/api/journey-v2/completed/')):
        if method == 'GET' and path.startswith('/api/journey-v2/state/'):
            return True
        return path.rsplit('/', 1)[-1] == '1'
    # Automatic shopping-list generation remains gated until recipe enforcement.
    if path.startswith('/api/receitas/lista-compras/') and path.endswith('/gerar'):
        return False
    return any(path.startswith(p) if p.endswith('/') else path == p or path.startswith(p + '/') for p in FREE_FAMILIES)

async def authorize_free_route(db, uid, path, method):
    if await tier(db, uid) == 'premium' or free_route(path, method):
        return
    raise HTTPException(403, 'Recurso Premium ou ainda não liberado na homologação Freemium.')
