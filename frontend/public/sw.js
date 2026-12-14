/* Atualização e notificações do ReprogrAme-se. */
const RELEASE = '2026.12.13.31-movimento';
const RELEASE_QUERY = '_rp_release';
const OLD_APP_CACHE = /^(?:menopausa-|reprograme-|static-v1$|dynamic-v1$)/;
const APP_CACHE_PATH = /^(?:\/$|\/index\.html$|\/offline\.html$|\/static\/|\/semana-\d+(?:[/?._-]|$)|\/(?:weekly-storage|semana-navegacao)\.js$|\/nutricao-|\/(?:jejum-inteligente|meu-momento)(?:[/?]|$)|\/api\/(?:receitas|planejamento|cora)(?:\/|$))/;

const APP_SHELL_PATH = /^(?:\/$|\/(?:login|registo|recuperar-palavra-passe|recuperar-senha|nova-senha|minha-conta|fluxo-4d|nutricao|jejum-inteligente|meu-momento|glp1-seguranca|vendas|biblioteca|progresso)\/?$|\/(?:auth|pagamento)(?:\/|$)|\/semana-\d+(?:-[^/.]+)?\/?$|\/nutricao-(?:guiada|livre)(?:\/|$))/;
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
    if (OLD_APP_CACHE.test(key)) {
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

async function fetchNavigation(request) {
  try {
    const response = await fetch(request, { cache: 'no-store' });
    return await hasCurrentShell(response) ? response : neutralPage('version');
  } catch {
    return neutralPage();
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
