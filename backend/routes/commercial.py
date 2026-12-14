"""Server-authoritative prepaid access. No browser return grants access."""
import os, uuid, calendar
from datetime import datetime, timezone
from decimal import Decimal
import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from pymongo.errors import DuplicateKeyError
from routes.authz import authenticated_user_id
from routes.deployment import checkout_enabled

router = APIRouter(prefix='/commercial')
PLANS = {'founder': {'name':'Fundadora', 'cents':9700,'months':12}, 'annual': {'name':'Anual','cents':14700,'months':12}, 'monthly': {'name':'Mensal','cents':2700,'months':1}}

def access_required():
    return os.getenv('REQUIRE_PAID_ACCESS', 'true').lower() != 'false'

def now(): return datetime.now(timezone.utc)
def aware(value): return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value

def add_months(date, months):
    y, m = divmod(date.year * 12 + date.month - 1 + months, 12)
    return date.replace(year=y, month=m+1, day=min(date.day,calendar.monthrange(y,m+1)[1]))

async def status(db, uid):
    # Each verified payment is independently recorded; repeat notifications never extend it.
    rows = await db.commercial_orders.find({'user_id':uid,'state':'approved'}).to_list(None)
    rows.sort(key=lambda r: (aware(r['paid_at']), r['_id']))
    expiry = None; plan = None
    for row in rows:
        paid = aware(row['paid_at'])
        expiry = add_months(max(paid, expiry) if expiry else paid, PLANS[row['plan']]['months'])
        plan = row['plan']
    return {'active': bool(expiry and expiry > now()), 'expires_at': expiry.isoformat() if expiry else None, 'plan':plan}

async def provider(method,path,body=None):
    token = os.getenv('MP_ACCESS_TOKEN')
    if not token: raise HTTPException(503,'Pagamento temporariamente indisponível.')
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.request(method,'https://api.mercadopago.com'+path,json=body,headers={'Authorization':'Bearer '+token})
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502,'Não foi possível consultar o pagamento.')

class Checkout(BaseModel):
    plan: str
    code: str | None = None

class Redeem(BaseModel):
    code: str

# Promo codes live only as SHA-256 hashes in the environment (PROMO_FREE_CODE_SHA256, PROMO_HALF_CODE_SHA256).
def promo_kind(code):
    import hashlib, hmac
    digest = hashlib.sha256(''.join((code or '').split()).upper().encode()).hexdigest()
    for kind, var in (('free', 'PROMO_FREE_CODE_SHA256'), ('half', 'PROMO_HALF_CODE_SHA256')):
        expected = os.getenv(var, '').strip().lower()
        if expected and hmac.compare_digest(digest, expected): return kind
    return None

async def check_promo(db, uid, code):
    """Returns the promo kind or raises; failed attempts are throttled per account (10 per hour)."""
    from datetime import timedelta
    since = now() - timedelta(hours=1)
    if await db.promo_attempts.count_documents({'user_id': uid, 'at': {'$gte': since}}) >= 10:
        raise HTTPException(429, 'Muitas tentativas. Tente novamente mais tarde.')
    kind = promo_kind(code)
    if not kind:
        await db.promo_attempts.insert_one({'user_id': uid, 'at': now()})
        raise HTTPException(400, 'Código inválido.')
    if await db.commercial_orders.find_one({'user_id': uid, 'promo': kind, 'state': 'approved'}):
        raise HTTPException(409, 'Este código já foi utilizado nesta conta.')
    return kind

@router.post('/redeem')
async def redeem(data: Redeem, request: Request):
    db=request.app.state.db; uid=authenticated_user_id(request)
    kind = await check_promo(db, uid, data.code)
    if kind == 'half': return {'kind': 'half', 'percent': 50}
    try:
        await db.commercial_orders.insert_one({'_id': f'promo-free-{uid}', 'user_id': uid, 'plan': 'annual', 'cents': 0, 'state': 'approved', 'paid_at': now(), 'promo': 'free'})
    except DuplicateKeyError:
        raise HTTPException(409, 'Este código já foi utilizado nesta conta.')
    return {'kind': 'free', **await status(db, uid)}

@router.get('/plans')
async def plans(request: Request):
    return {'plans':PLANS,'checkout_enabled':checkout_enabled(os.environ),'founder_available':await request.app.state.db.founder_slots.count_documents({}) < 200}

@router.get('/status')
async def get_status(request: Request):
    return await status(request.app.state.db, authenticated_user_id(request))

@router.post('/checkout')
async def checkout(data: Checkout, request: Request):
    db=request.app.state.db; uid=authenticated_user_id(request)
    if not checkout_enabled(os.environ): raise HTTPException(503,'As inscrições ainda não estão abertas.')
    if data.plan not in PLANS: raise HTTPException(400,'Plano inválido.')
    promo = None
    if data.code:
        if await check_promo(db, uid, data.code) != 'half': raise HTTPException(400,'Código inválido para pagamento.')
        promo = 'half'
    origin=os.getenv('PUBLIC_APP_URL','').rstrip('/')
    if not origin.startswith('https://') or not os.getenv('MP_ACCESS_TOKEN') or not os.getenv('MP_COLLECTOR_ID'): raise HTTPException(503,'Pagamento temporariamente indisponível.')
    if data.plan=='founder':
        # Unique _id limits allocation to 200; unique user_id limits one slot per account.
        if await db.commercial_orders.find_one({'user_id':uid,'plan':'founder','state':'approved'}): raise HTTPException(409,'Oferta fundadora já utilizada.')
        if not await db.founder_slots.find_one({'user_id':uid}):
            for slot in range(1,201):
                try:
                    await db.founder_slots.insert_one({'_id':slot,'user_id':uid}); break
                except DuplicateKeyError:
                    if await db.founder_slots.find_one({'user_id':uid}): break
            else: raise HTTPException(409,'Oferta fundadora indisponível.')
    plan=PLANS[data.plan]; oid=str(uuid.uuid4())
    cents = plan['cents'] // 2 if promo == 'half' else plan['cents']
    await db.commercial_orders.insert_one({'_id':oid,'user_id':uid,'plan':data.plan,'cents':cents,'state':'pending', **({'promo':promo} if promo else {})})
    result=await provider('POST','/checkout/preferences',{'items':[{'id':data.plan,'title':'ReprogrAme-se – '+plan['name'],'quantity':1,'currency_id':'BRL','unit_price':cents/100}], 'external_reference':oid,'back_urls':{'success':origin+'/pagamento/sucesso','pending':origin+'/pagamento/pendente','failure':origin+'/pagamento/recusado'},'auto_return':'approved','notification_url':origin+'/api/commercial/webhook'})
    url=result.get('init_point','')
    from urllib.parse import urlparse
    parsed=urlparse(url)
    if parsed.scheme!='https' or not (parsed.hostname or '').endswith('.mercadopago.com.br') and parsed.hostname not in {'mercadopago.com.br','www.mercadopago.com','mercadopago.com'}:
        raise HTTPException(502,'Endereço de pagamento indisponível.')
    return {'url':url}

async def reconcile(db,pid,uid=None):
    if not str(pid).isdigit(): raise HTTPException(400,'Pagamento inválido.')
    p=await provider('GET','/v1/payments/'+str(pid))
    order=await db.commercial_orders.find_one({'_id':p.get('external_reference')})
    if not order or (uid and order['user_id']!=uid): raise HTTPException(404,'Pagamento não encontrado.')
    if str(p.get('id'))!=str(pid) or p.get('currency_id')!='BRL' or Decimal(str(p.get('transaction_amount',0)))*100!=order['cents'] or str(p.get('collector_id'))!=os.getenv('MP_COLLECTOR_ID',''):
        raise HTTPException(409,'Pagamento não corresponde ao pedido.')
    if p.get('status')=='approved':
        paid=datetime.fromisoformat(p['date_approved'].replace('Z','+00:00'))
        await db.commercial_orders.update_one({'_id':order['_id'],'state':'pending'},{'$set':{'state':'approved','paid_at':paid,'payment_id':str(pid)}})
    elif p.get('status') in {'refunded','charged_back','cancelled'}:
        await db.commercial_orders.update_one({'_id':order['_id'],'payment_id':str(pid)},{'$set':{'state':'revoked'}})
    return await status(db,order['user_id'])

@router.post('/verify/{pid}')
async def verify(pid: str,request:Request):
    return await reconcile(request.app.state.db,pid,authenticated_user_id(request))

@router.post('/webhook')
async def webhook(request:Request):
    # The notification is only a hint. Fetch canonical payment with private credentials.
    payload=await request.json()
    if payload.get('type')=='payment':
        await reconcile(request.app.state.db,str(payload.get('data',{}).get('id','')))
    return {'received':True}
