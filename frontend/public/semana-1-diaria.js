/* Same document, same content, same state and handlers: daily view is a presentation only. */
(function(){
 const daily=new URLSearchParams(location.search).get('visao')==='diaria';
 const main=document.querySelector('main');
 function viewLink(mode,label){const a=document.createElement('a');a.className='daily-link';a.href='/semana-1?conteudos=1&visao='+mode;a.dataset.journeyAction=mode==='diaria'?'daily':'weekly';a.textContent=label;return a;}
 function syncTheme(){try{const theme=localStorage.getItem('reprograme-theme');if(theme==='dark'||theme==='light')document.documentElement.dataset.theme=theme;else delete document.documentElement.dataset.theme;}catch{}}
 syncTheme();window.addEventListener('storage',e=>{if(e.key==='reprograme-theme')syncTheme();});
 if(!daily){const a=viewLink('diaria','Abrir minha jornada diária');a.style.display='block';a.style.margin='12px 0';main.insertBefore(a,$('hoje'));return;}
 document.body.classList.add('week-one-daily');
 const shell=document.createElement('article');shell.id='daily-shell';
 shell.innerHTML=`<header class="daily-header"><p class="daily-eyebrow">REPROGRAME-SE · MÉTODO 4R</p><h1 id="daily-greeting">Olá!</h1><p>Pequenas escolhas transformam grandes histórias.</p><div class="daily-progress-label"><span id="daily-day"></span><span id="daily-count"></span></div><div class="daily-progress" role="progressbar" aria-label="Dias concluídos na jornada" aria-valuemin="0" aria-valuemax="84"><i></i></div></header>
 <div class="daily-body"><p class="daily-eyebrow" style="margin:0;color:var(--rp-plum)">Sono e ritmo biológico</p><div id="daily-profile" class="daily-card"><details id="daily-profile-details"><summary>Personalizar meu ponto de partida</summary></details></div><h2 id="daily-title"></h2><img class="daily-hero" src="/4r-visual/sono-hero.webp" alt="Ilustração do acervo original sobre sono e ritmo"><div id="daily-learning" class="daily-card"><h3>Aprendizado de hoje</h3><p id="daily-summary"></p><details><summary>Entenda o que acontece no seu corpo</summary><p id="daily-science"></p><div id="daily-illustration"></div></details></div><div id="daily-task" class="daily-card daily-task"><h3>Sua microtarefa</h3><p id="daily-action"></p><details><summary>Como fazer e o que observar</summary><p id="daily-how"></p><p id="daily-watch"></p><p id="daily-warning"></p></details></div><div id="daily-quiz" class="daily-card"></div><div id="daily-check" class="daily-card"></div><div class="daily-card daily-tools" id="daily-tools"><details id="daily-time"><summary>Meus horários e lembretes</summary></details><details id="daily-breath"><summary>Exercício de respiração (opcional)</summary></details><div id="daily-glp"></div></div><button class="daily-finish" id="daily-complete" type="button">Concluir meu dia</button><p class="daily-status" id="daily-status" role="status"></p><div id="daily-links"></div></div>`;
 main.append(shell);
 $('daily-profile-details').append($('perfil'));$('daily-profile-details').open=!Q.every((q,i)=>S.a[i]!=null);
 $('daily-quiz').append($('mitos'));
 $('daily-check').append($('medir'));
 $('medir').querySelector('h2').textContent='Meu registro de hoje';
 // The original check-in, comparison chart and consultation report retain their IDs and handlers.
 const summary=document.createElement('details');summary.id='daily-chart';summary.innerHTML='<summary>Minha evolução na semana</summary>';
 const chartHeading=$('medir').querySelector('h3');$('medir').insertBefore(summary,chartHeading);
 // Move only the existing chart/report, never clone inputs or data.
 [chartHeading,$('week-chart'),$('week-compare'),$('week-reading'),$('consult-area')].forEach(el=>summary.append(el));
 $('daily-time').append($('dia'));$('daily-breath').append($('resp'));
 $('daily-glp').append($('glp').closest('label'),$('glpbox'));
 $('daily-links').append(viewLink('semana','Consultar conteúdo completo da semana'));
 const closing=main.querySelector('[data-journey-action="closing"]');if(closing){$('daily-links').append(closing);closing.classList.add('daily-link');closing.id='daily-closing';}
 let name='';try{name=window.weeklyStorage.getItem('nome_preferido')||localStorage.getItem('menopausa_user_name')||'';}catch{}
 const first=name.trim().split(/\s+/)[0];const hour=new Date().getHours();$('daily-greeting').textContent=(hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite')+(first?', '+first:'')+'!';
 const quizForTask=[2,0,1,null,3,null,null];
 const imageForTask=['sono-hero.webp','sono-hero.webp','sono-hero.webp','alimentacao.webp','alimentacao.webp','alimentacao.webp','conhecimento.webp'];let displayedTask=-1;
 window.renderWeekOneDaily=function(){
   const done=S.dn.filter(Boolean).length,slot=activeDay(),task=S.dailyOrder[slot],x=D[task],ready=!S.dn.every(Boolean)&&unl(cur());
   $('daily-day').textContent='Semana 1 · Dia '+(slot+1);$('daily-count').textContent=done+' de 84 dias concluídos';
   const bar=shell.querySelector('[role=progressbar]');bar.setAttribute('aria-valuenow',done);bar.querySelector('i').style.width=done/84*100+'%';
   if(task!==displayedTask){displayedTask=task;const hero=shell.querySelector('.daily-hero');hero.src='/4r-visual/'+imageForTask[task];hero.alt='Ilustração do acervo original da semana';$('daily-title').textContent=x.t;$('daily-summary').textContent=x.y.split(/(?<=\.)\s+/)[0];$('daily-science').textContent=x.y;$('daily-illustration').innerHTML=x.v||'';$('daily-action').textContent=x.r;$('daily-how').textContent=x.d;$('daily-watch').textContent=x.s;$('daily-warning').textContent=x.w||'';$('daily-warning').hidden=!x.w;
     const q=quizForTask[task];$('daily-quiz').hidden=q===null;Array.from($('myths').children).forEach((el,i)=>{el.hidden=i!==q;if(i===q)el.open=true;});
   }
   $('daily-complete').disabled=!ready;$('daily-complete').textContent=ready?'Concluir meu dia':done===7?'Semana concluída':'✓ Dia concluído';
   $('daily-status').textContent=ready?'':done===7?'Você concluiu os sete dias. Faça seu fechamento.':'Por hoje, está feito. Retome amanhã ou reveja seus aprendizados.';
   $('daily-profile').hidden=done===7;$('daily-breath').hidden=task!==2&&task!==0;if(task===6)$('daily-chart').open=true;
   if($('daily-closing'))$('daily-closing').hidden=done!==7;
 };
 $('daily-complete').onclick=()=>{if($('daily-complete').disabled)return;$('t-done').click();if($('day-confirmation').textContent.includes('Não foi possível'))$('daily-status').textContent=$('day-confirmation').textContent;};
 window.renderWeekOneDaily();
})();
