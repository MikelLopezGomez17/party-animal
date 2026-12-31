// CoCo Party: el teclado de los ordenadores, cuando hacen de mando. Las flechas (o WASD) mueven la palanca o la cruceta y, si el mando no tiene,
// pulsan el botón que queda a ese lado. El espacio (o Intro) pulsa el botón principal, y los números, los botones por su orden.
// Se hace como si un dedo tocara cada cosa: así vale para todos los minijuegos y casi ninguno tiene que saberlo. Lo que quiera otra tecla la dice
// con data-tecla="Space KeyE" (las que sean), y una zona por la que se desliza el dedo, con data-desliza.
import { PC } from './calidad.js';

const LADO = { ArrowUp: 'u', KeyW: 'u', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l' };
const VA = { u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] };
const $ = (i) => document.getElementById(i), ve = (e) => !!e && e.isConnected && e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden';
const centro = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, Math.min(r.width, r.height) / 2]; };
const dedo = (e, tipo, id, x, y) => e.dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'mouse', button: 0, buttons: tipo === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true }));
const lados = new Map(), suelta = new Map();   // flechas pulsadas · qué hacer al soltar cada tecla
let pal = null, num = 9100;

/** Los botones del mando que hay a la vista: los del minijuego o, si no hay, los del turno. */
function botones() {
  const c = ve($('cmgc')) ? $('cmgc') : ve($('cdice')) ? $('cdice') : ve($('cmain')) ? $('cmain') : null;
  return c ? [...c.querySelectorAll('button')].filter((b) => !b.disabled && ve(b) && getComputedStyle(b).pointerEvents !== 'none') : [];
}
const grande = (l) => l.reduce((m, b) => (!m || b.offsetWidth * b.offsetHeight > m.offsetWidth * m.offsetHeight ? b : m), null);
/** El botón que queda más hacia un lado, si lo hay. */
function deLado(l) {
  const b = botones(), q = b.filter((x) => !x.dataset.tecla && x.classList.contains(l)); if (q.length === 1) return q[0]; if (b.length < 2) return null; const p = b.map(centro), mx = p.reduce((s, q) => s + q[0], 0) / p.length, my = p.reduce((s, q) => s + q[1], 0) / p.length; let m = null, k = 0;
  p.forEach((q, i) => { const x = q[0] - mx, y = q[1] - my, d = x * VA[l][0] + y * VA[l][1]; if (d > 8 && d > Math.hypot(x, y) * 0.75 && d > k + 2) { k = d; m = b[i]; } });
  return m;
}
/** Aprieta un botón como con el dedo; devuelve cómo soltarlo. */
function aprieta(b) {
  const id = ++num, [x, y] = centro(b); dedo(b, 'pointerdown', id, x, y);
  return () => { if (!b.isConnected) return; dedo(b, 'pointerup', id, x, y); b.click(); };
}
/** Lleva la palanca a donde digan las flechas que hay pulsadas. */
function mueve() {
  const l = [...lados.values()];
  if (pal && !pal.e.isConnected) pal = null;
  if (!l.length) { if (pal) { dedo(pal.e, 'pointerup', pal.id, pal.x, pal.y); pal = null; } return; }
  if (!pal) {
    const e = [...document.querySelectorAll('#cmgc .dp,#cmgc .cru')].filter(ve).pop(); if (!e) return;
    const [x, y, r] = centro(e); pal = { e, x, y, r, id: ++num, cruz: e.matches('.cru') }; const v = VA[l[l.length - 1]];
    dedo(e, 'pointerdown', pal.id, pal.cruz ? x + v[0] * r * 0.62 : x, pal.cruz ? y + v[1] * r * 0.62 : y);
  }
  let x = 0, y = 0; for (const k of pal.cruz ? l.slice(-1) : l) { x += VA[k][0]; y += VA[k][1]; }
  const d = Math.hypot(x, y) || 1; dedo(pal.e, 'pointermove', pal.id, pal.x + (x / d) * pal.r * 0.64, pal.y + (y / d) * pal.r * 0.64);
}
const hay = () => ve($('cmgc')) || $('ctrl')?.classList.contains('on');
/** ¿Es para el mando? Lo mira primero tele.js, que lleva las teclas de los menús. */
export function tecla(e) {
  if (!PC || e.ctrlKey || e.altKey || e.metaKey || !hay() || document.querySelector('.over.on')) return false;
  if (document.activeElement?.matches?.('input,textarea,select,[role="slider"]')) return false;
  const c = e.code, l = LADO[c], suyo = ve($('cmgc')) && [...document.querySelectorAll(`#cmgc [data-tecla~="${c}"]`)].find(ve);
  if (suyo) { if (!e.repeat && !suelta.has(c) && !suyo.disabled) suelta.set(c, aprieta(suyo)); return true; }
  if (l) {
    if (!ve($('cmgc'))) return false; if (e.repeat || lados.has(c) || suelta.has(c)) return true;
    if (pal || document.querySelector('#cmgc .dp,#cmgc .cru')) { lados.set(c, l); mueve(); return true; }
    const z = document.querySelector('#cmgc [data-desliza]'); if (ve(z)) { const id = ++num, [x, y, r] = centro(z), k = Math.min(r * 0.7, 90), v = VA[l]; dedo(z, 'pointerdown', id, x, y); for (const f of [0.4, 0.75, 1]) dedo(z, 'pointermove', id, x + v[0] * k * f, y + v[1] * k * f); dedo(z, 'pointerup', id, x + v[0] * k, y + v[1] * k); return true; }
    const b = deLado(l); if (b) suelta.set(c, aprieta(b)); return true;
  }
  const ok = c === 'Space' || c === 'Enter' || c === 'NumpadEnter', n = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (!ok && !n) return false;
  if (e.repeat || suelta.has(c) || (ok && document.querySelector('#cmgc [data-cifras]'))) return true;   // con un teclado de símbolos no hay botón grande: solo valen los números
  const t = botones(), b = ok ? grande(t) : t.map((q) => [q, centro(q)]).sort((p, q) => (Math.abs(p[1][1] - q[1][1]) > 14 ? p[1][1] - q[1][1] : p[1][0] - q[1][0]))[n[1] - 1]?.[0];
  if (!b) return false; suelta.set(c, aprieta(b)); return true;
}
if (PC) {
  const sube = (e) => { const c = e.code, f = suelta.get(c); if (f) { suelta.delete(c); e.preventDefault(); e.stopPropagation(); f(); } if (lados.delete(c)) { e.preventDefault(); mueve(); } };
  addEventListener('keyup', sube, true);
  addEventListener('blur', () => { lados.clear(); mueve(); for (const f of suelta.values()) f(); suelta.clear(); });
}
