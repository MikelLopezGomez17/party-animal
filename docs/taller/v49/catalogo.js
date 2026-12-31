// CoCo Party: lo que vende la tienda. Solo datos: los dibujos están en ropa.js y animales.js (3D), dados.js, podio.js (bailes y podios) y marcos.js (marcos del retrato).
// Cada semana salen ocho cosas, tres de ellas de un mismo tema, y cada mes llegan seis nuevas (MESES), que están a la venta todo ese mes.
// La rareza es la primera letra de la clave con la que se guarda en la cuenta (cartera/<cuenta>/inv): las reglas de Firebase cobran por ella.
export const RAREZA = {
  c: { nm: 'Común', v: 150, co: '#8fa3bf' }, r: { nm: 'Raro', v: 400, co: '#3f8cff' },
  e: { nm: 'Épico', v: 900, co: '#9b5cff' }, l: { nm: 'Legendario', v: 2000, co: '#ffb020' },
  g: { nm: 'De logro', v: 0, co: '#ff6a3d' },   // no se vende: se gana (logros.js)
};
export const HUECO = { an: 'Animal', ro: 'Ropa', h: 'Cabeza', n: 'Cuello', e: 'Gafas', au: 'Aura', ma: 'Marco', ba: 'Baile', pb: 'Podio', pa: 'Adorno del podio', da: 'Dado' };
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
// Los dados (dados.js): se ven cada vez que se tira. El trucado sigue siendo morado y el extra, rosa
const DA = `
da c tabla Dado de madera|da r dulce Dado de caramelo|da e vidrio Dado de cristal|da e magma Dado de lava|da l dorado Dado de oro`;
// Lo nuevo de cada mes. Se prepara con tiempo y sale solo cuando llega su mes: un animal, tres prendas o accesorios, un aura o un marco y un baile
const MESES = {
  '2027-01': `an r pinguino Pingüino|ro r jersey Jersey de punto|h c orejeras Gorro con orejeras|n c cascabeles Collar de cascabeles|au e nevada Nevada|ba r patinaje Patinaje sobre hielo`,
  '2027-02': `an e flamenco Flamenco|ro r lentejuelas Chaqueta de lentejuelas|h e plumaje Corona de plumas|e c antifaz Antifaz|ma r serpentinas Marco de serpentinas|ba c conga Conga`,
  '2027-03': `an r canguro Canguro|ro c equipo Camiseta del equipo|h c cintapelo Cinta del pelo|n c silbato Silbato|au r estela Estela veloz|ba e flexiones Flexiones`,
  '2027-04': `an l marciano Marciano|h r antenas Antenas|e e visor Visor espacial|n r planeta Colgante de planeta|ma e galaxia Marco de galaxia|ba r ingravido Sin gravedad`,
};
const NOMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
// Los días se cuentan desde 1970 y las semanas empiezan en lunes, igual que en las misiones (misiones.js)
const semana = (d) => Math.floor((d + 3) / 7), W1 = 2975;   // desde el lunes 4 de enero de 2027 hay temas y dados
const trae = (l, o = {}) => l.trim().split(/[|\n]/).map((x) => { const [k, r, id, ...nm] = x.trim().split(' '); return { k, r, id, nm: nm.join(' '), v: RAREZA[r].v, c: r + '_' + id, ...o }; });
const MES = Object.entries(MESES).map(([m, l]) => { const [a, b] = m.split('-').map(Number), d0 = Date.UTC(a, b - 1, 1) / 864e5, d1 = Date.UTC(a, b, 1) / 864e5; return { m, nm: NOMES[b - 1], d0, d1, l: trae(l, { d: d0, w: semana(d1 + 6), m: NOMES[b - 1] }) }; });
/** Todo lo de la tienda: { k: hueco, r: rareza, id, nm, v: precio, c: clave en la cuenta }. Lo que no estaba desde el principio lleva además
 *  d: el primer día que sale; w: la semana desde la que entra en el reparto, y m: el mes del que es novedad. */
export const COSAS = [...trae(L), ...trae(F), ...trae(DA, { d: W1 * 7 - 3, w: W1 }), ...MES.flatMap((x) => x.l)];
export const cosa = (id) => COSAS.find((x) => x.id === id) || null;
/** Lo que se copia de un sitio a otro para que alguien se vea igual en todas las pantallas. */
export const lleva = (p) => Object.fromEntries(['an', 'co', 'cl', 'h', 'e', 'n', 'ro', 'au', 'ma', 'ba', 'po', 'ti'].filter((k) => p[k]).map((k) => [k, p[k]]));
export const deHueco = (k) => COSAS.filter((x) => x.k === k);
/** Los bailes, las piezas de podio y los dados que se compran (los bots llevan uno al azar). Lo de los meses que vienen, no: que sea sorpresa. */
export const DE_PODIO = COSAS.filter((x) => ['ba', 'pb', 'pa', 'da'].includes(x.k) && x.r !== 'g' && !x.m);

// ---------- El podio propio y el dado ----------
// Se guardan en una sola palabra: base_dado_adorno, con una x si el dado es el blanco (como mucho 24 letras, lo que dejan las reglas de Firebase).
// El color del podio es siempre el de tu animal. (Hasta la 3.4 se podía elegir otro, que iba donde el dado, y hasta la 2.9 había una cuarta parte,
// las luces: en los perfiles que las tengan guardadas, no se hace caso)
export const LIBRES = {   // lo que tienen todas las cuentas desde el principio
  ba: [{ id: 'no', nm: 'Brincos' }],
  pb: [{ id: 'clasico', nm: 'Clásico' }, { id: 'arena', nm: 'Castillo de arena' }],
  pa: [{ id: 'no', nm: 'Sin adorno' }, { id: 'flores', nm: 'Flores' }],
  da: [{ id: 'no', nm: 'Blanco' }],
};
/** Las piezas que van juntas en el perfil (po). */
export const JUNTAS = ['pb', 'pa', 'da'];
const vale = (k, id) => LIBRES[k].some((x) => x.id === id) || cosa(id)?.k === k;
/** Las dos partes del podio de alguien y su dado, siempre buenas: { pb, pa, da }. */
export function partesPo(po) {
  const [b, d, a] = String(po || '').split('_');
  return { pb: vale('pb', b) ? b : 'clasico', pa: vale('pa', a) ? a : 'no', da: vale('da', d) ? d : 'no' };
}
/** Las junta otra vez. Lo de siempre no se guarda: ''. */
export const juntaPo = (p) => { const s = `${p.pb}_${p.da && p.da !== 'no' ? p.da : 'x'}_${p.pa}`; return s === 'clasico_x_no' ? '' : s; };
/** Solo el podio, sin el dado: siempre algo, aunque sea el de siempre. */
export const soloPodio = (po) => { const p = partesPo(po); return `${p.pb}_x_${p.pa}`; };
/** ¿Lleva un podio suyo? (y no solo un dado) */
export const conPodio = (po) => !!po && soloPodio(po) !== 'clasico_x_no';

// ---------- Los temas ----------
// Cada semana toca uno, por orden, y tres de las ocho cosas son de ese tema
export const TEMAS = [
  { id: 'piratas', nm: 'Semana pirata', co: '#f3c583', l: 'pirata rayas madera antor diamantes billetes trono tabla cangrejo pescador' },
  { id: 'playa', nm: 'Semana de playa', co: '#8fe3ff', l: 'tiburon hawaiana collar olas conchas mediococo ola robot sudacoco flamenco' },
  { id: 'selva', nm: 'Semana de la selva', co: '#a5e88f', l: 'mono panda zorro palmera hojas corflor dragon volcan magma canguro' },
  { id: 'deporte', nm: 'Semana del deporte', co: '#ffb08a', l: 'chandal medalla esqui patinaje equipo cintapelo silbato estela flexiones' },
  { id: 'musica', nm: 'Semana de la música', co: '#dcb4ff', l: 'cascos cuero neon energia corazon amor lentejuelas antifaz conga serpentinas plumaje' },
  { id: 'espacio', nm: 'Semana del espacio', co: '#b3c0ff', l: 'astro estrellas rayos vidrio tresd aviador marciano antenas visor planeta galaxia ingravido' },
].map((t) => ({ ...t, l: t.l.split(' ') }));
/** El tema de la semana w, o null si aún no hay. */
export const temaDe = (w) => (w >= W1 ? TEMAS[(w - W1) % TEMAS.length] : null);

// ---------- La semana ----------
// Ocho cosas a la vez, de cualquier tipo: un legendario, dos épicos, dos raros y tres comunes. Cada rareza tiene su cola: sale lo que más
// tiempo lleva sin salir, mirando que en la misma semana haya de todo un poco. Primero se eligen las tres del tema y luego las otras cinco,
// en las que nada se queda atrás más de tres turnos.
const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const baraja = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const POR = { l: 1, e: 2, r: 2, c: 3 };
const W0 = 2970, SEM = [];   // la primera semana que se calcula (diciembre de 2026) y las que ya se han calculado
let colas = null;
function otra(w) {
  if (!colas) { const r = azar(3303); colas = Object.fromEntries(Object.keys(POR).map((q) => [q, baraja(COSAS.filter((x) => x.r === q && !x.w), r).map((x) => ({ x, n: 0 }))])); }
  for (const x of COSAS) if (x.w === w && colas[x.r]) colas[x.r].unshift({ x, n: 0 });   // lo recién llegado al reparto va delante
  const hay = {}, sem = [], T = temaDe(w), luego = T ? temaDe(w + 1).l : [], VAN = Object.fromEntries(Object.keys(POR).map((q) => [q, []]));
  if (T) {
    // Las tres del tema: las que más tiempo llevan sin salir, sin repetir tipo mientras se pueda
    const l = Object.keys(POR).flatMap((q) => colas[q].map((o, i) => ({ o, q, i: i / colas[q].length })).filter(({ o }) => T.l.includes(o.x.id))).sort((a, b) => a.i - b.i);
    for (const van of [0, 1]) for (const { o, q } of l) if (Object.values(VAN).flat().length < 3 && VAN[q].length < POR[q] && !VAN[q].includes(o) && (van || !hay[o.x.k])) { VAN[q].push(o); hay[o.x.k] = (hay[o.x.k] || 0) + 1; }
  }
  for (const q in POR) {
    const c = colas[q], van = VAN[q], tema = [...van]; for (const o of van) sem.push(o.x);
    for (let i = van.length; i < POR[q]; i++) {
      // Entre los primeros de la cola, el tipo que menos se repite esta semana; si uno ya ha esperado tres veces, le toca. Lo del tema que viene se guarda para entonces
      const l = c.filter((o) => !van.includes(o) && !luego.includes(o.x.id)).slice(0, 5), o = l.find((y) => y.n > 2) || l.reduce((a, y) => ((hay[y.x.k] || 0) < (hay[a.x.k] || 0) ? y : a));
      van.push(o); hay[o.x.k] = (hay[o.x.k] || 0) + 1; sem.push(o.x);
    }
    const fin = Math.max(-1, ...van.filter((o) => !tema.includes(o)).map((o) => c.indexOf(o)));   // (que salga una del tema no hace esperar a las demás)
    c.forEach((o, i) => { if (i < fin && !van.includes(o)) o.n++; });
    colas[q] = [...c.filter((o) => !van.includes(o)), ...van.map((o) => ({ x: o.x, n: 0 }))];
  }
  return sem;
}
/** Los ocho objetos de la semana w (la misma cuenta de semanas que las misiones), del más raro al más común. */
export function deTienda(w) {
  const i = w >= W0 ? Math.min(w - W0, 3000) : ((w % 50) + 50) % 50;
  while (SEM.length <= i) SEM.push(otra(W0 + SEM.length));
  return SEM[i];
}

// ---------- El mes ----------
/** Lo nuevo del mes en el que cae el día d: { m: '2027-01', nm: 'Enero', l: las seis cosas, dias: los que quedan }, o null si no hay. */
export function novedades(d) { const x = MES.find((q) => d >= q.d0 && d < q.d1); return x ? { m: x.m, nm: x.nm, l: x.l, dias: x.d1 - d } : null; }
/** Todo lo que se puede comprar el día d. */
export const enVenta = (d) => [...deTienda(semana(d)), ...(novedades(d)?.l || [])];
/** ¿Ha salido ya? Lo de los meses que vienen no se enseña antes de tiempo. */
export const yaSalio = (x, d) => !(x.d > d);
