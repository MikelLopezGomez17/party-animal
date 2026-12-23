// Robo en el museo (uno contra tres): de noche, los ladrones cogen joyas y las sacan por las ventanas. El que va solo es el
// vigilante: mueve el foco de la linterna arrastrando el dedo por el plano. A quien le dé la luz un segundo, a la entrada sin joya.
//   · Los ladrones pueden hacerse pasar por ESTATUA un ratito (mantener pulsado): entonces la luz no cuenta, pero no se mueven.
//   · El vigilante puede dar TODAS LAS LUCES cada 15 segundos. Se avisa un segundo antes: o estatua, o ventana.
// Ganan los ladrones si sacan las joyas que piden antes de un minuto. Versión sorpresa «Dos linternas» (mg.vr = 1): hay otro foco que va solo.
import * as THREE from 'three';
import { bag, cbox, turned, tube, glows, motes, paint, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx, tone } from './sfx.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, relXY, MGDBG } from './mgkit.js';
import { css, splats, trot, giro, cuenta, aviso, fuera, separa, mandoCorre, estado, fichas } from './mgequipo.js';

const TIME = 60, HX = 8, HZ = 4.7, RUN = 3.95, RAD = 2.05, LSP = 9.6;      // duración, media sala, velocidad de los ladrones, radio del foco y su velocidad
const HOT = 0.85, STAT = 2.4, EXIT = 1.55, COOL = 15, WARN = 1, ON = 0.8; // s de luz para pillar, s de estatua, radio de las ventanas, luces: descanso, aviso y duración
const EXITS = [[-7, 4.35], [7, 4.35]];
const SPOTS = [[-6.7, -3.3], [-3.4, -3.6], [0, -3.7], [3.4, -3.6], [6.7, -3.3], [-6.8, -0.8], [6.8, -0.8], [-2.4, 0.9], [2.4, 0.9]];
const COLS = [[-4.6, -1.1], [4.6, -1.1], [-4.4, 3], [4.4, 3]], GEMS = ['#3fd0ff', '#ff4d8d', '#5cf08a', '#ffd23f', '#c48bff'];

// ---------- Museo de noche: todo se pinta de día y un filtro lo deja a oscuras menos donde da la luz ----------
function museum(S) {
  const clock = { value: 0 }, U = { uA: { value: new THREE.Vector3(0, 0, RAD) }, uB: { value: new THREE.Vector3(0, 0, 0) }, uL: { value: 0 }, uR: { value: 0 } };
  const noche = (m) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = 'uniform vec3 uA; uniform vec3 uB; uniform float uL; uniform float uR; varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 float hy = 1.0 - smoothstep(1.6, 3.4, vW.y); float la = max((1.0 - smoothstep(uA.z * 0.84, uA.z, distance(vW.xz, uA.xy))) * hy, uB.z > 0.0 ? (1.0 - smoothstep(uB.z * 0.84, uB.z, distance(vW.xz, uB.xy))) * hy : 0.0);
 vec3 dark = vec3(0.085, 0.105, 0.29) + vec3(0.25, 0.0, 0.03) * uR; diffuseColor.rgb *= mix(mix(dark, vec3(1.25, 1.14, 0.86), la), vec3(1.05, 1.03, 0.98), uL);`);
    };
    m.customProgramCacheKey = () => 'museo'; return m;
  };
  const sun = { key: [-0.3, 0.8, 0.5], keyCol: '#fff4e0', sky: '#d4d2f0', gnd: '#8a7f98', k: 0.7 }, B = bag(sun);
  const fl = new THREE.Mesh(SUELO(HX * 2 + 0.8, HZ * 2 + 0.8), noche(skin(paint(1024, 602, (c, w, h) => {
    const n = 14, t = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) { c.fillStyle = (i + j) % 2 ? '#f6ead8' : '#c98f8a'; c.fillRect(i * t, j * t, t, t); c.strokeStyle = 'rgba(120,80,90,.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * t + 8, j * t + t * 0.8); c.bezierCurveTo(i * t + t * 0.3, j * t + t * 0.4, i * t + t * 0.6, j * t + t * 0.7, i * t + t - 8, j * t + 8); c.stroke(); }
    c.strokeStyle = '#8a3b52'; c.lineWidth = 16; c.strokeRect(12, 12, w - 24, h - 24); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.strokeRect(26, 26, w - 52, h - 52);
    c.fillStyle = '#8a3b52'; c.beginPath(); c.arc(w / 2, h / 2, 150, 0, 7); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, 136, 0, 7); c.stroke();
  }))));
  S.add(fl);
  // Pared del fondo con cuadros de animales, balcón del vigilante y ventanal con luna
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2 + 1.4, 3.1), noche(skin(paint(1408, 251, (c, w, h) => {
    c.fillStyle = '#7d4fae'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 44) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x, 0, 22, h); } c.fillStyle = '#5a3387'; c.fillRect(0, h - 44, w, 44); c.fillStyle = '#ffd23f'; c.fillRect(0, h - 48, w, 5);
    const F = ['#8fd6ff', '#ffc97a', '#9be8a4', '#ff9fc0', '#d9c2ff', '#ffe58a'], face = (x, y, r, col, k) => { c.fillStyle = col; c.strokeStyle = '#1d1b3a'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); if (k % 3 === 0) c.ellipse(x + s * r * 0.85, y - r * 0.55, r * 0.3, r * 0.5, s * 0.5, 0, 7); else if (k % 3 === 1) { c.moveTo(x + s * r * 0.3, y - r * 0.8); c.lineTo(x + s * r * 0.8, y - r * 1.35); c.lineTo(x + s * r * 0.95, y - r * 0.4); } else c.arc(x + s * r * 0.7, y - r * 0.75, r * 0.32, 0, 7); c.fill(); c.stroke(); } c.beginPath(); c.ellipse(x, y, r, r * 0.92, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#1d1b3a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.36, y - r * 0.1, r * 0.11, 0, 7); c.fill(); } c.beginPath(); c.arc(x, y + r * 0.25, r * 0.13, 0, 7); c.fill(); };
    for (let i = 0; i < 6; i++) { const x = 116 + i * 235, y = 104; c.fillStyle = '#d99a2b'; c.fillRect(x - 78, y - 84, 156, 168); c.fillStyle = '#ffe08a'; c.fillRect(x - 70, y - 76, 140, 152); c.fillStyle = F[i]; c.fillRect(x - 58, y - 64, 116, 128); c.save(); c.beginPath(); c.rect(x - 58, y - 64, 116, 128); c.clip(); c.fillStyle = ['#ff3d7f', '#3f8cff', '#9b5cff', '#2fcf76', '#ff8a2a', '#18c8c8'][i]; c.beginPath(); c.ellipse(x, y + 76, 50, 42, 0, 0, 7); c.fill(); face(x, y + 6, 38, ['#c9a26b', '#fff3df', '#8ad05a', '#b9bdd6', '#d9995a', '#ffffff'][i], i); c.restore(); }
  }))));
  wall.position.set(0, 1.55, -HZ - 0.4); S.add(wall);
  B.add(cbox(HX * 2 + 2.2, 0.26, 2.4, 0.08), '#fff0d6', [0, 3.2, -HZ - 1.5]).add(cbox(HX * 2 + 2.2, 0.16, 0.2, 0.05), '#ffd23f', [0, 4, -HZ - 0.5]);
  for (let i = -8; i <= 8; i++) B.add(turned([[0.09, 0], [0.05, 0.1], [0.11, 0.32], [0.05, 0.56], [0.09, 0.66]], 8), '#fff0d6', [i, 3.33, -HZ - 0.5]);
  for (const s of [-1, 1]) {
    B.add(cbox(0.5, 1.5, HZ * 2 + 1.2, 0.1), '#7d4fae', [s * (HX + 0.55), 0.6, 0], 1, null, { low: '#4c2a78' }).add(cbox(0.66, 0.16, HZ * 2 + 1.3, 0.05), '#ffd23f', [s * (HX + 0.55), 1.4, 0]);
    B.add(turned([[0, 0], [0.42, 0], [0.42, 0.14], [0.2, 0.3], [0.5, 0.9], [0.56, 1.2], [0.4, 1.3], [0.42, 1.4], [0, 1.4]], 18), '#3fa7e8', [s * (HX - 0.5), 0, -HZ + 0.05]);
  }
  // Columnas con aro, vitrinas y la gran estatua de la Moneda Dorada
  for (const [x, z] of COLS) B.add(cbox(1.1, 0.24, 1.1, 0.06), '#e9dcc4', [x, 0.12, z]).add(new THREE.CylinderGeometry(0.4, 0.46, 1, 16), '#fff5e4', [x, 0.7, z]).add(D.ring, '#ffd23f', [x, 0.46, z], [0.46, 0.46, 0.9], [Math.PI / 2, 0, 0]).add(cbox(0.96, 0.2, 0.96, 0.06), '#e9dcc4', [x, 1.28, z]).add(D.ball, '#5cc46a', [x, 1.62, z], [0.44, 0.36, 0.44]);
  for (const [x, z] of SPOTS) B.add(turned([[0, 0], [0.5, 0], [0.5, 0.12], [0.34, 0.2], [0.3, 0.66], [0.46, 0.76], [0.46, 0.88], [0, 0.88]], 16), '#f3e6d0', [x, 0, z]).add(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16), '#c2325a', [x, 0.92, z]);
  B.add(new THREE.CylinderGeometry(1.15, 1.25, 0.5, 24), '#e9dcc4', [0, 0.25, -0.4]).add(new THREE.CylinderGeometry(0.85, 0.95, 0.4, 24), '#fff5e4', [0, 0.7, -0.4]).add(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 30), '#ffc21f', [0, 1.85, -0.4], 1, [Math.PI / 2, 0, 0]).add(new THREE.TorusGeometry(0.86, 0.09, 8, 30), '#ffe58a', [0, 1.85, -0.26]).add(new THREE.TorusGeometry(0.42, 0.08, 8, 24), '#e8971a', [0, 1.8, -0.25]).add(D.cone, '#e8971a', [-0.3, 2.28, -0.26], [0.13, 0.34, 0.08], [0, 0, 0.35]).add(D.cone, '#e8971a', [0.3, 2.28, -0.26], [0.13, 0.34, 0.08], [0, 0, -0.35]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.45, x = Math.cos(a) * 1.75, z = -0.4 + Math.sin(a) * 1.75; if (i % 7 < 7) { B.add(D.pole, '#ffd23f', [x, 0.4, z], [0.045, 0.8, 0.045]).add(D.ball, '#ffd23f', [x, 0.84, z], 0.09); const b = a + (Math.PI * 2) / 7; if (i !== 1) B.add(tube([[x, 0.74, z], [Math.cos((a + b) / 2) * 1.62, 0.5, -0.4 + Math.sin((a + b) / 2) * 1.62], [Math.cos(b) * 1.75, 0.74, -0.4 + Math.sin(b) * 1.75]], 0.045, 8, 5), '#c2325a'); } }
  // Ventanas de escape: alfombra verde con flecha y marco
  const rug = paint(256, 256, (c) => { c.fillStyle = '#1f9d5a'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.strokeStyle = '#d8ffe4'; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 106, 0, 7); c.stroke(); c.fillStyle = '#d8ffe4'; c.beginPath(); c.moveTo(128, 196); c.lineTo(66, 124); c.lineTo(104, 124); c.lineTo(104, 62); c.lineTo(152, 62); c.lineTo(152, 124); c.lineTo(190, 124); c.fill(); });
  const rm = noInk(new THREE.MeshBasicMaterial({ map: rug, transparent: true, depthWrite: false })); const rugs = EXITS.map(([x, z]) => { const m = new THREE.Mesh(SUELO(EXIT * 2, EXIT * 2), rm); m.position.set(x, 0.02, z - 0.1); S.add(m); return m; });
  for (const [x] of EXITS) { for (const s of [-1, 1]) B.add(cbox(0.22, 0.9, 0.3, 0.05), '#fff0d6', [x + s * 1.05, 0.4, HZ + 0.5]); }
  const m = noche(new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.outlineParameters = { thickness: 0.0028, color: [0.07, 0.06, 0.18], alpha: 1, visible: true };
  const st = new THREE.Mesh(B.geo(), m); st.matrixAutoUpdate = false; S.add(st);
  // Noche tras el balcón
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 13), skin(paint(1024, 333, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1040'); g.addColorStop(1, '#2d2a78'); c.fillStyle = g; c.fillRect(0, 0, w, h); const R = rng(5); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.beginPath(); c.arc(R() * w, R() * h * 0.8, 0.8 + R() * 1.6, 0, 7); c.fill(); } c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(w * 0.74, h * 0.3, 40, 0, 7); c.fill(); c.fillStyle = '#e8d79a'; for (const [x, y, r] of [[-12, -8, 9], [14, 10, 7], [4, -20, 5]]) { c.beginPath(); c.arc(w * 0.74 + x, h * 0.3 + y, r, 0, 7); c.fill(); } c.fillStyle = '#17164a'; for (let i = 0; i < 26; i++) { const x = i * 42, bh = 40 + R() * 90; c.fillRect(x, h - bh, 38, bh); c.save(); c.fillStyle = '#ffd98a'; for (let k = 0; k < 5; k++) if (R() < 0.5) c.fillRect(x + 6 + R() * 24, h - bh + 8 + R() * (bh - 16), 5, 7); c.restore(); } })));
  sky.position.set(0, 6.2, -HZ - 5); S.add(sky);
  S.add(motes(clock, { n: 34, box: [-HX, HX, 0.3, 3.4, -HZ, HZ], size: [0.02, 0.05], cols: ['#bcd4ff', '#ffffff'], alpha: 0.5 }));
  return { clock, U, rugs, rm };
}

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, TWO = mg.vr === 1, bossId = mg.tm[0][0], lv = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lv);
  S.background = new THREE.Color('#14133a');
  const lights = S.children.filter((l) => l.isLight).map((l) => [l, l.intensity, l.color.clone(), l.groundColor?.clone()]);
  const world = new THREE.Group(); S.add(world);
  const set = museum(world), splat = splats(stage), warn = aviso(stage), hemi = lights.find(([l]) => l.isHemisphereLight)[0], dir = lights.find(([l]) => l.isDirectionalLight)[0];
  const lamp = [0, 1].slice(0, TWO ? 2 : 1).map(() => { const l = new THREE.SpotLight('#fff0c4', 2.6, 0, 0.2, 0.25, 0); world.add(l, l.target); return l; });
  // ---------- Vigilante, en el balcón ----------
  const bossP = pl.find((p) => p.id === bossId), boss = buildAnimal({ ...bossP, h: 'no' });
  { const h = new THREE.Group(), n = toon('#2b3a86'); h.add(mesh(G.cyl, n, [0, 0.16, 0], [0.42, 0.2, 0.42]), mesh(G.cyl, toon('#1d1b3a'), [0, 0.05, 0.22], [0.36, 0.05, 0.34]), mesh(G.sphere, toon('#ffd23f'), [0, 0.18, 0.4], [0.1, 0.1, 0.05])); h.position.set(0, 0.42, 0); h.rotation.x = -0.08; fuse(h); boss.userData.head.add(h); }
  boss.position.set(0, 3.33, -HZ - 1.1); world.add(boss); const bTag = nameTag(bossP.nm, '#ffd23f', 0.62); bTag.position.set(0, 2.55, 0); boss.add(bTag);
  const torch = new THREE.Group(); torch.add(mesh(G.cyl, toon('#1d1b3a'), [0, 0, 0], [0.09, 0.5, 0.09], [Math.PI / 2, 0, 0]), mesh(G.cyl, toon('#ffd23f'), [0, 0, 0.3], [0.16, 0.16, 0.16], [Math.PI / 2, 0, 0])); torch.position.set(0.5, 4.35, -HZ - 0.6); world.add(torch);
  const beamG = new THREE.CylinderGeometry(1, 0.09, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), beamM = noInk(new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const ringM = noInk(new THREE.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0.8, depthWrite: false })), ringG = new THREE.RingGeometry(0.965, 1, 48).rotateX(-Math.PI / 2);
  const spots = lamp.map((l, i) => { const b = new THREE.Mesh(beamG, beamM), r = new THREE.Mesh(ringG, ringM); world.add(b, r); return { l, b, r, x: i ? 3 : 0, z: i ? 2 : 0.5, gx: 0, gz: 1.2, rad: i ? RAD * 0.8 : RAD, from: i ? new THREE.Vector3(HX - 1, 7.5, -HZ - 2) : torch.position }; });
  const L0 = spots[0], X = { al: 5, st: 0, t: 0, seq: null, tgt: null, chg: 0, ex: 0, ez: 0, want: 0, bot: () => bossP.bot };   // al: segundos hasta poder dar las luces; st: 0 nada, 1 aviso, 2 encendidas
  // ---------- Joyas ----------
  const gemG = new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.15, 1), gemM = GEMS.map((c) => flat(c)), NEED = mg.tm[1].length < 3 ? 5 : 10, NG = 3, PENA = mg.tm[1].length < 3 ? 2 : 2.8;
  const halo = glows([[0, 0, 0, 1.7, 1.7, '#ffffff', 0.5]]).geometry, haloM = GEMS.map((c) => noInk(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, map: glowMap() })));
  function glowMap() { return (glowMap.t ||= paint(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })); }
  const cases = SPOTS.map(([x, z], i) => { const c = i % 5, g = new THREE.Group(), h = new THREE.Mesh(halo, haloM[c]); g.add(new THREE.Mesh(gemG, gemM[c]), h); g.position.set(x, 1.4, z); world.add(g); return { x, z, c, g, on: false, t: 0 }; });
  const refill = () => { const off = cases.filter((c) => !c.on && c.t <= 0); let n = NG - cases.filter((c) => c.on).length; while (n-- > 0 && off.length) { const c = off.splice(Math.floor(Math.random() * off.length), 1)[0]; c.on = true; c.pop = 0; } };
  // ---------- Ladrones ----------
  const stone = toon('#b3abc9'), stoneD = toon('#8d86a8');
  const rig = mg.tm[1].map((id, i) => {
    const p = pl.find((q) => q.id === id), a = buildAnimal({ ...p, e: 'no' }), tag = nameTag(p.nm, p.co, 0.5); a.scale.setScalar(0.84); tag.position.y = 2.45; a.add(tag); world.add(a);
    const mk = new THREE.Group(); mk.add(mesh(G.sphere, toon('#1d1b3a'), [0, 0.12, 0.1], [0.5, 0.13, 0.44])); for (const s of [-1, 1]) mk.add(mesh(G.sphere, flat('#ffffff', { outline: false }), [s * 0.18, 0.13, 0.5], [0.09, 0.09, 0.05]), mesh(G.sphere, flat('#1d1b3a', { outline: false }), [s * 0.18, 0.13, 0.54], [0.045, 0.05, 0.03])); a.userData.head.add(mk);
    const base = mesh(G.cyl, stoneD, [0, 0.1, 0], [0.62, 0.22, 0.62]); base.visible = false; a.add(base);
    const mats = []; a.traverse((o) => { if (o.isMesh && o !== base) mats.push([o, o.material]); });
    const gem = new THREE.Mesh(gemG, gemM[0]); gem.position.set(0, 2.15, 0); gem.visible = false; a.add(gem);
    const bar = new THREE.Group(), bk = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 28).rotateX(-Math.PI / 2), noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', transparent: true, opacity: 0.6, depthWrite: false }))), fg = new THREE.Mesh(new THREE.BufferGeometry(), noInk(new THREE.MeshBasicMaterial({ color: '#ff3d5a', depthWrite: false, side: THREE.DoubleSide }))); bar.add(bk, fg); bar.visible = false; world.add(bar);
    return { p, i, a, base, mats, gem, bar, fg, fk: -1, x: 0, z: 0, vx: 0, vz: 0, ix: 0, iz: 0, h: 0, en: STAT, st: false, stk: 0, ex: 0, carry: -1, out: 0, inv: 0, run: 0, face: 0, got: 0, caught: 0, dec: null, tx: null, swt: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r])), animals = new Map([[bossId, boss], ...rig.map((r) => [r.p.id, r.a])]);
  const place = (r, k = r.i % 2) => { const [x, z] = EXITS[k]; Object.assign(r, { x: x + (r.i === 2 ? (k ? -0.9 : 0.9) : 0), z: z - 0.5, vx: 0, vz: 0, ex: 0, carry: -1, out: 0, inv: 0.6, st: false }); };
  const reset = () => { rig.forEach((r) => { place(r); r.en = STAT; r.got = r.caught = 0; r.tx = null; }); cases.forEach((c) => { c.on = false; c.t = 0; }); refill(); got = 0; X.al = 9; X.st = 0; X.t = 0; warn(''); L0.x = 0; L0.z = 1; L0.gx = 0; L0.gz = 1.2; };
  stage.onResize = (asp) => { const k = clamp(1.5 / asp, 1, 3); stage.setCam(new THREE.Vector3(0, 12 * k, 13 * k), new THREE.Vector3(0, 1.5, -1.7)); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Estado ----------
  let phase = 'intro', prac = false, T0 = 0, go = false, got = 0, hudK = '', beep = 9, endL = 0, lum = 0;
  const tNow = () => (go ? (performance.now() - T0) / 1000 : 0), safe = (r) => EXITS.some(([x, z]) => Math.hypot(r.x - x, r.z - z) < EXIT);
  reset();
  const live = liveSender(info, 'mu', 100), rd = (v) => Math.round(v);
  const sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), got, need: NEED, al: X.st ? -X.st : Math.max(0, Math.ceil(X.al)), lz: [rd((L0.x / HX) * 100), rd((L0.z / HZ) * 100)], jo: cases.map((c) => (c.on ? c.c + 1 : 0)), ru: rig.map((r) => [r.p.id, rd((r.x / HX) * 100), rd((r.z / HZ) * 100), rd(r.ex * 100), rd((r.en / STAT) * 100), r.carry >= 0 ? 1 : 0, r.st ? 1 : 0, r.out > 0 ? 1 : 0]) }, force);
  const drawHud = () => { const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, ct = rig.reduce((a, r) => a + r.caught, 0), key = `${left}|${got}|${ct}|${phase}|${prac}`; if (key === hudK) return; hudK = key; scoreHud(stage, info, [ct === 1 ? '1 pillado' : `${ct} pillados`, `${got} de ${NEED} joyas`], `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`); };
  if (MGDBG.dbg) MGDBG.dbg.museo = { sum: () => `${got >= NEED ? 'L' : 'V'}${got}/${Math.round(performance.now() - T0) / 1000 | 0}s p${rig.reduce((q, r) => q + r.caught, 0)}`, rig, X, L0, cases, got: () => got, phase: () => phase, now: tNow };
  const lights1 = () => { if (!go || X.st || X.al > 0) return false; X.st = 1; X.t = WARN; warn('¡LUCES! ¡Todos estatuas!'); sfx.alert(); sendLive(true); return true; };
  info.input = (pid, mi) => {
    if (!mi) return;
    if (pid === bossId) {
      if (mi.k !== 'mv' || X.bot()) return; const s = Number(mi.s) || 0; if (X.seq !== null && s <= X.seq) return; X.seq = s;
      if (mi.a) lights1(); else { L0.gx = clamp(Number(mi.x) || 0, -1, 1) * HX; L0.gz = clamp(Number(mi.z) || 0, -1, 1) * HZ; } return;
    }
    const r = byPid.get(pid); if (!r || r.p.bot || mi.k !== 'ml') return; r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1); r.h = mi.h ? 1 : 0;
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) r.ix = r.iz = r.h = 0; else X.seq = null; };
  function caught(r) {
    r.caught++; r.out = PENA; r.st = false; sfx.trap(); splat(r.x, 1, r.z, '#ffe9a8', 10); stage.big(`¡Pillado ${r.p.nm}!`, 'pop'); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 900);
    if (r.carry >= 0) { r.carry = -1; refill(); } sendLive(true);
  }
  // ---------- Bots ----------
  function botThief(r, t) {
    const L = lvOf(r.p), lx = r.x - L0.x, lz = r.z - L0.z, ld = Math.hypot(lx, lz);
    if (r.carry >= 0) { const [a, b] = EXITS.map(([x, z]) => Math.hypot(r.x - x, r.z - z) + (Math.hypot(L0.x - x, L0.z - z) < 4 ? 3 : 0)); r.tx = EXITS[a < b ? 0 : 1]; } else if (!r.tx || t > r.swt || (r.tx.g && !r.tx.on)) {
      r.swt = t + rand(1.2, 2.6); const l = cases.filter((c) => c.on); r.tx = l.length ? l.reduce((m, c) => { const v = Math.hypot(r.x - c.x, r.z - c.z) + (Math.hypot(L0.x - c.x, L0.z - c.z) < 3 ? 5 : 0) + (rig.some((o) => o !== r && o.tx === c) ? 5 : 0) + rand(0, 1.5); return v < m[0] ? [v, c] : m; }, [1e9, null])[1] : null;
    }
    const q = r.tx ? (Array.isArray(r.tx) ? r.tx : [r.tx.x, r.tx.z]) : [0, 3.6]; let dx = q[0] - r.x, dz = q[1] - r.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const rr = L0.rad + [0.7, 1.3, 1.8][L]; if (ld < rr && !safe(r)) { const k = 2.2 * (1 - (ld - L0.rad * 0.4) / rr); dx += (lx / (ld || 1)) * k - (lz / (ld || 1)) * 0.5 * k; dz += (lz / (ld || 1)) * k + (lx / (ld || 1)) * 0.5 * k; }
    for (const [cx, cz, cr] of BLOCK) { const ex = r.x - cx, ez = r.z - cz, e = Math.hypot(ex, ez); if (e < cr + 0.95 && (dx * ex + dz * ez) < 0 && !(r.tx && Math.hypot(q[0] - cx, q[1] - cz) < 0.2)) { const s = dx * -ez + dz * ex > 0 ? 1 : -1; dx += (-ez / e) * s * 1.1; dz += (ex / e) * s * 1.1; } }
    const m = Math.hypot(dx, dz) || 1; r.ix = dx / m; r.iz = dz / m;
    // Estatua: cuando le da la luz o cuando avisan de las luces, si se da cuenta a tiempo
    if (X.st === 1 && r.dec?.k !== X.n) r.dec = { k: X.n, at: performance.now() + rand(0.25, 0.7) * 1000 + [250, 80, 0][L], ok: Math.random() < [0.55, 0.78, 0.93][L] };
    if (X.st) { r.h = !safe(r) && r.dec?.ok && performance.now() > r.dec.at && (X.st === 2 || X.t < 0.45) ? 1 : 0; return; }
    if (r.ex > 0.25 && !r.sd) r.sd = Math.random() < [0.35, 0.6, 0.8][L] ? 1 : 2; if (r.ex < 0.05 && ld > L0.rad + 0.5) r.sd = 0;
    r.h = r.sd === 1 && r.en > 0.1 && ld < L0.rad + 0.4 ? 1 : 0;
  }
  function botGuard(t, dt) {
    const L = lvOf(bossP), al = rig.filter((r) => r.out <= 0 && !safe(r)); X.chg -= dt; X.ex += (rand(-1, 1) * [1.9, 1.15, 0.7][L] - X.ex) * Math.min(1, dt * 1.6); X.ez += (rand(-1, 1) * [1.9, 1.15, 0.7][L] - X.ez) * Math.min(1, dt * 1.6);
    if (X.al <= 0 && !X.st) { X.want -= dt; if (al.filter((r) => !r.st).length >= Math.min(2, rig.length) && X.want <= 0) { lights1(); X.want = rand(0.5, 4); } }
    if (!al.length) { L0.gx = Math.sin(t * 0.9) * 5; L0.gz = Math.cos(t * 0.7) * 2; X.tgt = null; return; }
    if (!X.tgt || X.chg <= 0 || !al.includes(X.tgt) || (X.tgt.st && Math.random() < dt * 1.4)) { X.tgt = al.reduce((m, r) => { const v = Math.hypot(r.x - L0.x, r.z - L0.z) - (r.carry >= 0 ? 3 : 0) + (r.st ? 4 : 0) + rand(0, 3); return v < m[0] ? [v, r] : m; }, [1e9, al[0]])[1]; X.chg = rand(1.8, 3.6); X.lag = [0.42, 0.26, 0.16][L]; X.hist = []; }
    // Sigue a su presa con algo de retraso, como una persona
    X.hist.push([t, X.tgt.x, X.tgt.z]); while (X.hist.length > 1 && t - X.hist[0][0] > X.lag) X.hist.shift(); const h = X.hist[0]; L0.gx = h[1] + X.tgt.vx * 0.12 + X.ex; L0.gz = h[2] + X.tgt.vz * 0.12 + X.ez;
  }
  const BLOCK = [[0, -0.4, 1.3], ...COLS.map(([x, z]) => [x, z, 0.62]), ...SPOTS.map(([x, z]) => [x, z, 0.52])];
  // ---------- Física ----------
  function sim(dt) {
    const t = tNow();
    if (go) {
      if (X.st) { X.t -= dt; if (X.t <= 0) { if (X.st === 1) { X.st = 2; X.t = ON; X.n = (X.n || 0) + 1; warn(''); tone(880, 0.25, 'square', 0.12, 0, 0); sendLive(true); } else { X.st = 0; X.al = COOL; sendLive(true); } } } else X.al = Math.max(0, X.al - dt * (prac ? 2 : 1));
      if (X.bot()) botGuard(t, dt);
      if (spots[1]) { spots[1].gx = Math.sin(t * 0.62 + 1) * (HX - 1.4); spots[1].gz = Math.sin(t * 0.97) * (HZ - 1.4) - 0.4; }
    }
    for (const s of spots) { const dx = s.gx - s.x, dz = s.gz - s.z, d = Math.hypot(dx, dz), m = (s === L0 ? LSP : 4.4) * dt; if (d > m) { s.x += (dx / d) * m; s.z += (dz / d) * m; } else { s.x = s.gx; s.z = s.gz; } for (const [ex, ez] of EXITS) fuera(s, ex, ez, EXIT + s.rad * 0.55); }
    for (const c of cases) if (c.t > 0) { c.t -= dt; if (c.t <= 0) refill(); }
    for (const r of rig) {
      if (r.out > 0) { r.out -= dt; if (r.out <= 0) { place(r, Math.random() < 0.5 ? 0 : 1); r.inv = 0.4; sfx.pop(); } continue; }
      r.inv = Math.max(0, r.inv - dt); if (go && r.p.bot) botThief(r, t);
      const was = r.st; r.st = !!(go && r.h && r.en > (was ? 0 : 0.35)); if (r.st) r.en = Math.max(0, r.en - dt); else r.en = Math.min(STAT, r.en + dt * 0.42); if (r.st && !was) sfx.stamp();
      const l = Math.min(1, Math.hypot(r.ix, r.iz)), sp = go && !r.st ? RUN * (rig.length > 2 ? 0.82 : 1) * (r.carry >= 0 ? 0.72 : 1) : 0, a = Math.atan2(r.iz, r.ix), k = Math.min(1, dt * (r.st ? 30 : 13)); r.vx += (Math.cos(a) * l * sp - r.vx) * k; r.vz += (Math.sin(a) * l * sp - r.vz) * k;
      r.x += r.vx * dt; r.z += r.vz * dt; for (const [x, z, d] of BLOCK) fuera(r, x, z, d + 0.32); r.x = clamp(r.x, -HX + 0.45, HX - 0.45); r.z = clamp(r.z, -HZ + 0.4, HZ + 0.1);
      if (!go) continue;
      const sf = safe(r), lit = !sf && !r.st && r.inv <= 0 && (X.st === 2 || spots.some((s) => Math.hypot(r.x - s.x, r.z - s.z) < s.rad)); r.ex = clamp(r.ex + (lit ? dt / (X.st === 2 ? 0.3 : HOT) : -dt / 0.7), 0, 1); r.lit = lit;
      if (r.ex >= 1) { caught(r); r.ex = 0; continue; }
      if (r.carry < 0 && !r.st) for (const c of cases) if (c.on && Math.hypot(r.x - c.x, r.z - c.z) < 1.12) { c.on = false; c.t = 4; r.carry = c.c; r.gem.material = gemM[c.c]; r.tx = null; sfx.sparkle(); splat(c.x, 1.4, c.z, GEMS[c.c], 6); refill(); break; }
      if (r.carry >= 0 && sf) { splat(r.x, 1.6, r.z, GEMS[r.carry], 9); r.carry = -1; r.got++; r.tx = null; got++; sfx.kgold(); refill(); drawHud(); sendLive(true); }
    }
    separa(rig.filter((r) => r.out <= 0));
  }
  let lastR = 0; const V = new THREE.Vector3();
  stage.frame = (dt, t) => {
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now;
    for (let left = dt; left > 0; left -= 0.017) sim(Math.min(0.017, left));
    set.clock.value = t; lum += ((X.st === 2 || phase === 'end' ? 1 : 0) - lum) * Math.min(1, dt * 16); set.U.uL.value = lum; set.U.uR.value = X.st === 1 ? 0.5 + 0.5 * Math.sin(t * 18) : 0; set.U.uA.value.set(L0.x, L0.z, L0.rad); if (spots[1]) set.U.uB.value.set(spots[1].x, spots[1].z, spots[1].rad); set.rm.opacity = 0.75 + 0.25 * Math.sin(t * 4);
    hemi.color.set('#8d9cff').lerp(WHITE, lum); hemi.intensity = lerp(0.62, 1.7, lum); dir.intensity = lerp(0.18, 1.6, lum);
    for (const s of spots) { s.l.position.set(s.x, 9, s.z + 1.5); s.l.target.position.set(s.x, 0, s.z); s.l.angle = Math.atan(s.rad / 9) * 1.06; s.l.intensity = 2.6 * (1 - lum); s.r.position.set(s.x, 0.03, s.z); s.r.scale.setScalar(s.rad); V.set(s.x, 0, s.z); s.b.position.copy(s.from); s.b.lookAt(V); s.b.scale.set(s.rad * 0.96, s.rad * 0.96, s.from.distanceTo(V)); s.b.visible = s.r.visible = lum < 0.6; }
    torch.lookAt(L0.x, 0, L0.z); boss.rotation.y = giro(boss.rotation.y, clamp(Math.atan2(L0.x, L0.z + HZ + 1), -0.9, 0.9), dt * 8); animateAnimal(boss, t, 0, phase === 'end' && got < NEED ? 2 : 0, 0); if (phase !== 'end') { boss.userData.arms[1].rotation.x = -1.35; boss.userData.arms[1].rotation.z = 0.15; }
    for (const c of cases) { c.pop = Math.min(1, (c.pop || 0) + dt * 4); c.g.visible = c.on; if (c.on) { c.g.children[0].rotation.y = t * 1.6 + c.c; c.g.position.y = 1.4 + Math.sin(t * 2.4 + c.c) * 0.06; c.g.scale.setScalar(c.pop); c.g.children[1].quaternion.copy(stage.camera.quaternion); } }
    for (const r of rig) {
      const u = r.a.userData, sp = Math.hypot(r.vx, r.vz), k = r.out > 0 ? clamp(1 - (PENA - r.out) * 3, 0, 1) : 1; r.a.visible = k > 0.02; r.a.scale.setScalar(0.84 * Math.max(0.01, k)); r.a.position.set(r.x, r.st ? 0.18 : 0, r.z); if (r.out > 0) r.a.rotation.y += dt * 18; else if (sp > 0.4 && !r.st) r.a.rotation.y = giro(r.a.rotation.y, Math.atan2(r.vx, r.vz), dt * 12); else if (phase === 'end') r.a.rotation.y = giro(r.a.rotation.y, 0, dt * 6);
      if (r.st !== r.stk) { r.stk = r.st; r.base.visible = r.st; for (const [o, m] of r.mats) o.material = r.st ? stone : m; }
      if (r.st) { u.rig.scale.set(1, 1, 1); u.rig.position.y = 0; u.head.rotation.set(-0.1, 0, 0.08); u.arms[0].rotation.set(0, 0, -2.5); u.arms[1].rotation.set(-0.4, 0, 0.9); } else { animateAnimal(r.a, t, 0, phase === 'end' && got >= NEED ? 2 : 0, 0); if (phase !== 'end') { trot(r, u, dt, sp); u.rig.rotation.x = sp > 1 ? 0.16 : 0; } else u.arms[0].rotation.x = u.arms[1].rotation.x = 0; }
      r.gem.visible = r.carry >= 0; r.gem.rotation.y = t * 3; r.bar.visible = r.ex > 0.02 && r.out <= 0; if (r.bar.visible) { r.bar.position.set(r.x, 0.05, r.z); const q = Math.ceil(r.ex * 24); if (q !== r.fk) { r.fk = q; r.fg.geometry.dispose(); r.fg.geometry = new THREE.RingGeometry(0.64, 0.84, 24, 1, Math.PI / 2, (q / 24) * Math.PI * 2).rotateX(-Math.PI / 2).translate(0, 0.01, 0); } }
    }
    stepFx(stage, dt); drawHud(); if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- Partida ----------
  const them = rig.length > 1 ? 'los ladrones' : rig[0].p.nm; drawHud(); stage.big(TWO ? '¡Dos linternas!' : 'Robo en el museo', 'pop'); stage.sub(`${bossP.nm} vigila: ¡sacad ${NEED} joyas por las ventanas!`);
  stage.help('Ladrones: coged joyas y llevadlas a la alfombra verde; con ESTATUA la luz no os pilla · Vigilante: arrastra el dedo para mover la linterna'); sendLive(true); await wait(3400);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = go = true; T0 = performance.now(); phase = 'prac'; reset(); X.al = 3; sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true); await cuenta(stage, '¡A robar!'); go = true; T0 = performance.now(); phase = 'go'; sendLive(true); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); while (stage.alive && tNow() < TIME && got < NEED) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  const win = got >= NEED, rank = win ? [1, 0] : [0, 1]; endL = Math.max(0, Math.ceil(TIME - tNow())); go = false; phase = 'end'; X.st = 0; warn(''); hudK = ''; drawHud(); sendLive(true);
  if (win) { stage.big('¡Golpe perfecto!', 'pop go'); stage.sub(`${NEED} joyas: ganan ${them}`.replace('ganan ' + rig[0].p.nm, 'gana ' + rig[0].p.nm)); for (const r of rig) confetti(stage, new THREE.Vector3(r.x, 1.6, r.z), 26, 0.7); } else { stage.big('¡Se acabó el tiempo!', 'pop go'); stage.sub(`Solo ${got} de ${NEED} joyas: gana ${bossP.nm}`); confetti(stage, new THREE.Vector3(0, 5, -HZ), 46, 0.9); } sfx.good();
  await wait(2800);
  stage.big(''); stage.sub(''); world.visible = false; for (const [l, i, c, g] of lights) { l.intensity = i; l.color.copy(c); if (g) l.groundColor.copy(g); } for (const r of rig) { r.st = false; r.base.visible = r.gem.visible = false; for (const [o, m] of r.mats) o.material = m; r.a.visible = true; r.a.scale.setScalar(0.84); }
  stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}
const WHITE = new THREE.Color('#ffffff');

// ---------- Mandos ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, boss = mg.tm[0][0] === mine.id; css();
  if (c.first) {
    if (boss) {
      const at = ([x, z]) => `left:${50 + (x / HX) * 50}%;top:${50 + (z / HZ) * 50}%`;
      el.innerHTML = `<style>#cmg .mup{background:radial-gradient(${(RAD / HX) * 52}% ${(RAD / HZ) * 52}% at var(--lx,50%) var(--lz,60%),rgba(255,240,180,.95) 0,rgba(255,232,150,.8) 92%,transparent 100%),#2a2663}#cmg .mup s{position:absolute;transform:translate(-50%,-50%);width:9%;aspect-ratio:1;border-radius:50%;background:#5a52a0;border:2px solid #8f86d8}#cmg .mup s.co{border-radius:6px;width:6%}#cmg .mup s.ex{width:18%;background:#1f9d5a;border-color:#d8ffe4}#cmg .mup s.gr{width:15%;background:#ffc21f;border-color:#fff}#cmg .mup s b{position:absolute;inset:18%;border-radius:30%;transform:rotate(45deg);display:none}#cmg .mup s.j b{display:block}</style>
        <div class="pqk"><div class="pqb" id="pqb"><i></i><b>Arrastra el dedo para mover la linterna</b></div><div class="pqm mup" id="pqm">${EXITS.map((e) => `<s class="ex" style="${at(e)}"></s>`).join('')}<s class="gr" style="${at([0, -0.4])}"></s>${COLS.map((e) => `<s class="co" style="${at(e)}"></s>`).join('')}${SPOTS.map((e, i) => `<s data-j="${i}" style="${at(e)}"><b style="background:${GEMS[i % 5]}"></b></s>`).join('')}${fichas(mg, s, esc)}</div><div class="pqf uno"><button id="mulu"><b>¡LUCES!</b><small></small></button></div></div>`;
      Object.assign(g, { seq: Date.now() % 1e9, at: 0, tm: 0 }); const map = el.querySelector('#pqm'); let id = null, last = null;
      const out = (fast) => { g.at = performance.now(); if (last) send({ g: mg.n, k: 'mv', s: ++g.seq, x: Math.round((last[0] * 2 - 1) * 100) / 100, z: Math.round((last[1] * 2 - 1) * 100) / 100 }, fast); };
      const mv = (e, now) => { const [u, v] = relXY(map, e); last = [clamp(u, 0, 1), clamp(v, 0, 1)]; map.style.setProperty('--lx', `${last[0] * 100}%`); map.style.setProperty('--lz', `${last[1] * 100}%`); clearTimeout(g.tm); const w = 33 - (performance.now() - g.at); if (now) out(true); else if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w); };
      map.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; try { map.setPointerCapture(id); } catch { /* */ } mv(e, true); }); map.addEventListener('pointermove', (e) => { if (e.pointerId === id) mv(e, false); }); for (const n of ['pointerup', 'pointercancel']) map.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; clearTimeout(g.tm); out(true); } }); map.addEventListener('contextmenu', (e) => e.preventDefault());
      el.querySelector('#mulu').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!g.ok) { vibrate([30, 30, 30]); return; } send({ g: mg.n, k: 'mv', s: ++g.seq, a: 1 }, true); vibrate(40); sfx.tap(); }); c.onLeave(() => clearTimeout(g.tm));
    } else { mandoCorre(c, 'ml', 'ESTATUA', 'Coge joyas y a la alfombra verde'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#f3f0ff,#a59fd0 58%,#5f5894)'); }
  }
  if (!lv) return; const on = lv.ph === 'go' || lv.ph === 'prac', al = Number(lv.al) || 0, ru = Array.isArray(lv.ru) ? lv.ru : [];
  if (boss) {
    const b = el.querySelector('#pqb'), bt = el.querySelector('#mulu'); g.ok = on && al === 0; bt.classList.toggle('go', g.ok); bt.classList.toggle('lk', !g.ok); const sm = al === -1 ? '¡Ya van!' : al === -2 ? '¡Encendidas!' : al > 0 ? `en ${al} s` : 'Pilla a todos menos a las estatuas'; const e = bt.querySelector('small'); if (e.textContent !== sm) e.textContent = sm;
    b.firstChild.style.width = `${clamp(((Number(lv.got) || 0) / (Number(lv.need) || 10)) * 100, 0, 100)}%`; b.lastChild.textContent = lv.ph === 'end' ? 'Mira el podio en la tablet' : on ? `Se han llevado ${Number(lv.got) || 0} de ${Number(lv.need) || 0} joyas · ${lv.ph === 'prac' ? 'ensayo' : `${Number(lv.left) || 0} s`}` : 'Arrastra el dedo para mover la linterna';
    if (Array.isArray(lv.jo)) lv.jo.forEach((j, i) => el.querySelector(`[data-j="${i}"]`)?.classList.toggle('j', !!j));
    for (const [id, x, z, ex, , , , o] of ru) { const u = [...el.querySelectorAll('[data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.left = `${50 + (Number(x) || 0) / 2}%`; u.style.top = `${50 + (Number(z) || 0) / 2}%`; u.classList.toggle('out', !(Number(ex) > 0) || !!o); } }
    return;
  }
  const me = ru.find((q) => q[0] === mine.id); if (!me) return; const [, , , ex, en, ca, st, o] = me;
  estado(el, lv.ph === 'end' ? 'Mira el podio en la tablet' : o ? '¡Te han pillado!' : st ? '¡Chist! Eres una estatua' : al === -1 && on ? '¡Van a dar las luces!' : ex > 25 ? '¡Te ve la luz, corre!' : ca ? '¡Llévala a la alfombra verde!' : on ? `${Number(lv.got) || 0} de ${Number(lv.need) || 0} joyas${lv.ph === 'prac' ? '' : ` · ${Number(lv.left) || 0} s`}` : '¡Preparados!', o || ex > 25 || (al === -1 && on) ? 'mal' : ca ? 's' : '');
  const bt = el.querySelector('#pqbt'); bt.classList.toggle('vac', on && en < 15 && !st); if (o && !g.wo) vibrate([120, 60, 200]); if (ex > 25 && !g.wx) vibrate(60); if (al === -1 && on && !g.wa) vibrate([80, 50, 80]); if (ca && !g.wc) vibrate(20); g.wo = o; g.wx = ex > 25; g.wa = al === -1; g.wc = ca;
}
