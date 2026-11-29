// Only cache static public assets; private API responses and dashboard content are never cached.
const STATIC_CACHE = 'khaled-static-v1';
self.addEventListener('install', e => { e.waitUntil(caches.open(STATIC_CACHE).then(c=>c.addAll(['/icon.svg','/manifest.webmanifest']))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e => {
  const req=e.request; const url=new URL(req.url);
  if(req.method!=='GET' || url.origin!==self.location.origin || url.pathname.startsWith('/api/') || !['/icon.svg','/manifest.webmanifest'].includes(url.pathname)) return;
  e.respondWith(caches.match(req).then(x=>x||fetch(req)));
});
