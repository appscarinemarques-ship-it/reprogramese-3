"""Render the real weekly HTML in Chromium srcdoc. Simulates storage and navigation (no API)."""
from pathlib import Path
import base64, json, re, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:rpa_s1'
source=(root/'semana-1-sono-e-ritmo.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/')
  js=f.read_text()
  if f.name=='semana-1-diaria.js':
   js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
   images={name:'data:image/webp;base64,'+base64.b64encode((root/'4r-visual'/name).read_bytes()).decode() for name in ['sono-hero.webp','alimentacao.webp','conhecimento.webp']}
   js=js.replace("'/4r-visual/'+imageForTask[task]",'('+json.dumps(images)+')[imageForTask[task]]')
  if f.name=='semana-navegacao.js': pass
  return '<script>'+js.replace('</script>','<\\/script>')+'</script>'
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,source)
 def css(m):
  f=root/m[1].split('?')[0].lstrip('/')
  return '<style>'+f.read_text()+'</style>' if f.is_file() else ''
 html=re.sub(r'<link[^>]+href="([^"]+)"[^>]*>',css,html)
 image=base64.b64encode((root/'4r-visual/sono-hero.webp').read_bytes()).decode()
 html=html.replace('src="/4r-visual/sono-hero.webp"','src="data:image/webp;base64,'+image+'"')
 return html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:parent.fixtureStorage});</script>',1)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':390,'height':844},timezone_id='America/Sao_Paulo')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('''<style>html,body{margin:0}iframe{border:0;width:100%;height:100vh}</style><script>const data=new Map([['menopausa_user_id','A'],['menopausa_token','fixture'],['rp:v2:A:nome_preferido','Carine']]);window.fixtureStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};</script><iframe></iframe>''')
 def load(mode='diaria'):
  page.locator('iframe').evaluate('(f,html)=>f.srcdoc=html',document(mode))
  frame=page.frame_locator('iframe');frame.locator('#daily-title' if mode=='diaria' else '#lesson-0').wait_for();return frame
 frame=load()
 assert frame.locator('#daily-title').inner_text()=='A luz da manhã ajusta seu relógio interno'
 assert frame.locator('#daily-profile-details').evaluate('(x)=>x.open')
 for i,j in enumerate([0,0,0,2,2]):frame.locator(f'.opt[data-q="{i}"][data-o="{j}"]').click()
 assert 'sódio' in frame.locator('#daily-title').inner_text().lower()
 assert frame.locator('#daily-complete').is_enabled()
 frame.locator('#daily-profile-details > summary').click()
 frame.locator('#daily-quiz .quiz-card:not([hidden]) button[data-choice="Mito"]').click()
 frame.locator('#check-i').select_option('3');frame.locator('#check-e').select_option('4')
 state=lambda:json.loads(page.evaluate('(k)=>fixtureStorage.getItem(k)',key))
 assert state()['dailyOrder']==[4,1,2,3,0,5,6]
 assert state()['themeQuiz'][3]=='Mito' and state()['i'][0]==3 and state()['e'][0]==4
 assert state()['checkDates'][0]
 # Screenshot of isolated rendering (fonts use installed fallbacks if not present).
 height=frame.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.evaluate('window.scrollTo(0,0)');page.screenshot(path='/mnt/data/Reprograme_Semana1_visual.png',full_page=True)
 frame.locator('#daily-complete').click();assert frame.locator('#daily-complete').is_disabled();assert sum(state()['dn'])==1
 frame=load('semana');assert 'sódio' in frame.locator('#lesson-0 > summary').inner_text().lower()
 assert frame.locator('#check-i').input_value()=='3' and frame.locator('#check-e').input_value()=='4'
 assert frame.locator('#lesson-6 > summary').inner_text().endswith('Consulta')
 assert frame.locator('#t-done').is_hidden()
 page.evaluate('''k=>{const s=JSON.parse(fixtureStorage.getItem(k));s.start='2020-01-01';s.completedOn[0]='2020-01-02';fixtureStorage.setItem(k,JSON.stringify(s));}''',key)
 frame=load();assert 'café' in frame.locator('#daily-title').inner_text().lower();assert frame.locator('#daily-complete').is_enabled()
 frame.locator('#daily-complete').click();assert sum(state()['dn'])==2;assert frame.locator('#daily-complete').is_disabled()
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')")
 frame=load();assert 'luz' in frame.locator('#daily-title').inner_text().lower();assert sum(state()['dn'])==2
 assert not errors, errors
 browser.close()
 print('PASS: real HTML in isolated Chromium: personalized task, quiz/check-in, daily limit, weekly view, resumption and simulated account isolation. No JS exceptions.')
