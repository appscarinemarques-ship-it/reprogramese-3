import ast, unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
class Collection:
    def __init__(self, rows): self.rows=rows
    def find(self, q):
        self.matches=[r for r in self.rows if all((r.get(k) in v['$in'] if isinstance(v,dict) and '$in' in v else r.get(k)==v) for k,v in q.items())]; return self
    async def to_list(self,n): return self.matches[:n]
    async def find_one(self,q): return next((r for r in self.rows if all((r.get(k) in v['$in'] if isinstance(v,dict) and '$in' in v else r.get(k)==v) for k,v in q.items())),None)
class DB:
    def __init__(self, rows, claims=()): self.commercial_orders=Collection(rows); self.commercial_checkout_claims=Collection(claims)
p=Path(__file__).resolve().parents[1]/'routes/commercial.py'
nodes=[n for n in ast.parse(p.read_text()).body if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)) and n.name in ('aware','now','offer_link_expired','recover_offer_checkout')]
ns={'datetime':datetime,'timezone':timezone,'PLANS':{'founder':{'cents':9700},'annual':{'cents':14700}},'checkout_url':lambda r:r['init_point']}
exec(compile(ast.Module(body=nodes,type_ignores=[]),str(p),'exec'),ns)
recover=ns['recover_offer_checkout']
class Tests(unittest.IsolatedAsyncioTestCase):
    def row(self,**kw): return dict({'_id':'o','user_id':'u','plan':'founder','state':'pending','cents':9700,'checkout_url':'https://mercadopago.com'},**kw)
    async def test_reuse(self): self.assertTrue(await recover(DB([self.row()]),'u','founder',None))
    async def test_regular_annual(self):
        self.assertTrue(await recover(DB([self.row(plan='annual',cents=14700)]),'u','annual',None))
    async def test_conflicting_promo(self):
        self.assertIsNone(await recover(DB([self.row(plan='annual',cents=14700),self.row(_id='p',plan='annual',promo='half',cents=7350)]),'u','annual',None))
    async def test_other_account(self): self.assertIsNone(await recover(DB([self.row(user_id='v')]),'u','founder',None))
    async def test_ambiguous(self): self.assertIsNone(await recover(DB([self.row(),self.row(_id='p')]),'u','founder',None))
    async def test_claim_conflict(self): self.assertIsNone(await recover(DB([self.row()],[{'_id':'u','order_id':'p'}]),'u','founder',None))
    async def test_price(self): self.assertIsNone(await recover(DB([self.row(cents=1)]),'u','founder',None))
    async def test_expired(self): self.assertIsNone(await recover(DB([self.row(expires_at=datetime.now(timezone.utc)-timedelta(seconds=1))]),'u','founder',None))
    async def test_missing_link(self): self.assertIsNone(await recover(DB([self.row(checkout_url=None)]),'u','founder',None))
if __name__=='__main__': unittest.main()
