"""Server-side request budgets. Not a billing/token ledger: provider may bill failed requests."""
import hashlib
import logging
import os
from datetime import datetime, timezone
from fastapi import HTTPException

DEFAULTS = {'cora': 40, 'nutriscan': 10}

def model_config(feature):
    if feature not in DEFAULTS:
        raise ValueError('Unknown AI feature')
    prefix = 'RP_AI_' + feature.upper()
    provider = os.getenv(prefix+'_PROVIDER', 'openai').strip()
    model = os.getenv(prefix+'_MODEL', 'gpt-4o').strip()
    if not provider or not model or len(provider)>40 or len(model)>120:
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')
    return provider, model

def request_limit(feature):
    try:
        n = int(os.getenv('RP_AI_'+feature.upper()+'_MONTHLY_LIMIT', str(DEFAULTS[feature])))
        if not 0 <= n <= 10000:
            raise ValueError()
        return n
    except (ValueError, KeyError):
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')

def reservation_key(owner, feature, period):
    return hashlib.sha256(f'{owner}\0{feature}\0{period}'.encode()).hexdigest()

async def _reserve(db, owner, feature, limit, now=None, *, lifetime=False):
    """Atomic reservation, shared across workers via Mongo _id. Count attempts before provider call."""
    if limit == 0:
        raise HTTPException(429, 'Limite de IA atingido. Continue com os recursos sem IA.')
    if db is None or not owner:
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')
    period = 'lifetime' if lifetime else (now or datetime.now(timezone.utc)).strftime('%Y-%m')
    key = reservation_key(owner, feature, period)
    try:
        collection = db.ai_request_budget
        # Initialize once, then perform a conditional atomic increment. No health data stored.
        await collection.update_one({'_id':key}, {'$setOnInsert':{'count':0,'feature':feature,'period':period}}, upsert=True)
        result = await collection.update_one({'_id':key,'count':{'$lt':limit}}, {'$inc':{'count':1}})
    except Exception:
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')
    if result.modified_count != 1:
        raise HTTPException(429, 'Experiências gratuitas de IA utilizadas. Continue com os recursos sem IA.' if lifetime else 'Limite mensal de IA atingido. Continue com os recursos sem IA.')


def optional_global_limit(feature):
    raw = os.getenv('RP_AI_'+feature.upper()+'_GLOBAL_MONTHLY_LIMIT', '').strip()
    if not raw:
        return None
    try:
        value = int(raw)
        if not 0 <= value <= 10000000:
            raise ValueError()
        return value
    except ValueError:
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')

async def reserve_ai_call(db, owner, feature, now=None):
    limit = request_limit(feature)
    global_limit = optional_global_limit(feature)
    moment = now or datetime.now(timezone.utc)
    if global_limit == 0:
        raise HTTPException(429, 'Serviço temporariamente no limite de uso.')
    from routes.freemium import enabled, tier, FREE_AI
    free = enabled() and await tier(db, owner) == 'essencial'
    if free:
        # Never spend on a free account without an explicit global ceiling.
        if global_limit is None:
            raise HTTPException(503, 'Experiências gratuitas de IA temporariamente indisponíveis.')
        await _reserve(db, owner, feature+'__free', min(limit, FREE_AI[feature]), moment, lifetime=True)
    else:
        await _reserve(db, owner, feature, limit, moment)
    if global_limit is not None:
        # Separate feature namespace; never collides with an account's counter.
        try:
            await _reserve(db, 'global', feature+'__global', global_limit, moment)
        except HTTPException as exc:
            # Only a definitive limit rejection is safe to undo. No provider has
            # been called. Ambiguous DB failures retain the reservation.
            if free and exc.status_code == 429:
                try:
                    await db.ai_request_budget.update_one(
                        {'_id':reservation_key(owner,feature+'__free','lifetime'),'count':{'$gt':0}},
                        {'$inc':{'count':-1}})
                except Exception:
                    raise HTTPException(503,'Não foi possível confirmar a devolução da tentativa. Consulte o suporte.')
            raise

def tts_request_limit():
    try:
        limit = int(os.getenv('RP_TTS_MONTHLY_LIMIT', '10'))
        if not 0 <= limit <= 10000:
            raise ValueError()
    except ValueError:
        raise HTTPException(503, 'Serviço de áudio temporariamente indisponível')
    return limit

async def reserve_tts_call(db, owner, now=None):
    from routes.freemium import enabled, tier
    if enabled() and await tier(db, owner) == "essencial":
        raise HTTPException(403, "Geração de áudio exclusiva do Premium.")
    limit = tts_request_limit()
    global_limit = optional_global_limit('tts')
    moment = now or datetime.now(timezone.utc)
    if global_limit == 0:
        raise HTTPException(429, 'Serviço temporariamente no limite de uso.')
    await _reserve(db, owner, 'tts', limit, moment)
    if global_limit is not None:
        await _reserve(db, 'global', 'tts__global', global_limit, moment)


def log_ai_payload(feature, provider, model, *, input_chars=None, output_chars=None, image_bytes=None):
    """Optional operational counters, not token usage or billing. No account, message or image content."""
    if os.getenv('RP_AI_PAYLOAD_METRICS', 'false').lower() != 'true':
        return
    logging.getLogger('rp.ai.payload').info('feature=%s provider=%s model=%s input_chars=%s output_chars=%s image_bytes=%s', feature, provider, model, input_chars, output_chars, image_bytes)
