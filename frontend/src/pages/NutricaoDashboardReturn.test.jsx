import React from 'react';
import { TextEncoder, TextDecoder } from 'util';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
const { MemoryRouter, Route, Routes, useLocation } = require('react-router-dom');
const NutricaoGuiadaSemanal = require('./NutricaoGuiadaSemanal').default;

function Destination() {
  const location = useLocation();
  return <div data-testid="destination">{location.pathname}{location.search}</div>;
}

test('o retorno da nutrição guiada encaminha para a escolha da alimentação da mesma semana', () => {
  localStorage.clear();
  render(
    <MemoryRouter initialEntries={['/nutricao-guiada/1']}>
      <Routes>
        <Route path="/nutricao-guiada/:week" element={<NutricaoGuiadaSemanal />} />
        <Route path="/nutricao-livre/:week" element={<Destination />} />
      </Routes>
    </MemoryRouter>
  );

  fireEvent.click(screen.getByRole('button', { name: /Voltar à escolha da alimentação/i }));
  expect(screen.getByTestId('destination')).toHaveTextContent('/nutricao-livre/1?view=strategy');
});
