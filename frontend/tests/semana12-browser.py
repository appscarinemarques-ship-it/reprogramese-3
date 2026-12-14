"""Real week-twelve HTML in isolated Chromium; fake account storage, not full React/API."""
from pathlib import Path
import base64,json,re,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
key='rp:v2:A:reprograme.sustentar.s12.v1'; source=(root/'semana-12-autonomia-identidade.html').read_text()
def document(mode):
 def script(m):
  f=root/m[1].split('?')[0].lstrip('/');js=f.read_text()
  if f.name=='semana-12-diaria.js':js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower())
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
 f=load();assert f.locator('#daily-title').inner_text()=='Olhe para o caminho que percorreu'
 assert f.locator('#entry-letter').count()==0 and f.locator('#continuity').is_hidden()
 f.locator('#entry-discovery').fill('Descoberta fictícia');assert state()['answers']['discovery']=='Descoberta fictícia'
 assert f.locator('[data-journey-action=livre]').is_visible()
 assert f.locator('body').evaluate('(el)=>el.scrollWidth<=document.documentElement.clientWidth')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.screenshot(path=os.environ.get('SCREENSHOT','/mnt/data/Reprograme_Semana12_visual.png'),full_page=True)
 page.evaluate('window.failSave=true');f.locator('#entry-discovery').fill('Falha');assert f.locator('#entry-discovery').input_value()=='Descoberta fictícia';f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_enabled() and not any(state()['completedOn']);assert 'não conseguiu salvar' in f.locator('#daily-save-status').inner_text();page.evaluate('window.failSave=false')
 f.locator('#daily-complete').click();assert f.locator('#daily-complete').is_disabled() and sum(bool(x) for x in state()['completedOn'])==1
 f=load('semana');assert f.locator('#entry-discovery').input_value()=='Descoberta fictícia'
 for slot,field in enumerate(['body','keep','situation','minimum','listen','letter'],1):
  advance();f=load();assert f.locator('#daily-day').inner_text().endswith('Dia '+str(slot+1));assert f.locator('#daily-complete').is_enabled()
  f.locator('#entry-'+field).fill('Registro fictício '+field);assert state()['answers'][field]=='Registro fictício '+field
  f.locator('#daily-previous').evaluate('(e)=>e.open=true');assert f.locator('#entry-discovery').is_visible();f.locator('#entry-discovery').fill('Descoberta revista');assert f.locator('#entry-discovery').count()==1
  if slot==6:
   f.locator('#entry-firstStep').fill('Primeiro passo fictício');f.locator('#entry-review').fill('Rever em 30 dias')
   page.evaluate('window.failSave=true');f.locator('#daily-complete').click();assert not state()['completedOn'][6] and f.locator('#continuity').is_hidden();page.evaluate('window.failSave=false')
  f.locator('#daily-complete').click();assert sum(bool(x) for x in state()['completedOn'])==slot+1 and f.locator('#daily-complete').is_disabled()
 assert f.locator('#continuity').is_visible() and 'Registro fictício letter' in f.locator('#plan-content').inner_text() and 'Primeiro passo fictício' in f.locator('#plan-content').inner_text()
 assert 'Descoberta revista' in f.locator('#plan-content').inner_text() and 'Registro fictício minimum' in f.locator('#plan-content').inner_text()
 assert f.locator('#copy-plan').is_enabled() and f.locator('#print-plan').is_enabled()
 f.locator('#review-worked').fill('Funcionou');f.locator('#review-adjust').fill('Ajustar');page.evaluate('window.failSave=true');f.locator('#continuity-review button').click();assert 'continuityReview' not in state();assert f.locator('#review-worked').input_value()=='Funcionou';page.evaluate('window.failSave=false');f.locator('#continuity-review button').click();assert state()['continuityReview']=={'worked':'Funcionou','adjust':'Ajustar'}
 page.emulate_media(media='print');assert f.locator('#continuity').is_visible() and f.locator('#daily-check').is_hidden() and f.locator('#continuity-review').is_hidden();page.emulate_media(media='screen')
 height=f.locator('body').evaluate('(el)=>el.scrollHeight');page.locator('iframe').evaluate('(el,h)=>el.style.height=h+"px"',height);page.screenshot(path='/mnt/data/Reprograme_Semana12_continuidade.png',full_page=True)
 f=load('semana');assert f.locator('#continuity').is_visible() and f.locator('#review-worked').input_value()=='Funcionou';assert 'Registro fictício letter' in f.locator('#plan-content').inner_text()
 page.evaluate("fixtureStorage.setItem('menopausa_user_id','B')");f=load();assert f.locator('#daily-day').inner_text().endswith('Dia 1') and f.locator('#entry-discovery').input_value()=='' and f.locator('#continuity').is_hidden()
 assert not errors,errors;browser.close();print('PASS: 7 days, original fields, prior edits, rollback, same-day lock, weekly shared state, free planning, continuity, 30-day review, print layout, account isolation, mobile width.')
