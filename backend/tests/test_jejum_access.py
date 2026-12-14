"""Teste isolado da autorização do módulo. Não utiliza banco real."""
import asyncio
import importlib.util
import json
import os
import sys
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from pathlib import Path

# Simular dependências de autenticação e jornada; o handler real é exercitado.
authz = ModuleType('routes.authz')
authz.authenticated_user_id = lambda request: 'profile-a'
journey = ModuleType('routes.journey_v2')
async def summary(request, uid):
    assert uid == 'profile-a'
    return {'current_week': 7}
journey.journey_summary_for_user = summary
with patch.dict(sys.modules, {'routes.authz': authz, 'routes.journey_v2': journey}):
    spec = importlib.util.spec_from_file_location('jejum_test_module', Path(__file__).resolve().parents[1] / 'routes' / 'jejum.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

class Users:
    def __init__(self, status): self.status = status; self.calls = 0
    async def find_one(self, query, projection):
        assert query == {'user_id':'profile-a'}
        self.calls += 1
        return None if self.status is None else {'plano_status':self.status}

async def run():
    for flag, status, expected in [('false','active',True),('true','active',True),('true','inactive',True),('true',None,True)]:
        users = Users(status)
        req = SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db=SimpleNamespace(users=users))))
        with patch.dict(os.environ, {'REPROGRAME_FASTING_ENABLED':flag}):
            response = await mod.access(req)
        data = json.loads(response.body)
        assert data == {'enabled':expected,'current_week':7 if expected else None,'user_id':'profile-a'}
        assert response.headers['cache-control'] == 'private, no-store'
        if flag == 'false': assert users.calls == 0
    print('PASS: acesso autenticado independente de plano durante homologação, sem cache.')

if __name__ == '__main__': asyncio.run(run())
