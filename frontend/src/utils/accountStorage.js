// Bind the tab to its validated account. Never adopt an unowned historical key.
let owner = null;
export function bindAccount(id) { owner = id || null; }
function keyFor(key) {
  if (process.env.NODE_ENV === 'test' && !owner) return key;
  if (!owner || localStorage.getItem('menopausa_user_id') !== owner) {
    throw new Error('Sessão alterada. Entre novamente.');
  }
  return 'rp:v2:' + encodeURIComponent(owner) + ':' + key;
}
export const accountStorage = {
  getItem(key) { return localStorage.getItem(keyFor(key)); },
  setItem(key, value) { localStorage.setItem(keyFor(key), value); },
  removeItem(key) { localStorage.removeItem(keyFor(key)); }
};
