// A triagem e o registro ativo nunca são persistidos. Sem metas, recordes ou progressão.
export const FEELINGS = ['Bem e disposto', 'Com fome', 'Sem energia', 'Com mal-estar'];
export const QUESTION_COUNT = 7;
export function assessInterval(answers) {
  return Array.isArray(answers) && answers.length === QUESTION_COUNT && answers.every(x => x === 'nao') ? 'clear' : 'blocked';
}
export const shouldEndInterval = feeling => FEELINGS.includes(feeling) && feeling !== FEELINGS[0];
export function formatInterval(ms) {
  const mins = Math.max(0, Math.floor(ms / 60000));
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}
const key = scope => `reprograme:jejum:v1:${encodeURIComponent(scope)}`;
export function readFastingRecords(scope, storage = window.localStorage) {
  if (!scope) return { history: [], completed: [], remember: false };
  try {
    const data = JSON.parse(storage.getItem(key(scope)) || '{}');
    const completed = Array.isArray(data.completed) ? [...new Set(data.completed.filter(x => Number.isInteger(x) && x >= 0 && x < 8))] : [];
    const remember = data.remember === true;
    const history = remember && Array.isArray(data.history) ? data.history.filter(x => x && Number.isFinite(x.end) && Number.isFinite(x.duration) && x.duration >= 0 && (x.feel === '' || FEELINGS.includes(x.feel))).slice(0, 100) : [];
    return { history, completed, remember };
  } catch { return { history: [], completed: [], remember: false }; }
}
export function writeFastingRecords(scope, data, storage = window.localStorage) {
  if (!scope) return false;
  try {
    storage.setItem(key(scope), JSON.stringify({ completed: data.completed, remember: data.remember === true, history: data.remember === true ? data.history.slice(0, 100) : [] }));
    return true;
  } catch { return false; }
}
