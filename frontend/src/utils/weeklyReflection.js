import { getNutritionScopedStorageKey, writeNutritionScopedJson } from './nutritionScopedStorage';

const reflectionKey = week => 'reprograme:jornada:fechamento:' + week;

export function readWeeklyReflection(week, userScope) {
  if (week < 1 || week > 11) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(getNutritionScopedStorageKey(reflectionKey(week), userScope)));
    return typeof saved?.action === 'string' && saved.action.trim()
      ? { action: saved.action, discovery: typeof saved.discovery === 'string' ? saved.discovery : '' }
      : null;
  } catch {
    return null;
  }
}

export function saveWeeklyReflection(week, draft, userScope) {
  const action = draft.action.trim();
  if (week < 1 || week > 11 || !action) return false;
  return writeNutritionScopedJson(reflectionKey(week), {
    discovery: draft.discovery.trim(),
    action,
  }, userScope);
}
