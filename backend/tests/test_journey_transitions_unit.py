"""Summary policy exercised with a simulated database cursor; no server deployment."""
import asyncio
import importlib.util
import sys
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch

auth = ModuleType('routes.authz')
auth.authenticated_user_id = lambda request: 'A'
with patch.dict(sys.modules, {'routes.authz': auth}):
    spec = importlib.util.spec_from_file_location('journey_transitions', Path(__file__).resolve().parents[1] / 'routes/journey_v2.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)

class Cursor:
    def __init__(self, docs): self.docs = docs
    async def to_list(self, length): assert length == 12; return self.docs
class Collection:
    def __init__(self, docs): self.docs = docs
    def find(self, query, projection):
        assert query['user_id'] == 'A'; return Cursor(self.docs)
async def check(done, expected):
    docs=[{'week_id':w,'state':{'legacyCompleted':True,'legacyCurrentWeek':12}} for w in done]
    if 12 not in done: docs.append({'week_id':12,'state':{'completedDays':[True,False],'legacyCurrentWeek':12}})
    req=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db=SimpleNamespace(journey_v2_states=Collection(docs)))))
    result=await mod.journey_summary_for_user(req,'A')
    assert result['current_week']==expected and result['completed_weeks']==done and result['completed_days']==len(done)*7+(12 not in done)
async def main():
    for n in range(13): await check(list(range(1,n+1)), min(n+1,12))
    await check([1,3,12],2)
    await check([4,5,6],1)
    print('PASS: 15 server-summary cases, stale legacy pointers, phase boundaries, history gaps and complete journey.')
if __name__ == '__main__': asyncio.run(main())
