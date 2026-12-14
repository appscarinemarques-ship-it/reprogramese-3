import { accountStorage } from './accountStorage';

export const REMINDER_LEDGER = 'journey_reminder_delivery_v1';
export const DEFAULT_TIME = '08:00';
export const validTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function reminderPrefs(raw = {}) {
  return { journey_reminders_enabled: raw.journey_reminders_enabled === true,
    journey_reminder_time: validTime(raw.journey_reminder_time) ? raw.journey_reminder_time : DEFAULT_TIME,
    notifications_paused: raw.notifications_paused === true, pause_until: raw.pause_until || null };
}
export function paused(prefs, now) {
  if (!prefs.notifications_paused) return false;
  const until = Date.parse(prefs.pause_until);
  return !Number.isFinite(until) || until > now.getTime();
}
export function localDay(now) {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
function dayNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const n = Date.parse(value+'T00:00:00Z');
  return Number.isFinite(n) && new Date(n).toISOString().slice(0,10)===value ? n/864e5 : NaN;
}
// Pure selection. No clinical data, no changes to the journey or automatic catch-up.
export function chooseReminder({ prefs, model, returning = false, phaseMilestones = [], completionDate, reviewSaved = false, ledger = {}, now = new Date() }) {
  if (!prefs?.journey_reminders_enabled || paused(prefs,now) || !model || !validTime(prefs.journey_reminder_time)) return null;
  const today=localDay(now);
  if (ledger.day===today || (typeof ledger.day==='string' && ledger.day>today)) return null;
  const [h,m]=prefs.journey_reminder_time.split(':').map(Number);
  const delta=now.getHours()*60+now.getMinutes()-h*60-m;
  if (delta<0 || delta>=120) return null; // two-hour window, no late or accumulated alerts
  const sent = Array.isArray(ledger.events) ? ledger.events : [];
  const age=dayNumber(today)-dayNumber(completionDate);
  if (model.complete && Number.isFinite(age) && age>=30 && !reviewSaved && !sent.includes('review30'))
    return {kind:'review', key:'review30', message:'Que tal rever seu plano de continuidade e ajustar o que fizer sentido?', label:'Rever meu plano'};
  const milestone=phaseMilestones.filter(p=>p.complete && p.date===today && !sent.includes('phase:'+p.lastWeek)).at(-1);
  if (milestone) return {kind:'phase',key:'phase:'+milestone.lastWeek,message:'Você concluiu mais uma etapa. Reconheça o caminho que construiu.',label:'Ver meu progresso'};
  if (model.complete || returning || model.waiting || !model.dayAvailable) return null;
  return {kind:'daily',key:null,message:'Seu aprendizado e sua microtarefa de hoje estão disponíveis, no seu ritmo.',label:'Continuar minha jornada'};
}
export function readLedger(storage = accountStorage) {
  try { const value=JSON.parse(storage.getItem(REMINDER_LEDGER)); return value && typeof value==='object' && !Array.isArray(value)?value:{}; } catch {return {};}
}
export function claimReminder(owner, candidate, now, storage=accountStorage, activeOwner=()=>localStorage.getItem('menopausa_user_id')) {
  try {
    if (!owner || owner==='guest' || activeOwner()!==owner || !candidate) return false;
    const ledger=readLedger(storage), day=localDay(now);
    if (ledger.day>=day || (candidate.key && Array.isArray(ledger.events) && ledger.events.includes(candidate.key))) return false;
    storage.setItem(REMINDER_LEDGER,JSON.stringify({day,events:[...new Set([...(Array.isArray(ledger.events)?ledger.events:[]),...(candidate.key?[candidate.key]:[])])].slice(-5)}));
    return true;
  } catch {return false;}
}
