"""Server-side request budgets. Not a billing/token ledger: provider may bill failed requests."""
import hashlib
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

async def reserve_ai_call(db, owner, feature, now=None):
    """Atomic reservation, shared across workers via Mongo _id. Count attempts before provider call."""
    limit = request_limit(feature)
    if limit == 0:
        raise HTTPException(429, 'Limite de IA atingido. Continue com os recursos sem IA.')
    if db is None or not owner:
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')
    period = (now or datetime.now(timezone.utc)).strftime('%Y-%m')
    key = hashlib.sha256(f'{owner}\0{feature}\0{period}'.encode()).hexdigest()
    try:
        collection = db.ai_request_budget
        # Initialize once, then perform a conditional atomic increment. No health data stored.
        await collection.update_one({'_id':key}, {'$setOnInsert':{'count':0,'feature':feature,'period':period}}, upsert=True)
        result = await collection.update_one({'_id':key,'count':{'$lt':limit}}, {'$inc':{'count':1}})
    except Exception:
        raise HTTPException(503, 'Serviço de IA temporariamente indisponível')
    if result.modified_count != 1:
        raise HTTPException(429, 'Limite mensal de IA atingido. Continue com os recursos sem IA.')
