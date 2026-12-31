// CoCo Party: la cartera de cada cuenta (Cocotazos y misiones), guardada en Firebase en cartera/<cuenta>.
// Se apunta primero en el móvil y se manda enseguida lo que ha pasado al servidor, que es quien echa las cuentas de verdad (servidor/lib/cartera.js
// usa este mismo misiones.js). Si no hay conexión, no se pierde y se manda después.
import { sesion, alCambiar, carteraLee, servidor, hayCuentas, confirmado } from './cuenta.js';
import * as M from './misiones.js';
import { cosa, deTienda, novedades, temaDe, yaSalio, COSAS } from './catalogo.js';
import { deLogros, loDa } from './logros.js';

const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: vale hasta cerrar */ } };
const llave = (u) => 'pa.cart.' + u;
const oyen = new Set();
/** Avisa cuando cambia algo de la cartera. */
export const alMover = (f) => { oyen.add(f); return () => oyen.delete(f); };

// b: lo último que hay seguro en la cuenta (v = número de versión) · ops: lo apuntado desde entonces · c: las dos cosas juntas
let ult = null, clave = '';   // la partida que se está jugando y lo que ha dado
let uid = '', b = null, ops = [], c = null, sube = null, reloj = 0, toca = 0, falla = false, traido = false;
let desfase = Number(lee('pa.desf')) || 0;   // por si el móvil no lleva bien la hora
const ahora = () => Date.now() + desfase;
export const hoy = () => M.diaDe(ahora());
export const queda = () => M.queda(ahora());
const inventario = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => v === true && /^[cregl]_[a-z0-9]+$/.test(k)));
/** La cartera tal como está en la cuenta. */
const deLaCuenta = (r, v) => ({ v, ...M.limpiaCartera(r || { m: 0, p: b.p }), inv: inventario(r?.inv) });
const copia = (x) => JSON.parse(JSON.stringify(x));
const guarda = () => { if (uid) pon(llave(uid), { b, ops, ult }); };
let avisado = 0;
const avisa = () => { avisado ||= setTimeout(() => { avisado = 0; for (const f of oyen) f(); }, 0); };
function rehaz() { c = copia({ m: b.m, p: b.p }); for (const o of ops) M.apunta(c, o); }

/** La cartera de quien ha entrado, puesta en el día de hoy, o null si juega de invitado. */
export function cartera() { if (!c) return null; const d = hoy(); if (c.p.d !== d) M.alDia(c, d); return c; }
export const enCuenta = () => !falla;   // false: de momento solo está en este móvil

function empieza() {
  const s = sesion(), u = hayCuentas() && s && !s.falta ? s.uid : '';
  if (u === uid) return;
  clearTimeout(reloj); reloj = 0; uid = u; falla = false; traido = false; ops = []; b = null; c = null; ult = null; clave = '';
  if (u) {
    const g = lee(llave(u));
    b = { v: Number(g?.b?.v) || 0, ...M.limpiaCartera(g?.b), inv: inventario(g?.b?.inv) };
    ops = Array.isArray(g?.ops) ? g.ops.filter((o) => o && Number.isInteger(o.d)).slice(-300) : [];
    if (g?.ult && typeof g.ult.g === 'string' && Array.isArray(g.ult.gana) && g.ult.antes) ult = g.ult;
    rehaz(); trae();
  }
  avisa();
}
/** Baja lo que hay en la cuenta y, si aquí hay algo por subir, lo sube. */
export async function trae() {
  const u = uid; if (!u) return;
  const v0 = b.v;
  try {
    const r = await carteraLee(u);
    if (u !== uid || b.v !== v0) return;   // si mientras tanto se ha subido o comprado algo, lo leído ya es viejo
    traido = true; falla = false;
    const v = Number(r?.v) || 0;
    if (v !== b.v) { b = deLaCuenta(r, v); rehaz(); guarda(); avisa(); }
    if (b.p.de && !ops.length) ops.push({ o: 'nada', d: hoy() });   // quedaba algo por ingresar
    if (ops.length) sincroniza();
  } catch (e) { if (u === uid && e.c === 'denegado') { falla = true; avisa(); } }
}
/** Sube lo apuntado dentro de ms. Si ya había una subida pedida para antes, se queda esa: así en una partida larga no se va dejando para luego. */
function luego(ms) { const t = Date.now() + ms; if (reloj && toca <= t) return; clearTimeout(reloj); toca = t; reloj = setTimeout(sincroniza, ms); }
/** Lo que contesta el servidor es lo bueno: encima se vuelve a apuntar lo que haya pasado mientras tanto. */
function llega(r) {
  const t = Number(r.t); if (t > 1e12) { const d = t - Date.now(), nd = Math.abs(d) > 9e4 ? Math.round(d) : 0; if (nd !== desfase) { desfase = nd; pon('pa.desf', nd); } }
  b = deLaCuenta(r, Number(r.v) || 0); traido = true; falla = false; rehaz(); guarda();
}
export function sincroniza() {
  clearTimeout(reloj); reloj = 0;
  if (!uid || sube || !ops.length) return sube;
  return sube = (async () => {
    const u = uid;
    try {
      while (u === uid && ops.length) {
        const van = ops.slice(0, 50), r = await servidor('cartera', { ops: van });
        if (u !== uid) return;
        ops = ops.filter((o) => !van.includes(o)); llega(r);   // repetirlo no lo cuenta dos veces: si se pierde la respuesta, se manda otra vez y ya está
      }
    } catch (e) { if (u === uid) { if (e.c !== 'red') falla = true; if (e.c === 'datos') { ops = []; rehaz(); guarda(); } else luego(e.c === 'red' ? 45e3 : 3e5); } } finally { sube = null; avisa(); }
  })();
}

// ---------- La tienda ----------
export const tienda = () => deTienda(M.semDe(hoy()));
/** Lo nuevo de este mes, o null si no hay, y el tema de esta semana (mas = 1: el de la que viene), o null. */
export const delMes = () => novedades(hoy());
export const tema = (mas = 0) => temaDe(M.semDe(hoy()) + mas);
/** Lo que ya se ha podido conseguir alguna vez: lo de los meses que vienen ni se enseña ni se cuenta. */
export const haSalido = (x) => yaSalio(x, hoy()) || tiene(x.id);
export const salidas = () => COSAS.filter(haSalido);
/** ¿Es suyo? (lo comprado o regalado) */
export const tiene = (id) => { const x = cosa(id); return !!(x && b && (b.inv[x.c] || b.inv['g_' + id] || (x.r === 'g' && hecho(loDa(id)?.id)))); };
/** Los logros con lo que se lleva de cada uno. */
export const logros = () => (c ? deLogros(c.p, Object.keys(b.inv).filter((k) => k[0] !== 'g').length) : []);
export const hecho = (id) => logros().some((l) => l.id === id && l.ok);
let compra1 = null;
/** Compra algo. Necesita conexión: primero se manda lo ganado y luego se paga. Devuelve '' si ya es suyo o por qué no: 'falta', 'correo', 'retirado', 'red' o 'cuenta'. */
export function compra(id) { return compra1 ||= compra0(id).finally(() => { compra1 = null; avisa(); }); }
async function compra0(id) {
  const x = cosa(id), u = uid; if (!x || !x.v || !u) return 'cuenta';
  if (tiene(id)) return '';
  try {
    while (sube) await sube;
    if (ops.length) { await sincroniza(); if (ops.length) return falla ? 'cuenta' : 'red'; }
    if (!await confirmado()) return 'correo';
    if (u !== uid) return 'red';
    const r = await servidor('compra', { id });
    if (u !== uid) return 'red';
    llega(r); if (ops.length) luego(3e3);
    return '';
  } catch (e) { return ['falta', 'correo', 'retirado', 'red'].includes(e.c) ? e.c : 'cuenta'; }
}

/** Un pack de Cocotazos pagado en la app (monedero.js): el servidor mira el recibo y lo suma una sola vez. Devuelve lo que ha contestado: mas son los que han entrado ahora. */
export async function abona(tienda, recibo, prod) {
  const u = uid; while (sube) await sube;
  const r = await servidor('cocos', { tienda, recibo, prod });
  if (u === uid && r.m !== undefined) { llega(r); if (ops.length) luego(3e3); avisa(); }
  return r;
}

/** Apunta algo y devuelve lo que se ha ganado con ello. */
function mete(op, prisa) {
  if (!uid) return [];
  op.d = hoy();
  const z = ops[ops.length - 1];
  if (op.o === 'lleva' && z && z.o === 'lleva' && z.g === op.g && z.d === op.d) ops[ops.length - 1] = op; else ops.push(op);   // lo nuevo ya incluye lo de antes
  const g = M.apunta(cartera(), op);
  guarda(); avisa();
  if (g.length || prisa) sincroniza(); else luego(falla ? 3e5 : 15e3);
  return g;
}
export const cambia = (i) => { mete({ o: 'cambia', i }, true); };

// ---------- Récords y reto del día (marcas.js) ----------
export const marca = (op) => { mete({ o: 'marca', ...op }); };
/** El reto de hoy, conseguido: lo que se gana con ello. */
export const logra = () => mete({ o: 'reto' }, true);

// ---------- La partida ----------
/** Lo que ha dado esta partida: { g, gana: [...], antes: lo que llevaba al empezar }. */
export const dePartida = (g) => (ult && ult.g === g ? ult : null);
/** Mira la partida que manda la tablet (s) y apunta lo de este jugador. Devuelve lo que acaba de ganar. */
export function juega(s, yo) {
  if (!uid || !s || !yo || s.tr || typeof s.gid !== 'string' || !/^[a-z0-9]{1,12}$/.test(s.gid)) return [];
  if (!ult || ult.g !== s.gid) { ult = { g: s.gid, gana: [], antes: foto() }; if (s.rd === 1 && !cartera().p.g[s.gid]) mete({ o: 'entra', g: s.gid }); }
  const a = s.cu && s.cu[yo.id]; if (!a) return [];
  const k = s.gid + JSON.stringify(a), fin = s.ph === 'over';
  if (k === clave) { if (fin && !ult.fin) { ult.fin = 1; guarda(); sincroniza(); } return []; }   // se acabó sin nada nuevo: lo que quedara por subir, ya
  clave = k; if (fin) ult.fin = 1;
  const g = mete({ o: 'lleva', g: s.gid, a }, fin);
  if (g.length) { ult.gana.push(...g); guarda(); }
  return g;
}
const foto = () => { const x = cartera(); return { d: x.p.d, w: x.p.w, s: x.p.s, di: [...x.p.di], se: [...x.p.se] }; };

// ---------- La misma cuenta en dos aparatos ----------
// Cada uno sube lo suyo enseguida y, de vez en cuando, mira qué versión hay en la cuenta (un numerito): si ha cambiado, se baja la cartera.
// Con el perfil, la tienda o las misiones a la vista mira más a menudo; si no cambia nada va espaciando, y en mitad de una partida no mira.
let cerca = () => 0, vistazo = 0, veces = 0, era = 0;
/** f() dice si hay que mirar: 2 con las misiones, la tienda o el perfil abiertos, 1 en los menús o con la partida acabada, y 0 si no. */
export const alMirar = (f) => { cerca = f; ojea(3e3); };
/** Mira ya (al volver al inicio o al abrir las misiones) y sigue un rato deprisa. */
export function ojea(ms = 0) { if (!hayCuentas()) return; veces = 0; clearTimeout(vistazo); vistazo = setTimeout(mira, ms); }
async function mira() {
  const n = document.hidden || !uid ? 0 : Number(cerca()) || 0; if (n > era) veces = 0; era = n;
  if (n && b && !sube && !falla) {
    const u = uid;
    try { const v = Number(await carteraLee(u + '/v')) || 0; if (u === uid && v > b.v) { veces = 0; await trae(); } } catch { veces += 6; }
  }
  veces++; clearTimeout(vistazo); vistazo = setTimeout(mira, !n ? 5e3 : n > 1 ? (veces < 24 ? 5e3 : 20e3) : veces < 10 ? 9e3 : 45e3);
}

/** Al borrar la cuenta no se deja nada aquí. */
export function olvida(u) { try { localStorage.removeItem(llave(u)); } catch { /* */ } }

if (hayCuentas()) {
  alCambiar(empieza); empieza();
  addEventListener('online', () => { if (uid) trae(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) sincroniza(); else if (uid) trae(); });
}
