/* Week 4: daily view of the original sequential laboratory. No second state. */
window.mountWeekFourDaily=function({$,days,state,activeDay,currentDay,completed,ready,visualFor}){
 const main=document.querySelector('main'),daily=new URLSearchParams(location.search).get('visao')==='diaria';
 function link(mode,label){const a=document.createElement('a');a.className='daily-link';a.href='/semana-4?conteudos=1&visao='+mode;a.dataset.journeyAction=mode==='diaria'?'daily':'weekly';a.textContent=label;return a;}
 function theme(){try{const t=localStorage.getItem('reprograme-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;}catch{}}
 theme();window.addEventListener('storage',e=>{if(e.key==='reprograme-theme')theme()});
 if(!daily){main.insertBefore(link('diaria','Abrir minha jornada diária'),main.querySelector('.today'));return ()=>{};}
 document.body.classList.add('week-four-daily');
 const shell=document.createElement('article');shell.id='daily-shell';shell.innerHTML=`<header class="daily-header"><p class="daily-eyebrow">REPROGRAME-SE · MÉTODO 4R</p><h1 id="daily-greeting">Olá!</h1><p>Pequenas escolhas transformam grandes histórias.</p><div class="daily-progress-label"><span id="daily-day"></span><span id="daily-count"></span></div><div class="daily-progress" role="progressbar" aria-label="Dias concluídos nesta semana" aria-valuemin="0" aria-valuemax="7"><i></i></div></header><div class="daily-body"><p class="daily-eyebrow" style="margin:0;color:var(--rp-plum)">Glicemia e energia</p><h2 id="daily-title"></h2><img class="daily-hero" src="/4r-visual/alimentacao.webp" alt="Ilustração original sobre alimentação"><div class="daily-card"><h3>Aprendizado de hoje</h3><p id="daily-summary"></p><details><summary>Entenda o que acontece no seu corpo</summary><p id="daily-science"></p><div id="daily-extra"></div></details></div><div class="daily-card daily-task"><h3>Sua microtarefa</h3><p id="daily-action"></p><details><summary>Como fazer e o que observar</summary><p id="daily-watch"></p><div id="daily-visual"></div></details><p id="daily-glp-note"></p><button type="button" id="daily-tool-link" class="ghost" hidden></button></div><div id="daily-quiz" class="daily-card"></div><div id="daily-check" class="daily-card"></div><div class="daily-card daily-tools"><details id="daily-map"><summary>Mapa da vontade de doce</summary></details><details id="daily-walk"><summary>Cronômetro de caminhada</summary></details><details id="daily-meals"><summary>Organizar minha alimentação</summary></details><details id="daily-reflection"><summary>Minha reflexão semanal</summary></details><div id="daily-glp"></div></div><div id="daily-safety"></div><button class="daily-finish" id="daily-complete" type="button">Concluir meu dia</button><p class="daily-status" id="daily-status" role="status"></p><div id="daily-links"></div></div>`;main.append(shell);
 const learn=$('learn-title').closest('section'),more=$('more-title').closest('section');
 const lessons=[...learn.querySelectorAll('details')],refs=[...more.querySelectorAll('details')];
 $('daily-safety').append(learn.querySelector('.callout'),main.querySelector('footer'));
 $('daily-quiz').append($('myths'));const quizzes=[...$('myth-list').children];
 $('daily-check').append($('measure'));$('measure').querySelector('h2').textContent='Meu registro de hoje';
 const chart=document.createElement('details');chart.id='daily-chart';chart.innerHTML='<summary>Minha evolução na semana e resumo para consulta</summary>';
 const heading=[...$('measure').querySelectorAll('h3')].find(e=>e.textContent==='Sua evolução na semana');$('measure').insertBefore(chart,heading);
 for(let e=heading;e;){const next=e.nextSibling;chart.append(e);e=next;}
 // Keep day-selection feedback at the top, and every original chart control inside the same form.
 $('daily-map').append($('map'));$('daily-walk').append($('walk'));$('daily-meals').append($('comer'));$('daily-reflection').append($('fechamento'));$('daily-glp').append($('glp').closest('label'),$('glpbox'));
 $('daily-links').append(link('semana','Consultar conteúdo completo da semana'));
 const closing=main.querySelector('[data-journey-action="closing"]'),next=main.querySelector('[data-journey-action="next"]');closing.classList.add('daily-link');next.classList.add('daily-link');$('daily-links').append(closing,next);
 let name='';try{name=window.weeklyStorage.getItem('nome_preferido')||localStorage.getItem('menopausa_user_name')||'';}catch{}const first=name.trim().split(/\s+/)[0],hour=new Date().getHours();$('daily-greeting').textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+(first?', '+first:'')+'!';
 const lessonByDay=[[0],[2],[],[],[],[1],[]],refByDay=[[],[],[],[0,2],[],[1],[]],quizByDay=[[],[2],[],[3],[0],[1],[]];
 let shown=-1;
 $('daily-tool-link').onclick=()=>{const target=$(shown===3?'daily-walk':shown===6?'daily-reflection':'daily-map');target.open=true;target.scrollIntoView({block:'start'});};
 $('daily-complete').onclick=()=>{if(!$('daily-complete').disabled){$('today-done').click();if($('day-confirmation').textContent.includes('bloqueou'))$('daily-status').textContent=$('day-confirmation').textContent;}};
 return function render(){const slot=activeDay(),d=days[slot],n=completed(),can=n<7&&ready(currentDay());
 $('daily-day').textContent='Semana 4 · Dia '+(slot+1);$('daily-count').textContent=n+' de 7 dias concluídos';const bar=shell.querySelector('[role=progressbar]');bar.setAttribute('aria-valuenow',n);bar.querySelector('i').style.width=n/7*100+'%';
 if(slot!==shown){shown=slot;$('daily-title').textContent=d.title;$('daily-summary').textContent=d.why.split(/(?<=\.)\s+/)[0];$('daily-science').textContent=d.why;$('daily-action').textContent=d.action;$('daily-watch').textContent='Observe: '+d.observe;
 lessons.forEach(e=>learn.append(e));refs.forEach(e=>more.append(e));lessonByDay[slot].forEach(i=>$('daily-extra').append(lessons[i]));refByDay[slot].forEach(i=>$('daily-extra').append(refs[i]));
 $('daily-quiz').hidden=!quizByDay[slot].length;quizzes.forEach((e,i)=>{e.hidden=!quizByDay[slot].includes(i);if(!e.hidden)e.open=true;});
 $('daily-map').open=slot===4||slot===5;$('daily-walk').open=slot===3;$('daily-reflection').open=slot===6;chart.open=slot===6;
 }
 $('daily-visual').innerHTML=visualFor(d,slot);$('daily-glp-note').hidden=!$('glp').checked;$('daily-glp-note').textContent=d.glp;
 const tool=$('daily-tool-link');tool.hidden=![3,4,5,6].includes(slot);tool.textContent=slot===3?'Abrir cronômetro':slot===6?'Abrir minha reflexão':'Abrir mapa da vontade de doce';
 $('daily-complete').disabled=!can;$('daily-complete').textContent=can?'Concluir meu dia':n===7?'Semana concluída':'✓ Dia concluído';$('daily-status').textContent=can?'':n===7?'Você concluiu os sete dias. Faça seu fechamento.':'Por hoje, está feito. Retome amanhã ou reveja seus aprendizados.';closing.hidden=n!==7;next.hidden=n!==7;
 };
};
