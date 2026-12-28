// CoCo Party: lo que vende la tienda. Solo datos: los dibujos están en ropa.js (3D) y marcos.js (marcos del retrato).
// La rareza es la primera letra de la clave con la que se guarda en la cuenta (cartera/<cuenta>/inv): las reglas de Firebase cobran por ella.
export const RAREZA = {
  c: { nm: 'Común', v: 150, co: '#8fa3bf' }, r: { nm: 'Raro', v: 400, co: '#3f8cff' },
  e: { nm: 'Épico', v: 900, co: '#9b5cff' }, l: { nm: 'Legendario', v: 2000, co: '#ffb020' },
  g: { nm: 'De logro', v: 0, co: '#ff6a3d' },   // no se vende: se gana (logros.js)
};
export const HUECO = { an: 'Animal', ro: 'Ropa', h: 'Cabeza', n: 'Cuello', e: 'Gafas', au: 'Aura', ma: 'Marco', ba: 'Baile', pb: 'Podio', pa: 'Adorno del podio' };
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
// Bailes y podio: salen en la tienda como lo demás (los de logro, no se venden)
const F = `
ba c ola Ola tropical|ba r cangrejo El cangrejo|ba r palmera Palmera al viento|ba e robot Robot de playa|ba g peonza La peonza|ba g voltereta Voltereta de coco
pb r hielo Podio de hielo|pb r tarta Podio de tarta|pb e volcan Podio volcán|pb g oro Podio de oro
pa c globos Globos|pa r antor Antorchas|pa e trono Trono|pa g copa Copas de campeón|pa g palmeras Palmeras`;
const trae = (l) => l.trim().split(/[|\n]/).map((x) => { const [k, r, id, ...nm] = x.trim().split(' '); return { k, r, id, nm: nm.join(' '), v: RAREZA[r].v, c: r + '_' + id }; });
/** Todo lo de la tienda: { k: hueco, r: rareza, id, nm, v: precio, c: clave en la cuenta } */
export const COSAS = [...trae(L), ...trae(F)];
export const cosa = (id) => COSAS.find((x) => x.id === id) || null;
/** Lo que se copia de un sitio a otro para que alguien se vea igual en todas las pantallas. */
export const lleva = (p) => Object.fromEntries(['an', 'co', 'cl', 'h', 'e', 'n', 'ro', 'au', 'ma', 'ba', 'po', 'ti'].filter((k) => p[k]).map((k) => [k, p[k]]));
export const deHueco = (k) => COSAS.filter((x) => x.k === k);
/** Los bailes y las piezas de podio que se compran (los bots llevan uno al azar). */
export const DE_PODIO = COSAS.filter((x) => ['ba', 'pb', 'pa'].includes(x.k) && x.r !== 'g');

// ---------- El podio propio ----------
// Se guarda en una sola palabra: base_color_adorno (como mucho 24 letras, lo que dejan las reglas de Firebase).
// El color va con sus seis letras (o el número de uno de los ocho de siempre), o una x para llevar el de tu animal.
// (hasta la 2.9 había una cuarta parte, las luces: si está, no se hace caso)
export const LIBRES = {   // lo que tienen todas las cuentas desde el principio
  ba: [{ id: 'no', nm: 'Brincos' }],
  pb: [{ id: 'clasico', nm: 'Clásico' }, { id: 'arena', nm: 'Castillo de arena' }],
  pa: [{ id: 'no', nm: 'Sin adorno' }, { id: 'flores', nm: 'Flores' }],
};
const vale = (k, id) => LIBRES[k].some((x) => x.id === id) || cosa(id)?.k === k;
/** Las tres partes del podio de alguien, siempre buenas: { pb, c, pa }. */
export function partesPo(po) {
  const [b, c, a] = String(po || '').split('_');
  return { pb: vale('pb', b) ? b : 'clasico', c: /^([0-7]|[0-9a-f]{6})$/.test(c) ? c : 'x', pa: vale('pa', a) ? a : 'no' };
}
/** Las junta otra vez. El de siempre no se guarda: ''. */
export const juntaPo = (p) => { const s = `${p.pb}_${p.c}_${p.pa}`; return s === 'clasico_x_no' ? '' : s; };

// ---------- La semana ----------
// Ocho cosas a la vez, de cualquier tipo: un legendario, dos épicos, dos raros y tres comunes. Cada rareza tiene su cola: sale lo que más
// tiempo lleva sin salir, mirando que en la misma semana haya de todo un poco. Nada se queda atrás más de tres turnos.
const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const baraja = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const POR = { l: 1, e: 2, r: 2, c: 3 };
const W0 = 2970, SEM = [];   // la primera semana que se calcula (diciembre de 2026) y las que ya se han calculado
let colas = null;
function otra() {
  if (!colas) { const r = azar(3303); colas = Object.fromEntries(Object.keys(POR).map((q) => [q, baraja(COSAS.filter((x) => x.r === q), r).map((x) => ({ x, n: 0 }))])); }
  const hay = {}, sem = [];
  for (const q in POR) {
    const c = colas[q], van = [];
    for (let i = 0; i < POR[q]; i++) {
      // Entre los primeros de la cola, el tipo que menos se repite esta semana; si uno ya ha esperado tres veces, le toca
      const l = c.filter((o) => !van.includes(o)).slice(0, 5), o = l.find((y) => y.n > 2) || l.reduce((a, y) => ((hay[y.x.k] || 0) < (hay[a.x.k] || 0) ? y : a));
      van.push(o); hay[o.x.k] = (hay[o.x.k] || 0) + 1; sem.push(o.x);
    }
    const fin = Math.max(...van.map((o) => c.indexOf(o)));
    c.forEach((o, i) => { if (i < fin && !van.includes(o)) o.n++; });
    colas[q] = [...c.filter((o) => !van.includes(o)), ...van.map((o) => ({ x: o.x, n: 0 }))];
  }
  return sem;
}
/** Los ocho objetos de la semana w (la misma cuenta de semanas que las misiones), del más raro al más común. */
export function deTienda(w) {
  const i = w >= W0 ? Math.min(w - W0, 3000) : ((w % 50) + 50) % 50;
  while (SEM.length <= i) SEM.push(otra());
  return SEM[i];
}
