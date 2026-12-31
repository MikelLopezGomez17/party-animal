// CoCo Party: los packs de Cocotazos que se pagan con dinero, dentro de las apps. Solo datos: los usan el juego y el servidor (servidor/comun).
// da: los que se pagan (400 por euro) · mas: los de regalo, un 10 % más en cada escalón (el primero no lleva).
// Con lo que hay hoy en la tienda: 400 es algo raro; 1.320, algo épico y algo raro; 2.880, algo legendario y dos raros; 5.200, las ocho cosas de
// una semana; 11.200, casi todo lo legendario; 30.000, casi todo lo que existe. Haciendo todas las misiones se ganan unos 1.200 a la semana.
// El precio que vale es el de Google Play y App Store, que llega con los impuestos de cada país: eur es el que se enseña mientras no contestan.
// El nombre interno (id) es también el del producto en las dos tiendas y no cambia nunca, aunque cambien el precio o la cantidad.
export const PACKS = [
  { id: 'cocos_1', nm: 'Puñado', eur: 1, da: 400, mas: 0, co: '#8fa3bf' },
  { id: 'cocos_2', nm: 'Bolsa', eur: 3, da: 1200, mas: 120, co: '#2fcf76' },
  { id: 'cocos_3', nm: 'Cubo', eur: 6, da: 2400, mas: 480, co: '#3f8cff' },
  { id: 'cocos_4', nm: 'Cofre', eur: 10, da: 4000, mas: 1200, co: '#9b5cff' },
  { id: 'cocos_5', nm: 'Barca', eur: 20, da: 8000, mas: 3200, co: '#ff6a3d' },
  { id: 'cocos_6', nm: 'Tesoro', eur: 50, da: 20000, mas: 10000, co: '#ffb020' },
];
export const packDe = (id) => PACKS.find((p) => p.id === id) || null;
/** Todo lo que entra en la cuenta. */
export const total = (p) => p.da + p.mas;
/** El regalo, en tanto por ciento. */
export const extra = (p) => Math.round((100 * p.mas) / p.da);
