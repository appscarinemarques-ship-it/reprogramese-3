"""Simulate two approvals for the same order; no calls to Mercado Pago."""
import asyncio,copy,sys,importlib.util
from pathlib import Path
from datetime import datetime,timezone
from types import ModuleType,SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
async def main():
    mongo=ModuleType('pymongo.errors');mongo.DuplicateKeyError=type('DuplicateKeyError',(Exception,),{})
    authz=ModuleType('routes.authz');authz.authenticated_user_id=lambda r:r.uid
    with patch.dict(sys.modules,{'pymongo.errors':mongo,'routes.authz':authz}):
        spec=importlib.util.spec_from_file_location('commercial_test',ROOT/'routes/commercial.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
        row={'_id':'order','user_id':'A','state':'pending','plan':'annual','cents':14700};reads=0;event=asyncio.Event()
        class Orders:
            async def find_one(self,q):
                nonlocal reads
                if q=={'_id':'order'} and reads<2:
                    snap=copy.deepcopy(row);reads+=1
                    if reads==2:event.set()
                    await event.wait();return snap
                return copy.deepcopy(row) if all(row.get(k)==v for k,v in q.items()) else None
            async def update_one(self,q,u):
                if row['state']==q['state']:row.update(u['$set'])
        async def provider(method,path):return {'external_reference':'order','date_approved':'2026-01-01T00:00:00Z'}
        async def status(db,uid):return {'active':True}
        async def delete(*args):pass
        m.provider=provider;m.checked_state=lambda p,pid,order:'approved';m.status=status
        db=SimpleNamespace(commercial_orders=Orders(),commercial_checkout_claims=SimpleNamespace(delete_one=delete))
        async def attempt(pid):
            try:return await m.reconcile(db,pid,'A')
            except HTTPException as e:return e.status_code
        res=await asyncio.gather(attempt('111'),attempt('222'));assert sum(x==409 for x in res)==1 and sum(isinstance(x,dict) for x in res)==1,res
        winner=row['payment_id'];assert isinstance(await attempt(winner),dict);assert await attempt('333')==409
    print('PASS: concurrent approvals for same order; one winner, second rejected; repeat winner idempotent; no external provider.')
if __name__=='__main__':asyncio.run(main())
