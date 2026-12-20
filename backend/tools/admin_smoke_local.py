"""Isolated route smoke test; fake storage/session validator, real signed test JWT.
Run as standalone script; does not contact Mongo or modify any production data.
"""
import sys, os, types, asyncio
from pathlib import Path
from datetime import datetime, timezone, timedelta
from unittest.mock import AsyncMock
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import jwt
from fastapi import FastAPI, Depends, HTTPException
from fastapi.testclient import TestClient
secret='local-test-only-32-characters-not-production'
class FakeCursor:
    def __init__(self, rows): self.rows=rows
    def __aiter__(self):
        async def gen():
            for r in self.rows: yield r
        return gen()
    def sort(self,*a): return self
    def skip(self,n): return self
    def limit(self,n): return self
    async def to_list(self,n): return self.rows[:n] if n else self.rows
class Collection:
    def __init__(self,rows=()): self.rows=list(rows)
    async def find_one(self,f,p=None):
        return next((r for r in self.rows if all(r.get(k)==v for k,v in f.items())),None)
    async def count_documents(self,f): return len(self.rows)
    async def insert_one(self,v): self.rows.append(v); return types.SimpleNamespace(inserted_id=v.get('_id'))
    async def update_one(self,f,v,upsert=False):
        r=await self.find_one(f)
        if r is None and upsert: r=dict(f);self.rows.append(r)
        if r is not None: r.update(v.get('$set',{}))
        return types.SimpleNamespace(matched_count=int(r is not None))
    def find(self,*a): return FakeCursor(self.rows)
    def aggregate(self,*a,**kw): return FakeCursor(self.rows)
users=Collection([{'user_id':'admin-id','email':'owner@example.com','name':'Owner'},{'user_id':'ordinary-id','email':'owner@example.com','name':'Ordinary'},{'user_id':'paid-id','email':'paid@example.com','name':'Paid'}])
current=datetime.now(timezone.utc)
db=types.SimpleNamespace(users=users,commercial_orders=Collection([{'_id':'paid-id','rows':[{'paid_at':current,'plan':'annual'}],'cents':14700,'month_cents':14700,'first_paid':current,'paid_orders':1}]),journey_v2_states=Collection([{'_id':'paid-id','weeks':[{'week':1,'state':{'completedWeek':True}}],'last_update':current.isoformat()}]),beta_feedback=Collection(),community_members=Collection(),admin_crm=Collection(),app_settings=Collection(),admin_audit=Collection(),ai_request_budget=Collection([{'_id':'cora','calls':8}]),receitas=Collection())
# Substitute only dependencies outside the routes under test.
auth=types.ModuleType('routes.auth'); auth.db=db
def verify(token):
    try: return jwt.decode(token,secret,algorithms=['HS256'])
    except jwt.PyJWTError: raise HTTPException(401,'Token inválido')
auth.verify_jwt_token=verify; sys.modules['routes.auth']=auth
sessions=types.ModuleType('routes.session_security'); sessions.session_id=lambda token,claims:claims['sid']
async def validate_session(db,uid,sid,iat):
    if sid=='revoked': raise HTTPException(401,'Sessão revogada')
sessions.validate_session=validate_session;sys.modules['routes.session_security']=sessions
pymongo=types.ModuleType('pymongo'); errors=types.ModuleType('pymongo.errors'); errors.DuplicateKeyError=type('DuplicateKeyError',(Exception,),{});pymongo.errors=errors;sys.modules['pymongo']=pymongo;sys.modules['pymongo.errors']=errors
from routes import commercial
# Retain real expiry computation; substitute status database adapter in fake storage.
async def status(db,uid): return {'active':uid=='paid-id','expires_at':None,'plan':'annual' if uid=='paid-id' else None}
commercial.status=status
from routes.authz import authorize_request_user
from routes.admin import router, feedback_router, expiry
from routes.community import router as community_router
app=FastAPI();app.state.db=db;app.include_router(router,prefix='/api',dependencies=[Depends(authorize_request_user)]);app.include_router(feedback_router,prefix='/api',dependencies=[Depends(authorize_request_user)]);app.include_router(community_router,prefix='/api',dependencies=[Depends(authorize_request_user)])
os.environ['RP_ADMIN_USER_IDS']='admin-id';os.environ['REQUIRE_PAID_ACCESS']='true';os.environ['ADMIN_EMAILS']='owner@example.com'
client=TestClient(app)
def headers(uid,sid='ok'):
    return {'Authorization':'Bearer '+jwt.encode({'user_id':uid,'sid':sid,'iat':int(current.timestamp()),'exp':int((current+timedelta(hours=1)).timestamp())},secret,algorithm='HS256')}
a=headers('admin-id');u=headers('ordinary-id');p=headers('paid-id')
checks=[]
def check(label,condition):
    assert condition,label
    checks.append(label);print('PASS',label)
check('unauthenticated blocked',client.get('/api/admin/me').status_code==401)
check('invalid signature blocked',client.get('/api/admin/me',headers={'Authorization':'Bearer invalid'}).status_code==401)
check('ordinary account sharing admin email blocked',client.get('/api/admin/me',headers=u).status_code==403)
check('paid ordinary account blocked',client.get('/api/admin/dashboard',headers=p).status_code==403)
check('revoked admin session blocked',client.get('/api/admin/me',headers=headers('admin-id','revoked')).status_code==401)
check('admin without paid subscription admitted',client.get('/api/admin/me',headers=a).status_code==200)
check('admin route no-store',client.get('/api/admin/me',headers=a).headers['cache-control']=='private, no-store')
os.environ['RP_ADMIN_USER_IDS']='';check('empty allowlist fails closed',client.get('/api/admin/me',headers=a).status_code==403);os.environ['RP_ADMIN_USER_IDS']='admin-id'
check('ordinary admin write blocked',client.put('/api/admin/customers/paid-id',headers=u,json={'stage':'cliente'}).status_code==403)
check('valid CRM stage write',client.put('/api/admin/customers/paid-id',headers=a,json={'stage':'cliente','next_contact':'2027-01-15'}).status_code==200)
check('invalid CRM stage rejected',client.put('/api/admin/customers/paid-id',headers=a,json={'stage':'fake'}).status_code==422)
check('invalid date rejected',client.put('/api/admin/customers/paid-id',headers=a,json={'stage':'novo','next_contact':'2027-02-31'}).status_code==400)
check('invalid admin target rejected',client.put('/api/admin/customers/missing',headers=a,json={'stage':'novo'}).status_code==404)
check('ordinary community admin blocked',client.get('/api/admin/community',headers=u).status_code==403)
check('invalid community URL rejected',client.put('/api/admin/community',headers=a,json={'url':'https://example.org','enabled':True}).status_code==400)
check('admin community update',client.put('/api/admin/community',headers=a,json={'url':'https://chat.whatsapp.com/abcdefghijklmnopqrstuv','enabled':True}).status_code==200)
check('no subscription no community invitation',client.post('/api/community/invite',headers=u,json={'accept_rules':True,'accept_privacy':True}).status_code==403)
check('settings validation',client.put('/api/admin/settings',headers=a,json={'support_email':'invalid'}).status_code==400)
check('support settings update',client.put('/api/admin/settings',headers=a,json={'support_email':'support@example.com'}).status_code==200)
check('support settings consumed by member',client.get('/api/support-contact',headers=p).json()['support_email']=='support@example.com')
check('feedback submitted by member',client.post('/api/beta-feedback',headers=p,json={'category':'erro','message':'A tela não abriu','device':'android','screen':'Início'}).status_code==200)
check('feedback invalid category rejected',client.post('/api/beta-feedback',headers=p,json={'category':'other','message':'abc'}).status_code==422)
check('feedback hidden from regular account',client.get('/api/admin/feedback',headers=p).status_code==403)
check('admin feedback retrieval',client.get('/api/admin/feedback',headers=a).status_code==200)
r=client.get('/api/admin/dashboard',headers=a);check('dashboard calculation',r.status_code==200 and r.json()['active']==1 and r.json()['approved_cents']==14700 and r.json()['phases']==[1,0,0,0])
check('AI usage actual counters',client.get('/api/admin/ai',headers=a).json()['features'][0]['attempts']==8)
check('expiry stacks payments',expiry([{'paid_at':current,'plan':'annual'},{'paid_at':current,'plan':'monthly'}])==commercial.add_months(commercial.add_months(current,12),1))
print(f'{len(checks)} checks passed; simulated database/session store, no live Mongo.')
