import { getNutritionUserScope } from '@/utils/nutricaoMode';



export const getNutritionScopedStorageKey = (legacyKey, userScope = getNutritionUserScope()) =>
  userScope === 'guest'
    ? legacyKey
    : `${legacyKey}:profile:${encodeURIComponent(String(userScope))}`;

const parseValue = (raw, fallback) => {
  try {
    const parsed = JSON.parse(raw);
    return parsed == null ? fallback : parsed;
  } catch {
    return fallback;
  }
};

export const readNutritionScopedJson = (legacyKey, fallback, userScope = getNutritionUserScope()) => {
  try {
    const scopedKey = getNutritionScopedStorageKey(legacyKey, userScope);
    const scopedValue = localStorage.getItem(scopedKey);
    if (scopedValue !== null) return parseValue(scopedValue, fallback);

    if (userScope === 'guest') return parseValue(localStorage.getItem(legacyKey), fallback);

    // No verifiable owner. Keep the original intact, never import it automatically.
    return fallback;
  } catch {
    return fallback;
  }
};

export const writeNutritionScopedJson = (legacyKey, value, userScope = getNutritionUserScope()) => {
  try {
    localStorage.setItem(getNutritionScopedStorageKey(legacyKey, userScope), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
