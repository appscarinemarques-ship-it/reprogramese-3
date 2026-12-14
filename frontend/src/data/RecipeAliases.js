export const RECIPE_ALIASES = {"83": "10", "low-carb-019": "35", "sobremesa-zero-culpa-001": "42", "whey-003": "67", "sobremesa-zero-culpa-011": "67", "low-carb-038": "low-carb-022"};
export const resolveRecipeId = id => RECIPE_ALIASES[String(id)] || String(id);
export const migrateFavorites = ids => [...new Set(ids.map(resolveRecipeId))];
