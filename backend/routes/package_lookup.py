"""Optional external barcode lookup. No profile/photo forwarded; no persistent merge with proprietary data."""
import asyncio
import os
import re
import time
from collections import deque
import aiohttp
from fastapi import HTTPException

ENDPOINT='https://world.openfoodfacts.org/api/v2/product/'
FIELDS='code,product_name_pt,product_name,ingredients_text_pt,allergens,serving_size,nutriments'
WINDOW=deque()
LOCK=asyncio.Lock()

def valid_barcode(code):
    return bool(re.fullmatch(r'\d{8}|\d{12,14}',code or ''))

def candidate(payload):
    product=payload.get('product') if isinstance(payload,dict) else None
    if not isinstance(product,dict): return None
    nutrients=product.get('nutriments') or {}
    def text(key): return str(product.get(key) or '')[:5000]
    def numeric(key):
        value=nutrients.get(key)
        if isinstance(value,(int,float)) and not isinstance(value,bool) and 0<=value<=100: return value
        return None
    return {'name':(text('product_name_pt') or text('product_name'))[:160], 'ingredients':text('ingredients_text_pt'), 'declared_allergens':text('allergens'), 'serving_size':text('serving_size')[:100], 'per100_reference':{'protein':numeric('proteins_100g'),'fiber':numeric('fiber_100g'),'total_sugar':numeric('sugars_100g'),'sodium_g':numeric('sodium_100g')},'source':'Open Food Facts','requires_confirmation':True}

async def lookup(code):
    if not valid_barcode(code): raise HTTPException(422,'Confira o código de barras.')
    if os.getenv('RP_PACKAGE_LOOKUP_ENABLED','false').lower()!='true': raise HTTPException(503,'Consulta externa ainda não habilitada. Preencha o rótulo manualmente.')
    # Conservative per-process rate limit; multi-worker deployments require shared/global limit.
    async with LOCK:
        now=time.monotonic()
        while WINDOW and WINDOW[0]<=now-60: WINDOW.popleft()
        if len(WINDOW)>=10: raise HTTPException(429,'Consulta temporariamente limitada. Preencha o rótulo manualmente.')
        WINDOW.append(now)
    try:
        async with aiohttp.ClientSession(headers={'User-Agent':'ReprogrAme-se/11 (apps.carinemarques@gmail.com)'},timeout=aiohttp.ClientTimeout(total=8)) as session:
            async with session.get(ENDPOINT+code+'.json',params={'fields':FIELDS},allow_redirects=False) as response:
                if response.status==404: return {'found':False}
                if response.status!=200: raise HTTPException(503,'Base externa indisponível. Preencha manualmente.')
                data=await response.json()
                item=candidate(data)
                return {'found':bool(item),'candidate':item,'source_url':'https://world.openfoodfacts.org/product/'+code}
    except HTTPException: raise
    except Exception: raise HTTPException(503,'Base externa indisponível. Preencha manualmente.')
