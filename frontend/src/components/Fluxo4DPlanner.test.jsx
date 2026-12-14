import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Fluxo4DPlanner from './Fluxo4DPlanner';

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

const renderPlanner = (onOpenWeek = jest.fn()) => {
  act(() => root.render(<Fluxo4DPlanner onOpenWeek={onOpenWeek} />));
  return onOpenWeek;
};

const click = (element) => {
  act(() => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
};

const phaseCard = (phase) => container.querySelector(`[data-testid="phase-card-${phase}"]`);
const weekButton = (week) => container.querySelector(`[data-testid="abrir-semana-${week}"]`);
const startButton = () => container.querySelector('[data-testid="explore-phase-btn"]');

test('navega pelas quatro fases e exibe exatamente as três semanas correspondentes', () => {
  const expected = {
    1: { name: 'Desinflamar', weeks: [1, 2, 3] },
    2: { name: 'Reequilibrar', weeks: [4, 5, 6] },
    3: { name: 'Fortalecer', weeks: [7, 8, 9] },
    4: { name: 'Sustentar', weeks: [10, 11, 12] },
  };

  renderPlanner();

  for (const [phase, data] of Object.entries(expected)) {
    click(phaseCard(phase));

    expect(container.querySelector('#selected-phase-title').textContent).toBe(data.name);
    expect(container.querySelectorAll('[data-testid^="abrir-semana-"]')).toHaveLength(3);
    expect(data.weeks.map((week) => Boolean(weekButton(week)))).toEqual([true, true, true]);
    const inactiveWeeks = Object.values(expected)
      .flatMap(({ weeks }) => weeks)
      .filter((week) => !data.weeks.includes(week));
    expect(inactiveWeeks.every((week) => !weekButton(week))).toBe(true);
    expect(container.querySelector(`[data-testid="phase-card-${phase}"]`).getAttribute('aria-pressed')).toBe('true');
  }
});

test('cada semana abre sua rota correspondente e cada fase começa na semana correta', () => {
  const onOpenWeek = renderPlanner();
  const expected = {
    1: { weeks: [1, 2, 3], first: 1 },
    2: { weeks: [4, 5, 6], first: 4 },
    3: { weeks: [7, 8, 9], first: 7 },
    4: { weeks: [10, 11, 12], first: 10 },
  };

  for (const [phase, data] of Object.entries(expected)) {
    click(phaseCard(phase));

    for (const week of data.weeks) {
      click(weekButton(week));
      expect(onOpenWeek).toHaveBeenLastCalledWith(week);
    }

    click(startButton());
    expect(onOpenWeek).toHaveBeenLastCalledWith(data.first);
  }

  expect(onOpenWeek).toHaveBeenCalledTimes(16);
});

test('a Fase 4 comunica o início da autonomia alimentar nas Semanas 10 a 12', () => {
  renderPlanner();
  click(phaseCard(4));

  expect(container.textContent).toContain('Autonomia em prática');
  expect(container.textContent).toContain('Nas Semanas 10–12, a alimentação guiada deixa de ser obrigatória.');
  expect(container.textContent).toContain('Comer fora e imprevistos');
  expect(container.textContent).toContain('Persistência e retomada');
  expect(container.textContent).toContain('Autonomia e identidade');
  expect(container.textContent).not.toContain('Acelerar');
  expect(container.textContent).not.toContain('8 semanas');
});

test.each(['', '0', '5', 'NaN', 'fase-inexistente'])('usa a Fase 1 quando o estado salvo é inválido: %s', (savedPhase) => {
  localStorage.setItem('fluxo4d_current_phase', savedPhase);
  act(() => root.render(<Fluxo4DPlanner onOpenWeek={jest.fn()} />));

  expect(container.querySelector('#selected-phase-title').textContent).toBe('Desinflamar');
  expect(container.querySelector('[data-testid="abrir-semana-1"]')).toBeTruthy();
  expect(localStorage.getItem('fluxo4d_current_phase')).toBe('1');
});

test('persiste a fase selecionada e a restaura em uma nova montagem', () => {
  renderPlanner();
  click(phaseCard(3));
  expect(localStorage.getItem('fluxo4d_current_phase')).toBe('3');

  act(() => root.render(<Fluxo4DPlanner key="remount" onOpenWeek={jest.fn()} />));

  expect(container.querySelector('#selected-phase-title').textContent).toBe('Fortalecer');
  expect(container.querySelector('[data-testid="abrir-semana-7"]')).toBeTruthy();
});

test('permite renderizar e clicar sem callback de abertura de semana', () => {
  act(() => root.render(<Fluxo4DPlanner />));

  expect(() => {
    click(weekButton(1));
    click(startButton());
  }).not.toThrow();
});
