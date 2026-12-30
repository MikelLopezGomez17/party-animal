// CoCo Party, servidor: los packs de Cocotazos que se pagan con dinero. Cuánto da cada uno lo dice docs/packs.js, nunca el juego.
//   compras/<huella del recibo> = { u: de quién es, ti: g|a, ped: pedido, t, co: qué pack, n: cuántos dio, an: devuelta, pr: de prueba }
//   cartera/<uid>/pag/<huella>  = cuántos sumó esa compra (en negativo, si se devolvió). Por eso un recibo repetido no suma dos veces
import { db, lee, No } from './base.js';
import { limpiaCartera } from '../comun/misiones.js';
import { packDe, total } from '../comun/packs.js';
import { deGoogle, deApple } from './tiendas.js';
import { forma, suya } from './cartera.js';

const TOPE = 999999;
/** Trae el recibo de un pack: si la tienda dice que está pagado, se suman a esta cuenta. Devuelve la cartera y `mas`, los que han entrado ahora. */
export async function cocos(uid, { tienda, recibo, prod }) {
  await suya(uid);
  const c = tienda === 'google' ? await deGoogle(recibo, prod) : tienda === 'apple' ? await deApple(recibo) : null, k = packDe(c?.prod);
  if (!k) throw new No('datos');
  if (c.es === 'pendiente') return { pendiente: true };   // aún no ha pagado (por ejemplo, en efectivo en una tienda)
  if (c.es === 'anulada') { const x = await lee('compras/' + c.id); if (x?.co) await quita(c.id, x); throw new No('anulada', 409); }
  const n = total(k) * Math.min(10, Math.max(1, Math.floor(c.n) || 1));
  // Primero se apunta de quién es: el mismo recibo no vale para dos cuentas, ni para una nueva si se borró la que lo usó
  const de = (await db.ref('compras/' + c.id).transaction((x) => x || { u: uid, ti: c.ti, ped: c.ped, t: Date.now(), co: k.id, n, pr: c.pr || null })).snapshot.val();
  if (de.an) throw new No('anulada', 409);
  let ya = false;
  const r = de.u === uid ? (await db.ref('cartera/' + uid).transaction((x) => {
    ya = !!x?.pag?.[c.id];
    if (ya) return x;
    const b = x || { prog: JSON.stringify(limpiaCartera(null).p) };
    return { ...b, v: (Number(b.v) || 0) + 1, m: Math.min(TOPE, (Number(b.m) || 0) + de.n), t: Date.now(), pag: { ...b.pag, [c.id]: de.n } };
  })).snapshot.val() : null;
  if (c.confirma) await c.confirma().catch((e) => console.error('No se ha confirmado la compra en Google Play', e.message));   // se volverá a intentar la próxima vez que lo traiga
  return r ? { ...forma(r), mas: ya ? 0 : de.n } : { mas: 0, otra: true };
}
/** La tienda ha devuelto el dinero: se quitan los que dio (sin dejar la cuenta en números rojos). */
export async function quita(id, x) {
  await db.ref(`compras/${id}/an`).set(x.an || Date.now());
  if (x.u) await db.ref('cartera/' + x.u).transaction((c) => (c?.pag?.[id] > 0 ? { ...c, v: (Number(c.v) || 0) + 1, m: Math.max(0, (Number(c.m) || 0) - c.pag[id]), t: Date.now(), pag: { ...c.pag, [id]: -c.pag[id] } } : c));
  return true;
}
