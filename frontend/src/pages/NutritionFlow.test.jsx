import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { TextEncoder, TextDecoder } from 'util';
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
const { MemoryRouter, Routes, Route } = require('react-router-dom');
const { useLocation, useNavigate } = require('react-router-dom');
const NutricaoLivreSemanal = require('./NutricaoLivreSemanal').default;
const NutricaoGuiadaSemanal = require('./NutricaoGuiadaSemanal').default;
const { buildShoppingList, migrateGuidedWeekState } = require('../utils/guidedRecipeSelection');
const { mergePlanningRecipes, shareText } = require('../utils/shoppingList');
const { CATALOGO_RECEITAS } = require('../data/CatalogoReceitas');
const { resolveRecipeId } = require('../data/RecipeAliases');
const { PLANO_SEMANA_1 } = require('../data/NutricaoGuiadaPlanos');
const { PLANO_SEMANA_2 } = require('../data/NutricaoGuiadaSemana2');
const { PLANO_SEMANA_3 } = require('../data/NutricaoGuiadaSemana3');
const { PLANO_SEMANA_4, PLANO_SEMANA_5, PLANO_SEMANA_6 } = require('../data/NutricaoGuiadaFase2');
const { PLANO_SEMANA_7, PLANO_SEMANA_8, PLANO_SEMANA_9 } = require('../data/NutricaoGuiadaFase3');
const { readNutritionScopedJson, writeNutritionScopedJson } = require('../utils/nutritionScopedStorage');

test('nutrição livre abre em escolher e registrar e mantém as áreas principais em todas as semanas', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const click = label => {
    const node = [...container.querySelectorAll('button')].find(button => button.textContent.includes(label));
    if (!node) throw new Error('Missing ' + label + ': ' + container.textContent.slice(0, 1500));
    act(() => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  };
  for (let week = 1; week <= 12; week++) {
    act(() => root.render(
      <MemoryRouter key={week} initialEntries={['/nutricao-livre/' + week]}>
        <Routes>
          <Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} />
          <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
        </Routes>
      </MemoryRouter>
    ));
    expect(container.textContent).toContain('Semana ' + week);
    expect(container.textContent).toContain('Minha semana');
    expect(container.textContent).not.toContain('Modo desta semana');
    expect([...container.querySelectorAll('button')].some(b => b.textContent.trim() === 'Nutrição Guiada')).toBe(false);
    expect(container.textContent).not.toContain('Nutrição Livre');
    if (week >= 10) {
      expect(container.textContent).toContain('Agora, suas escolhas ganham autonomia.');
    }
    expect(container.textContent).toContain(week === 1 ? 'Seu ponto de partida é o sono.' : 'Monte sua alimentação');
    click('Explorar receitas');
    expect(container.textContent).toContain('Alimentação');
    expect(container.querySelector('[data-testid="search-recipes"]')).toBeTruthy();
    const back = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Voltar à Nutrição Estratégica'));
    act(() => back.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container.textContent).toContain('Alimentação Livre');
    act(() => root.render(<MemoryRouter key={'scan'+week} initialEntries={['/nutricao-livre/'+week]}><Routes><Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal/>}/></Routes></MemoryRouter>));
    click('NutriScan');
    expect(container.querySelector('h1').textContent.trim()).toBe('NutriScan');
  }
  act(() => root.unmount());
  container.remove();
});

test('Nutrição Estratégica abre as opções Guiada e Livre e mantém o atalho de planejamento', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() => root.render(
    <MemoryRouter initialEntries={['/nutricao-livre/1']}>
      <Routes>
        <Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} />
        <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
      </Routes>
    </MemoryRouter>
  ));

  expect(container.textContent).toContain('Nutrição Estratégica');
  expect(container.textContent).not.toContain('Alimentação Guiada');
  expect(container.textContent).toContain('Meu planejamento');

  const openStrategy = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Nutrição Estratégica'));
  expect(openStrategy).toBeTruthy();
  act(() => openStrategy.dispatchEvent(new MouseEvent('click', { bubbles: true })));

  expect(container.textContent).toContain('Alimentação Guiada');
  expect(container.textContent).toContain('Alimentação Livre');
  expect(container.textContent).toContain('Sua alimentação acompanha sua jornada semanal no Método 4R.');
  expect(container.textContent).toContain('Suas escolhas, sua semana.');

  const guided = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Alimentação Guiada'));
  act(() => guided.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(container.textContent).toContain('Nutrição Guiada');
  expect(container.textContent).toContain('Semana 1');

  act(() => root.unmount());
  container.remove();
});


test('usabilidade: a usuária percorre estratégia, guiada, livre, favoritas, planejamento e semanas', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const favorite = CATALOGO_RECEITAS[0];
  localStorage.setItem('receitas_favoritas', JSON.stringify([favorite.id]));
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  function GuidedForTest() {
    const navigate = useNavigate();
    return <NutricaoGuiadaSemanal onBack={() => navigate('/nutricao-livre/1?view=strategy')} />;
  }
  act(() => root.render(
    <MemoryRouter initialEntries={['/nutricao-livre/1', '/nutricao-livre/1']} initialIndex={1}>
      <Routes>
        <Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} />
        <Route path="/nutricao-guiada/:week" element={<GuidedForTest />} />
      </Routes>
    </MemoryRouter>
  ));
  const click = label => {
    const node = [...container.querySelectorAll('button')].find(button => button.textContent.includes(label));
    expect(node).toBeTruthy();
    act(() => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  };

  click('Nutrição Estratégica');
  expect(container.textContent).toContain('Alimentação Guiada');
  click('Alimentação Guiada');
  expect(container.textContent).toContain('Nutrição Guiada');
  expect(container.textContent).toContain('Semana 1');
  click('Voltar à escolha da alimentação');
  // O retorno conserva a semana e devolve a usuária ao ponto de escolha.
  expect(container.textContent).toContain('Alimentação Guiada');
  expect(container.textContent).toContain('Alimentação Livre');
  click('Alimentação Livre');
  expect(container.textContent).toContain('Meu planejamento');
  const press = id => act(() => container.querySelector('[data-testid="'+id+'"]').click());
  press('mp-day-0');
  press('mp-pick-lunch');
  press('mp-tab-0');
  press('mp-recipe-'+favorite.id);
  expect(container.querySelector('[data-testid="mp-slot-lunch"]').textContent).toContain(favorite.name);
  expect(readNutritionScopedJson('reprograme:planejamento-livre:1', {}).lunch).toBe(String(favorite.id));
  click('Voltar à Nutrição Estratégica');
  expect(container.textContent).toContain('Alimentação Guiada');
  click('Alimentação Livre');
  press('mp-fill-week');
  expect(container.textContent).toContain('Lista atualizada.');
  const selector = container.querySelector('select[aria-label="Selecionar semana"]');
  act(() => { selector.value = '2'; selector.dispatchEvent(new Event('change', { bubbles: true })); });
  expect(container.textContent).toContain('Semana 2');
  expect(container.textContent).toContain('Meu planejamento');

  act(() => root.unmount());
  container.remove();
});

test('S10–S12 não abrem planos guiados e seguem directamente para alimentação livre', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  for (const week of [10, 11, 12]) {
    act(() => root.render(
      <MemoryRouter key={week} initialEntries={[`/nutricao-guiada/${week}`]}>
        <Routes>
          <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
          <Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} />
        </Routes>
      </MemoryRouter>
    ));
    expect(container.textContent).toContain(`Semana ${week}`);
    expect(container.textContent).not.toContain('Nutrição Guiada');
    expect(container.textContent).not.toContain('Alimentação Guiada');
    expect(container.textContent).toContain('Meu planejamento');
    expect(container.textContent).not.toContain('Alimentação Guiada');
    const returnToWeek = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Voltar à Nutrição Estratégica'));
    act(() => returnToWeek.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(container.textContent).toContain('Organize sua alimentação com autonomia');
  }

  act(() => root.unmount());
  container.remove();
});

test('a nutrição guiada não exibe referências à menopausa nem o painel Meu Progresso', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  for (const week of [1, 3, 6, 9]) {
    act(() => root.render(
      <MemoryRouter key={week} initialEntries={[`/nutricao-guiada/${week}`]}>
        <Routes>
          <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
        </Routes>
      </MemoryRouter>
    ));
    expect(container.textContent.toLowerCase()).not.toContain('menopausa');
    expect(container.textContent).not.toContain('Meu Progresso');
    expect([...container.querySelectorAll('button')].some(button => button.textContent.includes('Meu Progresso'))).toBe(false);
  }

  act(() => root.unmount());
  container.remove();
});

test('seleção de receitas é persistida e gera ingredientes sem duplicatas', () => {
  const weekPlan = {
    1: { refeicoes: { cafe: { principal: 'Suco Verde', receitaId: '1', substituicoes: [{ nome: 'Smoothie', receitaId: '2' }] } } },
    2: { refeicoes: { cafe: { principal: 'Suco Verde', receitaId: '1' } } },
  };
  const state = migrateGuidedWeekState({ selections: { '1:cafe': '2' } }, weekPlan);
  const list = buildShoppingList({
    weekPlan,
    selections: state.selections,
    recipesById: new Map([
      ['1', { name: 'Suco Verde', ingredients: ['Limão', 'Gengibre'] }],
      ['2', { name: 'Smoothie', ingredients: ['Banana', 'Limão'] }],
    ]),
  });
  expect(state.selections['1:cafe']).toBe('2');
  expect(list.escolhidos.map(item => item.nome)).toEqual(['Banana', 'Limão', 'Gengibre']);
});

test('Minha semana abre a semana correspondente no conteúdo educativo', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);

  function LocationProbe() {
    const location = useLocation();
    return <output data-testid="location">{location.pathname}{location.search}</output>;
  }

  act(() => root.render(
    <MemoryRouter initialEntries={['/nutricao-livre/7']}>
      <Routes>
        <Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} />
        <Route path="/semana-7" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>
  ));

  const button = [...container.querySelectorAll('button')].find(node => node.textContent.includes('Minha semana'));
  expect(button).toBeTruthy();
  act(() => button.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(container.querySelector('[data-testid="location"]').textContent).toBe('/semana-7?conteudos=1');

  act(() => root.unmount());
  container.remove();
});

test('planeamento adiciona ingredientes e mantém dados separados ao alternar S1 ⇄ S2', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(
    <MemoryRouter initialEntries={['/nutricao-livre/1']}>
      <Routes><Route path="/nutricao-livre/:week" element={<NutricaoLivreSemanal />} /></Routes>
    </MemoryRouter>
  ));

  const click = label => {
    const node = [...container.querySelectorAll('button')].find(button => button.textContent.includes(label));
    expect(node).toBeTruthy();
    act(() => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  };
  click('Nutrição Estratégica');
  click('Alimentação Livre');
  const get = id => container.querySelector('[data-testid="'+id+'"]');
  const press = id => act(() => get(id).click());
  function note(slot, value) {
    press('mp-day-0');
    press('mp-pick-'+slot);
    press('mp-tab-2');
    const input = get('mp-note-input');
    act(() => {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles:true }));
    });
    press('mp-note-save');
  }
  function week(n) {
    act(() => { get('mp-week-select').value = String(n); get('mp-week-select').dispatchEvent(new Event('change',{bubbles:true})); });
    press('mp-day-0');
  }
  press('mp-day-0');
  press('mp-fill-week');
  expect(JSON.parse(localStorage.getItem('shopping_list_v7:guest:week:1'))?.length).toBeGreaterThan(0);
  note('breakfast','Exclusivo S1');
  expect(readNutritionScopedJson('reprograme:planejamento-livre:1', {}).breakfast).toBe('Exclusivo S1');
  week(2);
  expect(container.textContent).not.toContain('Exclusivo S1');
  note('lunch','Exclusivo S2');
  week(1);
  expect(get('mp-slot-breakfast').textContent).toContain('Exclusivo S1');
  week(2);
  expect(get('mp-slot-lunch').textContent).toContain('Exclusivo S2');

  act(() => root.unmount());
  container.remove();
});

test('alterar receitas do planejamento substitui ingredientes antigos e mantém concluídos', () => {
  const existing = [
    { key: 'arroz|unidade', name: 'arroz', qty: 1, unit: 'unidade', category: 'Mercearia', checked: true, source: 'planejamento' },
    { key: 'banana|unidade', name: 'banana', qty: 1, unit: 'unidade', category: 'Hortifruti', checked: false },
  ];
  const next = mergePlanningRecipes(existing, [{ ingredients: ['2 tomates'] }]);
  expect(next.some(item => item.name === 'arroz')).toBe(false);
  expect(next.some(item => item.name === 'tomates')).toBe(true);
  expect(next.some(item => item.name === 'banana')).toBe(true);
  expect(shareText([{ ...next.find(item => item.name === 'tomates'), checked: true }])).toContain('✓');
});

test('cada ID usado nos planos Guiados S1–S9 resolve para receita existente no catálogo', () => {
  const plans = [PLANO_SEMANA_1, PLANO_SEMANA_2, PLANO_SEMANA_3, PLANO_SEMANA_4, PLANO_SEMANA_5, PLANO_SEMANA_6, PLANO_SEMANA_7, PLANO_SEMANA_8, PLANO_SEMANA_9];
  const catalogIds = new Set(CATALOGO_RECEITAS.map(recipe => String(recipe.id)));
  for (const plan of plans) {
    for (const day of Object.values(plan)) {
      for (const meal of Object.values(day.refeicoes || {})) {
        const ids = [meal.receitaId, ...(meal.substituicoes || []).map(item => item.receitaId)];
        for (const id of ids.filter(value => value !== undefined && value !== null)) {
          expect(catalogIds.has(resolveRecipeId(id))).toBe(true);
        }
      }
    }
  }
});

test('ID da receita da Semana 1 resolve a receita certa também para a lista de compras', () => {
  const refeicao = PLANO_SEMANA_1[1].refeicoes.cafe;
  const id = refeicao.receitaId;
  const recipe = CATALOGO_RECEITAS.find(item => String(item.id) === resolveRecipeId(id));
  expect(id).toBe('13');
  expect(recipe.name).toBe('Suco Verde com Frutas e Folhas');
  const list = buildShoppingList({
    weekPlan: { 1: { refeicoes: { cafe: refeicao } } },
    selections: { '1:cafe': id },
    recipesById: new Map(CATALOGO_RECEITAS.map(item => [String(item.id), item])),
  });
  expect(list.escolhidos.map(item => item.nome)).toContain(recipe.ingredients[0]);
  expect(list.pendentes).toEqual([]);
});

test('dados legados são preservados e alterações novas de nutrição ficam isoladas por perfil', () => {
  localStorage.clear();
  localStorage.setItem('receitas_favoritas', JSON.stringify(['legacy-recipe']));
  localStorage.setItem('menopausa_user_id', 'perfil-a');
  expect(readNutritionScopedJson('receitas_favoritas', [], 'perfil-a')).toEqual([]);
  writeNutritionScopedJson('receitas_favoritas', ['perfil-a-recipe'], 'perfil-a');
  localStorage.setItem('reprograme:planejamento-livre:1', JSON.stringify({ breakfast: 'Plano legado' }));
  expect(readNutritionScopedJson('reprograme:planejamento-livre:1', {}, 'perfil-a')).toEqual({});
  localStorage.setItem('menopausa_user_id', 'perfil-b');
  expect(readNutritionScopedJson('receitas_favoritas', [], 'perfil-b')).toEqual([]);
  expect(readNutritionScopedJson('reprograme:planejamento-livre:1', {}, 'perfil-b')).toEqual({});
  expect(JSON.parse(localStorage.getItem('receitas_favoritas'))).toEqual(['legacy-recipe']);
  expect(JSON.parse(localStorage.getItem('reprograme:planejamento-livre:1'))).toEqual({ breakfast: 'Plano legado' });
});

test('o registro do planejamento evita repetir uma refeição e preserva refeições distintas', () => {
  const { readNutriScanHistory, registerRecipeMeal } = require('../utils/nutriscanStorage');
  localStorage.clear();
  const recipe = CATALOGO_RECEITAS[0];
  const week = { weekNumber: 10, weekId: 's10' };
  const lunch = registerRecipeMeal({ ...week, recipe, mealSlot: 'lunch' });
  const repeated = registerRecipeMeal({ ...week, recipe, mealSlot: 'lunch' });
  const dinner = registerRecipeMeal({ ...week, recipe, mealSlot: 'dinner' });
  expect(repeated.id).toBe(lunch.id);
  expect(dinner.id).not.toBe(lunch.id);
  const meal = registerRecipeMeal({ ...week, recipe: { name: 'Arroz e legumes' }, mealSlot: 'snack' });
  expect(meal.nutritionIncomplete).toBe(true);
  expect(meal.calories).toBeNull();
  expect(readNutriScanHistory()).toHaveLength(3);
});
