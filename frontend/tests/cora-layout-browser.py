"""Isolated native-dialog + actual CSS fixture, not a compiled React application."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
css=(root/'public/reprograme-tokens.css').read_text()+(root/'src/components/Jornada12Semanas.css').read_text()+(root/'src/components/GlobalNavigation.css').read_text()+(root/'src/components/CoraMentorPanel.css').read_text()
markup='''<article class="j12-home-cora cora-home"><div class="cora-home-heading"><span class="cora-home-icon">✧</span><div><h3>Um momento com Cora</h3><small>Sua mentora de hábitos</small></div></div><p class="cora-home-message">Que tal reservar um momento de pausa?</p><div class="cora-home-actions"><button class="cora-home-primary">Rever aprendizado</button><button id="opener" class="j12-home-text-link">Conversar com Cora</button><button class="cora-home-dismiss">Agora não</button></div></article>
<dialog class="cora-dialog" aria-labelledby="cora-dialog-title"><header class="cora-header"><span class="cora-header-icon">✧</span><div class="cora-header-copy"><h2 id="cora-dialog-title">Cora</h2><p>Sua mentora de hábitos</p></div><button class="cora-close" aria-label="Fechar Cora">×</button></header><div class="cora-mode"><button aria-pressed="true">Mentoria guiada</button><button aria-pressed="false">Conversar com IA</button></div><div class="cora-body"><section class="cora-mentor"><details class="cora-mentor-consent" open><summary>Preferências de personalização</summary><label><input type="checkbox" checked><span><strong>Personalizar com meus registros neste aparelho</strong><small>Usa conclusões, datas e check-ins estruturados.</small></span></label><label><input type="checkbox" checked><span><strong>Mostrar sugestões na página inicial</strong><small>Mensagens discretas, sem exibir notas ou sintomas.</small></span></label></details><div class="cora-mentor-messages"><p class="cora-mentor-assistant">Em 3 dias dos últimos sete, você marcou estresse em 4 ou 5. Se fizer sentido, reveja uma prática de pausa da semana sobre estresse.</p><div class="cora-mentor-actions"><button>Rever o aprendizado</button><button>Quero adaptar minha rotina</button><button>Ver meu progresso</button></div></div><p class="cora-mentor-note">Mentoria guiada por regras. Não substitui acompanhamento profissional.</p></section></div></dialog>'''
script='''const d=document.querySelector('dialog'),o=document.querySelector('#opener');o.onclick=()=>{d.showModal();d.querySelector('.cora-close').focus()};d.querySelector('.cora-close').onclick=()=>d.close();d.addEventListener('close',()=>o.focus());'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 count=0
 for w,h in [(320,568),(390,844),(768,1024),(1280,800),(844,390)]:
  for theme in ['light','dark']:
   page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
   page.set_content(f'<html data-theme="{theme}"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}\nbody{{margin:0;background:var(--rp-bg);font:16px/1.5 system-ui}}</style></head><body>{markup}<script>{script}</script></body></html>')
   page.locator('#opener').click()
   assert page.locator('dialog').evaluate('(d)=>d.open'),(w,h,theme)
   assert page.locator('.cora-close').evaluate('(e)=>document.activeElement===e')
   box=page.locator('dialog').bounding_box();assert box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(w,h,theme,box)
   assert page.locator('.cora-body').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1 && e.clientHeight>60')
   assert page.locator('article').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
   assert page.locator('dialog').evaluate("d=>Array.from(d.querySelectorAll('button')).every(e=>e.getBoundingClientRect().height>=43)")
   for _ in range(12):
    page.keyboard.press('Tab');assert page.evaluate("document.activeElement===document.body || document.querySelector('dialog').contains(document.activeElement)")
   page.keyboard.press('Escape');page.wait_for_function("!document.querySelector('dialog').open");assert page.locator('#opener').evaluate('(e)=>document.activeElement===e')
   # Reopen and replace the scroll region with AI fixture and composer, mirroring the JSX structure.
   page.locator('#opener').click();page.evaluate('''()=>{const d=document.querySelector('dialog');d.querySelector('.cora-body').innerHTML='<p class="cora-ai-notice">Mensagens são enviadas ao serviço de IA.</p><div class="cora-quick-actions"><button>Entender meu sintoma</button><button>O que comer hoje</button><button>Estou sem energia</button></div><div class="cora-ai-messages"><p class="cora-mentor-assistant">Como posso ajudar hoje?</p></div>';d.insertAdjacentHTML('beforeend','<form class="cora-composer"><input aria-label="Sua pergunta para Cora" placeholder="Digite sua pergunta"><button type="submit" aria-label="Enviar mensagem">➤</button></form>')}''')
   assert page.locator('.cora-body').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1 && e.clientHeight>60')
   composer=page.locator('.cora-composer').bounding_box();assert composer['y']+composer['height']<=h+1
   assert page.locator('dialog').evaluate("d=>Array.from(d.querySelectorAll('button')).every(e=>e.getBoundingClientRect().height>=43)")
   page.locator('.cora-close').click();assert not page.locator('dialog').evaluate('(d)=>d.open');page.close();count+=2
   print(f'PASS {w}x{h} {theme}: guided + AI fixture, bounds, overflow, controls, Escape, focus, composer')
 b.close();print(f'PASS {count} isolated layout states. React rendering not executed.')
