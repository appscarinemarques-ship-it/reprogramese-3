"""Isolated policy tests; simulated database and subscription, no provider."""
import asyncio, os, sys
from pathlib import Path
from datetime import datetime, timezone
from types import SimpleNamespace, ModuleType
from unittest.mock import patch
from fastapi import HTTPException
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from routes.freemium import validate_mode, free_route, authorize_free_route
from routes.ai_usage import reserve_ai_call, reserve_tts_call
from test_ai_usage_unit import Collection

async def result(awaitable):
    try:
        await awaitable
        return 200
    except HTTPException as e:
        return e.status_code

async def main():
    commercial=ModuleType('routes.commercial')
    paid={'P'}
    async def status(db, uid): return {'active':uid in paid}
    commercial.status=status
    db=SimpleNamespace(ai_request_budget=Collection())
    dec=datetime(2026,12,19,tzinfo=timezone.utc); jan=datetime(2027,1,1,tzinfo=timezone.utc)
    env={'RP_FREEMIUM_STAGING':'true','ENVIRONMENT':'staging','ENABLE_CHECKOUT':'false','REQUIRE_PAID_ACCESS':'true','RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'100','RP_AI_NUTRISCAN_GLOBAL_MONTHLY_LIMIT':'100','RP_AI_CORA_MONTHLY_LIMIT':'40','RP_AI_NUTRISCAN_MONTHLY_LIMIT':'10'}
    validate_mode(env)
    for changed in ({'ENVIRONMENT':'production'},{'ENVIRONMENT':'development'},{'ENABLE_CHECKOUT':'true'},{'REQUIRE_PAID_ACCESS':'false'}):
        try: validate_mode({**env,**changed})
        except RuntimeError: pass
        else: raise AssertionError('unsafe mode accepted')
    with patch.dict(sys.modules,{'routes.commercial':commercial}),patch.dict(os.environ,env):
        outcomes=await asyncio.gather(*(result(reserve_ai_call(db,'F','cora',dec)) for _ in range(20)))
        assert outcomes.count(200)==3 and outcomes.count(429)==17
        assert await result(reserve_ai_call(db,'F','cora',jan))==429
        assert await result(reserve_ai_call(db,'F','nutriscan',dec))==200
        assert await result(reserve_ai_call(db,'F','nutriscan',jan))==429
        assert await result(reserve_ai_call(db,'G','cora',dec))==200
        assert await result(reserve_tts_call(db,'F',dec))==403
        paid.add('F');assert await result(reserve_ai_call(db,'F','cora',jan))==200
        paid.remove('F');assert await result(reserve_ai_call(db,'F','cora',jan))==429
        with patch.dict(os.environ,{'RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':''}):
            assert await result(reserve_ai_call(db,'G','cora',jan))==503
        with patch.dict(os.environ,{'RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'0'}):
            assert await result(reserve_ai_call(db,'G','cora',jan))==429
        for path,method in [('/api/progresso','GET'),('/api/progresso/2026-12-19','PUT'),('/api/glp1/applications','GET'),('/api/journey-v2/state/7','GET'),('/api/journey-v2/state/1','PUT'),('/api/glp1-seguranca/verificar','POST')]:
            assert await result(authorize_free_route(db,'F',path,method))==200,path
        for path,method in [('/api/journey-v2/state/7','PUT'),('/api/journey-v2/completed/2','PUT'),('/api/receitas/','GET'),('/api/receitas/123','GET'),('/api/receitas/lista-compras/F/gerar','POST'),('/api/planejamento/gerar-semana/F','POST'),('/api/tts/generate','POST')]:
            assert await result(authorize_free_route(db,'F',path,method))==403,path
            assert await result(authorize_free_route(db,'P',path,method))==200,path
    print('PASS V11: 20 concurrent free attempts, permanent quotas across months, separate accounts/features, upgrade/downgrade, global caps, free route matrix, production lock.')
if __name__=='__main__':asyncio.run(main())
