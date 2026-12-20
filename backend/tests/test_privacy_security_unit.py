"""Offline tests with fake identity and Mongo atomic updates; no real DB/provider."""
import asyncio, importlib.util, sys, copy, ast
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException, Response
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
def load(name):
    spec=importlib.util.spec_from_file_location('routes.'+name, ROOT/'routes'/f'{name}.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
class Col:
    def __init__(self):self.rows={};self.lock=asyncio.Lock()
    async def update_one(self,q,u,upsert=False):
        async with self.lock:
            k=q['_id']; row=self.rows.get(k)
            if row is None and upsert:
                self.rows[k]={'_id':k,**u.get('$setOnInsert',{})};return SimpleNamespace(modified_count=0)
            if row is None:return SimpleNamespace(modified_count=0)
            if 'count' in q and row['count']>=q['count']['$lt']:return SimpleNamespace(modified_count=0)
            for f,v in u.get('$inc',{}).items():row[f]+=v
            return SimpleNamespace(modified_count=1 if '$inc' in u else 0)
    async def find_one(self,q,*args):return copy.deepcopy(self.rows.get(q['_id']))
async def expect(code,coro):
    try:await coro
    except HTTPException as e:assert e.status_code==code,(e.status_code,code)
    else:raise AssertionError(f'Expected {code}')
async def main():
    mongo=ModuleType('pymongo.errors');mongo.DuplicateKeyError=type('DuplicateKeyError',(Exception,),{})
    auth=ModuleType('routes.auth');auth.get_jwt_secret=lambda:'test-secret';auth.verify_senha=lambda p,h:p==h
    authz=ModuleType('routes.authz');authz.authenticated_user_id=lambda r:r.uid
    admin=ModuleType('routes.admin_access');admin.require_admin=lambda:None
    with patch.dict(sys.modules,{'pymongo.errors':mongo,'routes.auth':auth,'routes.authz':authz,'routes.admin_access':admin}):
        throttle=load('auth_throttle');sys.modules['routes.auth_throttle']=throttle
        db=SimpleNamespace(auth_attempts=Col(),privacy_deletion_requests=Col())
        t=datetime(2026,1,1,tzinfo=timezone.utc)
        async def reserve():
            try:await throttle.reserve(db,'secret','login','identity','secret@example.test',3,t);return 1
            except HTTPException as e:assert e.status_code==429 and 'Retry-After' in e.headers;return 0
        assert sum(await asyncio.gather(*[reserve() for _ in range(20)]))==3
        assert 'secret@example.test' not in repr(db.auth_attempts.rows)
        assert all(v['expires']>t for v in db.auth_attempts.rows.values())
        await throttle.reserve(db,'secret','login','identity','secret@example.test',3,t+timedelta(minutes=15))
        async def user(q,*args):return {'senha_hash':'correct'} if q['user_id'] in ('A','B') else None
        db.users=SimpleNamespace(find_one=user)
        privacy=load('privacy_requests');privacy.throttle=lambda *args:asyncio.sleep(0)
        req=lambda uid:SimpleNamespace(uid=uid,app=SimpleNamespace(state=SimpleNamespace(db=db)))
        assert (await privacy.get_deletion(req('A'),Response()))['request'] is None
        await expect(401,privacy.request_deletion(privacy.DeletionRequest(password='wrong'),req('A'),Response()))
        assert not db.privacy_deletion_requests.rows
        first=await privacy.request_deletion(privacy.DeletionRequest(password='correct'),req('A'),Response())
        repeat=await privacy.request_deletion(privacy.DeletionRequest(password='correct'),req('A'),Response())
        assert first==repeat and first['request']['status']=='requested'
        assert (await privacy.get_deletion(req('B'),Response()))['request'] is None
        second=await privacy.request_deletion(privacy.DeletionRequest(password='correct'),req('B'),Response())
        assert second['request']['request_id']!=first['request']['request_id']
        assert 'correct' not in repr(db.privacy_deletion_requests.rows)
        # Disable legacy partial deletion and verify all public auth routes are throttled.
        source=ast.parse((ROOT/'routes/perfil.py').read_text());fn=next(n for n in source.body if isinstance(n,ast.AsyncFunctionDef) and n.name=='excluir_conta');assert len([n for n in ast.walk(ast.Module(body=fn.body,type_ignores=[])) if isinstance(n,ast.Call) and isinstance(n.func,ast.Attribute) and n.func.attr.startswith('delete')])==0
        source=ast.parse((ROOT/'routes/auth.py').read_text())
        for name in ['registrar_usuario','login_usuario','password_reset','password_reset_confirm']:
            fn=next(n for n in source.body if isinstance(n,ast.AsyncFunctionDef) and n.name==name);assert any(isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=='throttle' for n in ast.walk(fn))
    print('PASS: atomic throttle 3/20; expiry and new window; no raw identifier; wrong password refused; protocol idempotent; separate accounts; no stored password; legacy deletion disabled; auth route protection. Fake DB only.')
if __name__=='__main__':asyncio.run(main())
