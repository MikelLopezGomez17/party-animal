// CoCo Party: cuentas de jugador (correo y contraseña, o Google).
// - La contraseña solo viaja, cifrada, a Firebase Authentication, que es quien la guarda (ni nosotros ni la base de datos la vemos).
// - En la base de datos cada cuenta tiene una ficha, siempre con la misma forma:
//     usuarios/<id> = { correo, usuario, nacimiento: 'AAAA-MM-DD', alta: <ms>, perfil: { nm, an, co, h, e, n } }
//     nombres/<usuario en minúsculas> = <id>      (para que no haya dos usuarios iguales)
//     cartera/<id> = { v, m: Cocotazos, t, prog: misiones, inv }   (ver cartera.js)
//   Todo eso lo escribe solo nuestro servidor (servidor/); el juego lo lee y se lo pide. A mano solo se puede cambiar el perfil.
import { NET, ownNet, makeBox, pasaporte } from './net.js';
import { DE_PANTALLA } from './red.js';
import { SITE, API, SERVIDOR } from './sitio.js';
import { directo } from './directo.js';

export const CUENTAS = {
  key: NET.key, auth: NET.auth, token: NET.token, db: NET.db,   // están en net.js
  q: '',
  // Entrar con Google: se enciende cuando está activado en Firebase y esta dirección está dada de alta en Google
  google: false,
  // Desde las apps de las tiendas, Google vuelve a otra página que devuelve a la app directamente
  vuelta: SITE + (window.PATienda ? 'google-app.html' : 'google.html'),
  gHost: 'accounts.google.com',
};
const cfg = () => ({ ...CUENTAS, ...(globalThis.PA_CUENTAS || {}) });
/** La página a la que vuelve Google. */
export const vuelve = () => cfg().vuelta;
/** ¿Se puede tener cuenta aquí? Solo fuera de Claude y con la clave puesta. */
export const hayCuentas = () => ownNet() && !!cfg().key && !DE_PANTALLA;   // (en la página que da una pantalla sin internet no se puede entrar)
export const hayGoogle = () => hayCuentas() && !!cfg().google;
/** «Continuar con Apple» lo hace el propio iPhone, sin salir del juego (en los demás aparatos no está). */
export const hayApple = () => hayCuentas() && typeof window.PATienda?.apple === 'function';

import { limpia, limpiaCorreo, limpiaClave } from './validar.js';
export * from './validar.js';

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
  apple: 'No se ha podido entrar con Apple. Prueba otra vez.',
  sesion: 'Tu sesión ha caducado. Entra otra vez.',
  usuario: 'Ese usuario ya está cogido.',
  nombre: 'Ese nombre no se puede usar',
  edad: 'Revisa tu fecha de nacimiento.',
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
async function llama(op, cuerpo, v2) {
  const c = cfg(), r = await pideJson(`${v2 ? c.auth.replace('/v1/', '/v2/') : c.auth}accounts:${op}?key=${encodeURIComponent(c.key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(op === 'sendOobCode' ? { 'X-Firebase-Locale': window.CCi?.lang || 'es' } : {}) }, body: JSON.stringify(cuerpo) });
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

/** Le pide algo a nuestro servidor. `anon`: con la identidad de este aparato en vez de con la cuenta. Si dice que no, el fallo lleva por qué (c). */
export async function servidor(que, cuerpo = {}, anon = false) {
  if (!SERVIDOR) return directo(que, cuerpo, { uid: ses.uid, correo: ses.correo, base, ficha, libre, Fallo, borraPase: async () => { pon({ ...ses, falta: 1 }); await llama('delete', { idToken: await pase() }); } });
  for (let i = 0; ; i++) {
    const t = anon ? (await suAnon()).idt : await pase();
    const r = await pideJson(API + que, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(cuerpo) });
    if (r.ok && r.j) return r.j;
    const c = r.j?.e;
    if (c === 'sesion' && !anon && !i) { idt = ''; continue; }   // el pase acaba de caducar: con otro
    if (!c || c === 'fallo' || c === 'tienda') throw new Fallo(r.st === 404 ? 'config' : 'red', 'servidor ' + r.st);
    throw new Fallo(c, que + ': ' + c);
  }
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
export const completa = async ({ usuario, nacimiento, perfil }) => dentro(await servidor('alta', { usuario: limpia(usuario), nacimiento, perfil }));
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
// Hace falta para comprar en la tienda (lo mira el servidor): así nadie usa para eso el correo de otra persona. Con Google ya viene confirmado.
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
//   3. (apps de las tiendas) Google vuelve a google-app.html, que abre la app con la respuesta: cuentaui.js, paGoogle().
//   3. (lo demás) Google vuelve a google.html. Si es el mismo navegador, termina ahí. Si se pidió desde la app, google.html le deja el recado cifrado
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
/** Entrar con Apple. d: { token, nonce } del iPhone; `nonce` es de un solo uso y Apple lo firma dentro del token. Devuelve su ficha, o null si falta el nombre. */
export async function appleFin(d) {
  let r;
  try { r = await llama('signInWithIdp', { requestUri: 'http://localhost', returnSecureToken: true, returnIdpCredential: true, postBody: new URLSearchParams({ id_token: d.token, nonce: d.nonce, providerId: 'apple.com' }).toString() }); } catch (e) { throw e.c === 'config' ? new Fallo('apple', e.message) : e; }
  const mal = r.errorMessage ? CODS[String(r.errorMessage).split(/[ :]/)[0]] || 'apple' : '';
  if (mal && mal !== 'existe') throw new Fallo(mal, r.errorMessage);
  if (r.needConfirmation || !r.idToken || !r.refreshToken) throw new Fallo('otra');
  const era = ses?.uid === r.localId && !ses.falta ? ses.usuario : '';   // vuelve a entrar en la suya (para borrarla)
  abre(r); pon({ uid: r.localId, rt: r.refreshToken, correo: r.email, ...(era ? { usuario: era } : { falta: 1 }) });
  let f = null;
  try { f = await ficha(); } catch (e) { if (!era) salir(); throw e; }
  return f ? dentro(f) : null;
}
/** Al borrar la cuenta, Apple pide que el juego deje también de tener permiso allí. */
export async function appleOlvida(code) {
  if (code) try { await llama('revokeToken', { providerId: 'apple.com', tokenType: 'CODE', token: code, idToken: await pase() }, true); } catch (e) { console.warn('Apple:', e.message); }
}
/** Con qué se puede entrar en esta cuenta: { google: correo de Google o '', apple, clave: si tiene contraseña }. */
export async function metodos() {
  const r = await llama('lookup', { idToken: await pase() }), l = r?.users?.[0]?.providerUserInfo || [], go = l.find((x) => x.providerId === 'google.com');
  return { apple: l.some((x) => x.providerId === 'apple.com'), google: go ? go.email || ses?.correo || 'Google' : '', clave: l.some((x) => x.providerId === 'password') };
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
  const uid = ses.uid;
  await servidor('borra');
  try { localStorage.removeItem(POR); localStorage.removeItem('pa.cart.' + uid); } catch { /* */ }
  salir();
}

export function salir() { idt = ''; caduca = 0; pon(null); }

// Los Cocotazos y las misiones (cartera.js). Solo los puede leer su dueño y solo los cambia el servidor.
export const carteraLee = (uid) => base('GET', 'cartera/' + uid);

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
