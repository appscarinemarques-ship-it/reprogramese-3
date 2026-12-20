"""Fixed-window Mongo reservations, shared by workers. No raw IP/email in counters."""
import hashlib
import hmac
import os
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

WINDOW = 900
# Account limits and generous shared-network ceiling; tune against real traffic.
LIMITS = {'login': (15, 500), 'register': (5, 100), 'reset': (5, 100),
          'reset-confirm': (10, 100), 'deletion': (5, 100)}

async def reserve(db, secret, action, scope, identity, limit, moment=None):
    moment = moment or datetime.now(timezone.utc)
    bucket = int(moment.timestamp()) // WINDOW
    key = hmac.new(secret.encode(), f'rp-auth-v1\0{action}\0{scope}\0{identity}\0{bucket}'.encode(), hashlib.sha256).hexdigest()
    expiry = datetime.fromtimestamp((bucket+2)*WINDOW, tz=timezone.utc)
    try:
        try:
            await db.auth_attempts.update_one({'_id': key}, {'$setOnInsert': {'count': 0, 'expires': expiry}}, upsert=True)
        except DuplicateKeyError:
            pass  # Another worker initialized the same bucket.
        result = await db.auth_attempts.update_one({'_id': key, 'count': {'$lt': limit}}, {'$inc': {'count': 1}})
    except Exception:
        raise HTTPException(503, 'Serviço temporariamente indisponível.')
    if result.modified_count != 1:
        retry = max(1, int((bucket+1)*WINDOW - moment.timestamp())+1)
        raise HTTPException(429, 'Muitas tentativas. Tente novamente mais tarde.', headers={'Retry-After': str(retry)})

async def throttle(db, request, action, identity):
    from routes.auth import get_jwt_secret
    secret = get_jwt_secret()
    account_limit, network_limit = LIMITS[action]
    try:
        network_limit = int(os.getenv('RP_AUTH_NETWORK_LIMIT', str(network_limit)))
        if not 1 <= network_limit <= 100000:
            raise ValueError()
    except ValueError:
        raise HTTPException(503, 'Serviço temporariamente indisponível.')
    # Do not trust client-supplied X-Forwarded-For. Verify ASGI proxy settings in staging.
    host = getattr(request.client, 'host', None) or 'unknown'
    moment = datetime.now(timezone.utc)
    await reserve(db, secret, action, 'network', host, network_limit, moment)
    await reserve(db, secret, action, 'identity', str(identity).strip().casefold(), account_limit, moment)
