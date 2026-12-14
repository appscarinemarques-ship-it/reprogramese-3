import React, { useEffect, useState } from 'react';
import { ChevronRight, Sprout, Flower2, Dumbbell, Infinity, Moon, Waves, Layers, Activity, Heart, Droplet, Footprints, Brain, Users, Utensils, RefreshCw, Compass } from 'lucide-react';
import './Jornada12Semanas.css';
import DashboardResumoHoje from './DashboardResumoHoje';
import {
  fetchJourneySummary,
  includeEditorialProgress,
  journeyProgressKey,
  mergeJourneyProgress,
  readJourneyProgress,
} from '@/utils/journeyProgress';

import { PHASES, phaseRecognition } from '@/utils/phaseRecognition';
const PHASE_ICONS = [Sprout, Flower2, Dumbbell, Infinity];
const WEEK_ICONS = [Moon, Waves, Layers, Activity, Heart, Droplet, Footprints, Brain, Users, Utensils, RefreshCw, Compass];
const WEEKS = [
  { title: 'Sono e ritmo', subtitle: 'A noite que prepara o dia', description: 'Como a luz, o horário e a rotina da noite influenciam o descanso e a fome no dia seguinte.' },
  { title: 'Intestino e variedade alimentar', subtitle: 'O que o intestino conta', description: 'O que acontece com o que você come depois que sai do prato, e por que a variedade importa.' },
  { title: 'Estresse e regulação do corpo', subtitle: 'Desarmar o alarme', description: 'Como o estresse chega ao corpo e quais gestos pequenos ajudam a baixar o alarme.' },
  { title: 'Glicemia e energia', subtitle: 'Menos montanha-russa', description: 'Por que o mesmo alimento pode ter efeitos diferentes e como testar o que funciona para você.' },
  { title: 'Saciedade e fome emocional', subtitle: 'Fome de quê?', description: 'Como distinguir fome do corpo, hábito e emoção, e o que faz uma refeição sustentar.' },
  { title: 'Água, bebidas e doces', subtitle: 'Do copo à sobremesa', description: 'O que entra pelo copo e pela sobremesa, e como mudar a relação com bebidas e doces sem proibir.' },
  { title: 'Músculo e movimento', subtitle: 'Força que fica', description: 'Como o movimento e a força entram na rotina sem punição, de forma possível para o seu corpo.' },
  { title: 'Gatilhos, hábitos e autoperdão', subtitle: 'Quando a mente vai à mesa', description: 'Os gatilhos, as regras internas e o que fazer depois de um deslize, sem humilhação.' },
  { title: 'Imagem corporal, redes e apoio', subtitle: 'Você, o espelho e os outros', description: 'Como o espelho, as redes e as pessoas ao redor influenciam o cuidado com o corpo, e como pedir apoio.' },
  { title: 'Comer fora e imprevistos', subtitle: 'A mesa dos outros', description: 'Como manter o cuidado em restaurantes, festas e dias em que o plano não cabe.' },
  { title: 'Persistência e retomada', subtitle: 'Recalcular a rota', description: 'Como retomar a rotina depois de um desvio, sem recomeçar do zero.' },
  { title: 'Autonomia e identidade', subtitle: 'Caber em mim mesma', description: 'Como montar o seu próprio sistema, com escolhas que façam sentido na vida real.' },
];
export default function Jornada12Semanas({ onOpenWeek, onOpenToday, onOpenMoment, onReviewMoment, onOpenJourney, onOpenContinuity, onBrowseRecipes, onOpenFreePlan, onOpenNutriScan, onOpenStrategy, onOpenCora, onOpenProgress, onOpenLibrary, onOpenMovement, userScope = 'guest', view = 'jornada' }) {
  const storageKey = journeyProgressKey(userScope);
  const [progress, setProgress] = useState(() => readJourneyProgress(userScope));
  const [, refreshProgress] = useState(0);
  const { completedWeeks, currentWeek } = includeEditorialProgress(mergeJourneyProgress(progress, { completed_weeks: readJourneyProgress(userScope).completedWeeks }));
  useEffect(() => {
    const update = () => refreshProgress(n => n + 1);
    window.addEventListener('storage', update);
    window.addEventListener('focus', update);
    return () => { window.removeEventListener('storage', update); window.removeEventListener('focus', update); };
  }, []);

  const [activePhase, setActivePhase] = useState(() => {
    const visitedWeek = Number(new URLSearchParams(window.location.search).get('semana'));
    return Math.floor(((visitedWeek >= 1 && visitedWeek <= 12 ? visitedWeek : currentWeek) - 1) / 3);
  });
  const [showAllPhases, setShowAllPhases] = useState(false);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(includeEditorialProgress(mergeJourneyProgress(progress, { completed_weeks: readJourneyProgress(userScope).completedWeeks })))); } catch (error) { console.warn('Não foi possível guardar o progresso da jornada.', error); }
  }, [progress, storageKey, userScope]);

  // Sincroniza sem substituir notas/dias já guardados no dispositivo ou no servidor.
  useEffect(() => {
    let cancelled = false;
    const token = localStorage.getItem('menopausa_token');
    if (!token || userScope === 'guest') return () => { cancelled = true; };
    const api = process.env.REACT_APP_BACKEND_URL || '';
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    (async () => {
      try {
        const summary = await fetchJourneySummary(token);
        const weekRequests = Array.from({ length: 12 }, (_, i) => i + 1);
        const remoteStates = await Promise.all(weekRequests.map(async (week) => {
          const response = await fetch(`${api}/api/journey-v2/state/${week}`, { headers });
          if (!response.ok) throw new Error('state');
          return response.json();
        }));
        if (cancelled) return;
        const merged = includeEditorialProgress(mergeJourneyProgress(readJourneyProgress(userScope), summary));
        setProgress(current => mergeJourneyProgress(current, {
          current_week: merged.currentWeek,
          completed_weeks: merged.completedWeeks,
        }));
        // Idempotent bridge: preserve all V2 fields and mark only data already present locally.
        await Promise.all(remoteStates.map(async (remote, index) => {
          const week = index + 1;
          const localDone = merged.completedWeeks.includes(week);
          const prior = remote.state && typeof remote.state === 'object' ? remote.state : {};
          const state = { ...prior, legacyCompleted: Boolean(prior.legacyCompleted || localDone), legacyCurrentWeek: merged.currentWeek };
          if (JSON.stringify(state) !== JSON.stringify(prior)) {
            await fetch(`${api}/api/journey-v2/state/${week}`, { method: 'PUT', headers, body: JSON.stringify({ state }) });
          }
        }));
      } catch (error) {
        // Falhas remotas não impedem o uso nem alteram os dados locais.
      }
    })();
    return () => { cancelled = true; };
  }, [storageKey, userScope]);

  const weekStatus = (week) => {
    if (completedWeeks.includes(week)) return 'done';
    if (week === currentWeek) return 'current';
    return 'next';
  };
  const completeCount = completedWeeks.length;
  const recognition = phaseRecognition(completedWeeks);

  return (
    <main className={`j12 j12-${view}`} aria-label="Jornada ReprogrAme-se de 12 semanas">
      <style>{`
        .j12{--j-ink:#2b1d2e;--j-muted:#75667a;--j-line:#e3d9dd;--j-plum:#5b2a4f;--j-sage:#5f8450;color:var(--j-ink);max-width:1040px;margin:0 auto;padding:20px 20px 72px;font:16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
        .j12 *{box-sizing:border-box}.j12 button{font:inherit;color:inherit;cursor:pointer}.j12-head{padding:30px 0 24px}.j12-kicker{margin:0;color:var(--j-muted);font-size:.95rem}.j12 h1,.j12 h2,.j12 h3{font-family:Georgia,"Times New Roman",serif;font-weight:500;letter-spacing:-.02em}.j12 h1{font-size:clamp(2.8rem,9vw,4.5rem);line-height:.98;color:var(--j-plum);max-width:9em;margin:4px 0 12px}.j12-lead{color:var(--j-muted);max-width:34em;margin:0}.j12-meter{height:5px;background:var(--j-line);border-radius:9px;margin-top:22px;overflow:hidden}.j12-meter span{display:block;height:100%;background:var(--j-plum);transition:width .2s}.j12-meter-label{font-size:.82rem;color:var(--j-muted);margin-top:6px}
        .j12-ribbon{position:sticky;top:0;z-index:5;background:rgba(248,244,241,.96);backdrop-filter:blur(8px);margin:0 -20px 22px;padding:12px 20px 10px;border-bottom:1px solid var(--j-line)}.j12-phases{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.j12-phase-nav{min-width:0}.j12-segments{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.j12-segments i{height:7px;border-radius:5px;background:#cdbfd0}.j12-segments i.is-done{background:var(--j-plum)}.j12-phase-nav small{display:block;margin-top:6px;color:var(--j-muted);font-size:.78rem;line-height:1.2}.j12-phase-nav.is-active small{color:var(--j-plum);font-weight:700}
        .j12-phase{display:grid;gap:22px;padding:28px 22px 12px;border-radius:30px;margin-bottom:16px}.j12-phase-meta .num{font-size:.9rem;color:var(--j-plum);margin:0}.j12-phase h2{font-size:clamp(2.1rem,6vw,3.2rem);line-height:1;color:var(--j-plum);margin:5px 0 10px}.j12-phase-desc{color:var(--j-muted);max-width:22em;margin:0}.j12-count{margin:12px 0;color:var(--j-plum);font-weight:700;font-size:.9rem}.j12-weeks{list-style:none;margin:0;padding:0}.j12-week{position:relative;display:grid;grid-template-columns:30px 1fr;gap:0 16px;padding-bottom:26px}.j12-week:before{content:"";position:absolute;left:14px;top:31px;bottom:1px;border-left:1.5px dashed #cdbfd0}.j12-week:last-child:before{display:none}.j12-node{position:relative;z-index:1;width:30px;height:30px;border:1.5px solid #cdbfd0;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.45);color:var(--j-muted);font-size:.8rem}.j12-week.done .j12-node{background:var(--j-plum);border-color:var(--j-plum);color:white}.j12-week.current .j12-node{background:var(--j-plum);border-color:var(--j-plum);color:white}.j12-week-content{min-width:0}.j12-week-title{display:block;width:100%;padding:0 0 2px;border:0;background:transparent;text-align:left;min-height:44px}.j12-week-title .number{display:block;color:var(--j-muted);font-size:.83rem}.j12-week-title strong{display:block;font:500 1.35rem/1.2 Georgia,"Times New Roman",serif}.j12-week-title small{display:block;color:var(--j-muted);font-size:.9rem}.j12-week.next .j12-week-title{opacity:.72}.j12-flag{font-size:.8rem;font-weight:700;color:var(--j-sage)}.j12-flag.current-label{color:var(--j-plum)}.j12-status{margin:5px 0 0;color:var(--j-muted);font-size:.84rem}.j12-more{margin:42px 2px 0;padding-top:20px;border-top:1px solid var(--j-line);color:var(--j-muted);font-size:.9rem}.j12-free{display:inline-flex;align-items:center;gap:8px;border:1px solid #cdbfd0;border-radius:999px;padding:10px 18px;background:transparent;color:var(--j-plum);font-weight:700;margin-top:14px}
        .j12-backdrop{position:fixed;inset:0;z-index:100;background:rgba(30,20,40,.5);display:flex;align-items:flex-end;justify-content:center}.j12-sheet{background:#fffdfb;width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:26px 26px 0 0;padding:22px 22px 30px;box-shadow:0 -8px 40px rgba(35,20,40,.15)}.j12-sheet-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.j12-sheet h2{font-size:2rem;line-height:1.08;color:var(--j-plum);margin:4px 0}.j12-close{flex:0 0 42px;width:42px;height:42px;border:0;border-radius:50%;background:#ebe3f2;display:grid;place-items:center}.j12-sheet p{color:var(--j-muted)}.j12-detail-phase{font-size:.88rem;color:var(--j-plum)!important;font-weight:700;margin:0}.j12-sheet-actions{display:grid;gap:9px;margin-top:22px}.j12-action{display:flex;justify-content:center;align-items:center;gap:8px;min-height:48px;padding:10px 18px;border:0;border-radius:999px;background:var(--j-plum);color:white!important;font-weight:700;text-align:center}.j12-action.secondary{background:transparent;border:1.5px solid #cdbfd0;color:var(--j-ink)!important}.j12-action:disabled{opacity:.55;cursor:not-allowed}.j12-lock-note{padding:12px 14px;margin-top:16px;border-left:3px solid var(--j-sage);background:#f2f5ef;border-radius:0 10px 10px 0;font-size:.9rem}
        @media(min-width:860px){.j12-phase{grid-template-columns:270px 1fr;gap:42px;padding:40px 42px 24px}.j12-phase-meta{position:sticky;top:120px;align-self:start}.j12-ribbon{padding-left:max(20px,calc((100vw - 1040px)/2));padding-right:max(20px,calc((100vw - 1040px)/2))}.j12-backdrop{align-items:center}.j12-sheet{border-radius:26px;padding:26px}}
        @media(max-width:520px){.j12{padding-left:14px;padding-right:14px}.j12-ribbon{margin-left:-14px;margin-right:-14px;padding-left:14px;padding-right:14px}.j12-phases{gap:6px}.j12-phase-nav small{font-size:.68rem}.j12-phase{padding:24px 16px 8px;border-radius:24px}.j12-week{gap:0 12px}}
        .j12-all-toggle{display:flex;justify-content:center;margin:18px 0 4px}.j12-all-toggle button{border:1px solid var(--j-plum);border-radius:999px;padding:10px 18px;background:transparent;color:var(--j-plum);font-weight:700}.j12-all-toggle button.is-active{background:var(--j-plum);color:#fff}
      `}</style>
      {view !== 'inicio' && <header className="j12-editorial">
        <div className="j12-brand">Reprogr<em>Ame</em>-se</div>
        <div className="j12-hero-grid"><div className="j12-copy">
          <h1>Método 4R</h1>
          <p>{view === "inicio" ? "Sua próxima ação está aqui. Faça o que cabe no seu dia e continue de onde parou." : "Uma nova relação com a comida, o corpo e você."}</p>
          {view !== "inicio" && <p className="j12-lead">12 semanas. Quatro fases. Um caminho progressivo para mais saúde, equilíbrio e autonomia.</p>}
        </div></div>
      </header>}
      {view === 'inicio' && <DashboardResumoHoje
        currentWeek={currentWeek}
        userScope={userScope}
        onOpenWeek={onOpenWeek}
        onOpenToday={onOpenToday}
        onOpenMoment={onOpenMoment}
        onBrowseRecipes={onBrowseRecipes}
        onOpenContinuity={onOpenContinuity}
        completedWeeks={completedWeeks}
        onOpenCora={onOpenCora}
        onOpenProgress={onOpenProgress}
        onOpenLibrary={onOpenLibrary}
        onOpenMovement={onOpenMovement}
        continuityAvailable={completedWeeks.includes(12)}
        onOpenNutriScan={onOpenNutriScan}
        onOpenStrategy={onOpenStrategy}
        onOpenFreePlan={onOpenFreePlan}
        weekTitle={WEEKS[currentWeek - 1]?.title}
      />}
      {view === "inicio" && onOpenJourney ? <button type="button" className="j12-method-link" data-testid="inicio-ver-fases" onClick={onOpenJourney}>Método 4R · Ver as quatro fases <ChevronRight size={17}/></button> : <>
      <nav className="j12-map" aria-label="Fases do Método 4R">
        <svg className="j12-wave" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70 Q125 0 250 45 T500 55 T750 40 T1000 55" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
        {PHASES.map((phase, index) => { const Icon = PHASE_ICONS[index]; return <button type="button" key={phase.name} className={`j12-phase-button ${activePhase === index ? 'chosen' : ''}`} aria-pressed={activePhase === index} onClick={() => setActivePhase(index)}><span className="j12-orb" style={{background: `var(--rp-t${index+1})`}}><Icon size={36} strokeWidth={1.35}/></span><span className="j12-phase-number">0{index+1}</span><strong>{phase.name}</strong><small>Semanas {index*3+1}–{index*3+3}</small></button>; })}
      </nav>
      <div className="j12-all-toggle">
        <button type="button" className={showAllPhases ? 'is-active' : ''} onClick={() => setShowAllPhases(current => !current)} aria-pressed={showAllPhases}>
          {showAllPhases ? 'Mostrar uma fase por vez' : 'Ver todas as 12 semanas'}
        </button>
      </div>
      {PHASES.map((phase, phaseIndex) => {
        if (!showAllPhases && phaseIndex !== activePhase) return null;
        const firstWeek = phaseIndex * 3 + 1;
        const milestone = recognition.phases[phaseIndex];
        const phaseDone = milestone.completed;
        return <section className="j12-feature" key={phase.name} style={{'--phase-tint':`var(--rp-t${phaseIndex+1})`}} aria-labelledby={`j12-feature-title-${phaseIndex}`}>
          <p className="j12-eyebrow">FASE 0{phaseIndex+1} · SEMANAS {firstWeek}–{firstWeek+2}</p>
          <h2 id={`j12-feature-title-${phaseIndex}`}>{phase.name}</h2>
          <p className="j12-feature-lead">{['Antes de exigir mais de si, aprenda a cuidar melhor da sua base.','Comece a entender os sinais do seu corpo.','Construa recursos para continuar.','Leve suas escolhas para a vida real.'][phaseIndex]}</p>
          <p>{phase.description}</p>
          <div className="j12-week-grid">{[0,1,2].map(offset => {const week=firstWeek+offset; const Icon=WEEK_ICONS[week-1]; const status=weekStatus(week); return <button type="button" key={week} onClick={() => onOpenWeek(week)} aria-label={`Abrir semana ${week}: ${WEEKS[week-1].title}`}><Icon size={34} strokeWidth={1.4}/><b>Semana {String(week).padStart(2,'0')}</b><span>{WEEKS[week-1].title}</span><small>{status==='done'?'Concluída':status==='current'?'Semana atual':'Consultar conteúdo'}</small></button>;})}</div>
          <button type="button" className="j12-explore" onClick={() => onOpenWeek([firstWeek, firstWeek + 1, firstWeek + 2].includes(currentWeek) ? currentWeek : firstWeek)}>Explorar esta fase <ChevronRight size={19}/></button>
          <p className="j12-phase-progress">{phaseDone} de 3 semanas concluídas</p>
          {milestone.complete && <div className="j12-phase-complete" data-testid={`fase-concluida-${phaseIndex+1}`}>
            <p className="j12-recognition-heading">Fase concluída · {phase.name}</p>
            <p>{milestone.recognition} Reconheça o tempo que investiu em seu cuidado.</p>
          </div>}
          {phaseDone === 3 && onReviewMoment && <button type="button" className="mm-inline" onClick={onReviewMoment}>Rever meu Mapa de Cuidados (opcional)</button>}
        </section>;
      })}
      <div className="j12-meter" role="progressbar" aria-label="Progresso da jornada" aria-valuemin="0" aria-valuemax="12" aria-valuenow={completeCount}><span style={{width:`${completeCount/12*100}%`}}/></div><div className="j12-meter-label">{completeCount} de 12 semanas concluídas</div>
      </>}
    </main>
  );
}
