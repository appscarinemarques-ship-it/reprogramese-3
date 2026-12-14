"""Teste isolado do roteador com autenticação e banco simulados; não é E2E."""
import asyncio, importlib.util, os, sys, types, json, hashlib
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
import httpx
ROOT=Path(__file__).resolve().parents[1]
os.environ['REPROGRAME_LIBRARY_ENABLED']='true'

def auth(request):
    if request.headers.get('authorization')!='Bearer teste':raise HTTPException(401)
    return 'conta-teste'
state={'active':True,'complete':False}
async def summary(request,user_id):return {'completed_weeks':list(range(1,13)) if state['complete'] else []}
for name, attrs in {'routes.authz':{'authenticated_user_id':auth},'routes.auth':{'get_jwt_secret':lambda:'isolated-test-secret-not-production'},'routes.journey_v2':{'journey_summary_for_user':summary}}.items():
    module=types.ModuleType(name);module.__dict__.update(attrs);sys.modules[name]=module
spec=importlib.util.spec_from_file_location('library_under_test', ROOT/'routes/biblioteca.py');lib=importlib.util.module_from_spec(spec);spec.loader.exec_module(lib)
class Users:
    async def find_one(self,*a,**k):return {'plano_status':'active' if state['active'] else 'inactive'}
app=FastAPI();app.state.db=types.SimpleNamespace(users=Users());app.include_router(lib.router,prefix='/api')
async def main():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='http://test') as c:
        base='/api/biblioteca';headers={'Authorization':'Bearer teste'};stream=base+'/audio-stream/cerebro-fome/integral'
        assert (await c.get(base+'/acesso')).status_code==401
        r=await c.get(base+'/acesso',headers=headers);assert r.status_code==200 and list(r.json()['audiobooks'])==['cerebro-fome']
        assert (await c.get(stream)).status_code==401
        assert (await c.post(base+'/audio-ticket/pele/integral',headers=headers)).status_code==404
        t=(await c.post(base+'/audio-ticket/cerebro-fome/integral',headers=headers)).json()['ticket']
        r=await c.get(stream,params={'ticket':t},headers={'Range':'bytes=0-999'});assert r.status_code==206 and len(r.content)==1000 and r.headers['content-range'].startswith('bytes 0-999/')
        assert r.content==(lib.AUDIO/'cerebro-fome/integral.mp3').open('rb').read(1000)
        assert 'no-store' in r.headers['cache-control']
        r=await c.get(stream,params={'ticket':t},headers={'Range':'bytes=-100'});assert r.status_code==206 and len(r.content)==100
        assert (await c.get(stream,params={'ticket':t},headers={'Range':'bytes=999999999-'})).status_code==416
        assert (await c.get(base+'/audio-stream/pele/integral',params={'ticket':t})).status_code==401
        assert (await c.get(base+'/livros/peso-invisivel',headers=headers)).status_code==403
        state['complete']=True;assert (await c.get(base+'/livros/peso-invisivel',headers=headers)).status_code==200
        state['active']=False;assert (await c.get(stream,params={'ticket':t})).status_code==403
        assert (await c.get(base+'/acesso',headers=headers)).json()['audiobooks']=={}
        state['active']=True;os.environ['REPROGRAME_LIBRARY_ENABLED']='false';assert (await c.get(stream,params={'ticket':t})).status_code==403
        for b in lib.BOOKS.values():assert hashlib.sha256((lib.ROOT/b['file']).read_bytes()).hexdigest()==b['sha256']
        print('PASS: catálogo, autenticação simulada, ingresso restrito, Range 206/sufixo/416, bloqueio de assinatura e feature flag, regra de continuidade e 9 hashes PDF.')
asyncio.run(main())
