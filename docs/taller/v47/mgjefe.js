// Lo común de los tres minijuegos del cangrejo gigante (boca, cuerda y caparazon), en los que se juega todos contra él: el muñeco con la luz del minijuego,
// cómo sale del mar, cómo cae vencido y cómo se escapa muerto de risa, la barra de vida de arriba y la del mando.
import * as THREE from './vendor/three.module.min.js';
import { bag } from './mg-mates.js';
import { sfx, tone, hiss } from './sfx.js';
import { clamp, rand } from './mgkit.js';
import { SOL, suelta, lisa } from './mgisla.js';
import { cangrejon, CARA } from './cangrejon.js';

/** Convierte las piezas de cangrejon.js en mallas con la luz pintada de los minijuegos. */
export const mkL = (L = SOL) => (l, tinta) => { const B = bag(L); for (const q of l) B.add(q[0], q[1], q[2], q[3], q[4] || null, q[5] || {}); return suelta(B.mesh(tinta === 0 ? {} : { ink: 0.0032 })); };
export const ruge = (k = 1) => sfx.kruge(k);
export const rie = () => { for (let i = 0; i < 6; i++) { tone(250 - i * 17, 0.13, 'square', 0.1, i * 0.17, 150 - i * 9); hiss(0.07, 0.07, 'bandpass', 700, i * 0.17, 400); } };
const pasa = (x) => { x = clamp(x, 0, 1) - 1; return 1 + 2.3 * x * x * x + 1.3 * x * x; };   // llega, se pasa un poco y vuelve

export function css() {
  if (document.getElementById('jfcss')) return;
  const s = document.createElement('style'); s.id = 'jfcss';
  s.textContent = (self.PAz || String)(`
.mgx .jfv{position:absolute;left:50%;top:max(58px,11%);transform:translateX(-50%);width:min(50%,540px);display:flex;align-items:center;pointer-events:none}
.mgx .jfv svg{position:relative;z-index:1;flex:none;width:clamp(36px,4.6vw,60px);height:auto;margin-right:-12px}
.mgx .jfv span{position:relative;flex:1;height:clamp(16px,1.9vw,24px);border:3px solid #1d1b3a;border-radius:13px;background:#3a3560;overflow:hidden}
.mgx .jfv u,.mgx .jfv i{position:absolute;left:0;top:0;bottom:0;width:100%}.mgx .jfv u{background:#fff}.mgx .jfv i{background:linear-gradient(#ff9a78,#ff3b3b)}
.mgx .jfv.ay{animation:jfay .28s}@keyframes jfay{30%{transform:translateX(-50%) scale(1.05) rotate(-1deg)}65%{transform:translateX(-50%) scale(.98) rotate(1deg)}}
@media (orientation:portrait){.mgx .jfv{width:min(76%,540px)}}
#cmg .jfb{flex:none;position:relative;width:min(92%,440px);height:clamp(22px,5cqh,30px);margin:3px auto 4px;border:3px solid #fff;border-radius:14px;background:#2d2752;overflow:hidden}
#cmg .jfb i{position:absolute;inset:0 auto 0 0;width:100%;background:linear-gradient(#ff9a78,#ff3b3b);transition:width .15s linear}
#cmg .jfb b{position:relative;display:grid;place-items:center;height:100%;font:800 clamp(11px,2.7cqh,14px)/1 Nunito,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
`);
  document.head.append(s);
}
/** Barra de vida del cangrejo, arriba en la pantalla grande. */
export function vida(stage) {
  css(); const e = document.createElement('div'); e.className = 'jfv'; e.innerHTML = `${CARA}<span><u></u><i></i></span>`; stage.el.insertBefore(e, stage.hud);
  const u = e.querySelector('u'), i = e.querySelector('i'); let v = 1, w = 1;
  return {
    pon(k, ay = true) { k = clamp(k, 0, 1); if (k < v - 0.001 && ay) { e.classList.remove('ay'); void e.offsetWidth; e.classList.add('ay'); } if (k > v) w = k; v = k; i.style.width = `${(v * 100).toFixed(1)}%`; },
    paso(dt) { w += (v - w) * Math.min(1, dt * 2.6); u.style.width = `${(w * 100).toFixed(1)}%`; },
  };
}
/** La misma barra, en el mando. txt: qué mide. */
export const barra = (txt = 'Vida del cangrejo') => `<div class="jfb"><i></i><b>${txt}</b></div>`;
export const ponBarra = (el, k) => { const i = el.querySelector('.jfb i'); if (i) i.style.width = `${clamp(k, 0, 1) * 100}%`; };

/**
 * El cangrejo en su sitio del mar. o: { s tamaño, y, z, L luz, splat, isla }. H.fase: fuera (bajo el agua), sale, lucha, ko (vencido) y huye (se ríe y se va).
 * H.mano(i, x, y, z, giro, abierta) lleva una pinza a un punto del mundo; H.descanso(t) las deja en alto, moviéndose.
 */
export function jefe(stage, world, o) {
  const K = cangrejon(mkL(o.L), { patas: true, isla: o.isla }), { splat } = o, V3 = (x, y, z) => new THREE.Vector3(x, y, z), AG = -0.4; K.g.scale.setScalar(o.s); world.add(K.g);
  const aros = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 44).rotateX(-Math.PI / 2), lisa('#ffffff', 0.7)); m.position.y = AG + 0.05; world.add(m); return m; });
  const est = new THREE.Group(), eM = lisa('#ffd23f'); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), eM); m.position.set(Math.cos(i * 1.047) * 1.9, Math.sin(i * 2.1) * 0.12, Math.sin(i * 1.047) * 0.9); est.add(m); } est.position.set(0, 5.1, 1.2); est.visible = false; K.g.add(est);
  const H = {
    K, x: 0, y: o.y || 0, z: o.z, ry: o.ry || 0, alto: 7.6 * o.s, h: 1, fase: 'fuera', t: 0, q: 0, sacude: 0, rx: 0, rz: 0,
    pon(f) { if (H.fase === f) return; H.fase = f; H.t = 0; H.q = 0; if (f !== 'ko') K.ko = false; },
    chof(k = 1) { for (let i = 0; i < 5; i++) splat(H.x + rand(-3, 3) * o.s, AG, H.z + rand(-0.6, 2.4) * o.s, i % 2 ? '#d8f8ff' : '#ffffff', 9, 1.7 * k); sfx.splash(); hiss(0.6, 0.22 * k, 'lowpass', 1500, 0, 300); },
    mano(i, x, y, z, r, ab = 0.3) { const M = K.mano[i]; M.p.set(x, y, z); K.g.worldToLocal(M.p); if (r) M.r = r; M.ab = ab; },
    descanso(t) { for (const i of [0, 1]) { const s = i ? 1 : -1, M = K.mano[i]; M.p.set(s * (4.3 + 0.18 * Math.sin(t * 1.9 + i)), 2.8 + Math.sin(t * 2.3 + i * 2) * 0.36, 1.75); M.r = [0, 0, -s * 0.2]; M.ab = 0.3 + 0.45 * Math.max(0, Math.sin(t * 4.6 + i * 2.2)); } },
    enAlto(t, k = 1) { for (const i of [0, 1]) { const s = i ? 1 : -1, M = K.mano[i]; M.p.set(s * 3.8, 5 + Math.sin(t * 9 + i) * 0.3 * k, 1.9); M.r = [0, 0, s * 0.12]; M.ab = 0.5 + 0.5 * Math.sin(t * 17 + i); } },
    paso(dt, t) {
      H.t += dt; const q = H.t; let rx = 0, rz = 0;
      if (H.fase === 'fuera') H.h = 1;
      else if (H.fase === 'sale') {
        H.h = q < 0.3 ? 1 : 1 - pasa((q - 0.3) / 0.8); K.boca = 0; if (q > 0.36 && H.q < 1) { H.q = 1; H.chof(1.25); }
        if (q < 1.05) H.descanso(t); else { K.boca = q < 2.2 ? 1 : 0; K.furia = 1; H.enAlto(t); rx = -0.1; if (H.q < 2) { H.q = 2; ruge(); H.sacude = 1; } }
        if (q > 2.5) { K.furia = 0; H.pon('lucha'); }
      } else if (H.fase === 'lucha') H.h += -H.h * Math.min(1, dt * 7);
      else if (H.fase === 'ko') {
        K.ko = true; K.boca = 0.55; K.furia = 0; const k = Math.min(1, q * 2.4); rx = -0.24 * k; rz = Math.sin(t * 3) * 0.08 * k; for (const i of [0, 1]) { const s = i ? 1 : -1, M = K.mano[i]; M.p.set(s * 4.5, 1.1 + Math.sin(t * 4 + i) * 0.2, 2.5); M.r = [0.5, 0, -s * 1.45]; M.ab = 0.9; }
        if (H.q < 1) { H.q = 1; tone(420, 1.1, 'triangle', 0.2, 0, 70); H.sacude = 1; } if (q > 1.9) { const w = clamp((q - 1.9) / 1.15, 0, 1); H.h = w * w; rx -= w * 0.5; if (H.q < 2) { H.q = 2; H.chof(1.5); tone(60, 0.6, 'sine', 0.3, 0, 28); } }
      } else if (H.fase === 'huye') {
        K.furia = 0; K.boca = q < 1.6 ? 0.5 + 0.5 * Math.sin(t * 17) : 0.1; H.enAlto(t); rz = Math.sin(t * 8) * 0.06; if (H.q < 1) { H.q = 1; rie(); } if (q > 1.6) { const w = clamp((q - 1.6) / 0.8, 0, 1); H.h = w * w; if (H.q < 2) { H.q = 2; H.chof(1.2); } }
      }
      H.sacude = Math.max(0, H.sacude - dt * 1.3); H.rx += (rx - H.rx) * Math.min(1, dt * 7); H.rz += (rz - H.rz) * Math.min(1, dt * 9);
      K.g.position.set(H.x, H.y - H.h * H.alto, H.z); K.g.rotation.set(H.rx, H.ry, H.rz); K.g.updateMatrixWorld(); K.paso(dt, t); K.g.visible = H.h < 0.995; est.visible = K.ko; est.rotation.y = t * 3;
      aros.forEach((m, i) => { const p = (t * 0.42 + i / 3) % 1; m.visible = H.h < 0.6; m.position.x = H.x; m.position.z = H.z + 0.2 * o.s; m.scale.set((3.5 + p * 1.5) * o.s, 1, (2.7 + p * 1.3) * o.s); m.material.opacity = 0.6 * (1 - p) * Math.min(1, p * 6); });
    },
  };
  void V3; void stage; return H;
}
/** Monedas que saltan del agua cuando se le vence. */
export const premio = (H, splat) => { for (const c of ['#ffd23f', '#ffb52a', '#fff3b0']) splat(H.x, 1.2, H.z + 2, c, 20, 1.9); for (let i = 0; i < 6; i++) tone(880 + i * 130, 0.1, 'triangle', 0.12, i * 0.07, 1300 + i * 130); };
