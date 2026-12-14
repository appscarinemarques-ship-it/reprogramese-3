/* Daily view of the original Week 12. Reuses the original fields, continuity plan and storage. */
window.mountWeekTwelveDaily=function({get,days,getState}){
 const main=document.querySelector('main'),daily=new URLSearchParams(location.search).get('visao')==='diaria';
 function link(mode,label){const a=document.createElement('a');a.className='daily-link';a.href='/semana-12?conteudos=1&visao='+mode;a.dataset.journeyAction=mode==='diaria'?'daily':'weekly';a.textContent=label;return a;}
 function theme(){try{const t=localStorage.getItem('reprograme-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch{}}
 theme();window.addEventListener('storage',e=>{if(e.key==='reprograme-theme')theme()});
 if(!daily){main.insertBefore(link('diaria','Abrir minha jornada diária'),main.querySelector('.today'));return ()=>{};}
 document.body.classList.add('week-twelve-daily');
 const shell=document.createElement('article');shell.id='daily-shell';shell.innerHTML=`<header class="daily-header"><p class="daily-eyebrow">REPROGRAME-SE · MÉTODO 4R</p><h1 id="daily-greeting">Olá!</h1><p>Pequenas escolhas transformam grandes histórias.</p><div class="daily-progress-label"><span id="daily-day"></span><span id="daily-count"></span></div><div class="daily-progress" role="progressbar" aria-label="Dias concluídos nesta semana" aria-valuemin="0" aria-valuemax="7"><i></i></div></header><div class="daily-body"><p class="daily-eyebrow" style="margin:0;color:var(--rp-plum)">Autonomia e identidade</p><h2 id="daily-title"></h2><img class="daily-hero" src="/4r-visual/metodo-hero.webp" alt="Ilustração original do Método 4R"><div class="daily-card"><h3>Aprendizado de hoje</h3><p id="daily-summary"></p><details><summary>Entenda um pouco mais</summary><div id="daily-science"></div></details></div><div class="daily-card daily-task"><h3>Sua microtarefa</h3><p id="daily-action"></p><p id="daily-watch"></p></div><div id="daily-check" class="daily-card"><h3>Meu registro de hoje</h3><div id="daily-fields"></div><details id="daily-previous"><summary>Rever ou editar meus registros anteriores</summary><div id="daily-previous-fields"></div></details></div><button class="daily-finish" id="daily-complete" type="button">Concluir meu dia</button><p class="daily-status" id="daily-status" role="status" tabindex="-1"></p><p id="daily-save-status" role="status" class="daily-note"></p><div id="daily-continuity"></div><div id="daily-links"></div></div>`;main.append(shell);
 get('daily-continuity').append(get('continuity'));
 get('daily-links').append(link('semana','Consultar conteúdo completo da semana'));
 const food=main.querySelector('[data-journey-action="livre"]');food.classList.add('daily-link');get('daily-links').append(food);
 let name='';try{name=window.weeklyStorage.getItem('nome_preferido')||'';}catch{}const first=name.trim().split(/\s+/)[0],hour=new Date().getHours();get('daily-greeting').textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+(first?', '+first:'')+'!';
 get('daily-complete').onclick=()=>{if(!get('daily-complete').disabled)get('finish').click();};
 let shown=-1;
 return function render({active:slot,finished,waiting}){
  const d=days[slot],n=getState().completedOn.filter(Boolean).length,can=!finished&&!waiting;
  get('daily-day').textContent='Semana 12 · Dia '+(slot+1);get('daily-count').textContent=n+' de 7 dias concluídos';const bar=shell.querySelector('[role=progressbar]');bar.setAttribute('aria-valuenow',n);bar.querySelector('i').style.width=n/7*100+'%';
  if(slot!==shown){shown=slot;get('daily-title').textContent=d.title;get('daily-summary').textContent=d.conversation[0];get('daily-science').replaceChildren(...d.conversation.slice(1).map(text=>{const p=document.createElement('p');p.textContent=text;return p;}));get('daily-action').textContent=d.activity;get('daily-watch').textContent=d.lead;}
  for(let i=0;i<=slot;i++){
   const target=i===slot?get('daily-fields'):get('daily-previous-fields');
   const group=document.createElement('div');if(i!==slot){const h=document.createElement('h4');h.textContent='Dia '+(i+1)+' · '+days[i].title;group.append(h);}
   for(const [key] of days[i].fields){const field=get('entry-'+key);if(field)group.append(field.closest('.journey-field'));}
   target.append(group);
  }
  get('daily-previous').hidden=slot===0;get('daily-complete').disabled=!can;
  get('daily-complete').textContent=can?'Concluir meu dia':finished?'Semana concluída':'✓ Dia concluído';
  get('daily-status').textContent=can?'':finished?'Você concluiu os sete dias da Semana 12. Seu plano de continuidade está disponível abaixo.':'Por hoje, está feito. Retome amanhã ou reveja seus aprendizados.';
  get('daily-continuity').hidden=!finished;
 };
};
