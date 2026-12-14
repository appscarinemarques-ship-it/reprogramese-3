"""Real week-six HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:rpa_s6'; source=(root/'semana-6-agua-bebidas-doces.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-6-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
  return '<script>'+js.replace('</script>','<\\/script>')+'</script>'
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,source)
 def css(m):
  f=root/m[1].split('?')[0].lstrip('/');return '<style>'+f.read_text()+'</style>' if f.is_file() else ''
 html=re.sub(r'<link[^>]+href="([^"]+)"[^>]*>',css,html)
 image=base64.b64encode((root/'4r-visual/alimentacao.webp').read_bytes()).decode()
 html=html.replace('src="/4r-visual/alimentacao.webp"','src="data:image/webp;base64,'+image+'"')
 return html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:parent.fixtureStorage});</script>',1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844},timezone_id='America/Sao_Paulo');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('''<style>html,body{margin:0}iframe{border:0;width:100%;height:100vh}</style><script>const data=new Map([['menopausa_user_id','A'],['menopausa_token','fixture'],['rp:v2:A:nome_preferido','Carine']]);window.failSave=false;window.fixtureStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(window.failSave)throw Error('storage blocked');data.set(k,String(v))},removeItem:k=>data.delete(k)};</script><iframe></iframe>''')
 def load(mode='diaria'):
  page.locator('iframe').evaluate('(f,html)=>f.srcdoc=html',document(mode));frame=page.frame_locator('iframe');frame.locator('#daily-title' if mode=='diaria' else '#days details').first.wait_for();return frame
 state=lambda:json.loads(page.evaluate('(k)=>fixtureStorage.getItem(k)',key))
 def advance():page.evaluate('''k=>{const s=JSON.parse(fixtureStorage.getItem(k));s.done=s.done.map((d,i)=>d?'2020-01-0'+(i+2):'');fixtureStorage.setItem(k,JSON.stringify(s))}''',key)
 f=load();assert f.locator('#daily-title').inner_text()=='Você lembra do que comeu. E do que bebeu?'
 assert f.locator('#mapForm').count()==1 and f.locator('#choice').count()==1
 f.locator('#daily-map').evaluate('(e)=>e.open=false');f.locator('#daily-map-link').click();assert f.locator('#daily-map').get_attribute('open') is not None
 f.locator('#occasion').select_option('Almoço');f.locator('#drink').fill('Água com limão');f.locator('[name=motive][value=Sede]').check();f.locator('#mapForm button').click();assert len(state()['entries'])==1 and 'Água com limão' in f.locator('#entries').inner_text()
 f.locator('#choice').select_option('Escolhi o que queria');f.locator('#sweet').select_option('Comi e aproveitei');f.locator('#obs').fill('Observei o sabor');initial_date=state()['checkDates'][0]
 f.locator('#glp').check();assert f.locator('#glpbox').is_visible();f.locator('#glp').uncheck()
 assert f.locator('body').evaluate('(el)=>el.scrollWidth<=document.documentElement.clientWidth')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.evaluate('window.scrollTo(0,0)');page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana6_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#choice').select_option('Fui no automático');assert state()['choice'][0]=='Escolhi o que queria' and 'bloqueou' in f.locator('#saved').inner_text();f.locator('#occasion').select_option('Jantar');f.locator('#drink').fill('Chá');f.locator('#mapForm button').click();assert len(state()['entries'])==1 and f.locator('#drink').input_value()=='Chá';f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and not any(state()['done']);assert 'bloqueou' in f.locator('#daily-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(bool(x) for x in state()['done'])==1
 f=load('semana');assert f.locator('#choice').input_value()=='Escolhi o que queria' and f.locator('#entries li').count()==1
 titles=[]
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));titles.append(f.locator('#daily-title').inner_text());assert f.locator('#daily-complete').is_enabled()
  f.locator('#choice').select_option('Era a opção disponível');f.locator('#sweet').select_option('Hoje não tive vontade')
  if slot==1:
   f.locator('#record-day').select_option('0');f.locator('#choice').select_option('Fui no automático');assert state()['choice'][0]=='Fui no automático' and state()['checkDates'][0]==initial_date;f.locator('#record-day').select_option('1')
  if slot in [2,3,4,5]:
   answer={2:'Verdade',3:'Mito',4:'Depende',5:'Mito'}[slot];q={2:1,3:2,4:0,5:3}[slot];f.locator(f'#daily-quiz .quiz-card:not([hidden]) [data-answer="{answer}"]').click();assert state()['answers'][q]==answer
  if slot==6:
   f.locator('#plan').fill('Escolher com calma');f.locator('#save-reflection').click();assert state()['plan']=='Escolher com calma';f.locator('#reportBtn').click();assert 'Escolher com calma' in f.locator('#report').inner_text()
  f.locator('#daily-complete').click();assert sum(bool(x) for x in state()['done'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert len(set(titles))==6;assert f.locator('[data-journey-action="closing"]').is_visible();assert f.locator('[data-journey-action="next"]').is_visible()
 f=load('semana');assert f.locator('#plan').input_value()=='Escolher com calma'
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1');assert f.locator('#entries li').count()==0 and f.locator('#choice').input_value()==''
 assert not errors,errors;browser.close();print('PASS: seven days, shared state, drink map submit, qualitative check-ins, prior record correction, quizzes, GLP-1, reflection/report, rollback, daily lock, resumption, account isolation.')
