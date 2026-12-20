// Sincroniza entre aparelhos o diário NutriScan e o planejador semanal (chaves locais da conta).
// O armazenamento local continua sendo a fonte imediata (funciona offline); o servidor guarda a versão mais recente.
const API_URL = process.env.REACT_APP_BACKEND_URL || '';
const POLL_MS = 4000;
let timer = null;
let session = null;
const pulls = new Map();
const pushes = new Set();

export const syncable = (key, uid) => {
  const u = encodeURIComponent(uid);
  return key === `rp:v2:${u}:nutriscan_history` || key === `rp:v2:${u}:nutriscan_today` || key === `rp:v2:${u}:receitas_favoritas`
    || key === `rp:v2:${u}:ponto_de_partida_v1` || key === `rp:v2:${u}:ultima_fase_celebrada_v1` || key === `rp:v2:${u}:cora_intro_v2`
    || key === `receitas_favoritas:profile:${u}`
    || (key.startsWith(`reprograme:nutricao-guiada:v1:${uid}:semana-`) && /:semana-\d{1,2}$/.test(key))
    || /^reprograme:planejamento-[a-z-]{1,30}:\d{1,2}:profile:/.test(key) && key.endsWith(`:profile:${u}`)
    || (/^rp-audio-v1:[a-f0-9]{32}:[a-z0-9-]{1,40}$/.test(key) && key.startsWith(`rp-audio-v1:${localStorage.getItem(`rp-audio-scope:${uid}`)}:`))
    || key === `shopping_list_v7:${uid}` || (key.startsWith(`shopping_list_v7:${uid}:week:`) && /:week:\d{1,2}$/.test(key));
};
const hash = s => { if (s == null) return 'null'; let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ':' + s.length; };
const metaKey = uid => `rp:sync-meta:${uid}`;
const readMeta = uid => { try { return JSON.parse(localStorage.getItem(metaKey(uid)) || '{}') || {}; } catch { return {}; } };
const writeMeta = (uid, meta) => { try { localStorage.setItem(metaKey(uid), JSON.stringify(meta)); } catch {} };
const localKeys = uid => { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && syncable(k, uid)) out.push(k); } return out; };

async function call(method, token, body, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`${API_URL}/api/sync/state`, { method, signal: ctrl.signal, keepalive: method === 'PUT' && !!body && JSON.stringify(body).length < 60000, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error('sync ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

const mergeById = (a, b) => {
  try {
    const x = JSON.parse(a || '[]'), y = JSON.parse(b || '[]');
    if (!Array.isArray(x) || !Array.isArray(y)) return null;
    const seen = new Set(); const out = [];
    for (const e of [...x, ...y]) { const id = e?.id ?? JSON.stringify(e); if (seen.has(id)) continue; seen.add(id); out.push(e); }
    out.sort((p, q) => String(q?.timestamp || q?.date || '').localeCompare(String(p?.timestamp || p?.date || '')));
    return JSON.stringify(out);
  } catch { return null; }
};

// Baixa a versão do servidor e aplica no aparelho o que for mais recente. Chamado no login, antes do painel abrir.
export async function pullAccountState(uid, token) {
  if (!uid || !token || !navigator.onLine) return false;
  const key = JSON.stringify([uid, token]);
  if (pulls.has(key)) return pulls.get(key);
  const task = pullAccountStateOnce(uid, token);
  pulls.set(key, task);
  try { return await task; } finally { if (pulls.get(key) === task) pulls.delete(key); }
}

async function pullAccountStateOnce(uid, token) {
  try {
    const { items = [] } = await call('GET', token, null, 4000);
    const meta = readMeta(uid);
    let changed = false;
    for (const item of items) {
      if (!syncable(item.key, uid)) continue;
      const local = meta[item.key];
      const localValue = localStorage.getItem(item.key);
      if (item.key.endsWith(":ultima_fase_celebrada_v1")) {
        const highest = Math.max(Number(localValue)||0, Number(item.value)||0);
        if (![3,6,9,12].includes(highest)) continue;
        const value = String(highest);
        if (localValue !== value) { localStorage.setItem(item.key,value); changed = true; }
        meta[item.key] = {h:hash(value),t:item.t,sent:value===item.value};
        continue;
      }
      if (local && local.t >= item.t && local.sent) continue;
      if (localValue === item.value) { meta[item.key] = { h: hash(item.value), t: item.t, sent: true }; continue; }
      const dirty = local ? local.h !== hash(localValue) || !local.sent : localValue != null;
      if (dirty) {
        // Diário: junta as refeições dos dois aparelhos (por id) em vez de descartar um lado.
        if (item.key.endsWith(':nutriscan_history')) {
          const merged = mergeById(localValue, item.value);
          if (merged != null) { localStorage.setItem(item.key, merged); meta[item.key] = { h: hash(merged), t: Date.now() }; changed = true; }
        }
        continue; // demais chaves: a edição local pendente é enviada e passa a ser a mais recente
      }
      if (item.value == null) localStorage.removeItem(item.key); else localStorage.setItem(item.key, item.value);
      meta[item.key] = { h: hash(item.value), t: item.t, sent: true };
      changed = true;
    }
    writeMeta(uid, meta);
    if (changed) window.dispatchEvent(new CustomEvent('rp:account-sync-pulled'));
    return changed;
  } catch { return false; }
}

async function pushChanges() {
  if (!session || !navigator.onLine || localStorage.getItem('menopausa_user_id') !== session.uid) return;
  const current = session;
  const { uid, token } = current;
  const key = JSON.stringify([uid, token]);
  if (pushes.has(key)) return;
  pushes.add(key);
  try { await pushChangesOnce(current); } finally { pushes.delete(key); }
}

async function pushChangesOnce(current) {
  const { uid, token } = current;
  const meta = readMeta(uid);
  const keys = new Set([...localKeys(uid), ...Object.keys(meta)]);
  const items = [];
  for (const key of keys) {
    if (!syncable(key, uid)) continue;
    const value = localStorage.getItem(key);
    if (key.endsWith(":ultima_fase_celebrada_v1") && !["3","6","9","12"].includes(value)) continue;
    const h = hash(value);
    if (meta[key]?.h === h && meta[key]?.sent) continue;
    if (value != null && value.length > 2_000_000) continue;
    const t = meta[key]?.h === h ? meta[key].t : Date.now();
    items.push({ key, value, t });
    meta[key] = { h, t };
  }
  if (!items.length) return;
  writeMeta(uid, meta);
  try {
    for (let i = 0; i < items.length; i += 50) {
      if (session !== current || localStorage.getItem('menopausa_user_id') !== uid) return;
      await call('PUT', token, { items: items.slice(i, i + 50) });
    }
    if (session !== current || localStorage.getItem('menopausa_user_id') !== uid) return;
    const after = readMeta(uid);
    for (const it of items) if (after[it.key]?.t === it.t) after[it.key].sent = true;
    writeMeta(uid, after);
  } catch { /* fica pendente; tenta de novo no próximo ciclo */ }
}

const onVisibility = () => {
  if (document.visibilityState === 'hidden') void pushChanges();
  else if (session) void pullAccountState(session.uid, session.token); // traz o que foi feito em outro aparelho
};

export function startAccountSync(uid, token) {
  stopAccountSync();
  if (!uid || !token) return;
  session = { uid, token };
  let ticks = 0;
  timer = window.setInterval(() => {
    void pushChanges();
    // ~30 s: traz o que foi feito em outro aparelho aberto ao mesmo tempo (só com sessão válida, página visível e online)
    if (++ticks % 8 === 0 && session && document.visibilityState === 'visible' && navigator.onLine
        && localStorage.getItem('menopausa_user_id') === session.uid) void pullAccountState(session.uid, session.token);
  }, POLL_MS);
  window.addEventListener('online', pushChanges);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', pushChanges);
  void pushChanges();
}

export function stopAccountSync() {
  if (timer) window.clearInterval(timer);
  timer = null;
  session = null;
  window.removeEventListener('online', pushChanges);
  document.removeEventListener('visibilitychange', onVisibility);
  window.removeEventListener('pagehide', pushChanges);
}
