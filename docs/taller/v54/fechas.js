// CoCo Party: las fechas en las que la isla se viste sola. Es solo decoración: las reglas no cambian. Los adornos están en fiestas.js.
// Con ?fiesta=navidad, carnaval, verano o halloween se ve esa cualquier día, y con ?fiesta=no, la isla de siempre.
export const FIESTAS = ['navidad', 'carnaval', 'verano', 'halloween'];
const dia = (a, m, d) => Math.round(Date.UTC(a, m - 1, d) / 864e5);
/** El domingo de Pascua de un año, en días desde 1970. El Carnaval se mueve con él. */
export function pascua(a) {
  const n = a % 19, b = Math.floor(a / 100), c = a % 100, h = (19 * n + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((n + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114;
  return dia(a, Math.floor(q / 31), (q % 31) + 1);
}
/** La fiesta de un día (año, mes del 1 al 12 y día), o ''. */
export function fiestaDe(a, m, d) {
  const x = m * 100 + d, q = dia(a, m, d) - pascua(a);
  if (x >= 1208 || x <= 106) return 'navidad';   // del 8 de diciembre a Reyes
  if (q >= -58 && q <= -42) return 'carnaval';   // desde el viernes de dos semanas antes hasta el domingo siguiente (el Miércoles de Ceniza cae 46 días antes de Pascua)
  if (x >= 621 && x <= 831) return 'verano';
  return x >= 1024 && x <= 1102 ? 'halloween' : '';
}
let fija = null; try { fija = new URLSearchParams(location.search).get('fiesta'); } catch { /* sin página */ }
/** Para probar: una fiesta concreta, 'no' (ninguna) o null (la que toque). */
export const fijaFiesta = (id) => { fija = id; };
/** La de hoy, o ''. */
export function fiesta() { if (fija !== null) return FIESTAS.includes(fija) ? fija : ''; const h = new Date(); return fiestaDe(h.getFullYear(), h.getMonth() + 1, h.getDate()); }
