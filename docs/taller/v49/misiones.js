// CoCo Party: las misiones de la cuenta y los Cocotazos que dan. Aquí solo hay cuentas y listas (nada de pantalla ni de red).
// - Cada día salen 3 (una fácil, una normal y una difícil), iguales para todo el mundo, y cada lunes otras 3 de la semana.
// - Ninguna del día vuelve antes de 14 días: hay 15 de cada tipo y otras 15 de recambio, que solo salen al cambiar una.
// - Los números están puestos simulando partidas: la fácil sale casi siempre en una partida; la difícil, en una o dos.
// La partida cuenta lo que hace cada uno (cu en rules.js) y aquí se convierte en misiones hechas.

import { deLogros } from './logros.js';

export const MONEDA = 'Cocotazos';
/** «1 Cocotazo», «25 Cocotazos». */
export const cocos = (n) => `${Number(n).toLocaleString('es-ES')} ${n === 1 ? 'Cocotazo' : MONEDA}`;
export const VALE = { dia: [20, 25, 30], cofre: 25, sem: [120, 150, 180], racha3: 20, racha7: 50, reto: 20 };

// Cada misión: [qué se cuenta, cuánto, texto]. Van en grupos de 5 días sin repetir tema el mismo día.
const FACIL = [
  ['anda', 60, 'Recorre 60 casillas'], ['seis', 3, 'Saca 3 seises con los dados'], ['gana', 1, 'Gana un minijuego'], ['intacto', 8, 'Juega 8 turnos'], ['parti', 1, 'Termina una partida'],
  ['mini', 4, 'Juega 4 minijuegos'], ['tiendas', 3, 'Pasa por 3 tiendas'], ['dobles', 1, 'Saca dobles con los dados'], ['monmg', 15, 'Gana 15 Monedas Doradas en minijuegos'], ['ultimo', 1, 'Queda el último en un minijuego. Sin querer, claro'],
  ['compra', 1, 'Compra un objeto en una tienda'], ['brilla', 4, 'Cae en 4 casillas de trébol o de bolsa de monedas'], ['atajo', 1, 'Métete por un atajo'], ['sorp', 2, 'Juega 2 minijuegos con sorpresa'], ['reta', 2, 'Juega 2 Retos'],
];
const NORMAL = [
  ['mini', 8, 'Juega 8 minijuegos'], ['reto', 2, 'Gana 2 Retos'], ['compra', 2, 'Compra 2 objetos en las tiendas'], ['brilla', 7, 'Cae en 7 casillas de trébol o de bolsa de monedas'], ['vuela', 1, 'Cae en un turbo, un géiser o un tobogán'],
  ['anda', 100, 'Recorre 100 casillas'], ['gana', 3, 'Gana 3 minijuegos'], ['secreta', 1, 'Cumple una misión secreta'], ['seis', 6, 'Saca 6 seises con los dados'], ['paz', 2, 'Cae en 2 casillas tranquilas'],
  ['usa', 1, 'Usa un objeto de la tienda'], ['dobles', 3, 'Saca dobles 3 veces'], ['monmg', 30, 'Gana 30 Monedas Doradas en minijuegos'], ['vuelta', 1, 'Da una vuelta entera a la isla'], ['tiendas', 6, 'Pasa por 6 tiendas'],
];
const DIFICIL = [
  ['monmg', 45, 'Gana 45 Monedas Doradas en minijuegos'], ['usa', 2, 'Usa 2 objetos de la tienda'], ['secreta', 2, 'Cumple 2 misiones secretas'], ['junto', 1, 'Acaba un turno en la misma casilla que otro animal'], ['honor', 1, 'Llévate un premio al final de la partida'],
  ['victo', 1, 'Gana una partida'], ['reto', 4, 'Gana 4 Retos'], ['atajo', 3, 'Métete por 3 atajos'], ['amigo', 1, 'Termina una partida con otra persona'], ['agua', 1, 'Que te pille una ola, un remolino o la marea'],
  ['gana', 5, 'Gana 5 minijuegos'], ['tesoro', 1, 'Abre el cofre del tesoro o llévate el Botín'], ['anda', 160, 'Recorre 160 casillas'], ['mini', 14, 'Juega 14 minijuegos'], ['peli', 2, 'Cae en 2 casillas de peligro: tiburón, piedras, arenas o lava'],
];
const RECAMBIO = [
  ['tiendas', 4, 'Pasa por 4 tiendas'], ['dobles', 2, 'Saca dobles 2 veces'], ['atajo', 2, 'Métete por 2 atajos'], ['sorp', 3, 'Juega 3 minijuegos con sorpresa'], ['reta', 3, 'Juega 3 Retos'],
  ['brilla', 5, 'Cae en 5 casillas de trébol o de bolsa de monedas'], ['reta', 4, 'Juega 4 Retos'], ['tiro', 1, 'Baja del volcán en tirolina'], ['intacto', 12, 'Juega 12 turnos'], ['caos', 1, 'Cae en una casilla de Caos'],
  ['reto', 1, 'Gana un Reto'], ['seis', 4, 'Saca 4 seises con los dados'], ['paz', 1, 'Cae en una casilla tranquila'], ['cactus', 1, 'Pínchate con un cactus'], ['intacto', 10, 'Juega 10 turnos'],
];
const SEMANA = [
  [['parti', 3, 'Termina 3 partidas'], ['anda', 400, 'Recorre 400 casillas'], ['mini', 30, 'Juega 30 minijuegos'], ['tiendas', 18, 'Pasa por 18 tiendas'], ['dist', 6, 'Juega a 6 minijuegos distintos']],
  [['gana', 12, 'Gana 12 minijuegos'], ['monmg', 120, 'Gana 120 Monedas Doradas en minijuegos'], ['secreta', 5, 'Cumple 5 misiones secretas'], ['compra', 7, 'Compra 7 objetos en las tiendas'], ['atajo', 8, 'Métete por 8 atajos']],
  [['victo', 2, 'Gana 2 partidas'], ['reto', 12, 'Gana 12 Retos'], ['amigo', 3, 'Termina 3 partidas con otra persona'], ['gequipo', 5, 'Gana 5 minijuegos en equipo (con 3 o 4 jugadores; valen los bots)'], ['honor', 4, 'Llévate 4 premios al final de las partidas']],
];
export const LISTAS = { FACIL, NORMAL, DIFICIL, RECAMBIO, SEMANA };

// ---------- Fechas ----------
// El día cambia a las 12 de la noche en España, para que a todos les toque lo mismo a la vez.
const FECHA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });
const HORA = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const diaDe = (ms) => Math.floor(Date.parse(FECHA.format(ms) + 'T00:00:00Z') / 864e5);
export const semDe = (dia) => Math.floor((dia + 3) / 7);   // empieza en lunes
/** Lo que queda para las misiones nuevas: { h, m } de las del día y los días que le quedan a la semana. */
export function queda(ms) {
  const [h, m] = HORA.format(ms).split(':').map(Number), t = 1440 - h * 60 - m, d = diaDe(ms);
  return { h: Math.floor(t / 60), m: t % 60, dias: 7 - ((d + 3) % 7) };
}

// ---------- Qué toca ----------
// En cada grupo de 5 días la normal y la difícil se van corriendo un puesto, para que los tríos no sean siempre iguales.
const corre = (i, c) => Math.floor(i / 5) * 5 + ((i % 5) + c) % 5;
const mis = ([k, n, x], v) => ({ k, n, x, v });
export function deHoy(dia) {
  const i = ((dia % 15) + 15) % 15, c = Math.floor(dia / 15);
  return [mis(FACIL[i], VALE.dia[0]), mis(NORMAL[corre(i, c)], VALE.dia[1]), mis(DIFICIL[corre(i, Math.floor(c / 5))], VALE.dia[2])];
}
export const recambio = (dia) => RECAMBIO[((dia % 15) + 15) % 15];
export function deSemana(sem) {
  const i = sem % 5, c = Math.floor(sem / 5);
  return [mis(SEMANA[0][i], VALE.sem[0]), mis(SEMANA[1][(i + c) % 5], VALE.sem[1]), mis(SEMANA[2][(i + Math.floor(c / 5)) % 5], VALE.sem[2])];
}

// ---------- La cartera ----------
// m: Cocotazos. p: { d, w: día y semana de lo apuntado · di, se: lo que se lleva de cada misión · s: cuál se ha cambiado (-1 ninguna)
//   rec: récords { minijuego: marca, o [mejor racha, la de ahora] } · rd: último día con el reto conseguido
//   j: minijuegos distintos de esta semana · r: [días seguidos, último día] · g: { partida: lo ya contado } · h: totales de siempre · de: por ingresar }
export const vacia = () => ({ m: 0, p: { d: 0, w: 0, di: [0, 0, 0], s: -1, se: [0, 0, 0], j: [], r: [0, 0], g: {}, h: {}, de: 0 } });
const num = (x, mx = 1e7) => { const v = Math.floor(Number(x)); return v > 0 ? Math.min(v, mx) : 0; };
const tres = (a) => [0, 1, 2].map((i) => num(Array.isArray(a) ? a[i] : 0));
const cont = (o) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 120)) if (/^[a-z0-9_]{1,16}$/.test(k) && num(o[k])) r[k] = num(o[k]); return r; };
const esM = (v) => typeof v === 'number' && v >= 0 && v < 1e6;
const recs = (r) => { const l = Object.entries(r && typeof r === 'object' ? r : {}).filter(([k, v]) => /^[a-z]{2,12}$/.test(k) && (esM(v) || (Array.isArray(v) && v.length === 2 && v.every(esM)))).slice(0, 80); return l.length ? { rec: Object.fromEntries(l) } : {}; };
/** Una marca nueva encima de la que había (x): se queda la mejor. m: gana la más baja · r: son victorias seguidas, [la mejor racha, la de ahora]. */
export const juntaMarca = (x, { v, m, r }) => (r ? [Math.max(v, Array.isArray(x) ? x[0] : 0), v] : typeof x !== 'number' ? v : m ? Math.min(x, v) : Math.max(x, v));
/** Deja una cartera leída con la forma buena, venga como venga. */
export function limpiaCartera(c) {
  let p = c?.p ?? c?.prog; if (typeof p === 'string') try { p = JSON.parse(p); } catch { p = null; }
  p = p && typeof p === 'object' ? p : {};
  const g = {}; if (p.g && typeof p.g === 'object') for (const k of Object.keys(p.g).slice(-3)) if (/^[a-z0-9]{1,12}$/.test(k)) g[k] = cont(p.g[k]);
  return { m: num(c?.m, 999999), p: { d: num(p.d), w: num(p.w), di: tres(p.di), s: [0, 1, 2].includes(p.s) ? p.s : -1, se: tres(p.se), j: Array.isArray(p.j) ? p.j.filter((x) => typeof x === 'string' && x.length < 16).slice(0, 40) : [], r: [num(p.r?.[0]), num(p.r?.[1])], g, h: cont(p.h), de: num(p.de, 1e6), ...(p.dl ? { dl: 1 } : {}), ...recs(p.rec), ...(num(p.rd) ? { rd: num(p.rd) } : {}) } };
}
/** Las misiones del día de esta cartera (con el cambio hecho) y lo que lleva de cada una. */
export function misDia(c) {
  const l = deHoy(c.p.d);
  if (c.p.s >= 0) { const [k, n, x] = recambio(c.p.d); l[c.p.s] = { k, n, x, v: l[c.p.s].v, rec: 1 }; }
  return l.map((m, i) => ({ ...m, c: Math.min(m.n, c.p.di[i]), ok: c.p.di[i] >= m.n }));
}
export const misSem = (c) => deSemana(c.p.w).map((m, i) => ({ ...m, c: Math.min(m.n, c.p.se[i]), ok: c.p.se[i] >= m.n }));
/** Pone la cartera en el día que es: misiones nuevas a cero. */
export function alDia(c, d) {
  const w = semDe(d);
  if (c.p.d !== d) { c.p.d = d; c.p.di = [0, 0, 0]; c.p.s = -1; }
  if (c.p.w !== w) { c.p.w = w; c.p.se = [0, 0, 0]; c.p.j = []; }
}
export const diasSeguidos = (c) => (c.p.r[1] >= c.p.d - 1 ? c.p.r[0] : 0);

/**
 * Apunta algo en la cartera (la cambia) y devuelve lo que se ha ganado: [{ q: 'dia'|'sem'|'cofre'|'racha'|'logro', x, v }].
 *   { o: 'entra', d, g }    ha empezado la partida g: se cuenta desde cero
 *   { o: 'lleva', d, g, a } lo que lleva en la partida g (a = total desde que empezó, no lo de ahora)
 *   { o: 'cambia', d, i }   cambia la misión i de hoy
 *   { o: 'marca', d, i, v, m?, r? } un récord del minijuego i · { o: 'reto', d } el reto del día, conseguido
 * Se puede repetir lo mismo sin que cuente dos veces.
 */
export function apunta(c, op) {
  alDia(c, op.d);
  const p = c.p, gana = [];
  if (op.o === 'cambia') { if (p.s < 0 && !misDia(c)[op.i].ok) { p.s = op.i; p.di[op.i] = 0; } return gana; }
  const guarda = (a) => { delete p.g[op.g]; p.g[op.g] = a; const k = Object.keys(p.g); while (k.length > 3) delete p.g[k.shift()]; };
  if (op.o === 'dev') { if (!p.dl) { p.dl = 1; p.de += num(op.v, 1300); } return gana; }   // se devuelve lo que costaron las luces del podio, que ya no están
  if (op.o === 'marca') { if (/^[a-z]{2,12}$/.test(op.i) && esM(op.v)) (p.rec ||= {})[op.i] = juntaMarca(p.rec?.[op.i], op); return gana; }
  if (op.o === 'reto') { if (p.rd !== p.d) { p.rd = p.d; p.de += VALE.reto; gana.push({ q: 'reto', x: 'Reto del día', v: VALE.reto }); } return gana; }
  if (op.o === 'entra') { if (!p.g[op.g]) guarda({}); return gana; }
  if (op.o !== 'lleva') return gana;
  const a = cont(op.a), ya = p.g[op.g];
  guarda(a);
  if (!ya) return gana;   // ha entrado con la partida empezada: lo de antes no es suyo
  const mas = {};
  for (const k in a) { const v = a[k] - (ya[k] || 0); if (v > 0) mas[k] = v; }
  const cobra = (q, x, v) => { p.de += v; gana.push({ q, x, v }); };
  const hoy = misDia(c), sem = misSem(c), tenia = deLogros(p).map((l) => l.ok);
  for (const k in mas) {
    if (k.startsWith('j_')) { const id = k.slice(2); if (!p.j.includes(id)) p.j.push(id); }
    p.h[k] = num((p.h[k] || 0) + mas[k]);
  }
  hoy.forEach((m, i) => { if (m.ok || !mas[m.k]) return; p.di[i] = Math.min(m.n, p.di[i] + mas[m.k]); if (p.di[i] >= m.n) cobra('dia', m.x, m.v); });
  sem.forEach((m, i) => { if (m.ok) return; p.se[i] = Math.min(m.n, m.k === 'dist' ? p.j.length : p.se[i] + (mas[m.k] || 0)); if (p.se[i] >= m.n) cobra('sem', m.x, m.v); });
  if (gana.some((x) => x.q === 'dia')) {
    if (misDia(c).every((m) => m.ok)) cobra('cofre', 'Las tres del día', VALE.cofre);
    if (p.r[1] !== p.d) {   // la primera del día alarga la racha
      p.r = [p.r[1] === p.d - 1 ? p.r[0] + 1 : 1, p.d];
      p.h.racha = Math.max(p.h.racha || 0, p.r[0]);
      const n = p.r[0] % 7;
      if (n === 3 || n === 0) cobra('racha', `${p.r[0]} días seguidos`, n ? VALE.racha3 : VALE.racha7);
    }
  }
  deLogros(p).forEach((l, i) => { if (l.ok && !tenia[i]) gana.push({ q: 'logro', x: l.nm, v: 0, id: l.id }); });
  return gana;
}
/** Lo que tiene, contando lo que aún está por ingresar. */
export const saldo = (c) => c.m + c.p.de;
