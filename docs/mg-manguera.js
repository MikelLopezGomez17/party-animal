// La manguera (1 contra todos): de noche, en el campamento. Quien va solo está subido al depósito de agua del centro y apaga fuegos con la manguera; los demás llevan
// antorchas y quieren que todas las hogueras ardan a la vez. Al lado de una hoguera, con la antorcha encendida, el fuego va prendiendo, y con SOPLA prende antes (y se
// aviva si la están mojando). El agua apaga hogueras y antorchas y empuja a quien pilla: la antorcha se vuelve a encender en los braseros de los lados o en una
// hoguera que arda. El depósito se vacía y, si se gasta del todo, hay que esperar a que se llene un poco. Versión sorpresa «Noche de viento» (mg.vr = 1): las
// rachas tuercen el chorro.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, tube, cbox, motes, paint, skin, glowTex, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, fuera, separa, mandoCorre, estado } from './mgequipo.js';
import { lisa, disco, isla, figuras, nivel, leeMando, partido, camara, letreros, parpadea } from './mgisla.js';
import { decorado, cieloCoco, LUZ, PAL } from './decor.js';
import { hacia, sigue } from './mgmalo.js';
import { mandoDedo, vistaFija, VACIO, cinta, aro, r2, lee } from './mguno.js';
import { performance } from './reloj.js';

const HX = 7.4, Z0 = -3.9, Z1 = 3.9, TY = 1.5, TR = 1.3, TOPE = 60;   // medio ancho del claro, fondo y frente, altura y radio del depósito y segundos de partida
const HOG = { 3: [[-4.4, -2.3], [4.4, -2.3], [-4.4, 2.5], [4.4, 2.5]], 2: [[-4.4, -1.9], [4.4, -1.9], [0, 3.1]], 1: [[-4.3, -1.7], [4.3, 1.7]] }, BRA = [[-8.2, 0], [8.2, 0]];   // hogueras según cuántos las encienden, y los dos braseros
const GAS = { 1: 1.7, 2: 3.4, 3: 4 }, APA = { 1: 2.6, 2: 0.92, 3: 0.6 }, PRE = { 1: 1.23, 2: 2.1, 3: 2.5 }, LLE = { 1: 3.28, 2: 2.6, 3: 2.35 }, IN = { 1: 2.2, 2: 1.2, 3: 1.1 }, SOPLO = 0.1, RA = 1.35, RP = 1, CERCA = 1.6, VEL = 4.1, RESB = 0.6;   // segundos de agua, lo que tarda en llenarse, lo que tarda en apagarse un fuego y en prender, lo que suma cada soplido, a cuánto alcanza el agua (fuegos y personas), a cuánto hay que ponerse, lo que se corre, el resbalón y lo que no te mojan después
const VGIR = 5.6, VLEJ = 9;   // lo deprisa que gira el chorro y lo deprisa que se aleja o se acerca
const NJ = 60, NG = 24;   // bolas de agua del chorro y gotas que saltan donde cae
const dif = (a, b) => { const d = (a - b) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, VI = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), SOLO = mg.tm[0][0], NC = mg.tm[1].length, SOL = LUZ.noche, GASTA = GAS[NC] || 4, APAGA = APA[NC] || 0.62, PRENDE = PRE[NC] || 2.5, LLENA = LLE[NC] || 2.4, INV = IN[NC] || 1.1;
  stage.hora = 'noche'; S.background = new THREE.Color('#0b1440'); S.add(world); isla(world, clock, 13.4, 9, 4.6); cieloCoco(world, 'noche', { y: 13 });
  const hogs = (HOG[NC] || HOG[3]).map(([x, z], i) => ({ i, x, z, e: 0, fu: 0, pr: 0, hu: 0, k: 0 })), NF = hogs.length;
  { const W = 21, H = 13, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1680, 1040, (c, w, h) => {
    const px = (x) => ((x + W / 2) / W) * w, pz = (z) => ((z + H / 2) / H) * h, e = w / W; c.clearRect(0, 0, w, h);
    const mancha = (x, z, rx, rz, col, f = 0) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2, k = 1 + Math.sin(a * 5 + x + f) * 0.045 + Math.sin(a * 11 + z) * 0.022 + Math.sin(a * 23) * 0.01; c.lineTo(px(x + Math.cos(a) * rx * k), pz(z + Math.sin(a) * rz * k)); } c.fill(); };
    mancha(0, -0.2, 10.1, 6.1, '#76c25a'); mancha(0, -0.2, 9.7, 5.75, '#8ad468'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.35 + ((i * 29) % 60) / 100; mancha(Math.cos(a) * r * 8.6, Math.sin(a) * r * 5, 0.8 + (i % 4) * 0.22, 0.42 + (i % 3) * 0.12, i % 2 ? 'rgba(112,190,84,.55)' : 'rgba(168,232,128,.5)', i); }
    // Tierra pisada: alrededor del depósito, de las hogueras y de los braseros, y los caminos entre ellos
    const sitios = [[0, 0, 2.5, 2.2], ...hogs.map((q) => [q.x, q.z, 1.9, 1.7]), ...BRA.map(([x, z]) => [x * 0.96, z, 1.75, 1.45])], senda = (gr, col) => { c.strokeStyle = col; c.lineWidth = gr * e; c.lineCap = c.lineJoin = 'round'; for (const q of hogs) { c.beginPath(); c.moveTo(px(0), pz(0)); c.quadraticCurveTo(px(q.x * 0.6), pz(q.z * 0.35), px(q.x), pz(q.z)); const b = Math.sign(q.x) || 1; for (const s of q.x ? [b] : [-1, 1]) { c.moveTo(px(q.x), pz(q.z)); c.quadraticCurveTo(px(q.x + s * 2.4), pz(q.z * 0.9), px(s * 7.6), pz(0)); } c.stroke(); } };
    for (const [k, gr, col] of [[1.12, 1.75, '#cf9f63'], [1, 1.4, '#e6bd80'], [0.8, 0.9, '#efcc94']]) { senda(gr, col); sitios.forEach(([x, z, rx, rz], i) => mancha(x, z, rx * k, rz * k, col, i)); } for (const q of hogs) mancha(q.x, q.z, 1.12, 1.02, '#a97a4c');
    c.fillStyle = 'rgba(170,122,72,.5)'; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 1.5 + ((i * 37) % 60) / 60; c.beginPath(); c.ellipse(px(Math.cos(a) * r * 1.1), pz(Math.sin(a) * r), 5, 3, a, 0, 7); c.fill(); }
    c.strokeStyle = '#5fae48'; c.lineWidth = 3; for (let i = 0; i < 150; i++) { const a = i * 2.399, r = 0.5 + ((i * 41) % 50) / 100, x = Math.cos(a) * r * 9.6, z = Math.sin(a) * r * 5.6; if (sitios.some(([u, v, rx, rz]) => ((x - u) / rx) ** 2 + ((z - v) / rz) ** 2 < 1.5)) continue; c.beginPath(); c.moveTo(px(x) - 6, pz(z) - 8); c.lineTo(px(x), pz(z)); c.lineTo(px(x) + 6, pz(z) - 8); c.stroke(); }
  }), { transparent: true })); m.position.y = 0.012; world.add(m); }
  // ---------- El campamento: tiendas, troncos para sentarse, mochilas y la selva alrededor ----------
  { const d = decorado(SOL, 47), { B } = d;
    const tienda = (x, z, ry, s, col, col2, luz) => { const p = new THREE.ConeGeometry(1.5 * s, 1.9 * s, 4, 1).rotateY(Math.PI / 4), c = Math.cos(ry), q = Math.sin(ry), at = (u, y, v) => [x + u * c + v * q, y, z - u * q + v * c]; B.add(p, col, [x, 0.95 * s, z], 1, [0, ry, 0], { low: col2 }).add(cinta([[[-0.5 * s, 0.02, 1.1 * s], [0, 1.24 * s, 0.4 * s]], [[0.5 * s, 0.02, 1.1 * s], [0, 1.24 * s, 0.4 * s]]]), luz ? '#ffd98a' : '#352650', [x, 0, z], 1, [0, ry, 0], luz ? { glow: 1 } : {}).add(D.cyl, '#8a5a32', [x, 1.98 * s, z], [0.05, 0.36, 0.05]).add(D.ball, '#ffd23f', [x, 2.2 * s, z], 0.1); for (const a of [-1, 1]) B.add(D.cyl, '#8a5a32', at(a * 1.35 * s, 0.1, 1.3 * s), [0.05, 0.3, 0.05]); };
    tienda(-7.4, -6.2, 0.35, 1.5, '#ff7a59', '#c94a36', 1); tienda(-3.3, -7, 0.12, 1.35, '#ffc93d', '#d08f1e'); tienda(3.4, -7, -0.12, 1.35, '#49c5e8', '#2487b0', 1); tienda(7.5, -6.2, -0.35, 1.5, '#7ddc6a', '#3f9a48');
    for (const s of [-1, 1]) { d.tronco(s * 6.1, 5.6, s * 0.12, 2.2).tronco(s * 2.4, 5.9, -s * 0.06, 2).tronco(s * 9.6, 2.9, s * 1.35, 1.9).farol(s * 5.5, -5.3, s > 0 ? Math.PI : 0, 0, 0.9).antorcha(s * 8.8, 3.9, 1.5).antorcha(s * 8.8, -3.7, 1.5).hoguera(s * 8.2, 0, 0.62).palmera(s * 11.2, -5.4, 5, 1.2, s > 0 ? 0.3 : 2.8, 1.25).palmera(s * 11.4, 3.2, 4.3, 1, s > 0 ? 0.5 : 2.6, 1.1).arbol(s * 10.4, -7.6, 1.2).mata(s * 10.4, -1.9, 0.8, 0, 2).helecho(s * 10.2, 1.4, 0.8).flores(s * 9.4, 5.2, 0.8, 6).seta(s * 7.9, 6.6, 0.6).barril(s * 5.4, -6.6, 0.8);
      B.add(cbox(0.62, 0.72, 0.42, 0.14), s > 0 ? '#ff5f8f' : '#3f8cff', [s * 1.2, 0.36, -6.1], 1, [0, s * 0.3, 0], { low: s > 0 ? '#b83a64' : '#2a5fb8' }).add(cbox(0.44, 0.3, 0.16, 0.06), s > 0 ? '#ffb3cb' : '#a9ccff', [s * 1.2, 0.3, -5.84], 1, [0, s * 0.3, 0]); }
    d.roca(-12, 6.4, 1).roca(12, 6.6, 0.9).mata(0, 6.5, 0.8, 0, 2).mata(-4.3, 6.4, 0.7, 0, 2).mata(4.3, 6.4, 0.7, 0, 2).hierba(-1.6, 6.1, 1).hierba(1.7, 6.2, 1).flores(-8.4, 6, 0.8, 7).helecho(8.2, 6, 0.8).hierba(-6.2, -4.7, 0.9).hierba(6.2, -4.7, 0.9).flores(0, -5.4, 0.9, 7).prado(-10.6, -1, 1.8, 4.6).prado(10.6, -1, 1.8, 4.6).prado(0, 6.7, 9, 1.5).banderines([-9.3, 2.7, -6.9], [0, 3.2, -8.2], 0.5, 13).banderines([0, 3.2, -8.2], [9.3, 2.7, -6.9], 0.5, 13).horizonte(-40, 1, -0.4); d.mete(world, clock); }
  // ---------- El depósito, con el agua a la vista, y la manguera ----------
  const agua = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 1, 20).translate(0, 0.5, 0), lisa('#38b6ff'));
  { const B = bag(SOL), g = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B.add(D.ball, i % 2 ? PAL.roca : '#a9adc4', [Math.cos(a) * 1.14, 0.14, Math.sin(a) * 1.14], [0.3, 0.22, 0.3], null, { low: PAL.rocaBaja }); } for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; B.add(cbox(0.2, 1.24, 0.2, 0.05), '#9a5f34', [Math.cos(a) * 1.02, 0.72, Math.sin(a) * 1.02], 1, [0, -a, 0], { low: '#6b3d20' }); }
    B.add(turned([[0, 0], [1.02, 0], [1.06, 0.1], [0.98, 0.16], [0, 0.16]], 20), '#a96c3c', [0, 0.12, 0]).add(turned([[0, 0], [1.2, 0], [1.24, 0.08], [1.2, 0.2], [0, 0.2]], 20), '#c98a4e', [0, TY - 0.2, 0], 1, null, { low: '#8a5a32' }); for (const y of [0.34, 1.2]) B.add(new THREE.TorusGeometry(1.0, 0.045, 6, 26).rotateX(Math.PI / 2), '#ffcf4a', [0, y, 0]);
    for (let i = 0; i < 3; i++) B.add(new THREE.TorusGeometry(0.36 - i * 0.03, 0.075, 6, 18).rotateX(Math.PI / 2), '#ff4d5e', [1.62, 0.09 + i * 0.13, 0.75], 1, null, { low: '#b82a40' }); B.add(tube([[1.62, 0.4, 0.42], [1.25, 0.75, 0.3], [1.16, 1.3, 0.1], [0.8, TY + 0.05, -0.1]], 0.075, 14, 7), '#ff4d5e'); g.add(B.mesh({ ink: 0.0032 }));
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.02, 22, 1, true), lisa('#d8f6ff', 0.26)); v.position.y = 0.78; v.renderOrder = 2; agua.position.y = 0.28; g.add(agua, v); world.add(g); }
  const boq = new THREE.Group(); { const B = bag(SOL); B.add(tube([[0, 0, 0.1], [0, -0.05, -0.3], [0.16, -0.35, -0.55], [0.1, -0.8, -0.35]], 0.085, 14, 7), '#ff4d5e', [0, 0, 0], 1, null, { low: '#b82a40' }).add(turned([[0, 0], [0.12, 0], [0.13, 0.22], [0.09, 0.46], [0.13, 0.5], [0.13, 0.58], [0.05, 0.58]], 12).rotateX(Math.PI / 2), '#ffcf4a', [0, 0, 0.06], 1, null, { low: '#c98a1e' }); boq.add(B.mesh({ ink: 0.0032 })); world.add(boq); }
  // Chorro y salpicaduras: bolas que corren por la curva
  const nIn = (mat, n) => { const m = new THREE.InstancedMesh(D.dot, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(m); return m; }, cho = nIn(lisa('#79d6ff', 0.9), NJ + NG), bla = nIn(lisa('#ffffff'), NJ), MA = new THREE.Matrix4(), CERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const charco = new THREE.Mesh(disco, lisa('#c9f2ff', 0.5)), chAro = new THREE.Mesh(aro(0.84, 1), lisa('#ffffff', 0.85)); charco.position.y = 0.05; chAro.position.y = 0.055; world.add(charco, chAro);
  // Hogueras: piedras y troncos fijos; las llamas, el resplandor, el humo y el aro que se llena mientras prende
  const halo = glowTex(), brillo = (c, o) => { const m = lisa(c, 0.99); m.map = halo; m.blending = THREE.AdditiveBlending; m.depthWrite = false; m.opacity = o; return m; }, llamaG = (() => { const B = bag({ ...SOL, k: (SOL.k || 0.78) + 0.12 }); for (const [x, z, k, y] of [[0, 0, 1, 0], [0.3, 0.1, 0.66, 0], [-0.3, 0.06, 0.7, 0], [0.04, 0.3, 0.55, 0], [0, -0.26, 0.6, 0]]) for (const [r, c, h] of [[0.36, '#ff8a1a', 1.5], [0.29, '#ffbe2e', 1.12], [0.19, '#fff3a0', 0.74]]) B.add(D.cone, c, [x, y + h * 0.44 * k, z + (0.36 - r) * 1.7 * k], [r * k, h * k, r * k], null, { glow: 1, sw: (v) => Math.max(0, v.y + 0.4) * 0.5 }); return B.mesh({ two: true, sway: clock, amp: 0.1 }); })();
  { const B = bag(SOL); for (const q of hogs) { for (let i = 0; i < 10; i++) { const a = i * 0.628; B.add(D.ball, i % 2 ? PAL.roca : '#a9adc4', [q.x + Math.cos(a) * 0.82, 0.12, q.z + Math.sin(a) * 0.82], [0.22, 0.17, 0.2], [0, a, 0], { low: PAL.rocaBaja }); } for (let i = 0; i < 6; i++) { const a = i * 1.047; B.add(D.cyl, PAL.corteza, [q.x + Math.cos(a) * 0.26, 0.36, q.z + Math.sin(a) * 0.26], [0.1, 0.92, 0.1], [Math.sin(a) * -0.72, 0, Math.cos(a) * 0.72], { low: '#4a2f1e' }); } } world.add(B.mesh({ ink: 0.003 })); }
  for (const q of hogs) {
    q.f = q.i ? llamaG.clone() : llamaG; q.f.matrixAutoUpdate = true; q.f.position.set(q.x, 0.22, q.z); world.add(q.f);
    q.sb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), brillo('#ff9a3a', 0.6)); q.sb.position.set(q.x, 0.06, q.z); q.sb.renderOrder = 1; q.ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffa040', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 })); q.ha.position.set(q.x, 0.95, q.z); world.add(q.sb, q.ha);
    const g = new THREE.RingGeometry(1.12, 1.36, 60, 1).rotateX(-Math.PI / 2); q.ar = new THREE.Mesh(g, lisa('#ffd23f')); q.af = new THREE.Mesh(aro(1.08, 1.4), lisa('#1d1b3a', 0.55)); q.ar.position.set(q.x, 0.075, q.z); q.af.position.set(q.x, 0.07, q.z); world.add(q.ar, q.af);
    q.hm = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(D.dot, lisa('#dfe4f5', 0.6)); m.visible = false; world.add(m); return m; });
  }
  world.add(motes(clock, { n: 26, box: [-8.6, 8.6, 0.3, 4.6, -5, 5], vel: [0.12, 0.5, 0], cols: ['#ffb45a', '#ffe08a', '#ff8f4a'], alpha: 0.8 }));
  const hojas = VI ? Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(D.dot, lisa(['#9be36b', '#ffd76a', '#ff9a5a'][i % 3])); m.scale.set(0.16, 0.03, 0.08); world.add(m); return { m, x: rand(-9, 9), y: rand(0.5, 3), z: rand(-5, 5) }; }) : [];
  // Quien dispara ve en su móvil un aro donde tiene el dedo
  const mira = new THREE.Mesh(aro(0.86, 1), lisa('#ffd23f', 0.95)); mira.material.depthTest = false; mira.renderOrder = 6; mira.position.y = 0.08; mira.visible = false; world.add(mira);
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe);
  const T = { x: 0, z: 3, f: 0, a: 0, r: 3, lx: 0, lz: 3, agua: 1, vac: 0, ch: 0, co: 0, wx: 0, wz: 0, vx: 0, vz: 0, vt: 3, ob: null, esp: 0, sn: 0 }; let finT = 0;
  // La antorcha va en la mano: gira con el brazo
  { const B = bag(SOL), F = bag(SOL); B.add(D.cyl, '#c98a4e', [0, 0.1, 0], [0.055, 0.8, 0.055], null, { low: '#7a4a2c' }).add(turned([[0, 0], [0.08, 0], [0.16, 0.18], [0, 0.18]], 9), '#6b3d20', [0, 0.44, 0]); const p = B.mesh({ ink: 0.0032 }); for (const [r, c, h] of [[0.17, '#ff7a1a', 0.56], [0.12, '#ffb52a', 0.42], [0.07, '#fff3a0', 0.27]]) F.add(D.cone, c, [0, 0.6 + h * 0.42, (0.17 - r) * 0.8], [r, h, r], null, { glow: 1 }); const f = F.mesh();
    cor.forEach((r, i) => { const g = new THREE.Group(), fl = f.clone(), ha = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: '#ffa040', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 })); fl.matrixAutoUpdate = true; ha.scale.setScalar(1.7); ha.position.set(0, 0.85, 0.1); g.add(i ? p.clone() : p, fl, ha); g.position.set(0, -0.44, 0.02); g.scale.setScalar(1.25); r.u.arms[1].add(g); Object.assign(r, { ant: g, afl: fl, aha: ha, luz: new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), brillo('#ff9a3a', 0.42)) }); r.luz.position.y = 0.05; world.add(r.luz); }); }
  camara(stage, 1.62, 13, 12.4, [0, 0, -0.75], 1, 1.9);
  const arden = () => hogs.filter((q) => q.e).length, todas = () => arden() >= NF;
  const J = {
    id: 'manguera', world, rig, T: TOPE, clock, ms: 80, titulo: VI ? '¡Noche de viento!' : 'La manguera', sub: NC > 1 ? `Que ardan las ${NF} hogueras a la vez` : `${cor[0].p.nm}, que ardan las ${NF} hogueras a la vez`, ayuda: 'Acercaos a una hoguera con la antorcha y soplad para que prenda', ya: '¡Fuego!',
    prepara() {
      Object.assign(T, { x: 0, z: 3, f: 0, a: 0, r: 3, lx: 0, lz: 3, agua: 1, vac: 0, ch: 0, co: 0, wx: 0, wz: 0, vx: 0, vz: 0, vt: 2.4, ob: null, esp: 0.8 }); finT = 0; hogs.forEach((q) => Object.assign(q, { e: 0, fu: 0, pr: 0, hu: 0 }));
      cor.forEach((r, i) => { const s = NC === 3 ? [-1, 1, 1][i] : i ? 1 : -1; Object.assign(r, { x: s * 6.6, z: NC === 3 && i ? (i === 1 ? -1 : 1) : 0, y: 0, vx: 0, vz: 0, ix: 0, iz: 0, an: 1, mo: 0, inv: 0, en: 0, sop: 0, sd: 0, want: -1, nt: 0, ob: null, wd: [0, 0], sb: 0, mira: s > 0 ? -Math.PI / 2 : Math.PI / 2, cae: 0 }); r.a.rotation.set(0, r.mira, 0); parpadea(r, false); });
    },
    marca: () => [`<span class="pqen"><i style="width:${Math.round(T.agua * 20) * 5}%;background:${T.vac ? '#ff5f6e' : 'linear-gradient(90deg,#2f9bff,#8fe0ff)'}"></i></span>`, `${arden()}/${NF}`], lider: () => [], acaba: () => todas(), valor: (id) => { const v = todas(); return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; },
    vivo: () => ({ mq: cor.map((r) => [r.p.id, r.an, r.mo > 0 ? 1 : 0, r.jto ?? -1]), nt: [arden(), NF], ag: [Math.round(T.agua * 100), T.vac], ...(jefe.p.bot && !info.dedo ? {} : { mc: cor.map((r) => [r2(r.x), r2(r.z), r.sop > 0 ? 1 : 0]), mh: hogs.map((q) => [q.e, Math.round(q.fu * 100), Math.round(q.pr * 100)]), mt: [Math.round(T.a * 100), r2(T.r), T.f && !T.vac ? 1 : 0, r2(T.wx), r2(T.wz)] }) }),
    final: () => (todas() ? { big: NC > 1 ? '¡Arden todas!' : `¡${cor[0].p.nm} gana!`, sub: NC > 1 ? 'Hoy se cena caliente' : 'Arden todas las hogueras' } : { big: `¡${jefe.p.nm} gana!`, sub: arden() ? `Solo ardían ${arden()} de ${NF}`.replace(/^Solo ardían 1 de/, 'Solo ardía 1 de') : 'No arde ninguna hoguera' }), sim, pinta,
    cierre: async () => { const t0 = performance.now(); while (stage.alive && performance.now() - t0 < (todas() ? 1500 : 500)) await new Promise((r) => requestAnimationFrame(r)); },
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'mq') return; if (r !== jefe) return leeMando(r, mi); T.x = clamp(Number(mi.x) || 0, -HX - 1, HX + 1); T.z = clamp(Number(mi.z) || 0, Z0 - 0.6, Z1 + 0.6); T.f = mi.f ? 1 : 0; };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } if (r === jefe) T.f = 0; };
  // ---------- El chorro ----------
  const sale = () => !!T.f && !T.vac, moja = () => sale() && T.ch >= 1;
  function chorro(dt) {
    const x = T.x, z = T.z, a = Math.hypot(x, z) < 0.3 ? T.a : Math.atan2(x, z), R = clamp(Math.hypot(x, z), TR + 0.7, 9.5), d = dif(a, T.a); T.a += clamp(d, -VGIR * dt, VGIR * dt); T.r += clamp(R - T.r, -VLEJ * dt, VLEJ * dt); T.lx = Math.sin(T.a) * T.r + T.wx; T.lz = Math.cos(T.a) * T.r + T.wz;
    if (sale()) { T.ch = Math.min(1, T.ch + dt / 0.24); T.co = 0; if ((T.sn -= dt) <= 0) { T.sn = 0.13; hiss(0.2, 0.05, 'bandpass', 1500, 0, 1100); } } else if (T.ch > 0) { T.co += dt / 0.24; if (T.co >= 1) T.ch = T.co = 0; }
  }
  function mojado(r) { const a = Math.atan2(r.x, r.z); r.mo = RESB; r.inv = RESB + INV; r.vx = Math.sin(a) * 5.6; r.vz = Math.cos(a) * 4.4; r.en = 0; if (r.an) { r.an = 0; hiss(0.4, 0.16, 'highpass', 3200, 0, 6500); } sfx.splash(); splat(r.x, 0.9, r.z, '#bfeeff', 14, 1); let3.pon('¡Chof!', r.x, 2.3, r.z, '#8fe0ff'); J.envia?.(true); }
  const prende = (q) => { q.e = 1; q.fu = 1; q.pr = 0; hiss(0.5, 0.2, 'bandpass', 420, 0, 1500); [392, 523, 659].forEach((f, i) => tone(f + arden() * 30, 0.13, 'triangle', 0.13, i * 0.06)); splat(q.x, 0.6, q.z, '#ffb52a', 12, 1); let3.pon(`${arden()}/${NF}`, q.x, 2.7, q.z, '#ffd23f', 1.15); J.envia?.(true); };
  const apaga = (q) => { q.e = 0; q.fu = 0; q.pr = 0; q.hu = 1; hiss(0.7, 0.24, 'highpass', 2600, 0, 6500); splat(q.x, 0.4, q.z, '#cfe9ff', 10, 0.8); let3.pon('¡Apagada!', q.x, 2.4, q.z, '#8fe0ff'); J.envia?.(true); };
  // ---------- Bots ----------
  function apunta(dt) {
    const L = info.dedo ? 1 : lv(jefe.p), n = arden(); T.esp -= dt;
    if (T.esp <= 0) {
      T.esp = [0.5, 0.3, 0.17][L] * rand(0.7, 1.4); let m = null, mv = 0.9; const pru = (o, x, z, v) => { v -= Math.abs(dif(Math.atan2(x, z), T.a)) * 0.35 - (T.ob === o ? 0.35 : 0); if (v > mv) { mv = v; m = o; } };
      for (const q of hogs) { if (q.e) pru(q, q.x, q.z, 2.1 + (n >= NF - 1 ? 1.4 : 0) + (1 - q.fu) * 0.8); else if (q.pr > 0.12) pru(q, q.x, q.z, 1.3 + q.pr * 1.5 + (n >= NF - 1 ? 1.7 : 0)); }
      for (const r of cor) if (r.an && r.inv <= 0.15) pru(r, r.x, r.z, 1.15 + (hogs.some((q) => !q.e && Math.hypot(q.x - r.x, q.z - r.z) < 2.4) ? 0.8 : 0) + rand(0, 0.5));
      const e = [0.95, 0.5, 0.2][L]; T.ob = m; T.ex = rand(-e, e); T.ez = rand(-e, e);
    }
    const o = T.ob; if (!o || T.vac || (!T.f && T.agua < 0.3)) { T.f = 0; info.dedo?.pon(SOLO, '#unm', 0); return; }
    const k = [0.2, 0.6, 0.92][L], x = o.x + (o.vx || 0) * 0.2 * k + T.ex - T.wx * k, z = o.z + (o.vz || 0) * 0.2 * k + T.ez - T.wz * k; T.x = clamp(x, -HX - 0.8, HX + 0.8); T.z = clamp(z, Z0 - 0.5, Z1 + 0.5); T.f = Math.abs(dif(Math.atan2(T.x, T.z), T.a)) < 0.5 ? 1 : 0; info.dedo?.mapa(SOLO, '#unm', T.x, T.z);
  }
  function corre(r, dt) {
    const L = lv(r.p); r.nt -= dt; const h = r.ob, junto = h && Math.hypot(h.x - r.x, h.z - r.z) < CERCA;
    if (r.nt <= 0) {
      r.nt = [0.42, 0.25, 0.14][L] * rand(0.7, 1.3); let m = null, mv = 1e9; const pide = (o, v) => { if (v < mv) { mv = v; m = o; } }, lej = (o) => Math.hypot(o.x - r.x, o.z - r.z);
      if (!r.an) { for (const [x, z] of BRA) pide({ x, z, b: 1 }, Math.hypot(x - r.x, z - r.z)); for (const q of hogs) if (q.e) pide(q, lej(q) + (Math.hypot(T.lx - q.x, T.lz - q.z) < 2 && sale() ? 3 : 0)); }
      else for (const q of hogs) if (!q.e) pide(q, lej(q) - q.pr * 2.5 + (cor.some((o) => o !== r && o.an && o.ob === q) ? 3.2 : 0) + (L && sale() && Math.hypot(T.lx - q.x, T.lz - q.z) < 1.8 ? 2.2 : 0));
      r.ob = m; let dx = 0, dz = 0; if (m) { const f = Math.hypot(m.x, m.z) || 1, k = m.b ? -0.9 : 1.2, ox = m.x + (m.x / f) * k, oz = m.z + (m.z / f) * k * 0.7, d0 = lej(m); if (d0 > (m.b ? 1.3 : 1.38)) { dx = ox - r.x; dz = oz - r.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; for (const [x, z, q] of [[0, 0, TR + 0.5], ...hogs.filter((o) => o !== m).map((o) => [o.x, o.z, 1.15])]) { const ax = x - r.x, az = z - r.z, al = ax * dx + az * dz, la = ax * dz - az * dx; if (al > 0 && al < 2.6 && Math.abs(la) < q) { const s = la > 0 ? -1 : 1, w = 1.3 * (1 - al / 3.4); dx += dz * s * w; dz -= dx * s * w * 0.4; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; } } } }
      // El chorro se acerca: a un lado
      if (sale() && r.inv <= 0 && r.mo <= 0) { const ax = r.x - T.lx, az = r.z - T.lz, d = Math.hypot(ax, az); if (d < 1.9 && Math.random() < [0.2, 0.5, 0.8][L]) { const k = d || 1; dx = ax / k + (Math.random() - 0.5) * 0.5; dz = az / k + (Math.random() - 0.5) * 0.5; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n; r.nt = 0.3; } } r.wd = [dx, dz];
    }
    r.ix = r.wd[0]; r.iz = r.wd[1]; if (r.an && junto && !h.b && (r.sb -= dt) <= 0) { r.sb = 1 / ([1.4, 2.8, 4.4][L] * rand(0.75, 1.25)); r.want = performance.now(); }
  }
  // ---------- En el móvil de quien lleva la manguera ----------
  if (ESP) {
    const Z = 0.095; ESP.apunta = (x, z, f) => { T.x = x; T.z = z; T.fd = f; };
    J.recibe = (l) => {
      (l.mq || []).forEach(([, an, mo], i) => { const r = cor[i], q = l.mc?.[i]; if (!r || !q) return; hacia(r, lee(q[0]), lee(q[1]), 0, Z); if (mo && !(r.mo > 0)) { splat(r.x, 0.9, r.z, '#bfeeff', 12, 1); let3.pon('¡Chof!', r.x, 2.3, r.z, '#8fe0ff'); vibrate([30, 30, 60]); } r.mo = mo ? 0.4 : 0; r.an = an; if (q[2]) r.sop = 0.2; });
      (l.mh || []).forEach(([e, fu, pr], i) => { const q = hogs[i]; if (!q) return; if (q.e && !e) { q.hu = 1; let3.pon('¡Apagada!', q.x, 2.4, q.z, '#8fe0ff'); } if (!q.e && e) splat(q.x, 0.6, q.z, '#ffb52a', 10, 1); Object.assign(q, { e, fu: fu / 100, pr: pr / 100 }); });
      if (l.ag) { T.agua = l.ag[0] / 100; T.vac = l.ag[1]; } if (l.mt) { T.ta = l.mt[0] / 100; T.tr = lee(l.mt[1]); T.f = l.mt[2]; T.wx = lee(l.mt[3]); T.wz = lee(l.mt[4]); }
    };
    J.sigue = (dt) => { for (const r of cor) { sigue(r, dt); r.mo = Math.max(0, r.mo - dt * 0.2); r.sop = Math.max(0, r.sop - dt); } const k = 1 - Math.exp(-dt * 14); T.a += dif(T.ta || 0, T.a) * k; T.r += ((T.tr || 3) - T.r) * k; T.lx = Math.sin(T.a) * T.r + T.wx; T.lz = Math.cos(T.a) * T.r + T.wz; if (sale()) { T.ch = Math.min(1, T.ch + dt / 0.24); T.co = 0; } else if (T.ch > 0) { T.co += dt / 0.24; if (T.co >= 1) T.ch = T.co = 0; } };
    const pre = J.prepara; J.prepara = () => { pre(); cor.forEach((r) => { r.e1 = null; }); }; vistaFija(stage, [[-HX - 0.6, 0, Z0], [HX + 0.6, 0, Z0], [-HX - 0.4, 0, Z1 + 0.5], [HX + 0.4, 0, Z1 + 0.5], [0, 3, -0.4]], 46, VACIO);
  }
  // ---------- Lo que pasa ----------
  function sim(dt, t) {
    if (VI) { T.vt -= dt; if (T.vt <= 0) { T.vt = rand(4.5, 7); const a = (Math.random() < 0.5 ? 0 : Math.PI) + rand(-0.6, 0.6), f = rand(1.3, 2.2) * (NC > 2 ? 1 : 0.6); T.vx = Math.cos(a) * f; T.vz = Math.sin(a) * f; (sfx.gust || sfx.whoosh)(); } const k = 1 - Math.exp(-dt * 1.7); T.wx += (T.vx - T.wx) * k; T.wz += (T.vz - T.wz) * k; }
    if (jefe.p.bot) apunta(dt); if (sale()) { T.agua -= dt / GASTA; if (T.agua <= 0) { T.agua = 0; T.vac = 1; sfx.error?.(); J.envia?.(true); } } else { T.agua = Math.min(1, T.agua + dt / (LLENA * (0.8 + 0.55 * Math.min(1, t / TOPE)))); if (T.vac && T.agua >= 0.4) { T.vac = 0; J.envia?.(true); } } chorro(dt);
    for (const q of hogs) {
      q.hu = Math.max(0, q.hu - dt * 0.4); const m = moja() && Math.hypot(T.lx - q.x, T.lz - q.z) < RA, n = m ? 0 : cor.filter((r) => r.an && r.mo <= 0 && Math.hypot(r.x - q.x, r.z - q.z) < CERCA).length;
      if (q.e) { if (m) { q.fu -= dt / APAGA; if (q.fu <= 0) apaga(q); } else q.fu = Math.min(1, q.fu + dt * 0.25); } else { q.pr = Math.max(0, q.pr + (m ? -dt * 1.8 : n ? (dt * n) / PRENDE : -dt * 0.2)); if (q.pr >= 1) prende(q); }
    }
    for (const r of cor) {
      for (const k of ['mo', 'inv', 'sop', 'sd']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot) corre(r, dt); const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h);
      if (r.want > 0 && performance.now() - r.want < 200 && r.sd <= 0 && r.mo <= 0) { r.want = -1; r.sd = 0.12; r.sop = 0.2; hiss(0.12, 0.05, 'bandpass', 900, 0, 500); const q = hogs.filter((o) => Math.hypot(o.x - r.x, o.z - r.z) < CERCA + 0.1)[0]; if (q) { r.mira = Math.atan2(q.x - r.x, q.z - r.z); if (q.e) q.fu = Math.min(1, q.fu + 0.1); else if (r.an && !(moja() && Math.hypot(T.lx - q.x, T.lz - q.z) < RA)) { q.pr += SOPLO; splat(q.x, 0.5, q.z, '#ffd76a', 2, 0.6); } } }
      const v = r.mo > 0 ? 0 : VEL, ac = 1 - Math.exp(-dt * (r.mo > 0 ? 4 : 12)); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * ac; r.x += r.vx * dt; r.z += r.vz * dt; fuera(r, 0, 0, TR + 0.35); for (const q of hogs) fuera(r, q.x, q.z, 1.12); r.x = clamp(r.x, -HX, HX); r.z = clamp(r.z, Z0, Z1);
      r.jto = hogs.findIndex((q) => Math.hypot(q.x - r.x, q.z - r.z) < CERCA); if (moja() && r.inv <= 0 && Math.hypot(r.x - T.lx, r.z - T.lz) < RP) mojado(r); if (r.mo > 0) continue;
      if (!r.an) { if (BRA.some(([x, z]) => Math.hypot(x - r.x, z - r.z) < 1.65) || hogs.some((q) => q.e && Math.hypot(q.x - r.x, q.z - r.z) < CERCA)) { r.en += dt / 0.3; if (r.en >= 1) { r.an = 1; r.en = 0; r.nt = 0; tone(660, 0.1, 'triangle', 0.12); hiss(0.25, 0.1, 'bandpass', 500, 0, 1300); J.envia?.(true); } } else r.en = 0; }
    }
    separa(cor.filter((r) => r.mo <= 0), 0.38);
  }
  // ---------- Dibujo ----------
  const P0 = new THREE.Vector3(), pos = (k, v) => { const alt = 0.45 + T.r * 0.09; v.set(lerp(P0.x, T.lx - T.wx * (1 - k * k), k), lerp(P0.y, 0.08, k) + 4 * alt * k * (1 - k), lerp(P0.z, T.lz - T.wz * (1 - k * k), k)); return v; }, V = new THREE.Vector3(), HZ = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', gana = fin && todas(); if (gana) finT += dt; agua.scale.y = Math.max(0.03, T.agua); agua.material.color.set(T.vac ? '#ff7a8a' : '#38b6ff');
    // Quien lleva la manguera, siempre de cara a donde apunta
    { const r = jefe, u = r.u, s = T.ch > 0 ? Math.sin(t * 46) * 0.012 : 0; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.sh.visible = false; r.a.position.set(0, TY, 0); r.a.rotation.y = r.gana ? giro(r.a.rotation.y, 0, dt * 8) : T.a; if (!r.gana) { u.arms[0].rotation.set(-1.3 + s * 4, 0, -0.42); u.arms[1].rotation.set(-1.3 - s * 4, 0, 0.42); } boq.visible = !r.gana; boq.position.set(Math.sin(T.a) * 0.62, TY + 0.66 + s, Math.cos(T.a) * 0.62); boq.rotation.set(0, T.a, 0); boq.rotation.order = 'YXZ'; boq.rotation.x = -0.22; P0.set(Math.sin(T.a) * 1.2, TY + 0.8, Math.cos(T.a) * 1.2); }
    const on = T.ch > 0, cae = on && T.ch >= 1; for (let i = 0; i < NJ; i++) { const k = (i / NJ + t * 1.7) % 1; if (!on || k > T.ch || k < T.co) { cho.setMatrixAt(i, CERO); bla.setMatrixAt(i, CERO); continue; } const w = 0.15 + 0.15 * k + Math.sin(i * 3.1 + t * 20) * 0.02; pos(k, V); cho.setMatrixAt(i, MA.makeScale(w, w, w).setPosition(V)); bla.setMatrixAt(i, MA.makeScale(w * 0.5, w * 0.5, w * 0.5).setPosition(V.x, V.y + w * 0.62, V.z + w * 0.42)); }
    for (let j = 0; j < NG; j++) { const q = t * 2.3 + j / NG, k = q % 1, n = Math.floor(q) * 31 + j, a = HZ(n) * 6.28, d = 0.25 + HZ(n + 7) * 0.95; if (!cae) cho.setMatrixAt(NJ + j, CERO); else { const w = 0.15 * (1 - k * 0.6); cho.setMatrixAt(NJ + j, MA.makeScale(w, w, w).setPosition(T.lx + Math.cos(a) * d * k, 0.1 + Math.sin(k * Math.PI) * (0.4 + HZ(n + 3) * 0.7), T.lz + Math.sin(a) * d * k)); } } cho.instanceMatrix.needsUpdate = bla.instanceMatrix.needsUpdate = true;
    charco.visible = chAro.visible = cae; if (cae) { const k = 0.82 + Math.sin(t * 17) * 0.06; charco.position.set(T.lx, 0.05, T.lz); charco.scale.setScalar(k); chAro.position.set(T.lx, 0.055, T.lz); chAro.scale.setScalar(k * (0.8 + ((t * 3) % 1) * 0.45)); }
    mira.visible = !!(ESP && J.E.go && T.fd); if (mira.visible) { mira.position.set(T.x, 0.08, T.z); mira.scale.setScalar(0.75 + Math.sin(t * 8) * 0.04); }
    for (const q of hogs) {
      const o = gana ? 1.35 + Math.sin(t * 5 + q.i) * 0.12 : q.e ? 0.5 + 0.5 * q.fu : q.pr > 0.02 ? 0.12 + 0.26 * q.pr : 0; q.k = lerp(q.k, o, 1 - Math.exp(-dt * 9)); const k = q.k, b = 1 + Math.sin(t * 13 + q.i * 2) * 0.07 + Math.sin(t * 7.3 + q.i) * 0.05; q.f.visible = k > 0.03; q.f.scale.set(k * (1.06 - (b - 1) * 0.6), k * b, k); q.f.rotation.set(T.wz * 0.12, 0, -T.wx * 0.12); q.sb.visible = q.ha.visible = k > 0.03; q.sb.scale.set(7.4 * k * b, 1, 7.4 * k * b); q.sb.material.opacity = 0.7 * Math.min(1, k); q.ha.scale.setScalar(4 * k * b); q.ha.material.opacity = 0.2 * Math.min(1, k);
      const p = q.e ? 0 : clamp(q.pr, 0, 1); q.ar.visible = q.af.visible = p > 0.01; q.ar.geometry.setDrawRange(0, 6 * Math.round(60 * p)); q.hm.forEach((m, i) => { const h = (q.hu * 1.6 + i / 4) % 1; m.visible = q.hu > 0.02; if (m.visible) { const e = 1 - h; m.position.set(q.x + Math.sin(e * 5 + i * 2) * 0.2 + T.wx * e * 0.4, 0.5 + e * 2.1, q.z); m.scale.setScalar(0.2 + e * 0.26); m.material.opacity = 0.55 * (1 - e) * Math.min(1, q.hu * 3); } });
    }
    for (const h of hojas) { h.x += (T.wx * 3.4 + 0.1) * dt; h.z += T.wz * 3.4 * dt; if (Math.abs(h.x) > 10) h.x = -Math.sign(h.x) * 9.8; if (Math.abs(h.z) > 5.6) h.z = -Math.sign(h.z) * 5.4; h.m.position.set(h.x, h.y + Math.sin(t * 2.4 + h.x) * 0.35, h.z); h.m.rotation.set(t * 3 + h.y, t * 2, h.x); }
    cor.forEach((r) => {
      const u = r.u, v = Math.hypot(r.vx, r.vz), mo = r.mo > 0; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(r.x, 0, r.z); r.sh.position.set(r.x, 0.03, r.z); r.star.visible = false; if (v > 0.35 && !mo && r.sop <= 0) r.mira = Math.atan2(r.vx, r.vz); r.a.rotation.y = giro(r.a.rotation.y, fin ? 0 : r.mira, dt * 12); r.cae = lerp(r.cae, mo ? 1 : 0, 1 - Math.exp(-dt * 11)); r.a.rotation.x = -r.cae * 1.3; r.a.position.y = r.cae * 0.16; if (!mo) trot(r, u, dt, v, false);
      if (r.sop > 0) { const k = Math.sin((r.sop / 0.2) * Math.PI); u.head.scale.setScalar(1 + k * 0.1); r.a.rotation.x += k * 0.16; } else u.head.scale.setScalar(1);
      const w = r.gana ? 0.2 : 0; u.arms[1].rotation.set(-1.45 - w, 0, 0.12); r.ant.rotation.set(1.4 + w, 0, 0); const b = 1 + Math.sin(t * 15 + r.i * 2) * 0.1, on1 = !!r.an; r.afl.visible = r.aha.visible = r.luz.visible = on1; r.afl.scale.set(1, b, 1); r.luz.position.set(r.x, 0.05, r.z); r.luz.material.opacity = 0.4 * b; parpadea(r, r.inv > 0 && !mo && !fin, t);
    });
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css();
  if (c.first) { if (solo) mandoDedo(c, 'mq', play, { lim: [-HX - 1, HX + 1, Z0 - 0.6, Z1 + 0.6], frase: 'Deja el dedo puesto y sale agua. Muévelo para apuntar', extra: '<span class="una" id="una"><i></i></span>' }); else mandoCorre(c, 'mq', 'SOPLA', 'Toca donde quieras y arrastra'); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', [n, tot] = lv.nt || [0, 4], [ag, vac] = lv.ag || [100, 0]; g.v3?.pon(lv);
  if (solo) { const b = el.querySelector('#una'); b.firstChild.style.height = `${ag}%`; b.classList.toggle('vac', !!vac); if (vac && !g.vac) vibrate([60, 40, 60]); g.vac = vac; estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Que no ardan todas!' : vac ? 'Sin agua: espera a que se llene' : n === tot - 1 ? '¡Solo les falta una!' : n ? `Arden ${n} de ${tot}` : 'No arde ninguna', jug && (vac || n === tot - 1) ? 'mal' : ''); return; }
  const y = (lv.mq || []).find((x) => x[0] === mine.id); if (!y) return; const [, an, mo, jto] = y; if (mo && !g.mo) vibrate([160, 40, 90]); if (an && g.an === 0) vibrate(30); if (n > (g.n || 0)) sfx.good(); g.mo = mo; g.an = an; g.n = n; el.querySelector('#pqbt').classList.toggle('vac', !an || jto < 0);
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Preparados!' : mo ? '¡Te han mojado!' : !an ? 'Enciende la antorcha en un fuego' : jto >= 0 ? '¡Sopla deprisa!' : 'Acércate a una hoguera', mo || !an ? 'mal' : jto >= 0 ? 's' : '');
}
