import { findRecipe } from '@/data/CatalogoReceitas';
import { adaptRecipeForMetodo4R, getRecipeFAQ, getRecipeTips } from './receitaMetodo4R';

const suspended = 'Troque a abóbora por batata-doce.';

test('o escondidinho deixa de exibir a pergunta suspensa e mantém seu outro FAQ', () => {
  const recipe = findRecipe('v14-lote-31');
  expect(getRecipeFAQ(recipe)).toEqual([
    expect.objectContaining({ question: 'Os valores nutricionais por porção estão confirmados?' }),
  ]);
  expect(JSON.stringify(getRecipeTips(recipe))).not.toContain(suspended);
});

test('uma ficha antiga não reintroduz a troca em dicas, FAQ nem justificativas', () => {
  const oldRecipe = {
    ...findRecipe('v14-lote-31'),
    tips: [suspended],
    substitutions: [suspended],
    faq: [{ question: 'Posso adaptar?', answer: 'Sugestão: TROQUE A ABOBORA POR BATATA DOCE. A composição varia.' }],
    weekRationales: { 's12-autonomia': `Veja a adaptação: ${suspended} Sirva em seguida.` },
  };
  const adapted = adaptRecipeForMetodo4R(oldRecipe, 's12-autonomia');
  expect(adapted.tips).toEqual([]);
  expect(adapted.faq).toEqual([]);
  expect(JSON.stringify(adapted.rationales)).not.toContain(suspended);
});

test('a restrição de uma receita não remove orientação aprovada de outra por coincidência parcial', () => {
  expect(getRecipeTips(findRecipe('1'))).toContain('Sirva com abacate para gorduras saudáveis extras');
});
