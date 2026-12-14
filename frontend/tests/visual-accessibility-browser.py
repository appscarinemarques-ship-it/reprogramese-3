"""Audit the original HTML/CSS/JS in srcdoc; fake account, external resources unavailable.
Text contrast screening excludes gradients, translucent layers, video fallbacks and disabled buttons.
Not an exhaustive accessibility certification."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json,sys,re,base64,os
root=Path(__file__).resolve().parents[1]/'public'; files=sorted(root.glob('semana-*-*.html'),key=lambda f:int(f.name.split('-')[1]))
js='''()=>{const vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible';const rgb=s=>{let m=s.match(/[\\d.]+/g);return m&&m.slice(0,3).map(Number)};const lum=a=>a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const results=[];for(let e of document.querySelectorAll('body *')){if(!vis(e)||!Array.from(e.childNodes).some(n=>n.nodeType===3&&n.textContent.trim())||e.closest('button:disabled,video'))continue;let bg=null;for(let x=e;x;x=x.parentElement){let c=getComputedStyle(x);if(c.backgroundImage!=='none'){bg=null;break;}if(!c.backgroundColor.startsWith('rgba(')&&c.backgroundColor!=='transparent'){bg=rgb(c.backgroundColor);break;}}if(!bg)continue;let c=getComputedStyle(e),a=lum(rgb(c.color)),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);let min=parseFloat(c.fontSize)>=24||parseFloat(c.fontSize)>=18.67&&parseInt(c.fontWeight)>=700?3:4.5;if(ratio<min)results.push([e.tagName+'.'+e.className.toString().slice(0,80),e.textContent.trim().slice(0,45),c.color,bg,ratio.toFixed(2)]);}return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,theme:document.documentElement.dataset.theme||'system',contrast:results};}'''
def document(f,mode):
 def script(m):
  js=(root/m[1].split('?')[0].lstrip('/')).read_text();js=js.replace("new URLSearchParams(location.search).get('visao')==='diaria'",str(mode=='diaria').lower()).replace("new URLSearchParams(location.search).get('visao') === 'diaria'",str(mode=='diaria').lower());return '<script>'+js.replace('</script>','<\\/script>')+'</script>'
 def css(m):
  f=root/m[1].split('?')[0].lstrip('/');return '<style>'+f.read_text()+'</style>' if f.is_file() else ''
 html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,f.read_text());html=re.sub(r'<link[^>]+href="([^"]+)"[^>]*>',css,html)
 html=html.replace('src="/4r-visual/metodo-hero.webp"','src="data:image/webp;base64,'+base64.b64encode((root/'4r-visual/metodo-hero.webp').read_bytes()).decode()+'"')
 return html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:parent.fixtureStorage});</script>',1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':int(os.getenv('AUDIT_WIDTH','320')),'height':900},color_scheme='light');page.set_content("""<style>html,body{margin:0}iframe{border:0;width:100%;height:100vh}</style><script>const data=new Map([['menopausa_user_id','A'],['menopausa_token','fixture']]);window.fixtureStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};</script><iframe></iframe>""")
 out=[]
 for theme in ['light','dark']:
  page.evaluate('(v)=>fixtureStorage.setItem("reprograme-theme",v)',theme)
  for f in files:
   for mode in ['diaria','semana']:
    page.locator('iframe').evaluate('(e,html)=>e.srcdoc=html',document(f,mode));fr=page.frame_locator('iframe');fr.locator('#daily-title' if mode=='diaria' else 'main').wait_for(timeout=3000);res=fr.locator('html').evaluate(js);out.append([f.name,mode,theme,res]);assert res['overflow']==0,(f.name,mode,theme,res);print(f.name.split('-')[1],mode,theme,res['overflow'],len(res['contrast']),flush=True)
 if os.getenv('AUDIT_SCREENSHOT'):
  for theme in ['light','dark']:
   page.evaluate('(v)=>fixtureStorage.setItem("reprograme-theme",v)',theme);page.locator('iframe').evaluate('(e,html)=>e.srcdoc=html',document(files[10],'diaria'));fr=page.frame_locator('iframe');fr.locator('#daily-title').wait_for();page.screenshot(path=os.getenv('AUDIT_SCREENSHOT')+'-'+theme+'.png')
 # Theme switches via storage event, including reset to system, without reloading any records.
 for f in files:
  page.evaluate('fixtureStorage.setItem("reprograme-theme","dark")');page.locator('iframe').evaluate('(e,html)=>e.srcdoc=html',document(f,'diaria'));fr=page.frame_locator('iframe');fr.locator('#daily-title').wait_for();
  assert fr.locator('html').get_attribute('data-rp-resolved-theme')=='dark'
  page.evaluate('fixtureStorage.setItem("reprograme-theme","system")');fr.locator('html').evaluate("e=>e.ownerDocument.defaultView.dispatchEvent(new StorageEvent('storage',{key:'reprograme-theme'}))")
  assert fr.locator('html').get_attribute('data-theme') is None
  assert fr.locator('html').get_attribute('data-rp-resolved-theme')=='light'
  page.emulate_media(color_scheme='dark');expect(fr.locator('html')).to_have_attribute('data-rp-resolved-theme','dark',timeout=3000);page.emulate_media(color_scheme='light');expect(fr.locator('html')).to_have_attribute('data-rp-resolved-theme','light',timeout=3000)
  print('PASS theme reset',f.name,flush=True)
 b.close()
Path(sys.argv[1]).write_text(json.dumps(out,ensure_ascii=False,indent=2))
