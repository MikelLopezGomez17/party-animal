// CoCo Party: la cartera de cada cuenta (Cocotazos y misiones), guardada en Firebase en cartera/<cuenta>.
// Se apunta primero en el móvil y se sube enseguida: si no hay conexión, no se pierde y se sube después.
// Si se ha jugado con la misma cuenta en otro móvil, se baja lo de allí y se vuelve a apuntar encima lo de aquí.
import { sesion, alCambiar, carteraLee, carteraPon, hayCuentas, confirmado, AHORA } from './cuenta.js';
import * as M from './misiones.js';
import { cosa, deTienda } from './catalogo.js';
import { deLogros, loDa } from './logros.js';

// Lo más que se puede ingresar de una vez y en 7 días (lo vigilan las reglas de Firebase). Haciendo todas las misiones no se
// llega; si alguna vez se pasara, lo que sobra espera y se ingresa después.
const TOPE = 600, TOPE_SEM = 1800, SEM = 7 * 864e5;
const deSem = (s) => (s && Number(s.t) > 0 && Number(s.n) >= 0 ? { t: Number(s.t), n: Number(s.n) } : null);
/** Lo ingresado esta semana y lo que aún cabe: { s: { t: cuándo empezó a contar, n }, cabe }. */
let relojMal = false;   // el móvil lleva mal la hora: la semana de antes aún no ha acabado
const semana = () => { const s = b.s && (relojMal || ahora() - b.s.t < SEM + 6e4) ? b.s : { t: AHORA, n: 0 }; return { s, cabe: Math.max(0, TOPE_SEM - s.n) }; };
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: vale hasta cerrar */ } };
const llave = (u) => 'pa.cart.' + u;
const oyen = new Set();
/** Avisa cuando cambia algo de la cartera. */
export const alMover = (f) => { oyen.add(f); return () => oyen.delete(f); };

// b: lo último que hay seguro en la cuenta (v = número de versión) · ops: lo apuntado desde entonces · c: las dos cosas juntas
let ult = null, clave = '';   // la partida que se está jugando y lo que ha dado
let uid = '', b = null, ops = [], c = null, sube = null, reloj = 0, falla = false, traido = false;
let desfase = Number(lee('pa.desf')) || 0;   // por si el móvil no lleva bien la hora
const ahora = () => Date.now() + desfase;
export const hoy = () => M.diaDe(ahora());
export const queda = () => M.queda(ahora());
const inventario = (x) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => v === true && /^[cregl]_[a-z0-9]+$/.test(k)));
/** La cartera tal como está en la cuenta. */
const deLaCuenta = (r, v) => ({ v, ...M.limpiaCartera(r || { m: 0, p: b.p }), inv: inventario(r?.inv), s: deSem(r?.s) });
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
  clearTimeout(reloj); uid = u; falla = false; traido = false; ops = []; b = null; c = null; ult = null; clave = '';
  if (u) {
    const g = lee(llave(u));
    b = { v: Number(g?.b?.v) || 0, ...M.limpiaCartera(g?.b), inv: inventario(g?.b?.inv), s: deSem(g?.b?.s) };
    ops = Array.isArray(g?.ops) ? g.ops.filter((o) => o && Number.isInteger(o.d)).slice(-40) : [];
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
    if (v !== b.v) { b = deLaCuenta(r, v); rehaz(); guarda(); avisa(); } else b.s = deSem(r?.s);
    const debe = (b.inv.r_focos ? 400 : 0) + (b.inv.e_chispa ? 900 : 0);
    if (debe && !c.p.dl) { ops.push({ o: 'dev', v: debe, d: hoy() }); rehaz(); guarda(); avisa(); }
    if (ops.length || b.p.de) sincroniza();
  } catch (e) { if (u === uid && e.c === 'denegado') { falla = true; avisa(); } }
}
function luego(ms) { clearTimeout(reloj); reloj = setTimeout(sincroniza, ms); }
export function sincroniza() {
  clearTimeout(reloj);
  if (!uid || sube || (!ops.length && !b?.p.de)) return sube;
  return sube = (async () => {
    const u = uid;
    try {
      if (!traido) { await trae0(u); if (!traido || u !== uid) return; }
      for (let i = 0; i < 6 && u === uid && (ops.length || b.p.de); i++) {
        const van = ops.length, n = copia({ m: b.m, p: b.p }); for (const o of ops) M.apunta(n, o);
        const { s, cabe } = semana(), mete = Math.min(n.p.de, TOPE, cabe, 999999 - n.m); n.m += mete; n.p.de -= mete;
        if (!van && !mete) break;
        let r;
        try { r = await carteraPon(u, { v: b.v + 1, m: n.m, s: { t: s.t, n: s.n + mete }, prog: JSON.stringify(n.p) }); } catch (e) {
          if (e.c !== 'denegado') throw e;
          const antes = b.v; traido = false; await trae0(u);
          if (u === uid && traido && b.v === antes && s.t === AHORA && b.s && !relojMal) { relojMal = true; continue; }
          if (u !== uid || !traido || b.v === antes) { falla = true; return; }   // las reglas no dejan: se queda en el móvil
          continue;   // se había subido algo desde otro móvil: encima de lo nuevo
        }
        if (u !== uid) return;
        falla = relojMal = false;
        const t = Number(r?.t); if (t > 1e12) { const d = t - Date.now(), nd = Math.abs(d) > 9e4 ? Math.round(d) : 0; if (nd !== desfase) { desfase = nd; pon('pa.desf', nd); } }
        b = { v: b.v + 1, ...n, inv: b.inv, s: deSem(r?.s) }; ops = ops.slice(van); rehaz(); guarda();
      }
    } catch (e) { if (e.c === 'denegado') falla = true; luego(45e3); } finally { sube = null; avisa(); }
  })();
}
async function trae0(u) {
  const r = await carteraLee(u); if (u !== uid) return;
  traido = true;
  const v = Number(r?.v) || 0; if (v !== b.v) { b = deLaCuenta(r, v); rehaz(); guarda(); } else b.s = deSem(r?.s);
}

// ---------- La tienda ----------
export const tienda = () => deTienda(M.semDe(hoy()));
/** ¿Es suyo? (lo comprado o regalado) */
export const tiene = (id) => { const x = cosa(id); return !!(x && b && (b.inv[x.c] || b.inv['g_' + id] || (x.r === 'g' && hecho(loDa(id)?.id)))); };
/** Los logros con lo que se lleva de cada uno. */
export const logros = () => (c ? deLogros(c.p, Object.keys(b.inv).filter((k) => k[0] !== 'g').length) : []);
export const hecho = (id) => logros().some((l) => l.id === id && l.ok);
let compra1 = null;
/** Compra algo. Necesita conexión: primero se sube lo ganado y luego, aparte, se paga. Devuelve '' si ya es suyo o por qué no: 'falta', 'espera', 'correo', 'red' o 'cuenta'. */
export function compra(id) { return compra1 ||= compra0(id).finally(() => { compra1 = null; avisa(); }); }
async function compra0(id) {
  const x = cosa(id), u = uid; if (!x || !x.v || !u) return 'cuenta';
  try {
    for (let i = 0; i < 5 && u === uid; i++) {
      while (sube) await sube;
      if (!traido) { await trae0(u); if (u !== uid) break; }
      if (tiene(id)) return '';
      if (ops.length || b.p.de) { await sincroniza(); if (!ops.length && b.p.de && b.m < x.v && !semana().cabe) return 'espera'; if (ops.length || (b.p.de && b.m < x.v)) { if (falla) return 'cuenta'; if (i) return 'red'; continue; } }
      if (b.m < x.v) return 'falta';
      if (!await confirmado()) return 'correo';
      if (u !== uid) break;
      let va; sube = new Promise((f) => { va = f; });   // mientras se paga no se sube nada más
      try {
        const r = await carteraPon(u, { v: b.v + 1, m: b.m - x.v, s: semana().s, u: x.c, prog: JSON.stringify(b.p), ['inv/' + x.c]: true });
        if (u !== uid) break;
        b = { ...b, v: b.v + 1, m: b.m - x.v, inv: { ...b.inv, [x.c]: true }, s: deSem(r?.s) }; falla = false; rehaz(); guarda();
        if (ops.length) luego(3e3);
        return '';
      } catch (e) {
        if (e.c !== 'denegado') { traido = false; throw e; }   // puede que sí haya llegado: la próxima vez se mira antes
        const antes = b.v; traido = false; await trae0(u);
        if (b.v === antes && !tiene(id)) return 'cuenta';
      } finally { sube = null; va(); }
    }
    return 'red';
  } catch (e) { return e.c === 'denegado' ? 'cuenta' : 'red'; }
}

/** Apunta algo y devuelve lo que se ha ganado con ello. */
function mete(op, prisa) {
  if (!uid) return [];
  op.d = hoy();
  const z = ops[ops.length - 1];
  if (op.o === 'lleva' && z && z.o === 'lleva' && z.g === op.g && z.d === op.d) ops[ops.length - 1] = op; else ops.push(op);   // lo nuevo ya incluye lo de antes
  const g = M.apunta(cartera(), op);
  guarda(); avisa();
  if (g.length || prisa) sincroniza(); else luego(40e3);
  return g;
}
export const cambia = (i) => { mete({ o: 'cambia', i }, true); };

// ---------- La partida ----------
/** Lo que ha dado esta partida: { g, gana: [...], antes: lo que llevaba al empezar }. */
export const dePartida = (g) => (ult && ult.g === g ? ult : null);
/** Mira la partida que manda la tablet (s) y apunta lo de este jugador. Devuelve lo que acaba de ganar. */
export function juega(s, yo) {
  if (!uid || !s || !yo || s.tr || typeof s.gid !== 'string' || !/^[a-z0-9]{1,12}$/.test(s.gid)) return [];
  if (!ult || ult.g !== s.gid) { ult = { g: s.gid, gana: [], antes: foto() }; if (s.rd === 1 && !cartera().p.g[s.gid]) mete({ o: 'entra', g: s.gid }); }
  const a = s.cu && s.cu[yo.id]; if (!a) return [];
  const k = s.gid + JSON.stringify(a); if (k === clave) return [];
  clave = k;
  const g = mete({ o: 'lleva', g: s.gid, a }, s.ph === 'over');
  if (g.length) { ult.gana.push(...g); guarda(); }
  return g;
}
const foto = () => { const x = cartera(); return { d: x.p.d, w: x.p.w, s: x.p.s, di: [...x.p.di], se: [...x.p.se] }; };

/** Al borrar la cuenta no se deja nada aquí. */
export function olvida(u) { try { localStorage.removeItem(llave(u)); } catch { /* */ } }

if (hayCuentas()) {
  alCambiar(empieza); empieza();
  addEventListener('online', () => { if (uid) trae(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) sincroniza(); else if (uid) trae(); });
}
