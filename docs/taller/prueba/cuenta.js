// CoCo Party: cuentas de jugador (correo y contraseña, o Google).
// - La contraseña solo viaja, cifrada, a Firebase Authentication, que es quien la guarda (ni nosotros ni la base de datos la vemos).
// - En la base de datos cada cuenta tiene una ficha, siempre con la misma forma:
//     usuarios/<id> = { correo, usuario, nacimiento: 'AAAA-MM-DD', alta: <ms>, perfil: { nm, an, co, h, e, n } }
//     nombres/<usuario en minúsculas> = <id>      (para que no haya dos usuarios iguales)
//     cartera/<id> = { v, m: Cocotazos, t, s: lo ingresado esta semana, u: la última compra, prog: misiones, inv }   (la lleva cartera.js)
//   Las dos se escriben a la vez: o quedan bien las dos o no queda ninguna. Lo vigilan herramientas/reglas-firebase.json.
import { NET, ownNet, makeBox, pasaporte } from './net.js';

export const CUENTAS = {
  key: NET.key, auth: NET.auth, token: NET.token, db: NET.db,   // están en net.js
  q: '',
  // Entrar con Google: se enciende cuando está activado en Firebase y esta dirección está dada de alta en Google
  google: false,
  vuelta: 'https://mikellopezgomez17.github.io/party-animal/google.html',
  gHost: 'accounts.google.com',
};
const cfg = () => ({ ...CUENTAS, ...(globalThis.PA_CUENTAS || {}) });
/** ¿Se puede tener cuenta aquí? Solo fuera de Claude y con la clave puesta. */
export const hayCuentas = () => ownNet() && !!cfg().key;
export const hayGoogle = () => hayCuentas() && !!cfg().google;

// ======================================================================
// Comprobaciones del formulario. Cada una devuelve '' si está bien o, si no, qué hay que arreglar.
// ======================================================================
export const LIM = { usuMin: 3, usuMax: 14, claMin: 8, claMax: 64, edad: 14 };
export const SIMBOLOS = '!@#$%&*?._-,;:/()[]{}<>|~^\'"`\\';
const INVIS = /[\u0000-\u001f\u007f\u00ad\u200b-\u200f\u2028-\u202f\u2060\ufeff]/g;   // caracteres que no se ven y se cuelan al pegar
/** Quita lo que se cuela al escribir en el móvil: espacios de los lados y caracteres invisibles. El correo, en minúsculas. */
export const limpia = (s) => String(s ?? '').normalize('NFKC').replace(INVIS, '').trim();
export const limpiaCorreo = (s) => limpia(s).toLowerCase();
// La misma contraseña con eñes o tildes puede escribirse de dos formas según el teclado: se deja siempre en una
export const limpiaClave = (s) => String(s ?? '').normalize('NFC');

export function vCorreo(v) {
  const s = limpiaCorreo(v);
  if (!s) return 'Escribe tu correo';
  if (/\s/.test(s)) return 'El correo no puede llevar espacios';
  const p = s.split('@');
  if (p.length === 1) return 'Le falta la @';
  if (p.length > 2) return 'Solo puede llevar una @';
  const [a, d] = p;
  if (!a) return 'Falta lo que va delante de la @';
  if (!d) return 'Falta lo que va detrás de la @';
  if (/[^\x21-\x7e]/.test(s)) return 'El correo no puede llevar eñes ni tildes';
  if (/[^a-z0-9.!#$%&'*+/=?^_`{|}~-]/.test(a)) return 'Lleva un símbolo que no vale en un correo';
  if (/^\.|\.$|\.\./.test(s) || a.endsWith('.')) return 'Hay un punto de más';
  if (!d.includes('.')) return 'Falta el final, como .com o .es';
  if (d.startsWith('.') || /[^a-z0-9.-]/.test(d) || d.split('.').some((x) => !x || x.length > 63 || /^-|-$/.test(x)) || !/\.[a-z][a-z0-9-]*[a-z0-9]$/.test(d)) return 'Revisa lo que va detrás de la @';
  if (a.length > 64 || s.length > 254) return 'Es demasiado largo';
  return '';
}
// «gmial.com» → «gmail.com»: solo se propone, nunca se cambia solo
const DOMS = ['gmail.com', 'hotmail.com', 'hotmail.es', 'outlook.com', 'outlook.es', 'yahoo.com', 'yahoo.es', 'icloud.com', 'live.com', 'telefonica.net', 'protonmail.com'];
const BUENOS = new Set([...DOMS, 'mail.com', 'gmx.com', 'gmx.es', 'me.com', 'ymail.com', 'email.com', 'live.es', 'proton.me']);
function dist(a, b) {   // letras que hay que cambiar, contando como una sola dos que estén cruzadas
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}
export function quisoDecir(v) {
  const s = limpiaCorreo(v), i = s.indexOf('@'), d = s.slice(i + 1);
  if (vCorreo(s) || BUENOS.has(d)) return '';
  const c = DOMS.map((x) => [dist(d, x), x]).sort((a, b) => a[0] - b[0])[0];
  return c[0] === 1 || (c[0] === 2 && d.length > 8) ? s.slice(0, i + 1) + c[1] : '';
}

const RESERVADOS = new Set(['admin', 'administrador', 'moderador', 'soporte', 'sistema', 'partyanimal', 'party_animal', 'cocoparty', 'coco_party', 'coco', 'oficial', 'invitado', 'anonimo', 'null', 'undefined', 'bot']);
export function vUsuario(v) {
  const s = limpia(v);
  if (!s) return 'Elige un usuario';
  if (/\s/.test(s)) return 'Sin espacios. Puedes usar _';
  if (/[^A-Za-z0-9_]/.test(s)) return /\p{L}/u.test(s.replace(/[A-Za-z]/g, '')) ? 'Sin eñes ni tildes' : 'Solo letras, números y _';
  if (/^[^A-Za-z]/.test(s)) return 'Tiene que empezar por una letra';
  if (s.length < LIM.usuMin) return `Mínimo ${LIM.usuMin} letras o números`;
  if (s.length > LIM.usuMax) return `Máximo ${LIM.usuMax} letras o números`;
  if (/__|_$/.test(s)) return 'El _ solo puede ir suelto y en medio';
  if (RESERVADOS.has(s.toLowerCase())) return 'Ese usuario está reservado';
  return '';
}

/** Lo que tiene que cumplir la contraseña, una a una: [texto, si lo cumple]. */
export function reglasClave(v, { usuario = '', correo = '' } = {}) {
  const s = limpiaClave(v), l = s.toLowerCase(), u = limpia(usuario).toLowerCase(), c = limpiaCorreo(correo).split('@')[0];
  const r = [
    [`De ${LIM.claMin} a ${LIM.claMax} caracteres`, s.length >= LIM.claMin && s.length <= LIM.claMax],
    ['Una minúscula', /[a-z]/.test(s)],
    ['Una mayúscula', /[A-Z]/.test(s)],
    ['Un número', /[0-9]/.test(s)],
    ['Un símbolo (!?#*)', [...s].some((x) => SIMBOLOS.includes(x))],
    ['Sin espacios', !!s && !/\s/.test(s) && s.replace(INVIS, '') === s],
  ];
  // Solo aparece si pasa: la contraseña no puede llevar dentro el usuario ni el correo
  if ((u.length >= 3 && l.includes(u)) || (c.length >= 3 && l.includes(c))) r.push(['Sin tu usuario ni tu correo dentro', false]);
  return r;
}
export function vClave(v, datos) {
  if (!v) return 'Escribe una contraseña';
  const f = reglasClave(v, datos).filter((x) => !x[1]);
  if (!f.length) return '';
  const una = f[0][0];
  return f.length > 1 ? 'Le faltan cosas de la lista' : una.startsWith('Sin espacios') ? 'No puede llevar espacios' : una.startsWith('Sin tu') ? 'No puede llevar tu usuario ni tu correo' : una.startsWith('De ') ? `Tiene que tener entre ${LIM.claMin} y ${LIM.claMax} caracteres` : 'Le falta: ' + una[0].toLowerCase() + una.slice(1);
}
export const NOM_MAX = 14;
/** El nombre de un invitado: libre, pero corto y sin caracteres raros. */
export const vNombre = (v) => { const s = limpia(v); return !s ? 'Pon tu nombre' : s.length > NOM_MAX ? `Máximo ${NOM_MAX} letras` : ''; };
export const vRepite = (a, b) => (!b ? 'Repite la contraseña' : limpiaClave(a) === limpiaClave(b) ? '' : 'Las dos contraseñas no son iguales');

export const diasDe = (m, a) => new Date(Date.UTC(a || 2000, m || 1, 0)).getUTCDate();
export function vFecha(d, m, a, hoy = new Date()) {
  d = Number(d); m = Number(m); a = Number(a);
  if (!d || !m || !a) return !d && !m && !a ? 'Pon tu fecha de nacimiento' : `Falta ${[!d && 'el día', !m && 'el mes', !a && 'el año'].filter(Boolean).join(' y ')}`;
  if (![d, m, a].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || a < 1900 || d > diasDe(m, a)) return 'Ese día no existe';
  const y = hoy.getFullYear(), mm = hoy.getMonth() + 1, dd = hoy.getDate();
  if (a > y || (a === y && (m > mm || (m === mm && d > dd)))) return 'Esa fecha aún no ha llegado';
  const anos = y - a - (mm < m || (mm === m && dd < d) ? 1 : 0);
  if (anos > 120) return 'Revisa el año';
  if (anos < LIM.edad) return `Hay que tener ${LIM.edad} años para crear una cuenta. Puedes jugar sin ella`;
  return '';
}
export const fechaIso = (d, m, a) => `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// ======================================================================
// Firebase: entrar, crear y guardar (por su interfaz web, sin cargar nada más)
// ======================================================================
const K = 'pa.cuenta';
const lee = () => { try { const v = JSON.parse(localStorage.getItem(K)); return v && typeof v.uid === 'string' && typeof v.rt === 'string' ? v : null; } catch { return null; } };
let ses = lee(), idt = '', caduca = 0, pide = null;
const oyen = new Set();
export const alCambiar = (f) => { oyen.add(f); return () => oyen.delete(f); };
function pon(s) {
  ses = s;
  try { if (s) localStorage.setItem(K, JSON.stringify(s)); else localStorage.removeItem(K); } catch { /* sin almacenamiento: vale hasta cerrar */ }
  for (const f of oyen) f(ses);
}
/** La cuenta con la que se está dentro: { uid, correo, usuario, falta } o null. `falta` = la cuenta existe pero no llegó a guardarse su ficha. */
export const sesion = () => ses && { uid: ses.uid, correo: ses.correo, usuario: ses.usuario || '', falta: !!ses.falta, goo: !!ses.goo };

class Fallo extends Error { constructor(c, m) { super(m || c); this.c = c; } }
const CODS = {
  EMAIL_EXISTS: 'existe', EMAIL_NOT_FOUND: 'datos', INVALID_PASSWORD: 'datos', INVALID_LOGIN_CREDENTIALS: 'datos', INVALID_EMAIL: 'correo', MISSING_EMAIL: 'correo',
  WEAK_PASSWORD: 'clave', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'clave', MISSING_PASSWORD: 'clave', TOO_MANY_ATTEMPTS_TRY_LATER: 'muchos', QUOTA_EXCEEDED: 'muchos', RESET_PASSWORD_EXCEED_LIMIT: 'muchos', USER_DISABLED: 'cerrada',
  FEDERATED_USER_ID_ALREADY_LINKED: 'cogida', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'sesion', TOKEN_EXPIRED: 'sesion', USER_NOT_FOUND: 'sesion', INVALID_REFRESH_TOKEN: 'sesion', INVALID_ID_TOKEN: 'sesion',
};
export const TEXTOS = {
  red: 'No hay conexión. Comprueba internet y prueba otra vez.',
  existe: 'Ya hay una cuenta con ese correo.',
  datos: 'El correo o la contraseña no son correctos. Si la creaste con Google, entra con su botón.',
  correo: 'Ese correo no vale. Revísalo.',
  clave: 'Esa contraseña no es bastante segura. Revisa la lista.',
  muchos: 'Demasiados intentos seguidos. Espera unos minutos y prueba otra vez.',
  cerrada: 'Esta cuenta está desactivada.',
  sesion: 'Tu sesión ha caducado. Entra otra vez.',
  usuario: 'Ese usuario ya está cogido.',
  otra: 'Ese correo ya tiene una cuenta con contraseña. Entra con ella y, en «Mi cuenta», toca «Vincular con Google».',
  cogida: 'Esa cuenta de Google ya está en otra cuenta de CoCo Party. Elige otra.',
  google: 'No se ha podido entrar con Google. Prueba otra vez.',
  cancelado: 'No has terminado de entrar con Google.',
  config: 'Las cuentas no están disponibles ahora mismo. Prueba más tarde.',
};
export const texto = (e) => TEXTOS[e && e.c] || TEXTOS.config;

async function pideJson(url, o = {}) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000);
  let r, j = null;
  try { r = await fetch(url, { ...o, signal: ac.signal, cache: 'no-store', referrerPolicy: 'strict-origin-when-cross-origin' }); const x = await r.text(); try { j = x ? JSON.parse(x) : null; } catch { /* no era JSON */ } } catch { throw new Fallo('red'); } finally { clearTimeout(t); }
  return { ok: r.ok, st: r.status, j };
}
async function llama(op, cuerpo) {
  const c = cfg(), r = await pideJson(`${c.auth}accounts:${op}?key=${encodeURIComponent(c.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(op === 'sendOobCode' ? { 'X-Firebase-Locale': window.CCi?.lang || 'es' } : {}) }, body: JSON.stringify(cuerpo) });
  if (r.ok) return r.j;
  const m = String(r.j?.error?.message || ''), k = m.split(/[ :]/)[0];
  if (!CODS[k]) console.warn('Cuentas:', r.st, m);
  throw new Fallo(CODS[k] || (r.st >= 500 ? 'red' : 'config'), m);
}
const abre = (u) => { idt = u.idToken; caduca = Date.now() + (Number(u.expiresIn) || 3600) * 1000; };
async function pase() {
  if (!ses) throw new Fallo('sesion');
  if (idt && Date.now() < caduca - 60e3) return idt;
  return pide ||= (async () => {
    const c = cfg(), de = ses, r = await pideJson(`${c.token}?key=${encodeURIComponent(c.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: de.rt }).toString() });
    if (!r.ok) {
      const cod = CODS[String(r.j?.error?.message || '').split(/[ :]/)[0]] || 'red';
      if ((cod === 'sesion' || cod === 'cerrada') && ses === de) salir();
      throw new Fallo(cod);
    }
    if (ses !== de) throw new Fallo('sesion');
    abre({ idToken: r.j.id_token, expiresIn: r.j.expires_in });
    if (r.j.refresh_token && r.j.refresh_token !== ses.rt) pon({ ...ses, rt: r.j.refresh_token });
    return idt;
  })().finally(() => { pide = null; });
}
// conPase: true, con el de la cuenta · false, sin pase · { anon, ...busca }, con la identidad anónima de este aparato
async function base(metodo, ruta, cuerpo, conPase = true) {
  const c = cfg(), q = new URLSearchParams(c.q);
  if (conPase) q.set('auth', conPase.anon || await pase());
  if (conPase.busca) for (const k in conPase.busca) q.set(k, JSON.stringify(conPase.busca[k]));
  const r = await pideJson(`${c.db}/${ruta}.json${String(q) ? '?' + q : ''}`, { method: metodo, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  if (r.ok) return r.j;
  if (conPase === true && /expired/i.test(String(r.j?.error))) { idt = ''; }
  throw new Fallo(r.st >= 500 ? 'red' : 'denegado', String(r.j?.error || r.st));
}

/** ¿Está libre ese usuario? true / false, o null si no se ha podido mirar. */
export async function libre(usuario) {
  try { const v = await base('GET', 'nombres/' + limpia(usuario).toLowerCase(), undefined, false); return v === null || v === ses?.uid; } catch { return null; }
}
const ficha = () => base('GET', 'usuarios/' + ses.uid);
const dentro = (f) => { const { falta, goo, ...s } = ses; pon({ ...s, usuario: f.usuario }); return f; };

/** Crea la cuenta y su ficha. Si la cuenta se crea pero la ficha no, se queda dentro con `falta` y basta con repetir completa(). */
export async function crear({ correo, clave, ...datos }) {
  correo = limpiaCorreo(correo);
  if (await libre(datos.usuario) === false) throw new Fallo('usuario');
  const u = await llama('signUp', { email: correo, password: limpiaClave(clave), returnSecureToken: true });
  abre(u); pon({ uid: u.localId, rt: u.refreshToken, correo, falta: 1 });
  const f = await completa(datos);
  pideConfirmar().catch((e) => console.warn('Cuentas: no ha salido el correo para confirmar.', e.message));   // se puede volver a pedir en «Mi cuenta»
  return f;
}
export async function completa({ usuario, nacimiento, perfil }) {
  usuario = limpia(usuario);
  const k = usuario.toLowerCase();
  try {
    await base('PATCH', '', { ['nombres/' + k]: ses.uid, ['usuarios/' + ses.uid]: { correo: ses.correo, usuario, nacimiento, alta: { '.sv': 'timestamp' }, perfil } });
  } catch (e) {
    if (e.c !== 'denegado') throw e;
    // Puede que se guardara en un intento anterior y no llegara la respuesta
    const ya = await ficha();
    if (ya) return dentro(ya);
    if (await libre(usuario) === false) throw new Fallo('usuario');
    console.warn('Cuentas: la base de datos no deja guardar la ficha. ¿Están puestas las reglas nuevas?', e.message);
    throw new Fallo('config');
  }
  return dentro({ usuario, nacimiento, perfil });
}
/** Entra en una cuenta. Devuelve su ficha, o null si aún le falta por completar. */
export async function entrar(correo, clave) {
  correo = limpiaCorreo(correo);
  const u = await llama('signInWithPassword', { email: correo, password: limpiaClave(clave), returnSecureToken: true });
  abre(u); pon({ uid: u.localId, rt: u.refreshToken, correo, falta: 1 });
  let f;
  try { f = await ficha(); } catch (e) { salir(); throw e; }   // se cortó a medias: que lo intente otra vez
  return f ? dentro(f) : null;
}
export async function olvido(correo) {
  try { await llama('sendOobCode', { requestType: 'PASSWORD_RESET', email: limpiaCorreo(correo) }); } catch (e) { if (e.c !== 'datos') throw e; }   // no se dice si ese correo tiene cuenta
}

// ---------- Confirmar el correo ----------
// Hace falta para comprar en la tienda (lo vigilan las reglas): así nadie usa para eso el correo de otra persona. Con Google ya viene confirmado.
const pone = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; } };
/** ¿Está confirmado el correo? Si aún no lo estaba, se vuelve a mirar por si acaba de hacerlo. */
export async function confirmado() {
  if (pone(await pase()).email_verified === true) return true;
  idt = '';
  return pone(await pase()).email_verified === true;
}
export const pideConfirmar = async () => llama('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: await pase() });

// ---------- Google ----------
// Google solo deja entrar desde un navegador de verdad, nunca desde dentro de una app. Por eso:
//   1. se le pide a Firebase la dirección de Google (googlePide), que trae una contraseña de un solo uso y un resguardo que no sale de aquí;
//   2. se abre: en la web, en esta misma pestaña; en la app de Android, en el navegador del móvil;
//   3. Google vuelve a google.html. Si es el mismo navegador, termina ahí. Si se pidió desde la app, google.html le deja el recado cifrado
//      en la base de datos y la app lo recoge. Sin el resguardo ese recado no sirve a nadie más.
const KG = 'pa.goog', DURA = 10 * 60e3;
/** Lo que se está esperando de Google, si se pidió hace menos de 10 minutos. */
export function googlePend() { try { const p = JSON.parse(localStorage.getItem(KG)); return p && p.st && p.sid && Date.now() - p.t < DURA ? p : null; } catch { return null; } }
/** ¿Se ha entrado desde otra ventana de este mismo navegador? */
export function entroFuera() { try { return !ses && !!localStorage.getItem('pa.cuenta'); } catch { return false; } }
export function googleDeja() { try { localStorage.removeItem(KG); } catch { /* */ } }
/** Dos cifras que salen a la vez en la app y en el navegador, para saber que se habla de lo mismo. */
export async function numero(st) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pa-num|' + st))); return 10 + (h[0] * 256 + h[1]) % 90; }
// vin: no es para entrar, sino para vincular Google a la cuenta con la que ya se está dentro (después se puede entrar de las dos formas)
export async function googlePide(sala = '', vin = false) {
  if (vin) await pase();   // si la sesión ya no vale, mejor saberlo antes de ir a Google
  const c = cfg(), r = await llama('createAuthUri', { providerId: 'google.com', continueUri: c.vuelta, authFlowType: 'CODE_FLOW', customParameter: { prompt: 'select_account', hl: 'es' } });
  let u, st = ''; try { u = new URL(r.authUri); st = u.searchParams.get('state') || ''; } catch { /* */ }
  if (!u || u.host !== c.gHost || !st || !r.sessionId) throw new Fallo('google');
  const p = { st, sid: r.sessionId, url: r.authUri, sala, num: await numero(st), t: Date.now(), ...(vin ? { vin: ses.uid } : null) };
  localStorage.setItem(KG, JSON.stringify(p));
  return p;
}
/** Termina de entrar con la dirección a la que ha vuelto Google. Devuelve la ficha, o null si la cuenta es nueva y falta completarla.
 *  Si era para vincularlo a la cuenta en la que ya se está, devuelve { vin: correo de Google }. */
export async function googleFin(vuelta) {
  const p = googlePend(), u = new URL(vuelta), q = u.searchParams;
  if (!p) throw new Fallo('google');
  if (q.get('state') !== p.st) throw new Fallo('google');
  if (q.has('error') || !q.get('code')) { googleDeja(); throw new Fallo(q.get('error') === 'access_denied' ? 'cancelado' : 'google'); }
  if (p.vin && ses?.uid !== p.vin) { googleDeja(); throw new Fallo('sesion'); }
  let r;
  try { r = await llama('signInWithIdp', { requestUri: u.origin + u.pathname + u.search, sessionId: p.sid, returnSecureToken: true, returnIdpCredential: true, ...(p.vin ? { idToken: await pase() } : null) }); } catch (e) {
    if (e.c !== 'red') googleDeja();
    throw p.vin && e.c === 'existe' ? new Fallo('cogida') : e.c === 'config' ? new Fallo('google', e.message) : e;
  }
  googleDeja();
  // Firebase contesta «bien» aunque no haya podido, y dice por qué en errorMessage
  const mal = r.errorMessage ? CODS[String(r.errorMessage).split(/[ :]/)[0]] || 'google' : '';
  if (mal && mal !== 'existe') throw new Fallo(mal, r.errorMessage);
  if (p.vin) {
    if (mal || r.needConfirmation || (r.localId && r.localId !== p.vin)) throw new Fallo('cogida');
    if (r.idToken) abre(r);
    if (r.refreshToken) pon({ ...ses, rt: r.refreshToken });
    return { vin: r.email || true };
  }
  if (r.needConfirmation || !r.idToken || !r.refreshToken) throw new Fallo('otra');
  abre(r); pon({ uid: r.localId, rt: r.refreshToken, correo: r.email, falta: 1, goo: 1 });
  let f = null;
  try { f = await ficha(); } catch (e) { salir(); throw e; }
  return f ? dentro(f) : null;
}
/** Con qué se puede entrar en esta cuenta: { google: correo de Google o '', clave: si tiene contraseña }. */
export async function metodos() {
  const r = await llama('lookup', { idToken: await pase() }), l = r?.users?.[0]?.providerUserInfo || [], go = l.find((x) => x.providerId === 'google.com');
  return { google: go ? go.email || ses?.correo || 'Google' : '', clave: l.some((x) => x.providerId === 'password') };
}
/** Ha entrado con Google y le ha salido una cuenta nueva, pero ya tenía otra: se quita la nueva, que está vacía, para poder vincular ese Google a la suya. */
export async function dejaVacia() {
  if (ses?.falta && ses.goo) try { if (!await ficha()) await llama('delete', { idToken: await pase() }); } catch (e) { console.warn('Cuentas:', e.message); }
  salir();
}
// El recado va en rec/<quien lo deja> = { i: a quién va (sale del resguardo), x: la dirección, cifrada }
const suAnon = () => pasaporte().catch(() => { throw new Fallo('red'); });
/** En el navegador: le deja a la app la dirección de vuelta. */
export async function googleManda(vuelta) {
  const u = new URL(vuelta), caja = await makeBox('google|' + u.searchParams.get('state')), a = await suAnon();
  await base('PUT', 'rec/' + a.uid, { i: caja.topic, x: await caja.seal(new TextEncoder().encode(u.href)) }, { anon: a.idt });
}
/** En la app: mira si el navegador ya ha dejado el recado; si está, lo recoge y lo borra. */
export async function googleMira() {
  const p = googlePend(); if (!p) return '';
  const caja = await makeBox('google|' + p.st), a = await suAnon(), l = await base('GET', 'rec', undefined, { anon: a.idt, busca: { orderBy: 'i', equalTo: caja.topic } });
  for (const de of Object.keys(l || {})) {
    const b = await caja.open(String(l[de]?.x)), t = b ? new TextDecoder().decode(b) : '';
    if (!t.startsWith(cfg().vuelta + '?')) continue;
    base('DELETE', 'rec/' + de, undefined, { anon: a.idt }).catch(() => {});
    return t;
  }
  return '';
}
// Al volver de Google a la página del juego: qué se estaba haciendo
const KV = 'pa.vengo';
export const vengo = (v) => { try { localStorage.setItem(KV, JSON.stringify({ ...v, t: Date.now() })); } catch { /* */ } };
export function deVuelta() { try { const v = JSON.parse(localStorage.getItem(KV)); localStorage.removeItem(KV); return v && Date.now() - v.t < DURA ? v : null; } catch { return null; } }

// ---------- Borrar la cuenta ----------
// Por seguridad hay que acabar de entrar: con contraseña se pide otra vez y con Google se vuelve a pasar por Google.
const KB = 'pa.borra';
export const borraPide = () => { try { localStorage.setItem(KB, JSON.stringify({ uid: ses.uid, t: Date.now() })); } catch { /* */ } };
/** ¿Se fue a Google para confirmar que quiere borrar esta cuenta? Solo se contesta una vez. */
export function borraVuelve() { try { const v = JSON.parse(localStorage.getItem(KB)); localStorage.removeItem(KB); return !!v && !!ses && v.uid === ses.uid && Date.now() - v.t < DURA; } catch { return false; } }
/** ¿Ha entrado hace menos de 4 minutos? */
export async function reciente() { return Date.now() / 1000 - pone(await pase()).auth_time < 240; }
/** Borra para siempre la ficha, el usuario y la cuenta. Con `clave`, entra otra vez antes para confirmar que es su dueño. */
export async function borraCuenta(clave) {
  if (!ses) throw new Fallo('sesion');
  if (clave) {
    const u = await llama('signInWithPassword', { email: ses.correo, password: limpiaClave(clave), returnSecureToken: true });
    if (u.localId !== ses.uid) throw new Fallo('datos');
    abre(u); pon({ ...ses, rt: u.refreshToken });
  }
  const uid = ses.uid, f = await ficha();   // si se cortó a medias en un intento anterior, la ficha ya no está
  if (f) try { await base('PATCH', '', { ['nombres/' + f.usuario.toLowerCase()]: null, ['cartera/' + uid]: null, ['usuarios/' + uid]: null }); } catch (e) {
    if (e.c !== 'denegado') throw e;
    console.warn('Cuentas: la base de datos no deja borrar la ficha. ¿Están puestas las reglas nuevas?', e.message);
    throw new Fallo('config');
  }
  pon({ ...ses, falta: 1 });
  await llama('delete', { idToken: await pase() });
  try { localStorage.removeItem(POR); localStorage.removeItem('pa.cart.' + uid); } catch { /* */ }
  salir();
}

export function salir() { idt = ''; caduca = 0; pon(null); }

// Los Cocotazos y las misiones (cartera.js). Solo los puede leer y escribir su dueño.
export const carteraLee = (uid) => base('GET', 'cartera/' + uid);
export const carteraPon = (uid, x) => base('PATCH', 'cartera/' + uid, { ...x, t: AHORA });
export const AHORA = { '.sv': 'timestamp' };   // la hora la pone la base de datos

// El animal y la ropa van con la cuenta: así salen iguales en cualquier móvil
const POR = 'pa.cuenta.perfil';   // cambio hecho sin conexión, por subir
export async function guardaPerfil(p) {
  if (!ses || ses.falta) return;
  const uid = ses.uid;
  try { localStorage.setItem(POR, uid); } catch { /* */ }
  await base('PUT', `usuarios/${uid}/perfil`, p);
  try { localStorage.removeItem(POR); } catch { /* */ }
}
/** Al abrir el juego: comprueba que la sesión sigue valiendo y trae el perfil (o sube el de aquí, si se cambió sin conexión). */
export async function repasa(perfil) {
  if (!ses) return null;
  if (ses.falta) { const f = await ficha(); return f ? dentro(f).perfil || null : null; }
  let por = null; try { por = localStorage.getItem(POR); } catch { /* */ }
  if (por === ses.uid) { await guardaPerfil(perfil); return null; }
  const f = await ficha();
  if (!f) { pon({ ...ses, falta: 1 }); return null; }
  if (f.usuario !== ses.usuario) dentro(f);
  return f.perfil || null;
}
