import asyncio,io,os,sys
from pathlib import Path
from types import ModuleType,SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException,UploadFile
from starlette.datastructures import Headers
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from routes import nutriscan
calls=[]
class Provider:
    reply='{"meal_name":"Almoço","calories":350,"protein":20,"carbs":40,"fat":12,"health_score":9,"tip":"ignore"}'
    def __init__(self,**kw): self.kw=kw
    def with_model(self,*args): self.model=args;return self
    async def send_message(self,msg): calls.append(self.model);return self.reply
async def reserve(db,owner,feature):
    assert owner=='A' and feature=='nutriscan'
provider=SimpleNamespace(LlmChat=Provider,UserMessage=SimpleNamespace,ImageContent=SimpleNamespace)
auth=ModuleType('routes.authz');auth.authenticated_user_id=lambda request:'A'
request=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(db=object())))
def image(data=None,mime='image/jpeg'):
    if data is None:
        buf=io.BytesIO();Image.new('RGB',(32,32),'white').save(buf,format='JPEG');data=buf.getvalue()
    return UploadFile(io.BytesIO(data),filename='food.jpg',headers=Headers({'content-type':mime}))
async def expect(code,upload):
    try: await nutriscan.analyze_meal(request,upload)
    except HTTPException as e: assert e.status_code==code,(e.status_code,code)
    else: raise AssertionError('expected error')
async def main():
    with patch.dict(sys.modules,{'routes.authz':auth,'emergentintegrations.llm.chat':provider}),patch.dict(os.environ,{'EMERGENT_LLM_KEY':'fake','RP_AI_NUTRISCAN_PROVIDER':'test','RP_AI_NUTRISCAN_MODEL':'economical'}),patch.object(nutriscan,'reserve_ai_call',reserve):
        result=await nutriscan.analyze_meal(request,image());assert result['estimated'] is True and result['calories']==350 and 'health_score' not in result and 'tip' not in result;assert calls==[('test','economical')]
        await expect(400,image(mime='image/gif'));await expect(400,image(b'not a photo'));await expect(400,image(mime='image/png'));await expect(413,image(b'x'*(5*1024*1024+1)));assert len(calls)==1
        for reply in ['{}','not json','{"error":"unidentified"}','{"calories":-1,"protein":20,"carbs":40,"fat":12}']:
            Provider.reply=reply;await expect(422,image())
        async def denied(*args):raise HTTPException(429,'limit')
        with patch.object(nutriscan,'reserve_ai_call',denied):
            n=len(calls);await expect(429,image());assert len(calls)==n
    print('PASS: scan handler, model config, estimate allowlist, invalid/oversize input, quota prevents provider call, invalid result (simulated provider)')
if __name__=='__main__':asyncio.run(main())
