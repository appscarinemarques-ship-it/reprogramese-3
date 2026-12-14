// Shared with editorialProgress.js. Only the authenticated app embeds these pages.
window.weeklyStorage = (() => {
  const owner = localStorage.getItem('menopausa_user_id');
  const consultation = new URLSearchParams(window.location.search).get('consulta') === '1';
  function writable() { if (consultation) throw new Error('Consulta: registros disponíveis na sua semana atual.'); }
  function scoped(key) {
    if (!owner || window.parent === window || owner !== localStorage.getItem('menopausa_user_id') ||
        !localStorage.getItem('menopausa_token')) throw new Error('Abra a semana pelo aplicativo.');
    return 'rp:v2:' + encodeURIComponent(owner) + ':' + key;
  }
  return {
    getItem(key) { return localStorage.getItem(scoped(key)); },
    setItem(key, value) { writable(); localStorage.setItem(scoped(key), value); },
    removeItem(key) { writable(); localStorage.removeItem(scoped(key)); }
  };
})();
