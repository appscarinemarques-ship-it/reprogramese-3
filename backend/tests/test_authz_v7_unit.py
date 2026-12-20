"""Actual shared route dependency with simulated JWT/session/entitlement adapters."""
import asyncio, importlib.util, sys
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from pathlib import Path
from fastapi import HTTPException
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
class Query:
    def __init__(self,pairs):self.pairs=pairs
    def multi_items(self):return self.pairs
async def expect(code, call):
    try:await call
    except HTTPException as e:assert e.status_code==code,(e.status_code,code)
    else:raise AssertionError(f'Expected {code}')
async def main():
    auth=ModuleType('routes.auth');auth.db=object()
    def token(raw):
        if raw not in ('A','B','expired'):raise HTTPException(401)
        return {'user_id':raw,'iat':1}
    auth.verify_jwt_token=token
    sessions=ModuleType('routes.session_security');sessions.session_id=lambda token,claims:token
    async def validate(db,uid,sid,issued):
        if uid=='expired':raise HTTPException(401)
    sessions.validate_session=validate
    commercial=ModuleType('routes.commercial');commercial.access_required=lambda:True
    async def status(db,uid):return {'active':uid=='A'}
    commercial.status=status
    admin=ModuleType('routes.admin_access')
    async def require_admin(req):raise HTTPException(403)
    admin.require_admin=require_admin
    with patch.dict(sys.modules,{'routes.auth':auth,'routes.session_security':sessions,'routes.commercial':commercial,'routes.admin_access':admin}):
        spec=importlib.util.spec_from_file_location('routes.authz',ROOT/'routes/authz.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        def req(path,method='GET',identity=None,params=None,pairs=(),body=None,template=None):
            async def read():return body
            return SimpleNamespace(headers={**({'Authorization':'Bearer '+identity} if identity else {}),**({'content-type':'application/json'} if body is not None else {})},method=method,url=SimpleNamespace(path=path),scope={'route':SimpleNamespace(path=template or path)},path_params=params or {},query_params=Query(pairs),state=SimpleNamespace(),json=read)
        authorize=module.authorize_request_user
        assert await authorize(req('/api/auth/legal-documents')) is None
        await expect(401,authorize(req('/api/auth/legal-acceptance')))
        await expect(401,authorize(req('/api/auth/legal-acceptance',identity='expired')))
        assert await authorize(req('/api/auth/legal-acceptance',identity='B'))=='B' # expired subscription still can exercise rights
        await expect(403,authorize(req('/api/progresso',identity='B')))
        await expect(403,authorize(req('/api/user/B',identity='A',params={'user_id':'B'})))
        await expect(403,authorize(req('/api/favoritos',identity='A',pairs=[('user_id','A'),('user_id','B')])))
        await expect(403,authorize(req('/api/account-sync','POST','A',body={'nested':[{'userId':'B'}]})))
        await expect(403,authorize(req('/api/admin/privacy',identity='A')))
        assert await authorize(req('/api/progresso',identity='A',pairs=[('user_id','A')]))=='A'
        await expect(401,authorize(req('/api/auth/legal-documents','POST')))
    print('PASS: public GET only, JWT/session rejection, expired subscription privacy access, cross-account path/query/nested JSON denial, admin denial. Simulated adapters; not end-to-end.')
if __name__=='__main__':asyncio.run(main())
