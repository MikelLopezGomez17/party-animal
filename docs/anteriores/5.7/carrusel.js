// CoCo Party: el carrusel que elige el minijuego. Las fotos de los que podían salir pasan deprisa bajo la flecha, como en una ruleta, y se paran en el
// que ha tocado. Cuál es ya lo han decidido las reglas (sorteo, en rules.js): esto solo lo enseña.
import { sfx } from './sfx.js';
import { MINIGAMES } from './rules.js';
import { performance } from './reloj.js';

const PASAN = 23, LADO = 4;   // cuántas fotos pasan hasta la elegida y cuántas hay de más a cada lado, para que la tira nunca se acabe
const FLECHA = '<svg class="qfle" viewBox="0 0 60 50" aria-hidden="true"><path d="M6 6H54L30 44Z" fill="#ffd23f" stroke="#1d1b3a" stroke-width="8" stroke-linejoin="round"/></svg>';
let raf = 0; const fotos = new Map();
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Trae las fotos con tiempo, de una en una, para que al empezar a girar ya estén. */
export function trae(ids) {
  const l = ids.filter((id) => !fotos.has(id)); if (!l.length) return;
  const sig = () => { const id = l.shift(); if (!id) return; const q = new Image(); q.onload = q.onerror = () => setTimeout(sig, 30); fotos.set(id, q); q.src = `./img/mini/${id}.png`; }; sig(); sig();
}
export function para() { cancelAnimationFrame(raf); raf = 0; }
/** El nombre de lo que se va a jugar: m es el modo y n cuánta gente hay. */
export const modoTxt = (m, n) => (m === 'reto' || (m === 'todos' && n === 2) ? '1 contra 1' : m === '2v2' ? '2 contra 2' : m === '1vN' ? `1 contra ${n - 1}` : m === 'jefe' ? 'Todos contra el cangrejo' : 'Todos contra todos');
/** Gira y se para en id. l: los demás que podían salir · tit: el modo · dura: ms girando · quieto: sin movimiento, enseña directamente el elegido.
 *  espera: dice si la partida está en pausa, para dejar la tira quieta mientras tanto. */
export function gira(caja, { id, l, tit, dura = 2800, quieto = false, espera = () => false }) {
  para();
  // La tira repite siempre el mismo orden, colocado para que en el puesto FIN caiga el elegido: así nunca salen dos iguales seguidos
  const ids = [id, ...l], n = ids.length, FIN = LADO + PASAN, nm = (x) => MINIGAMES.find((m) => m.id === x)?.nm || '', en = (p) => ids[(((p - FIN) % n) + n) % n];
  caja.innerHTML = `<div class="qtit"><small>${esc(tit)}</small><b>¿Qué minijuego toca?</b></div><div class="qban"><div class="qtir">${Array.from({ length: FIN + LADO + 1 }, (_, p) => `<div class="qcar"><img src="./img/mini/${en(p)}.png" alt="" width="360" height="225"><b>${esc(nm(en(p)))}</b></div>`).join('')}</div>${FLECHA}</div><div class="qnom"><b>&nbsp;</b></div>`;
  const tira = caja.querySelector('.qtir'), fle = caja.querySelector('.qfle'), car = tira.children, el = car[FIN], des = (Math.random() - 0.5) * 0.62; let paso = 0, ancho = 0, ult = LADO, uu = 0, tac = 0, fin = 0;
  const mide = () => { ancho = car[0].offsetWidth; paso = car[1].offsetLeft - car[0].offsetLeft; }, pon = (p) => { tira.style.transform = `translate3d(${-(p * paso + ancho / 2)}px,0,0)`; };
  const elige = () => { fin = performance.now(); caja.classList.add('ya'); el.classList.add('sal'); caja.querySelector('.qnom').innerHTML = `<b class="res">${esc(nm(id))}</b>`; sfx.good(); sfx.coin(2); };
  caja.classList.remove('ya'); mide(); addEventListener('resize', mide);
  if (quieto) { pon(FIN); elige(); removeEventListener('resize', mide); return; }
  pon(LADO); let t0 = performance.now(), antes = t0; sfx.whoosh();
  const tic = () => {
    if (!caja.isConnected || !caja.contains(tira)) { removeEventListener('resize', mide); return; } raf = requestAnimationFrame(tic);
    const t = performance.now(), va = t - antes; antes = t; if (espera()) { t0 += va; uu += va; if (fin) fin += va; return; }
    const u = Math.min(1, (t - t0) / dura), dt = Math.min(0.1, (t - (uu || t)) / 1000); uu = t;
    // Sale lanzada y va frenando; se para dentro de la foto elegida, no siempre en el centro, y luego la foto se coloca bajo la flecha
    let p = LADO + (PASAN + des) * (1 - Math.pow(1 - u, 2.7)); if (u >= 1) { if (!fin) elige(); const k = Math.min(1, (t - fin) / 280); p = FIN + des * (1 - k) * (1 - k); if (k >= 1) { cancelAnimationFrame(raf); raf = 0; removeEventListener('resize', mide); } }
    const q = Math.floor(p + 0.5); if (q !== ult) { ult = q; tac = 1; sfx.kroul(u); } tac = Math.max(0, tac - dt * 9); pon(p); fle.style.transform = `translateX(-50%) rotate(${(tac * 15).toFixed(1)}deg)`;
  };
  raf = requestAnimationFrame(tic);
}
