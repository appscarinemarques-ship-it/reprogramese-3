import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import CelebracaoDaFase from './CelebracaoDaFase';

test('celebra cada marco em sequência e não repete ao voltar à tela', () => {
  localStorage.clear();
  const openPlan = jest.fn();
  const content = count => <CelebracaoDaFase
    completedWeeks={Array.from({length: count}, (_, i) => i + 1)}
    nome="Ana" onContinuity={openPlan} />;
  const view = render(content(2));
  expect(screen.queryByTestId('celebracao-fase')).toBeNull();
  for (const [count, name] of [[3, 'Desinflamar'], [6, 'Reequilibrar'], [9, 'Fortalecer'], [12, 'Sustentar']]) {
    view.rerender(content(count));
    expect(screen.getByText(name + ' · Fase concluída')).toBeTruthy();
    expect(screen.getByText('Parabéns, Ana!')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', {name: count === 12 ? 'Ver meu plano de continuidade' : 'Continuar'}));
    expect(screen.queryByTestId('celebracao-fase')).toBeNull();
  }
  expect(openPlan).toHaveBeenCalledTimes(1);
  view.unmount();
  render(content(12));
  expect(screen.queryByTestId('celebracao-fase')).toBeNull();
  localStorage.clear();
});
