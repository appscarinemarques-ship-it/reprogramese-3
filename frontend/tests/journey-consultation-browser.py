"""Actual weekly HTML and shared scripts in isolated Chromium, with fixture storage.
Only URL query and fixture storage are injected because srcdoc has no URL query.
No React, production account or server is involved.
"""
import re, os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'

def document(source):
    def script(m):
        p=root/m[1].split('?')[0].lstrip('/')
        if not p.is_file(): return ''
        js=p.read_text()
        if p.name in ('semana-navegacao.js','weekly-storage.js'):
            js=js.replace('new URLSearchParams(window.location.search)', "new URLSearchParams('?consulta=1')")
        return '<script>'+js.replace('</script>','<\\/script>')+'</script>'
    html=re.sub(r'<script src="([^"]+)"[^>]*></script>',script,source.read_text())
    html=re.sub(r'<link[^>]+href="([^"]+)"[^>]*>',lambda m:'<style>'+ (root/m[1].split('?')[0].lstrip('/')).read_text()+'</style>' if (root/m[1].split('?')[0].lstrip('/')).is_file() else '',html)
    return html.replace('<head>','<head><script>Object.defineProperty(window,"localStorage",{value:parent.fixtureStorage});</script>',1)

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(6000)
    page.route('**/*',lambda r:r.abort())
    page.set_content('''<script>const data=new Map([['menopausa_user_id','A'],['menopausa_token','fixture']]);window.writes=[];window.fixtureStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,String(v))},removeItem:k=>{writes.push(k);data.delete(k)}};</script><iframe style="width:100%;height:95vh"></iframe>''')
    for n in range(1,13):
        file=next(root.glob(f'semana-{n}-*.html'))
        page.locator('iframe').evaluate('(f,html)=>f.srcdoc=html',document(file));f=page.frame_locator('iframe')
        f.locator('main').wait_for()
        f.locator('body').evaluate('''el=>new Promise(resolve=>{const check=()=>{if(el.ownerDocument.readyState==='complete')setTimeout(resolve,50);else setTimeout(check,20)};check()})''')
        assert f.locator('body').evaluate('el=>Array.from(el.querySelectorAll("button,input,select,textarea")).every(x=>x.disabled)'),f'week {n}: enabled controls'
        assert f.locator('body').evaluate('el=>{try{el.ownerDocument.defaultView.weeklyStorage.setItem("test","blocked");return false}catch(e){return e.message.includes("Consulta")}}'),f'week {n}: write allowed'
        assert f.locator('body').evaluate('el=>Array.from(el.querySelectorAll("a[data-journey-action=closing],a[data-journey-action=daily]")).every(x=>x.hidden)'),f'week {n}: action visible'
        assert f.locator('main').inner_text().strip(),f'week {n}: empty content'
        # The original disclosure controls stay readable; no data is written by initialization.
        assert page.evaluate('writes.length')==0, f'week {n}: unexpected writes'
        if n<12:
            f.locator('body').evaluate('''(el,n)=>{const w=el.ownerDocument.defaultView;w.dispatchEvent(new MessageEvent('message',{origin:w.location.origin,source:w.parent,data:{type:'reprograme:week-progress',complete:false,nextRoute:`/semana-${n+1}?conteudos=1&visao=semana`}}))}''',n)
            link=f.locator('a[data-next-week]');assert 'Consultar' in link.inner_text();assert link.get_attribute('href').endswith('visao=semana')
        print(f'PASS week {n}: consultation content, disabled inputs, blocked writes, preserved navigation',flush=True)
    b.close()
