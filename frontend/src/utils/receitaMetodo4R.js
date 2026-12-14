import { getRecipeWeeks, recipeEvidence } from '@/data/ReceitaSemanas';
import { cleanRecipeTips, isRecipeFAQUseful, verifiedRecipeSwaps } from '@/utils/recipeAdvice';

import { containsEmbargoedRecipeAdvice } from '@/utils/recipeAdviceEmbargo';

const QUESTIONS = {
  desinflamar: 'Por que isso pode apoiar uma alimentação anti-inflamatória?',
  metabolismo: 'Por que isso pode apoiar a consistência metabólica?',
  intestino: 'Por que isso pode apoiar o intestino?'
};

export const WEEK_QUESTIONS = {
  's1-sono': 'Por que isso pode apoiar o sono?',
  's2-intestino': 'Por que isso pode apoiar o intestino?',
  's3-estresse': 'Como uma refeição estruturada pode apoiar a rotina em períodos de estresse?',
  's4-glicemia': 'Por que isso pode apoiar uma resposta glicêmica mais gradual?',
  's5-saciedade': 'Por que isso pode favorecer a saciedade?',
  's6-bebidas-doces': 'Como esta opção pode caber nas escolhas de bebidas e doces?',
  's7-musculo': 'Como esta receita pode me ajudar na manutenção e no ganho de massa muscular?',
  's8-habitos': 'Como esta opção pode apoiar hábitos flexíveis, sem culpa ou perfeccionismo?',
  's9-imagem-corporal': 'Como esta receita se relaciona com o cuidado sem definir o valor ou a imagem de uma pessoa?',
  's10-comer-fora': 'Como esta opção pode ajudar a planear refeições fora de casa?',
  's11-retomada': 'Como esta opção pode ajudar a retomar uma rotina possível?',
  's12-autonomia': 'Como esta receita pode apoiar a autonomia alimentar?'
};

const normalizeText = (value = '') => String(value)
  .replace(/\s+/g, ' ')
  .trim();

const getExplicitWeeks = (recipe = {}) => recipe.semanas || recipe.weeks || [];
const hasExplicitWeek = (recipe, weekId) => Array.isArray(getExplicitWeeks(recipe)) && getExplicitWeeks(recipe).includes(weekId);

const makeWeekText = (recipe, weekId) => {
  const e = recipeEvidence(recipe);
  const list = xs => xs.slice(0,3).join('; ');
  const base = `${recipe.name}: ${list(e.ingredients)}.`;
  const protein = list(e.protein), fiber = list(e.fiber);
  const time = e.quick ? `O tempo informado é de ${recipe.prepTime} minutos.` : '';
  const substitution = e.substitutions[0];
  const firstStep = recipe.instructions?.[0] || '';
  const texts = {
    's1-sono': `${time} Planeje o preparo antes do horário de descanso; não há garantia de melhora do sono.`,
    's2-intestino': `Entre os ingredientes com fibras estão ${fiber}. Fibras podem contribuir para o trânsito intestinal; ajuste a porção à sua tolerância.`,
    's3-estresse': `${time} Antecipe a primeira etapa: ${firstStep} Isso pode reduzir decisões na hora de comer.`,
    's4-glicemia': `A combinação de fontes de proteína (${protein}) e fibras (${fiber}) pode ajudar a moderar a resposta glicêmica da refeição. A porção e o restante da refeição importam.`,
    's5-saciedade': `As fontes de proteína (${protein}) e fibras (${fiber}) podem contribuir para a saciedade. Observe sua fome e satisfação.`,
    's6-bebidas-doces': `Confira a quantidade de ingredientes e o rendimento antes de servir. Escolha a porção pelo apetite, sem compensações ou proibições.`,
    's7-musculo': `A receita inclui fontes de proteína (${protein}). Elas contribuem para a ingestão diária necessária à manutenção e ao ganho muscular, junto ao treinamento de força e alimentação suficiente.`,
    's8-habitos': substitution ? `Experimente a alternativa da ficha: ${substitution} Escolha sem exigir perfeição.` : `${time} Escolha um horário viável e retome sem compensar.`,
    's9-imagem-corporal': `A ficha permite adaptar a escolha: ${substitution} Preferências alimentares não definem seu valor nem sua imagem.`,
    's10-comer-fora': `${time} Use os ingredientes como referência para reconhecer combinações semelhantes em um cardápio fora de casa, sem exigir uma reprodução exata.`,
    's11-retomada': `${time} Comece por uma etapa concreta: ${firstStep} Retome a rotina sem compensações.`,
    's12-autonomia': substitution ? `Avalie esta alternativa da ficha: ${substitution} Decida conforme sua fome, disponibilidade e preferência.` : `Use a lista de ingredientes para decidir o que comprar e comece pelo preparo: ${firstStep} Ajuste a porção à sua fome.`,
  };
  return `${base} ${texts[weekId] || ''}`.trim();
};
export const getRecipeRationales = (recipe = {}, focusWeek) => {
  if (!focusWeek || !WEEK_QUESTIONS[focusWeek] || !getRecipeWeeks(recipe).includes(focusWeek)) return [];
  const explicit = recipe.weekRationales?.[focusWeek] || recipe.metodo4Rationales?.[focusWeek];
  if (explicit && !containsEmbargoedRecipeAdvice(recipe.id, explicit)) return [{ key: focusWeek, question: WEEK_QUESTIONS[focusWeek], text: normalizeText(explicit) }];
  const evidence = recipeEvidence(recipe);
  if (focusWeek === 's1-sono') {
    const text = `${recipe.benefit || ''} ${recipe.description || ''}`;
    if (!recipe.goals?.includes('sono') || !/sono|dorm|descanso/i.test(text)) return [];
  }
  if (focusWeek === 's2-intestino' && !evidence.fiber.length) return [];
  if (focusWeek === 's3-estresse' && (!evidence.quick || !recipe.instructions?.[0])) return [];
  if (['s4-glicemia', 's5-saciedade'].includes(focusWeek) && (!evidence.protein.length || !evidence.fiber.length)) return [];
  if (focusWeek === 's6-bebidas-doces' && (!evidence.sweet || !evidence.ingredients.length)) return [];
  if (focusWeek === 's7-musculo' && !evidence.protein.length) return [];
  if (['s8-habitos', 's9-imagem-corporal'].includes(focusWeek) && !evidence.substitutions.length) return [];
  if (['s10-comer-fora', 's11-retomada'].includes(focusWeek) && (!evidence.ingredients.length || !recipe.instructions?.[0])) return [];
  if (focusWeek === 's12-autonomia' && !hasExplicitWeek(recipe, focusWeek) && !evidence.substitutions.length) return [];
  const text = makeWeekText(recipe, focusWeek);
  if (containsEmbargoedRecipeAdvice(recipe.id, text)) return [];
  return [{ key: focusWeek, question: WEEK_QUESTIONS[focusWeek], text }];
};

export const getRecipeTips = (recipe = {}) => [
  ...new Set([...cleanRecipeTips(recipe), ...verifiedRecipeSwaps(recipe)]),
];
export const getRecipeFAQ = (recipe = {}) => (Array.isArray(recipe.faq) ? recipe.faq : []).filter(item => isRecipeFAQUseful(item, recipe.id));

export const adaptRecipeForMetodo4R = (recipe = {}, focusWeek) => ({
  ...recipe,
  benefit: normalizeText(recipe.benefit || ''),
  faq: getRecipeFAQ(recipe),
  rationales: getRecipeRationales(recipe, focusWeek),
  tips: getRecipeTips(recipe)
});

export const QUESTIONS_METODO_4R = QUESTIONS;
