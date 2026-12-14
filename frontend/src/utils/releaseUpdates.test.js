import { startReleaseUpdates } from './releaseUpdates';

let registration;

beforeEach(() => {
  registration = { update: jest.fn().mockResolvedValue(undefined) };
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration: jest.fn(), register: jest.fn().mockResolvedValue(registration) },
  });
});

afterEach(() => {
  delete navigator.serviceWorker;
});

test('usa o endereço já registrado para atualizar instalações legadas', async () => {
  navigator.serviceWorker.getRegistration.mockResolvedValue({
    active: { scriptURL: 'http://localhost/service-worker.js' },
  });

  await startReleaseUpdates();

  expect(navigator.serviceWorker.register).toHaveBeenCalledWith('/service-worker.js', {
    scope: '/', updateViaCache: 'none',
  });
});

test('registra a versão no endereço atual em um perfil novo', async () => {
  navigator.serviceWorker.getRegistration.mockResolvedValue(undefined);

  await startReleaseUpdates();

  expect(navigator.serviceWorker.register).toHaveBeenCalledWith('/sw.js', {
    scope: '/', updateViaCache: 'none',
  });
});
