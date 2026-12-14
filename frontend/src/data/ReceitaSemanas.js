import { verifiedRecipeSwaps } from '@/utils/recipeAdvice';
import { VINCULOS_MANTIDOS } from '@/data/ReceitaSemanasVinculos';

// Curadoria de receitas alinhada aos temas da jornada de 12 semanas.
// Temas sem relação nutricional direta (ex.: imagem corporal) não recebem receitas por padrão.

export const SEMANA_FILTROS = [
  { id: 'all', name: 'Todas', shortName: 'Todas', phase: 'Método 4R' },
  { id: 's1-sono', name: 'Sono e ritmo', shortName: 'Sono', week: 1, phase: 'Desinflamar', focus: 'Sono e ritmo circadiano' },
  { id: 's2-intestino', name: 'Intestino e variedade', shortName: 'Intestino', week: 2, phase: 'Desinflamar', focus: 'Microbiota, digestão e fibras' },
  { id: 's3-estresse', name: 'Estresse e regulação', shortName: 'Estresse', week: 3, phase: 'Desinflamar', focus: 'Regulação do estresse e rotina' },
  { id: 's4-glicemia', name: 'Glicemia e energia', shortName: 'Glicemia', week: 4, phase: 'Reequilibrar', focus: 'Equilíbrio glicêmico e energia' },
  { id: 's5-saciedade', name: 'Saciedade e fome emocional', shortName: 'Saciedade', week: 5, phase: 'Reequilibrar', focus: 'Fome, saciedade e hábitos' },
  { id: 's6-bebidas-doces', name: 'Água, bebidas e doces', shortName: 'Bebidas e doces', week: 6, phase: 'Reequilibrar', focus: 'Hidratação, bebidas e escolhas doces' },
  { id: 's7-musculo', name: 'Músculo e movimento', shortName: 'Músculo e movimento', week: 7, phase: 'Fortalecer', focus: 'Proteína, força e movimento' },
  { id: 's8-habitos', name: 'Gatilhos, hábitos e autoperdão', shortName: 'Hábitos', week: 8, phase: 'Fortalecer', focus: 'Hábitos, gatilhos e flexibilidade' },
  { id: 's9-imagem-corporal', name: 'Imagem corporal, redes e apoio', shortName: 'Imagem corporal', week: 9, phase: 'Fortalecer', focus: 'Autoimagem e apoio' },
  { id: 's10-comer-fora', name: 'Comer fora e imprevistos', shortName: 'Comer fora', week: 10, phase: 'Sustentar', focus: 'Flexibilidade em situações sociais' },
  { id: 's11-retomada', name: 'Persistência e retomada', shortName: 'Retomada', week: 11, phase: 'Sustentar', focus: 'Consistência sem perfeccionismo' },
  { id: 's12-autonomia', name: 'Autonomia e identidade', shortName: 'Autonomia', week: 12, phase: 'Sustentar', focus: 'Autonomia alimentar e rotina' }
];

// Critérios conservadores: somente ingredientes efetivamente cadastrados.
export const recipeEvidence = (recipe = {}) => {
  const norm = s => String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const ingredients = (recipe.ingredients || []).filter(x => typeof x === 'string' && x.trim());
  const select = pattern => ingredients.filter(x => pattern.test(norm(x)));
  return {
    ingredients,
    protein: select(/\b(ovos?|claras?|gemas?|frango|carne|peixe|atum|sardinha|salmao|whey|iogurte|ricota|cottage|queijo|tofu|lentilha|feijao|grao.de.bico|camarao|patinho|tilapia)\b/),
    fiber: select(/\b(aveia|chia|linhaca|lentilha|feijao|grao.de.bico|brocolis|couve|espinafre|abobora|abobrinha|maca|pera|sementes|amendoas|castanhas|cenoura|berinjela|repolho)\b/),
    sweet: /suco|cha\b|agua|smoothie|vitamina|mousse|bolo|pudim|brigadeiro|sorbet|sorvete|cookie|beijinho|trufa|barrinha|gelatina|nice cream|sobremesa|doce|shake/.test(norm([recipe.name,...(recipe.categories||[])].join(' '))),
    quick: Number(recipe.prepTime)>0 && Number(recipe.prepTime)<=25,
    complete: ingredients.length>0 && recipe.instructions?.length>0,
    substitutions: verifiedRecipeSwaps(recipe),
  };
};
export const getRecipeWeeks = (recipe = {}) => {
  const e = recipeEvidence(recipe);
  if (!e.complete) return [];
  const weeks = new Set(['s12-autonomia']);
  const add = (condition,id) => { if(condition) weeks.add(id); };
  const original = recipe.semanas || recipe.weeks || [];
  const explicit = id => Array.isArray(original) && original.includes(id);
  add(e.quick && !e.sweet,'s1-sono');
  add(e.fiber.length,'s2-intestino');
  add(e.quick,'s3-estresse');
  add(e.protein.length && e.fiber.length && !e.sweet,'s4-glicemia');
  add(e.protein.length && e.fiber.length,'s5-saciedade');
  add(e.sweet,'s6-bebidas-doces');
  add(e.protein.length && (recipe.nutrition?.protein == null || Number(recipe.nutrition.protein)>=8),'s7-musculo');
  const previouslyLinked = id => VINCULOS_MANTIDOS[id].has(String(recipe.id));
  add(e.substitutions.length || e.quick || previouslyLinked('s8-habitos'),'s8-habitos');
  add(e.substitutions.length || previouslyLinked('s9-imagem-corporal'),'s9-imagem-corporal');
  add(explicit('s10-comer-fora') || (e.quick && !e.sweet),'s10-comer-fora');
  add(e.quick,'s11-retomada');
  return SEMANA_FILTROS.filter(w=>weeks.has(w.id)).map(w=>w.id);
};
