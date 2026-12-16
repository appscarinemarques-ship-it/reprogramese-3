const RECHECK_MS = 30_000;
const VERIFY_TIMEOUT_MS = 5_000;

export function startReleaseGate() {
  const shellVersion = document.querySelector('meta[name="reprograme-release"]')?.content;
  let pending;
  const setState = state => { document.documentElement.dataset.releaseState = state; };

  const block = () => {
    pending?.abort();
    pending = undefined;
    setState('blocked');
  };

  const offlineOrBlocked = () => (navigator.serviceWorker?.controller ? 'offline' : 'blocked');

  const verify = async () => {
    if (shellVersion && !navigator.onLine && document.visibilityState !== 'hidden' && navigator.serviceWorker?.controller) {
      pending?.abort();
      pending = undefined;
      setState('offline'); // versão já instalada neste aparelho; receitas e planejamento ficam disponíveis
      return;
    }
    if (!shellVersion || !navigator.onLine || document.visibilityState === 'hidden') {
      block();
      return;
    }
    pending?.abort();
    const request = new AbortController();
    pending = request;
    const timeout = window.setTimeout(() => request.abort(), VERIFY_TIMEOUT_MS);
    try {
      const response = await fetch('/release.json', { cache: 'no-store', signal: request.signal });
      const current = response.ok ? await response.json().catch(() => null) : null;
      // Versão diferente confirmada pelo servidor: bloqueia. Sem resposta válida (servidor fora, Wi-Fi sem internet): modo offline se a versão estiver instalada.
      if (pending === request) setState(current?.version === shellVersion ? 'ready' : (current?.version ? 'blocked' : offlineOrBlocked()));
    } catch {
      if (pending === request) setState(offlineOrBlocked());
    } finally {
      window.clearTimeout(timeout);
      if (pending === request) pending = undefined;
    }
  };

  const visibilityChanged = () => {
    if (document.visibilityState === 'hidden') block();
    else void verify();
  };
  window.addEventListener('offline', verify);
  window.addEventListener('online', verify);
  window.addEventListener('pagehide', block);
  window.addEventListener('pageshow', verify);
  document.addEventListener('visibilitychange', visibilityChanged);
  const timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') void verify();
  }, RECHECK_MS);
  void verify();

  return () => {
    block();
    window.clearInterval(timer);
    window.removeEventListener('offline', verify);
    window.removeEventListener('online', verify);
    window.removeEventListener('pagehide', block);
    window.removeEventListener('pageshow', verify);
    document.removeEventListener('visibilitychange', visibilityChanged);
  };
}
