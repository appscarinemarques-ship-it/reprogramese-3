"""Real week-four HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:reprograme-se-semana4-glicemia-v1'; source=(root/'semana-4-glicemia-energia.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-4-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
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
  page.locator('iframe').evaluate('(f,html)=>f.srcdoc=html',document(mode));frame=page.frame_locator('iframe');frame.locator('#daily-title' if mode=='diaria' else '#day-list details').first.wait_for();return frame
 state=lambda:json.loads(page.evaluate('(k)=>fixtureStorage.getItem(k)',key))
 def advance():page.evaluate('''k=>{const s=JSON.parse(fixtureStorage.getItem(k));s.start='2020-01-01';s.completedOn=s.completedOn.map((d,i)=>s.done[i]?'2020-01-0'+(i+2):'');fixtureStorage.setItem(k,JSON.stringify(s))}''',key)
 f=load();assert 'duas horas depois do almoço' in f.locator('#daily-title').inner_text()
 assert f.locator('#energy-scale').count()==1 and f.locator('#map').count()==1
 f.locator('#energy-scale [data-value="4"]').click();f.locator('#sweet-scale [data-value="2"]').click();assert state()['energy'][0]==4 and state()['sweet'][0]==2 and state()['checkDates'][0]
 initial_date=state()['checkDates'][0]
 f.locator('#practice-options [value="usual"]').check();assert state()['practices'][0]==['usual']
 f.locator('#glp').check();assert f.locator('#glpbox').is_visible() and f.locator('#daily-glp-note').is_visible();f.locator('#glp').uncheck()
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.evaluate('window.scrollTo(0,0)');page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana4_visual.png'),full_page=True)
 assert f.locator('body').evaluate('(el)=>el.scrollWidth<=document.documentElement.clientWidth')
 page.evaluate('window.failSave=true');f.locator('#energy-scale [data-value="5"]').click();assert state()['energy'][0]==4 and 'bloqueou' in f.locator('#measure-feedback').inner_text();f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and sum(state()['done'])==0;assert 'bloqueou' in f.locator('#daily-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(state()['done'])==1
 f=load('semana');assert f.locator('#energy-scale [data-value="4"]').get_attribute('aria-pressed')=='true';assert f.locator('#practice-options [value="usual"]').is_checked()
 titles=[]
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));titles.append(f.locator('#daily-title').inner_text());assert f.locator('#daily-complete').is_enabled()
  f.locator('#energy-scale [data-value="3"]').click();f.locator('#sweet-scale [data-value="2"]').click()
  if slot==1:
   f.locator('#daily-quiz .quiz-card:not([hidden]) [data-answer="Depende"]').click();assert state()['quiz'][2]=='Depende'
   f.locator('#practice-options [value="veg"]').check();assert state()['practices'][slot]==['veg']
   f.locator('#daily-chart').evaluate('(e)=>e.open=true');f.locator('#measure-chart [data-i="0"]').click();assert 'editando' in f.locator('#rec-day').inner_text();f.locator('#energy-scale [data-value="5"]').click();assert state()['energy'][0]==5 and state()['checkDates'][0]==initial_date;f.locator('#rec-reset').click()
  if slot==3:
   f.locator('#daily-quiz .quiz-card:not([hidden]) [data-answer="Verdade"]').click();assert state()['quiz'][3]=='Verdade'
   f.locator('#timer-start').click();assert f.locator('#timer-start').inner_text()=='Pausar';f.locator('#timer-reset').click();assert f.locator('#timer').inner_text()=='10:00'
  if slot==4:
   f.locator('#daily-quiz .quiz-card:not([hidden]) [data-answer="Mito"]').click();assert state()['quiz'][0]=='Mito'
   f.locator('#craving-periods [data-period="tarde"]').click();f.locator('.context-choice[data-context="Cansaço"]').click();assert state()['cravings']['tarde']==1 and len(state()['contexts'])==1
  if slot==5:
   assert f.locator('#count-tarde').inner_text()=='1'
   f.locator('#daily-quiz .quiz-card:not([hidden]) [data-answer="Verdade"]').click();assert state()['quiz'][1]=='Verdade'
  if slot==6:
   f.locator('#weekly-reflection').fill('Minha observação');f.locator('#save-reflection').click();assert state()['reflection']=='Minha observação';f.locator('#consult-generate').click();assert 'Minha observação' in f.locator('#consult-report').inner_text()
  f.locator('#daily-complete').click();assert sum(state()['done'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert len(set(titles))==6;assert f.locator('[data-journey-action="closing"]').is_visible();assert f.locator('[data-journey-action="next"]').is_visible()
 f=load('semana');assert f.locator('#count-tarde').inner_text()=='1' and f.locator('#weekly-reflection').input_value()=='Minha observação'
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1');assert f.locator('#energy-scale [aria-pressed=true]').count()==0
 assert not errors,errors;browser.close();print('PASS: 7 days, baseline sequence, check-ins and corrections, practices, quiz, GLP-1, timer, craving map, reflection/report, rollback, same-day lock, resumption, shared weekly state, account isolation.')
