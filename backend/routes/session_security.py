"""Purpose-bound media grants; recheck account, revocation and paid entitlement."""
from datetime import datetime, timezone
import hashlib
import hmac
import time
import jwt
from fastapi import HTTPException


def session_id(token, claims):
    return claims.get('sid') or hashlib.sha256(token.encode()).hexdigest()


async def validate_session(db, uid, sid, issued):
    if not isinstance(uid, str) or not uid or not isinstance(sid, str) or not sid or not isinstance(issued, (int, float)) or isinstance(issued, bool):
        raise HTTPException(401, 'Sessão inválida')
    if await db.revoked_sessions.find_one({'_id': sid}, {'_id': 1}):
        raise HTTPException(401, 'Sessão encerrada')
    account = await db.users.find_one({'user_id': uid}, {'password_reset_at': 1})
    if not account:
        raise HTTPException(401, 'Conta não encontrada')
    changed = account.get('password_reset_at')
    if changed:
        if isinstance(changed, str):
            try: changed = datetime.fromisoformat(changed.replace('Z', '+00:00'))
            except ValueError: raise HTTPException(401, 'Sessão inválida')
        if changed.tzinfo is None: changed = changed.replace(tzinfo=timezone.utc)
        if issued <= changed.timestamp():
            raise HTTPException(401, 'Entre novamente após a alteração da senha')
    return uid


def grant_key(secret, purpose):
    return hmac.new(secret.encode(), ('reprograme-grant-v2:' + purpose).encode(), hashlib.sha256).digest()


def issue_grant(secret, purpose, claims, sid, lifetime, **resource):
    expires = min(int(time.time()) + lifetime, int(claims['exp']))
    return jwt.encode({**resource, 'sub': str(claims['user_id']), 'sid': sid,
                       'session_iat': claims['iat'], 'aud': purpose, 'exp': expires},
                      grant_key(secret, purpose), algorithm='HS256')


def read_grant(secret, purpose, token):
    try:
        claims = jwt.decode(token, grant_key(secret, purpose), algorithms=['HS256'], audience=purpose,
                            options={'require': ['sub', 'sid', 'session_iat', 'aud', 'exp']})
        if not isinstance(claims['session_iat'], (int, float)) or isinstance(claims['session_iat'], bool):
            raise ValueError('invalid session issuance')
        return claims
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise HTTPException(401, 'Sessão de conteúdo inválida ou expirada')
