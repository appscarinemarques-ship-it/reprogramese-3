import asyncio, os, sys
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from routes.ai_usage import reserve_ai_call, model_config
class Collection:
    def __init__(self): self.rows={}; self.lock=asyncio.Lock()
    async def update_one(self,q,u,upsert=False):
        async with self.lock:
            if upsert: self.rows.setdefault(q['_id'],dict(u['$setOnInsert'])); return SimpleNamespace(modified_count=0)
            row=self.rows[q['_id']]
            if row['count']>=q['count']['$lt']: return SimpleNamespace(modified_count=0)
            row['count']+=1;return SimpleNamespace(modified_count=1)
async def main():
    db=SimpleNamespace(ai_request_budget=Collection());now=datetime(2026,12,13,tzinfo=timezone.utc)
    async def call(owner='A',feature='cora',at=now):
        try: await reserve_ai_call(db,owner,feature,at);return 200
        except HTTPException as e:return e.status_code
    with patch.dict(os.environ,{'RP_AI_CORA_MONTHLY_LIMIT':'3','RP_AI_NUTRISCAN_MONTHLY_LIMIT':'1','RP_AI_CORA_MODEL':'model-staging','RP_AI_CORA_PROVIDER':'provider-staging'}):
        assert model_config('cora')==('provider-staging','model-staging')
        results=await asyncio.gather(*[call() for _ in range(20)]);assert results.count(200)==3 and results.count(429)==17
        assert await call('B')==200;assert await call('A','nutriscan')==200;assert await call('A','nutriscan')==429
        assert await call(at=datetime(2027,1,1,tzinfo=timezone.utc))==200
        assert all(set(row)=={'count','feature','period'} for row in db.ai_request_budget.rows.values())
    with patch.dict(os.environ,{'RP_AI_CORA_MONTHLY_LIMIT':'0'}): assert await call()==429
    with patch.dict(os.environ,{'RP_AI_CORA_MONTHLY_LIMIT':'invalid'}): assert await call()==503
    try: await reserve_ai_call(None,'A','cora')
    except HTTPException as e: assert e.status_code==503
    else: raise AssertionError('fail closed')
    print('PASS: atomic reservation logic with simulated collection, concurrency, quotas, month rollover, owner isolation, disabled/invalid settings, fail closed')
if __name__=='__main__': asyncio.run(main())
