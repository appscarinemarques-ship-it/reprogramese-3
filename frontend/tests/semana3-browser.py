"""Real week-three HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:rpa_s3_stress'; source=(root/'semana-3-estresse-regulacao.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-3-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
  return '<script>'+js.replace('</script>','<\\/script>')+'</script>'
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,source)
 def css(m):
  f=root/m[1].split('?')[0].lstrip('/');return '<style>'+f.read_text()+'</style>' if f.is_file() else ''
 html=re.sub(r'<link[^>]+href="([^"]+)"[^>]*>',css,html)
 image=base64.b64encode((root/'4r-visual/relaxamento.webp').read_bytes()).decode()
 html=html.replace('src="/4r-visual/relaxamento.webp"','src="data:image/webp;base64,'+image+'"')
 return html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:parent.fixtureStorage});</script>',1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844},timezone_id='America/Sao_Paulo');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('''<style>html,body{margin:0}iframe{border:0;width:100%;height:100vh}</style><script>const data=new Map([['menopausa_user_id','A'],['menopausa_token','fixture'],['rp:v2:A:nome_preferido','Carine']]);window.failSave=false;window.fixtureStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(window.failSave)throw Error('storage blocked');data.set(k,String(v))},removeItem:k=>data.delete(k)};</script><iframe></iframe>''')
 def load(mode='diaria'):
  page.locator('iframe').evaluate('(f,html)=>f.srcdoc=html',document(mode));frame=page.frame_locator('iframe');frame.locator('#daily-title' if mode=='diaria' else '#days details').first.wait_for();return frame
 state=lambda:json.loads(page.evaluate('(k)=>fixtureStorage.getItem(k)',key))
 def advance():page.evaluate('''k=>{const s=JSON.parse(fixtureStorage.getItem(k));s.start='2020-01-01';s.completedOn=s.completedOn.map((d,i)=>s.dn[i]?'2020-01-0'+(i+2):'');fixtureStorage.setItem(k,JSON.stringify(s))}''',key)
 f=load();assert 'termômetro' in f.locator('#daily-title').inner_text()
 assert f.locator('#check-st').count()==1 and f.locator('#qz').count()==1
 for _ in range(5):f.locator('#qz [data-v="2"]').click()
 assert state()['dailyOrder']==[1,0,2,3,4,5,6];assert 'Respiração lenta' in f.locator('#daily-title').inner_text();assert f.locator('#daily-complete').is_enabled()
 f.locator('#qgo').click();f.locator('#daily-task-links a').click();assert f.locator('#go').is_visible()
 f.locator('#brp [data-pat="b"]').click();f.locator('#go').click();assert f.locator('#go').inner_text()=='Parar';f.locator('#go').click();assert f.locator('#go').inner_text()=='Começar'
 f.locator('#daily-quiz .quiz-card:not([hidden]) button[data-choice="Depende"]').click();assert state()['themeQuiz'][4]=='Depende'
 f.locator('#check-st').select_option('4');f.locator('#check-em').select_option('3');assert state()['st'][0]==4 and state()['em'][0]==3 and state()['checkDates'][0]
 f.locator('#glp').check();assert f.locator('#glpbox').is_visible();f.locator('#glp').uncheck()
 f.locator('#daily-profile-toggle').evaluate('(e)=>e.open=false')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.evaluate('window.scrollTo(0,0)');page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana3_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and sum(state()['dn'])==0;assert 'bloqueou' in f.locator('#daily-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(state()['dn'])==1
 f=load('semana');assert f.locator('#check-st').input_value()=='4' and f.locator('#check-em').input_value()=='3';assert 'Respiração lenta' in f.locator('#lesson-0').inner_text();assert f.locator('.quiz-card').nth(4).locator('[data-choice="Depende"]').get_attribute('aria-pressed')=='true'
 titles=[]
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));titles.append(f.locator('#daily-title').inner_text());assert f.locator('#daily-complete').is_enabled()
  if slot>=3:
   f.locator('#daily-task-links a').click();field=['f-todo','f-amiga','f-regra','f-minima'][slot-3];assert f.locator('#'+field).is_visible();f.locator('#'+field).fill('Registro '+str(slot))
  f.locator('#daily-complete').click();assert sum(state()['dn'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert len(set(titles))==6;assert f.locator('[data-journey-action="closing"]').is_visible();assert f.locator('[data-journey-action="next"]').is_visible();assert state()['todo']=='Registro 3' and state()['minima']=='Registro 6'
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1');assert f.locator('#check-st').input_value()=='0'
 for _ in range(5):f.locator('#qz [data-v="0"]').click()
 assert 'Pausa em movimento' in f.locator('#daily-title').inner_text();assert f.locator('#daily-complete').is_enabled()
 assert not errors,errors;browser.close();print('PASS: 7 days, moderate/low recommendation, original quiz and notes, breathing, GLP-1, check-in, rollback, same-day lock, resumption, closing, weekly shared state, simulated account isolation.')
