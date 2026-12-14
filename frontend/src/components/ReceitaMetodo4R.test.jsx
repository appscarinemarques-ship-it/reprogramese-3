import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import ReceitaMetodo4R from './ReceitaMetodo4R';

let container;
let root;

beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const recipe = {
  name: 'Omelete de espinafre',
  ingredients: ['2 ovos', '1 xícara de espinafre'],
  instructions: ['Misture e cozinhe.'],
  prepTime: 10,
  tips: ['Prepare a porção na hora de servir.'],
  faq: [{ question: 'Posso trocar o espinafre?', answer: 'Sim, use outra folha disponível.' }],
};

test('mantém perguntas e dicas fechadas até o clique', () => {
  act(() => root.render(<ReceitaMetodo4R receita={recipe} semanaId="s3-estresse" />));

  const faqButton = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Posso trocar'));
  const tipsButton = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Dicas e substituições'));

  expect(faqButton.getAttribute('aria-expanded')).toBe('false');
  expect(tipsButton.getAttribute('aria-expanded')).toBe('false');
  expect(container.textContent).not.toContain('Sim, use outra folha disponível.');
  expect(container.textContent).not.toContain('Prepare a porção na hora de servir.');

  act(() => faqButton.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(faqButton.getAttribute('aria-expanded')).toBe('true');
  expect(container.textContent).toContain('Sim, use outra folha disponível.');

  act(() => tipsButton.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(tipsButton.getAttribute('aria-expanded')).toBe('true');
  expect(container.textContent).toContain('Prepare a porção na hora de servir.');
});

test('não renderiza textos editoriais genéricos nem substituição sem troca real', () => {
  const genericRecipe = {
    name: 'Sopa de tomate',
    ingredients: ['Tomate', 'Manjericão'],
    instructions: ['Cozinhe o tomate.'],
    tips: [
      'Tempo e dificuldade são estimativas editoriais. Quantidades ausentes na fonte permanecem sem medida.',
      'Refrigere sobras em até 2 horas, a até 4 °C, e consuma em até 3 dias.'
    ],
    substitutions: ['Use tomates sem açúcar adicionado e pouco azeite; sirva com manjericão fresco.'],
    faq: [
      { question: 'Como saber que esta receita está pronta?', answer: 'Observe a textura.' },
      { question: 'Como adaptar a receita com segurança?', answer: 'Faça uma mudança por vez, preserve as proporções indicadas.' }
    ]
  };

  act(() => root.render(<ReceitaMetodo4R receita={genericRecipe} />));
  expect(container.textContent).not.toContain('Tempo e dificuldade são estimativas editoriais');
  expect(container.textContent).not.toContain('Refrigere sobras em até 2 horas');
  expect(container.textContent).not.toContain('Use tomates sem açúcar adicionado');
  expect(container.textContent).not.toContain('Perguntas nutricionais');
  expect(container.textContent).not.toContain('Como adaptar a receita com segurança?');
});

test('mantém a troca específica e retira a troca de ingrediente ausente e o texto genérico', () => {
  const edited = {
    name: 'Sopa de lentilha',
    ingredients: ['1 xícara de lentilha cozida', '2 cenouras'],
    instructions: ['Cozinhe os legumes e junte a lentilha.'],
    substitutions: [
      'Troca conservadora: substitua a lentilha por outro ingrediente de função culinária semelhante.',
      'Troque o creme de leite por iogurte.',
      'Troque a lentilha por grão-de-bico cozido.',
    ],
  };
  act(() => root.render(<ReceitaMetodo4R receita={edited} onlyTips />));
  const tips = container.querySelector('button');
  act(() => tips.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect([...container.querySelectorAll('li')].map(item => item.textContent))
    .toEqual(['Troque a lentilha por grão-de-bico cozido.']);

  act(() => root.render(<ReceitaMetodo4R receita={{ ...edited, substitutions: edited.substitutions.slice(0, 2) }} onlyTips />));
  expect(container.firstChild).toBeNull();
});
