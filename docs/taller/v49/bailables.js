// Las diez canciones de «Bailarín profesional»: originales, hechas para este juego. Cada una tiene su velocidad (bpm), lo deprisa que caen las
// flechas (kv: 1 es lo normal) y su propio dibujo de flechas, compás a compás. Cada compás son 16 huecos (un cuarto de pulso cada uno): un número es
// una flecha (0, 1, 2 y 3: cada una, un cuarto de vuelta más) y «-», nada. En cada partida el dibujo entero se gira o se pone en espejo, para que
// nadie se lo aprenda. La última flecha cae en el golpe final de la canción.
// Los archivos pesan medio mega cada uno. No van en las actualizaciones: la pantalla baja la que toca mientras sale la explicación y la guarda.
import { CASA } from './sitio.js';
import { decodifica } from './sfx.js';

export const BAILES = [
  // Reggae: se mece de lado a lado y da los toques a contratiempo
  { id: 'hamaca', nm: 'Siesta en la hamaca', bpm: 76, kv: 1, fo: '.iabac|dedc|eedc|f', c: { i: '--------3---1---', a: '3---1---3-------', b: '1---3---1-1-----', c: '0-0-----2-2-----', d: '3---1---3---1---', e: '--0---0---2---2-', f: '3---1---2-------' } },
  // Cumbia: largo, corto, corto, como una carreta
  { id: 'carreta', nm: 'Carreta de cocos', bpm: 90, kv: 1, fo: '..abab|cdcd|abed|cde|f', c: { a: '0-------1---1---', b: '2-------3---3---', c: '0---1-1-2-------', d: '2---3-3-0-------', e: '0---1-1-2---3-3-', f: '0---------------' } },
  // Dembow: tres, tres y dos
  { id: 'arena', nm: 'Arena caliente', bpm: 98, kv: 1.05, fo: '..abab|cdcd|abee|cd|f', c: { a: '0-----1-----2---', b: '2-----3-----0---', c: '1--2--3-----1---', d: '3--2--1-----3---', e: '0--1--2-----2---', f: '0---------------' } },
  // Chachachá: un, dos… y tres seguidas hacia el mismo lado
  { id: 'chacha', nm: 'Un, dos, chachachá', bpm: 112, kv: 1.1, fo: '..abcd|abcd|efgh|efgh|eb|k', c: { a: '0-------2-------', b: '1---1---1-------', c: '2-------0-------', d: '3---3---3-------', e: '0---2---1---1---', f: '1-------3-------', g: '2---0---3---3---', h: '3-------1-------', k: '1---------------' } },
  // Calipso: a saltos, y de vez en cuando da la vuelta entera
  { id: 'calipso', nm: 'Calipso del cangrejo', bpm: 120, kv: 1.1, fo: '..abac|abag|dhac|badc|ab|f', c: { a: '0-----1---2-----', b: '3-----2---1-----', c: '0---1---2---3---', g: '3---2---1---0---', d: '0-----0-----2---', h: '1-----1-----3---', f: '0-------2-------' } },
  // Disco: un golpe en cada pulso, arriba y abajo
  { id: 'espejos', nm: 'Bola de espejos', bpm: 126, kv: 1.15, fo: '..acac|badc|ecga|badc|egbd|b|f', c: { a: '0-------2-------', b: '0---2---0---2---', c: '1-------3-------', d: '1---3---1---3---', e: '0---0---2---2---', g: '1---1---3---3---', f: '0---------------' } },
  // Mambo: pregunta y respuesta, con las trompetas
  { id: 'mambo', nm: 'Mambo de la piña', bpm: 134, kv: 1.2, fo: '..abab|cdcd|abeb|cdeb|abcd|eb|f', c: { a: '0---0-----------', b: '2---2---2-------', c: '1-----1-----3---', d: '3-----3-----1---', e: '0---1---2---3---', f: '0---------------' } },
  // Merengue: a marchar, un lado y el otro
  { id: 'merengue', nm: 'Merengue del mareo', bpm: 144, kv: 1.25, fo: '..ccbb|abcc|deab|ccde|abde|ab|f', c: { a: '3---1---3---1---', b: '3---1---3-------', c: '0-------2-------', d: '0---2---0---2---', e: '0---2---0-------', f: '1---------------' } },
  // Surf: olas de cuatro que van y vuelven
  { id: 'ola', nm: 'La gran ola', bpm: 156, kv: 1.3, fo: '..abab|cadb|cbda|eacb|cdab|cd|f', c: { a: '0-------1-------', b: '2-------3-------', c: '0---1---2---3---', d: '3---2---1---0---', e: '0---1---2-------', f: '0---------------' } },
  // Carnaval: la más rápida
  { id: 'carnaval', nm: '¡Carnaval!', bpm: 168, kv: 1.4, fo: '..abab|dede|cacb|abga|decb|gade|cg|f', c: { a: '0-------2-------', b: '1-------3-------', c: '1---3---1---3---', d: '0---0---2-------', e: '2---2---0-------', g: '0---1---2---3---', f: '0---------------' } },
];
/** Las flechas de una canción: en qué cuarto de pulso cae cada una y hacia dónde (ya giradas para esta partida). */
export function flechas(S, giro = Math.floor(Math.random() * 4), espejo = Math.random() < 0.5) {
  const sl = [], d = [];
  [...S.fo.replace(/\|/g, '')].forEach((k, b) => { if (k !== '.') [...S.c[k]].forEach((x, i) => { if (x !== '-') { sl.push(b * 16 + i); d.push(((espejo ? 4 - x : +x) + giro) % 4); } }); });
  return { sl, d: d.join('') };
}

// ---------- Cuál toca: las diez salen antes de repetir ----------
const KEY = 'pa.bailes';
function toca() {
  let L = []; try { L = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* sin almacenamiento */ }
  const mezcla = () => BAILES.map((b) => [Math.random(), b.id]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
  L = Array.isArray(L) ? L.filter((id) => BAILES.some((b) => b.id === id)) : []; if (!L.length) L = mezcla();
  const id = L.shift(); if (!L.length) { L = mezcla(); if (L[0] === id) L.push(L.shift()); }
  try { localStorage.setItem(KEY, JSON.stringify(L)); } catch { /* */ }
  return BAILES.find((b) => b.id === id);
}

// ---------- Traerla: de lo guardado en este aparato, de al lado del juego o de la web ----------
async function trae(f) {
  const alm = 'caches' in window ? await caches.open('pa-canciones').catch(() => null) : null, clave = CASA + 'canciones/' + f;
  try { const r = await alm?.match(clave); if (r) return await r.arrayBuffer(); } catch { /* se baja otra vez */ }
  for (const u of new Set([new URL('canciones/' + f, document.baseURI).href, clave])) {
    try {
      const r = await fetch(u); if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) continue;
      const b = await r.arrayBuffer(); if (b.byteLength < 1e5) continue;
      try { await alm?.put(clave, new Response(b.slice(0), { headers: { 'Content-Type': 'audio/mpeg' } })); } catch { /* sin sitio: se usa sin guardar */ }
      return b;
    } catch { /* al siguiente sitio */ }
  }
  return null;
}
// Dónde empieza a sonar de verdad: cada navegador añade unas milésimas de silencio al abrir el archivo, así que se busca el primer golpe
const primero = (b) => { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.045) return i / b.sampleRate; return 0.3; };
let lista = null;   // la que ya se ha preparado (al empezar la explicación) y aún no ha sonado
/** Prepara la siguiente canción. Devuelve una promesa con { nm, bpm, kv, b (el sonido), ini (s hasta el primer golpe), … } o null si no se ha podido. */
export function prepara() {
  return (lista ||= (async () => {
    try { const S = toca(), a = await trae(S.id + '.mp3'), b = a && await decodifica(a); if (b) return { ...S, b, ini: primero(b), vol: 0.5 }; } catch (e) { console.warn('canción', e); }
    lista = null; return null;
  })());
}
/** La canción preparada se gasta: la próxima vez será otra. */
export const gasta = () => { lista = null; };
