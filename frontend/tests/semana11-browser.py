"""Real week-eleven HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:reprograme.sustentar.s11.v1'; source=(root/'semana-11-persistencia-retomada.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-11-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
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
 f=load();assert f.locator('#daily-title').inner_text()=='Nem todo dia sai como planejado'
 f.locator('#ritual').fill('Caminhar');f.locator('#journal-0').fill('A reunião terminou mais tarde do que eu esperava.');assert state()['journal'][0]=='A reunião terminou mais tarde do que eu esperava.'
 f.locator('#effort-scale [data-value="4"]').click();f.locator('#fit-scale [data-value="2"]').click();assert state()['effort'][0]==4 and state()['fit'][0]==2 and state()['checkDates'][0]
 f.locator('#daily-meals').evaluate('(e)=>e.open=true');assert f.locator('[data-journey-action=livre]').is_visible();f.locator('#meal').fill('Plano fictício');assert state()['meal']=='Plano fictício';f.locator('#daily-meals').evaluate('(e)=>e.open=false');
 f.locator('#glp-toggle').check();assert f.locator('#glpbox').is_visible();f.locator('#glp-toggle').uncheck();assert not f.locator('#glpbox').is_visible()
 assert f.locator('body').evaluate('(el)=>el.scrollWidth<=document.documentElement.clientWidth')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana11_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#journal-0').fill('Falha simulada');assert f.locator('#journal-0').input_value()=='A reunião terminou mais tarde do que eu esperava.';f.locator('#effort-scale [data-value="3"]').click();assert f.locator('#effort-scale [data-value="4"]').get_attribute('aria-pressed')=='true';f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and not any(state()['done']);assert 'não conseguiu salvar' in f.locator('#daily-save-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(state()['done'])==1
 f=load('semana');assert f.locator('#journal-0').input_value()=='A reunião terminou mais tarde do que eu esperava.'
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));assert f.locator('#daily-complete').is_enabled()
  assert f.locator('#journal-'+str(slot)).is_visible();f.locator('#journal-'+str(slot)).fill('Escolha '+str(slot));f.locator('#daily-previous').evaluate('(e)=>e.open=true');assert f.locator('#journal-0').is_visible();f.locator('#journal-0').fill('Relato revisto');assert state()['journal'][0]=='Relato revisto';assert f.locator('#journal-0').count()==1
  f.locator('#effort-scale [data-value="2"]').click();f.locator('#fit-scale [data-value="4"]').click();assert state()['effort'][slot]==2 and state()['fit'][slot]==4
  if slot in [1,2,4]:
   answer={1:'Mito',2:'Verdade',4:'Depende'}[slot];q={1:0,2:1,4:2}[slot];f.locator(f'#daily-quiz .quiz-card:not([hidden]) [data-answer="{answer}"]').click();assert state()['answers'][q]==answer
  if slot==6:
   f.locator('#weekly-reflection').fill('Anotação fictícia');f.locator('#save-reflection').click();assert state()['weeklyNote']=='Anotação fictícia';f.locator('#consult-generate').click();assert 'Relato revisto' in f.locator('#consult-report').inner_text()
   page.evaluate('window.failSave=true');f.locator('#daily-complete').click();assert not state()['done'][6] and not f.locator('#reflection').is_visible();page.evaluate('window.failSave=false')
  f.locator('#daily-complete').click();assert sum(state()['done'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert f.locator('#reflection').is_visible() and 'Escolha 6' in f.locator('#plan-content').inner_text();assert f.locator('[data-journey-action="closing"]').is_visible() and f.locator('[data-journey-action="next"]').is_visible()
 f=load('semana');assert f.locator('#weekly-reflection').input_value()=='Anotação fictícia';assert f.locator('#journal-6').input_value()=='Escolha 6'
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1') and f.locator('#ritual').input_value()=='' and f.locator('#journal-0').input_value()==''
 assert not errors,errors;browser.close();print('PASS: 7 days, journal, scales, prior edits, rollback, quizzes, GLP-1, free planning, closing, account isolation, mobile width.')
