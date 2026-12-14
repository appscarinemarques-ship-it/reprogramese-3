export const isAutonomyWeek = week => Number.isInteger(Number(week)) && Number(week) >= 10 && Number(week) <= 12;

export const getNutritionUserScope = () => {
  try {
    return localStorage.getItem('menopausa_user_id') || 'guest';
  } catch {
    return 'guest';
  }
};

export const getNutritionModeKey = (weekNumber, userScope = getNutritionUserScope()) =>
  `reprograme:nutricao-mode:v1:${userScope}:semana-${Number(weekNumber)}`;

export const getNutritionMode = (weekNumber, userScope = getNutritionUserScope()) => {
  try {
    const mode = localStorage.getItem(getNutritionModeKey(weekNumber, userScope));
    return mode === 'guiada' || mode === 'livre' ? mode : null;
  } catch {
    return null;
  }
};

export const setNutritionMode = (weekNumber, mode, userScope = getNutritionUserScope()) => {
  if (!Number.isInteger(Number(weekNumber)) || Number(weekNumber) < 1 || Number(weekNumber) > 12) return false;
  if (mode !== 'guiada' && mode !== 'livre') return false;
  try {
    localStorage.setItem(getNutritionModeKey(weekNumber, userScope), mode);
    return true;
  } catch {
    return false;
  }
};

// Atalhos da PWA seguem a semana atual, sem abrir uma jornada concorrente.
export const nutritionShortcutRoute = (week, search = '') => {
  const n = Number(week);
  const safeWeek = Number.isInteger(n) && n >= 1 && n <= 12 ? n : 1;
  const requested = new URLSearchParams(search).get('view');
  const view = ['alimentacao', 'planning'].includes(requested) ? requested : 'strategy';
  return `/nutricao-livre/${safeWeek}?view=${view}`;
};

export const legacyNutritionShortcutRoute = (search = '') => {
  const tab = new URLSearchParams(search).get('tab');
  const view = tab === 'funcional' ? 'alimentacao' : tab === 'planejador' ? 'planning' : 'strategy';
  return `/fluxo-4d?section=alimentacao-funcional&view=${view}`;
};
