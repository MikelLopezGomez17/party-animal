// CoCo Party, servidor: el pack «Sin anuncios y todos los minijuegos», y en qué aparatos vale.
//   compras/<huella del recibo> = { u: de quién es, ti: g|a, ped: pedido, t, an: anulada, mv: cuándo cambió de cuenta, pr: de prueba }   (las de Cocotazos, en monedas.js)
//   pack/<uid>     = { c: <huella>, t, p: a qué pantalla se lo presta ahora }
//   aparatos/<uid> = { <aparato>: { t: última vez, nm } }          como mucho dos: al entrar en un tercero sale el que lleve más sin usarse
//   prestado/<uid de la pantalla> = { de, h: hasta cuándo }        quien tiene el pack entra con su móvil y la pantalla de esa sala lo tiene también
// Se puede comprar sin cuenta: entonces es de la identidad anónima del aparato y, al crear la cuenta, se pasa a ella.
import { db, lee, No, esUid } from './base.js';
import { APARATOS, PRODUCTO } from './ajustes.js';
import { deGoogle, deApple } from './tiendas.js';
import { quita } from './monedas.js';

const DIA = 864e5, PRESTA = 12 * 36e5;
const conCuenta = async (u) => !!await lee(`usuarios/${u}/usuario`);

/** Trae un recibo: si la tienda dice que es bueno, el pack queda en esta cuenta. Sirve igual para comprar y para recuperar.
 *  `callado`: no lo ha pedido nadie, la app ha visto que en este aparato hay una compra. Así nunca se le quita a otra cuenta. */
export async function pack(uid, { tienda, recibo, callado }) {
  const c = tienda === 'google' ? await deGoogle(recibo) : tienda === 'apple' ? await deApple(recibo) : null;
  if (!c || c.prod !== PRODUCTO) throw new No('datos');
  if (c.es === 'pendiente') return { pack: false, pendiente: true };   // aún no ha pagado (por ejemplo, en efectivo en una tienda)
  if (c.es === 'anulada') { await anula(c.id); throw new No('anulada', 409); }
  const ref = db.ref('compras/' + c.id), ya = (await ref.get()).val(), de = ya?.u && ya.u !== uid ? ya.u : '';
  // De una cuenta a otra solo se puede pasar una vez por semana, para que no se use como pase de grupo
  if (de && await conCuenta(de) && (callado || Date.now() - (ya.mv || ya.t || 0) < 7 * DIA)) throw new No('otra', 409);
  let mal = false;
  await ref.transaction((x) => {
    mal = !!x && (x.u || '') !== (ya?.u || '');   // alguien se ha adelantado
    if (mal) return x;
    return { ti: c.ti, ped: c.ped, t: Date.now(), ...x, u: uid, an: null, pr: c.pr || null, mv: de ? Date.now() : x?.mv ?? null };
  });
  if (mal) throw new No('otra', 409);
  const q = { ['pack/' + uid]: { c: c.id, t: Date.now(), p: null } };
  if (de) { const p = await lee(`pack/${de}`); if (p?.c === c.id) q['pack/' + de] = null; if (p?.p) q['prestado/' + p.p] = null; }
  await db.ref().update(q);
  if (c.confirma) await c.confirma().catch((e) => console.error('No se ha confirmado la compra en Google Play', e.message));   // se volverá a intentar la próxima vez que lo traiga
  return { pack: true };
}
/** La tienda ha devuelto el dinero. */
export async function anula(id) {
  const x = await lee('compras/' + id); if (!x) return false;
  if (x.co) return quita(id, x);
  const q = { [`compras/${id}/an`]: Date.now() }, p = x.u && await lee('pack/' + x.u);
  if (p?.c === id) { q['pack/' + x.u] = null; if (p.p) q['prestado/' + p.p] = null; }
  await db.ref().update(q);
  return true;
}

/** Lo que pregunta cada aparato al abrir el juego y al abrir una sala. `entra`: acaba de iniciar sesión aquí. */
export async function pase(uid, { ap, nm, entra }) {
  if (typeof ap !== 'string' || !/^[a-z0-9]{8,24}$/.test(ap)) throw new No('datos');
  const ahora = Date.now(), cta = await conCuenta(uid);
  let fuera = false;
  if (cta) await db.ref('aparatos/' + uid).transaction((x) => {
    const l = Object.entries(x || {}).filter(([k, v]) => k !== ap && ahora - v.t < 90 * DIA).sort((a, b) => b[1].t - a[1].t);
    fuera = !entra && !!x && !x[ap] && l.length >= APARATOS;
    if (fuera) return x;
    return Object.fromEntries([[ap, { t: ahora, nm: String(nm || '').replace(/[^\p{L}\p{N} .,()-]/gu, '').slice(0, 30) }], ...l.slice(0, APARATOS - 1)]);
  });
  if (fuera) return { fuera: true, pack: false };
  if (await lee(`pack/${uid}/c`)) return { pack: true, de: 'cuenta' };
  const p = await lee('prestado/' + uid);
  // Que quien lo prestó lo siga teniendo se mira cada vez
  if (p && p.h > ahora && await lee(`pack/${p.de}/p`) === uid) return { pack: true, de: 'prestado', hasta: p.h };
  return { pack: false };
}
export async function sale(uid, { ap }) {   // cierra la sesión en este aparato: deja su sitio
  if (typeof ap === 'string' && /^[a-z0-9]{8,24}$/.test(ap)) await db.ref(`aparatos/${uid}/${ap}`).remove();
  return { ok: true };
}
/** Quien tiene el pack ha entrado con su móvil en una sala: la pantalla lo tiene mientras dure. Solo una pantalla a la vez. */
export async function presta(uid, { a }) {
  if (!esUid(a) || a === uid) throw new No('datos');
  const p = await lee('pack/' + uid);
  if (!p?.c) throw new No('sinpack', 403);
  if (!await lee(`sala/${a}/cod`)) throw new No('sala', 404);
  const q = { [`pack/${uid}/p`]: a, ['prestado/' + a]: { de: uid, h: Date.now() + PRESTA } };
  if (p.p && p.p !== a) q['prestado/' + p.p] = null;
  await db.ref().update(q);
  return { ok: true };
}
