"""Real week-seven HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:reprograme.fortalecer.s7.movimento.v1'; source=(root/'semana-7-musculo-movimento.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-7-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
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
 f=load();assert f.locator('#daily-title').inner_text()=='O que seu corpo já fez hoje?'
 assert f.locator('#scene').count()==1 and f.locator('#scene').is_visible() and not f.locator('#capacity').is_visible()
 f.locator('#scene').fill('Carreguei compras');assert state()['entry']['scene']=='Carreguei compras'
 f.locator('#glp-toggle').check();assert f.locator('#glpbox').is_visible();f.locator('#glp-toggle').uncheck()
 assert f.locator('body').evaluate('(el)=>el.scrollWidth<=document.documentElement.clientWidth')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana7_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#scene').fill('Falha simulada');assert f.locator('#scene').input_value()=='Carreguei compras';f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and not any(state()['done']);assert 'não conseguiu salvar' in f.locator('#daily-save-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(state()['done'])==1
 f=load('semana');assert f.locator('#scene').input_value()=='Carreguei compras'
 fields=['scene','capacity','activity','support','effort','learned','resume']; vals=['Carreguei compras','Levantar da cadeira','Dançar','Depois do almoço','Confortável','Dançar sem compensar','Depois do café']
 for slot in range(1,7):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));assert f.locator('#daily-complete').is_enabled() and f.locator('#'+fields[slot]).is_visible()
  field=f.locator('#'+fields[slot]);field.select_option(vals[slot]) if slot in [2,4] else field.fill(vals[slot]);assert state()['entry'][fields[slot]]==vals[slot]
  if slot==3:
   original=state()['fieldDates']['activity'];f.locator('#daily-previous-fields').evaluate('(e)=>e.open=true');f.locator('#activity').select_option('Caminhar');assert state()['fieldDates']['activity']==original and state()['entry']['activity']=='Caminhar'
  if slot in [1,4,6]:
   answer={1:'Verdade',4:'Mito',6:'Depende'}[slot];q={1:0,4:1,6:2}[slot];f.locator(f'#daily-quiz .quiz-card:not([hidden]) [data-answer="{answer}"]').click();assert state()['answers'][q]==answer
  if slot==4:assert 'terminou bem' in f.locator('#effort-status').inner_text().lower();f.locator('#experiment').fill('Caminhei com calma')
  if slot==6:
   f.locator('#weekly-reflection').fill('Continuar com calma');f.locator('#save-reflection').click();f.locator('#consult-generate').click();assert 'Continuar com calma' in f.locator('#consult-report').inner_text()
  f.locator('#daily-complete').click();assert sum(state()['done'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert f.locator('#reflection').is_visible() and 'Caminhar' in f.locator('#plan-content').inner_text();assert f.locator('[data-journey-action="closing"]').is_visible() and f.locator('[data-journey-action="next"]').is_visible()
 f=load('semana');assert f.locator('#weekly-reflection').input_value()=='Continuar com calma'
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1') and f.locator('#scene').input_value()==''
 assert not errors,errors;browser.close();print('PASS: 7 days, cumulative record, previous-field edits, preserved dates, rollback, quizzes, GLP-1, closing, shared state, account isolation, mobile width.')
