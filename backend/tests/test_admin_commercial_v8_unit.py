"""Execute admin handlers offline with a fake database, without authorizing external access."""
import ast,asyncio,os,sys
from datetime import datetime,timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from routes.ai_usage import DEFAULTS, request_limit, model_config, optional_global_limit, tts_request_limit
p=ROOT/'routes/admin.py'
nodes=[n for n in ast.parse(p.read_text()).body if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)) and n.name in ('ai','orders')]
for n in nodes:
    n.decorator_list=[]; n.returns=None
    for arg in n.args.args:arg.annotation=None
    n.args.defaults=[]
ns=globals()|{'now':lambda:datetime(2026,12,19,tzinfo=timezone.utc),'safe_response':lambda r:r.headers.update({'Cache-Control':'private, no-store'})}
exec(compile(ast.Module(body=nodes,type_ignores=[]),str(p),'exec'),ns)
class Counts:
    async def aggregate(self,q):
        for f,c in [('cora',8),('cora__global',5),('nutriscan',2),('tts',3),('tts__global',3)]:yield {'_id':f,'calls':c}
class Orders:
    def find(self,q,projection):return self
    def sort(self,*a):return self
    def skip(self,*a):return self
    def limit(self,*a):return self
    async def to_list(self,n):return [{'_id':'o','state':'pending','checkout_url':'https://secret.example/pay'}]
    async def count_documents(self,q):return 1 if not q else 0
async def main():
    db=SimpleNamespace(ai_request_budget=Counts(),commercial_orders=Orders(),commercial_checkout_claims=Orders());req=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db=db)));resp=SimpleNamespace(headers={})
    with patch.dict(os.environ,{'RP_AI_CORA_GLOBAL_MONTHLY_LIMIT':'10','RP_AI_NUTRISCAN_GLOBAL_MONTHLY_LIMIT':'','RP_AI_TTS_GLOBAL_MONTHLY_LIMIT':'0','RP_TTS_MONTHLY_LIMIT':'10'}):
        r=await ns['ai'](req,resp);features={x['feature']:x for x in r['features']}
        assert features['cora']['global_remaining']==5 and features['cora']['attempts']==8
        assert features['nutriscan']['global_limit'] is None and features['nutriscan']['global_remaining'] is None
        assert features['tts']['global_limit']==0 and features['tts']['global_remaining']==0 and features['tts']['attempts']==3
        assert r['cost_available'] is False and resp.headers['Cache-Control']=='private, no-store'
    o=await ns['orders'](req,resp,1);assert o['items'][0]['has_checkout_link'] and 'checkout_url' not in o['items'][0] and o['checkout_claims']==1
    print('PASS: administrative global caps, disabled/unset distinction, TTS, no billed-cost fiction, no checkout URL returned, no external calls.')
if __name__=='__main__':asyncio.run(main())
