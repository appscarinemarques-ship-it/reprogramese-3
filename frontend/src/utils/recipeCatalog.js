
export const normalizeSearch = (value = '') => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const normalizeCategory = value => {
  const key = normalizeSearch(value);
  if (['proteica', 'proteicas', 'proteicos', 'proteico'].includes(key)) return 'proteico';
  if (['rapida', 'rapidas'].includes(key)) return 'rapidas';
  if (['desinchar', 'inchaco', 'anti-inchaco'].includes(key)) return 'anti-inchaco';
  return key;
};
export const filterRecipes = (recipes, { query = '', category = 'all', goal = 'all', favorites = [], onlyFavorites = false } = {}) =>
  recipes.filter(recipe => {
    const categories = (recipe.categories || []).map(normalizeCategory);
    const goals = (recipe.goals || []).map(normalizeCategory);
    const text = normalizeSearch([recipe.name, recipe.description, ...(recipe.ingredients || [])].join(' '));
    return (category === 'all' || categories.includes(normalizeCategory(category))) &&
      (goal === 'all' || goals.includes(normalizeCategory(goal)) || (normalizeCategory(goal) === 'anti-inchaco' && categories.includes('anti-inchaco'))) &&
      (!onlyFavorites || favorites.includes(recipe.id)) &&
      normalizeSearch(query).split(/\s+/).every(word => text.includes(word));
  });
export const nutritionValue = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
export const nutritionLabel = (value, unit) => nutritionValue(value) === null ? 'Informação nutricional não disponível' : `${nutritionValue(value)} ${unit}`;
