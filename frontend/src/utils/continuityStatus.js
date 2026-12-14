// A read-only view of the original Week 12 plan and existing completion dates.
// No new plan, progress counter, or storage entry is created here.
export const CONTINUITY_KEY = 'reprograme.sustentar.s12.v1';
const DAY = 86400000;
function dayNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const n = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(n) && new Date(n).toISOString().slice(0,10) === value ? n / DAY : NaN;
}
function localDay(now) {
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
export function readContinuityRecord(storage) {
  try { return JSON.parse(storage.getItem(CONTINUITY_KEY)); } catch { return null; }
}
export function continuityStatus({complete, dates = [], record = null, now = new Date()}) {
  if (!complete) return { stage:'journey', planAvailable:false, reviewSaved:false, completionDate:null, reviewDate:null };
  const today=dayNumber(localDay(now));
  const valid = d => Number.isFinite(dayNumber(d)) && dayNumber(d) <= today;
  const seven = group => Array.isArray(group) && group.length===7 && group.every(valid);
  const planAvailable = seven(record?.completedOn) && !!record?.answers && typeof record.answers==='object' && !Array.isArray(record.answers);
  const reviewSaved = planAvailable && ['worked','adjust'].some(key => typeof record.continuityReview?.[key]==='string' && !!record.continuityReview[key].trim());
  const completionDate = Array.isArray(dates) && dates.length===12 && dates.every(seven) ? dates.flat().sort().at(-1) : null;
  const age = completionDate ? today-dayNumber(completionDate) : null;
  const reviewDate = completionDate ? new Date((dayNumber(completionDate)+30)*DAY).toISOString().slice(0,10) : null;
  const stage = !planAvailable ? 'history' : reviewSaved ? 'maintenance' : age===null ? 'undated' : age>=30 ? 'review' : 'first30';
  return { stage, planAvailable, reviewSaved, completionDate, reviewDate };
}
