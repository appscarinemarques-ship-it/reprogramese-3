import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import Jornada12Semanas from './Jornada12Semanas';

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

const click = (element) => act(() => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));

test('os cartões e o botão de fase abrem o conteúdo educativo', () => {
  const onOpenWeek = jest.fn();

  act(() => root.render(
    <Jornada12Semanas onOpenWeek={onOpenWeek} />
  ));

  click([...container.querySelectorAll('button')].find(button => button.textContent.includes('Explorar esta fase')));
  expect(onOpenWeek).toHaveBeenCalledWith(1);

  click([...container.querySelectorAll('button')].find(button => button.textContent.includes('Semana 02')));
  expect(onOpenWeek).toHaveBeenLastCalledWith(2);
});

test('dashboard resume a microação do dia e permite registrar sintomas sem sair da jornada', () => {
  const onOpenWeek = jest.fn();

  act(() => root.render(
    <Jornada12Semanas view="inicio" onOpenWeek={onOpenWeek} userScope="test-user" />
  ));

  expect(container.textContent).toContain('Sono e ritmo');
  expect(container.textContent).toContain('Sua atividade de hoje');
  expect(container.textContent).toContain('Dia 1 de 7');
  expect(container.textContent).toContain('Como você está hoje?');

  const symptomButton = [...container.querySelectorAll('button')].find(button => button.textContent.includes('Registrar sintomas'));
  click(symptomButton);
  const option = [...container.querySelectorAll('button')].find(button => button.textContent === 'Cansaço');
  click(option);

  expect(container.textContent).toContain('Atualizar registro');
  expect(container.textContent).toContain('Cansaço');
  expect(onOpenWeek).not.toHaveBeenCalled();
});

test('o Método 4R distingue conclusão remota de plano pessoal disponível', () => {
  const onOpenContinuity = jest.fn(), onOpenWeek = jest.fn(), onBrowseRecipes = jest.fn();
  localStorage.setItem('reprograme_jornada_12_semanas_v1:guest', JSON.stringify({
    completedWeeks: Array.from({ length: 12 }, (_, index) => index + 1), currentWeek: 12,
  }));
  const props={view:'inicio',onOpenContinuity,onOpenWeek,onBrowseRecipes};
  act(() => root.render(<Jornada12Semanas {...props}/>));
  expect(container.textContent).toContain('Jornada concluída');
  expect(container.querySelector('[data-testid="inicio-continuidade"]').dataset.stage).toBe('history');
  click([...container.querySelectorAll('button')].find(button => button.textContent.includes('Consultar Semana 12')));
  expect(onOpenWeek).toHaveBeenCalledWith(12);
  expect(onOpenContinuity).not.toHaveBeenCalled();
  localStorage.setItem('reprograme.sustentar.s12.v1',JSON.stringify({completedOn:Array(7).fill(new Date().toLocaleDateString('sv-SE')),answers:{}}));
  act(() => window.dispatchEvent(new Event('focus')));
  expect(container.querySelector('[data-testid="inicio-continuidade"]').dataset.stage).toBe('undated');
  click([...container.querySelectorAll('button')].find(button => button.textContent.includes('Meu plano de continuidade')));
  expect(onOpenContinuity).toHaveBeenCalledTimes(1);
  click([...container.querySelectorAll('button')].find(button => button.textContent.includes('Alimentação Livre')));
  expect(onBrowseRecipes).toHaveBeenCalledWith(12);
  expect(container.querySelector('[data-testid="inicio-abrir-atividade"]')).toBeNull();
});

test('início mostra a atividade original personalizada e abre a mesma jornada diária', () => {
  const onOpenToday = jest.fn();
  const onOpenCora = jest.fn();
  const onOpenProgress = jest.fn();
  const onOpenLibrary = jest.fn();
  localStorage.setItem('rpa_s1', JSON.stringify({
    dn: Array(7).fill(false), completedOn: Array(7).fill(''),
    start: new Date().toLocaleDateString('sv-SE'), dailyOrder: [4,1,2,3,0,5,6],
  }));
  act(() => root.render(<Jornada12Semanas view="inicio" onOpenToday={onOpenToday} onOpenCora={onOpenCora} onOpenProgress={onOpenProgress} onOpenLibrary={onOpenLibrary} onOpenJourney={jest.fn()} />));
  expect(container.querySelector('[data-testid="inicio-atividade"]').textContent.toLowerCase()).toContain('sódio');
  click(container.querySelector('[data-testid="inicio-abrir-atividade"]'));
  expect(onOpenToday).toHaveBeenCalledWith(1);
  click([...container.querySelectorAll('button')].find(b => b.textContent.includes('Conversar com Cora')));
  expect(onOpenCora).toHaveBeenCalledTimes(1);
  click([...container.querySelectorAll('button')].find(b => b.textContent === 'Minha Biblioteca'));
  expect(onOpenLibrary).toHaveBeenCalledTimes(1);
  click([...container.querySelectorAll('button')].find(b => b.textContent === 'Meu Progresso'));
  expect(onOpenProgress).toHaveBeenCalledTimes(1);
});

test('reconhecimento usa apenas fases completas e preserva a atividade atual', () => {
  localStorage.setItem('reprograme_jornada_12_semanas_v1:guest', JSON.stringify({completedWeeks:[1,2,3,4,6,10,11,12], currentWeek:12}));
  act(() => root.render(<Jornada12Semanas view="inicio" onOpenToday={jest.fn()} onOpenJourney={jest.fn()} />));
  expect(container.querySelector('[data-testid="inicio-reconhecimento-fases"]').textContent).toContain('2 de 4 concluídas');
  expect(container.querySelector('[data-testid="reconhecimento-fase-1"]').textContent).toContain('Concluída');
  expect(container.querySelector('[data-testid="reconhecimento-fase-4"]').textContent).toContain('2 de 3 semanas');
  expect(container.querySelector('[data-testid="inicio-semana"]').textContent).toContain('Semana 5');
  expect(container.querySelector('[data-testid="inicio-titulo"]').textContent).not.toContain('Jornada concluída');
});

test('o reconhecimento de uma fase aparece no cartão existente, sem alterar o acesso às semanas', () => {
  localStorage.setItem('reprograme_jornada_12_semanas_v1:guest', JSON.stringify({completedWeeks:[1,2,3]}));
  const onOpenWeek=jest.fn();
  act(() => root.render(<Jornada12Semanas onOpenWeek={onOpenWeek} />));
  click([...container.querySelectorAll('button')].find(b => b.textContent.includes('Ver todas as 12 semanas')));
  expect(container.querySelector('[data-testid="fase-concluida-1"]')).not.toBeNull();
  expect(container.querySelector('[data-testid="fase-concluida-2"]')).toBeNull();
  click([...container.querySelectorAll('button')].find(b => b.textContent.includes('Semana 04')));
  expect(onOpenWeek).toHaveBeenCalledWith(4);
});
