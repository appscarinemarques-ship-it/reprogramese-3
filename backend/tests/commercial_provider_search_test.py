import unittest
from tools.commercial_reconciliation_plan import search_provider_payments
class Tests(unittest.IsolatedAsyncioTestCase):
    async def test_pages(self):
        async def provider(method,path):
            self.assertEqual(method,'GET'); self.assertIn('external_reference=x',path)
            i=1 if 'offset=0' in path else 2
            return {'results':[{'id':i,'external_reference':'x'}],'paging':{'total':2}}
        rows,complete=await search_provider_payments('x',provider,1)
        self.assertTrue(complete); self.assertEqual(len(rows),2)
    async def test_incomplete(self):
        async def provider(*args): return {'results':[],'paging':{'total':1}}
        self.assertFalse((await search_provider_payments('x',provider))[1])
    async def test_wrong_order(self):
        async def provider(*args): return {'results':[{'id':1,'external_reference':'y'}],'paging':{'total':1}}
        self.assertFalse((await search_provider_payments('x',provider))[1])
    async def test_empty(self):
        async def provider(*args): return {'results':[],'paging':{'total':0}}
        self.assertEqual(await search_provider_payments('x',provider),([],True))
if __name__=='__main__': unittest.main()
