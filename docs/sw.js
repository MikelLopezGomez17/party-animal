// Guarda el juego en el dispositivo para que abra rápido y sin mezclar versiones. No decide cuándo actualizar:
// eso lo hace app.js, que pregunta antes. Aquí solo se sirve la versión que esté activa.
const META = 'pa-meta';
let ver;   // versión activa (undefined = aún sin mirar, 0 = ninguna guardada)
async function activa() {
  if (ver === undefined) { const r = await (await caches.open(META)).match('activa'); ver = r ? (await r.json()).v : 0; }
  return ver;
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('message', (e) => { if (e.data === 'nueva') ver = undefined; });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), base = new URL('./', self.location).href;
  if (e.request.method !== 'GET' || !u.href.startsWith(base)) return;
  let path = u.pathname.slice(new URL(base).pathname.length) || 'index.html';
  if (path === 'version.json' || path === 'sw.js' || path.endsWith('.apk') || u.searchParams.has('red')) return;   // siempre de internet
  if (e.request.mode === 'navigate') ver = undefined;
  e.respondWith((async () => {
    const v = await activa();
    if (v) { const r = await (await caches.open('pa-v' + v)).match(path); if (r) return r; }
    // La web (web/) no se guarda: si al abrirla no hay internet, se abre el juego, que sí está
    try { return await fetch(e.request); } catch (x) { if (v && e.request.mode === 'navigate' && path.startsWith('web/')) return Response.redirect(base + 'index.html'); throw x; }
  })());
});
