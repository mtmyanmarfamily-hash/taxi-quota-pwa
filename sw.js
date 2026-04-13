const CACHE = 'tq-v1';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(ASSETS.map(a => c.add(a)))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(c => c || fetch(e.request).then(r => {
      if (r && r.status === 200) {
        caches.open(CACHE).then(cache => cache.put(e.request, r.clone()));
      }
      return r;
    }).catch(() => caches.match('./index.html')))
  );
});

self.pendingSchedules = [];

self.addEventListener('message', e => {
  if (e.data?.type === 'SCHEDULE') self.pendingSchedules = e.data.schedules || [];
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window'}).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return clients.openWindow('./');
  }));
});

function checkAlarms() {
  if (!self.pendingSchedules.length) return;
  const h = new Date().getHours(), m = new Date().getMinutes();
  self.pendingSchedules.forEach(a => {
    if (a.hour === h && m < 10) {
      self.registration.showNotification(a.title, {
        body: a.body, icon: './icon-192.png', badge: './icon-192.png',
        tag: a.tag || 'tq', renotify: true, data: {url: './'}
      });
    }
  });
}
setInterval(checkAlarms, 10 * 60 * 1000);
