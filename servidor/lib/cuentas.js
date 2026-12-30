// CoCo Party, servidor: crear la ficha de una cuenta y borrarla del todo.
import { db, auth, lee, No } from './base.js';
import { vUsuario, vFecha, limpia } from '../comun/validar.js';

const PRENDAS = ['an', 'h', 'e', 'n', 'ro', 'au', 'po', 'ma', 'ba', 'ti'];
export function limpiaPerfil(p, usuario) {
  if (!p || typeof p !== 'object' || !/^#[0-9a-f]{6}$/.test(p.co)) throw new No('datos');
  const r = { nm: usuario, co: p.co };
  for (const k of PRENDAS) if (typeof p[k] === 'string' && /^[a-z0-9_]{1,24}$/.test(p[k])) r[k] = p[k];
  if (!r.an || !r.h || !r.e || !r.n) throw new No('datos');
  return r;
}
/** Guarda la ficha de quien acaba de crear su cuenta: el usuario tiene que estar libre y ser presentable, y la edad se comprueba aquí. */
export async function alta(uid, { usuario, nacimiento, perfil }, quien) {
  if (!quien.email) throw new No('cuenta', 403);
  const u = limpia(usuario), f = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(nacimiento)) || [];
  if (vUsuario(u)) throw new No('nombre');
  if (vFecha(f[3], f[2], f[1])) throw new No('edad');
  const ya = await lee('usuarios/' + uid);
  if (ya) return ya;   // se guardó en un intento anterior y no llegó la respuesta
  const p = limpiaPerfil(perfil, u), k = u.toLowerCase();
  const r = await db.ref('nombres/' + k).transaction((v) => (v === null || v === uid ? uid : undefined));
  if (r.snapshot.val() !== uid) throw new No('usuario', 409);
  const ficha = { correo: quien.email, usuario: u, nacimiento, alta: Date.now(), perfil: p };
  await db.ref('usuarios/' + uid).set(ficha);
  return ficha;
}
/** Borra para siempre la cuenta y todo lo suyo. De una compra solo queda el número de pedido, sin de quién era. */
export async function borra(uid, _, quien) {
  if (Date.now() / 1000 - quien.auth_time > 300) throw new No('reciente', 403);
  const u = await lee(`usuarios/${uid}/usuario`), pk = await lee('pack/' + uid), q = {};
  if (u) q['nombres/' + u.toLowerCase()] = null;
  for (const k of ['usuarios/', 'cartera/', 'aparatos/', 'pack/']) q[k + uid] = null;
  for (const c of [pk?.c, ...Object.keys(await lee(`cartera/${uid}/pag`) || {})]) if (c) q[`compras/${c}/u`] = null;
  if (pk?.p) q['prestado/' + pk.p] = null;
  await db.ref().update(q);
  await auth.deleteUser(uid).catch((e) => { if (e.code !== 'auth/user-not-found') throw e; });
  return { ok: true };
}
