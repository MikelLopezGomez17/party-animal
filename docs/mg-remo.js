// Remo a dúo (dos contra dos): carrera de barcas por un lago con cerezos. En cada barca uno lleva el remo izquierdo y otro el
// derecho. Si los dos reman a la vez, la barca sale disparada y suben una racha; si rema solo uno, avanza poco y gira hacia el
// lado contrario: así se esquivan las rocas. Gana la primera barca que cruce la meta.
//   · «A la vez» se decide con la hora de cada toque en el reloj común (la apunta el móvil), no con la de llegada: el retraso de
//     la red no cuenta. Un tambor marca el compás en la tablet y en los móviles, para que sea fácil coincidir.
//   · Un bot con un compañero humano rema cuando rema él; si hay que girar, para o rema solo según haga falta.
// Versión sorpresa «Cocodrilos» (mg.vr = 1): parte de las rocas son cocodrilos que cruzan de lado a lado.
import * as THREE from 'three';
import { bag, cbox, turned, lump, glows, motes, paint, puff, skin, noInk, rng, D } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { esc, wait, rand, clamp, lerp, gauss, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, seeded, holdBtn, nowMs, hostNow, toLocal, clockOk, MGDBG } from './mgkit.js';

const LEN = 190, CW = 4.1, CX = 6.3, TMAX = 110;              // largo de la carrera, media anchura del canal y centro de cada canal
const SYNC = 190, REST = 400, WAITS = 340;                     // ms: margen para «a la vez», descanso entre remadas y espera antes de darla por suelta
const DRAG = 0.62, STR = 0.5, TURN = 0.42, BEAT = 640;         // freno del agua, cuánto se endereza sola la barca, giro de una remada suelta y compás del tambor (ms)
const BR = 0.95;                                               // radio de la barca para los choques

function css() {
  if (document.getElementById('rmcss')) return;
  const s = document.createElement('style');
  s.id = 'rmcss';
  s.textContent = `
.mgx .rmv{position:absolute;pointer-events:none;overflow:hidden}.mgx .rmv+.rmv{border-left:6px solid #1d1b3a}
@media (orientation:portrait){.mgx .rmv+.rmv{border-left:0;border-top:6px solid #1d1b3a}}
.mgx .rmc{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);white-space:nowrap;font:400 clamp(20px,3.6vw,46px)/1.05 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-align:center;opacity:0}
.mgx .rmc.on{opacity:1}.mgx .rmc.pop{animation:rmp .28s cubic-bezier(.3,1.7,.5,1)}@keyframes rmp{0%{scale:.6}60%{scale:1.15}}
.mgx .rmc.s{color:#ffd23f}
.mgx .rmbar{position:absolute;left:8%;right:8%;top:max(60px,11%);height:12px;border:3px solid #1d1b3a;border-radius:9px;background:rgba(255,255,255,.75)}.mgx .rmbar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px}
#cmg .rmw{position:relative;flex:1;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:1.4cqh}
#cmg .rmst{font:400 clamp(17px,5.4cqmin,28px) "Lilita One",sans-serif;text-align:center;min-height:1.3em}#cmg .rmst.s{color:#ffd23f}
#cmg .rmb{position:relative;flex:1;min-height:0;width:100%;border:6px solid #fff;border-radius:34px;background:radial-gradient(circle at 50% 30%,var(--a),var(--b) 70%);box-shadow:0 11px 0 #0e0c24;color:#fff;font:400 clamp(38px,15cqmin,92px)/1 "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;display:grid;place-content:center;justify-items:center;gap:1cqh;touch-action:none;overflow:hidden;transition:transform .04s,box-shadow .04s}
#cmg .rmb.dn{transform:translateY(8px);box-shadow:0 3px 0 #0e0c24}
#cmg .rmb.syn{animation:rmsy .35s}@keyframes rmsy{30%{box-shadow:0 0 0 12px #ffd23f}}
#cmg .rmb small{font:400 clamp(16px,5cqmin,28px) "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a}
#cmg .rmb svg{width:min(34cqmin,190px);height:auto}
#cmg .rmr{position:absolute;left:50%;top:50%;width:62cqmin;aspect-ratio:1;border-radius:50%;border:8px solid rgba(255,255,255,.75);transform:translate(-50%,-50%) scale(1);pointer-events:none;opacity:0}
`;
  document.head.appendChild(s);
}
const OAR = (k) => `<svg viewBox="0 0 100 60" aria-hidden="true" ${k ? 'style="transform:scaleX(-1)"' : ''}><g stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"><path d="M92 8L38 38" stroke-width="13" stroke-linecap="round"/><path d="M92 8L38 38" stroke="#ffcf8f" stroke-width="6" stroke-linecap="round"/><path d="M42 30l8 13C38 58 16 58 6 52c4-10 20-22 36-22z" fill="#ff8a4a"/></g></svg>`;

// Obstáculos y corrientes: los mismos en los dos canales
function course(seed, croc) {
  const R = seeded(seed), rocks = [], boosts = [];
  let last = 0;
  for (let s = 24; s < LEN - 12; s += 13.5 + R() * 3.5) {
    let side; do { side = Math.floor(R() * 3) - 1; } while (side === last && R() < 0.75);
    last = side;
    const r = 0.85 + R() * 0.25, x = side * 2.1;
    if (croc && R() < 0.4) rocks.push({ s, x: 0, r: 0.85, amp: 2.4, w: 0.8 + R() * 0.5, ph: R() * 6.3 }); else rocks.push({ s, x, r, seed: 1 + Math.floor(R() * 90) });
    if (!croc && s > 90 && R() < 0.4 && side) rocks.push({ s: s + 0.8, x: x > 0 ? -3.2 : 3.2, r: 0.6, seed: 3 + Math.floor(R() * 90) });
    if (R() < 0.42) boosts.push({ s: s + 6.6, x: (R() < 0.5 ? -1 : 1) * (0.6 + R() * 1.3) });
  }
  return { rocks, boosts };
}
const rockX = (o, t) => (o.amp ? Math.sin(t * o.w + o.ph) * o.amp : o.x);

// ---------- Lago ----------
function lake(S, crs) {
  const clock = { value: 0 }, sun = { key: [-0.5, 0.75, 0.42], keyCol: '#fff0d8', sky: '#bcd0f6', gnd: '#6f7a8a', k: 0.75 };
  S.background = new THREE.Color('#cfe6ff'); S.fog = new THREE.Fog('#cfe6ff', 34, 92);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), skin(paint(1024, 354, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b9cf0'); g.addColorStop(0.45, '#a8d2ff'); g.addColorStop(0.72, '#ffe3ea'); g.addColorStop(1, '#cfe6ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const hill = (y, a, col, top, sd) => { const R = rng(sd); c.beginPath(); c.moveTo(0, h); let x = 0, up = true; const P = []; while (x < w + 80) { P.push([x, up ? y - a * (0.6 + R() * 0.6) : y]); x += 46 + R() * 60; up = !up; } c.lineTo(0, y); P.forEach(([px, py]) => c.lineTo(px, py)); c.lineTo(w, h); c.closePath(); c.fillStyle = col; c.fill(); if (top) P.forEach(([px, py], i) => { if (py < y) { const l = P[i - 1], r = P[i + 1]; if (!l || !r) return; const k = 0.36; c.beginPath(); c.moveTo(px, py); c.lineTo(px + (r[0] - px) * k, py + (r[1] - py) * k); c.lineTo(px + 6, py + a * 0.24); c.lineTo(px - 5, py + a * 0.36); c.lineTo(px + (l[0] - px) * k, py + (l[1] - py) * k); c.fillStyle = top; c.fill(); } }); };
    hill(h * 0.8, 96, '#8fa6de', '#ffffff', 3); hill(h * 0.84, 60, '#7f8fd0', '', 8); hill(h * 0.9, 34, '#e79ac0', '', 5);
    for (const [x, y, s, o] of [[150, 90, 20, 0.95], [420, 60, 26, 0.95], [700, 104, 18, 0.9], [900, 66, 22, 0.95], [560, 150, 13, 0.8]]) puff(c, x, y, s, '#ffffff', '#d6def8', o);
  }), { depthWrite: false, fog: false }));
  sky.renderOrder = -5; S.add(sky);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 130).rotateX(-Math.PI / 2), noInk(new THREE.ShaderMaterial({ uniforms: { uT: clock, uC: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vP;
void main(){ float d = distance(vP, uC.xz); vec2 p = vP + vec2(0.0, -uT * 0.5);
 float a = sin(p.x * 1.1 + sin(p.y * 0.8 + uT * 0.5) * 1.6) * sin(p.y * 1.7 + sin(p.x * 0.7) * 1.1), b = sin(p.x * 0.6 + 2.0 + sin(p.y * 0.5) * 1.5) * sin(p.y * 0.9 - uT * 0.3);
 vec3 c = mix(vec3(0.10, 0.62, 0.72), vec3(0.16, 0.74, 0.78), smoothstep(-0.6, 0.6, b)); float f = 1.0 - smoothstep(14.0, 46.0, d);
 c = mix(c, vec3(0.62, 0.95, 0.94), smoothstep(0.78, 0.84, a) * 0.6 * f); c = mix(c, vec3(0.07, 0.5, 0.66), smoothstep(0.72, 0.8, -a) * 0.4 * f);
 c = mix(c, vec3(0.62, 0.78, 1.0), smoothstep(22.0, 86.0, d)); gl_FragColor = vec4(c, 1.0);
}` })));
  S.add(water);
  // Orillas por tramos (así solo se dibuja lo que se ve): la de cada lado y la isleta de en medio, con cerezos, farolillos y juncos
  const edge = CX + CW, mid = CX - CW, R = rng(21), PINK = ['#ff9fc6', '#ffb7d5', '#ff86b4', '#ffcfe3'];
  const tree = (B, F, x, z, s) => { B.add(new THREE.CylinderGeometry(0.12, 0.24, 2, 7), '#7a4a4a', [x, 1, z], s, [0, 0, 0.12]).add(new THREE.CylinderGeometry(0.07, 0.12, 1.1, 6), '#7a4a4a', [x + 0.4 * s, 2 * s, z], s, [0, 0, -0.8]); [[0, 2.7, 0, 1.15], [0.95, 2.35, 0.2, 0.8], [-0.9, 2.3, -0.2, 0.85], [0.2, 3.35, -0.1, 0.8], [0.1, 2.3, 0.8, 0.7]].forEach(([a, b, c, r], i) => F.add(lump(1 + ((i * 7 + Math.abs(x * 3 + z)) | 0) % 50, 1, 0.2), PINK[(i + (Math.abs(z) | 0)) % 4], [x + a * s, b * s, z + c * s], r * s, null, { low: '#d9609c', sw: 0.12 })); };
  const lamp = (B, L, x, z, c) => { B.add(D.pole, '#c23b4e', [x, 0.9, z], [0.06, 1.8, 0.06]).add(cbox(0.6, 0.1, 0.1), '#c23b4e', [x, 1.75, z]).add(turned([[0, -0.3], [0.16, -0.26], [0.25, 0], [0.16, 0.26], [0, 0.3]], 10), c, [x, 1.36, z], 1, null, { glow: 0.95 }); };
  for (let k = 0; k < 6; k++) {
    const z0 = 16 - k * 44, z1 = z0 - 44, zc = (z0 + z1) / 2, B = bag(sun), F = bag({ ...sun, k: 0.85 });
    for (const s of [-1, 1]) {
      B.add(cbox(9, 0.7, 44.4, 0.25), '#7fd06a', [s * (edge + 4.6), 0.02, zc], 1, null, { low: '#b58a5a', lk: 0.9 });
      for (let i = 0; i < 9; i++) B.add(lump(i + k * 9, 0, 0.3), i % 2 ? '#c9cfe2' : '#aab2d0', [s * (edge + 0.12 + R() * 0.25), 0.02, z0 - i * 4.9 - R() * 2], [0.5 + R() * 0.4, 0.34 + R() * 0.3, 0.6 + R() * 0.4]);
      for (let i = 0; i < 4; i++) tree(B, F, s * (edge + 2 + R() * 3.4), z0 - 5 - i * 11 - R() * 4, 1.1 + R() * 0.5);
      for (let i = 0; i < 8; i++) F.add(D.dot, ['#ffd23f', '#ffffff', '#ff7aa8', '#b98cff'][i % 4], [s * (edge + 0.9 + R() * 3), 0.44, z0 - R() * 44], 0.13);
      lamp(B, 0, s * (edge + 0.75), z0 - 14, '#ffb45a'); lamp(B, 0, s * (edge + 0.75), z0 - 36, '#ff7a6a');
    }
    B.add(cbox(mid * 2, 0.5, 44.4, 0.2), '#8bd872', [0, 0, zc], 1, null, { low: '#b58a5a', lk: 0.9 });
    for (let i = 0; i < 12; i++) B.add(lump(i + 60, 0, 0.3), '#bcc3dd', [(i % 2 ? 1 : -1) * mid, 0, z0 - i * 3.7 - R()], [0.36, 0.3, 0.5]);
    for (let i = 0; i < 10; i++) { const z = z0 - i * 4.4 - R() * 2, x = (R() - 0.5) * 2.6; for (let q = 0; q < 3; q++) F.add(D.cone, '#4fb35a', [x + q * 0.14, 0.7, z + q * 0.1], [0.05, 0.9 + R() * 0.4, 0.05], [0.1 * q, 0, 0.14 * (q - 1)], { sw: 0.2 }); if (i % 3 === 0) F.add(D.ball, i % 2 ? '#ff7aa8' : '#ffd23f', [x + 0.5, 0.42, z], [0.24, 0.2, 0.24]); }
    lamp(B, 0, 0, z0 - 22, '#ffd23f');
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (mid + 0.42 + R() * 0.3), z = z0 - 7 - i * 14 - R() * 5; F.add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12, 1, false, 0.3, 5.7), '#3fae62', [x, 0.05, z]); if (i % 2) F.add(D.cone, '#ff9fc6', [x, 0.17, z], [0.16, 0.24, 0.16], [Math.PI, 0, 0]); }
    S.add(B.mesh(), F.mesh({ sway: clock, amp: 0.2 }));
  }
  // Rocas y corrientes de los dos canales, salida y meta
  const croc = bag(sun); croc.add(cbox(0.95, 0.42, 2, 0.18), '#4fae5c', [0, 0.2, 0], 1, null, { low: '#c9e08a' }).add(cbox(0.66, 0.22, 1, 0.1), '#5cc06a', [0, 0.34, 1.35]).add(cbox(0.6, 0.12, 0.95, 0.05), '#c9e08a', [0, 0.17, 1.32]).add(D.cone, '#4fae5c', [0, 0.2, -1.6], [0.3, 1.4, 0.2], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) croc.add(D.cone, '#2f8a48', [0, 0.5, 0.6 - i * 0.45], [0.12, 0.24, 0.16]); for (const s of [-1, 1]) croc.add(D.ball, '#ffffff', [s * 0.22, 0.56, 0.9], 0.15).add(D.ball, '#1d1b3a', [s * 0.22, 0.6, 1.01], 0.075);
  const cg = croc.geo(), cm = new THREE.MeshBasicMaterial({ vertexColors: true }), crocs = [], RB = bag(sun), rings = [];
  for (const ti of [0, 1]) for (const o of crs.rocks) {
    const cx = ti ? CX : -CX;
    if (o.amp) { const m = new THREE.Mesh(cg, cm); m.position.set(cx, 0, -o.s); S.add(m); crocs.push({ m, o, cx }); } else {
      RB.add(lump(o.seed, 1, 0.34), '#9aa3c4', [cx + o.x, 0.12, -o.s], [o.r, o.r * 0.95, o.r], null, { low: '#5d6690', lk: 0.6 }).add(lump(o.seed + 4, 0, 0.3), '#b9c1dc', [cx + o.x + o.r * 0.55, 0.05, -o.s + o.r * 0.5], o.r * 0.45).add(D.ball, '#7fd06a', [cx + o.x - 0.1, o.r * 0.92, -o.s], [o.r * 0.5, 0.13, o.r * 0.45]); rings.push([cx + o.x, 0.04, -o.s, o.r * 3.1, o.r * 3.1, '#ffffff', 0.8]); }
  }
  S.add(RB.mesh({ ink: 0.003 }));
  const foam = paint(128, 128, (c) => { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, r = 44 + Math.sin(a * 5) * 4 + Math.sin(a * 3 + 1) * 3; c[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.stroke(); });
  if (rings.length) S.add(glows(rings, foam, { floor: true, dark: true, order: 1 }));
  const chev = paint(128, 256, (c) => { c.strokeStyle = '#fff6b0'; c.lineWidth = 22; c.lineCap = c.lineJoin = 'round'; for (let y = 30; y < 256; y += 64) { c.beginPath(); c.moveTo(26, y + 34); c.lineTo(64, y); c.lineTo(102, y + 34); c.stroke(); } }, [1, 1]);
  const bm = noInk(new THREE.MeshBasicMaterial({ map: chev, transparent: true, depthWrite: false })), bg = new THREE.PlaneGeometry(1.9, 4.4).rotateX(-Math.PI / 2);
  for (const ti of [0, 1]) for (const b of crs.boosts) { const m = new THREE.Mesh(bg, bm); m.position.set((ti ? CX : -CX) + b.x, 0.05, -b.s); m.renderOrder = 1; S.add(m); }
  const A = bag(sun);
  for (const [z, a, b] of [[-10, '#3f8cff', '#ffffff'], [-LEN, '#ff3d7f', '#ffd23f']]) for (const cx of [-CX, CX]) {
    for (const s of [-1, 1]) A.add(D.cyl, a, [cx + s * (CW + 0.1), 3.1, z], [0.18, 6.4, 0.18]).add(D.ball, b, [cx + s * (CW + 0.1), 6.6, z], 0.32);
    A.add(cbox(CW * 2 + 0.6, 0.8, 0.24, 0.08), a, [cx, 6.1, z]); for (let i = 0; i < 6; i++) A.add(D.cone, i % 2 ? a : b, [cx - CW + 0.8 + i * ((CW * 2 - 1.6) / 5), 5.4, z], [0.3, 0.6, 0.06], [Math.PI, 0, 0]);
  }
  S.add(A.mesh({ ink: 0.003 }));
  const chk = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, 0.8), skin(paint(512, 64, (c, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#1d1b3a' : '#ffffff'; c.fillRect(i * 32, j * 32, 32, 32); } })));
  for (const cx of [-CX, CX]) { const m = chk.clone(); m.position.set(cx, 6.1, -LEN + 0.14); S.add(m); }
  const pet = motes(clock, { n: 90, box: [-13, 13, 0, 7, -46, 8], vel: [0.5, -0.7, 0.3], size: [0.05, 0.1], cols: ['#ffb7d5', '#ffd3e5', '#ff9fc6'], leaf: true, glow: false, alpha: 0.95 });
  S.add(pet);
  return {
    clock,
    // Lo que acompaña a cada cámara
    view(cam, z) { sky.position.set(cam.position.x * 0.6, 20, z - 78); water.position.set(0, 0, z - 48); water.material.uniforms.uC.value.copy(cam.position); pet.material.uniforms.uLo.value.z = z - 46; },
    step(t, dt) { clock.value = t; chev.offset.y -= dt * 1.4; for (const { m, o, cx } of crocs) { const x = rockX(o, t), v = Math.cos(t * o.w + o.ph); m.position.x = cx + x; m.rotation.y = lerp(m.rotation.y, v > 0 ? Math.PI / 2 : -Math.PI / 2, dt * 5); m.position.y = Math.sin(t * 3 + o.ph) * 0.05; } },
  };
}
function boatGeo(col) {
  const B = bag({ sky: '#d3dcfa', gnd: '#80809a', k: 0.7 }), W = '#e7a25c', hull = new THREE.SphereGeometry(1, 20, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  B.add(hull, col, [0, 0.5, 0], [1.02, 0.72, 2.05]).add(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), '#9c6238', [0, 0.3, 0], [0.92, 1, 1.9]).add(new THREE.TorusGeometry(1, 0.075, 7, 32).rotateX(Math.PI / 2), col, [0, 0.52, 0], [1.02, 1.5, 2.05]);
  B.add(new THREE.TorusGeometry(1, 0.03, 6, 32).rotateX(Math.PI / 2), '#ffffff', [0, 0.62, 0], [1.03, 1.2, 2.06]);
  for (const z of [0.35, -0.95, 1.2]) B.add(cbox(1.62, 0.1, 0.42, 0.04), W, [0, 0.44, z]); for (const s of [-1, 1]) B.add(D.cyl, '#5a3a2a', [s * 1.02, 0.66, -0.12], [0.075, 0.26, 0.075]);
  B.add(D.ball, '#ffd23f', [0, 0.72, -2.02], 0.16);
  return B.geo();
}

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, CROC = mg.vr === 1, lvl = [0, 2].includes(mg.lv) ? mg.lv : 1, seed = 1 + Math.floor(Math.random() * 1e9), crs = course(seed, CROC);
  const world = new THREE.Group(); S.add(world);
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#fff3e0'); else if (l.isHemisphereLight) { l.color.set('#f4f7ff'); l.groundColor.set('#8a94b8'); }
  const bgHost = { add: (...a) => world.add(...a), set background(v) { S.background = v; }, set fog(v) { S.fog = v; } }, set = lake(bgHost, crs);
  const ink = new THREE.MeshBasicMaterial({ vertexColors: true }); ink.userData.outlineParameters = { thickness: 0.0035, color: [0.11, 0.1, 0.23], alpha: 1, visible: true };
  const arrG = (() => { const s = new THREE.Shape(); s.moveTo(0.95, 0); s.lineTo(0.1, 0.72); s.lineTo(0.1, 0.32); s.lineTo(-0.8, 0.32); s.lineTo(-0.8, -0.32); s.lineTo(0.1, -0.32); s.lineTo(0.1, -0.72); s.closePath(); return new THREE.ShapeGeometry(s); })();
  const animals = new Map(), byPid = new Map();
  // ---------- Barcas ----------
  const boats = teams.map((tm, ti) => {
    const cx = ti ? CX : -CX, g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); tilt.add(new THREE.Mesh(boatGeo(tm.col), ink)); world.add(g);
    const b = { ti, cx, g, tilt, ids: tm.ids, s: 0, x: 0, v: 0, th: 0, turn: 0, shake: 0, hurt: 0, boost: 0, combo: 0, best: 0, fin: 0, last: [-1e9, -1e9], pend: [0, 0], paired: [true, true], syn: 0, solo: 0, next: 0, botAt: [0, 0], hint: 0, hitR: null, slide: 0 };
    b.row = tm.ids.map((id, k) => {
      const p = pl.find((q) => q.id === id), a = buildAnimal(p), s = k ? 1 : -1; a.scale.setScalar(0.72); a.position.set(s * 0.46, 0.36, 0.28); a.rotation.y = Math.PI; tilt.add(a);
      const tag = nameTag(p.nm, p.co, 0.44); tag.position.set(s * 0.72, 2.0, 0.3); tilt.add(tag);
      const oar = new THREE.Group(); oar.position.set(s * 1.02, 0.76, -0.12); oar.add(mesh(G.cyl, toon('#ffcf8f'), [s * 0.55, 0, 0], [0.05, 2.5, 0.05], [0, 0, Math.PI / 2]), mesh(G.sphere, toon('#ff8a4a'), [s * 1.95, 0, 0], [0.42, 0.05, 0.19])); tilt.add(oar);
      animals.set(id, a); byPid.set(id, [b, k]);
      return { p, a, oar, t: 9, s };
    });
    b.arrow = new THREE.Group(); b.arrow.add(new THREE.Mesh(arrG, flat('#1d1b3a', { outline: false })), new THREE.Mesh(arrG, flat('#ffd23f', { outline: false }))); b.arrow.children[0].scale.setScalar(1.2); b.arrow.children[1].position.z = 0.03; b.arrow.visible = false; g.add(b.arrow);
    b.cam = new THREE.PerspectiveCamera(52, 1, 0.1, 220); b.cam.position.set(cx, 4.6, 8);
    b.el = document.createElement('div'); b.el.className = 'rmv'; b.el.innerHTML = `<div class="rmbar"><i style="background:${esc(tm.col)}"></i></div><div class="rmc"></div>`; stage.el.insertBefore(b.el, stage.hud);
    b.lab = b.el.querySelector('.rmc'); b.bar = b.el.querySelector('.rmbar i');
    return b;
  });
  let port = false;
  const layout = () => {
    port = stage.h > stage.w; const w = port ? stage.w : stage.w / 2, h = port ? stage.h / 2 : stage.h;
    boats.forEach((b, i) => { b.rect = [port ? 0 : i * w, port ? i * h : 0, w, h]; Object.assign(b.el.style, { left: `${b.rect[0]}px`, top: `${b.rect[1]}px`, width: `${w}px`, height: `${h}px` }); b.cam.aspect = w / h; b.cam.fov = clamp(46 / Math.sqrt(w / h), 44, 66); b.cam.updateProjectionMatrix(); });
  };
  stage.onResize = layout; if (stage.w) layout();
  // Calidad: si no llega a 30 imágenes por segundo, primero se quitan los contornos y luego se baja la resolución
  const q = { n: 0, t: 0, l: 0 };
  stage.draw = (dt) => {
    if (!boats[0].rect) return;
    q.n++; q.t += dt; if (q.t > 2) { const f = q.n / q.t; q.n = q.t = 0; if (f < 30 && q.l < 3 && !MGDBG.dbg) { q.l++; if (q.l > 1) stage.renderer.setPixelRatio(q.l === 2 ? 0.9 : 0.7), stage.renderer.setSize(stage.w, stage.h, false); } }
    const r = stage.renderer; r.setScissorTest(true);
    for (const b of boats) { const [x, y, w, h] = b.rect; r.setViewport(x, stage.h - y - h, w, h); r.setScissor(x, stage.h - y - h, w, h); set.view(b.cam, b.cam.position.z - 6); if (q.l) r.render(S, b.cam); else stage.effect.render(S, b.cam); }
  };
  // ---------- Estado ----------
  let phase = 'intro', prac = false, go = false, T0 = 0, clockT = 0, lastBeat = -1, hudK = '';
  const live = liveSender(info, 'rm', 100), secs = () => (go ? (nowMs() - T0) / 1000 : 0), lvOf = (p) => (!p.bot || p.away ? 1 : lvl);
  const sendLive = (force) => live({ ph: phase, t0: go ? Math.round(T0) : 0, tm: boats.map((b) => [Math.round((b.s / LEN) * 100), b.combo, b.syn, b.solo, b.hint, b.fin ? 1 : 0]) }, force);
  const drawHud = () => { const v = boats.map((b) => Math.min(LEN, Math.max(0, Math.round(b.s)))), k = `${v}|${phase}|${prac}`; if (k === hudK) return; hudK = k; const mx = Math.max(...v); scoreHud(stage, info, v.map((x) => `${Math.round((x / LEN) * 100)} %`), prac ? '<div class="sc clock">Ensayo</div>' : '', mx > 0 ? v.map((x, i) => (x === mx ? i : -1)) : []); boats.forEach((b) => { b.bar.style.width = `${clamp((b.s / LEN) * 100, 0, 100)}%`; }); };
  if (MGDBG.dbg) MGDBG.dbg.remo = { boats, crs, phase: () => phase, secs };
  const say = (b, txt, cls) => { b.lab.textContent = txt; b.lab.className = `rmc on pop ${cls}`; void b.lab.offsetWidth; b.sayT = 0.75; };
  const spray = (b, k, n) => { const s = k ? 1 : -1, c = Math.cos(b.th), sn = Math.sin(b.th), x = b.cx + b.x + s * 2.6 * c, z = -b.s + s * 2.6 * sn; for (let i = 0; i < n; i++) { const m = mesh(D.dot, FOAM, [x, 0.15, z], rand(0.05, 0.12)); stage.fx.push({ m, v: new THREE.Vector3(rand(-1.2, 1.2), rand(1.6, 3.6), rand(0.4, 2.6)), r: new THREE.Vector3(), t: 1.75 }); S.add(m); } };
  const FOAM = flat('#eafcff', { outline: false });
  // Una remada: lado k (0 izquierdo, 1 derecho) a la hora ta del reloj común
  function stroke(b, k, ta) {
    if (!go || b.fin || ta - b.last[k] < REST) return false;
    const o = 1 - k; b.last[k] = ta; b.row[k].t = 0; b.pend[k] = nowMs(); b.paired[k] = false; spray(b, k, 5);
    if (!b.paired[o] && Math.abs(ta - b.last[o]) <= SYNC) {
      b.paired[0] = b.paired[1] = true; b.combo++; b.best = Math.max(b.best, b.combo); b.syn++;
      b.v += (1.45 + Math.min(b.combo, 8) * 0.07) * (b.hurt > 0 ? 0.6 : 1); say(b, b.combo > 1 ? `¡A la vez! ×${b.combo}` : '¡A la vez!', 's'); hiss(0.16, 0.1, 'bandpass', 900, 0, 2600); if (b.combo % 5 === 0) sfx.sparkle();
    } else { b.v += 0.62; hiss(0.12, 0.05, 'bandpass', 700, 0, 1500); }
    // El compañero bot rema contigo
    const mate = b.row[o].p;
    if (!b.row[k].p.bot && mate.bot && b.need !== (k ? -1 : 1)) { const e = [130, 75, 45][lvOf(mate)], miss = Math.random() < [0.16, 0.07, 0.02][lvOf(mate)]; if (!miss) b.mate = { k: o, ta: ta + clamp(gauss() * e, -160, 210), at: nowMs() + rand(20, 60) }; }
    return true;
  }
  info.input = (pid, mi) => {
    const q1 = byPid.get(pid); if (!q1 || !mi || mi.k !== 'rm' || q1[0].row[q1[1]].p.bot) return;
    const r = q1[0].row[q1[1]], s = Number(mi.s) || 0; if (r.seq !== undefined && s <= r.seq) return; r.seq = s;
    const n = nowMs(), t = Number(mi.t) || 0; stroke(q1[0], q1[1], t > 0 ? clamp(t, n - 700, n + 30) : n - 70);
  };
  info.onSeat = (pid) => { const q1 = byPid.get(pid); if (q1) q1[0].row[q1[1]].seq = undefined; };
  // Hacia dónde hay que ir: 1 derecha (solo el remo izquierdo), −1 izquierda (solo el derecho), 0 recto
  function steer(b) {
    const px = (s) => { const T = Math.max(0, s - b.s) / Math.max(1.6, b.v); return clamp(b.x + b.v * Math.sin(b.th + b.turn) * (1 - Math.exp(-STR * T)) / STR, -CW + BR, CW - BR); };
    b.hint = 0; let goal = null, at = 0;
    for (const o of crs.rocks) {
      if (o.s + o.r < b.s - 1.2 || o.s > b.s + 15.5) continue;
      const T = Math.max(0, o.s - b.s) / Math.max(1.6, b.v), ox = rockX(o, clockT + T), p = px(o.s), need = o.r + 0.94;
      if (Math.abs(p - ox) > need) continue;
      const op = [ox - need - 0.3, ox + need + 0.3].filter((x) => Math.abs(x) <= CW - BR + 0.25); if (!op.length) continue;
      goal = op.reduce((a, c) => (Math.abs(c - p) < Math.abs(a - p) ? c : a)); at = o.s; b.hint = Math.sign(goal - p) || 1; break;
    }
    if (goal === null) { const c = crs.boosts.find((o) => o.s > b.s + 2 && o.s < b.s + 11); if (c) { goal = c.x; at = c.s; if (Math.abs(goal - px(at)) < 1.1) goal = null; } else if (Math.abs(px(b.s + 9)) > 2.4) { goal = 0; at = b.s + 9; } }
    b.need = goal === null ? 0 : Math.sign(goal - px(at));
  }
  function bots(b) {
    const n = nowMs(), [p0, p1] = b.row.map((r) => r.p);
    if (b.mate && n >= b.mate.at) { const m = b.mate; b.mate = null; stroke(b, m.k, m.ta); }
    if (p0.bot && p1.bot) {
      if (n < b.next) return; const L = Math.min(lvOf(p0), lvOf(p1)); b.next = n + [790, 690, 620][L] * rand(0.94, 1.08);
      if (Math.random() < [0.12, 0.05, 0.02][L]) return;
      const w = Math.random() < [0.24, 0.12, 0.05][L] ? 0 : b.need, e = [115, 82, 55][L];
      if (w !== -1) stroke(b, 0, n + gauss() * e); if (w !== 1) stroke(b, 1, n + gauss() * e);
    } else for (const k of [0, 1]) if (b.row[k].p.bot && !b.mate && b.need === (k ? -1 : 1) && n - b.last[k] > 620) stroke(b, k, n);
  }
  function sim(b, dt) {
    const n = nowMs(), riv = boats[1 - b.ti];
    for (const k of [0, 1]) if (!b.paired[k] && n - b.pend[k] > WAITS) { b.paired[k] = true; b.turn += (k ? -1 : 1) * TURN; b.combo = 0; b.solo++; say(b, k ? '◀ Solo el derecho' : 'Solo el izquierdo ▶', ''); }
    steer(b); if (go && !b.fin) bots(b);
    const dth = b.turn * Math.min(1, dt / 0.22); b.turn -= dth; b.th = clamp((b.th + dth) * Math.exp(-STR * dt), -0.85, 0.85);
    b.v *= Math.exp(-DRAG * dt); if (b.boost > 0) { b.boost -= dt; b.v += 3.4 * dt; } b.hurt = Math.max(0, b.hurt - dt);
    // A quien va muy por detrás le ayuda un poco la corriente
    const help = go && !b.fin && riv.s - b.s > 8 ? 1.09 : 1;
    b.s += b.v * Math.cos(b.th) * dt * help; b.x += (b.v * Math.sin(b.th) + b.slide) * dt; b.slide *= Math.exp(-1.5 * dt);
    if (b.s < -1.5) { b.s = -1.5; b.v = Math.max(0, b.v); }
    const lim = CW - BR + 0.1; if (Math.abs(b.x) > lim) { if (Math.abs(b.v * Math.sin(b.th)) > 0.9) { sfx.kscrape(); b.shake = 0.2; } b.x = Math.sign(b.x) * lim; b.th *= -0.35; b.turn = 0; b.v *= 0.8; }
    if (go && !b.fin) {
      for (const o of crs.rocks) {
        if (Math.abs(o.s - b.s) > 4) continue; const ox = rockX(o, clockT);
        for (const f of [0.95, -0.7]) { const px = b.x + Math.sin(b.th) * f, ps = b.s + Math.cos(b.th) * f, dx = px - ox, ds = ps - o.s, d = Math.hypot(dx, ds) || 0.01, m = o.r + 0.72; if (d >= m) continue;
          b.x = clamp(b.x + (dx / d) * (m - d), -lim, lim); b.s += (ds / d) * (m - d);
          if (b.hitR === o && b.hurt > 0) continue; b.hitR = o;
          if (b.v > 1.2) { b.shake = 0.5; sfx.crash(); say(b, '¡Crac!', ''); vibrate(60); for (let i = 0; i < 9; i++) spray(b, i % 2, 1); }
          // Rebota y resbala hacia el lado por el que cabe, para no quedarse nunca atascada
          const nd = o.r + 1.1, L = ox - nd >= -lim, Rr = ox + nd <= lim, sd = L && Rr ? (dx >= 0 ? 1 : -1) : Rr ? 1 : L ? -1 : ox > 0 ? -1 : 1, front = ds < 0 && Math.abs(dx) < m * 0.75;
          b.v = front ? Math.min(-0.5, b.v * -0.35) : b.v * 0.45; b.slide = sd * (front ? 2.7 : 1.4); b.hurt = 0.7; b.combo = 0; b.turn = 0; b.th = sd * 0.26; break; }
      }
      for (const c of crs.boosts) if (Math.abs(c.s - b.s) < 1.9 && Math.abs(c.x - b.x) < 1.35 && b.boost <= 0) { b.boost = 0.95; sfx.kboost(); say(b, '¡Corriente!', 's'); }
      if (b.s >= LEN && !prac) { b.fin = secs(); say(b, '¡Meta!', 's'); sfx.good(); for (let i = -1; i < 2; i++) confetti(stage, new THREE.Vector3(b.cx + i * 2, 3, -LEN - 2), 24, 0.9); sendLive(true); } else if (prac && b.s > 60) b.s = 0;
    }
  }
  const reset = () => boats.forEach((b, i) => { Object.assign(b, { s: 0, x: 0, v: 0, th: 0, turn: 0, shake: 0, hurt: 0, boost: 0, combo: 0, best: 0, fin: 0, last: [-1e9, -1e9], paired: [true, true], next: nowMs() + 500 + i * 90, mate: null, hitR: null, slide: 0 }); });
  let lastR = 0;
  stage.frame = (dt, t) => {
    // Con el tiempo real: las remadas van por reloj, y la barca tiene que avanzar lo mismo aunque la tablet vaya a tirones
    const now = nowMs(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now;
    clockT += dt; t = clockT; set.step(t, dt);
    for (let left = dt; left > 0; left -= 0.017) for (const b of boats) sim(b, Math.min(0.017, left));
    if (go) { const bt = Math.floor((nowMs() - T0) / BEAT); if (bt !== lastBeat && phase !== 'end') { lastBeat = bt; tone(118, 0.13, 'sine', 0.2, 0, -50); hiss(0.03, 0.03, 'lowpass', 900); } }
    for (const b of boats) {
      b.g.position.set(b.cx + b.x, Math.sin(t * 1.9 + b.ti) * 0.05, -b.s); b.g.rotation.y = -b.th; b.shake = Math.max(0, b.shake - dt);
      b.tilt.rotation.set(-clamp(b.v * 0.012, 0, 0.09), 0, Math.sin(t * 1.5 + b.ti * 2) * 0.03 - b.th * 0.16 + (b.shake > 0 ? Math.sin(t * 40) * b.shake * 0.25 : 0));
      for (const r of b.row) {
        r.t += dt; const u = r.a.userData, p = r.t / 0.46, on = p < 1, w = on ? (p < 0.62 ? p / 0.62 : 1 - (p - 0.62) / 0.38) : 0, dip = on && p < 0.62 ? 1 : 0;
        r.oar.rotation.set(0, -r.s * (0.62 - 1.25 * w), 0); r.oar.rotation.z = -r.s * (dip ? 0.36 : 0.1);
        animateAnimal(r.a, t, 0, b.fin ? 2 : 0, 0); if (!b.fin) { u.rig.rotation.x = 0.2 - 0.42 * w; for (const i of [0, 1]) { u.arms[i].rotation.x = -1.5 + 0.55 * w; u.arms[i].rotation.z = (i ? 1 : -1) * 0.25; } } else { u.rig.rotation.x = 0; u.arms[0].rotation.x = u.arms[1].rotation.x = 0; }
      }
      const h = go && !b.fin ? b.hint : 0; b.arrow.visible = !!h; if (h) { b.arrow.position.set(h * 0.4 + Math.sin(t * 9) * 0.18 * h, 2.6, -1.2); b.arrow.rotation.y = b.th + (h < 0 ? Math.PI : 0); b.arrow.scale.set(0.72, 0.72, h < 0 ? -0.72 : 0.72); }
      const c = b.cam, k = 1 - Math.exp(-dt * 5), sh = b.shake * 0.35, zc = -b.s + 7.4; c.position.x = lerp(c.position.x, b.cx + b.x * 0.62, k) + rand(-sh, sh); c.position.y = 4.7 + rand(-sh, sh); c.position.z = lerp(c.position.z, zc, 1 - Math.exp(-dt * 9)); c.lookAt(b.cx + b.x * 0.55, 0.5, c.position.z - 13.4);
      if (b.sayT > 0) { b.sayT -= dt; if (b.sayT <= 0) b.lab.classList.remove('on', 'pop'); }
    }
    stepFx(stage, dt); drawHud();
  };
  // ---------- Partida ----------
  reset(); drawHud(); stage.big(CROC ? '¡Cocodrilos!' : 'Remo a dúo', 'pop'); stage.sub('¡Remad los dos a la vez!');
  stage.help('El remo izquierdo gira a la derecha y el derecho, a la izquierda. Seguid el tambor para coincidir'); sendLive(true); await wait(3400);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = go = true; T0 = nowMs(); phase = 'prac'; reset(); sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); boats.forEach((b) => { b.lab.className = 'rmc'; b.syn = b.solo = 0; }); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true);
  for (let i = 3; i > 0 && stage.alive; i--) { stage.big(String(i), 'pop'); sfx.count(); await wait(700); }
  stage.big('¡A remar!', 'pop go'); stage.help(''); sfx.go(); go = true; T0 = nowMs(); lastBeat = -1; phase = 'go'; boats.forEach((b, i) => { b.next = nowMs() + 250 + i * 60; }); sendLive(true);
  setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); let first = 0;
  while (stage.alive) { await wait(50); if (boats.every((b) => b.fin) || secs() > TMAX) break; if (!first && boats.some((b) => b.fin)) first = secs(); if (first && secs() - first > 6) break; }
  clearInterval(tl); if (!stage.alive) return null;
  // Gana quien cruza antes; si nadie ha llegado, quien va por delante
  const val = (b) => (b.fin ? 1e4 - b.fin : b.s), rank = val(boats[0]) >= val(boats[1]) ? [0, 1] : [1, 0];
  go = false; phase = 'end'; sendLive(true); const w = boats[rank[0]], d = w.fin && boats[rank[1]].fin ? boats[rank[1]].fin - w.fin : 0;
  stage.big(`¡Gana el ${teams[rank[0]].nm.toLowerCase()}!`, 'pop go'); stage.sub(d > 0 && d < 1.5 ? `¡Por ${d.toFixed(2).replace('.', ',')} segundos!` : `Mejor racha a la vez: ×${w.best}`); sfx.good();
  await wait(2800);
  stage.big(''); stage.sub(''); boats.forEach((b) => b.el.remove()); stage.draw = null; stage.onResize = null; S.fog = null;
  try { const r = stage.renderer; r.setScissorTest(false); r.setViewport(0, 0, stage.w || 1, stage.h || 1); r.setPixelRatio(stage.dpr); if (stage.w) r.setSize(stage.w, stage.h, false); } catch { /* */ }
  world.visible = false; stage.frame = (dt) => stepFx(stage, dt);
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando: un botón enorme ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, ti = mg.tm.findIndex((t) => t.includes(mine.id)), k = mg.tm[ti].indexOf(mine.id), mate = s.pl.find((q) => q.id === mg.tm[ti][1 - k])?.nm || 'tu pareja';
  css();
  if (c.first) {
    const [a, b] = ti ? ['#ff8fb4', '#e0246a'] : ['#8cc0ff', '#2468e0'];
    el.innerHTML = `<div class="rmw"><div class="rmst" id="rmst">¡Mira la tablet!</div><button class="rmb" id="rmb" style="--a:${a};--b:${b}"><i class="rmr" id="rmr"></i>${OAR(k)}<span>¡REMA!</span><small>Remo ${k ? 'derecho' : 'izquierdo'}</small></button></div>`;
    Object.assign(g, { seq: Date.now() % 1e9, syn: 0, solo: 0, base: 0, last: 0 });
    const btn = el.querySelector('#rmb'), ring = el.querySelector('#rmr');
    holdBtn(btn, (e) => {
      const pn = performance.now(), at = e && e.timeStamp > 0 && pn - e.timeStamp >= 0 && pn - e.timeStamp < 250 ? pn - e.timeStamp : 0;
      send({ g: mg.n, k: 'rm', s: ++g.seq, t: clockOk() ? Math.round(hostNow() - at) : 0 }, true); vibrate(14);
    });
    // El aro se cierra en cada golpe del tambor (con la hora de la tablet, así los dos móviles laten a la vez)
    const tick = () => { g.raf = requestAnimationFrame(tick); if (!g.base) { ring.style.opacity = 0; return; } const p = (((nowMs() - g.base) % BEAT) + BEAT) % BEAT / BEAT; ring.style.opacity = (0.15 + 0.65 * p).toFixed(2); ring.style.transform = `translate(-50%,-50%) scale(${(1.6 - 0.75 * p).toFixed(3)})`; };
    g.raf = requestAnimationFrame(tick); c.onLeave(() => cancelAnimationFrame(g.raf));
  }
  if (!lv) return;
  const m = Array.isArray(lv.tm) ? lv.tm[ti] : null, st = el.querySelector('#rmst'), btn = el.querySelector('#rmb'), on = lv.ph === 'go' || lv.ph === 'prac';
  g.base = on && Number(lv.t0) > 0 && clockOk() ? toLocal(Number(lv.t0)) : 0;
  let txt = on ? 'Remad a la vez, con el aro' : lv.ph === 'end' ? 'Mira el podio en la tablet' : `Vas con ${mate}. ¡Preparados!`, cls = 'rmst';
  if (m && on) {
    const n = nowMs(); if (m[2] > g.syn) { g.kind = 1; g.last = n; btn.classList.remove('syn'); void btn.offsetWidth; btn.classList.add('syn'); vibrate(30); } else if (m[3] > g.solo) { g.kind = 0; g.last = n; }
    g.syn = m[2]; g.solo = m[3];
    if (m[5]) txt = '¡Habéis llegado!'; else if (n - g.last < 900) { if (g.kind) { txt = m[1] > 1 ? `¡A la vez! ×${m[1]}` : '¡A la vez!'; cls += ' s'; } else txt = 'Ha remado solo uno: giráis'; }
  }
  if (st.textContent !== txt) st.textContent = txt; st.className = cls;
}
