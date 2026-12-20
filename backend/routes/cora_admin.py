"""Versioned additive editorial guidance, explicit allowlist, no access to private conversations."""
import os
from datetime import datetime,timezone
from uuid import uuid4
from fastapi import APIRouter,HTTPException,Request
from pydantic import BaseModel,Field,StrictBool
from routes.authz import authenticated_user_id
from routes.cora_personality import VERSION
from routes.cora_knowledge import index
router=APIRouter(tags=['Cora administração'])
async def require_admin(request):
    uid=authenticated_user_id(request)
    allowed={s.strip() for s in os.getenv('RP_ADMIN_USER_IDS','').split(',') if s.strip()}
    if uid not in allowed or not await request.app.state.db.users.find_one({'user_id':uid},{'_id':1}):raise HTTPException(403,'Acesso restrito à administração.')
    return uid
class Guidance(BaseModel):
    guidance:str=Field(max_length=2500)
    label:str=Field(min_length=1,max_length=100)
class Activate(BaseModel):
    version:str=Field(min_length=1,max_length=64)
class Feedback(BaseModel):
    helpful:StrictBool
async def active_guidance(db):
    if db is None:return ''
    try:
        active=await db.cora_settings.find_one({'_id':'active'},{'version':1})
        if not active or active.get('version')=='base':return ''
        row=await db.cora_prompt_versions.find_one({'_id':active['version']},{'guidance':1})
        return str((row or {}).get('guidance',''))[:2500]
    except Exception:return ''
@router.get('/admin/settings')
async def settings(request:Request):
    await require_admin(request);db=request.app.state.db
    active=await db.cora_settings.find_one({'_id':'active'},{'version':1})
    rows=await db.cora_prompt_versions.find({}, {'_id':1,'label':1,'guidance':1,'created_at':1}).sort('created_at',-1).limit(40).to_list(40)
    period=datetime.now(timezone.utc).strftime('%Y-%m')
    feedback=await db.cora_feedback.find_one({'_id':period},{'_id':0}) or {}
    return {'base_version':VERSION,'active':(active or {}).get('version','base'),'versions':rows,'sources':index()[0]['sources'],'feedback':{'helpful':feedback.get('helpful',0),'not_helpful':feedback.get('not_helpful',0)},'period':period}
@router.post('/admin/versions')
async def create_version(data:Guidance,request:Request):
    uid=await require_admin(request);db=request.app.state.db;key=uuid4().hex
    # Version creation does not change production behavior; explicit activation required.
    await db.cora_prompt_versions.insert_one({'_id':key,'label':data.label.strip(),'guidance':data.guidance.strip(),'created_at':datetime.now(timezone.utc),'created_by':uid})
    return {'version':key}
@router.put('/admin/active')
async def activate(data:Activate,request:Request):
    uid=await require_admin(request);db=request.app.state.db
    if data.version!='base' and not await db.cora_prompt_versions.find_one({'_id':data.version},{'_id':1}):raise HTTPException(404,'Versão não encontrada.')
    await db.cora_settings.update_one({'_id':'active'},{'$set':{'version':data.version,'updated_at':datetime.now(timezone.utc),'updated_by':uid}},upsert=True)
    await db.cora_prompt_audit.insert_one({'version':data.version,'at':datetime.now(timezone.utc),'actor':uid})
    return {'active':data.version}
@router.post('/feedback')
async def feedback(data:Feedback,request:Request):
    authenticated_user_id(request)
    period=datetime.now(timezone.utc).strftime('%Y-%m')
    await request.app.state.db.cora_feedback.update_one({'_id':period},{'$inc':{'helpful' if data.helpful else 'not_helpful':1}},upsert=True)
    return {'saved':True}
