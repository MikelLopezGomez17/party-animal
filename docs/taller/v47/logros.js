// CoCo Party: los logros. Retos largos que se cumplen una vez: dan un título para poner bajo tu nombre y, algunos, algo que no se vende.
// No guardan nada aparte: salen de los totales de siempre de la cuenta (p.h en misiones.js), así que cuenta también lo jugado antes.
import { cosa } from './catalogo.js';

// id | nombre | qué se cuenta | cuánto | qué hay que hacer | título | premio (de catalogo.js)
const L = `
estreno|Primera partida|parti|1|Termina una partida|Con ganas de más
imparable|Imparable|gana|50|Gana 50 minijuegos|Máquina de ganar|peonza
todos|Buen catador|dist|12|Juega a 12 minijuegos distintos|Todoterreno|voltereta
campeon|Diez coronas|victo|10|Gana 10 partidas|Leyenda de la isla|copa
tesoro|Manos de oro|tesoro|10|Abre el cofre del tesoro o llévate el Botín 10 veces|Cazatesoros|oro
amigos|Mejor con gente|amigo|10|Termina 10 partidas con otra persona|Buena compañía|palmeras
anda|Zapatillas gastadas|anda|2000|Recorre 2.000 casillas|Trotaislas
retos|Cara a cara|reto|30|Gana 30 Retos|Nunca digo que no
secretas|Sin que nadie lo sepa|secreta|20|Cumple 20 misiones secretas|Agente secreto
dobles|Dos iguales|dobles|35|Saca dobles 35 veces|Suerte de coco
cactus|Eso pincha|cactus|12|Pínchate con 12 cactus|Abrazacactus
agua|Otra vez a remojo|agua|10|Que te pille 10 veces una ola, un remolino o la marea|Con agua en las botas
monedas|Ahorrando|monmg|600|Gana 600 Monedas Doradas en minijuegos|Bolsillos llenos
racha|Sin faltar uno|racha|14|Haz misiones 14 días seguidos|Cada día, un coco
cosas|Armario lleno|cosas|15|Compra 15 cosas en la tienda|Puro estilo
equipo|Chócala|gequipo|15|Gana 15 minijuegos en equipo|Mejor en equipo
cangrejo|Mariscada|jefe|5|Vence 5 veces al cangrejo gigante|Terror de los cangrejos`;
/** { id, nm, k, n, x: qué hacer, ti: título, da: premio o null } */
export const LOGROS = L.trim().split('\n').map((l) => { const [id, nm, k, n, x, ti, da] = l.split('|'); return { id, nm, k, n: Number(n), x, ti, da: da ? cosa(da) : null }; });
/** El título de un perfil (ti es el logro del que sale), o ''. */
export const titulo = (ti) => LOGROS.find((l) => l.id === ti)?.ti || '';
/** Lo que se lleva de cada logro. p: lo de misiones.js; compradas: cuántas cosas se han comprado. */
export function deLogros(p, compradas = 0) {
  const h = p?.h || {}, v = { ...h, dist: Object.keys(h).filter((k) => k.startsWith('j_')).length, racha: Math.max(h.racha || 0, p?.r?.[0] || 0), cosas: compradas };
  return LOGROS.map((l) => { const c = Math.min(l.n, v[l.k] || 0); return { ...l, c, ok: c >= l.n }; });
}
/** El logro que da una cosa de las que no se venden. */
export const loDa = (id) => LOGROS.find((l) => l.da?.id === id) || null;
