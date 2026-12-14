import React from 'react';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import GLP1TrackingPage, { GLP1SummaryCard } from './GLP1Tracking';

const response = (body) => ({ ok: true, json: async () => body });
const originalFetch = global.fetch;

afterEach(() => {
  cleanup();
  global.fetch = originalFetch;
  localStorage.clear();
});

test('a página exige consentimento explícito antes de activar o acompanhamento', async () => {
  localStorage.setItem('menopausa_token', 'test-token');
  global.fetch = jest.fn().mockResolvedValue(response({
    health_consent: { accepted: false },
    glp1_tracking_enabled: false,
    application_weekday: null,
  }));

  render(<GLP1TrackingPage />);
  expect(await screen.findByText('Privacidade e consentimento')).toBeInTheDocument();
  const acceptButton = screen.getByRole('button', { name: /Aceitar e ativar acompanhamento/i });
  expect(acceptButton).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(acceptButton).toBeEnabled();
  expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/api/glp1/preferences/me'), expect.objectContaining({
    headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
  }));
});

test('o cartão do dashboard abre o resumo opcional sem revelar dados sem consentimento', async () => {
  global.fetch = jest.fn().mockResolvedValue(response({
    enabled: false,
    health_consent: false,
    initial_weight: null,
    current_weight: null,
    initial_bmi: null,
    total_lost: null,
    last_application: null,
    next_application: null,
  }));
  const onOpen = jest.fn();
  render(<GLP1SummaryCard onOpen={onOpen} />);
  expect(await screen.findByText('Os dados só são salvos após o seu consentimento explícito.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Conhecer/i }));
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/Peso inicial/)).not.toBeInTheDocument();
});
