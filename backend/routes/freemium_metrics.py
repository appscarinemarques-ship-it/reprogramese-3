"""Aggregate operational data only. Optional, first-party staging measurement.
No raw URLs, notes, medical features, IP addresses, or provider calls.
"""
import os
from datetime import datetime, timezone, timedelta
from typing import Literal
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, StrictBool
from routes.authz import authenticated_user_id
from routes.freemium import enabled
from routes.commercial import PLANS, aware, add_months

router = APIRouter(prefix='/commercial/analytics')
MODULES = ('inicio', 'jornada', 'nutricao', 'biblioteca', 'planos', 'checkout')

def measurement_enabled():
    return enabled() and os.getenv('ENVIRONMENT','').lower() == 'staging' and os.getenv('RP_FREEMIUM_ANALYTICS_ENABLED','false').lower() == 'true'

def now(): return datetime.now(timezone.utc)

def date_value(value):
    try:
        if isinstance(value,str): value=datetime.fromisoformat(value.replace('Z','+00:00'))
        if not isinstance(value,datetime): return None
        return aware(value).astimezone(timezone.utc)
    except (ValueError,TypeError,AttributeError): return None

def days_completed(st):
    st=st or {}; days=st.get('completedDays',[])
    return 7 if st.get('legacyCompleted') or st.get('completedWeek') else min(7,sum(bool(x) for x in (days.values() if isinstance(days,dict) else days if isinstance(days,list) else [])))

def empty_counts():
    return dict(accounts=0,essential=0,premium=0,premium_paid_history=0,premium_only_promo=0,expired=0,unknown=0,ever_paid=0,new_30d=0,new_paid_30d=0,week1_started=0,week1_completed=0,essential_week1_completed=0,essential_week1_started=0,journey_7d=0,journey_30d=0,pending_link_accounts=0,pending_link_7d_accounts=0,analytics_opted_in=0,observed_7d=0,observed_30d=0,returning_30d=0,modules=dict.fromkeys(MODULES,0))

def accumulate(out,row,current):
    out['accounts']+=1
    start=current-timedelta(days=30); week=current-timedelta(days=7)
    created=date_value(row.get('created_at')); new=bool(created and start<=created<=current)
    out['new_30d']+=new
    orders=row.get('orders',[]); approved=[r for r in orders if r.get('state')=='approved']; valid=True; end=None; paid_history=False
    try:
        ordered=sorted(approved,key=lambda r:(date_value(r['paid_at']),str(r.get('_id',''))))
        for r in ordered:
            paid=date_value(r['paid_at']); cents=r['cents']
            if paid is None or paid>current or not isinstance(cents,int) or isinstance(cents,bool) or cents<0: raise ValueError('invalid order')
            end=add_months(max(paid,end) if end else paid,PLANS[r['plan']]['months']); paid_history=paid_history or cents>0
    except (ValueError,KeyError,TypeError,AttributeError,OverflowError): valid=False
    if valid:
        premium=bool(end and end>current); key='premium' if premium else 'essential';out[key]+=1
        out['ever_paid']+=paid_history;out['new_paid_30d']+=bool(new and paid_history)
        if premium: out['premium_paid_history' if paid_history else 'premium_only_promo']+=1
        elif end: out['expired']+=1
    else: out['unknown']+=1;premium=None
    pending=[r for r in orders if r.get('state')=='pending' and r.get('checkout_url')]
    out['pending_link_accounts']+=bool(pending)
    out['pending_link_7d_accounts']+=any((d:=date_value(r.get('created_at'))) is not None and d<=week for r in pending)
    journey=row.get('journey',[]); w1=[r for r in journey if r.get('week_id')==1]
    started=bool(w1);complete=any(days_completed(r.get('state'))>=7 for r in w1)
    out['week1_started']+=started;out['week1_completed']+=complete
    if premium is False: out['essential_week1_started']+=started;out['essential_week1_completed']+=complete
    dates=[d for r in journey if (d:=date_value(r.get('updated_at'))) and d<=current]
    out['journey_7d']+=any(d>=week for d in dates);out['journey_30d']+=any(d>=start for d in dates)
    obs=row.get('observation') or []; doc=obs[0] if obs else {}; expiry=date_value(doc.get('expires'))
    if doc.get('enabled') is not True or not expiry or expiry<=current: return
    out['analytics_opted_in']+=1
    days=set(); recent=set(); modules=set()
    # Calendar dates UTC, inclusive today and previous 29/6 days.
    for e in doc.get('events',[]):
        day=e.get('day','');module=e.get('module')
        if module not in MODULES or not isinstance(day,str) or not ((current-timedelta(days=29)).date().isoformat()<=day<=current.date().isoformat()):continue
        days.add(day);modules.add(module)
        if day >= (current-timedelta(days=6)).date().isoformat():recent.add(day)
    out['observed_7d']+=bool(recent);out['observed_30d']+=bool(days);out['returning_30d']+=len(days)>=2
    for module in modules:out['modules'][module]+=1

async def report(db,current=None):
    current=current or now(); out=empty_counts()
    # Per-account joins are restricted to operational fields. No health notes.
    pipeline=[{'$match':{'user_id':{'$type':'string'}}},{'$project':{'_id':0,'user_id':1,'created_at':1}},
        {'$lookup':{'from':'commercial_orders','localField':'user_id','foreignField':'user_id','pipeline':[{'$match':{'state':{'$in':['approved','pending']}}},{'$project':{'state':1,'plan':1,'paid_at':1,'cents':1,'created_at':1,'checkout_url':{'$ne':[{'$ifNull':['$checkout_url','']},'']}}}],'as':'orders'}},
        {'$lookup':{'from':'journey_v2_states','localField':'user_id','foreignField':'user_id','pipeline':[{'$match':{'journey_id':'reprograme-se-v2','week_id':{'$gte':1,'$lte':12}}},{'$project':{'_id':0,'week_id':1,'updated_at':1,'state.completedDays':1,'state.completedWeek':1,'state.legacyCompleted':1}}],'as':'journey'}},
        {'$lookup':{'from':'freemium_analytics','localField':'user_id','foreignField':'_id','pipeline':[{'$project':{'_id':0,'enabled':1,'expires':1,'events':1}}],'as':'observation'}}]
    async for row in db.users.aggregate(pipeline,allowDiskUse=True):accumulate(out,row,current)
    out['as_of']=current.isoformat();out['analytics_enabled']=measurement_enabled();out['freemium_staging']=enabled()
    out['ever_paid_pct']=round(100*out['ever_paid']/(out['accounts']-out['unknown']),1) if out['accounts']>out['unknown'] else None
    # This is historical purchase penetration, not causal conversion of a launch cohort.
    out['new_paid_pct_30d']=round(100*out['new_paid_30d']/out['new_30d'],1) if out['new_30d'] and not out['unknown'] else None
    out['free_ai_reservations']={}
    async for row in db.ai_request_budget.aggregate([{'$match':{'period':'lifetime','feature':{'$in':['cora__free','nutriscan__free']}}},{'$group':{'_id':'$feature','attempts':{'$sum':'$count'},'accounts':{'$sum':{'$cond':[{'$gt':['$count',0]},1,0]}}}}]):
        out['free_ai_reservations'][row['_id']]={'attempts':row['attempts'],'accounts':row['accounts']}
    return out

class Consent(BaseModel):
    model_config=ConfigDict(extra='forbid')
    enabled: StrictBool

class Visit(BaseModel):
    model_config=ConfigDict(extra='forbid')
    module: Literal['inicio','jornada','nutricao','biblioteca','planos','checkout']

def private(response):response.headers['Cache-Control']='private, no-store'

@router.get('/consent')
async def consent(request:Request,response:Response):
    private(response); uid=authenticated_user_id(request); available=measurement_enabled()
    doc=await request.app.state.db.freemium_analytics.find_one({'_id':uid,'enabled':True,'expires':{'$gt':now()}},{'_id':1}) if enabled() else None
    return {'available':available,'enabled':bool(doc)}

@router.put('/consent')
async def save_consent(data:Consent,request:Request,response:Response):
    private(response);uid=authenticated_user_id(request); col=request.app.state.db.freemium_analytics
    if not data.enabled:
        await col.delete_one({'_id':uid});return {'available':measurement_enabled(),'enabled':False}
    if not measurement_enabled():raise HTTPException(403,'Medição opcional indisponível.')
    # Explicit consent, reset expired events; repeated enables preserve valid events.
    current=now()
    await col.update_one({'_id':uid},[{'$set':{'events':{'$cond':[{'$and':[{'$eq':['$enabled',True]},{'$gt':['$expires',current]}]}, {'$ifNull':['$events',[]]},[]]},'enabled':True,'expires':current+timedelta(days=30)}}],upsert=True)
    return {'available':True,'enabled':True}

@router.post('/visit')
async def visit(data:Visit,request:Request,response:Response):
    private(response);uid=authenticated_user_id(request)
    if not measurement_enabled():return {'recorded':False}
    current=now();day=current.date().isoformat();cutoff=(current-timedelta(days=29)).date().isoformat()
    # Atomic dedup per day/module, no upsert. Revoked consent cannot recreate a row.
    result=await request.app.state.db.freemium_analytics.update_one({'_id':uid,'enabled':True,'expires':{'$gt':current}},[{'$set':{'events':{'$setUnion':[{'$filter':{'input':{'$ifNull':['$events',[]]},'as':'event','cond':{'$gte':['$$event.day',cutoff]}}},[{'day':day,'module':data.module}]]},'expires':current+timedelta(days=30)}}])
    return {'recorded':bool(result.matched_count)}
