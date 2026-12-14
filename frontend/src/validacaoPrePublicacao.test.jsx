import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { TextEncoder, TextDecoder } from 'util';
import MealCard from './components/MealCard';
import GLP1TrackingPage, { GLP1SummaryCard } from './components/GLP1Tracking';

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
const { MemoryRouter, Route, Routes, useLocation } = require('react-router-dom');
const NutricaoGuiadaSemanal = require('./pages/NutricaoGuiadaSemanal').default;

let host;
let root;
const initialFetch = global.fetch;
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  Element.prototype.scrollIntoView = jest.fn();
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  global.fetch = initialFetch;
  localStorage.clear();
  host.remove();
});
const render = element => act(() => root.render(element));
const click = element => act(() => element.click());
const button = part => [...host.querySelectorAll('button')].find(node => node.textContent.includes(part) || node.getAttribute('aria-label')?.includes(part));
const fireTouch = (surface, type, x) => {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, type === 'touchstart' ? 'touches' : 'changedTouches', { value: [{ clientX: x, clientY: 120 }] });
  act(() => surface.dispatchEvent(event));
};

const meal = { principal: 'Suco Verde', receitaId: '1', substituicoes: [{ nome: 'Smoothie de frutas vermelhas', receitaId: '2' }, { nome: 'Vitamina de banana com aveia', receitaId: '3' }] };
function renderMeal(onSelectOption = jest.fn()) {
  const getReceita = id => ({ '1': 'Suco Verde', '2': 'Smoothie de frutas vermelhas', '3': 'Vitamina de banana com aveia' }[id] ? { nome: { '1': 'Suco Verde', '2': 'Smoothie de frutas vermelhas', '3': 'Vitamina de banana com aveia' }[id], imagem: '', ingredients: [] } : undefined);
  render(<MealCard mealKey="cafe" refeicao={meal} isExpanded onToggle={jest.fn()} onSelectRecipe={jest.fn()} getReceita={getReceita} selectedOptionId="1" onSelectOption={onSelectOption} />);
  return host.querySelector('[data-testid="expanded-content-cafe"]');
}
test('MealCard avança por gesto e registra a escolha', () => {
  const choose = jest.fn();
  const surface = renderMeal(choose);
  expect(host.textContent).toContain('1 de 3 opções');
  fireTouch(surface, 'touchstart', 260);
  fireTouch(surface, 'touchend', 140);
  expect(host.textContent).toContain('2 de 3 opções');
  click(button('Escolher Smoothie de frutas vermelhas'));
  expect(choose).toHaveBeenCalledWith('2');
});
test('MealCard volta por gesto e indica o limite nos botões', () => {
  const surface = renderMeal();
  fireTouch(surface, 'touchstart', 260);
  fireTouch(surface, 'touchend', 140);
  fireTouch(surface, 'touchstart', 140);
  fireTouch(surface, 'touchend', 260);
  expect(host.textContent).toContain('1 de 3 opções');
  expect(button('Anterior').disabled).toBe(true);
  expect(button('Próxima').disabled).toBe(false);
});
test('MealCard avança sem gesto por botão', () => {
  const surface = renderMeal();
  click(button('Próxima'));
  expect(host.textContent).toContain('2 de 3 opções');
  expect(surface.getAttribute('data-testid')).toBe('expanded-content-cafe');
});
test('GLP1 só habilita a ativação quando o consentimento foi marcado', async () => {
  localStorage.setItem('menopausa_token', 'test-token');
  global.fetch = jest.fn().mockResolvedValue({ ok:true, json:async () => ({ health_consent:{accepted:false}, glp1_tracking_enabled:false, application_weekday:null }) });
  await act(async () => root.render(<GLP1TrackingPage />));
  expect(host.textContent).toContain('Privacidade e consentimento');
  const accept = button('Aceitar e ativar acompanhamento');
  expect(accept.disabled).toBe(true);
  click(host.querySelector('[type="checkbox"]'));
  expect(accept.disabled).toBe(false);
  expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/glp1/preferences/me'), expect.objectContaining({ headers:expect.objectContaining({Authorization:'Bearer test-token'}) }));
});
test('GLP1 abre o resumo sem expor peso se falta consentimento', async () => {
  const open = jest.fn();
  global.fetch = jest.fn().mockResolvedValue({ok:true,json:async () => ({enabled:false,health_consent:false,initial_weight:null,current_weight:null,initial_bmi:null,total_lost:null,last_application:null,next_application:null})});
  await act(async () => root.render(<GLP1SummaryCard onOpen={open} />));
  expect(host.textContent).toContain('Os dados só são salvos após o seu consentimento explícito.');
  click(button('Conhecer'));
  expect(open).toHaveBeenCalledTimes(1);
  expect(host.textContent).not.toContain('Peso inicial');
});
function Destination() {
  const location = useLocation();
  return <span data-testid="destination">{location.pathname}{location.search}</span>;
}
test('a Nutrição Guiada volta para a mesma semana na escolha da alimentação', () => {
  render(<MemoryRouter initialEntries={['/nutricao-guiada/1']}><Routes>
    <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
    <Route path="/nutricao-livre/:week" element={<Destination />} />
  </Routes></MemoryRouter>);
  click(button('Voltar à escolha da alimentação'));
  expect(host.querySelector('[data-testid="destination"]').textContent).toBe('/nutricao-livre/1?view=strategy');
});
