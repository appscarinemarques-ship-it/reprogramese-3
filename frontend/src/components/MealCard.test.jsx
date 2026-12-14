import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import MealCard from './MealCard';

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

describe('MealCard — seletor estilo Tinder', () => {
  const refeicao = {
    principal: 'Suco Verde',
    receitaId: '1',
    substituicoes: [
      { nome: 'Smoothie de frutas vermelhas', receitaId: '2', beneficio: 'Antioxidante' },
      { nome: 'Vitamina de banana com aveia', receitaId: '3', beneficio: 'Energia sustentada' },
    ],
  };

  const getReceita = id => ({
    '1': { nome: 'Suco Verde', imagem: '', tempo: '5 min', porcoes: '1–2', ingredients: ['Limão'] },
    '2': { nome: 'Smoothie de frutas vermelhas', imagem: '', tempo: '6 min', porcoes: '1–2', ingredients: ['Frutas vermelhas'] },
    '3': { nome: 'Vitamina de banana com aveia', imagem: '', tempo: '8 min', porcoes: '1–2', ingredients: ['Banana', 'Aveia'] },
  }[String(id)]);

  function renderCard(overrides = {}) {
    return render(
      <MealCard
        mealKey="cafe"
        refeicao={refeicao}
        isExpanded
        onToggle={jest.fn()}
        onSelectRecipe={jest.fn()}
        getReceita={getReceita}
        selectedOptionId="1"
        onSelectOption={overrides.onSelectOption || jest.fn()}
      />,
    );
  }

  test('avança por swipe para a próxima receita e permite confirmar a escolha', () => {
    const onSelectOption = jest.fn();
    renderCard({ onSelectOption });
    const surface = screen.getByTestId('expanded-content-cafe');

    expect(screen.getByText('1 de 3 opções')).toBeInTheDocument();
    expect(within(surface).getByText('Suco Verde', { selector: 'p' })).toBeInTheDocument();

    fireEvent.touchStart(surface, { touches: [{ clientX: 260, clientY: 120 }] });
    fireEvent.touchEnd(surface, { changedTouches: [{ clientX: 140, clientY: 124 }] });

    expect(screen.getByText('2 de 3 opções')).toBeInTheDocument();
    expect(within(surface).getAllByText('Smoothie de frutas vermelhas', { selector: 'p' }).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Escolher Smoothie de frutas vermelhas' }));
    expect(onSelectOption).toHaveBeenCalledWith('2');
  });

  test('swipe para a direita volta uma opção e os botões permanecem disponíveis', () => {
    renderCard();
    const surface = screen.getByTestId('expanded-content-cafe');

    fireEvent.touchStart(surface, { touches: [{ clientX: 260, clientY: 120 }] });
    fireEvent.touchEnd(surface, { changedTouches: [{ clientX: 150, clientY: 120 }] });
    expect(screen.getByText('2 de 3 opções')).toBeInTheDocument();

    fireEvent.touchStart(surface, { touches: [{ clientX: 150, clientY: 120 }] });
    fireEvent.touchEnd(surface, { changedTouches: [{ clientX: 270, clientY: 120 }] });
    expect(screen.getByText('1 de 3 opções')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: '← Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próxima →' })).toBeEnabled();
  });

  test('oferece controles acessíveis para navegar sem gesto', () => {
    renderCard();
    const surface = screen.getByTestId('expanded-content-cafe');
    const next = within(surface).getByRole('button', { name: 'Próxima →' });

    fireEvent.click(next);
    expect(screen.getByText('2 de 3 opções')).toBeInTheDocument();
    expect(surface).toHaveAttribute('data-testid', 'expanded-content-cafe');
  });
});
