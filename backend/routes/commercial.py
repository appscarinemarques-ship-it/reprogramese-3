"""Server-authoritative prepaid access. No browser return grants access."""
import os, uuid, calendar, re, time, hmac, hashlib
from urllib.parse import urlparse
from decimal import InvalidOperation
from datetime import datetime, timezone, timedelta
from decimal import Decimal
import httpx
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from pymongo.errors import DuplicateKeyError
from routes.authz import authenticated_user_id
from routes.deployment import checkout_enabled

router = APIRouter(prefix='/commercial')
PLANS = {'founder': {'name':'Fundadora', 'cents':9700,'months':12}, 'annual': {'name':'Anual','cents':14700,'months':12}, 'monthly': {'name':'Mensal','cents':2700,'months':1}}

# Preserve PLANS for historical order verification and expiry. New public sales are annual only.
PUBLIC_PLANS = {'annual': PLANS['annual']}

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
    from routes.freemium import enabled
    return {'plans':PUBLIC_PLANS,'checkout_enabled':checkout_enabled(os.environ),'founder_available':False,'freemium_staging':enabled()}

@router.get('/status')
async def get_status(request: Request):
    return await status(request.app.state.db, authenticated_user_id(request))

def checkout_url(result):
    url = result.get('init_point') if isinstance(result, dict) else None
    try:
        parsed = urlparse(url or '')
        host = parsed.hostname or ''
        if (parsed.scheme == 'https' and not parsed.username and not parsed.password
                and parsed.port in (443, None) and (host.endswith('.mercadopago.com.br')
                or host in {'mercadopago.com.br','www.mercadopago.com','mercadopago.com'})):
            return url
    except ValueError:
        pass
    raise HTTPException(502, 'Endereço de pagamento indisponível.')


async def claim_offer_checkout(db, uid, plan, promo, oid):
    # One durable claim per account, including ordinary annual checkout.
    # A provider request with uncertain outcome must never be retried blindly.
    try:
        await db.commercial_checkout_claims.insert_one({'_id': uid, 'order_id': oid, 'plan': plan, 'promo': promo, 'created_at': now()})
    except DuplicateKeyError:
        raise HTTPException(409, 'Existe uma tentativa de pagamento nesta conta. Consulte o suporte se não conseguir retomá-la.')
    if promo == 'half' and await db.commercial_orders.find_one({'user_id': uid, 'promo': 'half', 'state': 'approved'}):
        await db.commercial_checkout_claims.delete_one({'_id': uid, 'order_id': oid})
        raise HTTPException(409, 'Este código já foi utilizado nesta conta.')
    # Respect ANY previous pending checkout, including legacy plans and different
    # promotions. This claim has not contacted the provider; only it can be released.
    if await db.commercial_orders.find_one({'user_id': uid, 'state': {'$in': ['pending', 'creating']}}):
        await db.commercial_checkout_claims.delete_one({'_id': uid, 'order_id': oid})
        raise HTTPException(409, 'Existe um pagamento pendente nesta conta. Retome o link anterior ou consulte o suporte.')


def offer_link_expired(order, at):
    expiry = order.get('expires_at')
    # Legacy links have unknown validity; never infer expiration from age.
    return isinstance(expiry, datetime) and aware(expiry) <= aware(at)


async def recover_offer_checkout(db, uid, plan, promo):
    # Inspect all pending purchases before recovering a link: never offer another
    # checkout when a legacy order or conflicting promotion remains unresolved.
    rows = await db.commercial_orders.find({'user_id': uid,
        'state': {'$in': ['pending', 'creating']}}).to_list(2)
    if len(rows) != 1:
        return None
    order = rows[0]
    if order.get('state') != 'pending' or order.get('plan') != plan or order.get('promo') != promo:
        return None
    if order.get('review_required') or not order.get('checkout_url') or offer_link_expired(order, now()):
        return None
    claim = await db.commercial_checkout_claims.find_one({'_id': uid})
    if claim and claim.get('order_id') != order['_id']:
        return None
    expected = PLANS[plan]['cents'] // 2 if promo == 'half' else PLANS[plan]['cents']
    if order.get('cents') != expected:
        return None
    return checkout_url({'init_point': order['checkout_url']})


@router.post('/checkout')
async def checkout(data: Checkout, request: Request):
    db=request.app.state.db; uid=authenticated_user_id(request)
    if not checkout_enabled(os.environ): raise HTTPException(503,'As inscrições ainda não estão abertas.')
    if data.plan not in PUBLIC_PLANS: raise HTTPException(400,'Somente o plano anual está disponível para novas compras.')
    promo = None
    if data.code:
        if await check_promo(db, uid, data.code) != 'half': raise HTTPException(400,'Código inválido para pagamento.')
        promo = 'half'
    origin=os.getenv('PUBLIC_APP_URL','').rstrip('/')
    if not origin.startswith('https://') or not os.getenv('MP_ACCESS_TOKEN') or not os.getenv('MP_COLLECTOR_ID'): raise HTTPException(503,'Pagamento temporariamente indisponível.')
    recovered = await recover_offer_checkout(db, uid, data.plan, promo)
    if recovered:
        return {'url': recovered}
    if data.plan == 'founder' or promo == 'half':
        expired = await db.commercial_orders.find_one({'user_id':uid,'plan':data.plan,'promo':promo,'state':'pending','expires_at':{'$lte':now()}})
        if expired:
            raise HTTPException(409, 'O prazo do link terminou. Precisamos confirmar a situação do pagamento antes de gerar outro. Entre em contato com o suporte.')
    oid=str(uuid.uuid4())
    await claim_offer_checkout(db, uid, data.plan, promo, oid)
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
    plan=PLANS[data.plan]
    created = now()
    expiry = created + timedelta(minutes=30) if data.plan == 'founder' or promo == 'half' else None
    cents = plan['cents'] // 2 if promo == 'half' else plan['cents']
    await db.commercial_orders.insert_one({'_id':oid,'user_id':uid,'plan':data.plan,'cents':cents,'state':'pending', 'created_at':created, **({'expires_at':expiry} if expiry else {}), **({'promo':promo} if promo else {})})
    result=await provider('POST','/checkout/preferences',{'items':[{'id':data.plan,'title':'ReprogrAme-se – '+plan['name'],'quantity':1,'currency_id':'BRL','unit_price':cents/100}], 'external_reference':oid,'back_urls':{'success':origin+'/pagamento/sucesso','pending':origin+'/pagamento/pendente','failure':origin+'/pagamento/recusado'},'auto_return':'approved','notification_url':origin+'/api/commercial/webhook', **({'expires':True,'expiration_date_from':created.isoformat(timespec='milliseconds'),'expiration_date_to':expiry.isoformat(timespec='milliseconds')} if expiry else {})})
    url = checkout_url(result)
    await db.commercial_orders.update_one({'_id': oid, 'user_id': uid, 'state': 'pending'},
        {'$set': {'checkout_url': url, 'preference_id': result.get('id')}})
    return {'url': url}

def checked_state(p, pid, order):
    try:
        total = Decimal(str(p['transaction_amount']))*100
        refunded = Decimal(str(p.get('transaction_amount_refunded') or 0))*100
        collector = os.getenv('MP_COLLECTOR_ID', '')
        production = os.getenv('ENVIRONMENT','').strip().lower() == 'production'
        if production and p.get('live_mode') is not True:
            raise ValueError
        if not production and p.get('live_mode') is True:
            raise ValueError
        if (str(p['id']) != pid or not collector or str(p['collector_id']) != collector
                or p['currency_id'] != 'BRL' or total != order['cents']
                or not 0 <= refunded <= total or refunded != int(refunded)):
            raise ValueError
    except (InvalidOperation, KeyError, ValueError, OverflowError):
        raise HTTPException(409, 'Pagamento não corresponde ao pedido.')
    state = p.get('status')
    if state in {'refunded','charged_back','cancelled'}:
        return state
    if refunded == total:
        return 'refunded'
    if refunded:
        return 'partial_refund'
    if p.get('status_detail') in ('expired', 'payment_expired'):
        return 'expired'
    return state if state in ('rejected','approved','expired') else 'pending'



async def reconcile(db,pid,uid=None):
    if not re.fullmatch('[0-9]{1,30}', str(pid)): raise HTTPException(400,'Pagamento inválido.')
    p=await provider('GET','/v1/payments/'+str(pid))
    order=await db.commercial_orders.find_one({'_id':p.get('external_reference')})
    if not order or (uid and order['user_id']!=uid): raise HTTPException(404,'Pagamento não encontrado.')
    state = checked_state(p, str(pid), order)
    if order.get('payment_id') not in (None, str(pid)):
        raise HTTPException(409, 'Pagamento adicional exige revisão.')
    if state == 'approved':
        try:
            paid = datetime.fromisoformat(p['date_approved'].replace('Z','+00:00'))
            if not paid.tzinfo: raise ValueError
        except (KeyError, ValueError, AttributeError):
            raise HTTPException(502, 'Data de aprovação indisponível.')
        try:
            await db.commercial_orders.update_one({'_id':order['_id'],'state':'pending',
                '$or':[{'payment_id':{'$exists':False}},{'payment_id':None},{'payment_id':str(pid)}]},
                {'$set':{'state':'approved','paid_at':paid,'payment_id':str(pid)}})
        except DuplicateKeyError:
            raise HTTPException(409, 'Pagamento adicional exige revisão.')
        # A competing approval may have won after our initial read. Never
        # acknowledge the second payment as approved for this order.
        current = await db.commercial_orders.find_one({'_id':order['_id']})
        if not current or current.get('state') != 'approved' or current.get('payment_id') != str(pid):
            raise HTTPException(409, 'Pagamento exige revisão.')
    elif state in {'refunded','charged_back','cancelled'}:
        await db.commercial_orders.update_one({'_id':order['_id'],'payment_id':str(pid)},{'$set':{'state':'revoked'}})
    elif state == 'partial_refund':
        await db.commercial_orders.update_one({'_id':order['_id']},{'$set':{'review_required':True}})
    if state == 'approved' and await db.commercial_orders.find_one({'_id': order['_id'], 'state': 'approved', 'payment_id': str(pid)}):
        await db.commercial_checkout_claims.delete_one({'_id': order['user_id'], 'order_id': order['_id']})
    return await status(db,order['user_id'])

@router.post('/verify/{pid}')
async def verify(pid: str,request:Request):
    return await reconcile(request.app.state.db,pid,authenticated_user_id(request))

def signed_payment_id(request):
    secret = os.getenv('MP_WEBHOOK_SECRET', '').strip()
    if not secret:
        raise HTTPException(503, 'Notificações indisponíveis.')
    ids = request.query_params.getlist('data.id')
    rid = request.headers.get('x-request-id', '')
    parts = [item.strip().partition('=') for item in request.headers.get('x-signature','').split(',')]
    timestamps = [v for k,_,v in parts if k == 'ts']
    hashes = [v for k,_,v in parts if k == 'v1']
    invalid = HTTPException(401, 'Notificação inválida.')
    if (len(ids) != 1 or not re.fullmatch('[0-9]{1,30}', ids[0]) or not rid
            or len(timestamps) != 1 or not re.fullmatch(r'[0-9]{10}(?:[0-9]{3})?', timestamps[0])):
        raise invalid
    ts = timestamps[0]
    seconds = int(ts) / (1000 if len(ts)==13 else 1)
    if abs(time.time()-seconds) > 300:
        raise invalid
    manifest = f'id:{ids[0]};request-id:{rid};ts:{ts};'
    expected = hmac.new(secret.encode(), manifest.encode(), hashlib.sha256).hexdigest()
    if not any(re.fullmatch('[a-fA-F0-9]{64}', h) and hmac.compare_digest(expected,h.lower()) for h in hashes):
        raise invalid
    return ids[0]


@router.post('/webhook')
async def webhook(request:Request):
    pid = signed_payment_id(request)
    try:
        payload = await request.json()
        if not isinstance(payload,dict):
            raise ValueError
        if payload.get('type') != 'payment':
            return {'received':True}
        if str(payload['data']['id']) != pid:
            raise ValueError
    except (KeyError,TypeError,ValueError):
        raise HTTPException(400, 'Dados da notificação inválidos.')
    await reconcile(request.app.state.db, pid)
    return {'received':True}
