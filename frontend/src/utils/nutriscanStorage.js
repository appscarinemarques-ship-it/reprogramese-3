import { accountStorage } from '@/utils/accountStorage';
import { nutritionValue } from '@/utils/recipeCatalog';
const HISTORY_KEY = 'nutriscan_history';
const TODAY_KEY = 'nutriscan_today';

const readJson = (key, fallback) => {
  try {
    const value = JSON.parse(accountStorage.getItem(key) || 'null');
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

export const readNutriScanHistory = () => {
  const history = readJson(HISTORY_KEY, []);
  return Array.isArray(history) ? history : [];
};

export const registerRecipeMeal = ({ recipe, weekNumber, weekId, mealSlot } = {}) => {
  if (!recipe) return null;

  const nutrition = recipe.nutrition || {};
  const nowDate = new Date();
  const today = nowDate.toDateString();
  const normalizedWeek = Number(weekNumber) > 0 && Number(weekNumber) <= 12 ? Number(weekNumber) : null;
  const historyBeforeInsert = readNutriScanHistory();
  const duplicate = historyBeforeInsert.find(item =>
    item?.source === 'nutricao-livre'
    && item?.type === 'recipe'
    && (recipe.id != null ? String(item.recipeId) === String(recipe.id)
      : mealSlot && item.recipeId == null && item.foodName?.trim().toLowerCase() === recipe.name?.trim().toLowerCase())
    && (!mealSlot || item.mealSlot === mealSlot || (recipe.id != null && !item.mealSlot))
    && (item.weekNumber == null ? null : Number(item.weekNumber)) === normalizedWeek
    && item.weekId === (weekId || null)
    && item.date
    && !Number.isNaN(new Date(item.date).getTime())
    && new Date(item.date).toDateString() === today
  );
  if (duplicate) return duplicate;

  const now = nowDate.toISOString();
  const entry = {
    id: `recipe-${Date.now()}-${historyBeforeInsert.length}-${mealSlot || 'catalog'}`,
    timestamp: now,
    date: now,
    image: recipe.image || null,
    foodName: recipe.name || 'Receita escolhida',
    recipeId: recipe.id,
    recipeName: recipe.name,
    source: 'nutricao-livre',
    nutritionIncomplete: ['calories', 'protein', 'carbs', 'fat'].some(key => nutritionValue(nutrition[key]) === null),
    type: 'recipe',
    manual: true,
    weekNumber: normalizedWeek,
    weekId: weekId || null,
    ...(mealSlot ? { mealSlot } : {}),
    calories: nutritionValue(nutrition.calories),
    protein: nutritionValue(nutrition.protein),
    carbs: nutritionValue(nutrition.carbs),
    fat: nutritionValue(nutrition.fat)
  };

  const history = [entry, ...historyBeforeInsert];
  accountStorage.setItem(HISTORY_KEY, JSON.stringify(history));

  const current = readJson(TODAY_KEY, {});
  const base = current.date === today ? current : {
    date: today,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    meals: [],
    scans: 0
  };
  const meals = Array.isArray(base.meals) ? [...base.meals, entry] : base.meals;
  accountStorage.setItem(TODAY_KEY, JSON.stringify({
    ...base,
    nutritionIncomplete: Boolean(base.nutritionIncomplete || entry.nutritionIncomplete),
    date: today,
    calories: (Number(base.calories) || 0) + entry.calories,
    protein: (Number(base.protein) || 0) + entry.protein,
    carbs: (Number(base.carbs) || 0) + entry.carbs,
    fat: (Number(base.fat) || 0) + entry.fat,
    meals: Array.isArray(meals) ? meals : (Number(meals) || 0) + 1,
    scans: Number(base.scans) || 0
  }));

  window.dispatchEvent(new CustomEvent('nutriscan:meal-registered', { detail: entry }));
  return entry;
};
