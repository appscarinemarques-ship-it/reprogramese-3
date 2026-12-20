"""Offline acceptance, ownership and read-only deletion inventory. No live data."""
import asyncio, copy, os, sys
from pathlib import Path
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException, Response
from pydantic import ValidationError
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from routes import legal_documents as legal
from tools.privacy_inventory import inventory, selectors

ENV={'RP_LEGAL_APPROVED':'true','RP_LEGAL_VERSION':'1.0','RP_LEGAL_TERMS_URL':'https://example.test/terms/v1','RP_LEGAL_PRIVACY_URL':'https://example.test/privacy/v1'}

def rejects(code, fn):
    try:fn()
    except HTTPException as e:assert e.status_code==code
    else:raise AssertionError(f'Expected {code}')

class Col:
    def __init__(self, rows):self.rows=copy.deepcopy(rows);self.lock=asyncio.Lock()
    @staticmethod
    def matches(row,q):
        for k,v in q.items():
            if k=='$or':
                if not any(Col.matches(row,x) for x in v):return False
            elif k=='legal_acceptances.document_id':
                if any(a['document_id']==v['$ne'] for a in row.get('legal_acceptances',[])):return False
            elif row.get(k)!=v:return False
        return True
    async def find_one(self,q,*args):return next((copy.deepcopy(r) for r in self.rows if self.matches(r,q)),None)
    async def count_documents(self,q):return sum(self.matches(r,q) for r in self.rows)
    async def update_one(self,q,op):
        async with self.lock:
            for r in self.rows:
                if self.matches(r,q):r.setdefault('legal_acceptances',[]).append(copy.deepcopy(op['$push']['legal_acceptances']));return SimpleNamespace(modified_count=1)
            return SimpleNamespace(modified_count=0)
class DB:
    def __init__(self,**cols):self.cols={k:Col(v) for k,v in cols.items()}
    def __getattr__(self,k):return self.cols[k]
    def __getitem__(self,k):return self.cols[k]
    async def list_collection_names(self):return list(self.cols)

async def main():
    assert legal.configuration({}) is None
    assert legal.acceptance(None,False,{}) is None
    rejects(409,lambda:legal.acceptance('x',True,{}))
    rejects(503,lambda:legal.configuration({'RP_LEGAL_VERSION':'1'}))
    for url in ['http://example.test/a','javascript:alert(1)','https://user:pass@example.test/a','https://example.test/a#x']:
        rejects(503,lambda:legal.configuration({**ENV,'RP_LEGAL_TERMS_URL':url}))
    docs=legal.configuration(ENV);ident=docs['document_id'];assert len(ident)==64
    assert ident!=legal.configuration({**ENV,'RP_LEGAL_VERSION':'2.0'})['document_id']
    rejects(409,lambda:legal.acceptance(ident,False,ENV));rejects(409,lambda:legal.acceptance('wrong',True,ENV))
    assert legal.acceptance(ident,True,ENV)['accepted_at'].tzinfo is not None
    try:legal.LegalAcceptance(document_id=ident,accepted='true')
    except ValidationError:pass
    else:raise AssertionError('Strict explicit acceptance required')
    db=DB(users=[{'user_id':'A'},{'user_id':'B'}],privacy_deletion_requests=[{'_id':'A','request_id':'test-protocol','status':'requested'}],cora_memory=[{'_id':'A','notes':['private']},{'_id':'B'}],commercial_orders=[{'user_id':'A'},{'user_id':'B'}],account_sync=[{'user_id':'A'},{'user_id':'B'}],unmapped_example=[{'user_id':'A'}],receitas=[{'user_id':'A'}])
    fake_auth=ModuleType('routes.authz');fake_auth.authenticated_user_id=lambda r:r.uid
    req=lambda uid:SimpleNamespace(uid=uid,app=SimpleNamespace(state=SimpleNamespace(db=db)))
    with patch.dict(sys.modules,{'routes.authz':fake_auth}),patch.dict(os.environ,ENV,clear=True):
        assert (await legal.acceptance_status(req('A'),Response()))['acceptance'] is None
        payload=legal.LegalAcceptance(document_id=ident,accepted=True)
        responses=await asyncio.gather(*[legal.record_acceptance(payload,req('A'),Response()) for _ in range(20)])
        assert len(db.users.rows[0]['legal_acceptances'])==1
        assert all(r['acceptance']==responses[0]['acceptance'] for r in responses)
        assert (await legal.acceptance_status(req('B'),Response()))['acceptance'] is None
        with patch.dict(os.environ,{'RP_LEGAL_VERSION':'2.0'}):
            assert (await legal.acceptance_status(req('A'),Response()))['acceptance'] is None
            new=legal.configuration()['document_id'];await legal.record_acceptance(legal.LegalAcceptance(document_id=new,accepted=True),req('A'),Response())
        assert len(db.users.rows[0]['legal_acceptances'])==2
    before=copy.deepcopy({k:v.rows for k,v in db.cols.items()})
    result=await inventory(db,'test-protocol');counts={r['collection']:r for r in result['matched_collections']}
    assert counts['cora_memory']['matched']==1 and counts['account_sync']['matched']==1
    assert counts['commercial_orders']['classification']=='retention_review'
    assert result['unmapped_collections']==['unmapped_example'] and 'receitas' in result['manual_review']
    assert result['deletion_authorized'] is False and 'private' not in repr(result)
    assert before=={k:v.rows for k,v in db.cols.items()}
    try:await inventory(db,'missing')
    except ValueError:pass
    else:raise AssertionError('Nonexistent request must fail')
    try:selectors({'$ne':None})
    except ValueError:pass
    else:raise AssertionError('Invalid identity must fail')
    print('PASS: config, strict acceptance, stale version, 20 retries one record, two accounts isolated, historical version preserved, inventory read-only and unknown collections flagged. Fake Mongo only.')
if __name__=='__main__':asyncio.run(main())
