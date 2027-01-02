// Piezas comunes de los minijuegos de uno contra los demás de la 4.4 (El galeón y la balsa, La máquina del gancho, El perro y las ovejas
// y El topo del barco): mandos con la vista en 3D de quien va solo, cámaras que encuadran todo el campo y formas que comparten.
import * as THREE from './vendor/three.module.min.js';
import { relXY, clamp, vibrate, holdBtn } from './mgkit.js';
import { css, mandoCorre, plano } from './mgequipo.js';
import { vista, encuadra } from './mgmalo.js';
import { performance, setInterval, clearInterval } from './reloj.js';

const CSS = `
#cmg .unm{position:relative;flex:1 1 auto;width:100%;min-height:0;border-width:3px}
#cmg .unm .unh{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);padding:.15em .8em .25em;border-radius:1em;background:rgba(29,27,58,.72);color:#fff;font:400 clamp(12px,3.6cqmin,19px)/1.15 "Lilita One",sans-serif;width:max-content;max-width:calc(100% - 16px);box-sizing:border-box;text-align:center;pointer-events:none;transition:opacity .4s}
#cmg .unm .unh.no{opacity:0}
#cmg .una{position:absolute;right:10px;top:50%;width:24px;height:50%;max-height:190px;transform:translateY(-50%);border:3px solid #1d1b3a;border-radius:14px;background:rgba(255,255,255,.86);overflow:hidden;pointer-events:none}
#cmg .una i{position:absolute;left:0;right:0;bottom:0;height:100%;background:linear-gradient(#7fd8ff,#2f9bff);transition:height .1s linear}
#cmg .una.vac{border-color:#ff3d5f}#cmg .una.vac i{background:#ff7a8a}
#cmg .unf{display:none}
#cmg .unv3 .unf{display:block;position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:0}
#cmg .unv3 .pqst,#cmg .unv3 .pqrow{position:relative;z-index:1}
#cmg .unv3 .pqst{padding:.1em .8em;border-radius:99px;background:rgba(29,27,58,.72)}#cmg .unv3 .pqst:empty{visibility:hidden}
#cmg .unv3 .dp{opacity:.86}#cmg .unv3 .cru{opacity:.8}#cmg .unv3 .lab{text-shadow:0 1px 4px #000,0 0 6px #000;opacity:1;color:#fff}
#cmg .unv3 #pqbt{transition:opacity .15s}#cmg .unv3 #pqbt.fan{opacity:.16}
#cmg .unv3 .pq2{justify-content:flex-end;gap:clamp(8px,2.4cqmin,18px)}#cmg .unv3 .pq2 .pqj{width:min(18cqw,43cqh,146px)}
@container cmg (max-aspect-ratio:1/1){#cmg .unv3 .pq2{justify-content:center}#cmg .unv3 .pq2 .pqj{width:min(30cqw,20cqh,146px)}}
#cmg .uncd{position:absolute;inset:-6px;border-radius:50%;pointer-events:none;background:conic-gradient(rgba(29,27,58,.72) calc(var(--p,0)*1%),transparent 0)}`;
export const estilo = () => { css(); if (document.getElementById('uncss')) return; const s = document.createElement('style'); s.id = 'uncss'; s.textContent = (self.PAz || String)(CSS); document.head.appendChild(s); };

/** Quien va solo toca en su vista en 3D del campo: manda { k, x, z (metros), f: dedo puesto, s: toques }. lim: [x0, x1, z0, z1]. */
export function mandoDedo(c, k, play, { lim, frase, extra = '' }) {
  estilo(); const { el, g, mg, send } = c;
  el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="pqm unm" id="unm"><span class="unh">${frase}</span>${extra}</div>`;
  Object.assign(g, { x: 0, z: 0, f: 0, s: 1, at: 0 }); const mp = el.querySelector('#unm'), v3 = g.v3 = vista(c, mp, play);
  const en = (e) => { if (v3) { const q = v3.suelo(e); return [clamp(q.x, lim[0], lim[1]), clamp(q.z, lim[2], lim[3])]; } const [u, v] = relXY(mp, e); return [lim[0] + clamp(u, 0, 1) * (lim[1] - lim[0]), lim[2] + clamp(v, 0, 1) * (lim[3] - lim[2])]; };
  const out = (f) => { g.at = performance.now(); send({ g: mg.n, k, x: Math.round(g.x * 50) / 50, z: Math.round(g.z * 50) / 50, f: g.f, s: g.s }, f); };
  const pon = (x, z) => { g.x = x; g.z = z; v3?.E.apunta?.(x, z, g.f); };
  plano(mp, { en, baja: (x, z) => { g.f = 1; g.s++; pon(x, z); out(true); vibrate(10); mp.querySelector('.unh').classList.add('no'); }, mueve: (x, z) => { pon(x, z); if (performance.now() - g.at > 45) out(false); }, suelta: () => { g.f = 0; v3?.E.apunta?.(g.x, g.z, 0); out(true); } });
  g.rep = setInterval(() => out(false), 450); c.onLeave(() => clearInterval(g.rep)); out(true);
}

/** Joystick y botón encima de la vista en 3D (quien va solo, o quien se esconde). */
export function mandoVista(c, k, btn, lab, play, color = '', extra = '', btn2 = '', color2 = '', cruz = false) {
  estilo(); const { el, g } = c, cd = '<i class="uncd"></i>'; mandoCorre(c, k, btn ? btn + cd : '', lab, `<div class="unf" id="unf"></div>${extra}`, cruz, btn2 ? btn2 + cd : '');
  g.v3 = vista(c, el.querySelector('#unf'), play); if (g.v3) g.v3.E.mando = () => [g.x, g.y]; el.classList.toggle('unv3', !!g.v3); c.onLeave(() => el.classList.remove('unv3'));
  if (color && btn) el.querySelector('#pqbt').style.setProperty('--g', color); if (color2 && btn2) el.querySelector('#pqb2').style.setProperty('--g', color2);
}
/** El botón se va llenando mientras no se puede volver a usar. q: lo que falta, de 0 a 1 */
export function recarga(el, q, sel = '#pqbt') { const b = el.querySelector(sel), i = b?.querySelector('.uncd'); if (!i) return; const v = Math.round(clamp(q, 0, 1) * 100); if (b.dataset.v === String(v)) return; b.dataset.v = v; i.style.setProperty('--p', v); b.classList.toggle('vac', v > 0); }

/** Cámara fija que mete todos esos puntos en la vista del móvil, se ponga como se ponga. m(asp): márgenes [izquierda, arriba, derecha, abajo] */
export function vistaFija(stage, pts, cab, m, fov = 46) { stage.onResize = (a) => encuadra(stage.camera, a, { cab, giro: 180, fov, pts, m: m(a) }); stage.onResize((stage.w || 3) / (stage.h || 2)); }
export const VACIO = () => [0.02, 0.1, 0.02, 0.03];   // solo hay vista
export const CON_MANDO = (a) => (a > 1.1 ? [0.24, 0.12, 0.2, 0.04] : [0.03, 0.09, 0.03, 0.4]);   // con la palanca a un lado y el botón al otro
export const CON_DOS = (a) => (a > 1.1 ? [0.25, 0.11, 0.33, 0.04] : [0.03, 0.09, 0.03, 0.42]);   // y con dos botones

/** Una cinta entre dos curvas: L es una lista de [punto de abajo, punto de arriba]. */
export function cinta(L, cierra = false) {
  const P = [], n = L.length; for (let i = 0; i < (cierra ? n : n - 1); i++) { const [a, b] = L[i], [d, e] = L[(i + 1) % n]; P.push(...a, ...d, ...e, ...a, ...e, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
/** Un aro plano en el suelo. */
const AROS = new Map();   // cada aro se hace una sola vez y se comparte entre partidas
export const aro = (r0, r1, n = 40) => { const k = `${r0}|${r1}|${n}`; let g = AROS.get(k); if (!g) { AROS.set(k, g = new THREE.RingGeometry(r0, r1, n).rotateX(-Math.PI / 2)); g.userData.keep = true; } return g; };
export const r2 = (v) => Math.round(v * 50);
export const lee = (v) => v / 50;
