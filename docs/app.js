// CoCo Party fuera de Claude: instalar como app y actualizar. Lo comparten la web, el iPhone (pantalla de inicio) y la
// app de Android (que guarda el juego dentro y expone PAApp). Dentro de Claude no hace nada.
//
// Al abrir el juego se mira version.json en internet. Si hay una versión nueva sale el aviso; al aceptar se descargan
// solo los archivos que cambian, se comprueba la huella de cada uno y solo entonces se cambia de versión y se recarga.
import { CASA, PLAY, APPLE } from './sitio.js';
const APP = window.PAApp || null, WEB = !window.claude && !APP && 'serviceWorker' in navigator && 'caches' in window && isSecureContext;
const $ = (id) => document.getElementById(id);
const raiz = APP ? CASA : new URL('./', location.href).href;
const META = 'pa-meta', nombreCache = (v) => 'pa-v' + v;
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const esAndroid = /Android/.test(navigator.userAgent);
const instalada = () => !!APP || navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches);

const pide = async (url, op) => { const r = await fetch(url, { cache: 'no-store', ...op }); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
// (con tope de tiempo: si la red se queda colgada no se espera para siempre y se puede volver a mirar)
const remota = async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12e3); let j; try { j = await (await pide(raiz + 'version.json?t=' + Date.now(), { signal: c.signal })).json(); } finally { clearTimeout(t); } if (!(j && Number.isInteger(j.v) && j.archivos)) throw new Error('version.json no vale'); return j; };
const huella = async (buf) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map((b) => b.toString(16).padStart(2, '0')).join('');
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', woff2: 'font/woff2', txt: 'text/plain' };

// Dónde se guarda el juego: en la caché del navegador o dentro de la app de Android
const almacen = APP ? {
  async local() { return (await fetch('./version.json')).json(); },
  async empieza(v) { APP.empieza(v); },
  async copia(v, _de, p) { return APP.copia(v, p); },
  async pon(v, p, buf) {
    const b = new Uint8Array(buf); let s = '';
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    if (!APP.pon(v, p, btoa(s))) throw new Error('No se ha podido guardar ' + p);
  },
  async activa(j) { await this.pon(j.v, 'version.json', new TextEncoder().encode(JSON.stringify(j))); if (!APP.activa(j.v)) throw new Error('No se ha podido activar'); },
  recarga() { APP.recarga(); },
} : {
  async local() { const r = await (await caches.open(META)).match('activa'); return r ? r.json() : null; },
  async empieza(v) { await caches.delete(nombreCache(v)); },
  async copia(v, de, p) { if (!de) return false; const r = await (await caches.open(nombreCache(de))).match(p); if (!r) return false; await (await caches.open(nombreCache(v))).put(p, r); return true; },
  async pon(v, p, buf) { await (await caches.open(nombreCache(v))).put(p, new Response(buf, { headers: { 'Content-Type': TIPO[p.split('.').pop()] || 'application/octet-stream' } })); },
  async activa(j) {
    await (await caches.open(META)).put('activa', new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } }));
    navigator.serviceWorker.controller?.postMessage('nueva');
    for (const k of await caches.keys()) if (/^pa-v\d+$/.test(k) && k !== nombreCache(j.v)) await caches.delete(k);
  },
  recarga() { location.reload(); },
};

async function descarga(j, local, avance) {
  const L = Object.entries(j.archivos), viejos = (local && local.archivos) || {};
  let hechos = 0;
  await almacen.empieza(j.v);
  const cola = [...L];
  const obrero = async () => {
    for (let q; (q = cola.shift());) {
      const [p, h] = q;
      if (!(viejos[p] === h && await almacen.copia(j.v, local.v, p))) {
        const buf = await (await pide(raiz + p + '?red=' + h.slice(0, 12))).arrayBuffer();
        if (await huella(buf) !== h) throw new Error('A medias');   // GitHub aún está repartiendo la versión nueva
        await almacen.pon(j.v, p, buf);
      }
      avance(++hechos / L.length);
    }
  };
  await Promise.all([obrero(), obrero(), obrero(), obrero()]);
  await almacen.activa(j);
}

// ---------- Aviso ----------
const css = document.createElement('style');
css.textContent = (self.PAz || String)(`
#pact{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:16px;background:rgba(29,27,58,.55);overflow:auto}
#pact .caja{width:min(430px,100%);padding:20px;display:flex;flex-direction:column;gap:12px;text-align:center;max-height:calc(100dvh - 32px);overflow:auto}#pact .caja>*{flex:none}
#pact h2{font-size:26px}#pact p{margin:0}
#pact ul,#pact ol{margin:0;padding:0 0 0 22px;text-align:left;font-size:13px;display:grid;gap:6px}#pact .caja>ul{flex:0 1 auto;min-height:72px;overflow:auto}
#pact .barra{height:20px;border:3px solid var(--ink);border-radius:12px;overflow:hidden;background:#fff}#pact .barra i{display:block;height:100%;width:0;background:var(--green);transition:width .2s}
#pact img{width:84px;height:84px;border-radius:20px;border:3px solid var(--ink);align-self:center}@media (max-height:520px){#pact img{display:none}#pact .caja{gap:8px;padding:14px 20px}}
#pver{margin:0;font-size:11px;font-weight:800;opacity:.75}`, 1);
const enInicio = () => $('home')?.classList.contains('on');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function caja(html) {
  $('pact')?.remove();
  const d = document.createElement('div'); d.id = 'pact'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="caja panel">${html}</div>`; document.body.appendChild(d);
  return d;
}
let ocupado = false, luego = 0;   // versión que se ha dejado para luego (hasta la próxima vez que se abra)
function avisa(j, local) {
  const notas = ((window.CCi && j.i18n && j.i18n[CCi.lang]) || j.notas || []).slice(0, 6).map((n) => `<li>${esc(n)}</li>`).join('');
  const d = caja(`<img src="./img/icon-192.png" alt=""><h2>¡Hay versión nueva!</h2><p>Tienes la ${esc(local.nombre)} y ya está la <b>${esc(j.nombre)}</b>.</p>${notas ? `<ul>${notas}</ul>` : ''}
    <p class="muted" id="pactt">Todos los que juguéis tenéis que llevar la misma versión.</p><div class="barra" hidden><i></i></div>
    <button class="btn green" id="pactsi">Actualizar</button><button class="btn small" id="pactno">Ahora no</button>`);
  $('pactno').onclick = () => { luego = j.v; d.remove(); };
  $('pactsi').onclick = async () => {
    if (ocupado) return;
    ocupado = true; $('pactsi').disabled = true; $('pactno').hidden = true; d.querySelector('.barra').hidden = false; $('pactt').textContent = 'Descargando… no cierres el juego';
    try {
      await descarga(j, local, (k) => { d.querySelector('.barra i').style.width = Math.round(k * 100) + '%'; });
      $('pactt').textContent = '¡Lista!'; almacen.recarga();
    } catch (e) {
      console.warn(e);
      $('pactt').textContent = e.message === 'A medias' ? 'La versión nueva se está terminando de subir. Prueba en unos minutos.' : 'No se ha podido descargar. Comprueba la conexión y vuelve a probar.';
      $('pactsi').disabled = false; $('pactsi').textContent = 'Reintentar'; $('pactno').hidden = false;
    }
    ocupado = false;
  };
}
// La app de Android en sí (no el juego) casi nunca cambia; si un día hace falta otra, se avisa con el enlace
function avisaApp() {
  const d = caja(`<img src="./img/icon-192.png" alt=""><h2>Hay una app nueva</h2><p>Esta vez hay que instalar la app de nuevo. Se instala encima de la que tienes y no pierdes nada.</p>
    <a class="btn green" href="${CASA}CoCoParty.apk">Descargar la app</a><button class="btn small" id="pactno">Ahora no</button>`);
  $('pactno').onclick = () => { luego = -1; d.remove(); };
}

// Para jugar sin internet hace falta la app de la 5.0, que lleva dentro lo que da el juego a los demás. Con la de antes todo sigue igual: se
// ofrece solo aquí, en Opciones, y se instala una vez
const sinCasa = () => !!APP && !window.PATienda && typeof APP.red !== 'function';
function ofreceCasa() {
  const d = caja(`<img src="./img/icon-192.png" alt=""><h2>Jugar sin internet</h2><p>Hace falta instalar la app nueva, una sola vez. Se pone encima de la que tienes y no pierdes nada.</p><p>Es imprescindible en la tablet que hace de pantalla. En los móviles es opcional: sin ella, entran desde el navegador.</p>
    <a class="btn green" href="${CASA}CoCoParty.apk">Descargar la app</a><button class="btn small" id="pactno">Ahora no</button>`);
  $('pactno').onclick = () => d.remove();
}

let mirando = false, mirado = 0;
// mano: lo ha pedido el jugador con «Buscar actualizaciones» (cuenta también la versión que dejó para luego). Dice qué ha pasado.
async function mira(mano = false) {
  if (ocupado) return 'ocupado';
  if (!mano && (mirando || $('pact') || !enInicio() || document.hidden)) return '';
  mirando = true; mirado = Date.now();
  let r = 'igual';
  try {
    const [j, local] = [await remota(), await almacen.local()];
    const vieja = APP && (j.app || 1) > APP.version();   // solo si el juego ya no puede funcionar en la app instalada (no se usa: lo nuevo que necesite otra app se ofrece aparte, sin obligar)
    // (si ya ha dicho que no a la app nueva, se le ofrece lo demás)
    if (ocupado) r = 'ocupado'; else if (vieja && (luego !== -1 || (mano && local && j.v <= local.v))) { r = 'nueva'; if (enInicio()) avisaApp(); } else if (!local) {
      // Primera vez en este navegador: se guarda el juego en segundo plano, sin molestar
      ocupado = true; try { await descarga(j, null, () => {}); } finally { ocupado = false; } pinta(j);
    } else if (j.v > local.v) { r = 'nueva'; if ((mano || luego !== j.v) && enInicio() && !$('pact')) avisa(j, local); }
  } catch (e) { console.warn('Sin comprobar versión:', e.message); r = 'red'; }
  mirando = false;
  return r;
}
const pinta = (l) => { if (l && $('pver')) { $('pver').hidden = false; $('pver').textContent = 'Versión ' + l.nombre; } };

// ---------- Buscar a mano (Opciones, abajo del todo) ----------
function botonBuscar() {
  const b = $('bUpd'); if (!b) return;
  let t = 0;
  const di = (tx, sub) => { b.innerHTML = `${tx}<span class="sub" role="status">${esc(sub)}</span>`; };
  const tengo = async () => (await almacen.local().catch(() => null))?.nombre;
  const normal = async () => { const v = await tengo(); di('Buscar actualizaciones', v ? 'Tienes la versión ' + v : 'Mira si hay una versión nueva'); };
  b.hidden = false; normal();
  b.addEventListener('click', async () => {
    clearTimeout(t); b.disabled = true; di('Buscando…', 'Un momento');
    const [r] = await Promise.all([mira(true), new Promise((s) => setTimeout(s, 600))]);
    b.disabled = false;
    if (r === 'igual') di('¡Estás al día!', `La ${await tengo()} es la última versión`);
    else if (r === 'red') di('No se ha podido comprobar', 'Mira la conexión y toca para probar otra vez');
    else if (r === 'ocupado') di('Espera un momento', 'El juego se está guardando en este aparato');
    else return normal();
    t = setTimeout(normal, 9000);
  });
}

// ---------- Instalar ----------
let invita = null;   // en Android y PC, el navegador ofrece instalar
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invita = e; botonApp(); });
function botonApp() {
  const b = $('bApp'); if (!b) return;
  if (sinCasa()) { b.hidden = false; b.innerHTML = 'Jugar sin internet<span class="sub">Con la app nueva: se instala una vez</span>'; b.onclick = ofreceCasa; return; }
  const T = esAndroid ? PLAY : esIOS ? APPLE : null;
  b.hidden = instalada() || !(esIOS || esAndroid || invita);
  if (b.hidden) return;
  if (T?.en) { b.innerHTML = 'Descargar la app<span class="sub">Gratis, en la tienda de tu móvil</span>'; b.onclick = () => { location.href = T.url; }; return; }
  b.innerHTML = esIOS ? 'Poner en mi iPhone<span class="sub">Como una app, con su icono</span>' : esAndroid ? 'Descargar la app<span class="sub">Para móviles y tablets Android</span>' : 'Instalar en este aparato<span class="sub">Como una app, con su icono</span>';
  b.onclick = async () => {
    if (esIOS) {
      const d = caja(`<img src="./img/icon-180.png" alt=""><h2>Poner en mi iPhone</h2><ol><li>Abre esta página en <b>Safari</b>.</li><li>Toca el botón <b>Compartir</b> (un cuadrado con una flecha hacia arriba).<br>¿No lo ves? Está en el menú que hay junto a la dirección.</li><li>Baja y toca <b>Añadir a pantalla de inicio</b>.<br>¿No sale? Toca «Editar acciones», al final de la lista.</li><li>Activa «Abrir como app web» y toca <b>Añadir</b>.</li><li>Abre el juego desde su icono.</li></ol><button class="btn green" id="pactno">Entendido</button>`);
      $('pactno').onclick = () => d.remove();
    } else if (esAndroid) location.href = './CoCoParty.apk';
    else if (invita) { invita.prompt(); await invita.userChoice.catch(() => {}); invita = null; botonApp(); }
  };
}

async function arranca() {
  document.head.appendChild(css);
  if (WEB) { try { await navigator.serviceWorker.register('./sw.js'); } catch (e) { console.warn(e); } navigator.storage?.persist?.().catch(() => {}); }
  if (APP && $('bHost')?.onclick) APP.listo();   // el juego ha arrancado (sus botones ya responden): la versión activa es buena
  botonApp(); botonBuscar();
  almacen.local().then(pinta).catch(() => {});
  mira();
  // También al volver a la app y, si se abrió en medio de una partida, cuando se llega al inicio
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - mirado > 60e3) mira(); });
  new MutationObserver(() => { if (enInicio() && (!mirado || Date.now() - mirado > 5 * 60e3)) mira(); }).observe($('home'), { attributes: true, attributeFilter: ['class'] });
}
if (APP || WEB) { if (document.readyState === 'complete') arranca(); else addEventListener('load', arranca, { once: true }); }
