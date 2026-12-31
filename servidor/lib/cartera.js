// CoCo Party, servidor: los Cocotazos. El juego cuenta qué ha pasado en la partida y aquí se decide lo que vale; nadie más puede escribir
// en cartera/<cuenta> ni en su inventario.
//   cartera/<uid> = { v, m, t, prog, inv, n: { d: día, p: partidas empezadas hoy }, pag: los packs pagados (monedas.js) }
import { db, lee, No } from './base.js';
import { apunta, limpiaCartera, diaDe, semDe } from '../comun/misiones.js';
import { cosa, deTienda } from '../comun/catalogo.js';

const PARTIDAS = 20;   // las que cuentan en un día
// Lo más que se puede llevar de cada cosa en una sola partida. Muy por encima de lo normal: solo frena a quien se lo invente.
const TOPE = { parti: 1, victo: 1, amigo: 1, anda: 900, monmg: 700, mini: 60, gana: 60, gequipo: 60, honor: 6 }, RESTO = 120;
const DE_CASA = new Set(['racha', 'dist', 'cosas']);   // estas las lleva el servidor
const cuantos = (a) => {
  const r = {};
  if (a && typeof a === 'object' && !Array.isArray(a)) for (const k of Object.keys(a).slice(0, 80)) {
    const v = Math.floor(Number(a[k]));
    if (/^[a-z0-9_]{1,16}$/.test(k) && !DE_CASA.has(k) && v > 0) r[k] = Math.min(v, TOPE[k] ?? RESTO);
  }
  return r;
};
/** Solo lo que tiene la forma buena, y con el día de verdad: ni del futuro ni de hace más de tres días. */
export function limpiaOps(ops, hoy) {
  if (!Array.isArray(ops)) throw new No('datos');
  return ops.slice(0, 60).map((o) => {
    if (!o || typeof o !== 'object') return null;
    const d = Math.min(hoy, Math.max(hoy - 3, Math.floor(Number(o.d)) || hoy));
    if (o.o === 'cambia') return [0, 1, 2].includes(o.i) ? { o: 'cambia', d, i: o.i } : null;
    if (o.o === 'reto') return { o: 'reto', d };   // el reto del día: apunta() ya mira que sea uno al día
    if (o.o === 'marca') return typeof o.i === 'string' && /^[a-z]{2,12}$/.test(o.i) && Number(o.v) >= 0 && Number(o.v) < 1e5 ? { o: 'marca', d, i: o.i, v: Math.round(Number(o.v) * 1000) / 1000, ...(o.m ? { m: 1 } : {}), ...(o.r ? { r: 1 } : {}) } : null;   // un récord: no da nada
    if (typeof o.g !== 'string' || !/^[a-z0-9]{1,12}$/.test(o.g)) return null;
    return o.o === 'entra' ? { o: 'entra', d, g: o.g } : o.o === 'lleva' ? { o: 'lleva', d, g: o.g, a: cuantos(o.a) } : null;
  }).filter(Boolean);
}
export const forma = (x) => ({ v: x.v, m: x.m, t: x.t, prog: x.prog, inv: x.inv || {} });
const inv = (x) => (x && x.inv && typeof x.inv === 'object' ? x.inv : null);
export async function suya(uid) { if (!await lee(`usuarios/${uid}/usuario`)) throw new No('cuenta', 403); }

/** Apunta lo que ha pasado y devuelve la cartera como queda. Repetir lo mismo no lo cuenta dos veces. */
export async function carteraPon(uid, { ops }) {
  const ahora = Date.now(), hoy = diaDe(ahora), l = limpiaOps(ops, hoy);
  await suya(uid);
  const r = await db.ref('cartera/' + uid).transaction((x) => {   // (la primera vuelta puede venir vacía aunque haya algo: se repite sola)
    const c = limpiaCartera(x), n = x?.n?.d === hoy ? { ...x.n } : { d: hoy, p: 0 };
    for (const o of l) {
      const op = { ...o, d: Math.min(hoy, Math.max(o.d, c.p.d)) };   // nunca hacia atrás: volvería a dar las misiones de otro día
      if (op.o === 'entra' && !c.p.g[op.g] && ++n.p > PARTIDAS) continue;
      apunta(c, op);
    }
    if (c.p.d < hoy) apunta(c, { o: 'nada', d: hoy });
    const debe = (inv(x)?.r_focos ? 400 : 0) + (inv(x)?.e_chispa ? 900 : 0);   // las luces del podio se retiraron: se devuelve lo que costaron
    if (debe && !c.p.dl) apunta(c, { o: 'dev', v: debe, d: c.p.d });
    const m = Math.min(999999, c.m + c.p.de); c.p.de = 0;
    return { v: (Number(x?.v) || 0) + 1, m, t: ahora, prog: JSON.stringify(c.p), inv: inv(x), n, pag: x?.pag ?? null };
  });
  return forma(r.snapshot.val());
}

/** Compra algo de la tienda con Cocotazos. */
export async function compra(uid, { id }, quien) {
  const x = cosa(String(id)), hoy = diaDe(Date.now());
  if (!x || !x.v) throw new No('datos');
  // La tienda cambia los lunes: vale lo de esta semana y, por si justo cambia al comprar, lo de hace un cuarto de hora
  const venta = [hoy, diaDe(Date.now() - 9e5)].some((d) => deTienda(semDe(d)).some((y) => y.id === x.id));
  if (!venta) throw new No('retirado', 409);
  if (!quien.email_verified) throw new No('correo', 403);
  await suya(uid);
  let no = '';
  const r = await db.ref('cartera/' + uid).transaction((c) => {
    no = '';
    if (!c) { no = 'falta'; return null; }
    if (inv(c)?.[x.c]) return c;   // ya es suyo: no se cobra otra vez
    if (!(c.m >= x.v)) { no = 'falta'; return c; }
    return { ...c, v: (Number(c.v) || 0) + 1, m: c.m - x.v, t: Date.now(), inv: { ...inv(c), [x.c]: true } };
  });
  if (no) throw new No(no, 409);
  return forma(r.snapshot.val());
}
