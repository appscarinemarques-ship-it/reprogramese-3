import { startReleaseGate } from './releaseGate';

const version = '2026.12.01.3-hml';
const state = () => document.documentElement.dataset.releaseState;
const flush = async () => { for (let i = 0; i < 6; i += 1) await Promise.resolve(); };
const confirmed = () => Promise.resolve({ ok: true, json: async () => ({ version }) });
let stop;
let meta;
let online;
const originalFetch = global.fetch;

beforeEach(() => {
  jest.useFakeTimers();
  online = true;
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
  meta = document.head.appendChild(document.createElement('meta'));
  meta.name = 'reprograme-release';
  meta.content = version;
  document.documentElement.dataset.releaseState = 'checking';
  global.fetch = jest.fn(confirmed);
});
afterEach(() => {
  stop?.();
  stop = null;
  delete navigator.onLine;
  delete document.documentElement.dataset.releaseState;
  meta.remove();
  global.fetch = originalFetch;
  jest.useRealTimers();
});

test('confirma a versão pela rede e bloqueia aba aberta ao ficar offline', async () => {
  stop = startReleaseGate();
  await flush();
  expect(state()).toBe('ready');
  expect(fetch).toHaveBeenCalledWith('/release.json', expect.objectContaining({ cache: 'no-store' }));

  online = false;
  window.dispatchEvent(new Event('offline'));
  expect(state()).toBe('blocked');
  online = true;
  window.dispatchEvent(new Event('online'));
  expect(state()).toBe('blocked');
  await flush();
  expect(state()).toBe('ready');
});

test('uma verificação atrasada não reabre conteúdo depois de desconectar', async () => {
  let complete;
  fetch.mockImplementationOnce(() => new Promise(resolve => { complete = resolve; }));
  stop = startReleaseGate();
  online = false;
  window.dispatchEvent(new Event('offline'));

  complete(await confirmed());
  await flush();
  expect(state()).toBe('blocked');
});

test('retorno pelo histórico exige nova confirmação', async () => {
  stop = startReleaseGate();
  await flush();
  expect(state()).toBe('ready');
  window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
  expect(state()).toBe('blocked');

  fetch.mockRejectedValueOnce(new Error('sem resposta'));
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  await flush();
  expect(state()).toBe('blocked');

  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  await flush();
  expect(state()).toBe('ready');
});

test('versão divergente mantém o conteúdo bloqueado', async () => {
  fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ version: 'versão anterior' }) });
  stop = startReleaseGate();
  await flush();
  expect(state()).toBe('blocked');
});

test('rechecagem periódica fecha uma aba que perdeu acesso ao servidor', async () => {
  stop = startReleaseGate();
  await flush();
  expect(state()).toBe('ready');

  fetch.mockRejectedValueOnce(new Error('servidor inacessível'));
  jest.advanceTimersByTime(30_000);
  await flush();
  expect(state()).toBe('blocked');
});
