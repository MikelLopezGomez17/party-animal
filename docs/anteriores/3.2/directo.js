// CoCo Party: lo que hace el servidor (servidor/lib/), hecho por el propio juego mientras no esté montado (SERVIDOR, en sitio.js).
// Escribe en la base de datos con el pase de cada cuenta y lo vigilan las reglas de siempre (herramientas/reglas-firebase.json).
//   k: lo que presta cuenta.js { uid, correo, base, borraPase, ficha, libre, Fallo }
import { apunta, limpiaCartera, diaDe, semDe } from './misiones.js';
import { cosa, deTienda } from './catalogo.js';
import { vUsuario, vFecha } from './validar.js';

const AHORA = { '.sv': 'timestamp' };   // la hora la pone la base de datos
// Lo más que dejan ingresar las reglas de una vez y en 7 días. Haciendo todas las misiones no se llega; si pasara, lo que sobra espera.
const TOPE = 600, TOPE_SEM = 1800, SEM = 7 * 864e5;
const ahora = () => { let d = 0; try { d = Number(JSON.parse(localStorage.getItem('pa.desf'))) || 0; } catch { /* */ } return Date.now() + d; };   // el móvil puede llevar mal la hora
/** Lo ingresado esta semana. `mal`: el móvil cree que ya ha pasado la semana y la base de datos no. */
const semana = (s, mal) => (s && Number(s.t) > 0 && (mal || ahora() - s.t < SEM + 6e4) ? { t: Number(s.t), n: Number(s.n) || 0 } : { t: AHORA, n: 0 });
const forma = (r) => ({ v: Number(r?.v) || 0, m: Number(r?.m) || 0, t: Number(r?.t) || 0, prog: r?.prog, inv: r?.inv || {} });

/** Lee, cambia y guarda. Si mientras tanto ha cambiado desde otro móvil, las reglas dicen que no y se repite sobre lo nuevo. */
async function cambia(k, f) {
  let mal = false;
  for (let i = 0; i < 6; i++) {
    const r = await k.base('GET', 'cartera/' + k.uid), n = f(r, semana(r?.s, mal));
    if (!n) return forma(r);
    try {
      const q = await k.base('PATCH', 'cartera/' + k.uid, { ...n, v: (Number(r?.v) || 0) + 1, t: AHORA }), y = await k.base('GET', 'cartera/' + k.uid);
      return { ...forma(y), t: Number(q?.t) || 0 };
    } catch (e) { if (e.c !== 'denegado') throw e; if (r?.s && n.s.t === AHORA) mal = true; }
  }
  throw new k.Fallo('cuenta', 'las reglas no dejan guardar la cartera');
}
const cartera = (k, { ops }) => cambia(k, (r, s) => {
  const c = limpiaCartera(r); for (const o of ops) apunta(c, o);
  const debe = (r?.inv?.r_focos ? 400 : 0) + (r?.inv?.e_chispa ? 900 : 0);   // las luces del podio se retiraron: se devuelve lo que costaron
  if (debe && !c.p.dl) apunta(c, { o: 'dev', v: debe, d: c.p.d });
  const mete = Math.max(0, Math.min(c.p.de, TOPE, TOPE_SEM - s.n, 999999 - c.m)); c.p.de -= mete;
  return { m: c.m + mete, s: { t: s.t, n: s.n + mete }, prog: JSON.stringify(c.p) };
});
async function compra(k, { id }) {
  const x = cosa(String(id)), hoy = diaDe(ahora());
  if (!x || !x.v) throw new k.Fallo('datos');
  if (!x.fijo && ![hoy, diaDe(ahora() - 9e5)].some((d) => deTienda(semDe(d)).some((y) => y.id === x.id))) throw new k.Fallo('retirado');
  await cartera(k, { ops: [] });   // lo que quedara por ingresar, antes de mirar si llega
  return cambia(k, (r, s) => {
    if (r?.inv?.[x.c]) return null;   // ya es suyo: no se cobra otra vez
    const c = limpiaCartera(r); if (c.m < x.v) throw new k.Fallo('falta');
    return { m: c.m - x.v, s, u: x.c, prog: JSON.stringify(c.p), ['inv/' + x.c]: true };
  });
}

async function alta(k, { usuario, nacimiento, perfil }) {
  const f = String(nacimiento).split('-');
  if (vUsuario(usuario)) throw new k.Fallo('nombre');
  if (vFecha(f[2], f[1], f[0])) throw new k.Fallo('edad');
  try {
    await k.base('PATCH', '', { ['nombres/' + usuario.toLowerCase()]: k.uid, ['usuarios/' + k.uid]: { correo: k.correo, usuario, nacimiento, alta: AHORA, perfil } });
  } catch (e) {
    if (e.c !== 'denegado') throw e;
    const ya = await k.ficha();   // puede que se guardara en un intento anterior y no llegara la respuesta
    if (ya) return ya;
    throw new k.Fallo(await k.libre(usuario) === false ? 'usuario' : 'config', e.message);
  }
  return { usuario, nacimiento, perfil };
}
async function borra(k) {
  const f = await k.ficha();   // si se cortó a medias en un intento anterior, la ficha ya no está
  if (f) try { await k.base('PATCH', '', { ['nombres/' + f.usuario.toLowerCase()]: null, ['cartera/' + k.uid]: null, ['usuarios/' + k.uid]: null }); } catch (e) { throw e.c === 'denegado' ? new k.Fallo('config', e.message) : e; }
  await k.borraPase();
  return { ok: 1 };
}
const QUE = { cartera, compra, alta, borra };
export function directo(que, cuerpo, k) { if (!QUE[que]) throw new k.Fallo('config', que); return QUE[que](k, cuerpo); }
