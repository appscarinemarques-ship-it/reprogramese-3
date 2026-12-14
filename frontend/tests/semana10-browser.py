"""Real week-ten HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:reprograme.sustentar.s10.encontros.v1'; source=(root/'semana-10-comer-fora-festas-imprevistos.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-10-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
  return '<script>'+js.replace('</script>','<\\/script>')+'</script>'
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,source)
 def css(m):
  f=root/m[1].split('?')[0].lstrip('/');return '<style>'+f.read_text()+'</style>' if f.is_file() else ''
 html=re.sub(r'<link[^>]+href="([^"]+)"[^>]*>',css,html)
 image=base64.b64encode((root/'4r-visual/metodo-hero.webp').read_bytes()).decode()
 html=html.replace('src="/4r-visual/metodo-hero.webp"','src="data:image/webp;base64,'+image+'"')
 return html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:parent.fixtureStorage});</script>',1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844},timezone_id='America/Sao_Paulo');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('''<style>html,body{margin:0}iframe{border:0;width:100%;height:100vh}</style><script>const data=new Map([['menopausa_user_id','A'],['menopausa_token','fixture'],['rp:v2:A:nome_preferido','Carine']]);window.failSave=false;window.fixtureStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(window.failSave)throw Error('storage blocked');data.set(k,String(v))},removeItem:k=>data.delete(k)};</script><iframe></iframe>''')
 def load(mode='diaria'):
  page.locator('iframe').evaluate('(f,html)=>f.srcdoc=html',document(mode));frame=page.frame_locator('iframe');frame.locator('#daily-title' if mode=='diaria' else '#day-list details').first.wait_for();return frame
 state=lambda:json.loads(page.evaluate('(k)=>fixtureStorage.getItem(k)',key))
 def advance():page.evaluate('''k=>{const s=JSON.parse(fixtureStorage.getItem(k));s.completedOn=s.completedOn.map((d,i)=>d?'2020-01-0'+(i+2):'');fixtureStorage.setItem(k,JSON.stringify(s))}''',key)
 f=load();assert f.locator('#daily-title').inner_text()=='O que você faz questão de aproveitar?'
 assert f.locator('#scene').count()==1 and f.locator('#scene').is_visible() and not f.locator('#experiment').is_visible()
 f.locator('#daily-meals').evaluate('(e)=>e.open=true');assert f.locator('[data-journey-action=livre]').is_visible();assert f.locator('[data-journey-action=guiada]').count()==0;f.locator('#meal').fill('Planejamento fictício');assert state()['meal']=='Planejamento fictício';page.evaluate('window.failSave=true');f.locator('#meal').fill('Falha');assert f.locator('#meal').input_value()=='Planejamento fictício';page.evaluate('window.failSave=false');f.locator('#daily-meals').evaluate('(e)=>e.open=false');
 f.locator('#scene').fill('Quero aproveitar o jantar com amigas');assert state()['entry']['scene']=='Quero aproveitar o jantar com amigas'
 f.locator('#glp-toggle').check();assert f.locator('#glpbox').is_visible();f.locator('#record-glp').click();assert f.locator('#glpNote').is_visible();f.locator('#glpNote').fill('NOTA_FICTICIA');assert state()['entry']['glpNote']=='NOTA_FICTICIA';page.evaluate('window.failSave=true');f.locator('#glpNote').fill('FALHA');assert f.locator('#glpNote').input_value()=='NOTA_FICTICIA';page.evaluate('window.failSave=false');f.locator('#glp-toggle').uncheck();assert not f.locator('#glp-entry').is_visible()
 assert f.locator('body').evaluate('(el)=>el.scrollWidth<=document.documentElement.clientWidth')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana10_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#scene').fill('Falha simulada');assert f.locator('#scene').input_value()=='Quero aproveitar o jantar com amigas';f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and not any(state()['done']);assert 'não conseguiu salvar' in f.locator('#daily-save-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(state()['done'])==1
 f=load('semana');assert f.locator('#scene').input_value()=='Quero aproveitar o jantar com amigas'
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));assert f.locator('#daily-complete').is_enabled()
  if slot<1:
   assert f.locator('#scene').is_visible();f.locator('#scene').fill('Situação observada '+str(slot))
  if 1<=slot<=3:
   assert f.locator('#experiment').is_visible();f.locator('#experiment').fill('Mantive meu lanche habitual');f.locator('#daily-previous-fields').evaluate('(e)=>e.open=true');f.locator('#scene').fill('Cena revisada');assert state()['entry']['scene']=='Cena revisada'
  if 4<=slot<=5:
   assert f.locator('#learned').is_visible();f.locator('#learned').fill('Posso escolher com calma')
  if slot==6:
   for field,value in [('reply','Conversar com amigas'),('support','Se atrasar, posso escolher um petisco'),('resume','Pode guardar um pedaço?')]:
    assert f.locator('#'+field).is_visible();f.locator('#'+field).fill(value)
   f.locator('#consult-generate').click();assert 'Cena revisada' in f.locator('#consult-report').inner_text() and 'NOTA_FICTICIA' not in f.locator('#consult-report').inner_text()
  if slot in [1,2,5]:
   answer={1:'Depende',2:'Verdade',5:'Mito'}[slot];q={1:0,2:1,5:2}[slot];f.locator(f'#daily-quiz .quiz-card:not([hidden]) [data-answer="{answer}"]').click();assert state()['answers'][q]==answer
  f.locator('#daily-complete').click();assert sum(state()['done'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert f.locator('#reflection').is_visible() and 'Conversar com amigas' in f.locator('#plan-content').inner_text();assert f.locator('[data-journey-action="closing"]').is_visible() and f.locator('[data-journey-action="next"]').is_visible()
 f=load('semana');assert f.locator('#weekly-reflection').input_value()=='Posso escolher com calma';f.locator('#weekly-reflection').fill('Aprendizado revisto');f.locator('#save-reflection').click();assert state()['entry']['learned']=='Aprendizado revisto';f=load();f.locator('#daily-previous-fields').evaluate('(e)=>e.open=true');assert f.locator('#learned').input_value()=='Aprendizado revisto'
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1') and f.locator('#scene').input_value()==''
 assert not errors,errors;browser.close();print('PASS: 7 days, shared cumulative record, previous edits, rollback, quizzes, GLP-1, closing, note synchronization, account isolation, mobile width.')
