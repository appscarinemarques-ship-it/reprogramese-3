import { readEditorialProgress } from './editorialProgress';

const isWeek = week => Number.isInteger(week) && week >= 1 && week <= 12;

export function firstPendingWeek(completedWeeks = []) {
  const done = new Set(completedWeeks);
  return Array.from({ length: 12 }, (_, i) => i + 1).find(w => !done.has(w)) || 12;
}

export function weekAccess(week, progress, localDayCount = 0) {
  const done = progress.completedWeeks.includes(week);
  const current = firstPendingWeek(progress.completedWeeks);
  // A remote/legacy completion must not start a second, empty journey locally.
  if (done && localDayCount < 7) return 'history';
  if (!done && week !== current) return 'consultation';
  return done ? 'review' : 'active';
}

export function weekRoute(week, view = 'diaria') {
  return isWeek(week) ? `/semana-${week}?conteudos=1&visao=${view === 'semana' ? 'semana' : 'diaria'}` : '/fluxo-4d?section=inicio';
}

export function weekFrameQuery({ readOnly = false, continuity = false, view = null, focus = '', activityFocus = false } = {}) {
  const daily = !readOnly && !continuity && (view === 'diaria' ||
    (view !== 'semana' && (!focus || activityFocus)));
  return (readOnly ? '?consulta=1' : daily ? '?visao=diaria' : '') +
    (continuity ? '#continuity' : !daily && focus ? '#' + focus : '');
}

export function nextWeekRoute(week, progress) {
  if (!isWeek(week) || week === 12) return '/fluxo-4d?section=inicio';
  const next = week + 1;
  const canContinue = progress.completedWeeks.includes(week) && next === firstPendingWeek(progress.completedWeeks) && !progress.completedWeeks.includes(next);
  return weekRoute(next, canContinue ? 'diaria' : 'semana');
}

export function journeyProgressKey(userScope) {
  return 'reprograme_jornada_12_semanas_v1:' + userScope;
}

export function mergeJourneyProgress(local = {}, remote = {}) {
  const completedWeeks = [...new Set([
    ...(Array.isArray(local.completedWeeks) ? local.completedWeeks : []),
    ...(Array.isArray(remote.completed_weeks) ? remote.completed_weeks : []),
  ].map(Number).filter(isWeek))].sort((a, b) => a - b);
  // A pointer is navigation history, not proof of completion. Preserve all
  // completed weeks, but resume at the first actual gap.
  const currentWeek = firstPendingWeek(completedWeeks);
  return { completedWeeks, currentWeek };
}

export function readJourneyProgress(userScope) {
  try {
    return mergeJourneyProgress(JSON.parse(localStorage.getItem(journeyProgressKey(userScope))) || {});
  } catch {
    return mergeJourneyProgress();
  }
}

export function includeEditorialProgress(progress) {
  const completedWeeks = Array.from({ length: 12 }, (_, index) => index + 1)
    .filter(week => readEditorialProgress(week).completedDays.length === 7);
  return mergeJourneyProgress(progress, { completed_weeks: completedWeeks });
}

export async function fetchJourneySummary(token, signal) {
  const api = process.env.REACT_APP_BACKEND_URL || '';
  const response = await fetch(api + '/api/journey-v2/summary', {
    headers: { Authorization: 'Bearer ' + token },
    signal,
  });
  if (!response.ok) throw new Error('Progresso da jornada indisponível.');
  return response.json();
}
