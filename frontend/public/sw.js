/* Atualização e notificações do ReprogrAme-se. */
const RELEASE = '2026.12.19.freemium5';
const RELEASE_QUERY = '_rp_release';
const OLD_APP_CACHE = /^(?:menopausa-|reprograme-|static-v1$|dynamic-v1$)/;
const APP_CACHE_PATH = /^(?:\/$|\/index\.html$|\/offline\.html$|\/static\/|\/semana-\d+(?:[/?._-]|$)|\/(?:weekly-storage|semana-navegacao)\.js$|\/nutricao-|\/(?:jejum-inteligente|meu-momento)(?:[/?]|$)|\/api\/(?:receitas|nutrition|planejamento|cora)(?:\/|$))/;

const APP_SHELL_PATH = /^(?:\/$|\/(?:login|registo|recuperar-palavra-passe|recuperar-senha|nova-senha|minha-conta|fluxo-4d|planos|nutricao|jejum-inteligente|meu-momento|glp1-seguranca|vendas|biblioteca|progresso|meu-ritmo|documentos-legais|excluir-conta)\/?$|\/(?:auth|pagamento)(?:\/|$)|\/semana-\d+(?:-[^/.]+)?\/?$|\/nutricao-(?:guiada|livre)(?:\/|$))/;
// Uso offline: shell + arquivos do app desta versão (receitas e planejamento ficam no aparelho).
const OFFLINE_CACHE = 'rp-offline-' + RELEASE;
const OFFLINE_ROUTE = /^(?:\/$|\/(?:fluxo-4d|planos|nutricao|biblioteca)\/?$|\/nutricao-(?:guiada|livre)(?:\/|$))/;
const RECIPE_IMAGE = /^\/(?:receitas(?:-[a-z0-9-]+)?|images\/receitas(?:-[a-z0-9-]+)?)\/[^?#]+\.(?:webp|png|jpe?g)$/i;
const OFFLINE_ASSET = /^(?:\/static\/|\/(?:receitas|branding|icons|images|img|fonts)\/|\/[^/]+\.(?:webp|png|jpe?g|svg|ico|woff2?|css)$)/;
const RELEASE_META = /<meta\s+name=["']?reprograme-release["']?\s+content=["']?([^"'\s/>]+)/i;

async function hasCurrentShell(response) {
  return response.ok && (await response.clone().text()).match(RELEASE_META)?.[1] === RELEASE;
}

function isAppCacheEntry(request) {
  const url = new URL(request.url);
  return url.origin === self.location.origin && APP_CACHE_PATH.test(url.pathname);
}

async function removeLegacyCaches() {
  for (const key of await caches.keys()) {
    if (key === OFFLINE_CACHE) continue;
    if (OLD_APP_CACHE.test(key) || key.startsWith('rp-offline-')) {
      await caches.delete(key);
      continue;
    }
    const cache = await caches.open(key);
    const entries = await cache.keys();
    const stale = entries.filter(isAppCacheEntry);
    await Promise.all(stale.map(request => cache.delete(request)));
  }
}

// Só assume o controle se o servidor já oferecer a mesma versão do HTML.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(new URL('/index.html', self.location.origin), { cache: 'no-store' });
    if (!(await hasCurrentShell(response))) throw new Error('HTML incompatível com o service worker');
    await precacheShell(response.clone());
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await removeLegacyCaches();
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const window of windows) {
      const url = new URL(window.url);
      if (window.frameType === 'nested' || url.origin !== self.location.origin || !APP_SHELL_PATH.test(url.pathname)) continue;
      url.searchParams.set(RELEASE_QUERY, RELEASE);
      // A requisição de navegação só pode terminar depois da ativação.
      window.navigate(url.href).catch(() => {});
    }
  })());
});

function neutralPage(reason = 'offline') {
  const title = reason === 'offline' ? 'Você está offline' : 'Versão ainda não confirmada';
  return new Response(
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ReprogrAme-se</title><main><h1>' + title + '</h1><p>Conecte-se e recarregue a página para consultar o catálogo atualizado.</p><p>Seus registros locais foram preservados.</p></main></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}

async function precacheShell(shellResponse) {
  try {
    const cache = await caches.open(OFFLINE_CACHE);
    await cache.put('/index.html', shellResponse);
    const manifest = await (await fetch('/asset-manifest.json', { cache: 'no-store' })).json();
    const files = [...new Set([...(manifest.entrypoints || []).map(f => '/' + f.replace(/^\//, '')), '/manifest.json', '/reprograme-tokens.css', '/branding/reprograme-logo.svg'])];
    await Promise.all(files.map(f => fetch(f, { cache: 'no-store' }).then(r => r.ok && cache.put(f, r)).catch(() => {})));
  } catch { /* sem cache offline: o app continua funcionando online */ }
}

async function offlineShell(pathname) {
  if (!OFFLINE_ROUTE.test(pathname)) return null;
  const cached = await caches.match('/index.html', { cacheName: OFFLINE_CACHE });
  return cached && await hasCurrentShell(cached) ? cached : null;
}

const NAV_TIMEOUT_MS = 8000;
async function fetchNavigation(request) {
  const pathname = new URL(request.url).pathname;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NAV_TIMEOUT_MS);
  try {
    const response = await fetch(request, { cache: 'no-store', signal: ctrl.signal });
    if (!(await hasCurrentShell(response))) {
      // Outra versão publicada: pede atualização. Servidor fora do ar (5xx) ou Wi-Fi sem internet (página de terceiros): usa a cópia instalada.
      const other = response.ok && RELEASE_META.test(await response.clone().text());
      return other ? neutralPage('version') : ((await offlineShell(pathname)) || neutralPage(response.ok ? 'version' : undefined));
    }
    caches.open(OFFLINE_CACHE).then(cache => cache.put('/index.html', response.clone())).catch(() => {});
    return response;
  } catch {
    return (await offlineShell(pathname)) || neutralPage();
  } finally {
    clearTimeout(timer);
  }
}

async function cachedAsset(request, event) {
  const cache = await caches.open(OFFLINE_CACHE);
  const pathname = new URL(request.url).pathname;
  const hit = await cache.match(request);
  if (hit && (pathname.startsWith('/static/') || RECIPE_IMAGE.test(pathname))) return hit; // imagens públicas: cache da versão atual
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic' && (!RECIPE_IMAGE.test(pathname) || /^image\/(?:webp|png|jpeg)(?:;|$)/i.test(response.headers.get('content-type') || ''))) {
      event.waitUntil(cache.put(request, response.clone()).catch(() => {})); // não aguarda a gravação antes de exibir
    }
    return response;
  } catch {
    return hit || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' && APP_SHELL_PATH.test(url.pathname)) {
    event.respondWith(fetchNavigation(request));
  } else if (url.pathname.startsWith('/api/') || /^\/semana-\d+-.*\.(?:html|js|css)$/.test(url.pathname) || url.pathname.endsWith('.html') || url.pathname === '/release.json' || ['/weekly-storage.js', '/semana-navegacao.js'].includes(url.pathname)) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
  } else if (request.mode !== 'navigate' && (OFFLINE_ASSET.test(url.pathname) || RECIPE_IMAGE.test(url.pathname))) {
    event.respondWith(cachedAsset(request, event));
  }
});

// Receber Push Notifications
self.addEventListener('push', (event) => {
  console.log('Push recebido:', event);
  
  let data = {
    title: 'Método 4R',
    body: 'Hora do seu ritual!',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    data: { url: '/' }
  };
  
  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }
  
  const options = {
    body: data.body,
    icon: data.icon || '/icons/icon-192x192.png',
    badge: data.badge || '/icons/icon-192x192.png',
    vibrate: [200, 100, 200],
    tag: 'metabolismo-ritual',
    renotify: true,
    requireInteraction: true,
    data: data.data,
    actions: [
      { action: 'open', title: 'Abrir App' },
      { action: 'dismiss', title: 'Fechar' }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Clique na notificação
self.addEventListener('notificationclick', (event) => {
  console.log('Notificação clicada:', event.action);
  
  event.notification.close();
  
  if (event.action === 'dismiss') {
    return;
  }
  
  let urlToOpen = self.location.origin + '/';
  try {
    const candidate = new URL(event.notification.data?.url || '/', self.location.origin);
    if (candidate.origin === self.location.origin) urlToOpen = candidate.href;
  } catch {}
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Se já tem uma janela aberta, focar nela
        for (const client of clientList) {
          if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
            return client.focus();
          }
        }
        // Se não, abrir nova janela
        if (self.clients.openWindow) {
          return self.clients.openWindow(urlToOpen);
        }
      })
  );
});

// Fechar notificação
self.addEventListener('notificationclose', (event) => {
  console.log('Notificação fechada');
});
