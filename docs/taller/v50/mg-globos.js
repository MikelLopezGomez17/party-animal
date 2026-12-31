// Guerra de globos de agua (1 contra 1): cada uno se mueve libremente, de arriba abajo, detrás de tres castillos de arena. Quien está detrás de
// uno entero y no apunta va agachado y a salvo; mientras se apunta (se puede andar a la vez) o en los huecos, te pueden dar. Con cuatro globazos
// estás fuera. Los castillos se rompen y se rehacen. En el móvil se apunta sobre el juego en 3D (mgmalo.js), del lado del rival y visto recto;
// mientras se apunta, la trayectoria y el sitio donde va a caer se ven también en la pantalla grande, los de los dos.
// Versión sorpresa «Globo gigante» (mg.vr = 1): uno de cada tres globos es enorme, moja aunque estés cerca y tira el castillo.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, turned, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal, mesh, toon } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, relXY, esc } from './mgkit.js';
import { css, splats, trot, giro, estado, pips, plano } from './mgequipo.js';
import { vista, encuadra, hacia, sigue } from './mgmalo.js';
import { SOL, lisa, isla, arroyo, cielo, pintaArena, cosas, figuras, nivel, partido, camara, letreros, parpadea } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance, setInterval, clearInterval, setTimeout } from './reloj.js';

const PX = 5.3, MX = 3.95, Z = [-2.7, 0, 2.7], VUELO = 0.66, CARGA = 1.05, VM = 3, REHACE = 7, TOPE = 80, SALE = 0.2, VID = 4;   // sitio de cada uno, del castillo, castillos, s de vuelo, s de recarga, golpes que aguanta, lo que tarda en rehacerse, tiempo, lo que hay que estar asomado y vidas
const LIM = 3.5, VEL = 3.9, APU = 0.62, TAPA = 0.92, MOJA = 0.95;   // hasta dónde se puede ir, velocidad, a cuánto se anda apuntando, medio ancho que tapa un castillo y a qué distancia moja un globo

export async function play(stage, info) {
  css();
  const { pl, mg } = info, S = stage.scene, GIG = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 13.6, 9, 4.4); cieloCoco(world, 'dia', { y: 13 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(19.2, 10.8).rotateX(-Math.PI / 2), skin(paint(1536, 864, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 12); const px = (x) => ((x + 9.6) / 19.2) * w, pz = (z) => ((z + 5.4) / 10.8) * h; for (const i of [0, 1]) { const g = c.createLinearGradient(px(i ? 9 : -9), 0, px(i ? 2.6 : -2.6), 0); g.addColorStop(0, info.teams[i].col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = 0.34; c.fillStyle = g; c.beginPath(); c.roundRect(px(i ? 2.6 : -8.6), pz(-4.4), px(6) - px(0), pz(4.4) - pz(-4.4), 60); c.fill(); c.globalAlpha = 1; }
    // Riachuelo del medio
    c.fillStyle = '#7fe0f0'; c.beginPath(); c.moveTo(px(-0.7), 0); for (let k = 0; k <= 10; k++) c.lineTo(px(-0.75 + Math.sin(k * 1.3) * 0.25), (k / 10) * h); for (let k = 10; k >= 0; k--) c.lineTo(px(0.75 + Math.sin(k * 1.3 + 0.6) * 0.25), (k / 10) * h); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 7; c.stroke(); }))); m.position.y = 0.005; world.add(m); }
  arroyo(world, clock, Array.from({ length: 34 }, (_, i) => { const k = -2.2 + i * 0.5; return [-0.75 + Math.sin(k * 1.3) * 0.25, 0.75 + Math.sin(k * 1.3 + 0.6) * 0.25, k * 1.08 - 5.4]; }), 1.1);
  // ---------- El arroyo: baja en cascada del peñón, pasa bajo el puente y parte la playa en dos campamentos ----------
  { const d = decorado(LUZ.dia, 14), { B, Q } = d;
    d.penon(0, -10.6, 9.5, 5.4, 4.6, 0, 7).penon(-15, -13, 9, 8, 6, 0.1, 3).penon(15.5, -13.4, 10, 9, 6, 0.1, 13);
    for (const [x, w, c] of [[0, 1.35, '#7fe0f0'], [-0.42, 0.24, '#ffffff'], [0.36, 0.3, '#ffffff'], [0.05, 0.16, '#d8fbff']]) Q.add(D.box, c, [x, 2, -8.18 + (w < 1 ? 0.05 : 0)], [w, 4.4, 0.06], [0.06, 0, 0], { glow: 0.97 }); for (const [x, s] of [[-0.75, 0.42], [-0.25, 0.55], [0.35, 0.5], [0.85, 0.4]]) Q.add(D.dot, '#ffffff', [x, 0.1, -7.75], [s, s * 0.5, s * 0.6], null, { glow: 0.98 });
    for (const [x, z, a, b] of [[-3.2, -7.4, 2.6, 1.6], [3.2, -7.4, 2.6, 1.6], [-10.5, -6.6, 3.4, 2.2], [10.5, -6.6, 3.4, 2.2], [-12.4, 2, 1.8, 3.4], [12.4, 2, 1.8, 3.4]]) d.prado(x, z, a, b);
    d.pasarela(-1.9, -5.5, 1.9, -5.5, 1.1, 0.42); for (const s of [-1, 1]) { const c = info.teams[s < 0 ? 0 : 1].col; d.roca(s * 1.4, -7.2, 0.75).roca(s * 1.35, -4.3, 0.5).helecho(s * 2.2, -6.6, 0.8).mata(s * 3.2, -8, 1, 0, 1).flores(s * 2.8, -6.4, 0.9, 7).hierba(s * 1.3, 3.6, 0.8).roca(s * 1.4, 5, 0.45).flores(s * 4.2, -5.6, 0.7, 6); d.bandera(s * 8.4, -4.9, 3.4, c, 0, 1.3).mastil(s * 4.9, -5.9, 3.1); d.banderines([s * 4.9, 2.9, -5.9], [s * 8.4, 2.9, -4.9], 0.5, 8);
      d.palmera(s * 9.4, -5.8, 4.8, 1.2, s > 0 ? 0.3 : 2.8, 1.2).palmera(s * 5.4, -8.2, 4.4, 0.8, s > 0 ? 1.1 : 2, 1.1).palmera(s * 12.6, 0.4, 4.2, 1, s > 0 ? 0.3 : 2.8, 1.1).arbol(s * 7.4, -8.4, 1.15, 0, s > 0 ? 1 : 0).arbol(s * 11.8, -7.4, 1.2, 0, s > 0 ? 0 : 2).mata(s * 6.6, -6.6, 0.8, 0, 2).mata(s * 12, -3.4, 1, 0, 3).mata(s * 12.4, 3, 0.8).roca(s * 11.4, -1.6, 0.9);
      d.sombrilla(s * 10.4, 3.4, c).toalla(s * 9.6, 4.9, 0.25 * s, s < 0 ? '#3fa9ff' : '#ff7fae').surf(s * 10.8, -4.4, c, '#ffffff', 0.08 * s).estrella(s * 2.6, 4.9, 0.3).conchas(s * 4.6, 5, 1.6, 6); for (let i = 0; i < 5; i++) d.publico(s * (5.6 + i * 0.95), -6.9 + (i % 2) * 0.35, -s * 0.15);
      for (const z of [-1.35, 1.35]) { d.sombra(s * 6.7, z, 0.9); B.add(turned([[0.5, 0], [0.66, 0.6], [0.7, 0.6], [0.7, 0.66], [0.001, 0.52]], 18), s < 0 ? '#5aa6ff' : '#ff7fae', [s * 6.7, 0, z], 1, null, { low: s < 0 ? '#2f62b8' : '#b83a6e' }); for (let i = 0; i < 6; i++) B.add(D.ball, ['#ff5f6e', '#ffd23f', '#3fbdf0', '#2fcf76', '#b57bff', '#ff9a2a'][i], [s * 6.7 + Math.cos(i * 1.05) * 0.34, 0.68 + (i % 2) * 0.1, z + Math.sin(i * 1.05) * 0.34], [0.2, 0.24, 0.2]); } }
    for (const [z, l] of [[7.3, 3.9], [-6.65, 2.6]]) Q.add(D.box, '#ffffff', [z > 0 ? 0.1 : 0, 0.004, z], [z > 0 ? 1.86 : 1.7, 0.01, l], null, { glow: 0.98 }).add(D.box, '#7fe0f0', [z > 0 ? 0.1 : 0, 0.012, z], [z > 0 ? 1.74 : 1.56, 0.01, l + 0.1], null, { glow: 0.98 });
    d.cubo(3, 5).castillo(-3.4, 5, 0.75); d.mete(world, clock); }
  world.add(motes(clock, { n: 20, box: [-9, 9, 0.5, 5, -5, 5], vel: [0.2, 0.05, 0], cols: ['#ffffff', '#c8f4ff'], alpha: 0.7 }));
  // ---------- Castillos: tres estados según los golpes ----------
  const castillo = (s, z, i) => { const g = new THREE.Group(), pie = [0, 1, 2].map((k) => { const B = bag({ ...SOL, seed: i * 3 + k + 1 }), A = ['#f6cf82', '#efc475', '#e6b868'][k], L = '#b98a48'; B.add(D.box, A, [0, 0.42 - k * 0.08, 0], [0.62, 0.86 - k * 0.16, 1.75 - k * 0.15], null, { low: L, jit: 0.04 });
      for (const q of k === 0 ? [-1, 0, 1] : k === 1 ? [-1, 0.2] : [0.6]) { const h = [1.15, 0.85, 0.5][k]; B.add(D.cyl, A, [0, h / 2, q * 0.72], [0.36, h, 0.36], null, { low: L }); if (k < 2) for (let e = 0; e < 5; e++) B.add(D.box, A, [Math.cos(e * 1.257) * 0.27, h + 0.07, q * 0.72 + Math.sin(e * 1.257) * 0.27], [0.14, 0.17, 0.14], [0, -e * 1.257, 0]); if (k === 0 && q === 0) { B.add(D.pole, '#ffffff', [0, 1.6, 0], [0.03, 0.9, 0.03]).add(D.cone, info.teams[s < 0 ? 0 : 1].col, [s * 0.2, 1.9, 0], [0.15, 0.4, 0.04], [0, 0, s * -1.571]); } }
      B.add(D.ball, '#ffd9e6', [-s * 0.33, 0.35, 0.36], [0.05, 0.13, 0.15]).add(D.ball, '#ff7f6a', [-s * 0.33, 0.42, -0.4], [0.05, 0.12, 0.12]); if (k) for (let e = 0; e < 6; e++) B.add(D.ball, A, [rand(-0.6, 0.6), 0.08, rand(-1, 1)], [0.24, 0.16, 0.24], null, { low: L }); const m = B.mesh({ ink: 0.003 }); g.add(m); return m; });
    const B = bag(SOL); for (let e = 0; e < 11; e++) B.add(D.ball, '#efc475', [rand(-0.55, 0.55), 0.06, rand(-0.9, 0.9)], [0.3, 0.16, 0.3], null, { low: '#b98a48' }); const rui = B.mesh({ ink: 0.0026 }); g.add(rui); g.position.set(s * MX, 0, z); world.add(g); return { g, pie, rui, s, z, hp: VM, t: 0, golpe: 0 }; };
  const mur = [[0, 1, 2].map((k) => castillo(-1, Z[k], k)), [0, 1, 2].map((k) => castillo(1, Z[k], k + 3))];
  const rig = figuras(stage, info, world, 0.86), byPid = new Map(rig.map((r) => [r.p.id, r])); let bol = [], charcos = [], finT = 0, nb = 0; const riv = (r) => rig.find((o) => o.ti !== r.ti && o.alive), tras = (r) => Z.findIndex((z, i) => Math.abs(z - r.z) < TAPA && mur[r.ti][i].hp > 0);
  rig.forEach((r) => { r.s = r.ti ? 1 : -1; const m = mesh(D.ball, toon(r.p.co), [0, 0, 0], [0.26, 0.31, 0.26]); m.visible = false; world.add(m); r.glo = m; });
  camara(stage, 1.72, 8.4, 12.4, [0, 0.75, -0.35], 1, 1.9);
  const chG = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), mira = new THREE.RingGeometry(0.6, 0.8, 30).rotateX(-Math.PI / 2); chG.userData.keep = mira.userData.keep = true;
  // Dónde va a caer lo que se está apuntando: un aro en el suelo y el arco de puntos, del color de cada uno
  const prev = ESP ? [] : rig.map((r) => { const g = new THREE.Group(), aro = new THREE.Mesh(mira, lisa(r.p.co, 0.95)), pt = new THREE.Mesh(chG, lisa(r.p.co, 0.34)), bl = new THREE.Mesh(mira, lisa('#ffffff', 0.9)); pt.scale.setScalar(0.62); bl.scale.setScalar(1.17); bl.position.y = -0.008; for (const m of [aro, pt, bl]) { m.material.transparent = true; m.material.depthWrite = false; } const ar = new THREE.Group(); ar.add(bl, aro, pt); g.add(ar); const pun = Array.from({ length: 11 }, () => { const q = mesh(D.ball, lisa(r.p.co), [0, 0, 0], 0.13); g.add(q); return q; }); g.visible = false; world.add(g); return { r, g, ar, pun, z: 0 }; });
  const previ = (dt, t) => { for (const p of prev) { const { r } = p, si = r.alive && r.moj <= 0 && (r.ap || r.tir !== null) && J.E.ph !== 'end' && J.E.ph !== 'intro'; if (si && !p.g.visible) p.z = r.az; p.g.visible = !!si; if (!si) continue; p.z = lerp(p.z, r.tir !== null ? r.tir : r.az, 1 - Math.exp(-dt * 20)); const gg = GIG && (r.nl + 1) % 3 === 0, x1 = -r.s * PX, z1 = p.z * LIM; p.ar.position.set(x1, 0.06, z1); p.ar.scale.setScalar((gg ? 2.3 : 1.25) * (1 + Math.sin(t * 9) * 0.05)); p.pun.forEach((q, i) => { const k = (i + ((t * 1.5) % 1)) / p.pun.length; q.position.set(lerp(r.x, x1, k), 1.5 - k + Math.sin(k * Math.PI) * (gg ? 3.4 : 2.5), lerp(r.z, z1, k)); q.scale.setScalar(0.09 + 0.06 * k); }); } };
  const J = {
    id: 'globos', world, rig, T: TOPE, clock, ms: 80, titulo: GIG ? '¡Globo gigante!' : 'Guerra de globos', sub: 'Mójalos y que no te mojen', ayuda: 'Palanca para moverte · Arrastra en la imagen para apuntar y suelta: aquí se ve dónde va a caer · Detrás de un castillo no te dan', ya: '¡A mojarse!',
    prepara() { bol.forEach((b) => { stage.free(b.g); stage.free(b.m); }); bol = []; charcos.forEach((c) => stage.free(c.m)); charcos = []; finT = 0; mur.flat().forEach((m) => { m.hp = VM; m.t = 0; m.golpe = 0; }); rig.forEach((r) => { Object.assign(r, { x: r.s * PX, z: 0, vz: 0, iv: 0, mz: 0, nm: rand(0.4, 1.2), vid: VID, alive: true, ap: 0, az: 0, sal: 0, car: 0, baj: 0, sn: null, inv: 0, moj: 0, da: 0, nl: 0, nt: rand(0.6, 1.6), pl: null, tir: null, vio: null, tap: true }); r.a.rotation.set(0, -r.s * 1.35, 0); parpadea(r, false); }); },
    marca: () => info.teams.map((t) => t.ids.map((id) => pips(byPid.get(id).vid, VID)).join(' ')), lider: () => [],
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r) => rig.reduce((a, q) => a + (q === r ? 0 : q.da), 0), valor: (id) => byPid.get(id).vid, desempate: (id) => -byPid.get(id).da,
    // gl: [quién, sitio, asomado, vidas, mojado, sin globo, le toca el gigante] · bl: los globos que van por el aire [número, equipo, de, a, gigante, %]
    vivo: () => ({ gl: rig.map((r) => [r.p.id, Math.round((r.z / LIM) * 100), r.sal > SALE ? 1 : 0, r.vid, r.moj > 0 ? 1 : 0, r.car > 0 ? 1 : 0, GIG && (r.nl + 1) % 3 === 0 ? 1 : 0]), mu: mur.map((l) => l.map((m) => m.hp)), bl: bol.map((b) => [b.n, b.ti, Math.round((b.z0 / LIM) * 100), Math.round((b.z / LIM) * 100), b.gig ? 1 : 0, Math.round((b.t / b.T) * 100)]), av: rig.filter((r) => bol.some((b) => b.ti !== r.ti && Math.abs(b.z - r.z) < (b.gig ? 2.4 : 1.4))).map((r) => r.p.id) }),
    final: (rank) => (rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Todos chorreando' } : { big: `¡${info.teams[rank[0]].nm} gana!`, sub: 'Sin una gota de agua' }), sim, pinta: (dt, t) => pinta2(dt, t),
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'gl') return; r.iv = clamp(Number(mi.v) || 0, -1, 1); r.az = clamp(Number(mi.z) || 0, -1, 1); r.ap = mi.a ? 1 : 0; const s = Number(mi.s) || 0; if (r.sn === null) r.sn = s; if (s !== r.sn) { r.sn = s; r.tir = r.az; } };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ap = r.iv = 0; r.sn = null; } };
  function globo(r, z0, z, gig, n, t = 0) {
    const g = new THREE.Group(), B = bag(SOL), col = r.p.co, R = gig ? 0.62 : 0.27; B.add(D.ball, col, [0, 0, 0], [R, R * 1.16, R], null, { low: col }).add(D.cone, col, [0, R * 1.2, 0], [R * 0.32, R * 0.4, R * 0.32]).add(D.dot, '#ffffff', [-R * 0.4, R * 0.45, R * 0.7], [R * 0.2, R * 0.3, R * 0.12]); g.add(B.mesh({ ink: 0.0036 })); const m = new THREE.Mesh(mira, lisa(col, 0.9)); m.material.transparent = true;
    m.position.set(-r.s * PX, 0.05, z); m.scale.setScalar(gig ? 2.3 : 1.15); world.add(g, m); const T = VUELO * (gig ? 1.35 : 1); bol.push({ n, g, m, r, ti: r.ti, x0: r.x, z0, x1: -r.s * PX, z, t: t * T, T, gig }); r.lan = 0.3;
  }
  function lanza(r) {
    const gig = GIG && (++r.nl) % 3 === 0; globo(r, r.z, clamp(r.tir * LIM, -LIM, LIM), gig, ++nb);
    r.tir = null; r.ap = 0; r.car = CARGA; r.baj = 0.16; sfx.kthrow(); hiss(0.2, 0.12); J.envia?.(true);
  }
  function salpica(b) { splat(b.x1, 0.7, b.z, '#bff0ff', b.gig ? 40 : 18, b.gig ? 1.7 : 1.1); splat(b.x1, 0.7, b.z, '#ffffff', b.gig ? 20 : 9); sfx.splash(); const c = new THREE.Mesh(chG, lisa('#4fb8e8', 0.55)); c.position.set(b.x1, 0.02 + charcos.length * 0.0006, b.z); c.userData.s = b.gig ? 2.2 : 0.95; world.add(c); charcos.push({ m: c, t: 0 }); }
  function quita(b) { bol.splice(bol.indexOf(b), 1); stage.free(b.g); b.m.removeFromParent(); b.m.material.dispose(); }
  function daCastillo(m, hp) { m.hp = hp; m.golpe = 0.3; splat(m.s * MX, 0.7, m.z, '#efc475', 10); if (!hp) { sfx.crash(); let3.pon('¡Castillo roto!', m.s * MX, 2.1, m.z, '#ffd23f', 0.8); } }
  function moja(r) { r.moj = 0.85; r.inv = 1.9; let3.pon(r.vid <= 0 ? '¡Empapado!' : '¡Splash!', r.x, 2.7, r.z, '#bff0ff', 1.1); sfx.kpop(); if (r.vid <= 0) { r.alive = false; r.fx = r.x; r.fz = r.z; r.ft = 0; } }
  function revienta(b) {
    const ot = b.ti ? 0 : 1; salpica(b); let dio = false;
    for (const r of rig) if (r.ti === ot && r.alive && r.inv <= 0) { const d = Math.abs(r.z - b.z), fuera = r.sal > 0.08 || tras(r) < 0; if (d < (b.gig ? (fuera ? 2.2 : 1.15) : fuera ? MOJA : 0)) { dio = true; b.r.da++; r.ap = r.sal = 0; r.tir = null; if (!J.E.prac) r.vid--; moja(r); } }
    const k = Z.reduce((a, z, i) => (Math.abs(z - b.z) < Math.abs(Z[a] - b.z) ? i : a), 0); for (let i = 0; i < 3; i++) if (i === k ? Math.abs(Z[i] - b.z) < 1.15 : b.gig && Math.abs(Z[i] - b.z) < 2) { const m = mur[ot][i]; if (m.hp > 0 && (!dio || b.gig)) { daCastillo(m, Math.max(0, m.hp - (b.gig ? 3 : 1))); if (!m.hp) m.t = REHACE; } }
    if (!rig.some((r) => r.ti === ot && r.alive) && !finT) finT = J.E.t() + 1.3; J.envia?.(true);
  }
  // ---------- Bots ----------
  function piensa(r, dt) {
    const L = lv(r.p), o = riv(r); r.nt -= dt; r.nm -= dt; const cae = bol.find((b) => b.ti !== r.ti && Math.abs(b.z - r.z) < (b.gig ? 2.5 : 1.15) && b.t / b.T > 0.24);
    // Viene un globo: se agacha si tiene castillo delante y, si no (o si es el gigante), sale corriendo hacia el otro lado
    if (cae && r.vio !== cae) { r.vio = cae; if (Math.random() < [0.25, 0.5, 0.8][L]) { r.ap = 0; r.pl = null; r.nt = rand(0.2, 0.6); if (cae.gig || tras(r) < 0) { let d = r.z >= cae.z ? 1 : -1; const l = cae.gig ? 2.7 : 1.5; if (Math.abs(cae.z + d * l) > LIM + 0.3) d = -d; r.mz = clamp(cae.z + d * l, -LIM, LIM); r.nm = 0.8; } } }
    // Dónde se pone: detrás de un castillo entero, y cada poco cambia de sitio
    if (r.nm <= 0) { const l = [0, 1, 2].filter((i) => mur[r.ti][i].hp > 0), aq = tras(r); r.nm = rand(0.9, 2.4); if (l.length && (aq < 0 || Math.random() < 0.4)) { const i = aq < 0 ? l.sort((a, b) => Math.abs(Z[a] - r.z) - Math.abs(Z[b] - r.z))[0] : l[Math.floor(Math.random() * l.length)]; r.mz = Z[i] + rand(-0.45, 0.45); } else r.mz = clamp(r.z + rand(-1.6, 1.6), -LIM, LIM); }
    const q = r.mz - r.z; r.iv = Math.abs(q) < 0.08 ? 0 : clamp(q * 2.2, -1, 1);
    if (!o) return; const va = clamp((o.z + o.vz * VUELO * [0, 0.35, 0.75][L]) / LIM, -1, 1);
    if (r.pl) { r.pl.t -= dt; if (r.pl.t > 0.08) r.az = lerp(r.az, clamp(va + r.err / LIM, -1, 1), Math.min(1, dt * 9)); if (r.pl.t <= 0 && r.car <= 0 && r.sal > SALE) { r.tir = r.az; r.pl = null; r.nt = rand([0.9, 0.5, 0.2][L], [2.1, 1.4, 0.85][L]); } return; }
    if (r.nt > 0 || r.car > 0 || r.moj > 0) return; r.ap = 1; r.err = rand(-1, 1) * [1.35, 0.85, 0.4][L]; r.az = clamp(va + rand(-0.4, 0.4), -1, 1); r.pl = { t: rand([0.6, 0.45, 0.32][L], [1.3, 0.95, 0.65][L]) };
  }
  // ---------- Reglas ----------
  function sim(dt, t) {
    for (const m of mur.flat()) { m.golpe = Math.max(0, m.golpe - dt); if (m.hp <= 0) { m.t -= dt; if (m.t <= 0) { m.hp = VM; m.nac = 0.5; sfx.kpop(); J.envia?.(true); } } m.nac = Math.max(0, (m.nac || 0) - dt); }
    for (const r of rig) { for (const k of ['car', 'baj', 'moj', 'inv', 'lan']) r[k] = Math.max(0, (r[k] || 0) - dt); if (!r.alive) continue; if (r.p.bot) piensa(r, dt);
      const v = r.moj > 0 || finT ? 0 : r.iv * VEL * (r.ap || r.tir !== null ? APU : 1); r.vz += (v - r.vz) * (1 - Math.exp(-dt * 13)); r.z += r.vz * dt; if (Math.abs(r.z) > LIM) { r.z = clamp(r.z, -LIM, LIM); r.vz = 0; } r.tap = tras(r) >= 0;
      const fuera = r.moj <= 0 && (r.ap || r.tir !== null || r.baj > 0); r.sal = fuera ? r.sal + dt : 0; if (r.tir !== null && r.car <= 0 && r.sal > SALE) lanza(r); if (r.tir !== null && r.moj > 0) r.tir = null; }
    for (const b of [...bol]) { b.t += dt; if (b.t >= b.T) { quita(b); revienta(b); } }
  }
  // ---------- En el móvil: el lado del rival en 3D, visto recto y como en la pantalla grande (arriba es arriba) ----------
  if (ESP) {
    const yo = byPid.get(ESP.yo) || rig[0], ot = rig.find((r) => r !== yo) || rig[0]; yo.a.visible = yo.sh.visible = false; let ult = 0, asp0 = 1, on = false, az = 0;
    const mk = new THREE.Group(), aro = new THREE.Mesh(mira, lisa(yo.p.co, 0.95)), pt = new THREE.Mesh(chG, lisa(yo.p.co, 0.38)); aro.material.depthTest = pt.material.depthTest = false; aro.renderOrder = pt.renderOrder = 6; pt.scale.setScalar(0.6); mk.add(aro, pt); mk.position.set(ot.s * PX, 0.07, 0); mk.visible = false; world.add(mk); const arco = Array.from({ length: 9 }, () => { const q = mesh(D.ball, lisa(yo.p.co), [0, 0, 0], 0.11); q.visible = false; world.add(q); return q; });
    const Q = 0.095, pre = J.prepara; J.prepara = () => { pre(); rig.forEach((r) => { r.e1 = null; r.lm = 0; }); };
    J.recibe = (l) => {
      (l.gl || []).forEach(([id, z, up, vid, moj, car, gi]) => { const r = byPid.get(id); if (!r) return; r.vid = vid; r.car = car ? 0.3 : 0; r.sal = up ? 1 : 0; r.nl = gi ? 2 : 0; if (moj && !r.lm && r.alive) moja(r); r.lm = moj; if (r.alive) hacia(r, r.s * PX, (z / 100) * LIM, 0, Q); });
      (l.mu || []).forEach((c, i) => c.forEach((hp, j) => { const m = mur[i][j]; if (hp < m.hp) daCastillo(m, hp); else if (hp > m.hp) { m.hp = hp; m.nac = 0.5; } }));
      for (const [n, ti, z0, z, gig, k] of l.bl || []) if (n > ult) { ult = n; const r = rig.find((q) => q.ti === ti); if (r) globo(r, (z0 / 100) * LIM, (z / 100) * LIM, !!gig, n, k / 100); }
    };
    J.sigue = (dt) => {
      for (const m of mur.flat()) { m.golpe = Math.max(0, m.golpe - dt); m.nac = Math.max(0, (m.nac || 0) - dt); }
      for (const r of rig) { for (const k of ['moj', 'inv', 'lan']) r[k] = Math.max(0, (r[k] || 0) - dt); if (r.alive) { sigue(r, dt); r.tap = tras(r) >= 0; } } for (const b of [...bol]) { b.t += dt; if (b.t >= b.T) { quita(b); salpica(b); } }
    };
    const p3 = new THREE.Vector3(), pinta0 = pinta2; J.pinta = (dt, t) => {
      pinta0(dt, t); yo.a.visible = yo.sh.visible = yo.glo.visible = false;
      const ve = on && yo.alive && !yo.moj; mk.visible = ve; if (ve) { mk.position.z = az * LIM; const k = GIG && yo.nl === 2 ? 2.3 : 1.15; aro.scale.setScalar(k * (1 + Math.sin(t * 9) * 0.05)); aro.rotation.y = t * 2; pt.scale.setScalar(k * 0.55); } arco.forEach((q, i) => { q.visible = ve; const f = (i + 1 + ((t * 1.6) % 1)) / 10; q.position.set(lerp(yo.x, ot.s * PX, f), lerp(1.5, 0.3, f) + Math.sin(f * Math.PI) * 2.5, lerp(yo.z, az * LIM, f)); });
    };
    ESP.apunta = (si, z) => { on = si; az = z; };
    // Del dedo (0 a 1 en la imagen) al sitio de la línea del rival que le queda más cerca
    ESP.dedo = (u, v) => { let mj = 0, md = 9; const as = asp0; for (let i = -50; i <= 50; i++) { p3.set(ot.s * PX, 0.05, (i / 50) * LIM).project(stage.camera); const d = Math.hypot(((p3.x + 1) / 2 - u) * as, (1 - p3.y) / 2 - v); if (d < md) { md = d; mj = i / 50; } } return mj; };
    stage.onResize = (a) => { asp0 = a; const x0 = ot.s * PX - 1.9, x1 = ot.s * PX + 1.9; encuadra(stage.camera, a, { cab: 58, giro: 180, fov: 30, pts: [[x0, 0, -3.9], [x1, 0, -3.9], [x0, 0, 4], [x1, 0, 4], [x0, 1.9, -3.4], [x1, 1.9, -3.4]], m: [0.02, 0.03, 0.02, 0.03] }); }; stage.onResize((stage.w || 3) / (stage.h || 4));
  }
  // ---------- Dibujo ----------
  function pinta2(dt, t) {
    let3.pinta(dt); previ(dt, t); for (const m of mur.flat()) { const k = m.hp > 0 ? VM - m.hp : -1; m.pie.forEach((x, i) => { x.visible = i === k; }); m.rui.visible = k < 0; m.g.position.x = m.s * MX + (m.golpe > 0 ? m.s * Math.sin(t * 50) * 0.07 : 0); m.g.scale.y = m.nac > 0 ? 1 - m.nac * 1.6 : 1; }
    for (const b of bol) { const k = b.t / b.T; b.g.position.set(lerp(b.x0, b.x1, k), 1.5 + (0.5 - 1.5) * k + Math.sin(k * Math.PI) * (b.gig ? 3.4 : 2.5), lerp(b.z0, b.z, k)); b.g.rotation.z -= dt * 7; b.g.scale.set(1 + 0.1 * Math.sin(t * 24), 1 - 0.1 * Math.sin(t * 24), 1); b.m.rotation.y = t * 3; b.m.material.opacity = 0.4 + 0.6 * k; if (Math.random() < dt * 26) splat(b.g.position.x, b.g.position.y, b.g.position.z, '#bff0ff', 1, 0.5); }
    charcos = charcos.filter((c) => { c.t += dt; c.m.scale.setScalar(c.m.userData.s * Math.min(1, c.t * 7) * (1 - Math.max(0, c.t - 3) * 0.3)); c.m.material.opacity = 0.55 * (1 - Math.max(0, c.t - 2.5) / 2); if (c.t > 4.4) { c.m.removeFromParent(); c.m.material.dispose(); return false; } return true; });
    for (const r of rig) {
      const u = r.u; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.star.visible = false; r.a.position.set(r.x, 0, r.z); r.sh.position.set(r.x, 0.03, r.z);
      if (!r.alive) { r.ft = Math.min(1, r.ft + dt * 1.1); const k = r.ft; r.x = lerp(r.fx, r.s * 7.9, k); r.z = lerp(r.fz, 0.4, k); r.a.rotation.y = giro(r.a.rotation.y, k < 1 ? r.s * 1.57 : -r.s * 0.9, dt * 8); if (k < 1) trot(r, u, dt, 4, false); else { u.rig.position.y = -0.42; u.arms[0].rotation.set(-0.5, 0, 0.3); u.arms[1].rotation.set(-0.5, 0, -0.3); if (Math.random() < dt * 3) splat(r.x, 1.2, r.z, '#bff0ff', 1, 0.5); } r.glo.visible = false; continue; }
      parpadea(r, r.inv > 0 && r.moj <= 0, t); const anda = Math.abs(r.vz) > 0.35 && J.E.ph !== 'end'; r.ag = lerp(r.ag || 0, r.sal > 0 || !r.tap || r.gana || J.E.ph === 'intro' ? 0 : 1, 1 - Math.exp(-dt * 16)); u.rig.position.y = -0.62 * r.ag; u.rig.scale.y *= 1 - 0.16 * r.ag; r.a.position.x = r.x - r.s * 0.28 * r.ag;
      r.a.rotation.y = giro(r.a.rotation.y, r.gana ? 0 : r.sal > 0 || r.moj > 0 ? -r.s * 1.57 : anda ? (r.vz > 0 ? -r.s * 0.35 : -r.s * 2.79) : -r.s * 1.3, dt * 13); r.a.rotation.z = r.moj > 0 ? Math.sin(t * 26) * 0.14 : 0; if (r.gana) { r.glo.visible = false; continue; }
      if (anda) { const y = u.rig.position.y; trot(r, u, dt, Math.abs(r.vz) * 1.25, false); u.rig.position.y += y; } if (r.moj > 0) { u.arms[0].rotation.set(0, 0, -2.2); u.arms[1].rotation.set(0, 0, 2.2); } else if (r.lan > 0) u.arms[1].rotation.set(-2.7 + (0.3 - r.lan) * 8, 0, 0); else if (r.sal > 0) u.arms[1].rotation.set(-2.9, 0, 0.35); else if (!anda) { u.arms[0].rotation.set(-0.7, 0, 0.2); u.arms[1].rotation.set(-0.7, 0, -0.2); }
      r.glo.visible = r.car <= 0 && J.E.ph !== 'end'; if (r.glo.visible) { const gg = GIG && (r.nl + 1) % 3 === 0 ? 1.9 : 1; r.glo.scale.set(0.24 * gg, 0.29 * gg, 0.24 * gg); r.glo.position.set(r.x + r.s * (r.sal > 0 ? 0.25 : -0.35), r.sal > 0 ? 2 + gg * 0.1 : 0.62, r.z + (r.sal > 0 ? 0.1 : 0.42)); }
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
const estilo = () => { if (document.getElementById('glcss')) return; const e = document.createElement('style'); e.id = 'glcss'; e.textContent = (self.PAz || String)(`#cmg .glr{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:center;justify-content:space-between}
#cmg .glp{position:relative;flex:0 0 clamp(92px,27cqw,160px);height:100%;max-height:460px;border:4px solid rgba(255,255,255,.8);border-radius:999px;background:linear-gradient(#5fd98a,#2fae66 50%,#5fd98a);box-shadow:0 7px 0 #0e0c24,inset 0 0 0 5px rgba(29,27,58,.18);overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent}
#cmg .glp.act{border-color:#ffd23f}#cmg .glp svg{position:absolute;left:50%;width:38px;height:38px;margin-left:-19px;opacity:.9;pointer-events:none}#cmg .glp .a{top:10px}#cmg .glp .b{bottom:10px}#cmg .glp .via{position:absolute;left:50%;top:56px;bottom:56px;width:14px;margin-left:-7px;border-radius:9px;background:rgba(29,27,58,.32);pointer-events:none}
#cmg .glp .nub{position:absolute;left:9%;right:9%;top:50%;height:clamp(54px,19cqmin,104px);margin-top:calc(clamp(54px,19cqmin,104px) / -2);border-radius:999px;border:4px solid #1d1b3a;background:radial-gradient(circle at 40% 28%,#fff,#dfe5ff 46%,#a9b6ee);box-shadow:0 6px 0 rgba(0,0,0,.4);pointer-events:none;transition:transform .13s cubic-bezier(.3,1.5,.6,1)}#cmg .glp.act .nub{background:radial-gradient(circle at 40% 28%,#fff7d0,#ffd23f 52%,#e8a600);transition:none}#cmg .glp .nub::after{content:"";position:absolute;left:26%;right:26%;top:50%;height:4px;margin-top:-10px;border-radius:3px;background:rgba(29,27,58,.45);box-shadow:0 8px 0 rgba(29,27,58,.45),0 16px 0 rgba(29,27,58,.45)}
#cmg .glm{flex:0 1 min(54cqw,66cqh);height:min(100%,74cqw);background:linear-gradient(#8fe0ff,#3f9be0);display:grid;grid-template-rows:1fr 1fr 1fr}#cmg .glm.v3{background:#9fe3ff}#cmg .glm.v3>:not(.mgx){display:none}#cmg .glm s{position:relative;display:grid;place-items:center;border-bottom:3px dashed rgba(255,255,255,.45);text-decoration:none}#cmg .glm s:last-of-type{border:0}#cmg .glm s svg{height:min(76%,80px);width:auto;pointer-events:none}#cmg .glm s[data-h="0"] svg{opacity:.18}#cmg .glm s[data-h="1"] .c2,#cmg .glm s[data-h="1"] .c3,#cmg .glm s[data-h="2"] .c3,#cmg .glm s[data-h="0"] .c1,#cmg .glm s[data-h="0"] .c2,#cmg .glm s[data-h="0"] .c3{visibility:hidden}#cmg .glm u{left:74%}#cmg .glm u.up{box-shadow:0 0 0 5px #ffd23f}#cmg .glx{position:absolute;left:0;right:0;height:0;border-top:6px solid #ff3d5a;pointer-events:none}#cmg .glx::after{content:"";position:absolute;left:50%;top:-3px;width:46px;height:46px;border:6px solid #ff3d5a;border-radius:50%;transform:translate(-50%,-50%);background:rgba(255,255,255,.35)}`); document.head.appendChild(e); };
const CAS = '<svg viewBox="0 0 96 64" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round" fill="#f6cf82"><path d="M14 62V34h68v28z"/><path class="c1" d="M6 62V22h6v5h6v-5h6v40z"/><path class="c2" d="M39 62V10h6v5h6v-5h6v52z"/><path class="c3" d="M72 62V22h6v5h6v-5h6v40z"/></g></svg>', FL = (d) => `<svg class="${d < 0 ? 'a' : 'b'}" viewBox="0 0 48 48" aria-hidden="true"><path d="${d < 0 ? 'M24 9 42 35H6z' : 'M24 39 6 13h36z'}" fill="#fff" stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"/></svg>`;
// Palanca: un joystick que solo va de arriba abajo. Cuanto más se separa el dedo del centro, más deprisa se anda (a tope, a TA píxeles);
// si el dedo se aleja más, el centro lo va siguiendo, y así para dar la vuelta basta con bajar un poco. onMove(v) con v de −1 a 1.
const TA = 58, MU = 0.12;
function palanca(z, onMove) {
  const nub = z.querySelector('.nub'); let id = null, c0 = 0, v0 = 0; const emite = (v) => { v = Math.round(v * 50) / 50; if (v !== v0) { v0 = v; onMove(v); } };
  const mueve = (e) => { const [, v, , H] = relXY(z, e), y = (v - 0.5) * H, m = Math.max(0, H / 2 - nub.offsetHeight / 2 - 5); let d = y - c0; if (Math.abs(d) > TA) { c0 = y - Math.sign(d) * TA; d = Math.sign(d) * TA; } nub.style.transform = `translateY(${clamp(y, -m, m).toFixed(1)}px)`; const q = Math.abs(d) / TA; emite(q < MU ? 0 : Math.sign(d) * clamp((q - MU) / (0.86 - MU), 0.15, 1)); };
  z.addEventListener('pointerdown', (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch { /* */ } c0 = 0; z.classList.add('act'); vibrate(6); mueve(e); }); z.addEventListener('pointermove', (e) => { if (e.pointerId === id) mueve(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; z.classList.remove('act'); nub.style.transform = ''; emite(0); }); z.addEventListener('contextmenu', (e) => e.preventDefault());
}
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, ti = mg.tm.findIndex((t) => t.includes(mine.id)); css(); estilo();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div id="glv"></div><div class="swaprow glr"><div class="glp" id="glp" role="slider" aria-label="Moverte arriba y abajo" aria-valuenow="0">${FL(-1)}<i class="via"></i>${FL(1)}<b class="nub"></b></div><div class="pqm glm" id="glm">${[0, 1, 2].map((i) => `<s data-i="${i}" data-h="3">${CAS}</s>`).join('')}${mg.tm[1 - ti].map((id) => { const p = s.pl.find((q) => q.id === id) || {}; return `<u data-r="${esc(id)}" style="background:${esc(p.co)};top:50%">${esc((p.nm || '?')[0].toUpperCase())}</u>`; }).join('')}<div class="glx" id="glx" hidden></div></div></div>`;
    Object.assign(g, { a: 0, z: 0, s: 1, v: 0, at: 0, tm: 0 }); const x = el.querySelector('#glx'), mp = el.querySelector('#glm'), v3 = g.v3 = vista(c, mp, play), E3 = v3?.E, out = (f) => { clearTimeout(g.tm); g.at = performance.now(); send({ g: mg.n, k: 'gl', v: g.v, a: g.a, z: Math.round(g.z * 100) / 100, s: g.s }, f); }, luego = () => { const w = 45 - (performance.now() - g.at); clearTimeout(g.tm); if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w); }, pon = (z) => { g.z = z; E3?.apunta(!!g.a, z); x.style.top = `${50 + z * 50}%`; };
    plano(mp, { en: v3 && ((e) => { const [u, v] = relXY(mp, e); return [0, E3.dedo(clamp(u, 0, 1), clamp(v, 0, 1))]; }), baja: (_, z) => { g.a = 1; pon(z); x.hidden = false; out(true); vibrate(8); }, mueve: (_, z) => { if (!g.a) return; pon(z); luego(); }, suelta: (_, z, no) => { if (!g.a) return; g.a = 0; x.hidden = true; pon(no ? g.z : z); if (!no) { g.s++; vibrate(20); } out(true); } });
    palanca(el.querySelector('#glp'), (v) => { const brusco = v === 0 || g.v === 0 || v * g.v < 0; g.v = v; if (brusco) out(true); else luego(); }); g.rep = setInterval(() => { if (g.a || g.v) out(false); }, 300); c.onLeave(() => { clearInterval(g.rep); clearTimeout(g.tm); }); out(true);
  }
  if (!lv) return; g.v3?.pon(lv); const l = lv.gl || [], y = l.find((q) => q[0] === mine.id); if (!y) return; const [, , up, vid, moj, car, gi] = y, jug = lv.ph === 'go' || lv.ph === 'prac', av = (lv.av || []).includes(mine.id);
  if (moj && !g.moj) vibrate([120, 40, 200]); if (av && !g.av) vibrate(35); g.moj = moj; g.av = av; if (g.pk !== vid) { g.pk = vid; el.querySelector('#glv').innerHTML = pips(vid, VID); }
  if (!g.v3) { ((lv.mu || [])[1 - ti] || []).forEach((h, i) => { const q = el.querySelector(`#glm s[data-i="${i}"]`); if (q && q.dataset.h !== String(h)) q.dataset.h = h; }); for (const [id, z, u2, v2] of l) { const u = [...el.querySelectorAll('#glm [data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.top = `${50 + z / 2}%`; u.classList.toggle('up', !!u2); u.classList.toggle('out', v2 <= 0); } } }
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : vid <= 0 && lv.ph === 'go' ? '¡Empapado!' : moj ? '¡Te han mojado!' : av ? '¡Te viene un globo!' : up ? 'Suelta para lanzar' : !jug ? '¡Preparados!' : car ? 'Cogiendo otro globo…' : gi ? '¡Toca el gigante! Apunta' : 'Arrastra en la imagen para apuntar', moj || av || (vid <= 0 && lv.ph === 'go') ? 'mal' : up || gi ? 's' : '');
}
