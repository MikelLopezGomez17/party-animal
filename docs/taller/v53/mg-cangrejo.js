// El cangrejo manda (todos contra todos o 1 contra 1): un cangrejo gigante levanta la pinza roja o la azul y hay que pulsar la misma
// antes de 2 segundos como mucho. En cuanto contestan todos, saca la siguiente. Cada vez va más rápido y hace amagos: la pinza sube
// a medias y tiembla, y luego sale la buena del tirón. Con las dos pinzas arriba no se toca nada.
// Quien falla pierde una vida y su tabla se hunde un poco. Versión sorpresa «Al revés» (mg.vr = 1): hay que hacer lo contrario.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, tube, turned, D } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, ease, vibrate, holdBtn, simbolo } from './mgkit.js';
import { SIM, forma } from './simbolos.js';
import { css, splats, estado, pips } from './mgequipo.js';
import { SOL, lisa, mar, cielo, cosas, figuras, nivel, partido, camara, flotadores, alAgua, nadando, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance } from './reloj.js';

const ROJO = '#ff3d5a', AZUL = '#3f8cff', COL = [ROJO, AZUL], NM = ['ROJA', 'AZUL'], GRACIA = 0.13;   // margen para lo que tarda en llegar la pulsación
const ventana = (n) => Math.max(1, 2 * Math.pow(0.95, n)), pausa = (n) => Math.max(0.2, 0.42 * Math.pow(0.95, n));   // lo que hay para contestar y el respiro entre una orden y la siguiente

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, REV = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, VID = 3, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#ffc99a'); S.add(world); for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe6c0');
  const OTRAS = [[-11, -11, 3.6], [11.2, -11, 3.6]]; { const m = mar(clock, 7.5, 1.4, 1.4, 1, OTRAS.map(([x, z, r]) => [x, z + 6.5, r])); m.position.set(0, -0.2, -6.5); m.geometry.translate(0, 0, 6.5); world.add(m); } cieloCoco(world, 'tarde', { y: 15, sol: 0.3, alto: 0.7 });
  // ---------- La roca del cangrejo al atardecer: corales, antorchas, islotes con público y peñones al fondo ----------
  { const d = decorado(LUZ.tarde, 8), { B } = d; for (const [x, z, r] of OTRAS) d.isla(x, z, r); d.horizonte(-36, 0.9, -0.2);
    B.add(D.rock, PAL.roca, [0, -0.75, -6.7], [6.8, 1.75, 2.9], [0, 0.3, 0], { jit: 0.12, low: PAL.rocaBaja }).add(D.rock, '#a8adb8', [-4.6, -0.6, -6.2], [2.3, 1.35, 1.9], [0.3, 1, 0], { jit: 0.12, low: PAL.rocaBaja }).add(D.rock, '#a8adb8', [4.9, -0.55, -6.5], [2.2, 1.45, 1.8], [0.2, 2, 0.1], { jit: 0.12, low: PAL.rocaBaja });
    for (const [x, z, s, c] of [[-6.4, -4.7, 1, '#ff6f91'], [-3.1, -3.9, 0.7, '#c77bff'], [6.5, -5, 1.1, '#ff9a4a'], [3.2, -4, 0.75, '#ff6f91'], [-7.2, -6.6, 0.9, '#ffd23f'], [7.3, -7, 0.85, '#c77bff']]) d.coral(x, z, s, -0.35, c); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; B.add(D.dot, i % 3 ? PAL.musgo : PAL.mata[0], [Math.cos(a) * 6.1, -0.02 + (i % 2) * 0.1, -6.7 + Math.sin(a) * 2.7], [0.5, 0.2, 0.35]); }
    d.antorcha(-5.2, -6.4, 1.5, 0.55).antorcha(5.4, -6.7, 1.5, 0.65).estrella(-3.6, -4.3, 0.34, '#ffb347', 0.5).estrella(3.9, -4.6, 0.3, '#ff7f6a', 0.5);
    d.palmera(-11.6, -11.4, 4.8, 1.1, 2.7, 1.2).palmera(-9.4, -12.8, 4.2, 0.9, 1.4, 1.05).mata(-12.6, -9.6, 1, 0, 1).chiringuito(-11.2, -10.6, 0.5, 0.7, 'COCO BAR').palmera(12, -11.4, 5, 1.1, 0.4, 1.2).palmera(9.8, -13, 4.2, 0.9, 1.8, 1.05).mata(13, -9.8, 1, 0, 2).totem(11.4, -10, -0.5, 0.85);
    for (let i = 0; i < 5; i++) d.publico(-9.4 + (i % 3) * 0.85, -9 - Math.floor(i / 3) * 0.8, 0.5).publico(9.6 - (i % 3) * 0.85 + 0.6, -8.8 - Math.floor(i / 3) * 0.8, -0.5); d.pasarela(-3.4, -11.6, 3.4, -11.6, 1.6, 0.25, 0); for (let i = 0; i < 7; i++) d.publico(-2.9 + i * 0.96, -11.6, 0, 1.05, 0.32);
    d.barca(-10.6, -3.4, 0.4, 1, '#ff6a4d', -0.18).barca(10.8, -3, -0.4, 1, '#3f9bff', -0.18).boya(-8.2, 2.6, 0.55, -0.24).boya(8.2, 2.4, 0.55, -0.24);
    d.mete(world, clock); }
  gaviotas(world, clock, 7.4, -24);
  // ---------- El cangrejo ----------
  const can = new THREE.Group(), cuerpo = new THREE.Group(), SO = { ...SOL, keyCol: '#fff0d8', k: 0.75 };
  { const B = bag(SO), R = '#ff7a3c'; B.add(D.ball, R, [0, 1.35, 0], [2.05, 1.32, 1.35], null, { low: '#c8431f' }).add(D.ball, '#ffe0bd', [0, 0.95, 0.62], [1.35, 0.72, 0.86], null, { low: '#f0b98a' });
    for (const s of [-1, 1]) { B.add(tube([[s * 0.55, 2.4, 0.4], [s * 0.66, 2.9, 0.5], [s * 0.72, 3.2, 0.55]], 0.13, 8, 7), R); B.add(D.ball, '#ffffff', [s * 0.74, 3.42, 0.58], 0.47).add(D.dot, '#ffffff', [s * 0.62, 3.6, 0.99], 0.08); for (let i = 0; i < 3; i++) B.add(tube([[s * (1.5 - i * 0.1), 0.75, -0.2 + i * 0.35], [s * (2.25 - i * 0.1), 0.85, i * 0.4], [s * (2.6 - i * 0.12), 0, 0.2 + i * 0.45]], 0.14, 8, 6), '#e8622c'); B.add(D.dot, '#ffb08a', [s * 1.15, 1.35, 1.12], [0.24, 0.15, 0.1]); }
    B.add(tube([[-0.55, 1.42, 1.3], [0, 1.18, 1.42], [0.55, 1.42, 1.3]], 0.07, 12, 6), '#7a2412'); for (const [x, y] of [[-0.9, 2.2], [0.3, 2.45], [1, 2.1]]) B.add(D.dot, '#ffa36a', [x, y, 0.65], [0.16, 0.1, 0.12]);
    // Gorra de capitán
    B.add(turned([[0.001, 0.62], [0.82, 0.6], [0.95, 0.36], [0.62, 0.12], [0.6, 0], [0.001, 0]], 18), '#ffffff', [0, 2.55, 0], [1.12, 1.3, 1.05], null, { low: '#cfd8ee' }).add(D.cyl, '#22346e', [0, 2.7, 0], [0.71, 0.24, 0.68]).add(D.ball, '#1a2852', [0, 2.56, 0.58], [0.56, 0.08, 0.36], [0.2, 0, 0]).add(D.dot, '#ffd23f', [0, 2.98, 0.86], [0.19, 0.19, 0.09]); cuerpo.add(B.mesh({ ink: 0.0035 })); }
  const pup = [-1, 1].map((s) => { const m = mesh(D.ball, lisa('#1d1b3a'), [s * 0.74, 3.42, 0.97], [0.2, 0.26, 0.1]); cuerpo.add(m); return m; }), cejas = [-1, 1].map((s) => { const m = mesh(D.box, lisa('#7a2412'), [s * 0.74, 3.98, 0.72], [0.62, 0.12, 0.14]); cuerpo.add(m); return m; });
  // Pinzas: a la izquierda la roja y a la derecha la azul, como en el mando
  const pinza = [-1, 1].map((s, i) => { const g = new THREE.Group(), gar = new THREE.Group(), B = bag(SO), C = COL[i], low = ['#a8122c', '#1c4fae'][i]; B.add(tube([[0, 0, 0], [s * 0.75, 0.15, 0.1], [s * 1.15, 0.75, 0.15]], 0.2, 10, 7), '#ff7a3c'); g.add(B.mesh({ ink: 0.0032 }));
    const P = bag(SO); P.add(D.ball, C, [0, 0.55, 0], [0.82, 0.92, 0.48], null, { low }).add(D.cone, C, [-0.42, 1.55, 0], [0.4, 1.35, 0.34], [0, 0, 0.22], { low }).add(D.cone, C, [0.46, 1.42, 0], [0.32, 1.1, 0.3], [0, 0, -0.34], { low }).add(D.ball, '#ffffff', [-0.3, 0.75, 0.42], [0.16, 0.26, 0.06], [0, 0, 0.3]).add(D.cyl, '#ffd23f', [0, -0.22, 0], [0.46, 0.2, 0.36]); gar.add(P.mesh({ ink: 0.0034 })); gar.position.set(s * 1.15, 0.85, 0.15); g.add(gar); if (SIM.on) { const f = simbolo(i, 1.02); f.position.set(0.02, 0.62, 0.62); gar.add(f); } g.position.set(s * 1.7, 1.35, 0.35); g.userData.gar = gar; cuerpo.add(g); g.a = 0; g.v = 0; g.obj = 0; g.s = s; return g; });
  can.add(cuerpo); can.position.set(0, 0.72, -6.4); world.add(can);
  // ---------- Tablas de cada jugador ----------
  const rig = figuras(stage, info, world), byPid = new Map(rig.map((r) => [r.p.id, r])), X = N < 3 ? [-2.4, 2.4] : N < 4 ? [-3.9, 0, 3.9] : [-5.1, -1.7, 1.7, 5.1]; flotadores(rig);
  rig.forEach((r, i) => { r.X = X[i]; r.Z = 0.6 + (Math.abs(r.X) > 4 ? -0.35 : 0); const g = new THREE.Group(), B = bag(SOL); for (let k = 0; k < 4; k++) B.add(D.box, k % 2 ? '#d99a5c' : '#c58648', [-0.93 + k * 0.62, 0, 0], [0.58, 0.2, 2.1], null, { jit: 0.08 }); for (const z of [-0.7, 0.7]) B.add(D.cyl, '#fff1d2', [0, 0.02, z], [0.12, 2.7, 0.16], [0, 0, Math.PI / 2]); for (const [x, z] of [[-1.1, 0.95], [1.1, 0.95], [-1.1, -0.95], [1.1, -0.95]]) B.add(D.ball, r.p.co, [x, -0.08, z], [0.34, 0.3, 0.34]); g.add(B.mesh({ ink: 0.003 })); g.position.set(r.X, 0, r.Z); world.add(g); r.tabla = g;
    // Banderín con lo que ha elegido
    const b = new THREE.Group(), P = bag(SOL); P.add(D.pole, '#ffffff', [0, 0.6, 0], [0.05, 1.3, 0.05]).add(D.dot, '#ffd23f', [0, 1.28, 0], 0.09); b.add(P.mesh({ ink: 0.003 })); const te = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.6, 5, 1).translate(0.45, 0.95, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); te.material.userData.outlineParameters = { visible: false }; b.add(te); b.visible = false; world.add(b); r.ban = b; r.tela = te; });
  // Barra con el tiempo que queda para contestar
  const barra = new THREE.Group(), plana = (w, h, c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c })); m.material.userData.outlineParameters = { visible: false }; m.position.z = z; barra.add(m); return m; }; plana(4.5, 0.5, '#1d1b3a', 0); plana(4.24, 0.27, '#56577a', 0.01); const llena = plana(4.24, 0.27, '#ffd23f', 0.02); barra.position.set(0, 1.12, -3.4); barra.rotation.x = -0.3; barra.visible = false; world.add(barra);
  let n = 0, fase = 'nada', ft = 0, orden = -1, amago = -1, W = 2, abre = 0, finT = 0, grito = 0, sal = 0, ult = 0;   // orden: 0 roja, 1 azul, 2 quietos
  const vivos = () => rig.filter((r) => r.alive), buena = () => (orden === 2 ? -1 : REV ? 1 - orden : orden);
  camara(stage, 1.5, 6.2, 13.2, [0, 1.95, -2.4], 1, 1.8);
  const J = {
    id: 'cangrejo', world, rig, T: 170, clock, ms: 66, titulo: REV ? '¡Al revés!' : 'El cangrejo manda', sub: REV ? 'Pulsa el color CONTRARIO al que levante' : 'Pulsa el color de la pinza que levante', ayuda: 'Tenéis 2 segundos como mucho · Si la pinza tiembla, es un amago · Con las dos arriba, ¡quietos!', ya: '¡Atentos!',
    prepara() { n = 0; fase = 'nada'; ft = 0.7; orden = amago = -1; finT = 0; ult = 0; pinza.forEach((g) => { g.obj = 0; }); rig.forEach((r) => Object.assign(r, { x: r.X, z: r.Z, vid: VID, alive: true, outT: 0, agua: 0, el: -1, elT: 0, mal: 0, bien: 0, hun: 0, jn: null, bt: 0, be: -1 })); rig.forEach((r) => { r.flo.visible = false; r.sh.visible = true; r.ban.visible = false; r.tabla.visible = true; r.a.rotation.set(0, 0.0, 0); }); },
    marca: () => info.teams.map((t) => pips(byPid.get(t.ids[0]).vid, VID)), reloj: () => (n ? `Orden ${n}` : '¡Atentos!'), lider: () => [],
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r, f) => (r.alive ? f : r.outT), valor: (id) => { const r = byPid.get(id); return r.alive ? 1000 + r.vid : r.outT; },
    vivo: () => ({ f: fase === 'abre' ? 1 : 0, ...(fase === 'amago' ? { am: 1 } : {}), w: fase === 'abre' ? Math.max(0, Math.round((1 - ft / W) * 100)) : 0, nn: n, ca: rig.map((r) => [r.p.id, r.vid, r.el, r.mal > 0 ? 1 : r.bien > 0 ? 2 : 0]) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Tablas!' : `¡${r.p.nm} gana!`, sub: rank.pos?.[1] === 1 ? 'Habéis fallado a la vez' : 'El cangrejo se quita la gorra' }; }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'cg') return; const j = Number(mi.j) || 0; if (r.jn === j) return; r.jn = j; if (mi.n !== n && ft < 0.22) return; elige(r, mi.b ? 1 : 0); };
  function elige(r, b) { if (!r.alive || r.el >= 0) return; if (fase !== 'abre' && !(fase === 'cierra' && ft < GRACIA && !r.juz)) { if (fase === 'amago') { r.el = b; r.pic = b === amago; } return; } r.el = b; r.elT = ft; tone(b ? 420 : 620, 0.07, 'square', 0.07); J.envia?.(true); }
  // ---------- Órdenes ----------
  function sim(dt, t) {
    ft += dt; for (const r of rig) { r.mal = Math.max(0, r.mal - dt); r.bien = Math.max(0, r.bien - dt); r.hun += ((VID - r.vid) * 0.16 * (r.alive ? 1 : 0) - r.hun) * Math.min(1, dt * 6); }
    if (fase === 'nada') { if (ft >= 0 && vivos().length > 1 || (J.E.prac && ft >= 0)) nueva(); return; }
    if (fase === 'amago') { if (ft >= abre) { pinza[amago].obj = 0; suelta(); } return; }
    if (fase === 'abre') {
      for (const r of vivos()) if (r.p.bot && r.el < 0 && ft >= r.bt) { if (r.be >= 0) { elige(r, r.be); info.dedo?.toca(r.p.id, `[data-b="${r.be}"]`); } r.bt = 99; }
      if (ft >= W || (orden !== 2 && vivos().every((r) => r.el >= 0) && ft > 0.25)) { fase = 'cierra'; ft = 0; pinza.forEach((g) => { g.obj = 0; }); tone(180, 0.09, 'square', 0.12); tone(140, 0.12, 'square', 0.12, 0.07); }
      return;
    }
    if (fase === 'cierra' && ft >= GRACIA) { juzga(t); fase = 'nada'; ft = -pausa(n) - (sal ? 0.3 : 0); sal = 0; }
  }
  function nueva() {
    n++; for (const r of rig) { r.el = -1; r.juz = r.pic = false; r.ban.visible = false; r.bien = 0; r.mal = Math.min(r.mal, 0.12); } let o = Math.random() < 0.5 ? 0 : 1; if (o === ult && Math.random() < 0.35) o = 1 - o; ult = o; orden = n > 6 && Math.random() < 0.16 ? 2 : o; W = ventana(n - 1); if (orden === 2) W = Math.min(W, 1.4);
    amago = n > 2 && Math.random() < Math.min(0.5, 0.2 + n * 0.03) ? (orden === 2 ? o : 1 - orden) : -1; ft = 0; grito = 0.35; if (amago >= 0) { fase = 'amago'; abre = rand(0.55, 0.9); pinza[amago].obj = 0.42; for (let i = 0; i < abre / 0.075; i++) tone(i % 2 ? 210 : 250, 0.05, 'square', 0.045, i * 0.075); J.envia?.(true); } else suelta();
  }
  function suelta() {
    fase = 'abre'; ft = 0; if (orden === 2) pinza.forEach((g) => { g.obj = 1; }); else { pinza[orden].obj = 1; pinza[orden].v = 9; splat(pinza[orden].s * 3.1, 3.6, -5.6, COL[orden], 14, 1.3); } sfx.whoosh(); tone(orden === 2 ? 300 : orden ? 500 : 760, 0.16, 'triangle', 0.18); if (n < 4) stage.sub(orden === 2 ? '¡QUIETOS!' : `¡${NM[orden]}!`); stage.big(''); J.cartel = true;
    for (const r of vivos()) if (r.p.bot) { const L = lv(r.p), pif = [0.17, 0.08, 0.035][L] + Math.max(0, n - 7) * [0.03, 0.016, 0.008][L], bu = buena(); r.bt = [0.62, 0.45, 0.34][L] * rand(0.75, 1.3); r.be = Math.random() < pif ? (bu < 0 ? (Math.random() < 0.5 ? 0 : 1) : Math.random() < 0.4 ? -1 : 1 - bu) : bu; if (amago >= 0 && Math.random() < [0.2, 0.09, 0.03][L]) r.be = REV ? 1 - amago : amago; } else if (r.el >= 0) { /* picó con el amago: su respuesta ya cuenta */ }
    J.envia?.(true);
  }
  function juzga(t) {
    const bu = buena(), caen = []; stage.sub(''); J.cartel = false;
    for (const r of vivos()) { r.juz = true; const ok = r.el === bu; if (r.el >= 0) { r.ban.visible = true; r.tela.material.color.set(COL[r.el]); }
      if (ok) { r.bien = 0.7; if (n > 2 && r.el >= 0 && r.elT < 0.42) let3.pon('¡Rápido!', r.X, 3, r.Z, '#ffd23f', 0.5); continue; }
      r.mal = 1; let3.pon(r.el < 0 ? '¡Tarde!' : r.pic ? '¡Era un amago!' : bu < 0 ? '¡Era quieto!' : '¡Mal!', r.X, 3, r.Z, '#ff8fa8'); if (J.E.prac) continue; r.vid--; sal = 1; splat(r.X, 0.2, r.Z + 0.9, '#d8f8ff', 12); if (r.vid <= 0) caen.push(r); }
    if (sal || vivos().some((r) => r.mal > 0)) { sfx.error(); sfx.splash(); } else { sfx.good(); }
    for (const r of caen) { r.alive = false; r.outT = t; r.ban.visible = false; alAgua(r, r.X + (r.X > 0 ? 1.1 : -1.1), r.Z + 2.6, 0.1); sfx.fall(); } if (caen.length) J.envia?.(true); if (vivos().length <= 1 && !J.E.prac) finT = t + 1.3; J.envia?.(true);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); grito = Math.max(0, grito - dt); const tem = fase === 'amago', mira = tem ? (amago ? 1 : -1) : orden >= 0 && orden < 2 && fase === 'abre' ? (orden ? 1 : -1) : Math.sin(t * 0.9) * 0.6; cuerpo.position.y = Math.abs(Math.sin(t * 2.6)) * 0.12 + (fase === 'abre' ? 0.14 : 0); cuerpo.rotation.z = Math.sin(t * 2.6) * 0.035; cuerpo.scale.y = 1 + 0.02 * Math.sin(t * 5.2); cuerpo.position.x = tem ? Math.sin(t * 58) * 0.05 : 0; barra.visible = fase === 'abre'; if (barra.visible) { const q = clamp(1 - ft / W, 0.001, 1); llena.scale.x = q; llena.position.x = -2.12 * (1 - q); llena.material.color.set(q < 0.3 ? '#ff3d5a' : '#ffd23f'); }
    pup.forEach((m, i) => { m.position.x = (i ? 0.74 : -0.74) + lerp(m.userData.k || 0, mira * 0.16, 0.2); m.userData.k = lerp(m.userData.k || 0, mira * 0.16, 0.2); }); cejas.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * (fase === 'abre' || fase === 'amago' ? 0.34 : 0.05); });
    for (const g of pinza) { const f = g.obj === 1 ? [620, 34] : [260, 21]; for (let i = 0; i < 2; i++) { g.v += ((g.obj - g.a) * f[0] - g.v * f[1]) * dt * 0.5; g.a = clamp(g.a + g.v * dt * 0.5, -0.12, 1.2); } g.rotation.z = g.s * (-0.75 + g.a * 1.3); g.position.y = 1.35 + g.a * 0.2; const te = tem && pinza[amago] === g ? 1 : 0; g.position.x = g.s * 1.7 + te * Math.sin(t * 71) * 0.1; g.rotation.z += te * Math.sin(t * 63) * 0.1; const q = 1 + g.a * (te ? 0.1 : 0.5), chas = fase === 'cierra' && ft < 0.2 ? 0.85 : 1; g.userData.gar.scale.set(q * chas, q, q); g.userData.gar.rotation.z = -g.rotation.z * 0.75 + Math.sin(t * 3 + g.s) * 0.05 + te * Math.sin(t * 77) * 0.24; }
    for (const r of rig) {
      const u = r.u, b = Math.sin(t * 1.7 + r.i * 1.3) * 0.045 - r.hun; r.tabla.position.y = r.alive ? b : lerp(r.tabla.position.y, -0.9, dt * 2); r.tabla.rotation.set(Math.sin(t * 1.3 + r.i) * 0.025, 0, Math.sin(t * 1.1 + r.i * 2) * 0.03); animateAnimal(r.a, t, r.bien > 0 && r.alive ? r.bien / 0.7 : 0, r.gana ? 2 : 0, 0.45); if (!r.alive) { nadando(r, t, dt, splat, -0.95, 2.2); continue; }
      r.star.visible = r.mal > 0.1; r.star.rotation.y = t * 8; r.a.position.set(r.X + (r.mal > 0 ? Math.sin(t * 40) * 0.05 : 0), b + 0.11, r.Z); r.sh.position.set(r.X, b + 0.125, r.Z); r.a.rotation.y = lerp(r.a.rotation.y, r.gana || fase === 'nada' ? 0 : 0.0, dt * 5); r.ban.position.set(r.X + 0.55, b + 1.0, r.Z + 0.25); if (r.el >= 0 && !r.juz) { u.arms[1].rotation.set(0, 0, 2.6); } if (r.ban.visible) { u.arms[1].rotation.set(0, 0, 1.9 + Math.sin(t * 8) * 0.15); r.ban.rotation.z = Math.sin(t * 8) * 0.12; }
    }
  }
  info.palco = 'a';   // abajo están las balsas
  return partido(stage, info, J);
}

// ---------- Mando ----------
const PINZA = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 60c-9-6-13-16-10-27C15 21 22 11 30 4c0 9 1 14 3 19 3-5 7-9 14-12 3 10 5 20 1 31-3 9-9 15-14 18z" fill="#fff" stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"/></svg>';
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div id="cgv"></div><div class="pqdos" style="--lt:${Math.max(4, ...['ROJO', 'AZUL'].map((t) => (window.CCi?.tr(t) || t).length))}">${[0, 1].map((i) => `<button class="pqbig" data-b="${i}" style="--a:${['#ff8fa0', '#8fc2ff'][i]};--b:${['#d31536', '#1f5fd0'][i]}">${forma(i) || PINZA}${['ROJO', 'AZUL'][i]}</button>`).join('')}</div>`; g.j = Date.now() % 1e9;
    el.querySelectorAll('.pqbig').forEach((b) => holdBtn(b, () => { if (g.ya) return; g.ya = true; g.yt = performance.now(); g.mia = +b.dataset.b; send({ g: mg.n, k: 'cg', b: g.mia, n: g.nn || 0, j: ++g.j }, true); vibrate(18); pin(); }, () => {}));
  }
  function pin() { el.querySelectorAll('.pqbig').forEach((b) => b.classList.toggle('wt', g.ya && +b.dataset.b !== g.mia)); }
  if (!lv) return; const y = (lv.ca || []).find((x) => x[0] === mine.id); if (!y) return; const [, vid, elg, q] = y, tot = 3, k = `${vid}|${tot}`;
  if (g.nn !== lv.nn || (g.ya && elg < 0 && performance.now() - g.yt > 420)) { g.nn = lv.nn; g.ya = false; g.mia = -1; pin(); } if (!lv.f && q !== g.q && q === 0) { g.ya = false; g.mia = -1; pin(); } if (lv.f && !g.f) { vibrate(25); }
  if (g.pk !== k) { if (g.pk && vid < g.vid) vibrate([160, 60, 160]); g.pk = k; g.vid = vid; el.querySelector('#cgv').innerHTML = pips(vid, tot); } g.f = lv.f; g.q = q;
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : vid <= 0 && lv.ph === 'go' ? 'Al agua. ¡Anima a los demás!' : lv.am ? '¿Será un amago?' : q === 1 ? '¡Has fallado!' : q === 2 ? '¡Bien!' : lv.f ? (g.ya ? 'Elegido' : '¡Ahora!') : mg.vr === 1 ? 'Pulsa el color CONTRARIO' : 'Pulsa el color que levante', q === 1 || (vid <= 0 && lv.ph === 'go') ? 'mal' : q === 2 || (lv.f && !g.ya) ? 's' : '');
}
