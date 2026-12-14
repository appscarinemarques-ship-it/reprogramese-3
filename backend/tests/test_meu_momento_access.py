"""Teste isolado do gate com autenticação e banco simulados."""
import asyncio
import importlib.util
import json
import os
import sys
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException

authz = ModuleType('routes.authz')
def auth(request):
    if not request.uid: raise HTTPException(401)
    return request.uid
authz.authenticated_user_id = auth
with patch.dict(sys.modules, {'routes.authz': authz}):
    spec = importlib.util.spec_from_file_location('momento_test_module', Path(__file__).resolve().parents[1] / 'routes' / 'meu_momento.py')
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
class Users:
    def __init__(self, status): self.status = status; self.calls = 0
    async def find_one(self, query, projection):
        assert query == {'user_id':'profile-a'}
        self.calls += 1
        return None if self.status is None else {'plano_status': self.status}
async def run():
    for flag, status, expected in [('false','active',True),('true','active',True),('true','inactive',True),('true',None,True)]:
        users = Users(status); req = SimpleNamespace(uid='profile-a',app=SimpleNamespace(state=SimpleNamespace(db=SimpleNamespace(users=users))))
        with patch.dict(os.environ, {'REPROGRAME_MOMENT_ENABLED':flag}): response=await mod.access(req)
        assert json.loads(response.body)=={'enabled':expected,'user_id':'profile-a'}
        assert response.headers['cache-control']=='private, no-store'
        if flag=='false': assert users.calls==0
    try: await mod.access(SimpleNamespace(uid=None))
    except HTTPException as e: assert e.status_code==401
    else: raise AssertionError('Acesso anônimo liberado')
    print('PASS: acesso autenticado independente de plano durante homologação, sem cache.')
if __name__=='__main__': asyncio.run(run())
