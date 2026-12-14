// A preferência explícita vence o sistema. A troca de tema não recarrega o formulário.
(function syncWeekAppearance() {
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const sync = () => {
    let preference = 'system';
    try { preference = localStorage.getItem('reprograme-theme') || 'system'; } catch { /* armazenamento opcional */ }
    if (preference === 'light' || preference === 'dark') root.dataset.theme = preference;
    else delete root.dataset.theme;
    root.dataset.rpResolvedTheme = preference === 'dark' || (preference !== 'light' && media.matches) ? 'dark' : 'light';
  };
  sync();
  window.addEventListener('storage', event => { if (event.key === 'reprograme-theme' || event.key === null) sync(); });
  media.addEventListener('change', sync);
})();

// The same links work from the original HTML pages and inside the app.
document.addEventListener('click', event => {
  const link = event.target.closest?.('a[data-journey-action]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.stopImmediatePropagation();
  if (new URLSearchParams(window.location.search).get('consulta') === '1' && ['daily', 'closing'].includes(link.dataset.journeyAction)) { event.preventDefault(); return; }
  if (window.parent === window) return;

  event.preventDefault();
  window.parent.postMessage({
    type: 'reprograme:week-navigation',
    action: link.dataset.journeyAction
  }, window.location.origin);
}, true);

window.addEventListener('message', event => {
  if (event.origin !== window.location.origin || event.source !== window.parent) return;
  if (event.data?.type !== 'reprograme:week-progress') return;
  const link = document.querySelector('a[data-next-week]');
  if (link) {
    const verb = event.data.complete && (!event.data.nextRoute || event.data.nextRoute.endsWith('visao=diaria')) ? 'Ir para a Semana ' : 'Consultar a Semana ';
    link.textContent = verb + link.dataset.nextWeek;
    if (typeof event.data.nextRoute === 'string' && /^\/semana-\d+\?conteudos=1&visao=(diaria|semana)$/.test(event.data.nextRoute)) link.setAttribute('href', event.data.nextRoute);
  }
});

// Abre e mostra o dia pedido em #dia-N (N de 1 a 7), usado pelo botão "Abrir atividade do Dia N".
(function focusRequestedDay() {
  const match = /^#dia-([1-7])$/.exec(window.location.hash);
  if (!match) return;
  const index = Number(match[1]) - 1;
  let attempts = 0;
  const tryFocus = () => {
    const el = document.querySelector('details[data-day="' + index + '"]')
      || document.querySelector('[data-day="' + index + '"]')
      || document.getElementById('lesson-' + index)
      || document.getElementById('lesson' + index);
    if (!el) { if (++attempts < 40) setTimeout(tryFocus, 100); return; }
    if (el.tagName === 'DETAILS') el.open = true;
    el.scrollIntoView({ block: 'start' });
    const summary = el.querySelector('summary');
    if (summary) summary.focus({ preventScroll: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tryFocus); else tryFocus();
})();

// Consultation is read-only. Keep text, details, media and navigation links
// available, without offering controls that could pretend to save progress.
if (new URLSearchParams(window.location.search).get('consulta') === '1') {
  const disableControls = () => {
    document.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)').forEach(el => { el.disabled = true; });
    document.querySelectorAll('a[data-journey-action="closing"], a[data-journey-action="daily"]').forEach(el => { if (!el.hidden) el.hidden = true; });
  };
  const start = () => {
    disableControls();
    new MutationObserver(disableControls).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  document.addEventListener('submit', event => { event.preventDefault(); event.stopImmediatePropagation(); }, true);
  document.addEventListener('click', event => {
    if (event.target.closest?.('a[data-journey-action="closing"], a[data-journey-action="daily"]')) { event.preventDefault(); event.stopImmediatePropagation(); }
  }, true);
}
