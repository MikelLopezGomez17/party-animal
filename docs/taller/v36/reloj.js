// El reloj de los minijuegos, que se puede parar (botón de pausa).
// Los minijuegos no usan directamente performance.now, setTimeout, setInterval ni requestAnimationFrame del navegador, sino los de aquí,
// que se llaman igual: con importarlos basta. Mientras hay pausa la hora no corre, los temporizadores se quedan con el tiempo que les
// faltaba y los fotogramas esperan; al seguir, todo continúa como si no hubiera pasado nada.
// La tablet y los móviles paran y siguen a la misma hora, y lo que se ha parado en total (desfase) es el mismo en todos: por eso las
// horas que se mandan unos a otros siguen cuadrando después de una pausa. Para el ping hace falta la hora de verdad: la da mgkit.nowReal().
const W = window;
let off = 0, at = 0, on = false, ade = 0;   // off: lo parado hasta ahora (ms); at: hora de verdad en la que se paró; on: está parado; ade: lo que se ha adelantado la explicación (demo.js)
const virt = () => (on ? at : W.performance.now()) - off + ade;
export const performance = { now: virt, get timeOrigin() { return W.performance.timeOrigin; } };
export const desfase = () => off;
/** Lo que hay que restarle a la hora de verdad para tener la de este reloj. */
export const corrido = () => off - ade;
export const enPausa = () => on;
/** La hora de un toque (e.timeStamp), en este reloj. */
export const sello = (e) => (e && e.timeStamp > 0 ? e.timeStamp - off + ade : 0);

// ---------- Temporizadores ----------
const TM = new Map(), RF = new Map();
let n = 0;
function arma(id) {
  const t = TM.get(id);
  W.clearTimeout(t.h);
  t.h = on ? 0 : W.setTimeout(() => {
    if (TM.get(id) !== t || on) return;
    if (t.cada === null) TM.delete(id);
    else { t.a = Math.max(t.a + t.cada, virt()); arma(id); }
    t.f(...t.x);
  }, Math.max(0, t.a - virt()));
}
const pon1 = (f, ms, x, cada) => { TM.set(++n, { f, x, a: virt() + ms, cada, h: 0 }); arma(n); return n; };
export const setTimeout = (f, ms = 0, ...x) => pon1(f, Math.max(0, Number(ms) || 0), x, null);
export const setInterval = (f, ms = 0, ...x) => { const c = Math.max(4, Number(ms) || 0); return pon1(f, c, x, c); };
export const clearTimeout = (id) => { const t = TM.get(id); if (t) { W.clearTimeout(t.h); TM.delete(id); } };
export const clearInterval = clearTimeout;
const armaF = (id) => { const r = RF.get(id); r.h = on ? 0 : W.requestAnimationFrame((t) => { RF.delete(id); r.f(t - off + ade); }); };
export const requestAnimationFrame = (f) => { RF.set(++n, { f, h: 0 }); armaF(n); return n; };
export const cancelAnimationFrame = (id) => { const r = RF.get(id); if (r) { W.cancelAnimationFrame(r.h); RF.delete(id); } };

// ---------- Parar y seguir ----------
let anis = [];   // animaciones de la página (CSS y demás) del minijuego y de su mando, paradas
const todos = () => { for (const id of [...TM.keys()]) arma(id); };
/** Para el reloj. real: a qué hora de verdad (la de performance.now) se paró; si no se dice, ahora mismo. */
export function para(real = W.performance.now()) {
  if (on) return;
  at = real; on = true;
  todos();
  for (const r of RF.values()) { W.cancelAnimationFrame(r.h); r.h = 0; }
  try { anis = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.mgx,#cmg')); for (const a of anis) a.pause(); } catch { anis = []; }
}
/** Sigue. total: lo parado en total contando esta pausa; si no se dice, lo que haya durado. */
export function sigue(total = off + W.performance.now() - at) {
  if (!on) return pon(total);
  on = false; off = total;
  todos();
  for (const id of [...RF.keys()]) armaF(id);
  for (const a of anis) try { a.play(); } catch { /* ya no está */ }
  anis = [];
}
// ---------- La explicación (demo.js): pasa deprisa las esperas de un minijuego y luego no deja rastro ----------
export function adelanta(ms) { ade += ms; todos(); }
export const marca = () => n;
/** Tira lo que haya quedado pendiente desde la marca y vuelve a la hora de siempre. */
export function barre(m) {
  for (const id of [...TM.keys()]) if (id > m) clearTimeout(id);
  for (const id of [...RF.keys()]) if (id > m) cancelAnimationFrame(id);
  if (ade) { ade = 0; todos(); }
}
/** Pone lo parado en total (un móvil que entra cuando ya ha habido pausas). */
export function pon(total) { if (on || total === off) return; off = total; todos(); }
