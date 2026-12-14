/* Week 2: same DOM controls, same account-scoped state, no second progress store. */
window.mountWeekTwoDaily=function(ctx){
 const {$,S,D,cur,recDay,done,unl,localDay,acts}=ctx;
 const main=document.querySelector('main');
 const daily=new URLSearchParams(location.search).get('visao')==='diaria';
 function link(mode,label){const a=document.createElement('a');a.className='daily-link';a.href='/semana-2?conteudos=1&visao='+mode;a.dataset.journeyAction=mode==='diaria'?'daily':'weekly';a.textContent=label;return a;}
 function theme(){try{const t=localStorage.getItem('reprograme-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;}catch{}}
 theme();window.addEventListener('storage',e=>{if(e.key==='reprograme-theme')theme()});
 if(!daily){const a=link('diaria','Abrir minha jornada diária');a.style.display='block';a.style.margin='12px 0';main.insertBefore(a,main.querySelector('.today'));return ()=>{};}
 document.body.classList.add('week-two-daily');
 const shell=document.createElement('article');shell.id='daily-shell';
 shell.innerHTML=`<header class="daily-header"><p class="daily-eyebrow">REPROGRAME-SE · MÉTODO 4R</p><h1 id="daily-greeting">Olá!</h1><p>Pequenas escolhas transformam grandes histórias.</p><div class="daily-progress-label"><span id="daily-day"></span><span id="daily-count"></span></div><div class="daily-progress" role="progressbar" aria-label="Dias concluídos nesta semana" aria-valuemin="0" aria-valuemax="7"><i></i></div></header><div class="daily-body"><p class="daily-eyebrow" style="margin:0;color:var(--rp-plum)">Intestino e variedade</p><h2 id="daily-title"></h2><img class="daily-hero" src="/4r-visual/alimentacao.webp" alt="Ilustração do acervo original sobre alimentação"><div id="daily-learning" class="daily-card"><h3>Aprendizado de hoje</h3><p id="daily-summary"></p><details><summary>Entenda o que acontece no seu corpo</summary><p id="daily-science"></p><div id="daily-extra"></div></details></div><div id="daily-task" class="daily-card daily-task"><h3>Sua microtarefa</h3><p id="daily-action"></p><details><summary>Como fazer e o que observar</summary><p id="daily-how"></p><p id="daily-watch"></p><p id="daily-warning"></p><p id="daily-glp-tip"></p></details><a class="daily-link" id="daily-food-link" href="#diversidade">Abrir meu contador de variedade</a><div id="daily-task-links" class="acts"></div></div><div id="daily-quiz" class="daily-card"></div><div id="daily-check" class="daily-card"></div><div class="daily-card daily-tools" id="daily-tools"><details id="daily-food"><summary>Meu contador de variedade alimentar</summary></details><details id="daily-breath"><summary>Exercício de respiração (opcional)</summary></details><details id="daily-meals"><summary>Organizar minha alimentação</summary></details><div id="daily-glp"></div></div><button class="daily-finish" id="daily-complete" type="button">Concluir meu dia</button><p class="daily-status" id="daily-status" role="status"></p><div id="daily-links"></div></div>`;
 main.append(shell);
 const quizSection=main.querySelector('.quiz-card').closest('section');$('daily-quiz').append(quizSection);
 const quiz=[...quizSection.querySelectorAll('.quiz-card')];
 const mechanics=[...$('mec').children];const extras=[...$('saibamais').querySelectorAll(':scope > details')];
 // Move only the selected original learning nodes; keep other nodes in original sections.
 $('daily-check').append($('registro'));$('registro').querySelector('h2').textContent='Meu registro de hoje';
 const chart=document.createElement('details');chart.id='daily-chart';chart.innerHTML='<summary>Minha evolução na semana</summary>';
 const heading=$('registro').querySelector('h3');$('registro').insertBefore(chart,heading);[heading,$('week-chart'),$('week-compare'),$('week-reading'),$('consult-area')].forEach(el=>chart.append(el));
 $('daily-food').append($('diversidade'));$('daily-breath').append($('resp'));$('daily-meals').append($('comer'));
 $('daily-glp').append($('glp').closest('label'),$('glpbox'));
 $('daily-links').append(link('semana','Consultar conteúdo completo da semana'));
 const closing=main.querySelector('[data-journey-action="closing"]');$('daily-links').append(closing);closing.classList.add('daily-link');closing.id='daily-closing';
 const next=main.querySelector('[data-journey-action="next"]');$('daily-links').append(next);next.classList.add('daily-link');next.id='daily-next';
 $('daily-links').append(main.querySelector('footer'));
 let name='';try{name=window.weeklyStorage.getItem('nome_preferido')||localStorage.getItem('menopausa_user_name')||'';}catch{}
 const first=name.trim().split(/\s+/)[0],hour=new Date().getHours();$('daily-greeting').textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+(first?', '+first:'')+'!';
 const quizByDay=[[0],[1,3],[],[2],[],[],[]];
 const mechanicsByDay=[[0],[1],[],[],[2],[],[3]],extraByDay=[[],[],[0],[],[1],[2],[]];
 let displayed=-1;
 $('daily-food-link').onclick=e=>{e.preventDefault();$('daily-food').open=true;$('diversidade').scrollIntoView({block:'start'});$('fi').focus({preventScroll:true});};
 $('daily-complete').onclick=()=>{if(!$('daily-complete').disabled){$('t-done').click();if($('day-confirmation').textContent.includes('bloqueou'))$('daily-status').textContent=$('day-confirmation').textContent;}};
 return function render(){
  const slot=recDay(),n=done(),x=D[slot],ready=n<7&&unl(cur());
  $('daily-day').textContent='Semana 2 · Dia '+(slot+1);$('daily-count').textContent=n+' de 7 dias concluídos';
  const bar=shell.querySelector('[role=progressbar]');bar.setAttribute('aria-valuenow',n);bar.querySelector('i').style.width=n/7*100+'%';
  if(slot!==displayed){displayed=slot;$('daily-title').textContent=x.t;$('daily-summary').textContent=x.y.split(/(?<=\.)\s+/)[0];$('daily-science').textContent=x.y;$('daily-action').textContent=x.s;$('daily-how').textContent=x.a;$('daily-watch').textContent=x.o;$('daily-warning').textContent=x.w||'';$('daily-warning').hidden=!x.w;$('daily-task-links').innerHTML=acts({...x,l:(x.l||[]).filter(a=>a[1]!=='#diversidade')});
   mechanics.forEach(el=>$('mec').append(el));extras.forEach(el=>$('saibamais').append(el));mechanicsByDay[slot].forEach(i=>$('daily-extra').append(mechanics[i]));extraByDay[slot].forEach(i=>$('daily-extra').append(extras[i]));
   $('daily-quiz').hidden=!quizByDay[slot].length;quiz.forEach((el,i)=>{el.hidden=!quizByDay[slot].includes(i);if(!el.hidden)el.open=true;});
   $('daily-food').open=slot===0||slot===6;$('daily-breath').hidden=slot!==5;if(slot===6)chart.open=true;
  }
  $('daily-glp-tip').textContent=$('glp').checked&&x.g?'Se você usa GLP-1: '+x.g:'';$('daily-glp-tip').hidden=!$('daily-glp-tip').textContent;
  $('daily-complete').disabled=!ready;$('daily-complete').textContent=ready?'Concluir meu dia':n===7?'Semana concluída':'✓ Dia concluído';
  $('daily-status').textContent=ready?'':n===7?'Você concluiu os sete dias. Faça seu fechamento.':'Por hoje, está feito. Retome amanhã ou reveja seus aprendizados.';
  $('daily-closing').hidden=n!==7;$('daily-next').hidden=n!==7;
 };
};
