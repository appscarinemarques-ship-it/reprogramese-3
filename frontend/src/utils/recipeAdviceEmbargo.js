import { resolveRecipeId } from '@/data/RecipeAliases';
import embargoes from '@/data/RecipeAdviceEmbargoes.json';

function tokens(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[a-z0-9]+/g) || [];
}

function fingerprint(words) {
  let first = 2166136261;
  let second = 5381;
  for (const char of words.join(' ')) {
    const code = char.charCodeAt(0);
    first = Math.imul(first ^ code, 16777619) >>> 0;
    second = (Math.imul(second, 33) ^ code) >>> 0;
  }
  return `${first.toString(16)}-${second.toString(16)}`;
}

// As assinaturas representam reprovações do catálogo, não controles de segurança.
export function containsEmbargoedRecipeAdvice(recipeId, value) {
  const entries = embargoes[String(resolveRecipeId(recipeId))];
  if (!entries || typeof value !== 'string' || !value) return false;
  const words = tokens(value);
  return entries.some(([size, signature]) => {
    for (let start = 0; start <= words.length - size; start += 1) {
      if (fingerprint(words.slice(start, start + size)) === signature) return true;
    }
    return false;
  });
}
