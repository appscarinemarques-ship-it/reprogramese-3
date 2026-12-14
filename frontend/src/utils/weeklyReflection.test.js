import { readWeeklyReflection, saveWeeklyReflection } from './weeklyReflection';

beforeEach(() => localStorage.clear());

test('keeps editable reflections scoped to the exact week and profile', () => {
  expect(saveWeeklyReflection(9, { action: '  Combinar companhia  ', discovery: '  Ficou mais fácil ir. ' }, 'ana')).toBe(true);
  expect(readWeeklyReflection(9, 'ana')).toEqual({ action: 'Combinar companhia', discovery: 'Ficou mais fácil ir.' });
  expect(readWeeklyReflection(8, 'ana')).toBeNull();
  expect(readWeeklyReflection(9, 'guest')).toBeNull();
  expect(readWeeklyReflection(9, 'bia')).toBeNull();
  expect(saveWeeklyReflection(9, { action: 'Sair no horário combinado', discovery: '' }, 'ana')).toBe(true);
  expect(readWeeklyReflection(9, 'ana')).toEqual({ action: 'Sair no horário combinado', discovery: '' });
});

test('blocks blank actions and keeps the last week for the existing program closure', () => {
  expect(saveWeeklyReflection(4, { action: ' ', discovery: '' }, 'guest')).toBe(false);
  expect(saveWeeklyReflection(12, { action: 'Um novo plano', discovery: '' }, 'guest')).toBe(false);
  expect(readWeeklyReflection(4, 'guest')).toBeNull();
  expect(readWeeklyReflection(12, 'guest')).toBeNull();
});
