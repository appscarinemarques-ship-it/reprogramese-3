import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import CatalogoAlimentacaoFuncional from './CatalogoAlimentacaoFuncional';
import { RECEITAS_FUNCIONAIS } from '../data/ReceitasData';
import { adaptRecipeForMetodo4R } from '../utils/receitaMetodo4R';
import { registerRecipeMeal } from '../utils/nutriscanStorage';

let container;
let root;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});
const click = element => act(() => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
const button = label => [...container.querySelectorAll('button')].find(node => node.textContent.includes(label));

test('as 12 semanas abrem cartões e fichas com uma pergunta contextual', () => {
  for (let week = 1; week <= 12; week++) {
    act(() => root.render(<CatalogoAlimentacaoFuncional key={week} weekNumber={week} />));
    expect(button('Ver receita completa')).toBeTruthy();
    expect(container.textContent).not.toContain('Dicas e substituições');
    click(button('Ver receita completa'));
    expect(container.textContent).toContain('Semana ' + week);
    expect((container.textContent.match(/Como esta receita apoia o Método 4R/g) || []).length).toBeLessThanOrEqual(1);
    expect(container.textContent).not.toContain('Separe os ingredientes e leia todas as etapas antes de começar.');
    expect(button('Registrar receita escolhida')).toBeTruthy();
    click(button('Voltar'));
    expect(button('Ver receita completa')).toBeTruthy();
  }
});

test('não inventa relação com o sono nem dica de preparo genérica', () => {
  const crepioca = adaptRecipeForMetodo4R({
    name: 'Crepioca Fit',
    weeks: ['s1-sono'],
    goals: [],
    ingredients: ['1 ovo', '2 col. sopa de goma de tapioca'],
    instructions: ['Misture e cozinhe.'],
    prepTime: 10,
  }, 's1-sono');
  expect(crepioca.rationales).toEqual([]);
  expect(crepioca.tips).toEqual([]);

  const tea = adaptRecipeForMetodo4R({
    name: 'Infusão para descanso',
    weeks: ['s1-sono'],
    goals: ['sono'],
    benefit: 'A receita pode fazer parte de um ritual de descanso e sono.',
    ingredients: ['Camomila'],
    instructions: ['Faça a infusão.'],
    prepTime: 10,
  }, 's1-sono');
  expect(tea.rationales).toHaveLength(1);
});

test('só exibe contextualizações das fases quando há evidência correspondente', () => {
  const recipe = {
    name: 'Base de lentilha com ovos',
    weeks: ['s2-intestino', 's4-glicemia', 's5-saciedade', 's7-musculo', 's10-comer-fora', 's11-retomada'],
    ingredients: ['1 xícara lentilha', '2 ovos', '1 cenoura'],
    instructions: ['Cozinhe a lentilha e acrescente os ovos.'],
    prepTime: 20,
    nutrition: { protein: 18 },
    tips: ['Ajuste os temperos ao seu gosto.'],
    substitutions: ['Adapte conforme disponibilidade e tolerância individual.'],
  };
  for (const weekId of ['s2-intestino', 's4-glicemia', 's5-saciedade', 's7-musculo', 's10-comer-fora', 's11-retomada']) {
    expect(adaptRecipeForMetodo4R(recipe, weekId).rationales).toHaveLength(1);
  }
  expect(adaptRecipeForMetodo4R(recipe, 's1-sono').rationales).toEqual([]);
  expect(adaptRecipeForMetodo4R(recipe, 's8-habitos').rationales).toEqual([]);
  expect(adaptRecipeForMetodo4R(recipe, 's9-imagem-corporal').rationales).toEqual([]);
  expect(adaptRecipeForMetodo4R(recipe, 's12-autonomia').rationales).toEqual([]);
  expect(adaptRecipeForMetodo4R(recipe, 's12-autonomia').tips).toEqual([]);
});

test('ficha exibe todos os ingredientes e etapas e registra no histórico local', () => {
  act(() => root.render(<CatalogoAlimentacaoFuncional />));
  click(button('Ver receita completa'));
  for (const ingredient of RECEITAS_FUNCIONAIS[0].ingredients) expect(container.textContent).toContain(ingredient);
  for (const step of RECEITAS_FUNCIONAIS[0].instructions) expect(container.textContent).toContain(step);
  const registerButton = button('Registrar receita escolhida');
  act(() => {
    registerButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    registerButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  const history = JSON.parse(localStorage.getItem('nutriscan_history'));
  expect(history).toHaveLength(1);
  expect(history[0].recipeId).toBe(RECEITAS_FUNCIONAIS[0].id);
  expect(history[0].protein).toBe(RECEITAS_FUNCIONAIS[0].nutrition.protein);
  expect(button('Receita registrada hoje').disabled).toBe(true);
});

test('repetir o mesmo registo de receita na mesma semana e dia é idempotente', () => {
  const meal = { id: 'recipe-duplicate-test', name: 'Refeição de teste', nutrition: { calories: 120, protein: 6, carbs: 10, fat: 4 } };
  const context = { recipe: meal, weekNumber: 2, weekId: 's2-intestino' };
  const first = registerRecipeMeal(context);
  const beforeRetry = JSON.parse(localStorage.getItem('nutriscan_today'));
  const repeated = registerRecipeMeal(context);

  expect(repeated).toEqual(first);
  expect(JSON.parse(localStorage.getItem('nutriscan_history'))).toHaveLength(1);
  const today = JSON.parse(localStorage.getItem('nutriscan_today'));
  expect(today.meals).toHaveLength(1);
  expect(today.calories).toBe(beforeRetry.calories);
  expect(today.protein).toBe(beforeRetry.protein);
});

test('favoritos sem seleção mostram mensagem correta e limpar restaura catálogo', () => {
  act(() => root.render(<CatalogoAlimentacaoFuncional />));
  click(container.querySelector('[data-testid="filter-favorites"]'));
  expect(container.textContent).toContain('Nenhuma receita corresponde à combinação de filtros');
  click(button('Limpar filtros'));
  expect(container.textContent).toContain('593 receitas encontradas');
});
