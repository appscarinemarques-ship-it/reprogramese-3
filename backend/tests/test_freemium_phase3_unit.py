import asyncio,os,sys,json
from pathlib import Path
from datetime import date
from types import ModuleType,SimpleNamespace
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from routes.package_lookup import valid_barcode,candidate,lookup
from routes.ai_usage import _reserve
from test_ai_usage_unit import Collection
from fastapi import HTTPException
from test_jejum_access import mod

async def main():
    assert valid_barcode('7891234567890') and valid_barcode('12345678')
    for code in ('','1','../../etc','a'*13,'123456789'):
        assert not valid_barcode(code)
    data=candidate({'product':{'product_name':'x','ingredients_text_pt':'leite','nutriments':{'proteins_100g':10,'sugars_100g':3}}})
    assert data['requires_confirmation'] and data['per100_reference']['total_sugar']==3 and data['per100_reference']['fiber'] is None
    with patch.dict(os.environ,{'RP_PACKAGE_LOOKUP_ENABLED':'false'}):
        try: await lookup('7891234567890')
        except HTTPException as e: assert e.status_code==503
        else: raise AssertionError('lookup must be opt-in')
    db=SimpleNamespace(ai_request_budget=Collection())
    async def attempt(owner):
        try: await _reserve(db,owner,'package_reader__free',1,lifetime=True);return 200
        except HTTPException as e:return e.status_code
    outcomes=await asyncio.gather(*(attempt('A') for _ in range(20)))
    assert outcomes.count(200)==1 and outcomes.count(429)==19
    assert await attempt('B')==200
    commercial=ModuleType('routes.commercial')
    async def status(db,uid):return {'active':False}
    commercial.status=status
    class Users:
        async def find_one(self,q,projection):
            assert q=={'user_id':'profile-a'}
            return {'data_nascimento':str(date.today()),'perfil_saude':{'uso_glp1':'uso_atual'}}
    req=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db=SimpleNamespace(users=Users()))))
    with patch.dict(sys.modules,{'routes.commercial':commercial}),patch.dict(os.environ,{'RP_FREEMIUM_STAGING':'true'}):
        data=json.loads((await mod.profile_safety(req)).body)
        assert data=={'known_risk':True,'recording_available':False,'reasons':['idade','glp1']}
    print('PASS: optional lookup, input validation, missing nutrients, lifetime reservation concurrency, owner isolation and fasting profile risk; no network.')
if __name__=='__main__':asyncio.run(main())
