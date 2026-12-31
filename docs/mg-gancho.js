// La máquina del gancho (1 contra todos): quien va solo es un gigante que juega a una máquina de peluches y los demás están dentro, haciéndose pasar por uno. Cada
// animal tiene varios peluches iguales que él: sin moverse no hay quien lo distinga, y si el gancho baja encima hay que correr (y entonces se nota). A quien pesca lo
// lleva al agujero de los premios; por el camino, con PATALEA muchas veces, a lo mejor se suelta. Cada poco se va la luz y los peluches cambian de sitio. Si dentro
// hay una sola persona, hay que pescarla dos veces. Versión sorpresa «Peluches a pilas» (mg.vr = 1): algunos peluches de
// verdad también se mueven.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, cbox, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal, buildAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, giro, fuera, separa, estado, pips, aviso } from './mgequipo.js';
import { SOL, lisa, disco, figuras, nivel, suelta, leeMando, partido, camara, letreros } from './mgisla.js';
import { hacia, sigue } from './mgmalo.js';
import { mandoVista, recarga, vistaFija, CON_MANDO, cinta, aro, r2, lee } from './mguno.js';
import { performance } from './reloj.js';

const HX = 6.2, Z0 = -2.9, Z1 = 3.3, TOPE = 60, HUE = [-4.75, 2.35], RH = 1.2;   // medio ancho de la máquina, fondo y frente, segundos, y el agujero de los premios con su radio
const COP = { 1: 7, 2: 5, 3: 4 }, VID = { 1: 2, 2: 1, 3: 1 };   // peluches iguales por persona y veces que hay que pescarla, según cuántas haya
const VG = 6, CAI = 0.5, RG = 0.88, VEL = 3.6, VCAR = 5, YR = 4.5, YB = 1.74, YV = 7.2, PAT = 15, APG = 1.6;   // lo que corre el gancho, lo que tarda en caer, a cuánto pesca, lo que corre un peluche, lo deprisa que lo lleva al agujero, alturas (arriba, abajo y raíles), golpes para soltarse y lo que dura el apagón
// Junta las piezas de un animal que llevan el mismo material: cada peluche se dibuja con cuatro o cinco en vez de nueve
function funde(a) {
  a.updateMatrixWorld(true); const M = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  a.traverse((o) => { if (!o.isMesh || !o.visible) return; const k = o.material.uuid; if (!M.has(k)) M.set(k, { mat: o.material, P: [], N: [], C: [], I: [], cast: o.castShadow, capa: o.layers.mask }); const q = M.get(k), g = o.geometry, { position: p, normal: n, color: c } = g.attributes, b = q.P.length / 3; nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); q.P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); q.N.push(v.x, v.y, v.z); if (c) q.C.push(c.getX(i), c.getY(i), c.getZ(i)); else q.C.push(1, 1, 1); } if (g.index) for (let i = 0; i < g.index.count; i++) q.I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) q.I.push(b + i); });
  return [...M.values()].map((q) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.C, 3)); g.setIndex(q.I); return { ...q, g }; });
}
const suave = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, PILAS = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = mg.tm[1].length, NV = VID[NC] || 1, TOT = NC * NV, FALL = CAI * (PILAS ? 0.84 : 1), NCO = (COP[NC] || 4) - (PILAS ? (NC === 1 ? 2 : 1) : 0);
  stage.dentro = true; S.background = new THREE.Color('#2a1650'); S.add(world);
  // ---------- La sala de juegos, borrosa, detrás de la máquina ----------
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 20), skin(paint(1100, 500, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#241046'); g.addColorStop(0.55, '#4a1f7a'); g.addColorStop(1, '#2a1458'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = (i * 173) % w, y = 60 + ((i * 97) % 360), r = 9 + ((i * 31) % 26); c.globalAlpha = 0.16 + (i % 5) * 0.05; c.fillStyle = ['#ff5fa8', '#ffd23f', '#5ad1ff', '#7dff9a', '#ff9a4a'][i % 5]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.globalAlpha = 1; }))); m.position.set(0, 2.6, -13); world.add(m); }
  // ---------- La máquina: suelo acolchado, paredes de cristal, raíles, marco con bombillas y el agujero de los premios ----------
  { const W = 14, H = 8.4, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1400, 840, (c, w, h) => {
    c.fillStyle = '#ff8fc6'; c.fillRect(0, 0, w, h); const q = 70; for (let y = -1; y < h / q + 1; y++) for (let x = -1; x < w / q + 1; x++) { const px = x * q + (y % 2 ? q / 2 : 0), py = y * q * 0.5 * 2; const g = c.createRadialGradient(px + q / 2, py + q / 2 - 8, 4, px + q / 2, py + q / 2, q * 0.72); g.addColorStop(0, (x + y) % 2 ? '#ffb8dc' : '#ffa6d2'); g.addColorStop(1, (x + y) % 2 ? '#ff93c8' : '#ff84be'); c.fillStyle = g; c.beginPath(); c.moveTo(px + q / 2, py - q * 0.12); c.lineTo(px + q * 1.12, py + q / 2); c.lineTo(px + q / 2, py + q * 1.12); c.lineTo(px - q * 0.12, py + q / 2); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.setLineDash([9, 8]); for (let i = -12; i < 40; i++) { c.beginPath(); c.moveTo(i * q, 0); c.lineTo(i * q + h, h); c.moveTo(i * q + h, 0); c.lineTo(i * q, h); c.stroke(); } c.setLineDash([]);
    const px = ((HUE[0] + W / 2) / W) * w, pz = ((HUE[1] + 0.2 + H / 2) / H) * h; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(px, pz, 142, 0, 7); c.fill(); c.fillStyle = '#1d1b3a'; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(px, pz); c.arc(px, pz, 142, (i / 16) * 6.283, ((i + 0.5) / 16) * 6.283); c.fill(); } c.fillStyle = '#140d2c'; c.beginPath(); c.arc(px, pz, 112, 0, 7); c.fill();
  }))); m.position.set(0, 0, 0.2); world.add(m); }
  const BOM = [], bom = (x, y, z) => BOM.push([x, y, z]); let marq = null;
  { const B = bag(SOL), R = '#ff4d6d', RO = '#c92d50', AM = '#ffd23f';
    // Pared del fondo: rayos, estrellas y un festón de bombillas
    const f = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.9), skin(paint(1400, 190, (c, w, h) => { c.fillStyle = '#7a3cf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#9260ff'; for (let i = 0; i < 24; i += 2) { const a = Math.PI + (i / 24) * Math.PI, b = Math.PI + ((i + 1) / 24) * Math.PI; c.beginPath(); c.moveTo(w / 2, h + 60); c.lineTo(w / 2 + Math.cos(a) * 1600, h + 60 + Math.sin(a) * 1600); c.lineTo(w / 2 + Math.cos(b) * 1600, h + 60 + Math.sin(b) * 1600); c.fill(); } c.fillStyle = AM; for (let i = 0; i < 11; i++) { const x = 70 + i * 126, y = i % 2 ? 62 : 116, r = i % 2 ? 20 : 27; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.5708, q = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } }))); f.position.set(0, 0.95, Z0 - 0.95); world.add(f);
    B.add(cbox(14.3, 0.26, 0.4, 0.06), R, [0, 1.96, Z0 - 0.95], 1, null, { low: RO }); for (let i = 0; i < 19; i++) bom(-6.75 + i * 0.75, 1.96, Z0 - 0.72);
    // Mueble, postes y marquesina
    B.add(cbox(15.2, 2.2, 0.7, 0.12), R, [0, -1.18, 4.5], 1, null, { low: RO }).add(cbox(15.2, 0.24, 0.9, 0.06), AM, [0, 0, 4.5], 1, null, { low: '#d99a1e' }); for (const s of [-1, 1]) { B.add(cbox(0.7, 12, 0.7, 0.1), R, [s * 7.25, 5.2, 4.5], 1, null, { low: RO }).add(cbox(0.5, 9, 0.5, 0.1), RO, [s * 7.05, 3.7, Z0 - 1.05]).add(cbox(0.4, 0.3, 8.6, 0.06), R, [s * 7.05, 0.02, 0.4], 1, null, { low: RO }).add(cbox(0.36, 0.34, 8.6, 0.06), R, [s * 7.05, YV + 0.35, 0.4], 1, null, { low: RO }); for (let i = 0; i < 14; i++) bom(s * 7.25, 0.6 + i * 0.72, 4.92); }
    const Q = bag(SOL); Q.add(D.cyl, '#dfe6f5', [0, YV + 0.12, Z1 + 0.7], [0.09, 13.9, 0.09], [0, 0, Math.PI / 2], { low: '#8b93b0' }).add(cbox(15.2, 1.05, 0.7, 0.14), R, [0, 7.86, 4.5], 1, null, { low: RO }).add(cbox(15.2, 0.18, 0.86, 0.05), AM, [0, 7.28, 4.5]); marq = suelta(Q.mesh({ ink: 0.0032 })) || marq; world.add(marq); for (let i = 0; i < 20; i++) bom(-6.9 + i * 0.726, 7.68, 4.93);
    // Bolas de colores en las esquinas y contra las paredes
    for (let i = 0; i < 74; i++) { const u = (i * 0.618) % 1, l = i % 4, x = l < 2 ? (l ? 6.45 : -6.45) + (u - 0.5) * 0.3 : -6.3 + u * 12.6, z = l < 2 ? Z0 - 0.4 + ((i * 0.37) % 1) * 5.4 : Z0 - 0.55 - (i % 3) * 0.08, r = 0.17 + (i % 3) * 0.035; if (Math.hypot(x - HUE[0], z - HUE[1]) < 2) continue; B.add(D.ball, ['#ffd23f', '#3fc8ff', '#7be26a', '#ff6f61', '#b98cff', '#ffffff'][i % 6], [x, r * 0.8 + (i % 7 === 0 ? 0.24 : 0), z], r); }
    // El agujero de los premios, con su barandilla de cristal, y la trampilla de fuera
    B.add(turned([[RH - 0.02, 0], [RH + 0.1, 0], [RH + 0.1, 0.16], [RH - 0.02, 0.16]], 30), AM, [HUE[0], 0, HUE[1]], 1, null, { low: '#d99a1e' }).add(turned([[RH + 0.02, 0.7], [RH + 0.09, 0.7], [RH + 0.09, 0.79], [RH + 0.02, 0.79]], 30), '#ffffff', [HUE[0], 0, HUE[1]]).add(cbox(2.1, 1.05, 0.16, 0.08), '#2a1650', [HUE[0], -1.1, 4.88]).add(cbox(2.3, 0.16, 0.2, 0.05), AM, [HUE[0], -0.5, 4.9]);
    // Raíles
    B.add(D.cyl, '#dfe6f5', [0, YV + 0.12, Z0 - 0.5], [0.09, 13.9, 0.09], [0, 0, Math.PI / 2], { low: '#8b93b0' });
    world.add(B.mesh({ ink: 0.0032 })); }
  { const v = (g, x, y, z, ry, o) => { const m = new THREE.Mesh(g, lisa('#cfeeff', o)); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 3; world.add(m); return m; }; v(new THREE.PlaneGeometry(8.4, 6.4), -7, 3.2, 0.3, Math.PI / 2, 0.09); v(new THREE.PlaneGeometry(8.4, 6.4), 7, 3.2, 0.3, -Math.PI / 2, 0.09); v(new THREE.PlaneGeometry(14, 4.4), 0, 4.2, Z0 - 1, 0, 0.07); const bar = new THREE.Mesh(new THREE.CylinderGeometry(RH + 0.05, RH + 0.05, 0.6, 30, 1, true), lisa('#cfeeff', 0.3)); bar.position.set(HUE[0], 0.42, HUE[1]); bar.renderOrder = 3; world.add(bar);
    for (const [x, w] of [[-3.4, 1.1], [-1.9, 0.4], [4.2, 0.7]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0.1, 0, x + w, 0.1, 0, x + w + 2.4, 6.5, 0, x, 0.1, 0, x + w + 2.4, 6.5, 0, x + 2.4, 6.5, 0], 3)); const m = new THREE.Mesh(g, lisa('#ffffff', 0.055)); m.position.z = 4.3; m.renderOrder = 4; world.add(m); } }
  const bombM = new THREE.InstancedMesh(D.dot, lisa('#ffffff'), BOM.length), bCol = [new THREE.Color('#fff3b0'), new THREE.Color('#ffb52a')], MA = new THREE.Matrix4(); const luces = (d) => { BOM.forEach(([x, y, z], i) => bombM.setMatrixAt(i, MA.makeScale(0.13, 0.13, 0.13).setPosition(x, y + (z === 4.93 ? d : 0), z))); bombM.instanceMatrix.needsUpdate = true; marq.position.y = d; }; luces(0); bombM.frustumCulled = false; world.add(bombM); let bomT = -1;
  world.add(motes(clock, { n: 16, box: [-6.5, 6.5, 0.5, 6, -3, 4], vel: [0.05, 0.06, 0], cols: ['#ffffff', '#ffd6f4', '#fff1c9'], alpha: 0.7 }));
  // ---------- El gancho ----------
  const viga = new THREE.Group(), carro = new THREE.Group(), gan = new THREE.Group(), cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8).translate(0, -0.5, 0), lisa('#3a3f5c')), dedos = [];
  { const V = bag(SOL); V.add(cbox(0.3, 0.2, 7.2, 0.05), '#ffd23f', [0, YV + 0.12, 0.2], 1, null, { low: '#d99a1e' }); viga.add(V.mesh({ ink: 0.0032 })); const C = bag(SOL); C.add(cbox(0.95, 0.42, 0.8, 0.1), '#3f8cff', [0, YV - 0.1, 0], 1, null, { low: '#2a5fb8' }).add(D.cyl, '#dfe6f5', [0, YV - 0.36, 0], [0.16, 0.16, 0.16]); carro.add(C.mesh({ ink: 0.0032 }));
    const H = bag(SOL); H.add(turned([[0, 0.34], [0.16, 0.34], [0.2, 0.2], [0.4, 0.1], [0.44, -0.08], [0.3, -0.2], [0, -0.22]], 18), '#eef2fb', [0, 0, 0], 1, null, { low: '#8b93b0' }).add(D.ball, '#ff4d6d', [0, 0.36, 0], 0.13).add(new THREE.TorusGeometry(0.42, 0.05, 6, 20).rotateX(Math.PI / 2), '#ffd23f', [0, 0.02, 0]); gan.add(H.mesh({ ink: 0.0034 }));
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(), p = new THREE.Group(), Q = bag(SOL); Q.add(cbox(0.17, 0.66, 0.13, 0.05), '#dfe6f5', [0, -0.26, 0.2], 1, [-0.75, 0, 0], { low: '#8b93b0' }).add(D.ball, '#ffd23f', [0, -0.5, 0.45], 0.12).add(cbox(0.16, 0.74, 0.12, 0.05), '#eef2fb', [0, -0.84, 0.4], 1, [0.18, 0, 0], { low: '#8b93b0' }).add(cbox(0.2, 0.12, 0.3, 0.04), '#ff4d6d', [0, -1.2, 0.27], 1, [0.2, 0, 0]); p.add(Q.mesh({ ink: 0.0034 })); p.position.set(0, -0.06, 0.24); g.rotation.y = (i * Math.PI * 2) / 3 + Math.PI; g.add(p); gan.add(g); dedos.push(p); }
    world.add(viga, carro, cable, gan); }
  const mrA = new THREE.Mesh(aro(0.8, 0.95), lisa('#ffffff', 0.9)), mrD = new THREE.Mesh(disco, lisa('#1d1b3a', 0.28)); mrA.position.y = 0.045; mrD.position.y = 0.04; world.add(mrA, mrD);
  // ---------- Peluches: los de cada persona son una copia exacta de su animal, fundida en pocas piezas ----------
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe), mu = [];
  cor.forEach((r, ti) => {
    const a = buildAnimal(r.p, 0.6), u = a.userData; u.arms[0].rotation.z = -0.5; u.arms[1].rotation.z = 0.5; const pz = funde(a);
    const hace = () => { const g = new THREE.Group(); for (const o of pz) { const m = new THREE.Mesh(o.g, o.mat); m.matrixAutoUpdate = false; m.layers.mask = o.capa; m.castShadow = o.cast; g.add(m); } g.scale.setScalar(0.8); g.rotation.order = 'YXZ'; world.add(g); return g; };
    Object.assign(r, { ti, mm: hace(), co: 0 }); mu.push(r); for (let i = 0; i < NCO; i++) mu.push({ ti, co: 1, mm: hace(), x: 0, z: 0, vx: 0, vz: 0, ix: 0, iz: 0 }); r.sh.visible = false;
  });
  const som = new THREE.InstancedMesh(disco, lisa('#5a1f4a', 0.28), mu.length); som.frustumCulled = false; som.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(som);
  // Quien va solo, en grande, detrás del cristal
  jefe.a.scale.setScalar(3.3); jefe.a.position.set(0, -2.5, -8.4); jefe.sh.visible = false; jefe.tag.visible = false;
  // El apagón tapa la pantalla; en el móvil de quien está dentro se ve un poco
  const nove = document.createElement('div'); nove.className = 've'; nove.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;background:#0b0822;opacity:0;pointer-events:none;transition:opacity .14s'; stage.canvas.after(nove);
  const G = { x: 0, z: 0, vx: 0, vz: 0, e: 0, t: 0, y: YR, ab: 0.5, pr: null, ob: null, esp: 0, al: 0 }, T = { ap: 9, os: 0, ini: 1 }, avisa = aviso(stage); let finT = 0;
  // Señal de «esta es la tuya»: en el móvil de cada cual, y en la pantalla si quien lleva el gancho es un bot (que no mira)
  const senal = (r) => { const g = new THREE.Group(), B = bag(SOL); B.add(D.cone, r.p.co, [0, 0, 0], [0.3, 0.46, 0.3], [Math.PI, 0, 0]); const m = B.mesh({ ink: 0.0036 }); suelta(m); g.add(m, new THREE.Mesh(aro(0.56, 0.72), lisa('#ffffff', 0.95)), new THREE.Mesh(aro(0.6, 0.68), lisa(r.p.co, 1))); g.children[1].position.y = 0.05; g.children[2].position.y = 0.055; g.visible = false; world.add(g); return g; };
  if (ESP) { const r = byPid.get(ESP.yo); if (r && r !== jefe) r.se = senal(r); } else if (jefe.p.bot && !info.dedo) for (const r of cor) if (!r.p.bot) r.se = senal(r);
  camara(stage, 1.62, 8.9, 13.7, [0, 1.95, -0.6], 1, 1.9); { const cam = stage.onResize; if (!ESP && cam) { stage.onResize = (a) => { cam(a); luces(a < 1 ? 2.9 : 0); }; stage.onResize((stage.w || 3) / (stage.h || 2)); } }
  const quedan = () => cor.reduce((n, r) => n + r.vid, 0), hay = () => cor.some((r) => r.vid > 0);
  const J = {
    id: 'gancho', world, rig, T: TOPE, clock, ms: 80, titulo: PILAS ? '¡Peluches a pilas!' : 'La máquina del gancho', sub: NC > 1 ? 'Haceos pasar por peluches' : `${cor[0].p.nm}, hazte pasar por un peluche`, ayuda: 'Sin moveros parecéis peluches · Si baja el gancho, ¡a correr!', ya: '¡A la máquina!',
    prepara() {
      Object.assign(G, { x: 0, z: 0, vx: 0, vz: 0, e: 0, t: 0, y: YR, ab: 0.5, pr: null, ob: null, esp: 1, al: 0 }); Object.assign(T, { ap: 9, os: 0, ini: 1 }); finT = 0; nove.style.opacity = 0; jefe.ix = jefe.iz = 0; jefe.want = -1;
      const L = sitios(mu.length - NC, 1.9); let k = 0; mu.forEach((q) => { const [x, z] = q.co ? L[k++] : [(q.ti - (NC - 1) / 2) * 2.2 + 0.6, 2.5]; Object.assign(q, { x, z, vx: 0, vz: 0, ix: 0, iz: 0, ag: q.co ? rand(-1.1, 1.1) : 0, paso: 0, k: 0, cy: 0, cv: 0, tem: 0, apl: 0, hu: 0, fue: 0, mv: 0, sos: 0, no: 0, inv: 0, pil: rand(2, 7), x0: x, z0: z, x1: x, z1: z }); });
      cor.forEach((r) => { Object.assign(r, { vid: NV, alive: true, pt: 0, sul: 0, want: -1, nt: 0, de: null, hd: 0, at: 0, pel: 0, y: 0 }); r.a.rotation.set(0, 0, 0); });
    },
    marca: () => [`${TOT - quedan()}/${TOT}`, pips(quedan(), TOT)], lider: () => [], acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => { const v = hay(); return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; },
    vivo: () => ({ gv: cor.map((r) => [r.p.id, r.vid, G.pr === r ? 2 : r.fue ? 3 : r.pel > 0 ? 1 : 0, Math.min(100, Math.round((r.pt / (PAT + r.sul * 5)) * 100))]), gl: [r2(G.x), r2(G.z), G.e, Math.round(G.t * 100), G.pr ? mu.indexOf(G.pr) : -1], os: T.os > 0 ? 1 : 0, nt: [TOT - quedan(), TOT], gm: mu.flatMap((q) => [r2(q.x), r2(q.z), Math.round(q.ag * 10), (q.mv ? 1 : 0) + (q.fue ? 2 : 0)]) }),
    final: () => (hay() ? { big: NC > 1 ? '¡Vaya escondite!' : `¡${cor[0].p.nm} gana!`, sub: NC === 1 ? 'Sigue dentro de la máquina' : cor.filter((r) => r.vid > 0).length === 1 ? 'Queda uno en la máquina' : `Quedan ${cor.filter((r) => r.vid > 0).length} en la máquina` } : { big: `¡${jefe.p.nm} gana!`, sub: 'La máquina, vacía' }), sim, pinta, quita: () => { nove.remove(); avisa(''); },
    cierre: async () => { nove.style.opacity = 0; const t0 = performance.now(); while (stage.alive && performance.now() - t0 < 700) await new Promise((r) => requestAnimationFrame(r)); },
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'gx') return; leeMando(r, mi); }; info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // Sitios repartidos por la máquina, lejos del agujero
  function sitios(n, zf = Z1 - 0.3) { const L = []; let g = 0, d = 1.75; while (L.length < n) { const x = rand(-HX + 0.4, HX - 0.4), z = rand(Z0 + 0.35, zf); if (Math.hypot(x - HUE[0], z - HUE[1]) > RH + 0.75 && L.every(([a, b]) => Math.hypot(a - x, b - z) > d)) L.push([x, z]); else if (++g > 50) { g = 0; d *= 0.93; } } return L; }
  function apagon() {
    T.os = APG; T.ini = 0; sfx.fall?.(); tone(220, 0.4, 'sawtooth', 0.08, 0, 60); const L = sitios(mu.length).sort(() => Math.random() - 0.5); mu.forEach((q, i) => { q.sos = 0; q.no = 0; if (q.co) { q.x0 = q.x; q.z0 = q.z; [q.x1, q.z1] = L[i]; q.ag = rand(-1.1, 1.1); q.pil = rand(2, 13); } else { if (q.fue && q.vid > 0) { q.fue = 0; q.cy = 0; q.hu = 0; [q.x, q.z] = L[i]; } q.de = L[i]; q.nt = 0; } }); G.ob = null; J.envia?.(true);
  }
  const caer = (q, v = 0) => { q.cy = Math.max(0.05, G.y - YB); q.cv = v; if (G.pr === q) G.pr = null; };
  function dentroHoyo(r) { r.hu = 1; caer(r); r.vid--; r.pt = 0; r.mv = 0; sfx.swish(); [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.11, 'triangle', 0.13, 0.12 + i * 0.07)); let3.pon(r.vid ? `¡Premio! Quedan ${quedan()}` : '¡Premio!', HUE[0] + 0.6, 2.6, HUE[1], '#ffd23f', 1.2); if (!r.vid) r.alive = false; if (!hay()) finT = J.E.t() + 1.3; else if (r.vid) T.ap = Math.min(T.ap, 0.7); J.envia?.(true); }
  // ---------- Bots ----------
  function pesca(dt) {
    const L = info.dedo ? 1 : lv(jefe.p), r = jefe; for (const q of mu) { if (q.fue) { q.sos = 0; continue; } if (T.os <= 0 && q.mv) q.sos = Math.min(1, q.sos + dt * [1, 2.2, 5][L]); q.sos *= Math.exp(-dt * [0.3, 0.13, 0.05][L]); }
    r.ix = r.iz = 0; if (T.os > 0 || G.e !== 0) return; G.esp -= dt; if (!G.ob || G.ob.fue || (G.nt = (G.nt || 0) - dt) <= 0) { G.nt = [0.7, 0.45, 0.25][L] * rand(0.7, 1.3); G.ob = mu.filter((q) => !q.fue && q.inv <= 0).map((q) => ({ q, v: q.sos * 3.4 - Math.hypot(q.x - G.x, q.z - G.z) * 0.16 - (q.no ? 2.2 : 0) + (q === G.ob ? 0.5 : 0) + rand(0, 0.5) })).sort((a, b) => b.v - a.v)[0]?.q || null; }
    const q = G.ob; if (!q) return; const k = [0.1, 0.4, 0.8][L] * FALL, dx = q.x + (q.vx || 0) * k - G.x, dz = q.z + (q.vz || 0) * k - G.z, d = Math.hypot(dx, dz); if (d > 0.12) { const m = Math.min(1, d * 1.7); r.ix = (dx / d) * m; r.iz = (dz / d) * m; } if (d < [0.45, 0.34, 0.26][L]) { G.al += dt; if (G.al > [0.5, 0.26, 0.1][L] && G.esp <= 0) { G.al = 0; r.want = performance.now(); } } else G.al = 0;
  }
  function huye(r, dt) {
    const L = info.dedo ? 1 : lv(r.p); if (G.pr === r) { if ((r.at -= dt) <= 0) { r.at = 1 / ([3.6, 5.2, 7][L] * rand(0.8, 1.2)); r.want = performance.now(); } r.ix = r.iz = 0; return; }
    if (r.fue) { r.ix = r.iz = 0; return; } const d = Math.hypot(G.x - r.x, G.z - r.z); r.nt -= dt;
    if (G.e === 1) { if (!r.vio && d < RG + 0.5) { r.vio = 1; r.hd = Math.random() < [0.42, 0.68, 0.9][L] ? [0.34, 0.22, 0.12][L] * rand(0.7, 1.2) : 9; } } else { r.vio = 0; if (G.e === 0 && T.os <= 0 && d < 0.6 && !r.de && r.nt <= 0) { r.nt = 0.45; if (Math.random() < [0.1, 0.24, 0.34][L]) r.hd = 0.01; } }
    if (r.hd > 0 && r.hd < 8 && (r.hd -= dt) <= 0) { r.hd = 0; const a = Math.atan2(r.x - G.x, r.z - G.z) + rand(-0.7, 0.7), c = mu.filter((q) => q !== r && !q.fue && q.ti === r.ti).map((q) => ({ q, v: Math.abs(Math.hypot(q.x - r.x, q.z - r.z) - 2.6) + (Math.hypot(q.x - G.x, q.z - G.z) < 1.8 ? 4 : 0) + rand(0, 1) })).sort((x, y) => x.v - y.v)[0]?.q, w = rand(0, 6.28); r.de = c && Math.random() < 0.75 ? [c.x + Math.cos(w) * 0.95, c.z + Math.sin(w) * 0.95] : [r.x + Math.sin(a) * rand(1.9, 3), r.z + Math.cos(a) * rand(1.9, 3)]; r.de = [clamp(r.de[0], -HX + 0.3, HX - 0.3), clamp(r.de[1], Z0 + 0.2, Z1 - 0.2)]; r.tt = 1.6; }
    if (!r.de) { r.ix = r.iz = 0; return; } r.tt = (r.tt ?? 2) - dt; const dx = r.de[0] - r.x, dz = r.de[1] - r.z, l = Math.hypot(dx, dz); if (l < 0.16 || r.tt <= 0) { r.de = null; r.tt = 2; r.ix = r.iz = 0; return; }
    let ux = dx / l, uz = dz / l; for (const q of [...mu.filter((o) => o !== r && !o.fue && o !== G.pr), { x: HUE[0], z: HUE[1], g: RH + 0.4 }]) { const ax = q.x - r.x, az = q.z - r.z, al = ax * ux + az * uz, la = ax * uz - az * ux, an = q.g || 0.85; if (al > 0 && al < 1.6 && al < l && Math.abs(la) < an) { const s = la > 0 ? -1 : 1, w = 1.1 * (1 - al / 2.2); ux += uz * s * w; uz -= ux * s * w * 0.4; const h = Math.hypot(ux, uz) || 1; ux /= h; uz /= h; } } r.ix = ux; r.iz = uz;
  }
  // ---------- En los móviles: la misma máquina. Quien está dentro ve cuál es la suya ----------
  if (ESP) {
    const Z = 0.095; J.recibe = (l) => {
      if (l.gm) mu.forEach((q, i) => { const o = i * 4; if (l.gm[o] === undefined) return; hacia(q, lee(l.gm[o]), lee(l.gm[o + 1]), 0, Z); q.ag = l.gm[o + 2] / 10; const m = l.gm[o + 3]; q.mv = m & 1; if (!(m & 2)) q.fue = 0; else if (!q.fue && !q.hu) q.fue = 1; });
      if (l.gl) { const [x, z, e, t, i] = l.gl, q = i < 0 ? null : mu[i]; hacia(G, lee(x), lee(z), 0, Z); if (e !== G.e) { G.e = e; G.t = t / 100; } if (G.pr && G.pr !== q) { const o = G.pr; caer(o); if (Math.hypot(G.x - HUE[0], G.z - HUE[1]) < 0.7) o.hu = 1; } G.pr = q; }
      for (const [id, v, e, pt] of l.gv || []) { const r = byPid.get(id); if (!r) continue; if (e === 2 && pt > (r.po || 0)) r.tem = 1; r.po = pt; r.vid = v; r.alive = v > 0; } T.os = l.os ? 1 : 0;
    };
    J.sigue = (dt) => { for (const q of mu) if (q !== G.pr) sigue(q, dt); sigue(G, dt); G.t += dt; alturas(dt); }; const pre = J.prepara; J.prepara = () => { pre(); for (const q of [...mu, G]) q.e1 = null; }; vistaFija(stage, [[-HX, 0, Z0], [HX, 0, Z0], [-HX + 0.2, 0, Z1 + 0.2], [HX - 0.2, 0, Z1 + 0.2], [0, 5.2, 0]], 32, CON_MANDO);
  }
  // Altura y pinza del gancho en cada momento
  function alturas(dt) { const k = G.e === 1 ? clamp(G.t / FALL, 0, 1) ** 1.7 : 0; G.y = G.e === 1 ? lerp(YR, YB, k) : G.e === 2 ? YB : G.e === 3 ? lerp(YB, YR, suave(G.t / 0.55)) : G.e === 4 ? lerp(YB, YR, suave(G.t / 0.5)) : YR; const a = G.e === 2 || G.e === 3 || G.e === 6 ? (G.pr ? 0.12 : 0.02) : G.e === 4 ? 0.02 : 0.5; G.ab = lerp(G.ab, a, 1 - Math.exp(-dt * 22)); }
  // ---------- Lo que pasa ----------
  function sim(dt) {
    if (T.ini) apagon(); const ya = performance.now(); if (jefe.p.bot) pesca(dt); G.t += dt;
    if (T.os > 0) { T.os -= dt; const k = suave((APG - T.os - 0.25) / (APG - 0.6)); for (const q of mu) if (q.co) { q.x = lerp(q.x0, q.x1, k); q.z = lerp(q.z0, q.z1, k); q.mv = 0; } if (T.os <= 0) { T.ap = rand(13, 17) + (PILAS ? 3 : 0); tone(520, 0.1, 'triangle', 0.1); J.envia?.(true); } } else { T.ap -= dt; if (T.ap <= 0 && (G.e === 0 || G.e === 5) && hay()) apagon(); }
    // El gancho
    { const v = G.e === 0 && T.os <= 0 ? VG : 0, h = Math.hypot(jefe.ix, jefe.iz), m = Math.min(1, h), k = 1 - Math.exp(-dt * (v ? 7 : 14)); G.vx += ((h > 0.05 ? (jefe.ix / h) * m * v : 0) - G.vx) * k; G.vz += ((h > 0.05 ? (jefe.iz / h) * m * v : 0) - G.vz) * k; if (G.e !== 6) { G.x = clamp(G.x + G.vx * dt, -HX, HX); G.z = clamp(G.z + G.vz * dt, Z0, Z1); }
      if (G.e === 0 && T.os <= 0 && jefe.want > 0 && ya - jefe.want < 220 && Math.hypot(G.x - HUE[0], G.z - HUE[1]) > RH) { jefe.want = -1; G.e = 1; G.t = 0; tone(300, 0.5, 'sawtooth', 0.06, 0, 120); sfx.whoosh(); J.envia?.(true); }
      else if (G.e === 1 && G.t >= FALL) { const q = mu.filter((o) => !o.fue && o.inv <= 0 && o.cy < 0.4).map((o) => ({ o, d: Math.hypot(o.x - G.x, o.z - G.z) })).filter((o) => o.d < RG).sort((a, b) => a.d - b.d)[0]?.o || null; G.e = 2; G.t = 0; G.pr = q; sfx.kbonk(); splat(G.x, 0.2, G.z, '#ffd6ee', 7, 0.7); if (q) { q.x = G.x; q.z = G.z; q.mv = 0; q.vx = q.vz = 0; q.no = 1; q.pt = 0; q.at = 0.25; q.de = null; } J.envia?.(true); }
      else if (G.e === 2 && G.t >= 0.16) { G.e = G.pr ? 3 : 4; G.t = 0; J.envia?.(true); }
      else if (G.e === 3 && G.t >= 0.55) { const q = G.pr; G.t = 0; if (!q) G.e = 5; else if (q.co) { G.e = 5; caer(q); sfx.boing(); let3.pon('Era un peluche', G.x, 3.4, G.z, '#ffffff'); J.envia?.(true); } else { G.e = 6; let3.pon('¡Te pillé!', G.x, 3.4, G.z, '#ffd23f', 1.15); sfx.steal?.(); J.envia?.(true); } }
      else if ((G.e === 4 && G.t >= 0.5) || (G.e === 5 && G.t >= 0.28)) { G.e = 0; G.t = 0; G.esp = 0.1; J.envia?.(true); }
      else if (G.e === 6) { const dx = HUE[0] - G.x, dz = HUE[1] - G.z, d = Math.hypot(dx, dz), p = VCAR * dt; if (d <= p) { G.x = HUE[0]; G.z = HUE[1]; const q = G.pr; G.e = 5; G.t = 0; if (q) dentroHoyo(q); } else { G.x += (dx / d) * p; G.z += (dz / d) * p; } } alturas(dt); }
    // Las personas
    for (const r of cor) {
      r.inv = Math.max(0, r.inv - dt); r.tem = Math.max(0, r.tem - dt * 4); if (r.p.bot) huye(r, dt); r.pel = G.e === 1 && Math.hypot(G.x - r.x, G.z - r.z) < RG + 0.25 ? 1 : 0;
      const tap = r.want > 0 && ya - r.want < 200; if (tap) r.want = -1; if (G.pr === r) { r.x = G.x; r.z = G.z; r.mv = 0; if (tap && (G.e === 3 || G.e === 6)) { r.pt++; r.tem = 1; tone(240 + r.pt * 26, 0.05, 'square', 0.05); if (r.pt >= PAT + r.sul * 5 && Math.hypot(G.x - HUE[0], G.z - HUE[1]) > RH + 0.6) { r.sul++; r.inv = 0.9; r.pt = 0; caer(r, 1.5); G.e = 5; G.t = 0; sfx.boing(); let3.pon('¡Se ha soltado!', r.x, 3.4, r.z, '#7dff9a', 1.2); J.envia?.(true); } } continue; }
      if (r.fue || r.hu) { r.mv = 0; continue; } const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h), v = r.cy > 0.3 ? 0 : VEL * (T.os > 0 ? 1.45 : 1), k = 1 - Math.exp(-dt * 14); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * k; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * k; r.x += r.vx * dt; r.z += r.vz * dt;
      const w = Math.hypot(r.vx, r.vz); r.mv = w > 0.45 ? 1 : 0; if (r.mv) r.ag = Math.atan2(r.vx, r.vz); else r.ag = clamp(r.ag, -1.1, 1.1); if (T.os <= 0) for (const q of mu) if (q.co && q !== G.pr) fuera(r, q.x, q.z, 0.74); fuera(r, HUE[0], HUE[1], RH + 0.42); r.x = clamp(r.x, -HX, HX); r.z = clamp(r.z, Z0, Z1);
    }
    separa(cor.filter((r) => !r.fue && !r.hu && r.vid > 0 && G.pr !== r), 0.37);
    // Los peluches a pilas dan un paseíto de vez en cuando
    for (const q of mu) if (q.co) { if (q === G.pr) { q.x = G.x; q.z = G.z; q.mv = 0; q.wa = 0; continue; } q.mv = 0; if (!PILAS || T.os > 0) continue; q.pil -= dt; if (q.pil <= 0 && !(q.wa > 0)) { q.pil = rand(9, 17); q.wa = rand(0.5, 1.1); const a = rand(0, 6.28); q.ix = Math.cos(a); q.iz = Math.sin(a); } if (q.wa > 0) { q.wa -= dt; const x = q.x + q.ix * VEL * dt, z = q.z + q.iz * VEL * dt; if (Math.abs(x) > HX - 0.2 || z < Z0 + 0.1 || z > Z1 - 0.1 || Math.hypot(x - HUE[0], z - HUE[1]) < RH + 0.6 || mu.some((o) => o !== q && !o.fue && Math.hypot(o.x - x, o.z - z) < 0.78)) { q.wa = 0; q.ag = clamp(q.ag, -1.1, 1.1); } else { q.x = x; q.z = z; q.vx = q.ix * VEL; q.vz = q.iz * VEL; q.mv = 1; q.ag = Math.atan2(q.ix, q.iz); if (q.wa <= 0) q.ag = clamp(q.ag, -1.1, 1.1); } } else q.vx = q.vz = 0; }
  }
  // ---------- Dibujo ----------
  const CERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', go = J.E.go, osc = go && T.os > 0; nove.style.opacity = osc ? (ESP && ESP.yo !== SOLO ? 0.5 : 0.985) : 0; if (osc !== T.vi) { T.vi = osc; if (!ESP) avisa(osc ? '¡Se va la luz!' : ''); }
    { const b = Math.floor(t * 2.4); if (b !== bomT) { bomT = b; for (let i = 0; i < BOM.length; i++) bombM.setColorAt(i, bCol[(i + b) % 2]); bombM.instanceColor.needsUpdate = true; } }
    viga.position.x = G.x; carro.position.set(G.x, 0, G.z); const bal = Math.sin(t * 5) * 0.02 + (G.vx || 0) * -0.018, bz = (G.vz || 0) * 0.018; gan.position.set(G.x, G.y, G.z); gan.rotation.set(bz, 0, bal); cable.position.set(G.x, YV - 0.3, G.z); cable.scale.y = Math.max(0.1, YV - 0.3 - G.y - 0.3); for (const p of dedos) p.rotation.x = -G.ab;
    mrA.position.set(G.x, 0.045, G.z); mrD.position.set(G.x, 0.04, G.z); mrA.visible = mrD.visible = go && G.e < 2; mrA.material.color.set(G.e === 1 ? '#ff2f4e' : '#ffffff'); { const s = G.e === 1 ? 1 : 0.92 + Math.sin(t * 6) * 0.04; mrA.scale.setScalar(s); mrD.scale.setScalar(s * 0.92); }
    // El gigante mira al gancho
    { const r = jefe, u = r.u; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(lerp(r.a.position.x, G.x * 0.16, 1 - Math.exp(-dt * 3)), -2.5 + Math.sin(t * 1.6) * 0.05 + (r.gana ? Math.abs(Math.sin(t * 6)) * 0.5 : 0), -8.4); if (!r.gana) { r.a.rotation.y = giro(r.a.rotation.y, G.x * 0.045, dt * 4); u.head.rotation.x = 0.12 + (G.e === 1 || G.e === 2 ? 0.14 : 0); u.head.rotation.z = -G.x * 0.018; } }
    mu.forEach((q, i) => {
      const g = q.mm, suyo = !q.co && (!go || fin); if (!q.co) persona(q, dt, t, suyo); if (q.hu) { q.cv -= 17 * dt; q.cy += q.cv * dt; if (q.cy < -2.2) { q.hu = 0; q.fue = 1; q.cy = 0; q.cv = 0; } }
      g.visible = !q.fue && !suyo; if (!g.visible) { som.setMatrixAt(i, suyo && !q.fue ? MA.makeScale(0.5, 1, 0.5).setPosition(q.x, 0.03, q.z) : CERO); return; }
      const pr = G.pr === q; if (pr) q.cy = Math.max(0, G.y - YB); else if (!q.hu && q.cy > 0) { q.cv -= 17 * dt; q.cy += q.cv * dt; if (q.cy <= 0) { q.cy = 0; q.cv = 0; q.apl = 1; } } q.apl = Math.max(0, q.apl - dt * 4.5);
      const v = q.mv && !pr ? 1 : 0; if (v) q.paso += dt * 14; q.k = lerp(q.k, v, 1 - Math.exp(-dt * 16)); const s = Math.sin(q.paso), te = pr && !q.co ? q.tem : 0, sq = Math.sin(q.apl * Math.PI) * 0.22;
      g.position.set(pr ? G.x : q.x, q.cy + Math.abs(s) * 0.2 * q.k, pr ? G.z : q.z); g.rotation.set(q.k * 0.12, giro(g.rotation.y, q.ag, dt * 16), s * 0.16 * q.k + (pr ? Math.sin(t * 4) * 0.07 + Math.sin(t * 38) * 0.32 * te : 0)); g.scale.set(0.8 * (1 + sq * 0.6), 0.8 * (1 - sq), 0.8 * (1 + sq * 0.6));
      const w = q.hu ? 0 : 0.5 * (1 - clamp(q.cy / 5, 0, 0.6)); som.setMatrixAt(i, MA.makeScale(w, 1, w).setPosition(g.position.x, 0.03, g.position.z)); if (q.se) q.se.visible = false;
    }); som.instanceMatrix.needsUpdate = true;
    for (const r of cor) if (r.se) { const g = r.se; g.visible = !!(go && !r.fue && !r.hu); if (g.visible) { g.position.set(r.mm.position.x, 0, r.mm.position.z); g.children[0].position.y = r.mm.position.y + 2.15 + Math.sin(t * 6) * 0.1; } }
  }
  // La persona de verdad, con su nombre: solo se ve antes de empezar y al acabar
  function persona(r, dt, t, ve) { const o = r.a; o.visible = ve && !r.fue && !r.hu; if (!o.visible) return; animateAnimal(o, t, 0, r.gana ? 2 : 0, 0); o.position.set(r.x, 0, r.z); o.rotation.set(0, giro(o.rotation.y, 0, dt * 8), 0); r.star.visible = false; }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css();
  if (c.first) { if (solo) mandoVista(c, 'gx', 'BAJA', 'Mueve el gancho', play, '#ff4d6d'); else mandoVista(c, 'gx', 'PATALEA', 'Toca donde quieras y arrastra', play); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', [n, tot] = lv.nt || [0, 3]; g.v3?.pon(lv);
  if (solo) { const e = lv.gl?.[2] || 0, pr = lv.gl?.[4] ?? -1; if (e !== g.e && e === 2) vibrate(pr >= 0 ? [40, 30, 80] : 30); g.e = e; el.querySelector('#pqbt').classList.toggle('vac', e !== 0 || !!lv.os); estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡A pescar!' : lv.os ? '¡Se ha ido la luz!' : e === 6 ? '¡Lo tienes!' : tot - n === 1 ? 'Queda por pescar uno' : `Quedan por pescar ${tot - n}`, jug && (e === 6 || tot - n === 1) ? 's' : ''); return; }
  const y = (lv.gv || []).find((x) => x[0] === mine.id); if (!y) return; const [, vid, e, pt] = y, b = el.querySelector('#pqbt'); if (e === 2 && g.e !== 2) vibrate([160, 40, 90]); if (e === 1 && g.e !== 1) vibrate(40); if (g.e === 2 && e === 0) { sfx.good(); vibrate([30, 30, 60]); } g.e = e; b.classList.toggle('fan', jug && e !== 2); b.querySelector('.uncd')?.style.setProperty('--p', e === 2 ? pt : 0);
  estado(el, lv.ph === 'end' || !vid ? 'Mira la pantalla' : !jug ? '¡Preparados!' : e === 2 ? '¡PATALEA!' : e === 3 ? 'Vuelves en el próximo apagón' : lv.os ? '¡A oscuras! Cambia de sitio' : e === 1 ? '¡Corre, que baja!' : 'Si no te mueves, pareces un peluche', e === 2 || e === 1 ? 'mal' : lv.os ? 's' : '');
}
