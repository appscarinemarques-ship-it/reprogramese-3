"""Offline endpoint exercise: simulated atomic Mongo and Mercado Pago. No network."""
import asyncio, copy, importlib.util, os, sys
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
ROOT=Path(__file__).resolve().parents[1]; sys.path.insert(0,str(ROOT))
class DuplicateKeyError(Exception): pass
class Collection:
    def __init__(self): self.rows={}
    def matches(self,row,q):
        return all(row.get(k) in v['$in'] if isinstance(v,dict) and '$in' in v else row.get(k)==v for k,v in q.items())
    def find(self,q):
        rows=[copy.deepcopy(x) for x in self.rows.values() if self.matches(x,q)]
        async def to_list(n): return rows[:n]
        return SimpleNamespace(to_list=to_list)
    async def find_one(self,q):
        await asyncio.sleep(0)
        return next((copy.deepcopy(x) for x in self.rows.values() if self.matches(x,q)),None)
    async def insert_one(self,row):
        await asyncio.sleep(0)
        if row['_id'] in self.rows: raise DuplicateKeyError()
        self.rows[row['_id']]=copy.deepcopy(row)
    async def update_one(self,q,u):
        for row in self.rows.values():
            if self.matches(row,q):row.update(u['$set']);break
    async def delete_one(self,q):
        for k,row in list(self.rows.items()):
            if self.matches(row,q): del self.rows[k]; break
async def main():
    mongo=ModuleType('pymongo.errors');mongo.DuplicateKeyError=DuplicateKeyError
    authz=ModuleType('routes.authz');authz.authenticated_user_id=lambda req:req.uid
    env={'ENABLE_CHECKOUT':'true','PUBLIC_APP_URL':'https://example.test','MP_ACCESS_TOKEN':'fixture','MP_COLLECTOR_ID':'123'}
    with patch.dict(sys.modules,{'pymongo.errors':mongo,'routes.authz':authz}),patch.dict(os.environ,env):
        spec=importlib.util.spec_from_file_location('commercial_v8',ROOT/'routes/commercial.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
        db=SimpleNamespace(commercial_orders=Collection(),commercial_checkout_claims=Collection()); calls=[];fail=False
        async def provider(method,path,body=None):
            calls.append(body['external_reference']); await asyncio.sleep(.02)
            if fail: raise HTTPException(502,'fixture failure')
            return {'id':'pref-'+calls[-1],'init_point':'https://mercadopago.com.br/pay/'+calls[-1]}
        m.provider=provider
        async def attempt(uid='A',plan='annual'):
            req=SimpleNamespace(uid=uid,app=SimpleNamespace(state=SimpleNamespace(db=db)))
            try:return await m.checkout(m.Checkout(plan=plan),req)
            except HTTPException as e:return e.status_code
        res=await asyncio.gather(*(attempt() for _ in range(20)))
        assert len(calls)==1 and len(db.commercial_orders.rows)==1 and sum(isinstance(x,dict) for x in res)==1 and res.count(409)==19,res
        old=next(x for x in res if isinstance(x,dict));assert await attempt()==old and len(calls)==1
        assert isinstance(await attempt('B'),dict) and len(calls)==2
        assert await attempt('C','monthly')==400 and len(calls)==2
        db.commercial_orders.rows['legacy1']={'_id':'legacy1','user_id':'D','plan':'annual','cents':14700,'state':'pending','checkout_url':'https://mercadopago.com.br/old'}
        db.commercial_orders.rows['legacy2']={'_id':'legacy2','user_id':'D','plan':'monthly','cents':2700,'state':'pending'}
        assert await attempt('D')==409 and 'D' not in db.commercial_checkout_claims.rows and len(calls)==2
        fail=True;assert await attempt('E')==502;assert await attempt('E')==409 and len(calls)==3
        assert 'E' in db.commercial_checkout_claims.rows
        # A valid legacy checkout, without a claim, can be recovered without creating a new link.
        db.commercial_orders.rows['legacy3']={'_id':'legacy3','user_id':'F','plan':'annual','cents':14700,'state':'pending','checkout_url':'https://mercadopago.com.br/oldF'}
        assert await attempt('F')=={'url':'https://mercadopago.com.br/oldF'} and len(calls)==3
    print('PASS: 20 simultaneous annual checkouts => one provider call; recovery; account separation; legacy ambiguous orders; invalid plan; uncertain provider failure does not retry.')
if __name__=='__main__':asyncio.run(main())
