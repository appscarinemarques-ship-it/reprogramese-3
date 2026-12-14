/* Daily view: original cumulative body image and support record, never a second form. */
window.mountWeekNineDaily=function({$,days,getState,activeDay,ready}){
 const main=document.querySelector('main'),daily=new URLSearchParams(location.search).get('visao')==='diaria';
 function link(mode,label){const a=document.createElement('a');a.className='daily-link';a.href='/semana-9?conteudos=1&visao='+mode;a.dataset.journeyAction=mode==='diaria'?'daily':'weekly';a.textContent=label;return a;}
 function theme(){try{const t=localStorage.getItem('reprograme-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;}catch{}}
 theme();window.addEventListener('storage',e=>{if(e.key==='reprograme-theme')theme()});
 if(!daily){main.insertBefore(link('diaria','Abrir minha jornada diária'),main.querySelector('.today'));return ()=>{};}
 document.body.classList.add('week-nine-daily');
 const learn=$('learn-title').closest('section'),lessons=[...learn.querySelectorAll('details')];
 const shell=document.createElement('article');shell.id='daily-shell';shell.innerHTML=`<header class="daily-header"><p class="daily-eyebrow">REPROGRAME-SE · MÉTODO 4R</p><h1 id="daily-greeting">Olá!</h1><p>Pequenas escolhas transformam grandes histórias.</p><div class="daily-progress-label"><span id="daily-day"></span><span id="daily-count"></span></div><div class="daily-progress" role="progressbar" aria-label="Dias concluídos nesta semana" aria-valuemin="0" aria-valuemax="7"><i></i></div></header><div class="daily-body"><p class="daily-eyebrow" style="margin:0;color:var(--rp-plum)">Imagem corporal, redes e apoio</p><h2 id="daily-title"></h2><img class="daily-hero" src="/4r-visual/metodo-hero.webp" alt="Ilustração original do Método 4R"><div class="daily-card"><h3>Aprendizado de hoje</h3><p id="daily-summary"></p><details><summary>Entenda um pouco mais</summary><p id="daily-science"></p><div id="daily-extra"></div></details></div><div class="daily-card daily-task"><h3>Sua microtarefa</h3><p id="daily-action"></p><details><summary>O que observar</summary><p id="daily-watch"></p></details></div><div id="daily-quiz" class="daily-card"></div><div id="daily-check" class="daily-card"></div><div class="daily-card daily-tools"><details id="daily-meals"><summary>Organizar minha alimentação</summary></details><details id="daily-reflection"><summary>Minha próxima escolha</summary></details><div id="daily-glp"></div></div><button class="daily-finish" id="daily-complete" type="button">Concluir meu dia</button><p class="daily-status" id="daily-status" role="status"></p><p id="daily-save-status" role="status" class="daily-note"></p><div id="daily-links"></div></div>`;main.append(shell);
 $('daily-quiz').append($('myths'));const quizzes=[...$('myth-list').children];
 const record=$('measure');$('daily-check').append(record);$('record-title').textContent='Meu registro de hoje';
 const scene=document.createElement('div');scene.id='scene-field';record.insertBefore(scene,$('scene'));scene.append(record.querySelector('label[for="scene"]'),$('scene'));
 const fields=['scene-field','test-field','learned-field','next-field'].map($);
 const current=document.createElement('div'),previous=document.createElement('details');current.id='daily-current-field';previous.id='daily-previous-fields';previous.innerHTML='<summary>Rever ou editar meus registros anteriores</summary>';record.insertBefore(current,fields[0]);record.insertBefore(previous,fields[0]);
 const chart=document.createElement('details');chart.id='daily-chart';chart.innerHTML='<summary>Minha evolução e resumo para consulta</summary>';const heading=record.querySelector('h3');record.insertBefore(chart,heading);for(let e=heading;e;){const next=e.nextSibling;chart.append(e);e=next;}
 $('daily-meals').append($('comer'));$('daily-reflection').append($('reflection'));$('daily-glp').append($('glp-toggle').closest('label'),$('glpbox'),$('glp-entry'));
 $('daily-links').append(link('semana','Consultar conteúdo completo da semana'));const closing=main.querySelector('[data-journey-action="closing"]'),next=main.querySelector('[data-journey-action="next"]');for(const a of [closing,next]){a.classList.add('daily-link');$('daily-links').append(a);}
 let name='';try{name=window.weeklyStorage.getItem('nome_preferido')||localStorage.getItem('menopausa_user_name')||'';}catch{}const first=name.trim().split(/\s+/)[0],hour=new Date().getHours();$('daily-greeting').textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+(first?', '+first:'')+'!';
 const intro=[...main.querySelectorAll(':scope > p.lede'),...main.querySelectorAll(':scope > p:not([class])')];const lessonByDay=[[0],[1],[],[],[],[],[]],quizByDay=[[],[0],[2],[1],[],[],[]];let shown=-1;
 $('daily-complete').onclick=()=>{if(!$('daily-complete').disabled)$('today-done').click();};
 return function render(){const slot=activeDay(),d=days[slot],n=getState().done.filter(Boolean).length,can=ready();
 $('daily-day').textContent='Semana 9 · Dia '+(slot+1);$('daily-count').textContent=n+' de 7 dias concluídos';const bar=shell.querySelector('[role=progressbar]');bar.setAttribute('aria-valuenow',n);bar.querySelector('i').style.width=n/7*100+'%';
 if(slot!==shown){shown=slot;$('daily-title').textContent=d.title;$('daily-summary').textContent=d.short;$('daily-science').textContent=d.why;$('daily-action').textContent=d.action;$('daily-watch').textContent=d.observe;
 $('daily-extra').replaceChildren();lessons.forEach(e=>learn.append(e));
 if(slot===0){intro.forEach(e=>{if(e.textContent.trim())$('daily-extra').append(e.cloneNode(true));});}
 if(slot===1){const p=learn.querySelector(':scope > p');if(p)$('daily-extra').append(p.cloneNode(true));}
 lessonByDay[slot].forEach(i=>$('daily-extra').append(lessons[i]));
 if(slot===2||slot===5){const visual=document.querySelector('[data-day="'+slot+'"] .day-content details');if(visual)$('daily-extra').append(visual.cloneNode(true));}
 $('daily-quiz').hidden=!quizByDay[slot].length;quizzes.forEach((e,i)=>{e.hidden=!quizByDay[slot].includes(i);if(!e.hidden)e.open=true;});
 const currentIndex=slot<2?0:slot<5?1:slot===5?2:3;fields.forEach((e,i)=>(i===currentIndex?current:previous).append(e));previous.hidden=slot<2;previous.open=false;chart.open=slot===6;$('daily-reflection').open=slot===6;
 }
 $('daily-reflection').hidden=n!==7;$('daily-complete').disabled=!can;$('daily-complete').textContent=can?'Concluir meu dia':n===7?'Semana concluída':'✓ Dia concluído';$('daily-status').textContent=can?'':n===7?'Você concluiu os sete dias. Faça seu fechamento.':'Por hoje, está feito. Retome amanhã ou reveja seus aprendizados.';closing.hidden=n!==7;next.hidden=n!==7;
 };
};
