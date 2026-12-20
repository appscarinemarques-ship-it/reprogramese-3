import {BehaviorLinks} from '@/components/BehaviorTools';
import CelebracaoDaFase from '@/components/CelebracaoDaFase';
import { accountStorage } from '@/utils/accountStorage';
import {MOVEMENT_ENABLED,MOVEMENT_ROUTE} from '@/utils/movement';
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import FechamentoSemanal from '@/components/FechamentoSemanal';
import useMeuMomentoAccess from '@/hooks/useMeuMomentoAccess';
import { WEEK_TOOLS, WEEK_LABELS, weekAnchor } from '@/utils/meuMomento';
import './MeuMomento.css';
import { getValidToken } from '@/utils/sanitize';
import { getNutritionUserScope } from '@/utils/nutricaoMode';
import { includeEditorialProgress, readJourneyProgress, nextWeekRoute, weekAccess, weekRoute, weekFrameQuery } from '@/utils/journeyProgress';
import { readEditorialProgress } from '@/utils/editorialProgress';
import { readWeeklyReflection } from '@/utils/weeklyReflection';
import { SEMANA_FILTROS } from '@/data/ReceitaSemanas';
import NutricaoGuiadaSemanal from './NutricaoGuiadaSemanal';
import NutricaoLivreSemanal from './NutricaoLivreSemanal';

export const SEMANAS_CONTEUDO = [
  'semana-1-sono-e-ritmo.html',
  'semana-2-intestino-variedade.html',
  'semana-3-estresse-regulacao.html',
  'semana-4-glicemia-energia.html',
  'semana-5-saciedade-fome-emocional.html',
  'semana-6-agua-bebidas-doces.html',
  'semana-7-musculo-movimento.html',
  'semana-8-gatilhos-habitos-autoperdao.html',
  'semana-9-imagem-corporal-redes-apoio.html',
  'semana-10-comer-fora-festas-imprevistos.html',
  'semana-11-persistencia-retomada.html',
  'semana-12-autonomia-identidade.html',
];

export default function SemanaConteudo({ week, file }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const frame = useRef(null);
  const [, setProgressRevision] = useState(0);
  const requestedMode = params.get('alimentacao');
  const mode = requestedMode === 'guiada' && week < 10 ? 'guiada'
    : requestedMode === 'livre' || (requestedMode === 'guiada' && week >= 10) ? 'livre' : null;
  const requestedClosing = week < 12 && params.get('fechamento') === '1';
  const userScope = getNutritionUserScope();
  const momentAccess = useMeuMomentoAccess(userScope);
  const dayFocus = /^dia-[1-7]$/.test(params.get("foco") || "") ? params.get("foco") : "";
  const focusAnchor = weekAnchor(week, params.get("foco")) || dayFocus;
  const previous = readWeeklyReflection(week - 1, userScope);
  const progress = includeEditorialProgress(readJourneyProgress(userScope));
  const { currentWeek, completedWeeks } = progress;
  const weekComplete = completedWeeks.includes(week);
  const access = weekAccess(week, progress, readEditorialProgress(week).completedDays.length);
  const readOnly = access === 'consultation' || access === 'history';
  const closing = requestedClosing && access !== 'consultation';
  const openContinuity = week === 12 && params.get('plano') === '1' && weekComplete && access !== 'consultation';
  // An explicit daily view takes precedence; a historical day/thematic anchor
  // opens the original weekly content, never bypassing its day engine.
  const syncFrameProgress = () => {
    const latest = includeEditorialProgress(readJourneyProgress(userScope));
    frame.current?.contentWindow?.postMessage({
      type: 'reprograme:week-progress',
      complete: latest.completedWeeks.includes(week),
      nextRoute: nextWeekRoute(week, latest),
    }, window.location.origin);
  };
  const contentUrl = `/semana-${week}?conteudos=1`;
  const frameQuery = weekFrameQuery({readOnly, continuity: openContinuity, view: params.get('visao'), focus: focusAnchor, activityFocus: params.get('foco') === 'atividade'});
  const frameSrc = '/' + file + frameQuery;
  const returnView = frameQuery === '?visao=diaria' ? 'diaria' : 'semana';
  // Production uses a short-lived HttpOnly cookie to load the original HTML
  // and its private JS/CSS from the same origin, without bearer tokens in URLs.
  const protectedContent = process.env.NODE_ENV === 'production';
  const [grant, setGrant] = useState(null);
  const [grantError, setGrantError] = useState(false);
  const [retry, setRetry] = useState(0);
  const token = getValidToken();
  useEffect(() => {
    if (!protectedContent) return;
    const controller = new AbortController();
    let live = true;
    setGrant(null); setGrantError(false);
    const timer = setTimeout(() => controller.abort(), 15000);
    (async () => {
      try {
        if (!token || !userScope || userScope === 'guest') throw Error('Sessão indisponível');
        const response = await fetch('/api/content/session', {method:'POST', credentials:'same-origin', cache:'no-store', signal:controller.signal, headers:{Authorization:'Bearer '+token}});
        if (!response.ok || !(await response.json()).ready || getValidToken() !== token) throw Error('Acesso indisponível');
        if (live) setGrant({frameSrc, userScope, token});
      } catch { if (live) setGrantError(true); }
      finally { clearTimeout(timer); }
    })();
    return () => {live=false; clearTimeout(timer); controller.abort();};
  }, [protectedContent, frameSrc, userScope, token, retry]);
  const frameAllowed = !protectedContent || (grant?.frameSrc === frameSrc && grant?.userScope === userScope && grant?.token === token);


  useEffect(() => {
    function navigateFromContent(event) {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type !== 'reprograme:week-navigation') return;

      const action = event.data.action;
      if ((week >= 1 && week <= 12) && (action === 'daily' || action === 'weekly')) {
        navigate(contentUrl + '&visao=' + (action === 'daily' ? 'diaria' : 'semana'), { preventScrollReset: true });
        return;
      }
      if (action === 'index') navigate(`/fluxo-4d?section=home&semana=${week}`);
      if (action === 'closing' && week < 12 && weekAccess(week, includeEditorialProgress(readJourneyProgress(userScope)), readEditorialProgress(week).completedDays.length) !== 'consultation') {
        navigate(`${contentUrl}&fechamento=1`, { preventScrollReset: true, state: { fromWeekContent: true } });
      }
      if (action === 'next' && week < 12) navigate(nextWeekRoute(week, includeEditorialProgress(readJourneyProgress(userScope))));
      if (action === 'livre' || (action === 'guiada' && week < 10)) {
        navigate(`${contentUrl}&alimentacao=${action}`, { preventScrollReset: true, state: { fromWeekContent: true } });
      }
    }

    const updateFrameProgress = () => {
      setProgressRevision(revision => revision + 1);
    };
    window.addEventListener('reprograme:summary', updateFrameProgress);
    window.addEventListener('storage', updateFrameProgress);
    window.addEventListener('focus', updateFrameProgress);
    window.addEventListener('message', navigateFromContent);
    return () => {
      window.removeEventListener('reprograme:summary', updateFrameProgress);
      window.removeEventListener('storage', updateFrameProgress);
      window.removeEventListener('focus', updateFrameProgress);
      window.removeEventListener('message', navigateFromContent);
    };
  }, [week, contentUrl, navigate, userScope]);

  useEffect(() => {
    syncFrameProgress();
  // Sync the existing frame when local progress or the selected view changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekComplete, currentWeek, closing, mode, frameSrc]);

  const returnToContent = () => {
    if (location.state?.fromWeekContent) navigate(-1);
    else navigate(weekRoute(week, readOnly ? 'semana' : 'diaria'), { replace: true, preventScrollReset: true });
  };
  const weekName = SEMANA_FILTROS.find(item => item.week === week)?.name;

  return (
    <>
      <div hidden={Boolean(mode || closing)}>
        <div className="rp-week-frame flex h-[100dvh] flex-col">
          {!closing && !mode && !readOnly && [3, 6, 9, 12].includes(week) && weekComplete &&
            <CelebracaoDaFase key={userScope} completedWeeks={completedWeeks}
              nome={accountStorage.getItem('nome_preferido')}
              onContinue={() => navigate('/fluxo-4d?section=inicio')}
              onContinuity={week === 12 && !openContinuity ? () => navigate(contentUrl + '&plano=1') : undefined} />}

          {readOnly && (
            <aside aria-label="Consulta de outra semana" className="shrink-0 border-b border-[#e9e1ef] bg-card px-4 py-2 text-sm text-card-foreground">
              {access === 'history' ? 'Esta semana já consta como concluída. Os registros detalhados ainda não estão disponíveis neste aparelho.' : `Você está consultando a Semana ${week}. Os registros e microtarefas serão liberados quando esta for sua semana atual.`}{' '}
              <button type="button" onClick={() => navigate(completedWeeks.length === 12 ? '/fluxo-4d?section=inicio' : weekRoute(currentWeek))} className="inline-flex min-h-11 items-center font-semibold text-primary underline">{completedWeeks.length === 12 ? 'Voltar ao início' : `Continuar a Semana ${currentWeek}`}</button>
            </aside>
          )}
          {previous && !openContinuity && (
            <aside aria-label="Minha escolha para esta semana" className="max-h-[35dvh] shrink-0 overflow-auto border-b border-[#e9e1ef] bg-secondary px-4 py-3 text-secondary-foreground">
              <div className="mx-auto max-w-2xl">
                <p className="text-sm font-semibold text-primary">O que você leva da Semana {week - 1}</p>
                <p className="break-words whitespace-pre-wrap">{previous.action}</p>
              </div>
            </aside>
          )}
          {momentAccess.enabled && !openContinuity && <button type="button" className="mm-week-shortcut shrink-0" onClick={()=>navigate(`/meu-momento?semana=${week}&ferramenta=${WEEK_TOOLS[week]}${focusAnchor ? "&foco="+encodeURIComponent(params.get("foco")) : ""}&visao=${returnView}`)}>Apoio opcional · {WEEK_LABELS[week]} →</button>}
          {momentAccess.enabled && week === 12 && weekComplete && <button type="button" className="mm-week-shortcut shrink-0" onClick={()=>navigate("/meu-momento?semana=12&ferramenta=quiz")}>Rever meu Mapa de Cuidados (opcional) →</button>}
          {MOVEMENT_ENABLED && week===7 && !readOnly && frameAllowed && <button type="button" className="mm-week-shortcut shrink-0" onClick={()=>navigate(MOVEMENT_ROUTE+"&origem=semana7")}>Meu Ritmo · Movimento e descanso →</button>}
          {momentAccess.enabled && <BehaviorLinks place="week" week={week}/>}
          {frameAllowed ? <iframe
            ref={frame}
            title={`Semana ${week} — ${weekName}`}
            src={frameSrc}
            onLoad={syncFrameProgress}
            style={{ display: 'block', width: '100%', minHeight: 0, flex: 1, border: 0, background: 'var(--rp-bg)' }}
          /> : <div className="p-4 text-center" role="status">{grantError ? <>Não foi possível liberar este conteúdo. <button type="button" className="underline" onClick={()=>setRetry(n=>n+1)}>Tentar novamente</button></> : 'Verificando seu acesso…'}</div>}
        </div>
      </div>
      {closing && momentAccess.enabled && weekComplete && [3,6,9].includes(week) && <div className="flex justify-center px-4 pt-3"><button className="mm-week-shortcut" onClick={()=>navigate(`/meu-momento?semana=${week}&origem=fechamento&ferramenta=quiz`)}>Rever meu Mapa de Cuidados (opcional) →</button></div>}
      {closing && <FechamentoSemanal key={userScope + ':' + week} week={week} weekName={weekName} userScope={userScope} weekComplete={weekComplete} nextRoute={nextWeekRoute(week, progress)} onBack={returnToContent} />}
      {!closing && mode === 'guiada' && (
        <NutricaoGuiadaSemanal weekNumberOverride={week} onBack={returnToContent} backLabel="Voltar ao conteúdo da semana" />
      )}
      {!closing && mode === 'livre' && (
        <NutricaoLivreSemanal weekNumberOverride={week} initialView="planning" onBack={returnToContent} backLabel="Voltar ao conteúdo da semana" />
      )}
    </>
  );
}
