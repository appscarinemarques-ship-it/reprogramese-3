"""Fail-closed launch configuration; no external calls or secret logging."""
from urllib.parse import urlsplit


def checkout_enabled(env):
    return env.get('ENABLE_CHECKOUT', '').strip().lower() == 'true'


def validate_deployment(env):
    from routes.freemium import validate_mode
    validate_mode(env)
    production = env.get('ENVIRONMENT', '').strip().lower() == 'production'
    if production:
        secret = env.get('JWT_SECRET', '')
        if len(secret) < 32 or secret.startswith('local-only-'):
            raise RuntimeError('JWT_SECRET precisa de pelo menos 32 caracteres e não pode ser a chave local.')
        if env.get('REQUIRE_PAID_ACCESS', 'true').lower() != 'true':
            raise RuntimeError('REQUIRE_PAID_ACCESS deve ser true em produção.')
        origins = [x.strip() for x in env.get('CORS_ORIGINS', '').split(',') if x.strip()]
        if any(not valid_origin(x) for x in origins):
            raise RuntimeError('CORS_ORIGINS deve conter somente origens HTTPS explícitas.')
    if checkout_enabled(env):
        if not valid_origin(env.get('PUBLIC_APP_URL', '').rstrip('/')):
            raise RuntimeError('PUBLIC_APP_URL deve ser uma origem HTTPS válida.')
        if not env.get('MP_ACCESS_TOKEN') or not env.get('MP_COLLECTOR_ID', '').isdigit():
            raise RuntimeError('Credenciais Mercado Pago ausentes ou inválidas.')
        if not env.get('MP_WEBHOOK_SECRET', '').strip():
            raise RuntimeError('MP_WEBHOOK_SECRET obrigatório para cobrança.')
        if production:
            if env.get('COMMERCIAL_HOMOLOGATED', '').lower() != 'true':
                raise RuntimeError('Homologação comercial obrigatória antes de ativar cobrança em produção.')
            from routes.legal_documents import configuration
            from fastapi import HTTPException
            try:
                docs = configuration(env)
            except HTTPException:
                docs = None
            if not docs or env.get('RP_LEGAL_APPROVED', '').lower() != 'true':
                raise RuntimeError('Documentos legais aprovados e publicados são obrigatórios antes de ativar cobrança em produção.')


def valid_origin(value):
    try:
        url = urlsplit(value)
        return bool(url.scheme == 'https' and url.hostname and not url.username and not url.password and not url.path and not url.query and not url.fragment and url.port != 0)
    except ValueError:
        return False
