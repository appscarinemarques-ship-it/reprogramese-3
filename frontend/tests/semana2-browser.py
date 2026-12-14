"""Real week-two HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:rpa_s2'; source=(root/'semana-2-intestino-variedade.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-2-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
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
 def advance():page.evaluate('''k=>{const s=JSON.parse(fixtureStorage.getItem(k));s.start='2020-01-01';s.completedOn=s.completedOn.map((d,i)=>s.dn[i]?'2020-01-0'+(i+2):'');fixtureStorage.setItem(k,JSON.stringify(s))}''',key)
 f=load();assert 'vegetais' in f.locator('#daily-title').inner_text();assert f.locator('#daily-extra details').count()==1
 assert f.locator('#gut').count()==1 and f.locator('#diversidade').count()==1
 f.locator('#daily-quiz .quiz-card:not([hidden]) button[data-choice="Mito"]').click();assert state()['intestineQuiz'][0]=='Mito'
 f.locator('#fq [data-a="banana"]').click();assert len(state()['fd'])==1
 f.locator('#gut').select_option('4');f.locator('#bowel').select_option('3');assert state()['g'][0]==4 and state()['ev'][0]==3 and state()['checkDates'][0]
 f.locator('#glp').check();assert f.locator('#glpbox').is_visible() and f.locator('#daily-glp-tip').text_content()
 f.locator('#glp').uncheck()
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.evaluate('window.scrollTo(0,0)');page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana2_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and sum(state()['dn'])==0;assert 'bloqueou' in f.locator('#daily-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(state()['dn'])==1
 f=load('semana');assert f.locator('#gut').input_value()=='4' and f.locator('#bowel').input_value()=='3';assert f.locator('#fday').inner_text().strip()=='banana ×';assert f.locator('.quiz-card').first.locator('[data-choice="Mito"]').get_attribute('aria-pressed')=='true'
 titles=[]
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));titles.append(f.locator('#daily-title').inner_text());assert f.locator('#daily-complete').is_enabled()
  if slot==1:
   assert f.locator('#daily-quiz .quiz-card:not([hidden])').count()==2
   f.locator('#daily-food-link').click();f.locator('#fq [data-a="banana"]').click();assert len(state()['fd'])==2 and '1 alimento diferente' in f.locator('#fn').inner_text()
  if slot==2:
   f.locator('#daily-task-links a').click();assert f.locator('#meal').is_visible();f.locator('#meal').fill('Teste de nota');assert state()['meal']=='Teste de nota'
  if slot==3:
   assert f.locator('#daily-task-links a').get_attribute('data-journey-action')=='guiada';f.locator('#daily-quiz .quiz-card:not([hidden]) button[data-choice="Depende"]').click();assert state()['intestineQuiz'][2]=='Depende'
  if slot==5:assert f.locator('#daily-breath').is_visible()
  f.locator('#daily-complete').click();assert sum(state()['dn'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert len(set(titles))==6;assert f.locator('#daily-closing').is_visible();assert f.locator('#daily-next').is_visible()
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1');assert f.locator('#gut').input_value()=='0' and '0 alimentos' in f.locator('#fn').inner_text()
 assert not errors,errors;browser.close();print('PASS: 7 days, 4 quizzes distributed, food deduplication, check-in, GLP-1, same-day lock, save failure, weekly shared state, resumption, closing and simulated isolation.')
