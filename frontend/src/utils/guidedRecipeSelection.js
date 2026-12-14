const normalizeKey = value => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('pt-BR')
  .replace(/\s+/g, ' ')
  .trim();

export function normalizeMealOptions(refeicao = {}, getReceita) {
  const primary = {
    id: refeicao.receitaId ? String(refeicao.receitaId) : `text:${normalizeKey(refeicao.principal)}`,
    recipeId: refeicao.receitaId ? String(refeicao.receitaId) : null,
    nome: refeicao.principal || 'Opção principal',
    beneficio: 'Sugestão do plano',
    tipo: 'principal',
  };
  const substitutions = (refeicao.substituicoes || []).map((item, index) => ({
    id: item.receitaId ? String(item.receitaId) : `text:${normalizeKey(item.nome)}:${index}`,
    recipeId: item.receitaId ? String(item.receitaId) : null,
    nome: item.nome,
    beneficio: item.beneficio,
    tipo: 'substituicao',
  }));
  return [primary, ...substitutions].map(option => ({
    ...option,
    receita: option.recipeId && getReceita ? getReceita(option.recipeId) : null,
  }));
}

export function getDefaultSelections(weekPlan = {}) {
  return Object.entries(weekPlan).reduce((result, [day, dayPlan]) => {
    Object.entries(dayPlan?.refeicoes || {}).forEach(([mealKey, refeicao]) => {
      if (refeicao?.receitaId) result[`${day}:${mealKey}`] = String(refeicao.receitaId);
    });
    return result;
  }, {});
}

export function buildShoppingList({ weekPlan = {}, selections = {}, recipesById = new Map(), baseItems = [] } = {}) {
  const chosen = new Map();
  const pending = [];
  Object.entries(weekPlan).forEach(([day, dayPlan]) => {
    Object.entries(dayPlan?.refeicoes || {}).forEach(([mealKey, refeicao]) => {
      const options = normalizeMealOptions(refeicao);
      const selectedId = selections[`${day}:${mealKey}`] || options[0]?.recipeId;
      const option = options.find(item => item.id === selectedId || item.recipeId === selectedId) || options[0];
      const recipe = option?.recipeId ? recipesById.get(String(option.recipeId)) : null;
      if (!recipe) {
        if (option && !option.recipeId) pending.push({ nome: option.nome, origem: `Dia ${day} · ${mealKey}` });
        return;
      }
      const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
      if (!ingredients.length) {
        pending.push({ nome: recipe.name || recipe.nome || option.nome, origem: `Dia ${day} · ${mealKey}` });
        return;
      }
      ingredients.forEach(raw => {
        const label = typeof raw === 'string' ? raw : raw?.nome || raw?.name || '';
        if (!label) return;
        const key = normalizeKey(label);
        const existing = chosen.get(key) || { key, nome: label, quantidade: [], origem: [], opcional: false };
        if (typeof raw !== 'string' && raw.quantidade) existing.quantidade.push(raw.quantidade);
        const origin = `Dia ${day} · ${mealKey}`;
        if (!existing.origem.includes(origin)) existing.origem.push(origin);
        chosen.set(key, existing);
      });
    });
  });
  return {
    escolhidos: [...chosen.values()].map(item => ({ ...item, quantidade: item.quantidade.join(' + ') || null })),
    apoio: baseItems.map(item => ({ key: `apoio:${normalizeKey(item)}`, nome: item, quantidade: null, origem: ['Apoio da semana'], opcional: true })),
    pendentes: pending,
  };
}

export function mergeCheckedShoppingItems(previous = {}, nextItems = []) {
  const keys = new Set(nextItems.map(item => item.key));
  return Object.fromEntries(Object.entries(previous).filter(([key]) => keys.has(key)));
}

export function migrateGuidedWeekState(state = {}, weekPlan = {}) {
  return {
    completedDays: Array.isArray(state.completedDays) ? state.completedDays : [],
    checkedItems: state.checkedItems && typeof state.checkedItems === 'object' ? state.checkedItems : {},
    selections: { ...getDefaultSelections(weekPlan), ...(state.selections || {}) },
    selectionVersion: 1,
  };
}
