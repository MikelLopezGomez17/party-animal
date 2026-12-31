// CoCo Party: la sala que une la tablet con los móviles.
// - Dentro de Claude se usa la sala de la página (capacidad «room»), como siempre.
// - Fuera de Claude (web propia, iPhone o app de Android) se usa la sala de este archivo:
//     · los aparatos se encuentran en la base de datos del juego (Firebase Realtime Database, Bélgica). Todo lo que pasa
//       por ella va cifrado con una clave larga al azar, distinta en cada sala, y se borra solo cuando cada uno se va;
//     · cada aparato tiene una identidad anónima (un número que da Firebase, sin nombre ni correo). Las reglas de la base
//       de datos solo le dejan escribir en su propio sitio, y así nadie puede hacerse pasar por otro;
//     · la clave de la sala solo se entrega a quien acierta el código de 5 letras y números, y se pueden probar 30 por hora;
//     · cuando se alcanzan entre sí (lo normal en la misma wifi) se abre además una conexión directa entre ellos
//       (WebRTC), mucho más rápida. Si esa vía duda o se corta, se sigue por la base de datos sin que se note.
//   En las apps, además, la sala se abre en la red de casa (red.js), que no necesita internet: es por donde se juega si se puede.
// La sala propia ofrece lo mismo que el juego usa de la de Claude: presence(), emit(), on(), onPeers(), onConnection() y leave().

import { DE_PANTALLA, Cable, sabeRed, buscaSitio } from './red.js';

export const NET = {
  // Dirección de la base de datos. No es un secreto: lo que se puede leer y escribir lo deciden sus reglas
  // (herramientas/reglas-firebase.json). Vacía = todavía no hay salas fuera de Claude.
  db: 'https://party-animal-23df5-default-rtdb.europe-west1.firebasedatabase.app',
  // Clave web de Firebase. No es un secreto (solo dice de qué proyecto se trata). Vacía = todavía no hay cuentas ni salas.
  key: 'AIzaSyD-o4eC2pL2-cS54Vkp1ozFBaLZgHfUKLQ',
  auth: 'https://identitytoolkit.googleapis.com/v1/',
  token: 'https://securetoken.googleapis.com/v1/token',
  // Separa nuestras salas de cualquier otra cosa que se guarde en la misma base de datos.
  ns: 'party-animal',
  // Solo sirven para que dos aparatos averigüen cómo verse (no pasa por ellos ningún dato del juego).
  stun: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
  rtc: true,
};

const G = globalThis;
const RTC = G.RTCPeerConnection || null;
const enc = new TextEncoder(), dec = new TextDecoder();
const now = () => performance.now();
const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('');
const fail = (code, message) => ({ code, message });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const KEY = /^[A-Za-z_][A-Za-z0-9_-]{0,31}$/, BADKEY = new Set(['__proto__', 'constructor', 'prototype']);
const okKey = (k) => typeof k === 'string' && KEY.test(k) && !BADKEY.has(k);

/** ¿Estamos fuera de Claude (web propia o app)? Se mira en el momento, no al cargar. */
export const ownNet = () => typeof (G.claude && G.claude.use) !== 'function';
/** ¿Hay salas con móviles? Dentro de Claude, siempre; fuera, cuando ya está puesta la base de datos. */
export const hasNet = () => !ownNet() || !!config().db || !!DE_PANTALLA || sabeRed();

function config() {
  const o = G.PA_NET && typeof G.PA_NET === 'object' ? G.PA_NET : {};
  const c = { ...NET, ...(G.PA_CUENTAS || {}), ...o };
  try { if (new URLSearchParams(location.search).get('rtc') === '0') c.rtc = false; } catch { /* */ }
  try { if (['0', 'false'].includes(localStorage.getItem('pa.rtc'))) c.rtc = false; } catch { /* */ }
  return c;
}

// ---------- Cifrado: lo que pasa por la base de datos no se puede leer sin el código de la sala ----------
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (t) => { const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; };
export async function makeBox(secret) {
  const subtle = G.crypto && G.crypto.subtle;
  if (!subtle) throw fail('unavailable', 'este navegador no deja cifrar (la página tiene que abrirse con https)');
  const h = new Uint8Array(await subtle.digest('SHA-256', enc.encode('pa-topic|' + secret)));
  const key = await subtle.importKey('raw', await subtle.digest('SHA-256', enc.encode('pa-key|' + secret)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    topic: hex(h.subarray(0, 10)),
    async seal(u8) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, u8));
      const o = new Uint8Array(12 + ct.length);
      o.set(iv, 0); o.set(ct, 12);
      return b64(o);
    },
    async open(t) {
      try { const u8 = unb64(t); return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: u8.subarray(0, 12) }, key, u8.subarray(12))); } catch { return null; }
    },
  };
}

// ---------- La identidad anónima de este aparato ----------
// Se pide una vez y se guarda aquí. No va unida a la cuenta de nadie: solo sirve para que las reglas sepan qué sitio es de quién.
const KA = 'pa.anon', leeA = () => { try { const v = JSON.parse(localStorage.getItem(KA)); return v && typeof v.uid === 'string' && typeof v.rt === 'string' ? v : null; } catch { return null; } };
let anon = leeA(), anonP = null, anonT = 0;
const anonOyen = new Set();
const ponA = (v) => { anon = v; try { localStorage.setItem(KA, JSON.stringify(v)); } catch { /* sin almacenamiento: vale hasta cerrar */ } };
async function anonPide(url, tipo, cuerpo) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': tipo }, body: cuerpo, signal: ac.signal, cache: 'no-store', referrerPolicy: 'strict-origin-when-cross-origin' }), j = await r.json().catch(() => null);
    return r.ok && j ? j : { mal: r.status >= 500 || r.status === 429 ? 'red' : String(j?.error?.message || r.status) };
  } catch { return { mal: 'red' }; } finally { clearTimeout(t); }
}
/** La identidad de este aparato, con un pase que valga al menos `dura` ms más: { uid, idt }. */
export function pasaporte(nuevo = false, dura = 5 * 60e3) {
  if (!nuevo && anon && anon.idt && anon.cad - Date.now() > dura && anon.cad - Date.now() < 2 * 3600e3) return Promise.resolve(anon);
  return anonP ||= (async () => {
    const c = config(), q = '?key=' + encodeURIComponent(c.key);
    if (anon) {
      const r = await anonPide(c.token + q, 'application/x-www-form-urlencoded', new URLSearchParams({ grant_type: 'refresh_token', refresh_token: anon.rt }).toString());
      if (!r.mal) ponA({ uid: r.user_id || anon.uid, rt: r.refresh_token || anon.rt, idt: r.id_token, cad: Date.now() + (Number(r.expires_in) || 3600) * 1000 });
      else if (r.mal === 'red') throw fail('upstream_error', 'sin conexión');
      else anon = null;   // esa identidad ya no existe: se pide otra
    }
    if (!anon) {
      const r = await anonPide(c.auth + 'accounts:signUp' + q, 'application/json', '{"returnSecureToken":true}');
      if (r.mal) { if (r.mal !== 'red') console.warn('Sala: no hay identidad anónima. ¿Está activado «Anónimo» en Firebase?', r.mal); throw fail('upstream_error', 'sin identidad'); }
      ponA({ uid: r.localId, rt: r.refreshToken, idt: r.idToken, cad: Date.now() + (Number(r.expiresIn) || 3600) * 1000 });
    }
    for (const f of anonOyen) f(anon.idt);
    return anon;
  })().finally(() => { anonP = null; });
}
// El pase dura una hora: se cambia 10 minutos antes de que caduque, para que la base de datos no corte en mitad de una partida
function renueva() {
  clearTimeout(anonT);
  if (!FB.n) return;
  const queda = anon && anon.idt ? anon.cad - Date.now() - 10 * 60e3 : 0;
  if (queda > 0) anonT = setTimeout(renueva, Math.min(queda + 1000, 3600e3));
  else pasaporte(false, 10 * 60e3).catch(() => {}).then(() => { anonT = setTimeout(renueva, 60e3); });
}
// Lo que la biblioteca de la base de datos espera del servicio de cuentas: de dónde sacar el pase y a quién avisar cuando cambia
const PASE = {
  getToken: (nuevo) => pasaporte(nuevo).then((a) => ({ accessToken: a.idt })),
  addAuthTokenListener: (f) => { anonOyen.add(f); if (anon && anon.idt) f(anon.idt); },
  removeAuthTokenListener: (f) => { anonOyen.delete(f); },
};

// ---------- Base de datos (Firebase) ----------
// La biblioteca oficial solo se carga al abrir una sala, y la conexión se cierra cuando ya no queda ninguna.
const FB = { p: null, db: null, m: null, url: '', n: 0, off: 0 };
function fbLoad(url) {
  if (!FB.p) {
    FB.p = Promise.all([import('./vendor/firebase-app.js'), import('./vendor/firebase-database.js')]).then(([a, m]) => {
      FB.m = m; FB.url = url;
      const app = a.initializeApp({ databaseURL: url }, 'party-animal');
      a._addComponent(app, { name: 'auth-internal', instanceFactory: () => PASE, type: 'PRIVATE', multipleInstances: false, serviceProps: {}, instantiationMode: 'LAZY', onInstanceCreated: null });
      m.forceWebSockets();   // la otra vía mete código en la página, y la protección del juego no lo deja
      FB.db = m.getDatabase(app, url);
    });
    FB.p.catch(() => { FB.p = null; });   // sin internet no se puede cargar: se probará otra vez
  }
  return FB.p;
}
// Cada aparato tiene en su sala un sitio propio con unos pocos huecos: escribe cada mensaje en el siguiente, pisando los
// viejos, así no se acumula nada. Los del otro lado reciben al momento solo lo que cambia. Al irse (o si se le corta la
// conexión), la base de datos borra su sitio.
const SLOTS = 10;
// Mientras alguien la usa, la conexión está abierta; al soltarla el último, se cierra un poco después
const usa = () => { clearTimeout(FB.off); if (FB.n++ === 0) { FB.m.goOnline(FB.db); renueva(); } };
const suelta = () => { if (--FB.n === 0) FB.off = setTimeout(() => { if (!FB.n) { clearTimeout(anonT); FB.m.goOffline(FB.db); } }, 4000); };

// ---------- El código de la sala ----------
// Cinco letras mayúsculas y números mezclados, con al menos uno de cada: casi 10 millones de códigos. No lleva vocales (así no
// sale ninguna palabra) ni lo que se confunde al leerlo de lejos: I, O, 0 y 1, y S, Z y B, que parecen un 5, un 2 y un 8.
const LETRAS = 'CDFGHJKLMNPQRTVWXY', SIGNOS = LETRAS + '23456789';
export const esCod = (c) => /^(?=.*\d)(?=.*[A-Z])[CDFGHJKLMNPQRTVWXY2-9]{5}$/.test(c || '');
export function nuevoCod() {
  for (;;) {
    const c = [...crypto.getRandomValues(new Uint8Array(40))].filter((x) => x < SIGNOS.length * 9).slice(0, 5).map((x) => SIGNOS[x % SIGNOS.length]).join('');
    if (esCod(c)) return c;
  }
}
/** Lo que se ha escrito, como código: en mayúsculas y con las letras que parecen números cambiadas por ellos. */
export const limpiaCod = (t) => String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/[SZB]/g, (c) => ({ S: '5', Z: '2', B: '8' })[c]).slice(0, 5);

//   cod/<código>  = { u: la pantalla que la ha abierto, k: la clave de la sala, t }   (solo lo lee quien lo ha escrito en int/)
//   int/<aparato> = { c: el último código probado, i: cuándo empezó a contar, n: cuántos lleva }
//   pas/<5 números> = { c: el código, u: quién lo ha hecho, t }: un pase de un solo uso que caduca en 3 minutos (ver daPase)
//   sala/<pantalla> = { cod, h: lo que manda la pantalla, c: { <móvil>: lo que manda cada móvil } }
const MAX_INT = 30;
const leeN = (ruta) => FB.m.get(FB.m.ref(FB.db, ruta)).then((s) => s.val());
const noDeja = (e) => /permission/i.test(String(e && (e.code || e.message)));
/** Cambia algo que cuenta como probar un código. `pon(int)` hace el cambio con lo que toca apuntar. */
async function intenta(uid, cod, pon) {
  const i = await leeN('int/' + uid), sv = FB.m.serverTimestamp();
  if (i && i.n < MAX_INT) { await pon({ c: cod, i: i.i, n: i.n + 1 }); return; }
  try { await pon({ c: cod, i: sv, n: 1 }); } catch (e) { throw i && noDeja(e) ? fail('muchos', 'demasiados códigos seguidos') : e; }
}
/** La pantalla abre su sala: se queda con el código y le pone clave (o sigue con la que tenía, si vuelve a la misma). */
async function abreSala(uid, cod) {
  const m = FB.m, raiz = m.ref(FB.db), sv = m.serverTimestamp();
  const mia = (c) => leeN('cod/' + c).then((v) => (v && v.u === uid ? v : null), () => null);
  const antes = await leeN(`sala/${uid}/cod`), va = antes && await mia(antes);
  if (va && antes === cod) { await m.set(m.ref(FB.db, 'cod/' + cod), { u: uid, k: va.k, t: sv }); return { u: uid, k: va.k }; }
  const k = b64(crypto.getRandomValues(new Uint8Array(17))).slice(0, 22).replace(/\+/g, '-').replace(/\//g, '_');
  try {
    await intenta(uid, cod, (i) => m.update(raiz, { ['int/' + uid]: i, ['cod/' + cod]: { u: uid, k, t: sv }, [`sala/${uid}/cod`]: cod, ...(va ? { ['cod/' + antes]: null } : null) }));
  } catch (e) { throw noDeja(e) ? fail('ocupado', 'ese código ya es de otra sala') : e; }
  return { u: uid, k };
}
// La app de Android ya instalada solo admite 5 números cuando la abre un enlace. Para no tener que instalar otra, el navegador
// deja el código en un pase con número y la app lo recoge.
async function conBase(f) {
  const cfg = config(); if (!cfg.db) throw fail('unavailable', 'todavía no hay base de datos');
  const [yo] = await Promise.all([pasaporte(false, 60e3), fbLoad(cfg.db)]);
  usa();
  try { return await f(yo.uid); } finally { suelta(); }
}
export const daPase = (cod) => conBase(async (uid) => {
  for (let k = 0; ; k++) {
    const n = String(10000 + Math.floor(Math.random() * 90000)), m = FB.m;
    try { await intenta(uid, cod, (i) => m.update(m.ref(FB.db), { ['int/' + uid]: i, ['pas/' + n]: { c: cod, u: uid, t: m.serverTimestamp() } })); return n; } catch (e) { if (k > 2 || !noDeja(e)) throw e; }   // ese número lo tenía otro
  }
});
export const leePase = (n) => conBase(async (uid) => {
  await intenta(uid, n, (i) => FB.m.set(FB.m.ref(FB.db, 'int/' + uid), i));
  const v = await leeN('pas/' + n).catch((e) => { if (noDeja(e)) return null; throw e; });
  if (!v || !esCod(v.c)) throw fail('noexiste', 'ese pase ya no vale');
  FB.m.set(FB.m.ref(FB.db, 'pas/' + n), null).catch(() => {});
  return v.c;
});
/** El móvil busca la sala de un código. */
async function buscaSala(uid, cod) {
  const i = await leeN('int/' + uid);
  if (!i || i.c !== cod) await intenta(uid, cod, (x) => FB.m.set(FB.m.ref(FB.db, 'int/' + uid), x));
  const s = await leeN('cod/' + cod);
  if (!s || typeof s.u !== 'string' || typeof s.k !== 'string') throw fail('noexiste', 'no hay ninguna sala con ese código');
  return s;
}
// Mi sitio en la sala: mi identidad y una cifra que va cambiando, para que al volver a entrar no choque con el sitio de antes
function miSitio(uid) {
  let n = Math.floor(Math.random() * 10);
  try { const v = Number(localStorage.getItem('pa.sitio')); if (Number.isInteger(v)) n = (v + 1) % 10; localStorage.setItem('pa.sitio', String(n)); } catch { /* */ }
  return uid + n;
}
class Relay {
  constructor(base, role, me, on) {
    const m = FB.m, db = FB.db;
    this.on = on; this.ok = false; this.ms = null; this.dead = false; this.denied = false;
    this.n = 0; this.wait = 0; this.waitAt = 0; this.last = new Map();
    usa();
    this.mine = m.ref(db, base + '/' + role + '/' + me);
    const bad = (e) => { if (!this.dead) { this.denied = true; console.warn('Sala: la base de datos no deja pasar. ¿Están puestas las reglas?', e && e.code || e); this.set(false); } };
    const side = m.ref(db, base + '/' + (role === 'h' ? 'c' : 'h'));
    const got = (s) => this.read(s.key, s.val());
    this.offs = [
      m.onValue(m.ref(db, '.info/connected'), (s) => {
        if (this.dead) return;
        this.wait = 0;
        if (s.val() !== true) { this.set(false); return; }
        // En cada conexión nueva se vuelve a encargar que mi sitio se borre cuando se corte
        m.onDisconnect(this.mine).remove().then(() => { if (!this.dead) this.set(true); }, bad);
      }),
      m.onChildAdded(side, got, bad), m.onChildChanged(side, got, bad),
      m.onChildRemoved(side, (s) => { this.last.delete(s.key); if (!this.dead) this.on.gone(s.key); }, bad),
    ];
  }
  set(ok) { if (this.ok !== ok) { this.ok = ok; this.on.state(); } }
  read(who, v) {
    if (this.dead || !v || typeof v !== 'object') return;
    const was = this.last.get(who) || 0, l = [];
    for (const k of Object.keys(v)) {
      const t = v[k], i = typeof t === 'string' ? t.indexOf('.') : -1, q = i > 0 ? parseInt(t.slice(0, i), 36) : 0;
      if (q > was) l.push([q, t.slice(i + 1)]);
    }
    if (!l.length) return;
    l.sort((a, b) => a[0] - b[0]);
    this.last.set(who, l[l.length - 1][0]);
    for (const x of l) this.on.msg(x[1], who);
  }
  pub(text) {
    if (!this.ok || this.dead) return false;   // sin conexión no se guarda nada en cola: al volver se manda el estado entero
    const q = ++this.n, at = now();
    if (!this.wait++) this.waitAt = at;
    FB.m.set(FB.m.child(this.mine, String(q % SLOTS)), q.toString(36) + '.' + text).then(() => {
      const ms = now() - at;
      this.ms = Math.round(this.ms === null ? ms : this.ms * 0.7 + ms * 0.3);
      this.waitAt = now(); if (this.wait) this.wait--;
    }, (e) => { if (this.wait) this.wait--; if (!this.dead) { this.denied = true; console.warn('Sala: no se ha podido escribir', e && e.code || e); } });
    return true;
  }
  // La conexión parece abierta pero nadie contesta (pasa al despertar el móvil o cambiar de wifi): se abre otra ya.
  check(limit = 5000) { if (this.ok && this.wait && now() - this.waitAt > limit) { this.wait = 0; FB.m.goOffline(FB.db); FB.m.goOnline(FB.db); } }
  close() {
    if (this.dead) return;
    this.dead = true;
    for (const f of this.offs) f();
    if (this.ok) FB.m.remove(this.mine).then(() => FB.m.onDisconnect(this.mine).cancel(), () => {}).catch(() => {});
    this.ok = false;
    suelta();
  }
}

// ---------- La sala ----------
const TICK = 250;          // cada cuánto se revisa todo (y se manda el pulso de la vía directa)
const HB = 2000;           // latido por la base de datos: «sigo aquí, voy por la versión N»
const GONE = 8000;         // sin oír nada de alguien en este tiempo, se le da por ido
const RELAY_GAP = 50;      // el estado, por la base de datos, como mucho 20 veces por segundo
const RTC_BACK = [1500, 3000, 6000, 12000, 30000];
// Espera a tener las señas de red propias: termina cuando el navegador dice que ya están todas, cuando pasan 250 ms
// sin que aparezca ninguna nueva o, como mucho, a los `ms` milisegundos.
const gathered = (pc, ms) => new Promise((res) => {
  if (pc.iceGatheringState === 'complete') { res(); return; }
  let quiet = 0;
  const chk = () => { if (pc.iceGatheringState === 'complete') done(); };
  const cand = (e) => { clearTimeout(quiet); if (!e.candidate) done(); else quiet = setTimeout(done, 250); };
  const done = () => { clearTimeout(t); clearTimeout(quiet); pc.removeEventListener('icegatheringstatechange', chk); pc.removeEventListener('icecandidate', cand); res(); };
  const t = setTimeout(done, ms);
  pc.addEventListener('icegatheringstatechange', chk);
  pc.addEventListener('icecandidate', cand);
});

class Room {
  constructor(name, role, cfg, yo) {
    this.name = name; this.role = role === 'h' ? 'h' : 'c'; this.cfg = cfg;
    this.relay = null; this.box = null; this.dueno = '';   // la vía de internet
    this.casa = null; this.falla = ''; this.hVias = new Set();   // la de la red de casa · por qué no hay internet
    this.me = miSitio(yo); this.t0 = Date.now();
    this.state = {}; this.stateT = {}; this.n = 0; this.dirty = new Set(); this.flushT = 0; this.lastFlush = 0;
    this.peers = new Map();
    this.hPeers = new Set(); this.hConn = new Set(); this.hMsg = new Map();
    this.conn = false; this.left = false; this.greeted = false; this.onJoin = null;
    this.snap = null; this.selfObj = null; this.selfAt = Date.now(); this.dq = false;
    this.chg = { joined: new Set(), left: [], updated: new Set() };
    this.q = Promise.resolve();      // cola de cifrado: mantiene el orden de salida
    this.rq = Promise.resolve();     // cola de descifrado: mantiene el orden de llegada
    this.hbAt = 0; this.snapAt = -1e9; this.snapT = 0; this.beaconT = 0; this.epoch = 0; this.sonda = 0;
    this.timer = setInterval(() => this.tick(), TICK);
    this.wake = () => { if (G.document && document.hidden) return; this.beat(false); setTimeout(() => { if (!this.left) { this.relay?.check(1500); this.casa?.check(1500); } }, 2200); };
    this.bye = () => { if (!this.left) this.post({ t: 'bye' }, { relay: 'all' }); };
    addEventListener('visibilitychange', this.wake); addEventListener('online', this.wake); addEventListener('pageshow', this.wake);
    addEventListener('pagehide', this.bye);
    const self = this;
    this.api = Object.freeze({
      name, get dueno() { return self.dueno; },   // de quién es la sala (la pantalla que aloja)
      presence: (patch) => self.presence(patch),
      emit: (topic, data) => self.emit(topic, data),
      directa: () => self.directa(),
      on: (topic, fn) => self.on(topic, fn),
      peers: () => self.peersNow(),
      onPeers: (fn, onError) => self.listen(self.hPeers, fn, () => { const p = self.peersNow(); return { peers: p, joined: p, left: Object.freeze([]), updated: Object.freeze([]) }; }),
      connected: () => self.conn,
      onConnection: (fn, onError) => self.listen(self.hConn, fn, () => self.conn),
      leave: () => self.leave(),
      info: () => self.info(),
      onVias: (fn) => { self.hVias.add(fn); return () => { self.hVias.delete(fn); }; },
      setRtc: (on) => self.setRtc(on),
    });
  }

  // ----- Por dónde se habla: por internet, por la red de casa o por las dos a la vez (cada móvil, por la suya) -----
  porNet(dueno, box) {
    this.dueno = dueno; this.box = box; this.falla = '';
    this.relay = new Relay('sala/' + dueno, this.role, this.me, { state: () => this.onRelay(this.relay), msg: (t, de) => this.onRelayMsg(t, de), gone: (id) => this.onGone(id) });
  }
  porCasa(cod, dir) {
    this.casa = new Cable(this.role, cod, this.me, dir, {
      state: () => this.onRelay(this.casa),
      msg: (t, de) => { let m; try { m = JSON.parse(t); } catch { return; } if (!this.left && m) this.recv(m, de || m.i, true); },
      gone: (id) => { if (id) this.onGone(id); else for (const p of this.peers.values()) if (p.red) this.onGone(p.id); },
    });
    this.casa.abre();
  }
  // La pantalla que ya está en la red de casa abre la misma sala en internet, para quien no esté en esa wifi. Si no hay internet, se
  // vuelve a probar cada poco: cuando vuelve, la sala ya está también ahí
  async tambienNet(cod) {
    for (let k = 1; !this.left; k++) {
      try {
        const { uid, s, box } = await laSala('h', cod, this.cfg);
        if (this.left) return;
        if (!this.me.startsWith(uid)) this.cambia(uid);
        this.porNet(s.u, box);
        return;
      } catch (e) {
        if (this.left) return;
        this.falla = (e && e.code) || 'upstream_error';
        this.avisaVias();
        if (this.falla === 'ocupado' || this.falla === 'unavailable') return;   // (ese código es de otra sala, o aquí no hay salas por internet)
      }
      await new Promise((r) => setTimeout(r, Math.min(20000, 3000 * k)));
    }
  }
  // Las reglas de la base de datos solo dejan escribir con la identidad que da Firebase: si la que había no era esa, se cambia
  cambia(uid) {
    this.post({ t: 'bye' }, { relay: 'all' });
    this.me = miSitio(uid); this.selfObj = this.snap = null; this.snapAt = -1e9;
    this.chg.updated.add(this.me); this.deliver();
    this.sendSnap();
  }
  avisaVias() { for (const f of [...this.hVias]) { try { f(); } catch (e) { console.error(e); } } }
  get ok() { return !!(this.relay && this.relay.ok) || !!(this.casa && this.casa.ok); }

  listen(set, fn, first) {
    if (typeof fn !== 'function') throw new TypeError('hace falta una función');
    const h = { fn };
    set.add(h);
    queueMicrotask(() => { if (set.has(h) && !this.left) { try { fn(first()); } catch (e) { console.error(e); } } });
    return () => { set.delete(h); };
  }

  // ----- Mi estado -----
  presence(patch) {
    if (this.left) return Promise.reject(fail('invalid_argument', 'ya has salido de esta sala'));
    if (!patch || typeof patch !== 'object') return Promise.reject(fail('invalid_argument', 'presence() necesita un objeto'));
    let ch = false;
    for (const k of Object.keys(patch)) {
      if (!okKey(k)) return Promise.reject(fail('invalid_argument', 'clave no válida: ' + k));
      const v = patch[k];
      if (v === null || v === undefined) {
        if (k in this.state) { delete this.state[k]; delete this.stateT[k]; this.dirty.add(k); ch = true; }
      } else {
        const t = JSON.stringify(v);
        if (t === undefined) return Promise.reject(fail('invalid_argument', 'valor no válido en ' + k));
        if (this.stateT[k] !== t) { this.stateT[k] = t; this.state[k] = JSON.parse(t); this.dirty.add(k); ch = true; }
      }
    }
    if (ch) {
      this.selfObj = null; this.selfAt = Date.now(); this.snap = null;
      this.chg.updated.add(this.me);
      this.deliver();
      this.schedFlush();
    }
    return Promise.resolve();
  }
  // Los cambios salen al momento por la vía directa; por la base de datos se agrupan para no pasar de 20 por segundo.
  schedFlush() {
    if (this.flushT || this.left) return;
    let fast = true;
    for (const p of this.peers.values()) if (!p.red && this.dcState(p) !== 2) { fast = false; break; }
    const wait = fast ? 0 : Math.max(0, this.lastFlush + RELAY_GAP - now());
    if (wait > 0) this.flushT = setTimeout(() => { this.flushT = 0; this.flush(); }, wait);
    else { this.flushT = -1; queueMicrotask(() => { this.flushT = 0; this.flush(); }); }
  }
  flush() {
    if (!this.dirty.size || this.left) return;
    this.lastFlush = now();
    this.n++;
    const p = {}, d = [];
    for (const k of this.dirty) { if (k in this.state) p[k] = this.state[k]; else d.push(k); }
    this.dirty.clear();
    const m = { t: 'p', n: this.n, p };
    if (d.length) m.d = d;
    this.post(m);
    // Tras una tanda de cambios se dice por todas las vías por qué número voy: si el último cambio se perdió
    // (por ejemplo, al cortarse una vía), el otro lado lo nota enseguida y pide la foto completa.
    clearTimeout(this.beaconT);
    this.beaconT = setTimeout(() => { if (!this.left) this.beat(true); }, 350);
  }
  beat(dc) { this.hbAt = now(); this.post({ t: 'hb', v: this.n, t0: this.t0 }, { relay: 'all', dc }); }
  sendSnap() {
    const t = now();
    if (t - this.snapAt < 120) {             // varias peticiones seguidas se atienden con una sola foto, un poco después
      if (!this.snapT) this.snapT = setTimeout(() => { this.snapT = 0; if (!this.left) this.sendSnap(); }, 125 - (t - this.snapAt));
      return;
    }
    this.snapAt = t;
    // La foto lleva todo mi estado tal como está ahora; lo pendiente de enviar queda incluido.
    if (this.dirty.size) { this.dirty.clear(); this.n++; }
    this.post({ t: 's', n: this.n, p: this.state, t0: this.t0 }, { relay: 'all' });
  }

  // ----- Envío -----
  // relay: 'all' (también por la base de datos) o, por defecto, solo si a alguien no se le llega por la vía directa. via: solo por esa.
  post(m, o = {}) {
    if (this.cfg.lose && m.t === 'p' && Math.random() < this.cfg.lose) return;   // solo para pruebas: pierde cambios a propósito
    m.i = this.me; m.r = this.role;
    const json = JSON.stringify(m);
    const targets = o.to ? [o.to] : this.peers.values();
    const slow = [];
    for (const p of targets) {
      const st = o.dc === false ? 0 : this.dcState(p);     // 2 = sana · 1 = dudosa (se manda por las dos vías) · 0 = no hay
      if (st) { try { p.rtc.dc.send(json); } catch { /* */ } }
      if (st < 2) slow.push(p);
    }
    const { casa, relay } = this, l = o.relay !== 'all' ? slow : o.to ? [o.to] : null;   // l: a quién (null: a todos, se les conozca o no)
    if (l && !l.length) return;
    if (casa && o.via !== relay) {
      const q = l && l.filter((p) => p.red);
      if (!q || q.length === this.peers.size) casa.pub(json); else for (const p of q) casa.pub(json, p.id);
    }
    // Con todos en la red de casa no se gasta internet: quien llegue por ahí pregunta, y entonces se le contesta
    if (relay && o.via !== casa && (l ? l.some((p) => !p.red) : o.via || !casa || m.t === 'bye' || [...this.peers.values()].some((p) => !p.red))) {
      this.q = this.q.then(() => this.box.seal(enc.encode(json))).then((t) => { relay.pub(t); }).catch(() => {});
    }
  }
  // Avisos sueltos (una pulsación, el estado de un minijuego): no se guardan ni se repiten, solo corren
  emit(topic, data) {
    if (this.left) return Promise.reject(fail('invalid_argument', 'ya has salido de esta sala'));
    if (this.peers.size) this.post({ t: 'e', k: topic, d: data });
    return Promise.resolve();
  }
  on(topic, fn) {
    if (!this.hMsg.has(topic)) this.hMsg.set(topic, new Set());
    this.hMsg.get(topic).add(fn);
    return () => { this.hMsg.get(topic)?.delete(fn); };
  }
  // ¿Se llega a todos por la vía directa, sin pasar por la base de datos? Entonces no hay por qué contar los avisos
  directa() { for (const p of this.peers.values()) if (!p.red && this.dcState(p) !== 2) return false; return this.peers.size > 0; }
  ask(p) { p.askAt = now(); this.post({ t: 'q', to: p.id }, { relay: 'all', to: p }); }

  // ----- Llegada -----
  onRelay(via) {
    if (this.left || !via) return;
    this.hbAt = 0;
    if (via.ok) { this.post({ t: 'q' }, { relay: 'all', dc: false, via }); if (this.n) { this.snapAt = -1e9; this.sendSnap(); } }
    this.syncConn();
    this.avisaVias();
    if (this.onJoin) this.onJoin();
  }
  onRelayMsg(text, de) {
    this.rq = this.rq.then(() => this.box.open(text)).then((u8) => {
      if (!u8 || this.left) return;
      let m;
      try { m = JSON.parse(dec.decode(u8)); } catch { return; }
      this.recv(m, de, false);
    }).catch((e) => console.error(e));
  }
  // La base de datos ha borrado el sitio de alguien: se ha ido o se le ha cortado. Si no vuelve a dar señales en 2,5 s, fuera.
  onGone(id) { const p = this.peers.get(id); if (p) p.heard = Math.min(p.heard, now() - GONE + 2500); }
  // de: el sitio del que ha llegado. Quien firma tiene que ser su dueño: un móvil no puede hablar en nombre de otro.
  // red: si ha venido por la red de casa (se le contesta por donde se le oye); sin decirlo, es que ha venido directo.
  recv(m, de, red) {
    if (!m || typeof m !== 'object' || m.i !== de || m.i === this.me || !/^[A-Za-z0-9]{8,64}$/.test(m.i)) return;
    if (m.r !== (this.role === 'h' ? 'c' : 'h')) return;
    let p = this.peers.get(m.i);
    if (m.t === 'bye') { if (p) this.dropPeer(p); return; }
    if (!p) {
      if (this.peers.size >= 12) return;     // tope de seguridad
      p = { id: m.i, t0: 0, pres: Object.create(null), ver: new Map(), base: 0, contig: 0, ooo: new Set(), hbv: 0, holeAt: 0, askAt: 0, ready: false,
        heard: now(), obj: null, red: !!red, rtc: null, rtcNext: now() + 300, rtcFail: 0 };
      this.peers.set(p.id, p);
      if (this.n) this.sendSnap();           // a quien acaba de aparecer se le manda ya mi estado, sin esperar a que lo pida
    }
    p.heard = now(); if (red !== undefined) p.red = red;
    if (typeof m.t0 === 'number') p.t0 = m.t0;
    if (m.t === 'e') {
      const l = this.hMsg.get(m.k);
      if (l) for (const fn of [...l]) { try { fn({ data: m.d, peer: p.id }); } catch (e) { console.error(e); } }
    } else if (m.t === 'hb') { if (Number.isInteger(m.v) && m.v > p.hbv) p.hbv = m.v; } else if (m.t === 's') this.applySnap(p, m);
    else if (m.t === 'p') this.applyPatch(p, m);
    else if (m.t === 'q') { if (!m.to || m.to === this.me) this.sendSnap(); }
    else if (m.t === 'sig') { if (m.to === this.me) this.rtcSignal(p, m); }
    if (!p.ready && now() - p.askAt > 900 && this.peers.has(p.id)) this.ask(p);
  }
  // Cada cambio lleva un número de orden. Cada clave recuerda el número del último cambio aplicado, así que da igual
  // que un mensaje llegue repetido o desordenado (pasa al cambiar de vía): siempre gana el más nuevo de cada clave.
  applyPatch(p, m) {
    const n = m.n;
    if (!Number.isInteger(n) || n <= p.base || n <= p.contig || p.ooo.has(n)) return;
    let ch = false;
    if (m.p && typeof m.p === 'object') for (const k of Object.keys(m.p)) {
      if (!okKey(k) || (p.ver.get(k) || 0) >= n) continue;
      p.ver.set(k, n);
      if (m.p[k] === null) { if (k in p.pres) { delete p.pres[k]; ch = true; } } else { p.pres[k] = m.p[k]; ch = true; }
    }
    if (Array.isArray(m.d)) for (const k of m.d) {
      if (!okKey(k) || (p.ver.get(k) || 0) >= n) continue;
      p.ver.set(k, n);
      if (k in p.pres) { delete p.pres[k]; ch = true; }
    }
    if (n === p.contig + 1) { p.contig = n; while (p.ooo.delete(p.contig + 1)) p.contig++; } else if (p.ooo.size < 256) p.ooo.add(n);
    if (ch && p.ready) this.touch(p, 'updated');
  }
  applySnap(p, m) {
    const n = m.n;
    if (!Number.isInteger(n) || n < 0 || !m.p || typeof m.p !== 'object' || (p.ready && n < p.base)) return;
    let ch = false;
    const seen = new Set();
    for (const k of Object.keys(m.p)) {
      if (!okKey(k) || m.p[k] === null) continue;
      seen.add(k);
      if ((p.ver.get(k) || 0) > n) continue;
      p.ver.set(k, n);
      if (!(k in p.pres) || !same(p.pres[k], m.p[k])) { p.pres[k] = m.p[k]; ch = true; }
    }
    for (const k of Object.keys(p.pres)) if (!seen.has(k) && (p.ver.get(k) || 0) <= n) { p.ver.set(k, n); delete p.pres[k]; ch = true; }
    if (n > p.base) p.base = n;
    if (n > p.contig) p.contig = n;
    for (const x of [...p.ooo]) if (x <= p.contig) p.ooo.delete(x);
    while (p.ooo.delete(p.contig + 1)) p.contig++;
    const first = !p.ready;
    p.ready = true;
    if (first) this.touch(p, 'joined'); else if (ch) this.touch(p, 'updated');
  }
  touch(p, kind) {
    p.obj = Object.freeze({ peer: p.id, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze({ ...p.pres }), updatedAt: Date.now() });
    this.snap = null;
    (kind === 'joined' ? this.chg.joined : this.chg.updated).add(p.id);
    this.deliver();
  }
  dropPeer(p) {
    this.rtcClose(p, false);
    this.peers.delete(p.id);
    if (p.ready && p.obj) {
      this.chg.left.push(p.obj); this.chg.joined.delete(p.id); this.chg.updated.delete(p.id);
      this.snap = null;
      this.deliver();
    }
  }
  selfPeer() {
    return this.selfObj || (this.selfObj = Object.freeze({ peer: this.me, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: Object.freeze({ ...this.state }), updatedAt: this.selfAt }));
  }
  peersNow() {
    if (!this.snap) {
      const o = [this.selfPeer()];
      for (const p of this.peers.values()) if (p.ready && p.obj) o.push(p.obj);
      this.snap = Object.freeze(o);
    }
    return this.snap;
  }
  deliver() {
    if (this.dq || this.left) return;
    this.dq = true;
    queueMicrotask(() => {
      this.dq = false;
      if (this.left) return;
      const c = this.chg;
      this.chg = { joined: new Set(), left: [], updated: new Set() };
      const pick = (set) => { const o = []; for (const id of set) { const obj = id === this.me ? this.selfPeer() : this.peers.get(id)?.obj; if (obj) o.push(obj); } return Object.freeze(o); };
      const change = Object.freeze({ peers: this.peersNow(), joined: pick(c.joined), left: Object.freeze(c.left), updated: pick(c.updated) });
      for (const h of [...this.hPeers]) { try { h.fn(change); } catch (e) { console.error(e); } }
    });
  }
  syncConn() {
    let c = this.ok;
    if (!c) for (const p of this.peers.values()) if (this.dcState(p)) { c = true; break; }
    if (c === this.conn) return;
    this.conn = c;
    for (const h of [...this.hConn]) { try { h.fn(c); } catch (e) { console.error(e); } }
  }

  tick() {
    if (this.left) return;
    const t = now();
    if (t - this.hbAt >= HB) this.beat(false);
    this.relay?.check(); this.casa?.check();
    // La pantalla, con todos en la red de casa, no usa la base de datos: para saber si sigue habiendo internet manda un aviso cada 10 s, y si
    // no lo hay prueba a volver cada 20 (la biblioteca va espaciando los intentos hasta 5 minutos, y así el QR tardaría en cambiar)
    if (this.casa && this.relay && t - this.sonda > (this.relay.ok ? 10000 : 20000)) {
      this.sonda = t;
      if (this.relay.ok) this.post({ t: 'hb', v: this.n, t0: this.t0 }, { relay: 'all', dc: false, via: this.relay }); else { FB.m.goOffline(FB.db); FB.m.goOnline(FB.db); }
    }
    for (const p of [...this.peers.values()]) {
      if (t - p.heard > GONE) { this.dropPeer(p); continue; }
      // Hueco: sé que se me ha escapado algún cambio (me falta un número o el latido va por delante).
      const hole = p.ready && (p.ooo.size > 0 || p.hbv > p.contig);
      if (!hole) p.holeAt = 0; else if (!p.holeAt) p.holeAt = t;
      if ((!p.ready || (hole && t - p.holeAt > 300)) && t - p.askAt > 1000) this.ask(p);
      this.rtcTick(p, t);
    }
    this.syncConn();
  }

  // ----- Vía directa (WebRTC): el móvil propone, la tablet responde; las señas viajan cifradas por la base de datos -----
  dcState(p) {
    const r = p.rtc;
    if (!r || !r.dc || r.dc.readyState !== 'open' || !r.pongAt) return 0;
    const age = now() - r.pongAt;
    if (age > 3000 || r.dc.bufferedAmount > 262144) return 0;
    return age < 700 ? 2 : 1;
  }
  host() { let b = null; for (const p of this.peers.values()) if (p.ready && (!b || p.t0 > b.t0)) b = p; return b; }
  rtcTick(p, t) {
    const r = p.rtc;
    if (!r) {
      if (this.role === 'c' && this.cfg.rtc && RTC && p.ready && !p.red && t >= p.rtcNext && p === this.host()) this.rtcOffer(p);
      return;
    }
    if (r.dc && r.dc.readyState === 'open') {
      try { r.dc.send('{"t":"pi","c":' + Math.round(t) + '}'); } catch { /* */ }
      if (t - Math.max(r.pongAt, r.openAt) > 6000) this.rtcClose(p, true);
    } else if (t - r.t0 > 12000) this.rtcClose(p, true);
  }
  rtcNew(p, e) {
    const pc = new RTC({ iceServers: this.cfg.stun && this.cfg.stun.length ? [{ urls: this.cfg.stun }] : [] });
    const r = p.rtc = { pc, dc: null, e, t0: now(), pongAt: 0, openAt: 0, rtt: null, answered: false };
    pc.onconnectionstatechange = () => { if (p.rtc === r && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) this.rtcClose(p, true); };
    return r;
  }
  rtcWire(p, r, dc) {
    r.dc = dc;
    const hello = () => { if (p.rtc !== r) return; r.openAt = now(); try { dc.send('{"t":"pi","c":' + Math.round(now()) + '}'); } catch { /* */ } };
    dc.onopen = hello;
    if (dc.readyState === 'open') hello();
    dc.onmessage = (ev) => {
      if (p.rtc !== r || typeof ev.data !== 'string') return;
      let m;
      try { m = JSON.parse(ev.data); } catch { return; }
      p.heard = now();
      if (m.t === 'pi') { try { dc.send('{"t":"po","c":' + (Number(m.c) || 0) + '}'); } catch { /* */ } return; }
      if (m.t === 'po') {
        const was = this.dcState(p);
        r.pongAt = now(); r.rtt = Math.max(0, Math.round(now() - (Number(m.c) || 0)));
        if (!was) this.syncConn();
        return;
      }
      this.recv(m, p.id);
    };
    dc.onclose = () => { if (p.rtc === r) this.rtcClose(p, true); };
  }
  async rtcOffer(p) {
    const r = this.rtcNew(p, ++this.epoch);
    try {
      this.rtcWire(p, r, r.pc.createDataChannel('pa', { ordered: false }));
      await r.pc.setLocalDescription(await r.pc.createOffer());
      await gathered(r.pc, 1500);
      if (p.rtc !== r || this.left) return;
      this.post({ t: 'sig', to: p.id, k: 'o', e: r.e, sdp: r.pc.localDescription.sdp }, { relay: 'all', dc: false });
    } catch { if (p.rtc === r) this.rtcClose(p, true); }
  }
  async rtcSignal(p, m) {
    if (!this.cfg.rtc || !RTC || typeof m.sdp !== 'string' || m.sdp.length > 20000 || !Number.isInteger(m.e)) return;
    if (m.k === 'o' && this.role === 'h') {
      if (p.rtc) { if (p.rtc.e === m.e) return; this.rtcClose(p, false); }
      const r = this.rtcNew(p, m.e);
      r.pc.ondatachannel = (ev) => { if (p.rtc === r) this.rtcWire(p, r, ev.channel); };
      try {
        await r.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        await r.pc.setLocalDescription(await r.pc.createAnswer());
        await gathered(r.pc, 1500);
        if (p.rtc !== r || this.left) return;
        this.post({ t: 'sig', to: p.id, k: 'a', e: r.e, sdp: r.pc.localDescription.sdp }, { relay: 'all', dc: false });
      } catch { if (p.rtc === r) this.rtcClose(p, false); }
    } else if (m.k === 'a' && this.role === 'c') {
      const r = p.rtc;
      if (!r || r.e !== m.e || r.answered) return;
      r.answered = true;
      try { await r.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); } catch { if (p.rtc === r) this.rtcClose(p, true); }
    }
  }
  rtcClose(p, retry) {
    const r = p.rtc;
    if (!r) return;
    p.rtc = null;
    const lived = r.pongAt && r.openAt ? now() - r.openAt : 0;
    try { if (r.dc) { r.dc.onopen = r.dc.onmessage = r.dc.onclose = null; r.dc.close(); } } catch { /* */ }
    try { r.pc.onconnectionstatechange = r.pc.ondatachannel = null; r.pc.close(); } catch { /* */ }
    if (retry) {
      if (lived > 20000) p.rtcFail = 0;
      p.rtcNext = now() + RTC_BACK[Math.min(p.rtcFail++, RTC_BACK.length - 1)];
    }
  }

  // Apagar o encender la vía directa sobre la marcha (interruptor de Opciones)
  setRtc(on) {
    this.cfg.rtc = !!on;
    for (const p of this.peers.values()) { if (!on) this.rtcClose(p, false); p.rtcFail = 0; p.rtcNext = now() + 300; }
  }
  info() {
    const peers = [];
    for (const p of this.peers.values()) if (p.ready) peers.push({ id: p.id, dc: this.dcState(p), red: !!p.red, ms: p.rtc ? p.rtc.rtt : null });
    const { casa, relay } = this;
    return { own: true, role: this.role, rtc: !!(this.cfg.rtc && RTC), net: !!(relay && relay.ok), casa: !!(casa && casa.ok), dir: (casa && casa.dir) || '', v: (casa && casa.v) || 0, falla: this.falla, ms: casa && casa.ok ? casa.ms : relay ? relay.ms : null, peers };
  }

  leave() {
    if (this.left) return Promise.resolve();
    this.post({ t: 'bye' }, { relay: 'all' });
    this.left = true;
    clearInterval(this.timer); clearTimeout(this.flushT); clearTimeout(this.snapT); clearTimeout(this.beaconT);
    removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake); removeEventListener('pageshow', this.wake);
    removeEventListener('pagehide', this.bye);
    for (const p of this.peers.values()) this.rtcClose(p, false);
    this.peers.clear(); this.hPeers.clear(); this.hConn.clear(); this.hMsg.clear(); this.hVias.clear();
    const { relay, casa } = this;
    this.q.then(() => new Promise((r) => setTimeout(r, 150))).then(() => { relay?.close(); casa?.close(); });   // deja salir la despedida
    return Promise.resolve();
  }
}

// Cada llamada da una sala nueva e independiente: si el juego pide dos veces la misma (por ejemplo, al volver a
// primer plano mientras aún estaba entrando) y descarta una, salir de la descartada no afecta a la otra.
async function join(name, role, dir = '') {
  if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9_.-]{0,47}$/.test(name)) throw fail('invalid_argument', 'nombre de sala no válido');
  const cfg = config(), cod = name.slice(3).toUpperCase(), esH = role === 'h';
  if (!/^pa-[a-z0-9]{5}$/.test(name)) throw fail('invalid_argument', 'código de sala no válido');
  if (DE_PANTALLA) { if (esH) throw fail('sinapp', 'para alojar hace falta la app'); return entraCasa(name, cod, cfg, DE_PANTALLA.d); }
  if (!sabeRed()) return entraNet(name, role, cod, cfg);
  if (esH) {
    const room = new Room(name, 'h', cfg, idYo());
    room.porCasa(cod);
    if (!room.casa.ok) { room.leave(); return entraNet(name, role, cod, cfg); }
    if (cfg.dbg) (G.__paRooms = G.__paRooms || []).push(room);
    room.tambienNet(cod);
    return room.api;
  }
  if (dir) { try { return await entraCasa(name, cod, cfg, dir, 3000); } catch (e) { if (e.code === 'muchos' || e.code === 'llena') throw e; } }
  // Con solo el código, se mira a la vez por internet y por la red de casa, y se entra por donde antes aparezca la pantalla
  return primera([entraNet(name, role, cod, cfg), buscaSitio(cod).then((d) => { if (!d) throw fail('nocasa', 'no está en la red de casa'); return entraCasa(name, cod, cfg, d); })]);
}
const primera = (l) => new Promise((ok, no) => {
  let ya = false, quedan = l.length; const fallos = [];
  for (const p of l) p.then((r) => { if (ya) r.leave(); else { ya = true; ok(r); } }, (e) => { fallos.push(e || {}); if (!--quedan && !ya) no(['muchos', 'llena', 'noexiste', 'nocasa'].map((c) => fallos.find((x) => x.code === c)).find(Boolean) || fallos[0]); });
});
// Mi identidad en la red de casa: la de internet, si este aparato ya la tiene, o una al azar que se queda aquí
function idYo() {
  if (anon && anon.uid) return anon.uid;
  let id = ''; try { id = localStorage.getItem('pa.yo') || ''; } catch { /* */ }
  if (!/^[A-Za-z0-9]{20}$/.test(id)) { id = hex(crypto.getRandomValues(new Uint8Array(10))); try { localStorage.setItem('pa.yo', id); } catch { /* */ } }
  return id;
}
/** Lo que hace falta para hablar por internet en esa sala: la identidad, dónde está y su clave. */
async function laSala(role, cod, cfg) {
  if (!cfg.db) throw fail('unavailable', 'todavía no hay base de datos');
  const [yo] = await Promise.all([pasaporte(false, 15 * 60e3), fbLoad(cfg.db)]);
  usa();
  try {
    let t;
    const s = await Promise.race([role === 'h' ? abreSala(yo.uid, cod) : buscaSala(yo.uid, cod), new Promise((_, no) => { t = setTimeout(() => no(fail('upstream_error', 'la sala no responde')), 10000); })]).finally(() => clearTimeout(t));
    return { uid: yo.uid, s, box: await makeBox(cfg.ns + '|' + s.k) };
  } finally { suelta(); }
}
async function entraNet(name, role, cod, cfg) {
  const { uid, s, box } = await laSala(role, cod, cfg), room = new Room(name, role, cfg, uid);
  room.porNet(s.u, box);
  return dentro(room, () => room.relay.ok, () => (room.relay.denied ? 'upstream_error' : ''), 10000);
}
function entraCasa(name, cod, cfg, dir, ms = 6000) {
  const room = new Room(name, 'c', cfg, idYo());
  room.porCasa(cod, dir);
  return dentro(room, () => room.casa.ok, () => room.casa.no, ms);
}
// Espera a estar dentro de verdad
async function dentro(room, si, mal, ms) {
  if (room.cfg.dbg) (G.__paRooms = G.__paRooms || []).push(room);   // solo para pruebas
  await new Promise((res, rej) => {
    const no = (c) => { clearTimeout(t); room.onJoin = null; room.leave(); rej(fail(c || 'upstream_error', 'la sala no responde')); };
    const t = setTimeout(no, ms, '');
    room.onJoin = () => { if (si()) { clearTimeout(t); room.onJoin = null; res(); } else { const c = mal(); if (c) no(c); } };
    room.onJoin();
  });
  return room.api;
}

let nsP = null;
/** La sala que toca: la de Claude dentro de Claude, la propia fuera. `null` si dentro de Claude no hay sala. */
export function roomNs() {
  if (!nsP) {
    nsP = ownNet()
      ? Promise.resolve(hasNet() ? { own: true, join } : null)
      : Promise.resolve(G.claude.use.call(G.claude, 'room')).then((r) => (r ? { own: false, join: (name) => r.join(name) } : null), () => null);
  }
  return nsP;
}
