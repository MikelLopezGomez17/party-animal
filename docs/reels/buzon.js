// El recado que youtube.html (en el navegador) le deja al Taller (en su app): qué se ha subido, cuándo sale y cómo va.
// Va cifrado con la llave que solo tienen los dos, por el mismo buzón de la base de datos que usa el juego para entrar con Google: rec/<quien lo deja> = { i: a quién va, x: el recado }.
import { NET, makeBox, pasaporte } from '../net.js';
const caja = (llave) => makeBox('taller|' + llave), pasa = async (d, f) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(f)).arrayBuffer());

/** o: { h: { 'robo-es:1': [id, minuto en que sale, …] }, … }. Si no cabe todo, se quedan los más nuevos. */
export async function deja(llave, o) {
  const c = await caja(llave), a = await pasaporte(), h = Object.entries(o.h).sort((x, y) => y[1][1] - x[1][1]); let x;
  for (;;) { x = await c.seal(await pasa(JSON.stringify({ ...o, h: Object.fromEntries(h) }), new CompressionStream('deflate-raw'))); if (x.length < 5900 || !h.length) break; h.length = Math.floor(h.length * .85); }
  const r = await fetch(`${NET.db}/rec/${a.uid}.json?auth=${a.idt}`, { method: 'PUT', body: JSON.stringify({ i: c.topic, x }) }); if (!r.ok) throw new Error('buzón ' + r.status);
}
/** El recado más nuevo que haya, o null. Al recogerlo se borra. */
export async function recoge(llave) {
  const c = await caja(llave), a = await pasaporte(), r = await fetch(`${NET.db}/rec.json?${new URLSearchParams({ auth: a.idt, orderBy: '"i"', equalTo: JSON.stringify(c.topic) })}`, { cache: 'no-store' }); if (!r.ok) throw new Error('buzón ' + r.status);
  let mejor = null;
  for (const [de, m] of Object.entries(await r.json() || {})) {
    const b = await c.open(String(m?.x)); if (!b) continue;
    const o = JSON.parse(new TextDecoder().decode(await pasa(b, new DecompressionStream('deflate-raw')))); if (!mejor || o.t > mejor.t) mejor = o;
    fetch(`${NET.db}/rec/${de}.json?auth=${a.idt}`, { method: 'DELETE' }).catch(() => {});
  }
  return mejor;
}
