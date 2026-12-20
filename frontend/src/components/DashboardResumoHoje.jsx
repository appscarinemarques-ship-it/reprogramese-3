import {essentialJourney} from '@/utils/freemium.mjs';
import {useEssential,PremiumNotice} from '@/components/FreemiumOffer';
import {useIntegratedProfile} from '@/utils/integratedProfile';
import {hasRestrictions,suggestible} from '@/utils/foodRestrictions.mjs';
import CelebracaoDaFase from './CelebracaoDaFase';
import { focos, readPontoDePartida } from './PontoDePartida';
import {MOVEMENT_ENABLED} from '@/utils/movement';
import CoraHomeCard from './CoraHomeCard';
import SistemaNotificacoes from './SistemaNotificacoes';
import { accountStorage } from '@/utils/accountStorage';
import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Footprints, Heart, CalendarDays, Check, ChevronRight, NotebookPen, ScanLine, Utensils, BookOpen } from 'lucide-react';
import {usePrivateCatalog} from '@/utils/privateCatalog';
import MaintenanceReview from './MaintenanceReview';
import { readWeeklyReflection } from '@/utils/weeklyReflection';
import { homeJourney } from '@/utils/dailyHome';
import { readEditorialProgress } from '@/utils/editorialProgress';
import { continuityStatus, readContinuityRecord } from '@/utils/continuityStatus';
import { useReturnVisit } from '@/context/ReturnVisitContext';
import { phaseRecognition } from '@/utils/phaseRecognition';
import { readNutritionScopedJson } from '@/utils/nutritionScopedStorage';
import { formatarNome } from '@/utils/nome';

const PHASE_FOR_WEEK = ['desinflamar', 'desinflamar', 'desinflamar', 'reequilibrar', 'reequilibrar', 'reequilibrar', 'fortalecer', 'fortalecer', 'fortalecer', 'sustentar', 'sustentar', 'sustentar'];
const PHASE_LABELS = { desinflamar: 'Desinflamar', reequilibrar: 'Reequilibrar', fortalecer: 'Fortalecer', sustentar: 'Sustentar' };
const SYMPTOM_OPTIONS = ['Disposição boa', 'Cansaço', 'Ansiedade', 'Fome irregular', 'Desconforto'];

function readJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}

export default function DashboardResumoHoje({ currentWeek = 1, userScope = 'guest', onOpenWeek, onOpenToday, onOpenMoment, onOpenNutriScan, onOpenStrategy, onOpenFreePlan, onBrowseRecipes, onOpenContinuity, continuityAvailable = false, completedWeeks = [], weekTitle = '', onOpenCora, onOpenProgress, onOpenLibrary, onOpenMovement }) {
  const {profile:personalization}=useIntegratedProfile();
  const essential=useEssential();
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh(n => n + 1);
    const timer = window.setInterval(update, 60000);
    window.addEventListener('focus', update);
    window.addEventListener('storage', update);window.addEventListener('rp:account-sync-pulled', update);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', update); window.removeEventListener('storage', update);window.removeEventListener('rp:account-sync-pulled', update); };
  }, []);
  const actual = homeJourney(Math.min(12, Math.max(1, Math.trunc(Number(currentWeek)) || 1)), completedWeeks);
  const freeFinished=essential&&actual.completedWeekNumbers.includes(1);
  const model=essentialJourney(essential,actual);
  const { week, dayAvailable, waiting, day, globalDay, total, preview } = model;
  const complete = model.complete;
  const continuity = continuityStatus({complete, dates: complete ? Array.from({length:12},(_,i)=>readEditorialProgress(i+1).dates || []) : [], record: complete ? readContinuityRecord(accountStorage) : null});
  const continuityCopy = {
    first30: ['Meus próximos 30 dias', 'Aplique seu plano pessoal à rotina. Faça ajustes sempre que precisar.'],
    review: ['Hora de rever meu plano', 'Observe o que funcionou e registre o que deseja ajustar. Não existe prazo perdido.'],
    maintenance: ['Minha manutenção', 'Sua revisão está registrada. Continue utilizando seu plano e os recursos que fazem sentido para você.'],
    undated: ['Meu plano de continuidade', 'Seu plano está disponível. Não há datas suficientes neste aparelho para calcular o momento da revisão.'],
    history: ['Meu plano de continuidade', 'As 12 semanas constam como concluídas, mas os registros do plano ainda não estão disponíveis neste aparelho. Consulte os conteúdos ou use o aparelho em que os registrou.'],
  }[continuity.stage];
  const { pending, acknowledge } = useReturnVisit();
  const returning = pending && !complete;
  const continueToday = () => {
    const open = onOpenToday || onOpenWeek;
    if (!open) return;
    if (returning) acknowledge();
    open(week);
  };
  const recognition = phaseRecognition(model.completedWeekNumbers);
  const [showSymptoms, setShowSymptoms] = useState(false);
  const [symptomError, setSymptomError] = useState(false);
  const [symptoms, setSymptoms] = useState(() => readJson(`reprograme_sintomas_diarios_v1:${userScope}`, {}));
  const phase = PHASE_FOR_WEEK[week - 1];
  const planning = readNutritionScopedJson(`reprograme:planejamento-livre:${week}`, {}, userScope);
  const {data:catalog}=usePrivateCatalog(Object.keys(planning).length>0);
  const recipeMap = useMemo(() => new Map(catalog.recipes.map(recipe => [String(recipe.id), recipe])), [catalog]);
  const plannedMeals = Object.entries(planning).map(([slot, value]) => ({ slot, name: recipeMap.get(String(value))?.name || 'Receita do seu planejamento', review: hasRestrictions(personalization)&&!suggestible(recipeMap.get(String(value)),personalization) })).filter(item => item.name);
  const previousChoice = readWeeklyReflection(week - 1, userScope);
  const symptomToday = symptoms[new Date().toLocaleDateString('sv-SE', {timeZone:'America/Sao_Paulo'})] || '';
  const nome = formatarNome(accountStorage.getItem('nome_preferido') || '');
  const start = readPontoDePartida();
  const focus = start.prioridade || start.dificuldade || ({mais_energia:"sono",melhorar_sono:"sono",saude_integral:"constancia"}[personalization?.goal]);
  const openFocus = {
    sono: onOpenWeek && (() => onOpenWeek(1)),
    refeicoes: onOpenFreePlan && (() => onOpenFreePlan(week)),
    fome: onOpenWeek && (() => onOpenWeek(5)),
    movimento: onOpenWeek && (() => onOpenWeek(7)),
    constancia: onOpenProgress,
  }[focus];
  const title = freeFinished ? 'Sua primeira semana está concluída' : complete ? 'Jornada concluída · Minha continuidade' : dayAvailable ? `Sua atividade de hoje · Dia ${day} de 7` : waiting ? 'Por hoje, está feito' : 'Reveja sua jornada';
  // Dia 1: até a primeira microação ser concluída, a atividade de hoje é o único passo em destaque.
  const firstStep = !complete && total === 0 && dayAvailable && !returning;
  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";

  const saveSymptom = value => {
    const next = { ...symptoms, [new Date().toLocaleDateString('sv-SE', {timeZone:'America/Sao_Paulo'})]: value };
    try { localStorage.setItem(`reprograme_sintomas_diarios_v1:${userScope}`, JSON.stringify(next)); setSymptoms(next); setSymptomError(false); } catch { setSymptomError(true); }
  };

  return (
    <section className={`j12-today${firstStep ? " j12-today-first-step" : ""}`} data-first-step={firstStep ? "true" : undefined} aria-labelledby="j12-today-title">
      <header className="j12-home-hero">
        <p className="j12-home-kicker">REPROGRAME-SE · MÉTODO 4R{essential?' · ESSENCIAL':''}</p>
        <h2 data-testid="inicio-saudacao">{greeting}{nome ? `, ${nome.split(' ')[0]}` : ''}!</h2>
        <p>{complete ? 'Continue cuidando de você, com autonomia e no seu ritmo.' : 'Cada pequena escolha faz parte da sua transformação.'}</p>
        <div className="j12-home-meta"><span>{complete ? 'Jornada concluída' : PHASE_LABELS[phase].toUpperCase()}</span><span>{complete ? '12 de 12 semanas' : essential ? `Dia ${Math.min(7,globalDay)} de 7 gratuitos` : `Dia ${globalDay} de 84`}</span></div>
        <progress max={essential?7:84} value={essential?Math.min(7,total):total} aria-label="Microações concluídas na jornada" />
        <p className="j12-home-count">{essential?`${Math.min(7,total)} de 7 microações gratuitas concluídas`:`${total} de 84 microações concluídas`}</p>
      </header>
      <CelebracaoDaFase completedWeeks={model.completedWeekNumbers} nome={nome}
        onContinuity={complete && continuity.planAvailable ? onOpenContinuity : undefined} />
      {!firstStep && openFocus && focos[focus] && <aside className="rp-week-focus">
        <strong>Seu foco nesta semana</strong>
        <p>{focos[focus]}</p>
        <button className="j12-outline-action" type="button" onClick={openFocus}>
          {focus === 'refeicoes' ? 'Abrir planejamento' : focus === 'constancia' ? 'Ver meu progresso' : 'Consultar atividade'}
        </button>
      </aside>}
      <p className="j12-home-week" data-testid="inicio-semana">{complete ? 'MANUTENÇÃO · AUTONOMIA E CONTINUIDADE' : `Semana ${week} · ${week === currentWeek ? weekTitle || PHASE_LABELS[phase] : PHASE_LABELS[phase]}`}</p>
      <SistemaNotificacoes userId={userScope} model={{...model,complete}} recognition={recognition} returning={returning} onContinue={continueToday} onProgress={onOpenProgress} onContinuity={onOpenContinuity}/>
      <div className="j12-today-grid">
        <article className="j12-action-of-day">
          <p className="j12-card-kicker"><CalendarDays size={17}/> {complete ? "Minha continuidade" : "Minha jornada de hoje"}</p>
          {firstStep && <p className="j12-first-step-badge" data-testid="inicio-primeiro-passo">Comece por aqui · seu primeiro passo</p>}
          <h2 id="j12-today-title" data-testid="inicio-titulo">{title}</h2>
          {returning && <div className="j12-return-note" data-testid="inicio-retomada">
            <h3>Que bom ter você de volta!</h3>
            <p>Sua jornada continua de onde você parou. Tudo o que conquistou permanece com você.</p>
            <button type="button" className="j12-home-text-link" onClick={acknowledge}>Agora não</button>
          </div>}
          {freeFinished?<div><p>Você pode rever os sete dias e continuar usando seus registros e ferramentas gratuitas, sem prazo de expiração.</p><button type="button" className="j12-outline-action" onClick={()=>onOpenWeek?.(1)}>Rever a primeira semana</button><PremiumNotice title="Conheça a próxima etapa">A próxima semana aborda intestino e variedade alimentar. Continue a jornada completa quando desejar.</PremiumNotice></div>:complete ? <div data-testid="inicio-continuidade" data-stage={continuity.stage}>
            <h3>{continuityCopy[0]}</h3><p>{continuityCopy[1]}</p>
            {continuity.stage === 'first30' && continuity.reviewDate && <p className="j12-home-action-preview">Sugestão de revisão: {continuity.reviewDate.split('-').reverse().join('/')}</p>}
            {continuity.planAvailable && onOpenContinuity && <button type="button" onClick={onOpenContinuity} className="j12-primary-action">{continuity.stage === 'review' ? 'Rever meu plano de continuidade' : 'Meu plano de continuidade'} <ChevronRight size={17}/></button>}
            {!continuity.planAvailable && onOpenWeek && <button type="button" onClick={() => onOpenWeek(12)} className="j12-outline-action">Consultar Semana 12 <ChevronRight size={17}/></button>}
          </div> : <>
            <h3 data-testid="inicio-atividade">{preview ? preview.title : waiting ? `Volte amanhã para a atividade do dia ${day + 1}.` : 'Reveja suas escolhas e o que quer levar adiante.'}</h3>
            {waiting && model.tomorrowTitle && <p className="j12-home-action-preview" data-testid="inicio-amanha">{model.tomorrowTitle}</p>}
            {preview && <p className="j12-home-action-preview">{preview.action}</p>}
            {previousChoice && <div className="j12-home-reflection"><p>O que você leva da Semana {week-1}</p><p className="whitespace-pre-wrap break-words">{previousChoice.action}</p></div>}
            <button type="button" className="j12-primary-action" data-testid="inicio-abrir-atividade" onClick={continueToday}>{dayAvailable ? (returning ? 'Continuar de onde parei' : 'Continuar minha jornada') : 'Rever meu dia'} <ChevronRight size={17}/></button>
            {returning && <div className="j12-return-actions">
              {onOpenCora && <button type="button" className="j12-outline-action" onClick={onOpenCora}>Preciso de ajuda para retomar</button>}
              {onOpenWeek && <button type="button" className="j12-home-text-link" onClick={() => onOpenWeek(week)}>Rever conteúdo da semana <ChevronRight size={16}/></button>}
            </div>}
            {continuityAvailable && <button type="button" onClick={onOpenContinuity} className="j12-outline-action">Meu plano de continuidade</button>}
          </>}
          {onOpenMoment && <button type="button" className="mm-inline j12-help-link" data-testid="inicio-ajuda-agora" onClick={onOpenMoment}>Preciso de ajuda agora</button>}
        </article>
        <article className="j12-home-recognition" data-testid="inicio-evolucao">
          <h3>Olha o quanto você já avançou!</h3>
          <div className="j12-evolution-stats"><span><strong>{total}</strong><small>Microações</small></span><span><strong>{model.completedWeeks}</strong><small>Semanas concluídas</small></span><span><strong>{Math.round(total/84*100)}%</strong><small>Jornada</small></span></div>
          <div className="j12-phase-recognition" aria-label="Reconhecimento das quatro fases" data-testid="inicio-reconhecimento-fases">
            <p className="j12-recognition-heading">Minhas quatro reprogramações · {recognition.completedCount} de 4 concluídas</p>
            <ul>
              {recognition.phases.map(item => <li key={item.firstWeek} data-testid={`reconhecimento-fase-${item.firstWeek}`}>
                <span className="j12-recognition-name">{item.complete && <Check size={16} aria-hidden="true"/>}{item.name}</span>
                <span className="j12-recognition-status">{item.complete ? 'Concluída' : `${item.completed} de 3 semanas`}</span>
              </li>)}
            </ul>
            {recognition.journeyComplete && <p className="j12-recognition-message">Você concluiu as quatro fases. {continuity.planAvailable ? 'Seu plano de continuidade está à sua disposição.' : 'Seus aprendizados continuam disponíveis.'}</p>}
            {!recognition.journeyComplete && recognition.completedCount > 0 && <p className="j12-recognition-message">Cada fase concluída faz parte do caminho que você construiu.</p>}
          </div>
          {onOpenProgress && <button type="button" className="j12-home-text-link" onClick={onOpenProgress}>Ver Meu Progresso <ChevronRight size={16}/></button>}
        </article>
      </div>
      {(complete || (essential&&actual.complete))&&<MaintenanceReview readOnly={essential}/>}
      {onOpenCora && !returning && <CoraHomeCard owner={userScope} model={model} onOpenCora={onOpenCora} onOpenWeek={onOpenWeek} onOpenProgress={onOpenProgress}/> }
      <div className={`j12-home-shortcuts${MOVEMENT_ENABLED?" j12-home-shortcuts-movement":""}${onOpenMoment?" j12-home-shortcuts-moment":""}`}>
        {[[Utensils,complete?'Alimentação Livre':'Minha alimentação',complete && onBrowseRecipes ? () => onBrowseRecipes(12) : onOpenStrategy],[ScanLine,'NutriScan',onOpenNutriScan],[Activity,'Meu Progresso',onOpenProgress],[BookOpen,'Minha Biblioteca',onOpenLibrary],[Footprints,'Meu Ritmo',MOVEMENT_ENABLED?onOpenMovement:null],[Heart,'Meu Momento',onOpenMoment]].filter(([, , handler])=>handler).map(([Icon,label,handler])=><button type="button" key={label} onClick={handler}><Icon size={22}/><span>{label}</span></button>)}
      </div>
      <div className="j12-today-bottom">
        <article className="j12-today-side">
          <div className="j12-side-title"><Utensils size={17} /><h3>{complete?'Meu planejamento alimentar':'Planejamento de hoje'}</h3></div>
          {plannedMeals.length > 0 ? <ul className="j12-meals">{plannedMeals.slice(0, 3).map(meal => <li key={meal.slot}><span>{meal.slot === 'breakfast' ? 'Café da manhã' : meal.slot === 'lunch' ? 'Almoço' : meal.slot === 'snack' ? 'Lanche' : 'Jantar'}</span><strong>{meal.name}{meal.review&&<small style={{display:"block"}}>Revisar ingredientes</small>}</strong></li>)}</ul> : <p className="j12-empty">{complete ? 'Escolha receitas e organize seu planejamento quando quiser.' : 'Você ainda não escolheu receitas para esta semana.'}</p>}
          <div className="j12-side-actions">{(plannedMeals.length > 0 || complete) && onOpenFreePlan ? <button type="button" data-testid="inicio-ver-planejamento" onClick={() => onOpenFreePlan(week)}><Utensils size={15} /> {plannedMeals.length ? 'Ver meu planejamento' : 'Montar meu planejamento'}</button> : <button type="button" data-testid="inicio-primeira-receita" onClick={() => onBrowseRecipes ? onBrowseRecipes(week) : onOpenStrategy?.()}><Utensils size={15} /> Escolher minha primeira receita</button>}<button type="button" data-testid="inicio-registrar-refeicao" onClick={onOpenNutriScan}><ScanLine size={15} /> Registrar refeição</button></div>
        </article>
        <article className="j12-checkin">
          <div className="j12-side-title"><Activity size={17} /><h3>Como você está hoje?</h3></div>
          <p>Registre sintomas e percepções para acompanhar sua evolução ao longo das semanas.</p>
          <button type="button" className="j12-outline-action" onClick={() => setShowSymptoms(value => !value)}><NotebookPen size={16} /> {symptomToday ? 'Atualizar registro' : 'Registrar sintomas'}</button>
          {symptomError && <p role="alert">Não foi possível salvar. Tente novamente.</p>}
          {symptomToday && <span className="j12-saved"><Check size={14} /> {symptomToday}</span>}
          {showSymptoms && <div className="j12-symptoms" aria-label="Registro de sintomas">{SYMPTOM_OPTIONS.map(option => <button type="button" key={option} className={symptomToday === option ? 'selected' : ''} onClick={() => saveSymptom(option)}>{option}</button>)}</div>}
        </article>
      </div>
    </section>
  );
}

