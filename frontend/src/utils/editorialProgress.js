import { accountStorage } from '@/utils/accountStorage';
// Reads the progress formats used by the original weekly activities.
const weekStorage = [
  { keys: ['rpa_s1'], field: 'dn' },
  { keys: ['rpa_s2'], field: 'dn' },
  { keys: ['rpa_s3_stress', 'rpa_s6'], field: 'dn' },
  { keys: ['reprograme-se-semana4-glicemia-v1', 'reprograme-se-semana3-v2'], field: 'done' },
  { keys: ['reprograme-se-semana5-saciedade-v1', 'reprograme-se-semana4-v1'], field: 'done' },
  { keys: ['rpa_s6'], field: 'done' },
  { keys: ['reprograme.fortalecer.s7.movimento.v1'], field: 'done' },
  { keys: ['reprograme.fortalecer.s8.gatilhos.v1'], field: 'done' },
  { keys: ['reprograme.fortalecer.s9.imagem.v1'], field: 'done' },
  { keys: ['reprograme.sustentar.s10.encontros.v1'], field: 'done' },
  { keys: ['reprograme.sustentar.s11.v1'], field: 'done' },
  { keys: ['reprograme.sustentar.s12.v1'], field: 'completedOn' },
];

export function readEditorialProgress(week) {
  const source = weekStorage[week - 1];
  const empty = { completedDays: [], nextDay: 1, waiting: false, taskIndex: 0 };
  if (!source) return empty;

  for (const key of source.keys) {
    try {
      const saved = JSON.parse(accountStorage.getItem(key));
      const days = saved?.[source.field];
      if (!Array.isArray(days)) continue;
      if (week === 3 && key === 'rpa_s6' && (!Array.isArray(saved.st) || !Array.isArray(saved.em))) continue;

      const completedDays = days.slice(0, 7).flatMap((value, index) => value ? [index + 1] : []);
      const nextDay = Array.from({ length: 7 }, (_, index) => index + 1).find(day => !completedDays.includes(day));
      const today = new Date();
      const todayStamp = today.toLocaleDateString('sv-SE');
      const previousDate = (week === 6 ? days : saved.completedOn)?.[nextDay - 2];
      const start = Date.parse(saved.start + 'T12:00:00Z');
      const end = Date.parse(todayStamp + 'T12:00:00Z');
      const daysSinceStart = Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, Math.floor((end - start) / 864e5)) : 0;
      const waiting = Boolean(nextDay > 1 && (
        previousDate >= todayStamp || (week <= 3 && (!Number.isFinite(daysSinceStart) || nextDay - 1 > daysSinceStart))
      ));
      // Same chronological slot and validated personalization permutation as the weekly engine.
      const order = saved.dailyOrder;
      const validOrder = (week === 1 || week === 3) && Array.isArray(order) && order.length === 7 && order[6] === 6 && order.every(n => Number.isInteger(n) && n >= 0 && n < 7) && new Set(order).size === 7;
      const slot = nextDay === undefined ? 6 : waiting ? nextDay - 2 : nextDay - 1;
      const taskIndex = validOrder ? order[slot] : slot;
      const stamps = week === 6 ? days : saved.completedOn;
      const dates = completedDays.map(i => stamps?.[i-1]).filter(d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d));
      const nextTaskIndex = waiting && nextDay ? (validOrder ? order[nextDay - 1] : nextDay - 1) : null;
      return { completedDays, nextDay, waiting, dates, taskIndex, nextTaskIndex };
    } catch {
      // Try older records if the current entry cannot be read.
    }
  }
  return empty;
}
