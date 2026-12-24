// CoCo Party: lo que vende la tienda. Solo datos: los dibujos están en ropa.js (3D) y marcos.js (marcos del retrato).
// La rareza es la primera letra de la clave con la que se guarda en la cuenta (cartera/<cuenta>/inv): las reglas de Firebase cobran por ella.
export const RAREZA = {
  c: { nm: 'Común', v: 150, co: '#8fa3bf' }, r: { nm: 'Raro', v: 400, co: '#3f8cff' },
  e: { nm: 'Épico', v: 900, co: '#9b5cff' }, l: { nm: 'Legendario', v: 2000, co: '#ffb020' },
  g: { nm: 'De logro', v: 0, co: '#ff6a3d' },   // no se vende: se gana (logros.js)
};
export const HUECO = { an: 'Animal', ro: 'Ropa', h: 'Cabeza', n: 'Cuello', e: 'Gafas', au: 'Aura', ma: 'Marco', ba: 'Baile', pb: 'Podio', pa: 'Adorno del podio', pl: 'Luces del podio' };
const L = `
an r zorro Zorro|an r panda Panda|an r mono Mono|an e tiburon Tiburón|an l dragon Dragón|an l cabraoro Cabra dorada
ro c rayas Camiseta de rayas|ro c hawaiana Camisa hawaiana|ro c chandal Chándal|ro c sudacoco Sudadera del coco|ro c chubasquero Chubasquero
ro r vaquera Cazadora vaquera|ro r plumas Plumífero|ro e cuero Cazadora de cuero|ro e esmoquin Esmoquin|ro l astro Traje de astronauta
h c pescador Gorro de pescador|h c vaquero Sombrero vaquero|h c corflor Corona de flores|h c mediococo Medio coco
h r cascos Cascos de música|h r pirata Sombrero pirata|h e vikingo Casco vikingo|h e mago Sombrero de mago
n c corbata Corbata|n c bufanda Bufanda|n c collar Collar de flores|n r medalla Medalla|n e pin Pin de los cocos|n l diamantes Cadena de diamantes
e c corazon Gafas de corazones|e c tresd Gafas 3D|e r aviador Gafas de aviador|e e esqui Gafas de esquí
au r estrellas Estrellas|au r amor Corazones|au e fuego Fuego|au e rayos Rayos|au e billetes Lluvia de billetes|au l energia Energía
ma c madera Marco de madera|ma c hojas Marco de hojas|ma c olas Marco de olas|ma c conchas Marco de conchas
ma r caramelo Marco de caramelo|ma e lava Marco de lava|ma e neon Marco de neón|ma l real Marco real`;
// Bailes y podio: no entran en la rueda de la semana, están siempre a la venta (los de logro, no se venden)
const F = `
ba c ola Ola tropical|ba r cangrejo El cangrejo|ba r palmera Palmera al viento|ba e robot Robot de playa|ba g peonza La peonza|ba g voltereta Voltereta de coco
pb r hielo Podio de hielo|pb r tarta Podio de tarta|pb e volcan Podio volcán|pb g oro Podio de oro
pa c globos Globos|pa r antor Antorchas|pa e trono Trono|pa g copa Copas de campeón
pl r focos Focos|pl e chispa Fuentes de chispas|pl g arco Arcoíris`;
const trae = (l, mas) => l.trim().split(/[|\n]/).map((x) => { const [k, r, id, ...nm] = x.trim().split(' '); return { k, r, id, nm: nm.join(' '), v: RAREZA[r].v, c: r + '_' + id, ...mas }; });
/** Todo lo de la tienda: { k: hueco, r: rareza, id, nm, v: precio, c: clave en la cuenta, fijo: siempre a la venta } */
const RUEDA = trae(L);
export const COSAS = [...RUEDA, ...trae(F, { fijo: 1 })];
export const cosa = (id) => COSAS.find((x) => x.id === id) || null;
/** Lo que se copia de un sitio a otro para que alguien se vea igual en todas las pantallas. */
export const lleva = (p) => Object.fromEntries(['an', 'co', 'cl', 'h', 'e', 'n', 'ro', 'au', 'ma', 'ba', 'po', 'ti'].filter((k) => p[k]).map((k) => [k, p[k]]));
export const deHueco = (k) => COSAS.filter((x) => x.k === k);
/** Lo que está siempre a la venta. */
export const FIJAS = COSAS.filter((x) => x.fijo && x.r !== 'g');

// ---------- El podio propio ----------
// Se guarda en una sola palabra: base_color_adorno_luces (como mucho 24 letras, lo que dejan las reglas de Firebase).
// El color es el número del color del perfil, o una x para llevar siempre el de tu animal.
export const LIBRES = {   // lo que tienen todas las cuentas desde el principio
  ba: [{ id: 'no', nm: 'Brincos' }],
  pb: [{ id: 'clasico', nm: 'Clásico' }, { id: 'arena', nm: 'Castillo de arena' }],
  pa: [{ id: 'no', nm: 'Sin adorno' }, { id: 'flores', nm: 'Flores' }],
  pl: [{ id: 'no', nm: 'Sin luces' }, { id: 'bombis', nm: 'Bombillas' }],
};
const vale = (k, id) => LIBRES[k].some((x) => x.id === id) || cosa(id)?.k === k;
/** Las cuatro partes del podio de alguien, siempre buenas: { pb, c, pa, pl }. */
export function partesPo(po) {
  const [b, c, a, l] = String(po || '').split('_');
  return { pb: vale('pb', b) ? b : 'clasico', c: /^[0-7]$/.test(c) ? c : 'x', pa: vale('pa', a) ? a : 'no', pl: vale('pl', l) ? l : 'no' };
}
/** Las junta otra vez. El de siempre no se guarda: ''. */
export const juntaPo = (p) => { const s = `${p.pb}_${p.c}_${p.pa}_${p.pl}`; return s === 'clasico_x_no_no' ? '' : s; };

// ---------- La semana ----------
// Ocho a la vez: un legendario, dos épicos, dos raros y tres comunes. En seis semanas pasan los 48, y ninguno vuelve antes de cuatro.
const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const baraja = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const POR = { l: 1, e: 2, r: 2, c: 3 };
// Cada mitad de la rueda (tres semanas) lleva siempre las mismas cosas, repartidas de otra manera cada vez
const MITAD = (() => {
  const r = azar(2707), m = [[], []];
  for (const q in POR) { const l = baraja(RUEDA.filter((x) => x.r === q), r); l.forEach((x, i) => m[i < POR[q] * 3 ? 0 : 1].push(x)); }
  return m;
})();
/** Los ocho objetos de la semana w (la misma cuenta de semanas que las misiones). */
export function deTienda(w) {
  const rueda = Math.floor(w / 3), i = ((w % 3) + 3) % 3, m = MITAD[((rueda % 2) + 2) % 2];
  let mejor = null, nota = -1;
  for (let s = 0; s < 40; s++) {   // el reparto con más variedad: que no salgan ocho prendas del mismo tipo
    const r = azar(rueda * 977 + s * 31 + 5), sem = [[], [], []];
    for (const q in POR) baraja(m.filter((x) => x.r === q), r).forEach((x, k) => sem[Math.floor(k / POR[q])].push(x));
    const n = Math.min(...sem.map((l) => new Set(l.map((x) => x.k)).size));
    if (n > nota) { nota = n; mejor = sem; }
  }
  return mejor[i];
}
