// Běží na pozadí a stará se, aby se hra otevřela i bez internetu. Označení verze a seznam souborů doplní sestavení.
const ZASOBA = 'kaplice-VERZE', SOUBORY = [/*SOUBORY*/];
const uloz = async () => {
  const c = await caches.open(ZASOBA);
  for (const s of SOUBORY) await c.add(s).catch(() => c.add(s));      // co se nepovede, zkusí ještě jednou
};
self.addEventListener('install', (e) => e.waitUntil(uloz().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => n.startsWith('kaplice-') && n !== ZASOBA).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Stránku zkoušíme nejdřív z internetu (nová verze), ostatní soubory z telefonu (rychlost).
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('./', { ignoreSearch: true, ignoreVary: true })));
  else e.respondWith(caches.match(e.request, { ignoreVary: true }).then((m) => m ?? fetch(e.request)));
});
