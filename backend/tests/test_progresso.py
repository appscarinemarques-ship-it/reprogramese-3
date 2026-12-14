import os
import secrets
import requests
import pytest
from datetime import date, timedelta

BASE = os.environ.get('RP_TEST_BASE_URL','').rstrip('/')
if not BASE:
    pytest.skip('Use o servidor isolado de homologação', allow_module_level=True)


def account():
    s=requests.Session()
    result=s.post(BASE+'/api/auth/registrar',json={'email':secrets.token_hex(8)+'@example.com','senha':secrets.token_hex(10)})
    assert result.status_code==200
    s.headers.update(Authorization='Bearer '+result.json()['token'])
    return s


def test_progress_revision_isolation():
    a,b=account(),account()
    url=BASE+'/api/progresso'
    assert requests.get(url).status_code==401
    r=a.get(url)
    assert 'no-store' in r.headers['cache-control']
    route=url+'/'+r.json()['today']
    item=a.put(route,json={'weight':72.5,'water':0,'win':'Fui caminhar'}).json()
    assert item['water']==0
    assert b.get(url).json()['entries']==[]
    assert b.delete(route,params={'revision':item['revision']}).status_code==409
    assert a.put(route,json={'mood':4}).status_code==409
    updated=a.put(route,json={'mood':4,'revision':item['revision']}).json()
    assert updated['mood']==4 and 'weight' not in updated
    assert a.delete(route,params={'revision':item['revision']}).status_code==409
    assert a.delete(route,params={'revision':updated['revision']}).status_code==200
    assert a.get(url).json()['entries']==[]


def test_progress_validation():
    s=account()
    path=BASE+'/api/progresso'
    today=s.get(path).json()['today']
    for bad in [{},{'mood':6},{'sleep':25},{'weight':-5},{'win':'  '},{'water':-2},{'unknown':1}]:
        assert s.put(path+'/'+today,json=bad).status_code==422
    for offset in [1,-90]:
        d=(date.fromisoformat(today)+timedelta(days=offset)).isoformat()
        assert s.put(path+'/'+d,json={'mood':3}).status_code==422


def test_scanner_invalid_result(monkeypatch):
    """Rotas locais reais com resposta injetada apenas no provedor de análise."""
    import sys
    from types import SimpleNamespace
    if not os.environ.get('RP_IN_PROCESS_TEST'):
        pytest.skip('Este teste usa o provedor simulado em processo local.')
    from routes import nutriscan

    class Provider:
        result='not json'
        def __init__(self, **kwargs): pass
        def with_model(self, *args): return self
        async def send_message(self, message): return self.result

    monkeypatch.setitem(sys.modules,'emergentintegrations.llm.chat',
                        SimpleNamespace(LlmChat=Provider,UserMessage=SimpleNamespace,ImageContent=SimpleNamespace))
    monkeypatch.setattr(nutriscan,'EMERGENT_LLM_KEY','local-test')
    s=account()
    url=BASE+'/api/nutriscan/analyze'
    upload={'image':('meal.jpg',b'test','image/jpeg')}
    for reply in ['not json','{}','{"error":"unidentified"}','{"calories":-1,"protein":12,"carbs":4,"fat":1}']:
        Provider.result=reply
        r=s.post(url,files=upload)
        assert r.status_code==422 and 'calories' not in r.json()
    Provider.result='{"calories":170,"protein":12,"carbs":9,"fat":2,"meal_name":"Exemplo"}'
    r=s.post(url,files=upload)
    assert r.status_code==200 and r.json()['protein']==12
