// El toro mecánico (1 contra todos): feria en la playa. Quien va solo maneja el toro desde la cabina (gira a los lados, salta y frena) y los demás van montados.
// El toro, al girar, te tira hacia fuera (b: lo que te inclinas, de −1 a 1; al llegar a un lado te caes), así que hay que pulsar la flecha del lado al que gira; en
// cuanto deja de girar, el cuerpo vuelve solo al centro. Antes de saltar se agacha un momento: quien no se agarre sale despedido. Agarrarse sujeta, pero cansa. Cada caída es una vida; sin vidas,
// a mirar desde fuera. Si queda alguien montado al acabar el tiempo, ganan los jinetes. Versión sorpresa «Toro desbocado» (mg.vr = 1): cada poco se vuelve loco solo.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, tube, cbox, paint, skin, glowTex, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate } from './mgkit.js';
import { css, splats, trot, giro, aviso, mandoCorre, estado, pips } from './mgequipo.js';
import { isla, figuras, nivel, partido, camara, letreros, parpadea } from './mgisla.js';
import { decorado, cieloCoco, LUZ } from './decor.js';
import { mandoVista, recarga, estilo, vistaFija, CON_DOS } from './mguno.js';
import { performance } from './reloj.js';

const TOPE = 60, ES = 1.24, TY = 1.86, SY = 0.6, RB = 4.6, CAB = [5.9, -3.7];   // segundos, tamaño y altura del toro, altura del asiento sobre él, radio de la colchoneta y sitio de la cabina
const VMAX = 4.5, ACE = 9.5, AVI = 0.5, BRI = 0.62, CSAL = 2.5, CFRE = 2.3;   // vueltas (radianes por segundo), lo deprisa que cambia, aviso y salto, y lo que tardan en volver a poderse usar
const REC = 2.4, EMP = 2.6, CON = 2.9, ROZ = 2.4;   // lo que tira el cuerpo hacia el centro, lo que empuja el giro, lo que corrige la flecha y el roce
const VID = { 1: 3, 2: 2, 3: 2 }, SIT = { 1: [0], 2: [0.62, -0.62], 3: [0.98, 0, -0.98] }, VUE = 0.85, CAIDO = 1.5, SUBE = 1.35;   // vidas y asientos según cuántos montan, y lo que dura cada parte de la caída

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, VI = mg.vr === 1, ESP = info.espejo, SOL = LUZ.dia, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = ESP ? () => {} : aviso(stage), SOLO = mg.tm[0][0], NC = mg.tm[1].length, VI0 = VID[NC] || 2, TOT = VI0 * NC;
  S.background = new THREE.Color('#5cc4f5'); S.add(world); isla(world, clock, 13.6, 9.4, 4.8); cieloCoco(world);
  // ---------- La feria: gradas, puestos, banderines y la selva ----------
  { const d = decorado(SOL, 23), { B } = d;
    d.grada(-6.9, -5.4, 0.55, 5.6, 3).grada(0.2, -7.4, 0, 6.2, 3).chiringuito(9.9, -5.9, -0.5, 0.92, 'FERIA');
    for (const s of [-1, 1]) d.mastil(s * 6.9, 4.6, 3.6).farol(s * 8.9, 1.2, s > 0 ? Math.PI : 0, 0, 0.95).palmera(s * 11.4, 3.6, 4.6, 1, s > 0 ? 0.4 : 2.7, 1.15).flores(s * 7.9, 5.6, 0.9, 7).mata(s * 10.2, 5.8, 0.8, 0, 2).mata(s * 4.2, 6.9, 0.7, 0, 1);
    d.mastil(-4.1, -6.9, 4.4).mastil(4.4, -6.9, 4.4).banderines([-4.1, 4.3, -6.9], [4.4, 4.3, -6.9], 0.7, 13).banderines([-6.9, 3.5, 4.6], [-4.1, 4.3, -6.9], 0.9, 15).banderines([4.4, 4.3, -6.9], [6.9, 3.5, 4.6], 0.9, 15);
    d.palmera(-11.6, -5.8, 5.2, 1.2, 2.8, 1.3).arbol(12, -7.6, 1.2).arbol(-9.8, -8.2, 1.1, 0, 1).roca(-12, 2.2, 0.9).barril(7.7, 3.2, 0.8).barril(8.5, 3.7, 0.7).caja(-8, 3.4, 0.8, 0.4).pelota(-7.4, 2.4, 0.36).coco(8.1, 0.9, 3.3, 0.2).helecho(9.4, 4.4, 0.8).hierba(-9.6, 4.8, 1).prado(-11, -2, 2, 5).prado(11.2, -2, 2, 4.6).prado(0, 7.6, 8, 1.4).horizonte(-40, 1, -0.4);
    // La colchoneta: churros de colores alrededor, y sacos para sentarse a mirar
    const col = ['#ff5f8f', '#ffd23f', '#3fb8ff', '#fff6e2'], low = ['#c23a6a', '#d99a1f', '#2079c4', '#d6c7a8']; for (let i = 0; i < 16; i++) B.add(new THREE.TorusGeometry(RB + 0.24, 0.4, 9, 5, Math.PI / 8).rotateX(Math.PI / 2), col[i % 4], [0, 0.34, 0], 1, [0, (i * Math.PI) / 8, 0], { low: low[i % 4] });
    for (const [x, z, c] of [[-6.1, 1.7, '#ff8a4a'], [-5.5, 3.5, '#7ddc6a'], [6.2, 2, '#b48bff']]) B.add(turned([[0, 0], [0.62, 0.02], [0.7, 0.2], [0.56, 0.44], [0, 0.5]], 14), c, [x, 0, z], 1, null, { low: '#8a4a5a' });
    // La cabina: tarima, consola, toldo y marcador de luces
    const [cx, cz] = CAB, ry = Math.atan2(-cx, -cz), ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, c) => [cx + a * ca + c * sa, b, cz + c * ca - a * sa], r = [0, ry, 0];
    B.add(cbox(2.5, 0.9, 2, 0.08), '#ff5f6e', at(0, 0.45, 0), 1, r, { low: '#b8324a' }); for (let i = -2; i <= 2; i++) B.add(D.box, i % 2 ? '#ffd23f' : '#fff6e2', at(i * 0.5, 0.45, 1.02), [0.48, 0.7, 0.05], r);
    B.add(cbox(1.9, 0.75, 0.5, 0.08), '#4b5fc8', at(0, 1.26, 0.66), 1, r, { low: '#2c3a8a' }).add(cbox(2, 0.12, 0.62, 0.04), '#dfe6ff', at(0, 1.68, 0.64), 1, r); for (let i = 0; i < 5; i++) B.add(D.dot, ['#ff4d5e', '#ffd23f', '#2fcf76'][i % 3], at(-0.7 + i * 0.35, 1.3, 0.93), 0.075, null, { glow: 1 });
    for (const [a, c] of [[-1.15, 0.85], [1.15, 0.85], [-1.15, -0.9], [1.15, -0.9]]) B.add(D.cyl, '#fff6e2', at(a, 2, c), [0.07, 2.3, 0.07]); for (let i = 0; i < 6; i++) B.add(cbox(0.46, 0.1, 2.3, 0.03), i % 2 ? '#fff6e2' : '#ff5f6e', at(-1.15 + i * 0.46, 3.22, 0), 1, r); for (let i = 0; i < 6; i++) B.add(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2), i % 2 ? '#fff6e2' : '#ff5f6e', at(-1.15 + i * 0.46, 3.18, 1.18), 1, r);
    d.mete(world, clock); }
  { const m = new THREE.Mesh(new THREE.CircleGeometry(RB, 56).rotateX(-Math.PI / 2), skin(paint(1024, 1024, (c, w) => {
    const o = w / 2; for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#ffe9a8' : '#ff9fb8'; c.beginPath(); c.moveTo(o, o); c.arc(o, o, o, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6 + 0.01); c.fill(); }
    c.strokeStyle = 'rgba(190,80,110,.4)'; c.lineWidth = 7; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(o, o); c.lineTo(o + Math.cos((i * Math.PI) / 6) * o, o + Math.sin((i * Math.PI) / 6) * o); c.stroke(); } for (const k of [0.42, 0.72, 0.97]) { c.beginPath(); c.arc(o, o, o * k, 0, 7); c.stroke(); }
    c.fillStyle = '#ffffff'; c.beginPath(); for (let i = 0; i < 20; i++) { const a = (i * Math.PI) / 10 - Math.PI / 2, q = o * (i % 2 ? 0.2 : 0.4); c.lineTo(o + Math.cos(a) * q, o + Math.sin(a) * q); } c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 12; i++) { const a = ((i + 0.32) * Math.PI) / 6; c.beginPath(); c.ellipse(o + Math.cos(a) * o * 0.86, o + Math.sin(a) * o * 0.86, 34, 12, a + Math.PI / 2, 0, 7); c.fill(); }
  }))); m.position.y = 0.36; world.add(m); }
  // Bombillas alrededor: se encienden una sí y otra no
  const luces = [0, 1].map((k) => { const B = bag(SOL); for (let i = k; i < 24; i += 2) { const a = (i / 24) * Math.PI * 2; B.add(D.dot, k ? '#fff3a0' : '#ff8fb0', [Math.cos(a) * (RB + 0.26), 0.76, Math.sin(a) * (RB + 0.26)], 0.1, null, { glow: 1 }); } const m = B.mesh(); world.add(m); return m; });
  // ---------- El toro ----------
  const toro = new THREE.Group(), cue = new THREE.Group(); toro.position.y = TY; toro.scale.setScalar(ES); toro.add(cue); world.add(toro);
  { const P = bag(SOL); P.add(turned([[0, 0], [1.25, 0], [1.3, 0.14], [1.05, 0.3], [0.5, 0.36], [0, 0.36]], 22), '#5d6390', [0, 0.34, 0], 1, null, { low: '#3a3f68' }).add(D.cyl, '#8f96bd', [0, 1.1, 0], [0.4, 1.4, 0.4], null, { low: '#5d6390' }).add(D.cyl, '#ffd23f', [0, 0.72, 0], [0.42, 0.14, 0.42]); for (let i = 0; i < 8; i++) P.add(D.dot, '#ffd23f', [Math.cos(i * 0.785) * 1.1, 0.62, Math.sin(i * 0.785) * 1.1], 0.07); world.add(P.mesh({ ink: 0.003 }));
    const B = bag(SOL), c = '#a5653f', l = '#6b3a22', cr = '#f4d2ae';
    B.add(D.ball, c, [0, 0, -0.1], [0.74, 0.72, 1.62], null, { low: l }).add(D.ball, c, [0, 0.12, 0.95], [0.74, 0.76, 0.78], null, { low: l }).add(D.ball, c, [0, 0.08, -1.15], [0.7, 0.72, 0.66], null, { low: l }).add(D.ball, cr, [0, -0.3, 0], [0.55, 0.5, 1.3], null, { low: '#c99a72' });
    B.add(D.ball, c, [0, 0.34, 1.72], [0.46, 0.5, 0.52], [0.3, 0, 0], { low: l }).add(cbox(0.62, 0.44, 0.46, 0.17), cr, [0, 0.16, 2.14], 1, [0.25, 0, 0], { low: '#c99a72' }); for (const s of [-1, 1]) B.add(D.dot, '#5a2f2a', [s * 0.15, 0.22, 2.37], [0.07, 0.085, 0.05]).add(D.ball, '#ffffff', [s * 0.24, 0.55, 2.06], [0.13, 0.15, 0.08]).add(D.dot, '#1d1b3a', [s * 0.21, 0.54, 2.14], [0.06, 0.08, 0.04]).add(D.box, '#3a1f16', [s * 0.24, 0.71, 2.1], [0.26, 0.07, 0.08], [0, 0, s * -0.45]).add(tube([[s * 0.34, 0.66, 1.74], [s * 0.74, 0.72, 1.76], [s * 0.9, 1.02, 1.84], [s * 0.82, 1.3, 1.9]], 0.1, 12, 7), '#fff3dc', [0, 0, 0], 1, null, { low: '#d9b98a' }).add(D.cone, '#fff3dc', [s * 0.81, 1.37, 1.92], [0.1, 0.26, 0.1], [0.1, 0, s * 0.2]).add(D.ball, c, [s * 0.52, 0.5, 1.6], [0.24, 0.12, 0.13], [0, 0, s * -0.4], { low: l }).add(cbox(0.34, 0.5, 0.42, 0.12), c, [s * 0.52, -0.42, 0.85], 1, [0.5, 0, 0], { low: l }).add(cbox(0.34, 0.5, 0.42, 0.12), c, [s * 0.52, -0.42, -1.05], 1, [-0.5, 0, 0], { low: l }).add(D.dot, '#4a2a20', [s * 0.52, -0.66, 1], [0.2, 0.14, 0.22]).add(D.dot, '#4a2a20', [s * 0.52, -0.66, -1.2], [0.2, 0.14, 0.22]);
    B.add(new THREE.TorusGeometry(0.15, 0.04, 6, 16), '#ffd23f', [0, -0.03, 2.38], 1, [0.2, 0, 0]).add(D.ball, l, [0, 0.76, 1.6], [0.24, 0.22, 0.24]).add(tube([[0, 0.3, -1.72], [0.1, 0.55, -2.05], [0.32, 0.4, -2.3], [0.3, 0.1, -2.4]], 0.055, 12, 6), l).add(D.ball, l, [0.3, 0.02, -2.42], [0.13, 0.22, 0.13]);
    // Mantas, cinchas y asas
    B.add(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, 1.25), '#ff4d6d', [0, 0.1, -0.02], [0.79, 0.7, 1.42], null, { low: '#b82a4a' }); for (const z of [-1.24, 1.22]) B.add(new THREE.TorusGeometry(0.72, 0.07, 6, 26), '#ffd23f', [0, 0.04, z], [1, 1.02, 1]);
    for (const z of SIT[NC] || SIT[3]) B.add(turned([[0, 0], [0.42, 0], [0.46, 0.08], [0.34, 0.16], [0, 0.14]], 16), '#fff6e2', [0, 0.7, z], [1, 1, 0.86]).add(tube([[-0.2, 0.76, z + 0.42], [-0.16, 1.02, z + 0.46], [0.16, 1.02, z + 0.46], [0.2, 0.76, z + 0.42]], 0.05, 10, 6), '#ffd23f'); cue.add(B.mesh({ ink: 0.0034 })); }
  // Palancas y piloto de la cabina
  const pal = [0, 1].map((k) => { const [cx, cz] = CAB, ry = Math.atan2(-cx, -cz), g = new THREE.Group(), B = bag(SOL), a = k ? 0.42 : -0.42; B.add(D.cyl, '#8f96bd', [0, 0.24, 0], [0.05, 0.5, 0.05]).add(D.ball, k ? '#ff4d5e' : '#ffd23f', [0, 0.54, 0], 0.13); g.add(B.mesh({ ink: 0.003 })); g.position.set(cx + a * Math.cos(ry) + 0.62 * Math.sin(ry), 1.7, cz + 0.62 * Math.cos(ry) - a * Math.sin(ry)); g.rotation.order = 'YXZ'; g.rotation.y = ry; world.add(g); return g; });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ff5a5a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); halo.scale.setScalar(5.4); halo.position.set(0, TY + 0.4, 0); world.add(halo);
  const rig = figuras(stage, info, world, 0.8), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe), FUE = [[-6.1, 1.7, 1.85], [-5.5, 3.5, 2.3], [6.2, 2, -1.9]];
  const T = { a: 0, w: 0, ix: 0, sal: -1, dado: 0, cs: 0, cf: 0, fre: 0, loco: 0, lt: 9, lw: 0, nt: 0, dir: 1, fu: 1, js: null, jf: null, h: 0, pit: 0, na: 0 }, V = new THREE.Vector3(); let finT = 0;
  const vidas = () => cor.reduce((s, r) => s + r.v, 0), monta = (r) => { cue.add(r.a); r.a.scale.setScalar(0.8); r.a.position.set(0, SY, r.sz); r.a.rotation.set(0, 0, 0); Object.assign(r, { e: 0, te: 0, b: 0, vb: 0, alive: true }); r.sh.visible = false; };
  camara(stage, 1.62, 6.5, 11.2, [0, 1.72, 0], 1, 1.75);
  const J = {
    id: 'toro', world, rig, T: TOPE, clock, ms: 80, titulo: VI ? '¡Toro desbocado!' : 'El toro mecánico', sub: 'Que quede alguien encima', ayuda: 'Pulsad la flecha del lado al que gira y agarraos cuando salte', ya: '¡Aguantad!',
    prepara() { Object.assign(T, { a: 0.5, w: 0, ix: 0, sal: -1, dado: 0, cs: 1, cf: 1, fre: 0, loco: 0, lt: rand(8, 11), lw: 0, nt: 0.6, dir: Math.random() < 0.5 ? 1 : -1, h: 0, pit: 0 }); finT = 0; cor.forEach((r, i) => { Object.assign(r, { v: VI0, inv: 1, ag: 1, can: 0, h: 0, ix: 0, iz: 0, we: 0, ru: 0, ta: 0, ap: 0, sz: (SIT[NC] || SIT[3])[i] }); parpadea(r, false); monta(r); }); jefe.ix = 0; },
    marca: () => [`${TOT - vidas()}/${TOT}`, pips(vidas(), TOT)], lider: () => [], acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => { const v = vidas() > 0; return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; }, sum: () => `${TOT - vidas()}/${TOT}`,
    vivo: () => ({ tr: cor.map((r) => [r.p.id, Math.round(r.b * 100), r.v, r.e, Math.round(r.ag * 100), r.can, r.h && !r.can ? 1 : 0]), tb: [Math.round(((T.a % (Math.PI * 2)) + Math.PI * 2) * 100) % 628, Math.round(T.w * 50), T.sal >= 0 ? 1 : 0, T.loco > 0 ? 1 : 0, Math.round(clamp(T.cs / CSAL, 0, 1) * 100), Math.round(clamp(T.cf / CFRE, 0, 1) * 100)], nt: [TOT - vidas(), TOT] }),
    final: () => (vidas() > 0 ? { big: '¡Ahí siguen!', sub: 'El toro se rinde' } : { big: `¡${jefe.p.nm} gana!`, sub: 'No queda nadie encima del toro' }), sim, pinta,
    cierre: async () => { warn(''); const t0 = performance.now(); while (stage.alive && performance.now() - t0 < 500) await new Promise((q) => requestAnimationFrame(q)); },
  };
  info.input = (pid, mi) => {
    const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'to') return; const x = clamp(Number(mi.x) || 0, -1, 1), j = Number(mi.j) || 0, i = Number(mi.i) || 0;
    if (r !== jefe) { r.ix = x; r.h = mi.h ? 1 : 0; return; } T.ix = r.ix = x; if (T.js !== null && j !== T.js) salta(); if (T.jf !== null && i !== T.jf) frena(); T.js = j; T.jf = i;
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (!r) return; r.ix = 0; r.h = 0; if (r === jefe) { T.ix = 0; T.js = T.jf = null; } };
  // ---------- Lo que hace el toro ----------
  function salta(l) { if (!J.E.go || T.sal >= 0 || T.cs > 0 || (T.loco > 0 && !l)) return; T.sal = 0; T.dado = 0; T.cs = CSAL; hiss(0.4, 0.16, 'lowpass', 500, 0, 260); tone(92, 0.36, 'sawtooth', 0.12, 0, 60); bufa(); for (const r of cor) r.ap = 0; J.envia?.(true); }
  function frena() { if (!J.E.go || T.cf > 0 || T.fre > 0 || T.loco > 0) return; T.cf = CFRE; T.fre = 0.45; const k = Math.min(1, Math.abs(T.w) / VMAX); hiss(0.32, 0.2 * k + 0.05, 'bandpass', 1900, 0, 700); for (const r of cor) if (!r.e && r.inv <= 0) r.vb -= Math.sign(T.w) * k * 0.9 * (r.h && !r.can ? 0.4 : 1); J.envia?.(true); }
  function bufa() { cue.updateWorldMatrix(true, false); V.set(0, 0.2, 2.6).applyMatrix4(cue.matrixWorld); splat(V.x, V.y, V.z, '#ffffff', 7, 0.7); }
  function brinca() { T.dado = 1; sfx.boing(); for (const r of cor) if (!r.e && r.inv <= 0) { const s = Math.abs(T.w) > 1.2 ? Math.sign(T.w) : Math.random() < 0.5 ? -1 : 1; if (r.h && !r.can) r.vb += s * 0.35; else { r.vb += s * rand(2.8, 3.3); r.b += s * 0.3; r.uy = 0.5; } } }
  function cae(r) {
    r.a.getWorldPosition(V); const s = Math.sign(r.b) || 1, x = -Math.cos(T.a) * s, z = Math.sin(T.a) * s; r.v = Math.max(0, r.v - (ESP ? 0 : 1)); const fuera = r.v <= 0 && !info.dedo, q = FUE[cor.indexOf(r)] || FUE[0]; world.add(r.a); r.a.scale.setScalar(0.8 * ES); const y = V.y; r.p0 = [V.x, y, V.z]; r.p1 = fuera ? [q[0], 0.42, q[1]] : [clamp(V.x + x * 3.2, -3.4, 3.4), 0.42, clamp(V.z + z * 3.2, -3.2, 3.2)]; r.sal = s; Object.assign(r, { e: 1, te: 0, h: 0, fu: fuera ? 1 : 0, mira: Math.atan2(-r.p1[0], -r.p1[2]) });
    if (ESP) return; sfx.kbonk?.(); tone(620, 0.3, 'triangle', 0.14, 0, 180); let3.pon(fuera ? '¡Fuera!' : '¡Al suelo!', V.x, y + 1.5, V.z, '#ff8fa8', 1.05); if (info.dedo && r.v <= 0) r.v = VI0; if (fuera) { r.alive = false; if (!vidas() && J.E.ph === 'go') finT = J.E.t() + 1.5; if (J.E.prac && !vidas()) cor.forEach((o) => { o.v = VI0; }); } J.envia?.(true);
  }
  // Fuera del toro: vuela, se queda en el suelo, vuelve corriendo y se sube de un salto
  function vuelta(r, dt) {
    r.te += dt; const [x0, y0, z0] = r.p0, [x1, y1, z1] = r.p1;
    if (r.e === 1) { const k = Math.min(1, r.te / VUE); r.x = lerp(x0, x1, k); r.z = lerp(z0, z1, k); r.y = lerp(y0, y1, k * k) + Math.sin(k * Math.PI) * (r.fu ? 2.6 : 1.3); if (k >= 1 && !r.gol) { r.gol = 1; splat(r.x, 0.5, r.z, r.fu ? '#ffe2a0' : '#ffb3cb', 10, 0.9); if (!ESP) sfx.ksplat?.(); } if (k >= 1 && !r.fu) r.y += Math.abs(Math.sin(Math.min(1, (r.te - VUE) * 2.6) * Math.PI)) * 0.4; if (r.te > (r.fu ? VUE + 0.3 : CAIDO)) { r.gol = 0; r.e = r.fu ? 3 : 2; r.te = 0; } return; }
    if (r.e === 2) { const l = Math.hypot(x1, z1) || 1, k = clamp(r.te / 0.8, 0, 1), cx = (x1 / l) * 1.5, cz = (z1 / l) * 1.5; r.x = lerp(x1, cx, k); r.z = lerp(z1, cz, k); r.y = y1; r.rv = k < 1 ? 3.6 : 0; if (k >= 1) { const u = clamp((r.te - 0.8) / (SUBE - 0.8), 0, 1); cue.updateWorldMatrix(true, false); V.set(0, SY, r.sz).applyMatrix4(cue.matrixWorld); r.x = lerp(cx, V.x, u); r.z = lerp(cz, V.z, u); r.y = lerp(y1, V.y, u) + Math.sin(u * Math.PI) * 0.8; } if (r.te >= SUBE) { monta(r); r.inv = 1.4; r.ag = 1; r.can = 0; if (!ESP) sfx.hop(); } }
  }
  // ---------- Bots ----------
  function maneja(dt) {
    const L = info.dedo ? 1 : lv(jefe.p); T.nt -= dt;
    if (T.nt <= 0) {
      const q = Math.random(), m = cor.filter((r) => !r.e), inc = m.reduce((s, r) => s + r.b, 0) / Math.max(1, m.length); T.nt = [1.5, 1.3, 1.2][L] * rand(0.75, 1.4);
      if (q < [0.36, 0.5, 0.6][L] && T.cs <= 0) { info.dedo?.toca(SOLO, '#pqbt', 220); salta(); T.nt = Math.min(T.nt, 0.8); } else if (q < [0.48, 0.68, 0.8][L] && T.cf <= 0 && Math.abs(T.w) > 2.6) { info.dedo?.toca(SOLO, '#pqb2', 220); frena(); } else T.dir = Math.random() < [0.6, 0.78, 0.9][L] ? (L && Math.abs(inc) > 0.25 && Math.random() < 0.6 ? Math.sign(inc) : -Math.sign(T.dir)) : T.dir; T.fu = rand(0.72, 1);
    } T.ix = T.dir * T.fu; jefe.ix = T.ix;
  }
  function aguanta(r, dt) {
    const L = lv(r.p); r.we += (T.w - r.we) * (1 - Math.exp(-dt / [0.29, 0.26, 0.23][L])); r.be = (r.be || 0) + (r.b - (r.be || 0)) * (1 - Math.exp(-dt / [0.14, 0.13, 0.12][L])); if ((r.ta -= dt) <= 0) { r.ta = rand(0.25, 0.6); r.ru = rand(-1, 1) * [0.3, 0.26, 0.23][L]; }
    const u = -((EMP * r.we) / VMAX + CON * r.be * 1.5 + r.vb * [0.3, 0.5, 0.7][L]) / CON + r.ru, f = Math.abs(u) > (r.ix ? 0.3 : 0.48) ? Math.sign(u) : 0; if (f !== r.ix && (r.rt = (r.rt || 0) - dt) <= 0) { r.ix = f; r.rt = [0.16, 0.1, 0.06][L] * rand(0.6, 1.4); }
    if (T.sal >= 0 && !T.dado && !r.ap) r.ap = Math.random() < [0.42, 0.45, 0.5][L] ? 1 : 2; const h = T.sal >= AVI - [0.12, 0.22, 0.3][L] && T.sal < AVI + 0.14 && r.ap === 1 ? 1 : 0; if (h !== r.h) { r.h = h; info.dedo?.pon(r.p.id, '#pqbt', !!h); }
  }
  // ---------- En el móvil de quien maneja el toro ----------
  if (ESP) {
    J.recibe = (l) => {
      (l.tr || []).forEach(([, b, v, e, ag, can, h], i) => { const r = cor[i]; if (!r) return; r.tb = b / 100; r.v = v; r.h = h; r.can = can; r.ag = ag / 100; if (e === 1 && !r.e) { r.b = r.tb; cae(r); vibrate([30, 30, 70]); } else if (!e && r.e) { monta(r); r.inv = 1; } else if (e === 3 && r.e !== 3) { r.e = 3; r.te = 0; const q = FUE[i]; world.add(r.a); r.a.scale.setScalar(0.8 * ES); r.x = q[0]; r.y = 0.42; r.z = q[1]; } });
      if (l.tb) { const [a, w, sal, loco] = l.tb; T.ta = a / 100; T.w = w / 50; if (sal && T.sal < 0) { T.sal = 0; T.dado = 0; bufa(); } T.loco = loco; }
    };
    J.sigue = (dt) => { T.a += T.w * dt; const d = ((((T.ta || 0) - T.a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI; T.ta = (T.ta || 0) + T.w * dt; T.a += d * (1 - Math.exp(-dt * 9)); if (T.sal >= 0) { T.sal += dt; if (T.sal > AVI + BRI) T.sal = -1; } for (const r of cor) { if (r.e) vuelta(r, dt); else r.b += ((r.tb || 0) - r.b) * (1 - Math.exp(-dt * 12)); r.inv = Math.max(0, r.inv - dt); } T.ix = jefe.ix = ESP.mando?.()[0] || 0; };
    vistaFija(stage, [[-3.9, 0, -3.2], [3.9, 0, -3.2], [-3.4, 0, 3.6], [3.4, 0, 3.6], [0, 4.1, 0]], 24, CON_DOS);
  }
  // ---------- Lo que pasa ----------
  function sim(dt, t) {
    T.cs = Math.max(0, T.cs - dt); T.cf = Math.max(0, T.cf - dt);
    if (VI && !T.loco) { T.lt -= dt; if (T.lt <= 0) { T.loco = 3.4; T.lw = VMAX * 1.12 * (Math.random() < 0.5 ? 1 : -1); T.nt = 0.8; sfx.alert?.(); J.envia?.(true); } }
    if (T.loco > 0) { T.loco = Math.max(0, T.loco - dt); T.nt -= dt; if (T.nt <= 0) { T.nt = rand(0.6, 1.1); T.lw = -Math.sign(T.lw) * VMAX * rand(0.9, 1.15); if (Math.random() < 0.45) { T.cs = 0; salta(1); } } if (!T.loco) { T.lt = rand(8, 11); T.nt = 0.5; J.envia?.(true); } } else if (jefe.p.bot) maneja(dt);
    const o = T.loco > 0 ? T.lw : T.ix * VMAX * (0.86 + 0.14 * Math.min(1, t / 40)); if (T.fre > 0) { T.fre -= dt; T.w *= Math.exp(-dt * 16); } else T.w += clamp(o - T.w, -ACE * dt, ACE * dt); T.a += T.w * dt;
    if (T.sal >= 0) { T.sal += dt; if (!T.dado && T.sal >= AVI) brinca(); if (T.sal > AVI + BRI) T.sal = -1; }
    for (const r of cor) {
      if (r.e) { if (r.e < 3) vuelta(r, dt); continue; } r.inv = Math.max(0, r.inv - dt); if (r.p.bot) aguanta(r, dt); const h = r.h && !r.can; r.ag = clamp(r.ag + (h ? -dt / 2.1 : dt / 2.1), 0, 1); if (r.ag <= 0) r.can = 1; else if (r.ag > 0.4) r.can = 0;
      const q = (r.inv > 0 ? 0.15 : 1) * (0.85 + 0.75 * Math.min(1, t / TOPE) ** 2); r.vb += (-REC * r.b + (EMP * q * T.w) / VMAX * (h ? 0.55 : 1) + CON * r.ix * (h ? 0.55 : 1)) * dt; r.vb *= Math.exp(-(h ? 3.4 : ROZ) * dt); r.b += r.vb * dt; if (r.inv > 0) r.b = clamp(r.b, -0.8, 0.8); if (Math.abs(r.b) >= 1) cae(r);
    }
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', k = T.sal < 0 ? 0 : T.sal, ag = k > 0 && k < AVI ? Math.sin(Math.min(1, k / 0.16) * Math.PI / 2) : 0, br = k >= AVI ? (k - AVI) / BRI : 0;
    T.h = lerp(T.h, ag ? -0.3 : br ? Math.sin(br * Math.PI) * 0.95 : 0, 1 - Math.exp(-dt * 22)); T.pit = lerp(T.pit, ag ? 0.16 : br ? (br < 0.45 ? -0.5 : 0.34) : Math.sin(t * 2.1) * 0.03, 1 - Math.exp(-dt * 16)); const te = ag ? Math.sin(t * 60) * 0.03 : T.fre > 0 ? Math.sin(t * 70) * 0.03 : 0;
    toro.position.y = TY + T.h; toro.rotation.y = T.a; cue.rotation.set(T.pit, te, clamp(-T.w * 0.035, -0.2, 0.2)); const on = Math.floor(t * (T.loco > 0 ? 9 : 2.4)) % 2; luces[0].visible = on === 0; luces[1].visible = on === 1; halo.material.opacity = T.loco > 0 ? 0.35 + Math.sin(t * 16) * 0.2 : 0; halo.visible = T.loco > 0;
    if (!fin && J.E.go) warn(T.loco > 0 ? '¡Toro desbocado!' : ag ? '¡Agarraos!' : ''); else if (!J.E.go) warn('');
    { const r = jefe, u = r.u, ry = Math.atan2(-CAB[0], -CAB[1]), ti = T.ix; animateAnimal(r.a, t, 0, r.gana ? 2 : T.loco > 0 ? -1 : 0, 0); r.sh.visible = false; r.a.position.set(CAB[0] - Math.sin(ry) * 0.18, 0.9, CAB[1] - Math.cos(ry) * 0.18); r.a.rotation.y = ry; if (!r.gana) { u.arms[0].rotation.set(-1.25, 0, 0.1 + ti * 0.3); u.arms[1].rotation.set(-1.25 - (T.sal >= 0 && T.sal < 0.3 ? 0.5 : 0), 0, -0.1 + ti * 0.3); } pal[0].rotation.z = -ti * 0.6; pal[1].rotation.x = T.sal >= 0 && T.sal < 0.35 ? 0.6 : T.fre > 0 ? -0.5 : 0; }
    for (const r of cor) {
      const u = r.u; r.uy = Math.max(0, (r.uy || 0) - dt); animateAnimal(r.a, t + r.i, 0, r.gana ? 2 : r.e === 3 || r.uy > 0 ? -1 : 0, 0); r.star.visible = r.e === 1 && r.te > VUE && !r.fu; if (r.star.visible) r.star.rotation.y = t * 5;
      if (!r.e) { r.a.position.set(-r.b * 0.12, SY + (br ? Math.sin(br * Math.PI) * (r.h ? 0.04 : 0.24) : 0), r.sz); r.a.rotation.set(-T.pit * 0.7 + (r.h ? 0.28 : 0), 0, r.b * 0.98); const g = r.h && !r.can; if (!r.gana) { u.arms[0].rotation.set(-1.25, 0, g ? 0.2 : 0.1); if (g) u.arms[1].rotation.set(-1.25, 0, -0.2); else u.arms[1].rotation.set(0, 0, 2.2 + Math.sin(t * 6 + r.i) * 0.25 - r.b * 0.5); } parpadea(r, r.inv > 0 && J.E.go && !fin, t); continue; }
      parpadea(r, false); r.sh.visible = true; r.sh.position.set(r.x, r.e === 3 ? 0.05 : 0.4, r.z); r.a.position.set(r.x, r.y, r.z);
      if (r.e === 1) { const q = Math.min(1, r.te / VUE), l = r.te < VUE ? 0 : 1; r.a.rotation.set(l && !r.fu ? -1.35 * clamp((CAIDO - r.te) / 0.25, 0, 1) : -q * 6.28, r.mira, 0); u.arms[0].rotation.set(0, 0, -2.2 - Math.sin(t * 16) * 0.3); u.arms[1].rotation.set(0, 0, 2.2 + Math.sin(t * 16) * 0.3); }
      else if (r.e === 2) { r.a.rotation.set(0, giro(r.a.rotation.y, Math.atan2(-r.p1[0], -r.p1[2]), dt * 14), 0); trot(r, u, dt, r.rv || 0, !r.rv); }
      else { r.a.rotation.set(0, FUE[cor.indexOf(r)][2], 0); if (vidas() > 0) { u.arms[0].rotation.set(0, 0, -2 - Math.sin(t * 7 + r.i) * 0.3); u.arms[1].rotation.set(0, 0, 2 + Math.sin(t * 7 + r.i) * 0.3); } }
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c, solo = mg.tm[0][0] === mine.id; css(); estilo();
  if (c.first) { if (solo) mandoVista(c, 'to', 'SALTA', 'Gira el toro', play, '#ff4d6d', '', 'FRENA', '#3f8cff', 'h'); else mandoCorre(c, 'to', 'AGARRA<i class="uncd"></i>', 'Inclínate', '<div class="pqlv" id="tolv"><i></i></div>', 'h'); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', [, , sal, loco, cs, cf] = lv.tb || [0, 0, 0, 0, 0, 0], [n, tot] = lv.nt || [0, 6]; g.v3?.pon(lv);
  if (solo) { recarga(el, loco ? 1 : cs / 100); recarga(el, loco ? 1 : cf / 100, '#pqb2'); estado(el, lv.ph === 'end' ? 'Mira la pantalla' : !jug ? '¡Que no quede nadie!' : loco ? '¡No hay quien lo maneje!' : tot - n === 1 ? '¡Solo queda una vida!' : `Caídas: ${n} de ${tot}`, jug && loco ? 'mal' : tot - n === 1 ? 's' : ''); return; }
  const y = (lv.tr || []).find((x) => x[0] === mine.id); if (!y) return; const [, b, v, e, ag, can] = y, bt = el.querySelector('#pqbt'), ma = el.querySelector('#tolv i'); ma.style.left = `${50 + b * 0.45}%`; if (e === 1 && g.e !== 1) vibrate([180, 40, 90]); if (sal && !g.sal && !e) vibrate([50, 30, 50]); g.e = e; g.sal = sal;
  bt.classList.toggle('vac', !!can || e > 0); bt.querySelector('.uncd').style.setProperty('--p', 100 - ag);
  estado(el, lv.ph === 'end' || e === 3 ? 'Mira la pantalla' : !jug ? '¡Preparados!' : e ? (v === 1 ? '¡Al suelo! Te queda una vida' : '¡Al suelo! Vuelves a subir') : can ? 'Sin fuerza: suelta y descansa' : sal ? '¡AGARRA, que salta!' : loco ? '¡Toro desbocado!' : Math.abs(b) > 55 ? '¡Te caes! Pulsa la otra flecha' : 'Pulsa la flecha del lado al que gira', jug && (e || can || sal || Math.abs(b) > 55) ? 'mal' : '');
}
