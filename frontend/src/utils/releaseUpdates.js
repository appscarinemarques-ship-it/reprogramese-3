const ROOT_WORKER_PATHS = new Set(['/sw.js', '/service-worker.js']);

export async function startReleaseUpdates() {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration('/');
    const worker = registration?.active || registration?.waiting || registration?.installing;
    const currentPath = worker && new URL(worker.scriptURL).pathname;
    const script = ROOT_WORKER_PATHS.has(currentPath) ? currentPath : '/sw.js';
    const active = await navigator.serviceWorker.register(script, { scope: '/', updateViaCache: 'none' });

    const checkUpdate = () => active.update().catch(() => {});
    window.addEventListener('online', checkUpdate);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine) checkUpdate();
    });
  } catch (error) {
    console.warn('Não foi possível verificar a atualização do ReprogrAme-se.', error);
  }
}
