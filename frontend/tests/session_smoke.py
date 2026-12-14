"""Local only. Run from aplicativo after build. No external accounts or services."""
import os, sys, threading, time, socket, secrets
from pathlib import Path
sys.path.insert(0, str((Path('backend') if Path('backend').is_dir() else Path('../backend')).resolve()))
os.environ['JWT_SECRET'] = secrets.token_hex(32)
from fastapi import FastAPI, Depends, APIRouter, HTTPException
from fastapi.responses import FileResponse
from mongomock_motor import AsyncMongoMockClient
from routes import auth, authz, configuracao_inicial
from playwright.sync_api import sync_playwright
import httpx, uvicorn
app = FastAPI()
db = AsyncMongoMockClient().test
auth.set_db(db)
configuracao_inicial.set_db(db)
api=APIRouter(prefix='/api', dependencies=[Depends(authz.authorize_request_user)])
api.include_router(auth.router, prefix='/auth')
api.include_router(configuracao_inicial.router, prefix='/configuracao')
from routes import jejum, meu_momento, biblioteca, journey_v2, progresso
app.state.db = db
for module in (jejum, meu_momento, biblioteca, journey_v2, progresso):
    api.include_router(module.router)
from routes import nutriscan
api.include_router(nutriscan.router,prefix="/nutriscan")
app.include_router(api)
@app.get('/{path:path}')
def frontend(path):
    if path.startswith('api/'): raise HTTPException(404)
    root = Path('build').resolve()
    file = (root/path).resolve()
    return FileResponse(file if file.is_relative_to(root) and file.is_file() else root/'index.html')

sock=socket.socket()
sock.bind(('127.0.0.1',0))
base='http://127.0.0.1:'+str(sock.getsockname()[1])
server=uvicorn.Server(uvicorn.Config(app, log_level='error'))
threading.Thread(target=server.run,kwargs={'sockets':[sock]},daemon=True).start()
for _ in range(100):
    if server.started: break
    time.sleep(.05)
client=httpx.Client(base_url=base,trust_env=False)
if '--backend' in sys.argv:
    import pytest
    os.environ['RP_TEST_BASE_URL']=base
    os.environ['RP_IN_PROCESS_TEST']='1'
    os.environ['NO_PROXY']='127.0.0.1,localhost'
    fixture = client.post('/api/auth/registrar',json={'email':'teste.homologacao@example.com','senha':'Teste@2026!','nome':'Teste'})
    assert fixture.status_code == 200
    raise SystemExit(pytest.main(['-q', str(Path(auth.__file__).resolve().parents[1]/'tests')]))
password=secrets.token_hex(10)
def headers(t): return {'Authorization':'Bearer '+t}
uids={}
for name in ['ana','bia']:
    r=client.post('/api/auth/registrar',json={'email':name+'@example.com','senha':password,'nome':name})
    assert r.status_code==200, r.text[:120]
    uid=uids[name]=r.json()['user_id']
    token=r.json()['token']
    h=headers(token)
    for i,body in enumerate([dict(nome=name,data_nascimento='1990-01-01',objetivo_principal='Teste'),dict(peso=70,altura=165,sintomas=[]),dict(meta_selecionada='Teste',frase_intencao='Teste')],1):
        r=client.post(f'/api/configuracao/etapa{i}/{uid}',json=body,headers=h)
        assert r.status_code==200, r.text[:160]
assert client.get('/api/auth/me').status_code==401
assert client.get('/api/configuracao/status/'+uids['ana'],headers=h).status_code==403
assert client.get('/api/auth/me?user_id='+uid+'&user_id='+uids['ana'],headers=h).status_code==403
renewed=client.post('/api/auth/refresh-token',json={},headers=h)
assert renewed.status_code == 200
assert client.post('/api/auth/logout',headers=h).status_code==200
assert client.get('/api/auth/me',headers=headers(renewed.json()['token'])).status_code==401
assert client.get('/api/auth/me',headers=h).status_code==401
print('PASS API: duas contas, cadastro, configuração, sessão, escopo e revogação')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},service_workers='block')
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    page.on('pageerror', lambda e:print('ERROR',str(e)[:130]))
    page.set_default_timeout(5000)
    def login(name):
        page.fill('input[name=email]',name+'@example.com')
        page.fill('input[name=password]',password)
        page.click('.auth-submit')
        page.wait_for_selector('[data-testid=inicio-abrir-atividade]')
    def logout():
        if page.viewport_size['width']<600: page.get_by_text('Mais',exact=True).last.click()
        page.get_by_text('Sair da conta',exact=True).filter(visible=True).first.click()
        page.wait_for_selector('.auth-submit')
    try:
        page.goto(base+'/registo')
        page.fill('input[name=name]','Cris')
        page.fill('input[name=email]','cris@example.com')
        page.fill('input[name=password]',password)
        page.click('.auth-submit')
        for field,value in [('nome','Cris'),('peso','70'),('altura','165'),('nascimento','1990-01-01')]:
            page.fill('[data-testid=input-'+field+']',value)
        page.locator('[data-testid^=objetivo-]').first.click()
        page.click('[data-testid=glp1-nao_uso]')
        page.click('[data-testid=btn-salvar-perfil]')
        page.click('[data-testid=btn-continuar-introducao]')
        page.wait_for_selector('[data-testid=inicio-abrir-atividade]')
        logout()
        print('PASS cadastro pelo celular e configuração inicial')
        page.goto(base+'/progresso')
        page.wait_for_selector('.auth-submit')
        login('ana')
        page.get_by_text('Registrar sintomas',exact=True).click()
        page.get_by_text('Cansaço',exact=True).click()
        page.reload()
        page.wait_for_selector('.j12-saved')
        assert 'Cansaço' in page.inner_text('.j12-saved')
        from datetime import date,timedelta
        page.goto(base+'/progresso')
        page.click('header .pg-primary')
        today=page.input_value('dialog input[type=date]')
        prior=(date.fromisoformat(today)-timedelta(days=4)).isoformat()
        page.fill('dialog input[type=date]',prior)
        page.fill('input[name=weight]','71.5')
        page.click('dialog .pg-primary')
        page.wait_for_selector('dialog',state='detached')
        page.click('header .pg-primary')
        for field,value in [('weight','70.2'),('waist','87'),('hips','99'),('water','1400'),('sleep','7.5'),('win','Voltei a caminhar com uma amiga.')]:
            page.fill('dialog [name='+field+']',value)
        page.get_by_label('Muito bom',exact=True).click()
        page.click('dialog .pg-primary')
        page.wait_for_selector('dialog',state='detached')
        page.evaluate("""([d,p])=>{
          const key='rp:v2:'+localStorage.menopausa_user_id+':';
          localStorage.setItem(key+'nutriscan_history',JSON.stringify([{date:d,protein:51,calories:770},{date:d,protein:14,calories:200}]));
          localStorage.setItem(key+'nutrition_profile',JSON.stringify({targetCalories:1870,macros:{protein:90}}));
          localStorage.setItem(key+'rpa_s1',JSON.stringify({dn:[1,1],completedOn:[p,d]}));
        }""",[today,prior])
        page.reload()
        page.wait_for_selector('.pg-wins blockquote')
        assert '70,2' in page.inner_text('.pg-evolution') and '65' in page.inner_text('.pg-food')
        assert 'Cansaço' in page.inner_text('.pg-log')
        for width in [390,1366]:
            page.set_viewport_size({'width':width,'height':844})
            page.wait_for_timeout(150)
            assert page.evaluate('document.documentElement.scrollWidth')<=width
            assert page.locator('.pg-plot>div span').first.bounding_box()['height']<25
            if os.getenv('RP_SHOTS'): page.screenshot(path=os.environ['RP_SHOTS']+'/'+str(width)+'.png')
        page.set_viewport_size({'width':390,'height':844})
        for days in [30,90,7]:
            page.get_by_role('button',name=str(days)+' dias',exact=True).click()
        page.select_option('.pg-evolution select[aria-label="Indicador do gráfico"]','protein')
        assert '65' in page.inner_text('.pg-readout')
        page.locator('.pg-buttons button').first.click()
        page.fill('input[name=water]','1650')
        page.click('dialog .pg-primary')
        page.get_by_text('Água 1650 ml',exact=True).or_(page.get_by_text('Água 1.650 ml',exact=True)).first.wait_for()
        page.click('.pg-photos summary')
        page.fill('.pg-photos input[type=date]',prior)
        page.set_input_files('.pg-photos input[type=file]','public/omeletes.webp')
        page.wait_for_selector('.pg-pair img')
        page.fill('.pg-photos input[type=date]',today)
        page.set_input_files('.pg-photos input[type=file]','public/nuggets.webp')
        page.locator('.pg-pair img').nth(1).wait_for()
        print('PASS painel, filtros, cadastro e edição, integração alimentar, fotos locais e larguras')
        page.goto(base+'/semana-1?conteudos=1')
        page.wait_for_selector('iframe')
        frame=page.locator('iframe').first.element_handle().content_frame()
        frame.wait_for_function('!!window.weeklyStorage')
        frame.evaluate("weeklyStorage.setItem('test', 'Ana')")
        page.goto(base+'/fluxo-4d?section=inicio')
        page.wait_for_selector('.j12-saved')
        logout()
        page.set_viewport_size({'width':1366,'height':820})
        login('bia')
        assert not page.locator('.j12-saved').count()
        page.goto(base+'/progresso')
        page.wait_for_selector('header .pg-primary:enabled')
        page.click('.pg-photos summary')
        page.wait_for_timeout(300)
        assert page.locator('.pg-pair img').count()==0
        assert 'Voltei a caminhar' not in page.inner_text('body')
        assert '970' not in page.inner_text('.pg-food')
        page.goto(base+'/semana-1?conteudos=1')
        page.wait_for_selector('iframe')
        frame=page.locator('iframe').first.element_handle().content_frame()
        frame.wait_for_function('!!window.weeklyStorage')
        assert frame.evaluate("weeklyStorage.getItem('test')") is None
        page.goto(base+'/fluxo-4d?section=inicio')
        page.wait_for_selector('[data-testid=inicio-abrir-atividade]')
        logout()
        login('ana')
        page.wait_for_selector('.j12-saved')
        assert 'Cansaço' in page.inner_text('.j12-saved')
        page.goto(base+'/progresso')
        page.wait_for_selector('.pg-wins blockquote')
        page.click('.pg-photos summary')
        page.locator('.pg-pair img').nth(1).wait_for()
        page.on('dialog',lambda d:d.accept())
        page.locator('.pg-pair button').first.click()
        page.get_by_text('Foto excluída.',exact=True).wait_for()
        page.locator('.pg-buttons button').nth(1).click()
        page.get_by_text('Registro excluído.',exact=True).wait_for()
        page.reload()
        page.wait_for_selector('header .pg-primary:enabled')
        assert 'Voltei a caminhar' not in page.inner_text('body')
        print('PASS exclusão, persistência, separação de fotos e registros')
        page.goto(base+'/pagamento/sucesso')
        page.get_by_text('Aguardando confirmação.',exact=True).wait_for()
        print('PASS Chromium: proteção de rota, login, persistência, troca A/B/A, semanas, logout e pagamento pendente')
    finally:
        print(page.url,page.inner_text('body')[:180])
        browser.close()
