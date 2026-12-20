import ast, asyncio, unittest
from pathlib import Path
class DuplicateKeyError(Exception): pass
class HTTPException(Exception):
    def __init__(self, status_code, detail): self.status_code=status_code
class Collection:
    def __init__(self): self.rows={}
    async def insert_one(self, row):
        await asyncio.sleep(0)
        if row['_id'] in self.rows: raise DuplicateKeyError()
        self.rows[row['_id']]=row
    async def find_one(self, query): return None
    async def delete_one(self, query): self.rows.pop(query['_id'],None)
class DB:
    def __init__(self): self.commercial_checkout_claims=Collection(); self.commercial_orders=Collection()
source=Path(__file__).resolve().parents[1]/'routes/commercial.py'
node=next(n for n in ast.parse(source.read_text()).body if isinstance(n,ast.AsyncFunctionDef) and n.name=='claim_offer_checkout')
ns=dict(DuplicateKeyError=DuplicateKeyError,HTTPException=HTTPException,now=lambda:None)
exec(compile(ast.Module(body=[node],type_ignores=[]),str(source),'exec'),ns)
claim=ns['claim_offer_checkout']
class Tests(unittest.IsolatedAsyncioTestCase):
    async def test_concurrent(self):
        db=DB(); results=await asyncio.gather(*(claim(db,'u','annual','half',str(i)) for i in range(20)),return_exceptions=True)
        self.assertEqual(sum(r is None for r in results),1)
        self.assertEqual(sum(isinstance(r,HTTPException) and r.status_code==409 for r in results),19)
    async def test_regular(self):
        db=DB(); await claim(db,'u','annual',None,'1'); self.assertEqual(len(db.commercial_checkout_claims.rows),1)
    async def test_regular_concurrent(self):
        db=DB(); results=await asyncio.gather(*(claim(db,'u','annual',None,str(i)) for i in range(20)),return_exceptions=True)
        self.assertEqual(sum(r is None for r in results),1)
        self.assertEqual(sum(isinstance(r,HTTPException) and r.status_code==409 for r in results),19)
    async def test_cross_offer(self):
        db=DB(); await claim(db,'u','founder',None,'1')
        with self.assertRaises(HTTPException): await claim(db,'u','annual','half','2')
    async def test_accounts(self):
        db=DB(); await claim(db,'u','founder',None,'1'); await claim(db,'v','founder',None,'2'); self.assertEqual(len(db.commercial_checkout_claims.rows),2)
if __name__=='__main__': unittest.main()
