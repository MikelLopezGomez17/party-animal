// Cocos a la boca (todos contra el cangrejo gigante): sale del mar delante de la playa y va de lado a lado. Se cogen cocos de la arena pasando por encima (uno cada vez) y se tiran
// con el botón: si tiene la boca abierta y se está delante, se lo traga y pierde vida; cerrada, rebotan. Si le entran varios casi a la vez se atraganta: se queda con la boca abierta
// y cada coco le hace el doble. Con la boca cerrada pega pinzazos donde se ve la sombra, que aturden y hacen soltar el coco. Cuanta menos vida, más deprisa va.
import * as THREE from './vendor/three.module.min.js';
import { bag, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { rand, clamp, lerp, vibrate, wait } from './mgkit.js';
import { css, splats, trot, giro, mandoCorre, estado, aviso, separa } from './mgequipo.js';
import { SOL, lisa, disco, isla, pintaArena, figuras, nivel, leeMando, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ } from './decor.js';
import { css as cssJ, jefe, vida, barra, ponBarra, premio } from './mgjefe.js';
import { performance } from './reloj.js';

const AX = 7.3, Z0 = -2.2, Z1 = 2.3, TOPE = 65, VEL = 4.7, RP = 1.45, NC = 30;   // media playa a lo ancho, de dónde a dónde a lo hondo, tiempo, velocidad, radio del pinzazo y cocos que se dibujan
const VIDA = { 2: 22, 3: 33, 4: 47 }, TAM = 1.42, CZ = -8.5, CY = -0.5;   // cocos que aguanta según cuántos juegan, tamaño del cangrejo, a qué distancia está y lo hundido que va
const CERRADA = [2.5, 2.1, 1.8], ABIERTA = [2.9, 2.5, 2.1], AVISA = [1.15, 1, 0.85], PASO = [0.5, 0.68, 0.88];   // por fases: cuánto tiene la boca cerrada y abierta, cuánto avisa la sombra y lo deprisa que va de lado a lado

export async function play(stage, info) {
  css(); cssJ();
  const S = stage.scene, lv = nivel(info), LENTO = [3.6, 2.6, 1.3], world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = aviso(stage), barraV = vida(stage), N = info.pl.length;
  S.background = new THREE.Color('#ffc79a'); S.add(world); isla(world, clock, 16, 4.6, 3.8); cieloCoco(world); gaviotas(world, clock, 10, -30);
  // ---------- La playa ----------
  { const W = 24, H = 6.6, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(1800, 495, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 23); c.strokeStyle = 'rgba(190,128,70,.3)'; c.lineWidth = 7; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = rand(0.1, 0.9) * w, y = rand(0.15, 0.85) * h, a = rand(0, 6.3); for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + Math.cos(a) * k * 26, y + Math.sin(a) * k * 26, 8, a - 1, a + 1); c.stroke(); } } }), { suelo: true })); m.position.set(0, 0.004, 0); world.add(m); }
  { const d = decorado(LUZ.dia, 61); for (const s of [-1, 1]) d.prado(s * 13.2, -0.4, 2.6, 3.2).palmera(s * 10.4, -2.4, 5.2, 1.1, s > 0 ? 0.4 : 2.7, 1.2).palmera(s * 13.6, 0.6, 4.7, 1, s > 0 ? 0.3 : 2.8, 1.15).palmera(s * 11.7, 2.7, 4.1, 0.9, s > 0 ? 0.5 : 2.6, 1).antorcha(s * 8.7, -2.7, 1.8).antorcha(s * 8.9, 2.7, 1.8).roca(s * 11.9, -3.4, 1.2).mata(s * 12.4, -1.2, 1, 0, 2).mata(s * 10.2, 1, 0.8, 0, 1).barril(s * 9.5, -0.4, 0.85).caja(s * 10.4, -0.9, 0.75).flores(s * 11.4, 0.4, 0.8, 6);
    d.sombrilla(-9.6, 1.4, '#ff4d6d', '#fff6e6').sombrilla(9.9, 1.9, '#3f9bff', '#fff6e6').toalla(9.2, 3.2, 0.4).conchas(-5.4, 3.3, 2.2, 8).conchas(4.6, 3.4, 2, 7).estrella(-2.4, 3.5, 0.3, '#ff7f6a').estrella(6.9, 3.1, 0.28, '#ffb347').castillo(1.2, 3.6, 0.8).cubo(2.5, 3.5, '#2f9bff');
    d.isla(-17.5, -13, 2.6).penon(-17.5, -13.4, 4.4, 5, 3.4, 0, 5).isla(18, -12, 2.4).penon(18.2, -12.4, 4, 4.4, 3.2, 0, 5).boya(-8.6, -5.6).boya(8.8, -5.4).horizonte(-46, 1, -0.4); d.mete(world, clock); }
  world.add(motes(clock, { n: 26, box: [-10, 10, 0.3, 6, -8, 4], vel: [0.35, 0.06, 0], cols: ['#fff6d8', '#ffe9b0'], alpha: 0.6 }));
  // ---------- El cangrejo ----------
  const H = jefe(stage, world, { s: TAM, y: CY, z: CZ, splat }), K = H.K, BY = 1.06 * TAM + CY, BZ = CZ + 2.55 * TAM;   // a qué altura y a qué distancia tiene la boca
  const sombras = [0, 1, 2].map(() => { const g = new THREE.Group(), a = new THREE.Mesh(disco, lisa('#5a2030', 0.42)), b = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), lisa('#ff2f4a', 0.95)); a.position.y = 0.03; b.position.y = 0.045; g.add(a, b); g.visible = false; world.add(g); return { g, a, b }; });
  const mira = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 36), lisa('#ffd23f', 0.9)); mira.visible = false; world.add(mira);
  // ---------- Cocos ----------
  const cB = bag(SOL); cB.add(D.ball, '#9a6236', [0, 0, 0], 0.31, null, { low: '#6a3f22' }).add(D.dot, '#2a160a', [-0.1, 0.22, 0.19], 0.05).add(D.dot, '#2a160a', [0.1, 0.22, 0.19], 0.05).add(D.dot, '#2a160a', [0, 0.1, 0.29], 0.05); const cM = new THREE.MeshBasicMaterial({ vertexColors: true }); cM.userData.outlineParameters = { thickness: 0.0032, color: [0.114, 0.106, 0.227], alpha: 1, visible: true };
  const cI = new THREE.InstancedMesh(cB.geo(), cM, NC), sI = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), lisa('#5a3420', 0.3), NC), O = new THREE.Object3D(), MT = new THREE.Matrix4(); cI.frustumCulled = sI.frustumCulled = false; world.add(cI, sI);
  const rig = figuras(stage, info, world, 0.7), byPid = new Map(rig.map((r) => [r.p.id, r]));
  camara(stage, 1.62, 8.4, 13.1, [0, 1.75, -3.3], 1, 1.95);
  // ---------- Estado ----------
  const cocos = [], ata = [], st = { vi: 1, vt: 1, bo: 0, bt: 0, an: 0, x: 0, vx: 0, hits: [], sac: 0, cae: 0, no: 0, tr: 0, br: 0, fin: false };   // bo: 0 cerrada, 1 abierta, 2 atragantado
  const fase = () => (st.vi > st.vt * 0.67 ? 0 : st.vi > st.vt * 0.34 ? 1 : 2);
  const J = {
    id: 'boca', world, rig, st, cocos, ata, H, T: TOPE, clock, ms: 90, titulo: 'Cocos a la boca', sub: 'Todos contra el cangrejo gigante', ayuda: 'Coge un coco, ponte delante de su boca y tíralo cuando la abra · Huye de las sombras', ya: '¡A por él!',
    prepara() {
      Object.assign(st, { vt: VIDA[N] || 33, vi: VIDA[N] || 33, bo: 0, bt: 1.6, an: 0, x: 0, vx: 0, hits: [], sac: 0, cae: 0, no: 0, tr: 0, br: 0, fin: false }); cocos.length = ata.length = 0; warn(''); barraV.pon(1, false); H.pon(J.E?.ph === 'intro' || !J.E ? 'sale' : 'lucha');
      for (let i = 0; i < N + 3; i++) cae(true); rig.forEach((r, i) => { Object.assign(r, { x: (i - (N - 1) / 2) * 2.6, z: 0.9, vx: 0, vz: 0, stun: 0, inv: 0, co: false, pts: 0, want: -1, ix: 0, iz: 0, ti0: 0, pa: 0, me: null, nt: 0, hu: new Map(), rx: 0, es: 0 }); r.a.rotation.set(0, Math.PI, 0); });
    },
    marca: () => info.teams.map((t) => String(byPid.get(t.ids[0]).pts)), lider: () => { const m = Math.max(...rig.map((r) => r.pts)); return m ? rig.filter((r) => r.pts === m).map((r) => r.ti) : []; }, rec: (r) => r.pts, valor: (id) => byPid.get(id).pts,
    vence: () => st.vi <= 0, acaba: () => { st.fi = J.E.t(); return st.vi <= 0 && !info.dedo; }, dat: () => `${st.vi <= 0 ? 'vencido' : 'se escapa'} en ${(st.fi || 0).toFixed(0)} s, le quedan ${st.vi}/${st.vt}, ${rig.map((r) => r.pts).join('-')}, tirados ${st.tr}, rebotes ${st.br}, golpes ${rig.map((r) => r.go || 0).join('-')}`,
    vivo: () => ({ bo: st.bo, vi: Math.round((st.vi / st.vt) * 100), co: rig.filter((r) => r.co).map((r) => r.p.id), au: rig.filter((r) => r.stun > 0).map((r) => r.p.id) }),
    final: (rank) => (rank.ok ? { big: '¡Cangrejo vencido!', sub: `Se ha tragado ${st.vt} cocos` } : { big: '¡Se escapa!', sub: `Le quedaba un ${Math.max(1, Math.round((st.vi / st.vt) * 100))} % de vida` }),
    async cierre() { warn(''); ata.length = 0; st.fin = true; const ok = st.vi <= 0; H.pon(ok ? 'ko' : 'huye'); if (ok) { sfx.kcheer(); for (const r of rig) r.fe = true; await wait(1900); premio(H, splat); await wait(1200); } else await wait(2500); }, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'bc') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  function cae(ya) { for (let k = 0; k < 16; k++) { const x = rand(-AX + 0.5, AX - 0.5), z = rand(Z0 + 0.3, Z1 - 0.2); if (cocos.some((q) => q.m !== 'vuela' && Math.hypot(q.x - x, q.z - z) < 1.3) || (ya && rig.some((r) => Math.hypot(r.x - x, r.z - z) < 1.4))) continue; cocos.push({ m: 'suelo', x, z, y: ya ? 0.3 : 8.5, vx: 0, vy: 0, vz: 0, r: rand(0, 6) }); return; } }
  function tira(r) {
    r.co = false; r.ti0 = 0.32; r.pa = LENTO[lv(r.p)] * rand(0.6, 1.4); st.tr++; const d = 0.56 + (r.z - Z0) * 0.035, dx = st.x + st.vx * d - r.x; cocos.push({ m: 'vuela', q: r, x: r.x, y: 1.9, z: r.z, x0: r.x, z0: r.z, x1: r.x + clamp(dx, -1.2, 1.2) * 0.55, t: 0, d, r: rand(0, 6), vx: 0, vy: 0, vz: 0 });
    sfx.kthrow(); tone(300, 0.14, 'triangle', 0.12, 0, 640);
  }
  function traga(q) {
    const r = q.q, k = st.bo === 2 ? 2 : 1; r.pts += k; st.vi = Math.max(info.dedo ? st.vt * 0.36 : 0, st.vi - k); K.golpe(); barraV.pon(st.vi / st.vt); let3.pon(k > 1 ? '+2' : '+1', q.x1, BY + 2.2, BZ + 0.4, r.p.co, k > 1 ? 1.7 : 1.35); splat(q.x1, BY, BZ + 0.3, '#ff9a4a', 9, 1); splat(q.x1, BY, BZ + 0.3, '#ffffff', 5, 0.9); sfx.good(); tone(210, 0.16, 'square', 0.12, 0, 90);
    const now = J.E.t() || clock.value; st.hits = st.hits.filter((h) => now - h.t < 1.35); if (!st.hits.some((h) => h.r === r)) st.hits.push({ t: now, r }); else st.hits.push({ t: now, r: null });
    if (st.bo === 1 && st.no <= 0 && st.hits.length >= (N > 3 ? 3 : 2) && new Set(st.hits.map((h) => h.r).filter(Boolean)).size > 1) { st.bo = 2; st.bt = 3.2; st.no = 9; st.hits = []; warn('¡Se atraganta! ¡Cada coco vale el doble!'); tone(520, 0.5, 'sawtooth', 0.14, 0, 90); H.sacude = 0.6; } J.envia?.(true);
  }
  function ataca(n) { const l = [...rig].sort(() => Math.random() - 0.5).sort((a, b) => (b.co ? 1 : 0) - (a.co ? 1 : 0)), f = fase(); let br = Math.random() < 0.5 ? 0 : 1; for (let i = 0; i < n; i++) { const r = l[i % l.length], x = clamp(r.x + r.vx * 0.35 + rand(-0.3, 0.3), -AX + 0.3, AX - 0.3); br = n > 1 ? (i ? 1 - br : x > st.x ? 1 : 0) : x > st.x ? 1 : 0; ata.push({ i: br, x, z: clamp(r.z + r.vz * 0.3, Z0 + 0.4, Z1 - 0.3), t: -i * 0.45, av: AVISA[f], ya: false }); } }
  function golpeado(r, a) { if (r.stun > 0 || r.inv > 0) return; r.go = (r.go || 0) + 1; r.stun = 1.45; r.inv = 2.3; const dx = r.x - a.x, dz = r.z - a.z, l = Math.hypot(dx, dz) || 1; r.vx = (dx / l) * 7; r.vz = (dz / l) * 5; if (r.co) { r.co = false; cocos.push({ m: 'suelo', x: r.x, z: r.z, y: 1.8, vx: rand(-2, 2), vy: 4, vz: rand(-1, 1), r: 1, no: 0.8 }); } sfx.kbonk(); J.envia?.(true); }
  // ---------- Los bots ----------
  function piensa(r, dt) {
    const L = lv(r.p); r.pa -= dt; r.nt -= dt; r.rx -= dt; let mx = 0, mz = 0; const va = (x, z, v = 1) => { const dx = x - r.x, dz = z - r.z, l = Math.hypot(dx, dz); if (l > 0.16) { const k = Math.min(1, l * 1.7) * v; mx = (dx / l) * k; mz = (dz / l) * k; } return l; }, corre = [0.78, 0.92, 1][L];
    // Se aparta de la sombra, si la ha visto
    for (const a of ata) { if (a.ya || a.t < 0.12) continue; if (!r.hu.has(a)) r.hu.set(a, Math.random() < [0.42, 0.72, 0.93][L]); const dx = r.x - a.x, dz = r.z - a.z, d = Math.hypot(dx, dz); if (r.hu.get(a) && d < RP + 0.65) { const s = Math.abs(dx) < 0.25 ? (r.x > 0 ? -1 : 1) : Math.sign(dx); r.ix = s; r.iz = clamp(dz, -0.6, 0.6); return; } }
    if (r.co) {
      if (r.nt <= 0) { r.nt = rand(0.5, 1); r.es = rand(-1, 1) * [1.1, 0.6, 0.25][L]; } const hu = (r.i - (N - 1) / 2) * 0.72, x = clamp(st.x + st.vx * 0.5 + r.es + hu * 0.8, -AX, AX); va(x, -1.5 + (r.i % 2) * 0.7, corre); const e = Math.abs(st.x + st.vx * 0.55 - r.x);
      if (st.bo > 0 && K.b > 0.35) { if (r.ab === undefined || r.ab < 0) r.ab = rand(0.08, 0.2) + [0.5, 0.25, 0.08][L]; r.ab -= dt; if (r.ab <= 0 && e < [1.9, 1.7, 1.55][L] && st.bt > 0.45 && r.rx <= 0) { r.want = performance.now(); r.rx = 0.5; } } else { r.ab = undefined; if (L === 0 && e < 1.2 && Math.random() < dt * 0.22) r.want = performance.now(); }
    } else if (r.pa > 0) va(clamp(r.x, -5, 5), 0.6 + (r.i % 2) * 0.9, 0.5); else {
      if (r.nt <= 0 || !r.me || !cocos.includes(r.me) || r.me.m !== 'suelo') { r.nt = rand(0.35, 0.7) + [0.3, 0.12, 0][L]; let m = null; for (const q of cocos) if (q.m === 'suelo' && q.y < 4) { const d = Math.hypot(q.x - r.x, q.z - r.z) + Math.abs(q.x - st.x) * 0.25 + (rig.some((o) => o !== r && !o.co && o.me === q) ? 3.5 : 0) + rand(0, [2, 0.8, 0.2][L]); if (!m || d < m.d) m = { d, q }; } r.me = m?.q || null; } if (r.me) va(r.me.x, r.me.z, corre); else va(st.x, 0.5, 0.5);
    }
    r.ix = lerp(r.ix, mx, Math.min(1, dt * 10)); r.iz = lerp(r.iz, mz, Math.min(1, dt * 10));
  }
  function sim(dt) {
    const now = performance.now(), f = fase(); st.no -= dt;
    // Va de lado a lado; atragantado, se queda quieto
    const x0 = st.x; if (st.bo !== 2 && !st.fin) st.an += dt * PASO[f]; st.x = Math.sin(st.an) * 3.5 + Math.sin(st.an * 2.3) * 0.7; st.vx = lerp(st.vx, (st.x - x0) / Math.max(1e-3, dt), Math.min(1, dt * 12)); H.x = st.x;
    if ((st.bt -= dt) <= 0 && st.vi > 0) { if (st.bo) { if (st.bo === 2) warn(''); st.bo = 0; st.bt = CERRADA[f] * rand(0.9, 1.1); tone(150, 0.1, 'square', 0.12, 0, 80); ataca(f ? 2 : N > 2 ? 2 : 1); } else { st.bo = 1; st.bt = ABIERTA[f] * rand(0.92, 1.08); st.hits = []; hiss(0.5, 0.16, 'bandpass', 300, 0, 1100); tone(95, 0.45, 'sawtooth', 0.12, 0, 170); if (f === 2) ataca(1); } J.envia?.(true); }
    for (let i = ata.length - 1; i >= 0; i--) { const a = ata[i]; a.t += dt; if (a.t > a.av + 0.07 && !a.ya) { a.ya = true; st.sac = 0.4; splat(a.x, 0.1, a.z, '#ffe9b0', 22, 1.25); sfx.stamp(); hiss(0.25, 0.25, 'lowpass', 700, 0, 120); tone(80, 0.25, 'sine', 0.25, 0, 36); for (const r of rig) if (Math.hypot(r.x - a.x, r.z - a.z) < RP + 0.12) golpeado(r, a); } if (a.t > a.av + 0.62) ata.splice(i, 1); }
    // Cocos
    st.cae -= dt; const hay = cocos.filter((q) => q.m === 'suelo').length; if (st.cae <= 0 && hay < N + 3) { st.cae = hay < N ? 0.35 : 0.8; cae(); }
    for (let i = cocos.length - 1; i >= 0; i--) {
      const q = cocos[i]; q.no = (q.no || 0) - dt; if (q.m === 'vuela') {
        q.t += dt; const k = Math.min(1, q.t / q.d); q.x = lerp(q.x0, q.x1, k); q.z = lerp(q.z0, BZ, k); q.y = lerp(1.9, BY, k) + Math.sin(k * Math.PI) * 1.5; if (k < 1) continue; const e = Math.abs(q.x1 - st.x);
        if (st.bo && K.b > 0.4 && e < 1.45) { cocos.splice(i, 1); traga(q); continue; } if (e > 3.3 * TAM) { splat(q.x, -0.3, q.z, '#d8f8ff', 10, 1); sfx.splash(); cocos.splice(i, 1); continue; }
        st.br++; K.golpe(0.4); tone(170, 0.09, 'square', 0.12, 0, 240); splat(q.x, q.y, q.z + 0.2, '#ffffff', 5, 0.8); if (e < 1.6 && !st.bo) let3.pon('¡Cerrada!', q.x, BY + 1.7, BZ + 0.5, '#ffffff', 0.95); Object.assign(q, { m: 'suelo', vx: rand(-2.4, 2.4), vy: rand(4.5, 6), vz: rand(5, 7), no: 0.5 }); continue;
      }
      if (q.y > 0.3 || q.vy > 0) { q.vy -= 15 * dt; q.y += q.vy * dt; q.x += q.vx * dt; q.z += q.vz * dt; if (q.y < 0.3 && q.z > Z0 - 1) { q.y = 0.3; q.vy = q.vy < -3 ? -q.vy * 0.34 : 0; q.vx *= 0.5; q.vz *= 0.4; if (q.vy) tone(200, 0.05, 'triangle', 0.05, 0, 130); else q.vx = q.vz = 0; } else if (q.y < -0.5) { cocos.splice(i, 1); continue; } } q.x = clamp(q.x, -AX, AX); if (q.y <= 0.31 && q.vy === 0) q.z = clamp(q.z, Z0, Z1);
      if (q.no <= 0 && q.y < 1.7) { const r = rig.find((o) => !o.co && o.stun <= 0 && Math.hypot(o.x - q.x, o.z - q.z) < 0.78); if (r) { r.co = true; r.ab = undefined; cocos.splice(i, 1); tone(480, 0.08, 'triangle', 0.13, 0, 760); J.envia?.(true); } }
    }
    // Quien juega
    for (const r of rig) {
      r.stun -= dt; r.inv -= dt; r.ti0 -= dt; if (r.p.bot && r.stun <= 0) piensa(r, dt); const qu = r.stun > 0, v = VEL * (r.co ? 0.92 : 1), k = 1 - Math.exp(-dt * (qu ? 3.5 : 12)), m = Math.max(1, Math.hypot(r.ix, r.iz)); r.vx = lerp(r.vx, qu ? 0 : (r.ix / m) * v, k); r.vz = lerp(r.vz, qu ? 0 : (r.iz / m) * v, k); r.x = clamp(r.x + r.vx * dt, -AX, AX); r.z = clamp(r.z + r.vz * dt, Z0, Z1);
      if (r.want > 0 && now - r.want < 260 && !qu) { r.want = -1; if (r.co) tira(r); }
    } separa(rig, 0.44); for (const r of rig) { r.x = clamp(r.x, -AX, AX); r.z = clamp(r.z, Z0, Z1); }
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    let3.pinta(dt); barraV.paso(dt); st.sac = Math.max(0, st.sac - dt); const fin = st.fin, tb = st.sac + H.sacude * 0.4; world.position.y = tb > 0 ? Math.sin(t * 62) * 0.09 * tb : 0;
    if (H.fase === 'lucha') {
      K.boca = st.bo ? 1 : 0; K.furia = st.bo === 2 ? 0 : [0.35, 0.7, 1][fase()]; K.tiembla = st.bo === 2 ? 1 : 0; H.descanso(t); K.vel = 9; if (st.bo === 2) H.enAlto(t); const o = ata[0]; if (o) K.mira.set(o.x, 1, o.z); else { const l = rig.filter((r) => r.co)[0] || rig[0]; K.mira.set(l.x, 1.4, l.z); }
      for (const a of ata) { if (a.t < 0) continue; K.vel = 16; const ab = a.t < a.av; if (ab) H.mano(a.i, a.x, 9.4 + Math.sin(t * 22) * 0.08, a.z - 1.6, [2.72, 0, 0], 0.9); else { K.vel = 34; H.mano(a.i, a.x, 5.2, a.z - 1.25, [2.92, 0, 0], 0.12); } }
    } else { K.vel = 9; K.tiembla = 0; }
    if (H.fase !== 'lucha' && H.fase !== 'sale') H.x += (st.x - H.x) * 0.1; H.paso(dt, t);
    sombras.forEach((s, i) => { const a = ata[i]; s.g.visible = !!a && a.t >= 0 && !a.ya; if (!s.g.visible) return; const k = clamp(a.t / a.av, 0, 1); s.g.position.set(a.x, 0, a.z); s.a.scale.setScalar(RP * (0.35 + 0.65 * k)); s.b.scale.setScalar(RP * (1.02 + 0.05 * Math.sin(t * 20))); });
    mira.visible = st.bo > 0 && H.fase === 'lucha'; if (mira.visible) { mira.position.set(st.x, BY + 0.05, BZ + 0.75); mira.scale.setScalar(2.05 + Math.sin(t * 11) * 0.12); mira.material.opacity = 0.55 + 0.35 * Math.sin(t * 11); mira.material.color.set(st.bo === 2 ? '#ff5fd0' : '#ffd23f'); }
    let n = 0, s = 0; const pon = (x, y, z, k, ry = 0, rx = 0) => { if (n >= NC) return; O.position.set(x, y, z); O.rotation.set(rx, ry, 0); O.scale.setScalar(k); O.updateMatrix(); cI.setMatrixAt(n++, O.matrix); }, som = (x, z, k) => { if (s < NC && z > Z0 - 2.4) sI.setMatrixAt(s++, MT.makeScale(k, 1, k).setPosition(x, 0.024, z)); };
    for (const r of rig) {
      const u = r.u, sp = Math.hypot(r.vx, r.vz), qu = r.stun > 0, fe = r.gana || r.fe; animateAnimal(r.a, t + r.i, 0, fe ? 2 : qu ? -1 : 0, 0); u.rig.position.y = 0; if (!fe && !qu) trot(r, u, dt, sp); const jy = fe ? Math.abs(Math.sin(t * 8 + r.i)) * 0.35 : 0; r.a.position.set(r.x, jy, r.z); r.sh.position.set(r.x, 0.03, r.z); r.sh.visible = true; r.star.visible = qu; r.star.rotation.y = t * 7; r.a.rotation.z = qu ? Math.sin(t * 9) * 0.12 : 0; r.a.visible = !(r.inv > 0 && !qu && !fin && Math.sin(t * 28) < -0.3);
      r.a.rotation.y = giro(r.a.rotation.y, fin ? (fe ? 0 : Math.PI) : sp > 0.6 && r.ti0 <= 0 ? Math.atan2(r.vx, r.vz) : Math.PI, dt * 11); if (r.co) { u.arms[0].rotation.set(-2.85, 0, 0.3); u.arms[1].rotation.set(-2.85, 0, -0.3); pon(r.x, 1.98 + jy + u.rig.position.y * 0.7, r.z, 1.12, r.i + t * 0.6); } else if (r.ti0 > 0) { const k = r.ti0 / 0.32; u.arms[0].rotation.set(-1.2 - k * 1.8, 0, 0); u.arms[1].rotation.set(-1.2 - k * 1.8, 0, 0); }
    }
    for (const q of cocos) { if (q.m === 'vuela') { pon(q.x, q.y, q.z, 1.15, t * 8, t * 13); som(q.x, q.z, 0.28); } else { const br = q.y > 0.35 || q.no > 0 ? 0 : Math.sin(t * 5 + q.r) * 0.04; pon(q.x, q.y + br, q.z, 1.06, q.r + t * 0.7, 0); som(q.x, q.z, q.y > 1.2 ? 0.16 + 0.1 * Math.abs(Math.sin(t * 9)) : 0.34); } }
    cI.count = n; sI.count = s; cI.instanceMatrix.needsUpdate = sI.instanceMatrix.needsUpdate = true;
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mine, lv } = c; css(); cssJ(); if (c.first) mandoCorre(c, 'bc', 'TIRA', 'Toca donde quieras y arrastra', barra());
  if (!lv) return; const yo = mine.id, co = (lv.co || []).includes(yo), au = (lv.au || []).includes(yo), jug = lv.ph === 'go' || lv.ph === 'prac', b = el.querySelector('#pqbt'); b.classList.toggle('vac', !co || au); ponBarra(el, (lv.vi ?? 100) / 100);
  if (au && !g.au) vibrate([90, 40, 160]); g.au = au; if (co && lv.bo && !g.ya) vibrate(35); g.ya = co && lv.bo > 0;
  estado(el, !jug ? '¡Mira la pantalla!' : au ? '¡Menudo pinzazo!' : lv.bo === 2 ? (co ? '¡Se atraganta! ¡TIRA!' : '¡Se atraganta! ¡Coge un coco!') : co ? (lv.bo ? '¡Ahora! ¡TIRA!' : 'Espera a que abra la boca') : 'Coge un coco', !jug ? '' : au ? 'mal' : co && lv.bo ? 's' : '');
}
