"""Real FastAPI routing/grants with simulated auth DB and payments. No providers."""
if __name__ != "__main__":
    import pytest
    pytest.skip("Fixture isolada: execute python tests/test_private_content_unit.py", allow_module_level=True)
import asyncio, sys, time, tempfile
from pathlib import Path
from datetime import datetime, timezone, timedelta
from types import ModuleType, SimpleNamespace
from unittest.mock import patch
import jwt, httpx
from fastapi import FastAPI, APIRouter, Depends, HTTPException
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
SECRET='fixture-secret-not-for-production-'+'x'*32
class Collection:
    def __init__(self, rows): self.rows=rows
    async def find_one(self, query, projection=None):
        return next((r for r in self.rows if all(r.get(k)==v for k,v in query.items())),None)
class Orders:
    def __init__(self): self.rows=[]
    def find(self,query):
        rows=[r for r in self.rows if all(r.get(k)==v for k,v in query.items())]
        class Cursor:
            async def to_list(self, length): return rows.copy()
        return Cursor()
db=SimpleNamespace(users=Collection([{'user_id':'A'},{'user_id':'B'}]),revoked_sessions=Collection([]),commercial_orders=Orders())
auth=ModuleType('routes.auth');auth.db=db;auth.get_jwt_secret=lambda:SECRET
# The unavailable bcrypt/Motor dependencies are not used by this fixture.
def verify(token):
    try: return jwt.decode(token,SECRET,algorithms=['HS256'],options={'require':['exp','user_id','iat']})
    except jwt.InvalidTokenError: raise HTTPException(401,'Token inválido')
auth.verify_jwt_token=verify
pymongo=ModuleType('pymongo'); errors=ModuleType('pymongo.errors');errors.DuplicateKeyError=type('DuplicateKeyError',(Exception,),{})
sys.modules.update({'routes.auth':auth,'pymongo':pymongo,'pymongo.errors':errors})
from routes import authz, private_content, biblioteca, private_recipes
from routes.session_security import issue_grant, read_grant
from routes import commercial
app=FastAPI();app.state.db=db
router=APIRouter(prefix='/api',dependencies=[Depends(authz.authorize_request_user)])
router.include_router(private_content.router);router.include_router(biblioteca.router);router.include_router(private_recipes.router);app.include_router(router)

def token(uid,sid): return jwt.encode({'user_id':uid,'sid':sid,'iat':int(time.time())-10,'exp':int(time.time())+3600},SECRET,algorithm='HS256')
async def main():
    a,b=token('A','sid-a'),token('B','sid-b'); file='semana-1-sono-e-ritmo.html';endpoint='/api/content/weekly/'+file
    db.commercial_orders.rows.append({'_id':'order','user_id':'A','state':'approved','plan':'annual','paid_at':datetime.now(timezone.utc)})
    with tempfile.TemporaryDirectory() as tmp, patch.object(private_content,'ROOT',Path(tmp)),patch.dict('os.environ',{'REQUIRE_PAID_ACCESS':'true'}):
        (Path(tmp)/file).write_text('<html>fixture</html>');(Path(tmp)/'secret.txt').write_text('not for delivery')
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='https://app.example.test') as c:
            assert (await c.get(endpoint)).status_code==401
            assert (await c.post('/api/content/session')).status_code==401
            assert (await c.post('/api/content/session',headers={'Authorization':'Bearer '+b})).status_code==403
            r=await c.post('/api/content/session',headers={'Authorization':'Bearer '+a});assert r.status_code==200,r.text
            cookie=r.headers['set-cookie'];assert all(k.lower() in cookie.lower() for k in ['__Host-rp_weekly','HttpOnly','Secure','SameSite=strict','Path=/','Max-Age=600'])
            r=await c.get(endpoint);assert r.status_code==200 and 'fixture' in r.text and 'no-store' in r.headers['cache-control']
            assert (await c.get('/api/content/weekly/secret.txt')).status_code==404
            assert (await c.get('/api/content/weekly/semana-2-absent.html')).status_code==404
            db.commercial_orders.rows[0]['state']='revoked'; assert (await c.get(endpoint)).status_code==403
            db.commercial_orders.rows[0]['state']='approved';db.revoked_sessions.rows.append({'_id':'sid-a'}); assert (await c.get(endpoint)).status_code==401
            db.revoked_sessions.rows.clear();db.users.rows[0]['password_reset_at']=datetime.now(timezone.utc);assert (await c.get(endpoint)).status_code==401
            del db.users.rows[0]['password_reset_at'];db.users.rows.pop(0); assert (await c.get(endpoint)).status_code==401;db.users.rows.insert(0,{'user_id':'A'})
            claims=verify(a);audio=issue_grant(SECRET,'rp-audio',claims,'sid-a',600,book='book',track='track');assert read_grant(SECRET,'rp-audio',audio)['sid']=='sid-a'
            c.cookies.set(private_content.COOKIE,audio,domain='app.example.test',path='/');assert (await c.get(endpoint)).status_code==401
            expired=issue_grant(SECRET,'rp-weekly',claims,'sid-a',-1);c.cookies.set(private_content.COOKIE,expired,domain='app.example.test',path='/');assert (await c.get(endpoint)).status_code==401
            # Real audio handler using a simulated track manifest and file.
            book=next(iter(biblioteca.BOOKS));folder=Path(tmp)/book;folder.mkdir();(folder/'track.mp3').write_bytes(b'0123456789')
            with patch.object(biblioteca,'AUDIO',Path(tmp)),patch.object(biblioteca,'audio_tracks',lambda _: [{'id':'track','file':'track.mp3'}]):
                t=(await c.post(f'/api/biblioteca/audio-ticket/{book}/track',headers={'Authorization':'Bearer '+a}));assert t.status_code==200,t.text
                url=f'/api/biblioteca/audio-stream/{book}/track';params={'ticket':t.json()['ticket']}
                r=await c.get(url,params=params,headers={'Range':'bytes=1-3'});assert r.status_code==206 and r.content==b'123'
                assert (await c.get(url,params={'ticket':a})).status_code==401
                assert (await c.get(f'/api/biblioteca/audio-stream/{book}/other',params=params)).status_code==401
                db.commercial_orders.rows[0]['state']='revoked';assert (await c.get(url,params=params)).status_code==403
                db.commercial_orders.rows[0]['state']='approved';db.revoked_sessions.rows.append({'_id':'sid-a'});assert (await c.get(url,params=params)).status_code==401;db.revoked_sessions.rows.clear()
                db.users.rows[0]['password_reset_at']=datetime.now(timezone.utc);assert (await c.get(url,params=params)).status_code==401
    # V11 staging: real HTTP routes, simulated accounts/orders, no external calls.
    with tempfile.TemporaryDirectory() as tmp, patch.object(private_content,'ROOT',Path(tmp)), patch.object(biblioteca,'ROOT',Path(tmp)), patch.dict('os.environ',{'REQUIRE_PAID_ACCESS':'true','RP_FREEMIUM_STAGING':'true','ENVIRONMENT':'staging','ENABLE_CHECKOUT':'false'}):
        db.users.rows[0].pop('password_reset_at',None)
        (Path(tmp)/file).write_text('free week')
        (Path(tmp)/'semana-2-fixture.html').write_text('premium week')
        for book in ('peso-invisivel','reprograme-se'):
            (Path(tmp)/biblioteca.BOOKS[book]['file']).write_bytes(b'%PDF-fixture')
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),base_url='https://app.example.test') as c:
            hb={'Authorization':'Bearer '+b}; ha={'Authorization':'Bearer '+a}
            assert (await c.post('/api/content/session',headers=hb)).status_code==200
            assert (await c.get(endpoint)).status_code==200
            assert (await c.get('/api/content/weekly/semana-2-fixture.html')).status_code==403
            assert (await c.get('/api/biblioteca/livros/peso-invisivel',headers=hb)).status_code==200
            assert (await c.get('/api/biblioteca/livros/reprograme-se',headers=hb)).status_code==403
            assert (await c.get('/api/biblioteca/livros/peso-invisivel')).status_code==401
            assert (await c.post('/api/content/session',headers=ha)).status_code==200
            assert (await c.get('/api/content/weekly/semana-2-fixture.html')).status_code==200
            free=await c.get('/api/nutrition/catalog',headers=hb)
            paid=await c.get('/api/nutrition/catalog',headers=ha)
            assert free.status_code==paid.status_code==200,(free.text[:200],paid.text[:200])
            assert len(free.json()['recipes'])==50 and len(paid.json()['recipes'])==593
            assert set(free.json()['plans'])=={'1'} and set(free.json()['plans']['1']['plan'])=={'1'}
            assert len(paid.json()['plans'])==9 and len(paid.json()['plans']['1']['plan'])==7
            assert 'no-store' in free.headers['cache-control']
            assert (await c.get('/api/nutrition/catalog')).status_code==401
            for bid in ('peso-invisivel','cerebro-fome'):
                sample=await c.get('/api/biblioteca/samples/'+bid,headers=hb)
                assert sample.status_code==200 and sample.headers['content-type']=='audio/mpeg' and len(sample.content)<1500000
            assert (await c.get('/api/biblioteca/samples/prazer',headers=hb)).status_code==404
            assert (await c.get('/api/biblioteca/samples/peso-invisivel')).status_code==401
            assert (await c.post('/api/biblioteca/audio-ticket/peso-invisivel/integral',headers=hb)).status_code==403
            db.commercial_orders.rows[0]['paid_at']=datetime.now(timezone.utc)-timedelta(days=400)
            assert (await c.get('/api/content/weekly/semana-2-fixture.html')).status_code==403
            assert (await c.get(endpoint)).status_code==200
            assert len((await c.get('/api/nutrition/catalog',headers=ha)).json()['recipes'])==50
            assert (await c.get('/api/biblioteca/livros/peso-invisivel',headers=ha)).status_code==200
            db.commercial_orders.rows[0]['paid_at']=datetime.now(timezone.utc)
    print('PASS V11: free week and book, anonymous denial, paid URL denial, expiry revalidation; simulated orders.')
    print('PASS: weekly cookie, no anonymous/unpaid access, missing file, logout, password change, deleted account, wrong-purpose/expired grants; audio ranges and revocation.')
if __name__=='__main__': asyncio.run(main())
