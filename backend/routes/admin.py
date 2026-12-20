"""Operational admin. No health records, payment mutations or synthetic metrics."""
import re
from datetime import datetime, timezone, timedelta
from typing import Literal
from fastapi import APIRouter, Depends, Request, HTTPException, Query, Response
from pydantic import BaseModel, Field
from routes.admin_access import require_admin
from routes.commercial import status, PLANS, aware, add_months, access_required
from routes.ai_usage import DEFAULTS, request_limit, model_config, optional_global_limit, tts_request_limit
from routes.authz import authenticated_user_id

router = APIRouter(prefix='/admin', dependencies=[Depends(require_admin)])
feedback_router = APIRouter()

def now(): return datetime.now(timezone.utc)
def expiry(rows):
    end = None
    for r in rows:
        paid = aware(r['paid_at'])
        end = add_months(max(paid, end) if end else paid, PLANS[r['plan']]['months'])
    return end

def safe_response(response):
    response.headers['Cache-Control'] = 'private, no-store'

async def audit(db, actor, action, target):
    await db.admin_audit.insert_one({'actor':actor,'action':action,'target':target,'at':now()})

@router.get('/me')
async def me(response: Response):
    safe_response(response)
    return {'authorized':True}

@router.get('/dashboard')
async def dashboard(request: Request, response: Response):
    safe_response(response); db=request.app.state.db; current=now(); start=current.replace(day=1,hour=0,minute=0,second=0,microsecond=0)
    # Group in Mongo and compute the same sequential prepaid expiration as commercial.status.
    pipeline=[{'$match':{'state':'approved'}},{'$sort':{'user_id':1,'paid_at':1,'_id':1}}, {'$group':{'_id':'$user_id','rows':{'$push':{'paid_at':'$paid_at','plan':'$plan'}},'cents':{'$sum':'$cents'},'month_cents':{'$sum':{'$cond':[{'$gte':['$paid_at',start]},'$cents',0]}},'first_paid':{'$min':'$paid_at'},'paid_orders':{'$sum':{'$cond':[{'$gt':['$cents',0]},1,0]}}}}]
    active=renewals=new_month=total=monthly=invalid=0
    active_ids=set()
    free_active=paid_active=0
    month_keys=[add_months(start,-i).strftime("%Y-%m") for i in range(5,-1,-1)]
    first_approvals=dict.fromkeys(month_keys,0)
    async for r in db.commercial_orders.aggregate(pipeline,allowDiskUse=True):
        total+=r['cents']; monthly+=r['month_cents']
        try:
            end=expiry(r['rows'])
            if end>current and await db.users.find_one({'user_id':r['_id']},{'_id':1}):
                active_ids.add(r['_id']); active+=1
                if r['paid_orders']: paid_active+=1
                else: free_active+=1
            renewals+=int(r['_id'] in active_ids and current<end<=current+timedelta(days=30))
            first=aware(r['first_paid']); new_month+=int(first>=start)
            key=first.strftime('%Y-%m')
            if key in first_approvals: first_approvals[key]+=1
        except (TypeError,KeyError,ValueError,AttributeError): invalid+=1
    # Count journey activity using only completion flags and timestamps, never notes or health data.
    phases=[0,0,0,0]; completed=0; stale=0; no_journey=0
    cutoff=(current-timedelta(days=7)).isoformat()
    async for r in db.journey_v2_states.aggregate([{'$match':{'journey_id':'reprograme-se-v2','week_id':{'$gte':1,'$lte':12}}},{'$project':{'user_id':1,'week_id':1,'updated_at':1,'state.completedDays':1,'state.legacyCompleted':1,'state.completedWeek':1}},{'$group':{'_id':'$user_id','weeks':{'$push':{'week':'$week_id','state':'$state'}},'last_update':{'$max':'$updated_at'}}}]):
        if r['_id'] not in active_ids: continue
        active_ids.remove(r['_id']); counts={}
        for w in r['weeks']:
            st=w.get('state') or {}; days=st.get('completedDays',[])
            n=sum(bool(x) for x in (days.values() if isinstance(days,dict) else days if isinstance(days,list) else []))
            counts[w['week']]=max(counts.get(w['week'],0),7 if st.get('legacyCompleted') or st.get('completedWeek') else min(n,7))
        week=next((i for i in range(1,13) if counts.get(i,0)<7),None)
        if week is None: completed+=1
        else: phases[(week-1)//3]+=1
        last=r.get('last_update')
        if isinstance(last,str) and last<cutoff: stale+=1
    no_journey=len(active_ids)
    return {'first_approvals':[{'month':k,'count':v} for k,v in first_approvals.items()],'paid_active':paid_active,'free_active':free_active,'phases':phases,'completed':completed,'no_journey':no_journey,'journey_stale_7d':stale,'accounts':await db.users.count_documents({}),'active':active,'new_month':new_month,'approved_cents':total,'month_cents':monthly,'renewals_30d':renewals,'pending_orders':await db.commercial_orders.count_documents({'state':'pending'}),'review_orders':await db.commercial_orders.count_documents({'review_required':True}),'open_feedback':await db.beta_feedback.count_documents({'status':'open'}),'invites_opened':await db.community_members.count_documents({'invite_opened_at':{'$exists':True}}),'invalid_subscriptions':invalid,'paid_access_required':access_required()}

@router.get('/freemium')
async def freemium_report(request: Request, response: Response):
    safe_response(response)
    from routes.freemium_metrics import report
    return await report(request.app.state.db)

@router.get('/customers')
async def customers(request:Request,response:Response,q:str=Query('',max_length=100),page:int=Query(1,ge=1,le=10000)):
    safe_response(response); db=request.app.state.db
    filt={'$or':[{'name':{'$regex':re.escape(q),'$options':'i'}},{'email':{'$regex':re.escape(q),'$options':'i'}}]} if q else {}
    rows=await db.users.find(filt,{'_id':0,'user_id':1,'name':1,'email':1,'created_at':1}).sort([('created_at',-1),('user_id',1)]).skip((page-1)*25).limit(25).to_list(25)
    ids=[r['user_id'] for r in rows]; crm=await db.admin_crm.find({'_id':{'$in':ids}},{'stage':1,'next_contact':1}).to_list(25); byid={r['_id']:r for r in crm}
    for r in rows:
        uid=r['user_id']; 
        try: r['subscription']=await status(db,uid)
        except (KeyError,TypeError,ValueError,AttributeError): r['subscription']={'active':None,'expires_at':None}
        c=byid.get(uid,{}); r['stage']=c.get('stage','novo'); r['next_contact']=c.get('next_contact','')
    return {'items':rows,'total':await db.users.count_documents(filt),'page':page}

class CRMUpdate(BaseModel):
    stage: Literal['novo','contatado','interessado','cliente','renovacao','encerrado']
    next_contact: str=Field(default='',max_length=10)

@router.put('/customers/{customer_id}')
async def update_customer(customer_id:str,data:CRMUpdate,request:Request,actor:str=Depends(require_admin)):
    db=request.app.state.db
    if not await db.users.find_one({'user_id':customer_id},{'_id':1}): raise HTTPException(404,'Conta não encontrada')
    if data.next_contact:
        try: datetime.strptime(data.next_contact,'%Y-%m-%d')
        except ValueError: raise HTTPException(400,'Data inválida')
    await db.admin_crm.update_one({'_id':customer_id},{'$set':{**data.model_dump(),'updated_at':now(),'updated_by':actor}},upsert=True)
    await audit(db,actor,'crm.update',customer_id); return {'ok':True}

@router.get('/orders')
async def orders(request:Request,response:Response,page:int=Query(1,ge=1,le=10000)):
    safe_response(response); db=request.app.state.db
    rows=await db.commercial_orders.find({}, {'_id':1,'plan':1,'state':1,'cents':1,'created_at':1,'paid_at':1,'review_required':1,'promo':1,'checkout_url':1}).sort([('created_at',-1),('_id',1)]).skip((page-1)*25).limit(25).to_list(25)
    for row in rows:
        row['has_checkout_link']=bool(row.pop('checkout_url',None))
    return {'items':rows,'total':await db.commercial_orders.count_documents({}),'page':page,
        'pending_without_link':await db.commercial_orders.count_documents({'state':'pending','$or':[{'checkout_url':{'$exists':False}},{'checkout_url':None},{'checkout_url':''}]}),
        'checkout_claims':await db.commercial_checkout_claims.count_documents({}),
        'review_orders':await db.commercial_orders.count_documents({'review_required':True})}

@router.get('/ai')
async def ai(request:Request,response:Response):
    safe_response(response); db=request.app.state.db; period=now().strftime('%Y-%m')
    counts={r['_id']:r['calls'] async for r in db.ai_request_budget.aggregate([{'$match':{'period':period}},{'$group':{'_id':'$feature','calls':{'$sum':'$count'}}}])}
    features=[]
    for f in (*DEFAULTS, 'tts'):
        limit = tts_request_limit() if f == 'tts' else request_limit(f)
        cap = optional_global_limit(f)
        reserved = counts.get(f+'__global',0)
        features.append({'feature':f,'attempts':counts.get(f,0),'limit_per_account':limit,
            'model': 'ElevenLabs (voz)' if f == 'tts' else model_config(f)[1],
            'global_limit':cap,'global_reserved':reserved,
            'global_remaining':max(0,cap-reserved) if cap is not None else None})
    return {'period':period,'features':features,'cost_available':False}

@router.get('/content')
async def content(request:Request,response:Response):
    safe_response(response)
    from routes.biblioteca import BOOKS, ROOT, audio_tracks
    return {'books':[{'id':k,'title':v.get('title',v.get('titulo',k)),'pdf_available':(ROOT/v['file']).is_file(),'tracks':len(audio_tracks(k))} for k,v in BOOKS.items()], 'recipes':await request.app.state.db.receitas.count_documents({}),'weeks':12,'planned_actions':84}

class Settings(BaseModel):
    support_email: str=Field(min_length=3,max_length=254)

@router.get('/settings')
async def settings(request:Request,response:Response):
    safe_response(response); doc=await request.app.state.db.app_settings.find_one({'_id':'admin_operational'}) or {}
    return {'support_email':doc.get('support_email','apps.carinemarques@gmail.com')}

@router.put('/settings')
async def save_settings(data:Settings,request:Request,actor:str=Depends(require_admin)):
    if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',data.support_email): raise HTTPException(400,'E-mail inválido')
    db=request.app.state.db; await db.app_settings.update_one({'_id':'admin_operational'},{'$set':data.model_dump()},upsert=True); await audit(db,actor,'settings.update','support'); return {'ok':True}

class Feedback(BaseModel):
    category: Literal['erro','sugestao','elogio','duvida']
    message: str=Field(min_length=3,max_length=1500)
    screen: str=Field(default='',max_length=100)
    device: Literal['android','iphone','tablet','computador','outro']='outro'

@feedback_router.post('/beta-feedback')
async def send_feedback(data:Feedback,request:Request):
    import uuid
    uid=authenticated_user_id(request); db=request.app.state.db
    if await db.beta_feedback.count_documents({'owner':uid,'created_at':{'$gte':now()-timedelta(hours=1)}})>=10: raise HTTPException(429,'Limite temporário de mensagens.')
    await db.beta_feedback.insert_one({'_id':str(uuid.uuid4()),'owner':uid,**data.model_dump(),'status':'open','created_at':now()}); return {'ok':True}

@router.get('/feedback')
async def feedback(request:Request,response:Response,page:int=Query(1,ge=1,le=10000)):
    safe_response(response); db=request.app.state.db
    rows=await db.beta_feedback.find({}, {'owner':0}).sort([('created_at',-1),('_id',1)]).skip((page-1)*25).limit(25).to_list(25)
    return {'items':rows,'total':await db.beta_feedback.count_documents({}),'page':page}

class FeedbackStatus(BaseModel):
    status: Literal['open','resolved']

@router.put('/feedback/{ticket_id}')
async def close_feedback(ticket_id:str,data:FeedbackStatus,request:Request,actor:str=Depends(require_admin)):
    db=request.app.state.db; r=await db.beta_feedback.update_one({'_id':ticket_id},{'$set':{'status':data.status,'updated_at':now()}})
    if not r.matched_count: raise HTTPException(404,'Feedback não encontrado')
    await audit(db,actor,'feedback.status',ticket_id); return {'ok':True}

@router.get('/audit')
async def audit_log(request:Request,response:Response):
    safe_response(response); return {'items':await request.app.state.db.admin_audit.find({}, {'_id':0,'action':1,'at':1}).sort('at',-1).limit(100).to_list(100)}

@feedback_router.get("/support-contact")
async def support_contact(request:Request,response:Response):
    return await settings(request,response)
