// CoCo Party, servidor: lo que se hace solo. Cada madrugada se borra lo que ya no sirve y, si el gasto llega al tope, se corta.
import { db, auth, lee } from './base.js';
const H = 36e5;
export async function limpia(ahora = Date.now()) {
  const q = {}, n = { salas: 0, sueltos: 0, anonimos: 0 };
  for (const [c, v] of Object.entries(await lee('cod') || {})) if (!(v?.t > ahora - 24 * H)) { q['cod/' + c] = null; if (v?.u) q['sala/' + v.u] = null; n.salas++; }
  for (const [k, campo, dura] of [['int', 'i', 24 * H], ['pas', 't', H], ['prestado', 'h', 0]]) for (const [i, v] of Object.entries(await lee(k) || {})) if (!(v?.[campo] > ahora - dura)) { q[`${k}/${i}`] = null; n.sueltos++; }
  q.rec = null;   // recados de «Entrar con Google» que nadie recogió
  await db.ref().update(q);
  // Identidades anónimas de aparatos que llevan 60 días sin volver (menos las que tienen el pack)
  let pag; const van = [];
  do {
    const r = await auth.listUsers(1000, pag);
    for (const u of r.users) if (!u.email && !u.providerData.length && Date.parse(u.metadata.lastRefreshTime || u.metadata.lastSignInTime || u.metadata.creationTime) < ahora - 60 * 24 * H) van.push(u.uid);
    pag = r.pageToken;
  } while (pag && van.length < 5000);
  const con = new Set(Object.keys(await lee('pack') || {})), fuera = van.filter((u) => !con.has(u));
  for (let i = 0; i < fuera.length; i += 1000) await auth.deleteUsers(fuera.slice(i, i + 1000));
  n.anonimos = fuera.length;
  return n;
}
/** Aviso de gasto de Google Cloud. Al llegar al tope quita la tarjeta del proyecto: el servidor se para, pero la factura también. */
export async function frena(aviso, corta) {
  const { costAmount: va, budgetAmount: tope } = aviso || {};
  if (!(va > 0) || !(tope > 0) || va < tope) return false;
  console.error(`GASTO: ${va} de ${tope}. Se corta el servidor.`);
  await corta();
  return true;
}
