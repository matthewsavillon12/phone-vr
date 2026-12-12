// Offline cache for Phone AR. Upload next to ar.html. Open the page once with internet, then once more.
const V = 'vrcache-1';
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const PRE = ['./', 'ar.html', 'game.html', 'index.html',
  MP + '/vision_bundle.mjs', MP + '/wasm/vision_wasm_internal.js', MP + '/wasm/vision_wasm_internal.wasm',
  MP + '/wasm/vision_wasm_nosimd_internal.js', MP + '/wasm/vision_wasm_nosimd_internal.wasm', MODEL];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => Promise.all(PRE.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keyOf = u => { const x = new URL(u); return x.origin + x.pathname; };   // ignore ?v=17 and similar
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {                       // our pages: newest if online, saved copy if offline
    e.respondWith((async () => {
      const c = await caches.open(V);
      try { const n = await fetch(r); if (n.ok) c.put(keyOf(r.url), n.clone()); return n; }
      catch (err) { const m = await c.match(keyOf(r.url)); if (m) return m; throw err; }
    })());
  } else if (u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'storage.googleapis.com') {   // hand tracking files
    e.respondWith((async () => {
      const c = await caches.open(V), m = await c.match(keyOf(r.url));
      if (m) return m;
      const n = await fetch(r); if (n.ok) c.put(keyOf(r.url), n.clone()); return n;
    })());
  }
});
