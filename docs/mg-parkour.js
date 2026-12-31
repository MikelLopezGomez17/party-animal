// Parkour extremo: una escalera de caracol de plataformas alrededor de una torre, dentro del volcán, con la lava subiendo detrás.
// Losas fijas, plataformas que van de lado a lado o suben y bajan, trampolines y ventiladores (los rojos empujan fuera, los verdes
// ayudan). Quien cae encima de otro lo aturde 2 s. Cada uno tiene dos vidas: a la segunda que toca la lava, fuera. Ganan todos los que llegan a la cima.
// La física y los bots están en pksim.js (pasos fijos de 1/60 con tiempo real y el camino desenrollado); aquí se enrolla, se dibuja y
// está el mando: el joystick va con lo que se ve en pantalla, dé la vuelta que dé la torre.
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, mesh, G, flat } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { MGDBG, wait, rand, clamp, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, liveSender, vibrate, nameTag, practice, dpad, holdBtn } from './mgkit.js';
import { buildVolcan, losa, lugar, slabMat, RA, RW } from './pkmundo.js';
import { P, makeCourse, newGame, newBrain, step, fanOn, alt, decided, LVS } from './pksim.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval } from './reloj.js';

const AN = 0.6;                       // tamaño de los animales
const COL = { fix: ['#c9b6b4', '#b7a4ab'], br: '#d9a56c', lat: '#4fd0e8', ver: '#ffc04d', pad: '#8a6bc4' };
const FANC = { side: '#ff5a4a', up: '#3ddc84', tail: '#3ddc84' };
const fmt1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');

function css() {
  if (document.getElementById('pkcss')) return;
  const st = document.createElement('style');
  st.id = 'pkcss';
  st.textContent = (self.PAz || String)(`
#cmg .pkst{font:400 clamp(18px,7cqmin - 2px,30px) "Lilita One",sans-serif;min-height:1.25em;flex:none}
.mgx .pkh{font-size:.78em;color:#e8264f;letter-spacing:1px}
#cmg .pktop{flex:none;width:100%;display:flex;align-items:center;justify-content:center;gap:4cqmin}#cmg .pkvi{font:400 clamp(22px,8cqmin - 2px,36px)/1 "Lilita One",sans-serif;color:#ff4b6e;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;letter-spacing:2px}#cmg .pkvi s{text-decoration:none;color:rgba(255,255,255,.28)}
#cmg .pkst.hot{color:#ffd23f}
#cmg .pkst.dead{color:#ff7a5a}
#cmg .pkrow{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:stretch}
#cmg .pkrow .dpz{flex:1.5;min-width:0}
#cmg .pkj{align-self:center;width:min(34cqw,62cqh,200px);background:radial-gradient(circle at 35% 30%,#ffd9a0,#ff8a2a 58%,#b84a0c)}
@container cmg (max-aspect-ratio:1/1){
  #cmg .pkrow{flex:1}
}
`);
  document.head.appendChild(st);
}

const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };

export async function play(stage, info) {
  css();
  const { pl, team, teams } = info;
  const S = stage.scene; stage.dentro = true;
  const moon = info.mg.vr === 1, course = makeCourse(1 + Math.floor(Math.random() * 1e6), moon);
  const lvs = [...(LVS[info.mg.lv] || LVS[1])].sort(() => Math.random() - 0.5);
  let nb = 0;
  const g = newGame(course, pl.map((p) => ({ id: p.id, team: team.get(p.id), bot: p.bot ? (p.away || p.cid ? 2 : lvs[nb++ % 4]) : 0 })));
  const PL = course.plats, NP = PL.length, FANS = course.fans;
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), E1 = new THREE.Euler(0, 0, 0, 'YXZ'), C1 = new THREE.Color();
  // Todo se piensa con el camino estirado (x hacia fuera, y altura, s avance) y se coloca enrollado en la torre
  const giraY = (s, ry = 0) => s / RA - Math.PI / 2 + ry;
  const pon = (o, x, y, s, ry = 0) => { lugar(x, y, s, o.position); o.rotation.y = giraY(s, ry); return o; };
  const setM = (im, i, x, y, z, sx, sy, sz) => { M4.compose(V1.set(x, y, z), Q4.identity(), V2.set(sx, sy, sz)); im.setMatrixAt(i, M4); };
  const setL = (im, i, x, y, s, sx, sy, sz) => { Q4.setFromEuler(E1.set(0, giraY(s), 0, 'YXZ')); M4.compose(lugar(x, y, s, V1), Q4, V2.set(sx, sy, sz)); im.setMatrixAt(i, M4); };
  const inst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; S.add(im); return im; };

  // ---------- Volcán: torre, pared del cráter, lava… (pkmundo.js) y brasas ----------
  const mundo = buildVolcan(S, { course, moon, seed: course.seed }), sun = S.children.find((l) => l.isDirectionalLight);
  const NEMB = 90, embPos = new Float32Array(NEMB * 3), embV = Array.from({ length: NEMB }, () => ({ a: rand(-1, 1), q: rand(7.5, 24), y: rand(0, 13), v: rand(0.8, 2.2), f: rand(0, 6) }));
  const embGeo = new THREE.BufferGeometry();
  embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
  const embers = new THREE.Points(embGeo, new THREE.PointsMaterial({ color: moon ? '#d9b3ff' : '#ffb44a', size: 0.18, transparent: true, opacity: 0.9, depthWrite: false }));
  embers.frustumCulled = false;
  S.add(embers);

  // ---------- Plataformas: cada una es una losa doblada con la curva, con su contorno ----------
  const kindOf = (p) => (p.k === 'fix' && p.br ? 'br' : p.k), mats = {}, matH = {}, hullM = noOutline(new THREE.MeshBasicMaterial({ color: '#1d1b3a', side: THREE.BackSide }));
  const rockC = moon ? ['#d6daee', '#bfc5de'] : COL.fix, colOf = (p) => (p.top ? '#ffd76a' : p.k === 'fix' ? (p.br ? COL.br : rockC[p.i % 2]) : COL[p.k]);
  const matDe = (p) => { const c = colOf(p), k = kindOf(p) + c; if (!mats[k]) { mats[k] = slabMat(kindOf(p)); mats[k].color.set(c); matH[k] = slabMat(kindOf(p)); matH[k].color.set('#ff7a3a'); } return k; };
  const pist = new Map(); for (const p of PL) if (p.k === 'ver') pist.set(p.i, pist.size);
  const rods = inst(new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, -0.5, 0), noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff' })), Math.max(1, pist.size * 2));
  for (let q = 0; q < Math.max(1, pist.size * 2); q++) { rods.setColorAt(q, C1.set(q % 2 ? '#ffc53d' : '#dfe5f2')); setM(rods, q, 0, -99, 0, 0, 0, 0); }
  const loza = PL.map((p) => { const g0 = new THREE.Group(), k = matDe(p), m = new THREE.Mesh(losa(p), mats[k]); g0.add(m, new THREE.Mesh(losa(p, 0.12), hullM)); lugar(p.x, p.y, p.s, g0.position); g0.visible = false; S.add(g0); return { g: g0, m, k, c: lugar(p.x, 0, p.s) }; });
  const gone = new Uint8Array(NP);
  const putPlat = (i, clock) => {
    const p = PL[i], st = g.st[i], o = loza[i];
    let y = g.py[i];
    if (st === 2) { const tt = g.stT[i]; y -= 0.9 * tt + 1.6 * tt * tt; o.g.rotation.x = tt * (i % 2 ? 0.16 : -0.16); o.g.rotation.z = tt * (i % 3 ? 0.12 : -0.14); }
    else if (st === 3) { gone[i] = 1; o.g.visible = false; }
    if (p.k === 'lat') { const a = p.s / RA, d = g.px[i] - p.x; o.g.position.set(o.c.x + Math.sin(a) * d, y, o.c.z + Math.cos(a) * d); } else o.g.position.set(o.c.x, y, o.c.z);
    if (st === 1) { o.g.position.x += Math.sin(clock * 70 + i) * 0.05; o.g.position.z += Math.cos(clock * 53 + i) * 0.04; }
    o.m.material = st === 1 ? (Math.sin(clock * 24) > -0.2 ? matH[o.k] : mats[o.k]) : st === 2 ? matH[o.k] : mats[o.k];
    if (pist.has(i)) { const q = pist.get(i) * 2, lo = p.y - p.h - 0.35, k = st < 3 ? 1 : 0; setL(rods, q, p.x, y - p.h * 0.9, p.s, 0.24 * k, Math.max(0.1, y - p.h - lo + 0.3) * k, 0.24 * k); setL(rods, q + 1, p.x, lo + 0.3, p.s, 0.46 * k, 0.3 * k, 0.46 * k); }
    return y;
  };
  for (let i = 0; i < NP; i++) putPlat(i, 0);
  // Trampolines: lona redonda que se hunde al rebotar
  // Piezas pequeñas con pocas caras (las esferas y aros comunes tienen cientos de triángulos cada uno)
  const loSph = new THREE.IcosahedronGeometry(1, 1), loTor = new THREE.TorusGeometry(1, 0.13, 6, 18), loCyl = new THREE.CylinderGeometry(1, 1, 1, 14);
  const padMat = toon('#ff4fa3'), padRing = toon('#ffffff', { outline: false });
  const pads = new Map();
  for (const p of PL) if (p.k === 'pad') {
    const grp = new THREE.Group();
    const top = mesh(loCyl, padMat, [0, 0.07, 0], [0.7, 0.14, 0.7]);
    grp.add(top, mesh(loTor, padRing, [0, 0.1, 0], 0.72, [Math.PI / 2, 0, 0]));
    pon(grp, p.x, p.y, p.s);
    S.add(grp);
    pads.set(p.i, { grp, top, t: 0 });
  }
  // Ventiladores: aro rojo = estorba, aro verde = ayuda; rayas de aire en la dirección del chorro
  const rock = toon(moon ? '#41468c' : '#5e3a4a'), bladeMat = toon('#eef3f8', { outline: false });
  const bladeGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 3).rotateX(Math.PI / 2);
  const NSTK = 6;
  const streaks = inst(new THREE.BoxGeometry(1, 1, 1), flat('#ffffff', { transparent: true, opacity: 0.62, depthWrite: false }), Math.max(1, FANS.length * NSTK));
  for (let i = 0; i < FANS.length * NSTK; i++) setM(streaks, i, 0, -50, 0, 0, 0, 0);
  const fanObj = FANS.map((f, fi) => {
    const grp = new THREE.Group(), blades = new THREE.Mesh(bladeGeo, bladeMat);
    grp.add(mesh(loTor, toon(FANC[f.k]), [0, 0, 0], 0.64), mesh(loSph, toon('#3a3550'), [0, 0, 0], 0.17), blades);
    if (f.k === 'side') grp.rotation.y = f.dx > 0 ? Math.PI / 2 : -Math.PI / 2;
    else if (f.k === 'up') grp.rotation.x = -Math.PI / 2;
    else grp.rotation.x = Math.PI + 0.5;
    const gr2 = new THREE.Group(); gr2.add(grp); if (f.k !== 'side') gr2.add(mesh(loCyl, rock, [0, -0.35, 0], [0.8, 0.3, 0.8])); pon(gr2, f.x, f.k === 'side' ? f.y : f.y + 0.4, f.s);
    S.add(gr2);
    return { f, fi, grp: gr2, blades, on: false, dead: false, sp: 0 };
  });
  // Partículas (salpicaduras, polvo, estrellas): un solo dibujo
  const NPART = 72;
  const partIM = inst(new THREE.IcosahedronGeometry(1, 0), noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff' })), NPART);
  const parts = Array.from({ length: NPART }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, sz: 0.1, gr: 18 }));
  let pi = 0;
  for (let i = 0; i < NPART; i++) { setM(partIM, i, 0, -50, 0, 0, 0, 0); partIM.setColorAt(i, C1.set('#ffffff')); }
  const burst = (x, y, z, n, cols, sp, up, sz, gr = 18, life = 0.7) => {
    for (let k = 0; k < n; k++) {
      pi = (pi + 1) % NPART;
      const o = parts[pi], a = Math.random() * Math.PI * 2, v = rand(0.4, 1) * sp;
      Object.assign(o, { life: rand(0.6, 1) * life, x, y, z, vx: Math.cos(a) * v, vy: rand(0.5, 1) * up, vz: Math.sin(a) * v, sz: rand(0.6, 1) * sz, gr });
      o.max = o.life;
      partIM.setColorAt(pi, C1.set(cols[k % cols.length]));
    }
    partIM.instanceColor.needsUpdate = true;
  };
  const burstL = (x, y, s, ...q) => { lugar(x, y, s, V3); burst(V3.x, V3.y, V3.z, ...q); };
  const LAVAC = moon ? ['#d68bff', '#8a3df0', '#fbe2ff'] : ['#ffb02e', '#ff6a1a', '#ffe08a'];

  // Balsa de los quemados: flota en la lava, abajo a la izquierda, y va con la cámara
  const balsa = new THREE.Group();
  for (let k = 0; k < 4; k++) balsa.add(mesh(G.box, toon(k % 2 ? '#6b4350' : '#7d5058'), [(k - 1.5) * 1.15, 0, 0], [1.1, 0.5, 1.7]));
  balsa.visible = false; S.add(balsa);
  let ledgeUp = 0;

  // ---------- Animales ----------
  const shadowMat = flat('#000000', { transparent: true, opacity: 0.3, depthWrite: false });
  const ringGeo = new THREE.RingGeometry(0.4, 0.56, 22).rotateX(-Math.PI / 2);
  const rig = pl.map((p, i) => {
    const a = buildAnimal(p, 0.6);   // se ven pequeños: con menos detalle (para el podio se hacen otros, enteros)
    a.scale.setScalar(AN);
    S.add(a);
    const tag = nameTag(p.nm, '#ffffff', 0.42);
    const sh = new THREE.Mesh(loCyl, shadowMat);
    const ring = new THREE.Mesh(ringGeo, flat(p.co || '#ffffff', { transparent: true, opacity: 0.95, depthWrite: false }));
    S.add(tag, sh, ring);
    return { p, q: g.pl[i], a, tag, sh, ring, jn: null, ph: rand(0, 6), fly: null, seat: -1, hopT: 0, sq: 1 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  for (const r of rig) r.jx = r.jy = 0;
  let phase = 'intro', seats = 0, simOn = true, lastMsg = 0, bigT = 0;
  if (MGDBG.dbg) MGDBG.dbg.parkour = { g, rig, course, P, phase: () => phase, stats: info.stats };   // solo para las pruebas

  // ---------- Cámara: fuera de la torre, mirando hacia ella; gira y sube con el grupo ----------
  let camK = 1, camS = 1.5, camA = 1.5 / RA, camY = 0, camZ = 1, finK = 0;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), FOV0 = stage.camera.fov;
  stage.onResize = (asp) => { camK = Math.max(1, 1.42 / asp); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  const mueveCam = (dt) => {
    const en = rig.filter((r) => r.q.alive && !r.q.top).map((r) => r.q), run = phase === 'run' || phase === 'end';
    let lo = 1e9, hi = -1e9; for (const q of en) { lo = Math.min(lo, q.s); hi = Math.max(hi, q.s); }
    const arriba = !en.length && g.nTop > 0, cima = PL[course.top].s, S0 = arriba ? cima - 1 : !en.length ? g.cam + 3 : clamp((Math.max(lo, hi - 9) + hi) / 2 + 1, run ? g.cam + 0.5 : 0.5, run ? g.cam + 8 : 9);
    const k = 1 - Math.exp(-dt * 3.2); camS += (S0 - camS) * k; camZ += ((en.length ? 1 + clamp((hi - lo - 6) / 16, 0, 0.3) : arriba ? 1.12 : 1) * (moon ? 1.16 : 1) - camZ) * k * 0.7;
    finK += ((arriba ? 1 : 0) - finK) * (1 - Math.exp(-dt * 1.6)); camA = camS / RA; camY += (alt(camS) - camY) * k;
    const z = camK * camZ, q0 = RA + 15.4 * z, q = Math.min(q0, RW - 3), sa = Math.sin(camA), co = Math.cos(camA);
    camPos.set(q * sa, camY + 0.9 + 9 * z - finK * 3.6, q * co); const l = RA - 1.2 - finK * 3; camLook.set(l * sa, camY + 1.25 + finK * 1.9, l * co);
    stage.setCam(camPos, camLook);
    // La pared del cráter no deja alejarse más: lo que falta se gana abriendo el objetivo
    { const C = stage.camera, f = Math.min(74, (Math.atan(Math.tan((FOV0 * Math.PI) / 360) * ((q0 - RA + 1.2) / (q - RA + 1.2))) * 360) / Math.PI); if (Math.abs(C.fov - f) > 0.05) { C.fov = f; C.updateProjectionMatrix(); } }
    if (sun) sun.position.set(-6 * co + 12 * sa, 14, 6 * sa + 12 * co);   // el sol gira con la cámara: los animales se ven igual de claros en toda la vuelta
  };

  const live = liveSender(info, 'parkour', 150);
  const aliveIds = () => rig.filter((r) => r.q.alive).map((r) => r.p.id);
  const sendLive = (force = false) => live({
    ph: phase, left: Math.max(0, Math.ceil(P.T - g.t)),
    out: rig.filter((r) => !r.q.alive).map((r) => r.p.id),
    stn: rig.filter((r) => r.q.alive && r.q.stun > 0).map((r) => r.p.id),
    hot: rig.filter((r) => r.q.alive && !r.q.top && phase === 'run' && r.q.s - g.col < 3.4).map((r) => r.p.id),
    top: rig.filter((r) => r.q.top).map((r) => r.p.id),
    vi: Object.fromEntries(rig.map((r) => [r.p.id, r.q.alive ? r.q.vidas : 0])),
    fan: rig.filter((r) => r.q.alive && r.q.fan === 2).map((r) => r.p.id),
  }, force);
  const drawHud = () => {
    const al = (tm) => tm.ids.filter((id) => byPid.get(id).q.alive).length;
    const txt = teams.map((tm) => { const q = byPid.get(tm.ids[0]).q; return q.top ? '¡Arriba!' : q.alive ? `${Math.max(0, Math.round(q.y))} m <small class="pkh">${'♥'.repeat(q.vidas)}</small>` : 'a la lava'; });
    const left = Math.max(0, Math.ceil(P.T - g.t));
    const extra = `<div class="sc clock${phase === 'run' && left <= 10 ? ' hurry' : ''}">${phase === 'run' || phase === 'end' ? `${left} s` : 'Parkour'}</div>`;
    scoreHud(stage, info, txt, extra, teams.map((tm, i) => (al(tm) ? i : -1)), teams.map((tm) => { const q = byPid.get(tm.ids[0]).q; return q.top ? '¡Arriba!' : q.alive ? `${Math.max(0, Math.round(q.y))} m ~${q.vidas}/${P.VIDAS}` : `~0/${P.VIDAS}`; }));
  };

  // Mando del móvil: joystick (x, y) y contador de saltos (j)
  info.fuera = () => rig.filter((r) => !r.q.alive).map((r) => r.p.id); info.sigue = true; info.figura = (id) => byPid.get(id);   // al palco (aquí se sigue aunque quede uno solo subiendo)
  info.quien = (id) => { const r = byPid.get(id); if (!r) return null; const d = r.q.s / RA - camA, c = Math.cos(d), n = Math.sin(d); return { ix: r.q.is * c + r.q.ix * n, iz: r.q.is * n - r.q.ix * c, alive: r.q.alive }; };
  info.onSeat = (pid, bot) => { const r = byPid.get(pid); if (!r) return; r.jn = null; r.jx = r.jy = 0; r.q.ix = r.q.is = 0; r.q.buf = 0; r.q.lv = bot ? 2 : 0; r.q.bot = bot ? newBrain() : null; };
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'pk') return;
    const r = byPid.get(pid);
    if (!r || r.p.bot) return;
    r.jx = clamp(Number(mi.x) || 0, -1, 1); r.jy = -clamp(Number(mi.y) || 0, -1, 1);
    const j = Number(mi.j) || 0;
    if (r.jn === null) r.jn = j;
    else if (j > r.jn) { r.jn = j; if (phase !== 'end') r.q.buf = P.BUFFER; }
  };

  // ---------- Lo que pasa en la simulación → sonidos y partículas ----------
  function onEvents() {
    for (const e of g.ev) {
      const r = e.id ? byPid.get(e.id) : null;
      if (e.k === 'jump') { if (r.p.bot) tone(430, 0.05, 'triangle', 0.035); else sfx.hop(); r.hopT = 0; info.dedo?.toca(r.p.id, '#pkjump'); }
      else if (e.k === 'land') burstL(r.q.x, r.q.y + 0.05, r.q.s, 3, ['#cfc6d6', '#a79fb0'], 1.6, 1.2, 0.09, 6, 0.35);
      else if (e.k === 'bounce') {
        const pd = pads.get(e.i);
        if (pd) pd.t = 0.32;
        tone(220, 0.2, 'sine', 0.2, 0, 640); tone(440, 0.12, 'triangle', 0.08, 0.03, 900);
        burstL(r.q.x, r.q.y + 0.1, r.q.s, 6, ['#ff9fd0', '#ffffff', '#ffd23f'], 2.4, 3, 0.1, 8, 0.5);
      } else if (e.k === 'stomp') {
        const o = byPid.get(e.to);
        sfx.pop(); tone(160, 0.14, 'square', 0.12, 0, 70);
        burstL(o.q.x, o.q.y + 1.1, o.q.s, 10, ['#ffd23f', '#ffffff', '#ff7ab8'], 3, 3.4, 0.12, 9, 0.6);
        o.sq = 0.45;
        if (phase === 'run') (info.stats[r.p.id] ||= {}).st = r.q.stomps;
        sendLive(true);
      } else if (e.k === 'shake') hiss(0.22, 0.07, 'bandpass', 700, 0, 260);
      else if (e.k === 'fall') {
        const p = PL[e.i];
        tone(82, 0.42, 'sawtooth', 0.07, 0, 38);
        setTimeout(() => { if (stage.alive) { burstL(g.px[e.i], g.lava + 0.1, p.s, 7, LAVAC, 2.6, 5.5, 0.2, 16, 0.8); hiss(0.3, 0.07, 'lowpass', 900, 0, 200); } }, 420);
      } else if (e.k === 'vida') {
        burstL(e.x, g.lava + 0.1, e.s, 14, LAVAC, 3.4, 7, 0.22, 17, 0.9); burstL(r.q.x, r.q.y + 0.4, r.q.s, 10, ['#ffffff', '#ffd23f', '#ff7ab8'], 2.4, 2.6, 0.11, 6, 0.6);
        sfx.splash(); tone(392, 0.1, 'triangle', 0.09, 0.12); tone(587, 0.16, 'triangle', 0.09, 0.24); r.sq = 1.5;
        if (stage.alive) { lastMsg = performance.now(); stage.sub(`¡A ${r.p.nm} le queda una vida!`); setTimeout(() => { if (stage.alive && phase === 'run' && performance.now() - lastMsg > 1400) stage.sub(''); }, 1500); }
        drawHud(); sendLive(true);
      } else if (e.k === 'out') {
        burstL(e.x, g.lava + 0.1, e.s, 16, LAVAC, 3.4, 8, 0.24, 17, 1);
        sfx.splash(); sfx.bad();
        if (!r.p.bot) vibrate([120, 60, 120]);
        lugar(e.x, 0, e.s, V3); r.fly = { t: 0, x: V3.x, y: g.lava, z: V3.z };
        r.seat = seats++;
        if (stage.alive && performance.now() - lastMsg > 900) { lastMsg = performance.now(); stage.sub(`¡${r.p.nm} a la lava!`); setTimeout(() => { if (stage.alive && phase === 'run') stage.sub(''); }, 1500); }
        drawHud(); sendLive(true);
      } else if (e.k === 'top') {
        const n = g.nTop; sfx.good(); if (!r.p.bot) vibrate([60, 40, 60, 40, 160]);
        lugar(r.q.x, r.q.y + 1.6, r.q.s, V3); confetti(stage, V3.clone(), 30, 0.8);
        stage.big(n === 1 ? `¡${r.p.nm} llega a la cima!` : `¡${r.p.nm} también!`, 'pop'); clearTimeout(bigT); bigT = setTimeout(() => { if (stage.alive && phase === 'run') stage.big(''); }, 1500);
        drawHud(); sendLive(true);
      } else if (e.k === 'respawn') { sfx.pop(); burstL(r.q.x, r.q.y + 0.5, r.q.s, 8, ['#ffffff', '#bfe8ff'], 2, 2.5, 0.1, 6, 0.5); }
    }
    g.ev.length = 0;
  }

  // ---------- Dibujo: la simulación corre a pasos fijos con el tiempo real (aunque la tablet vaya a pocos fotogramas) ----------
  let lastNow = performance.now(), acc = 0, loDraw = 0, tAnim = 0;
  stage.frame = (dtS, t) => {
    const now = performance.now(), real = Math.min(0.25, (now - lastNow) / 1000);
    lastNow = now;
    tAnim += real;
    if (simOn) {
      acc += real;
      // El joystick va con la pantalla: se pasa a «avance» y «hacia fuera» según lo girado que esté cada uno respecto a la cámara
      for (const r of rig) if (!r.p.bot && !r.q.bot && !r.q.top) { const d = r.q.s / RA - camA, c = Math.cos(d), n = Math.sin(d); r.q.is = r.jx * c + r.jy * n; r.q.ix = r.jx * n - r.jy * c; }
      let n = 0;
      while (acc >= P.H && n++ < 16) { step(g); acc -= P.H; onEvents(); }
      if (acc > P.H) acc = 0;
    }
    const clock = g.clock, cam = g.cam;
    mueveCam(real);
    mundo.paso(tAnim, real, g.lava, camA, clamp(camY / mundo.YT, 0, 1));
    if (seats) { balsa.visible = true; ledgeUp = Math.min(1, ledgeUp + real * 1.6); }
    { const a = camA - 0.4, q = RA + 5; balsa.position.set(q * Math.sin(a), g.lava + 0.25 - 1.6 * (1 - ledgeUp) + Math.sin(tAnim * 1.3) * 0.08, q * Math.cos(a)); balsa.rotation.y = camA; }
    // Plataformas: se ven las que quedan por delante hasta media vuelta; se mueven las que toca
    let ch = false;
    for (let i = 0; i < NP; i++) {
      if (gone[i]) continue;
      const p = PL[i], st = g.st[i], ver = p.s < camS + 24;
      if (loza[i].g.visible !== ver) { loza[i].g.visible = ver; const pd = pads.get(i); if (pd) pd.grp.visible = ver; }
      if (!ver || (!st && (p.k === 'fix' || p.k === 'pad'))) continue;
      const y = putPlat(i, clock);
      if (p.k === 'ver') ch = true;
      const pd = pads.get(i);
      if (pd) { pd.grp.position.y = y; pd.grp.visible = st < 2; }
    }
    if (ch) rods.instanceMatrix.needsUpdate = true;
    for (const pd of pads.values()) if (pd.t > 0) { pd.t = Math.max(0, pd.t - real); const k = Math.sin((pd.t / 0.32) * Math.PI); pd.top.scale.y = 0.14 * (1 - k * 0.7); pd.top.position.y = 0.07 - k * 0.12; }
    // Ventiladores y sus rayas de aire
    for (const F of fanObj) {
      const f = F.f, near = f.s > cam - 9 && f.s < camS + 20;
      if (!F.dead) F.grp.visible = near;
      if (!F.dead && f.s < g.col) { F.dead = true; F.grp.visible = false; burstL(f.x, f.y, f.s, 6, ['#8a7f97', '#5a4a60'], 2.5, 3, 0.16, 14, 0.7); }
      const on = near && !F.dead && fanOn(f, clock);
      if (on && !F.on && near && phase !== 'end') hiss(0.5, f.k === 'side' ? 0.05 : 0.03, 'bandpass', 420, 0, 1100, 1.4);
      F.on = on;
      F.sp += ((on ? 26 : 2) - F.sp) * Math.min(1, real * 4);
      F.blades.rotation.z += F.sp * real;
      if (!near && F.hid !== false) continue;
      F.hid = !on;
      for (let k = 0; k < NSTK; k++) {
        const id = F.fi * NSTK + k, u = (clock * 1.5 + k / NSTK + F.fi * 0.37) % 1, h1 = ((k * 7 + F.fi * 3) % NSTK) / NSTK, h2 = ((k * 5 + 2) % NSTK) / NSTK, fd = on ? Math.sin(u * Math.PI) : 0;
        if (f.k === 'side') setL(streaks, id, f.x + f.dx * (0.6 + u * (f.x1 - f.x0 - 1.4)), f.y - 0.55 + h1 * 1.3, f.s + (h2 - 0.5) * 1.6, 1.3 * fd, 0.08 * fd, 0.08 * fd);
        else if (f.k === 'up') setL(streaks, id, f.x + (h1 - 0.5) * 2.4, f.y + 0.6 + u * (f.y1 - f.y + 0.6), f.s + (h2 - 0.5) * 2.2, 0.08 * fd, 1.2 * fd, 0.08 * fd);
        else setL(streaks, id, f.x + (h1 - 0.5) * 2.2, f.y + 0.3 + u * 1.9 + h2 * 0.8, f.s0 + 0.4 + u * (f.s1 - f.s0 - 0.6), 0.08 * fd, 0.08 * fd, 1.3 * fd);
      }
      streaks.instanceMatrix.needsUpdate = true;
    }
    // Partículas y brasas
    let pch = false;
    for (let i = 0; i < NPART; i++) {
      const o = parts[i];
      if (o.life <= 0) continue;
      o.life -= real; o.vy -= o.gr * real; o.x += o.vx * real; o.y += o.vy * real; o.z += o.vz * real;
      const k = o.life > 0 ? o.sz * Math.min(1, (o.life / o.max) * 1.6) : 0;
      setM(partIM, i, o.x, o.life > 0 ? o.y : -50, o.z, k, k, k);
      pch = true;
    }
    if (pch) partIM.instanceMatrix.needsUpdate = true;
    embV.forEach((o, i) => {
      o.y += o.v * real; if (o.y > 14) { o.y = 0; o.a = rand(-1, 1); o.q = rand(7.5, 24); }
      const a = camA + o.a + Math.sin(tAnim * 0.9 + o.f) * 0.03; embPos[i * 3] = o.q * Math.sin(a); embPos[i * 3 + 1] = g.lava + o.y; embPos[i * 3 + 2] = o.q * Math.cos(a);
    });
    embGeo.attributes.position.needsUpdate = true;
    // Animales
    for (const r of rig) {
      const q = r.q, a = r.a;
      r.sq += (1 - r.sq) * Math.min(1, real * 5);
      const sx = (r.seat - 1.5) * 1.15, bx = balsa.position.x + Math.cos(camA) * sx, by = balsa.position.y + 0.26, bz = balsa.position.z - Math.sin(camA) * sx;
      if (r.fly) {            // sale despedido de la lava hasta la balsa de los quemados
        const f = r.fly;
        f.t += real;
        const k = Math.min(1, f.t / 1.15);
        a.position.set(f.x + (bx - f.x) * k, f.y + (by - f.y) * k + Math.sin(k * Math.PI) * 5, f.z + (bz - f.z) * k);
        a.rotation.set(f.t * 9, 0, f.t * 4);
        a.visible = true; r.sh.visible = r.ring.visible = false; r.tag.visible = false;
        if (Math.random() < real * 14) burst(a.position.x, a.position.y + 0.5, a.position.z, 1, ['#3a3038', '#5a5058'], 0.6, 1.5, 0.2, -2, 0.6);
        if (k >= 1) r.fly = null;
        continue;
      }
      if (!q.alive) {         // mira desde su balsa
        a.position.set(bx, by, bz);
        a.rotation.set(0, camA + 0.3, 0);
        a.scale.setScalar(AN);
        animateAnimal(a, tAnim, (tAnim * 1.6 + r.ph) % 1, phase === 'end' ? -1 : 1, 0.25);
        r.tag.position.set(bx, by + 1.6, bz); r.tag.visible = true;
        r.sh.visible = r.ring.visible = false;
        continue;
      }
      const air = q.on < 0, sp = Math.hypot(q.vx, q.vs);
      lugar(q.x, q.y, q.s, a.position);
      a.scale.set(AN * (1 + (1 - r.sq) * 0.5), AN * r.sq, AN * (1 + (1 - r.sq) * 0.5));
      const ry = giraY(q.s, Math.PI - q.face);
      if (phase === 'end' || q.top) { a.rotation.set(0, camA + Math.sin(tAnim * 4 + r.ph) * 0.8, 0); animateAnimal(a, tAnim, (tAnim * 2.2 + r.ph) % 1, 1, 0.5); }
      else if (q.stun > 0) { a.rotation.set(0, ry + Math.sin(tAnim * 30) * 0.25, 0); animateAnimal(a, tAnim * 2, 0, -1); r.sq = Math.min(r.sq, 0.62); }
      else if (air) { a.rotation.set(q.vy > 0 ? 0.3 : -0.15, ry, 0); animateAnimal(a, tAnim, 0, 2); }
      else if (sp > 0.6) { a.rotation.set(0, ry, 0); animateAnimal(a, tAnim, (tAnim * 3.4 + r.ph) % 1, 0, 0.28); }
      else { a.rotation.set(0, ry, 0); animateAnimal(a, tAnim, 0, 0); }
      a.visible = q.stun > 0 || q.imm <= 0 ? true : Math.sin(tAnim * 40) > -0.4;
      // Sombra y aro de su color en la plataforma que tiene debajo (o en la lava si no hay ninguna)
      let gy = g.lava, hit = false;
      for (let i = g.lo; i < g.hi; i++) {
        if (g.st[i] >= 2) continue;
        const p = PL[i];
        if (Math.abs(q.s - p.s) <= p.d / 2 + 0.1 && Math.abs(q.x - g.px[i]) <= p.w / 2 + 0.1 && g.py[i] <= q.y + 0.2 && g.py[i] > gy) { gy = g.py[i]; hit = true; }
      }
      const hk = clamp(1 - (q.y - gy) * 0.16, 0.45, 1) * (hit ? 1 : 0.7);
      r.sh.visible = r.ring.visible = true;
      lugar(q.x, gy + 0.04, q.s, r.sh.position); r.sh.scale.set(0.36 * hk, 0.01, 0.36 * hk);
      lugar(q.x, gy + 0.06, q.s, r.ring.position); r.ring.scale.setScalar(hk * (hit ? 1 : 0.8));
      lugar(q.x, q.y + 1.95, q.s, r.tag.position); r.tag.visible = true;
    }
    stepFx(stage, dtS);
  };

  const resetPlayers = () => {
    const m = rig.length;
    rig.forEach((r, i) => Object.assign(r.q, { x: (i - (m - 1) / 2) * 1.6, y: 0, s: 0.3, vx: 0, vy: 0, vs: 0, wx: 0, ws: 0, on: 0, coy: 0, buf: 0, stun: 0, imm: 0, cae: false, face: 0, ix: 0, is: 0, vidas: P.VIDAS }));
  };

  // ---------- Partida ----------
  drawHud();
  stage.help('Joystick para moverte · botón para saltar · caer encima de otro lo aturde 2 segundos · tenéis 2 vidas');
  stage.big('Parkour extremo', 'pop'); stage.sub(moon ? 'Gravedad lunar: ¡saltos altísimos! Llegad a la cima antes que la lava' : 'La lava sube: ¡llegad a la cima!');
  sendLive(true);
  const liveT = setInterval(() => sendLive(), 220);
  await wait(2600);
  stage.sub('');
  if (info.mg.prac) {
    phase = 'prac'; g.prac = true;
    stage.big(''); sendLive(true);
    await practice(stage, info, () => sendLive());
    g.prac = false;
    resetPlayers();
  }
  phase = 'count'; sendLive(true);
  for (const n of ['3', '2', '1']) { if (!stage.alive) break; stage.big(n, 'pop'); sfx.tick(); await wait(750); }
  stage.big('¡YA!', 'pop go'); sfx.go(); vibrate(80);
  phase = 'run'; g.run = true;
  drawHud(); sendLive(true);
  setTimeout(() => { if (stage.alive && phase === 'run') stage.big(''); }, 900);
  let lastSec = -1, endAt = 0;
  while (stage.alive && g.t < P.T + 6) {
    await wait(100);
    const left = Math.max(0, Math.ceil(P.T - g.t));
    if (left !== lastSec) { lastSec = left; if (left <= 5 && left > 0) sfx.tick(); }
    drawHud();
    // Se acaba cuando ya no queda nadie por el camino: unos en la cima y otros en la lava
    if (decided(g) && !endAt) endAt = performance.now() + (g.nTop ? 1700 : 1900);
    if (endAt && performance.now() >= endAt) break;
  }
  clearInterval(liveT);
  g.run = false;
  phase = 'end';
  for (const r of rig) { r.jx = r.jy = 0; r.q.ix = r.q.is = 0; r.q.buf = 0; }
  const winners = rig.filter((r) => r.q.top), W = winners.map((r) => r.p.nm), quien = W.length > 1 ? `${W.slice(0, -1).join(', ')} y ${W[W.length - 1]}` : W[0];
  const lejos = rig.slice().sort((a, b) => b.q.outT - a.q.outT)[0];
  stage.big(W.length > 1 ? '¡En la cima!' : W.length ? `¡Gana ${quien}!` : '¡Todos a la lava!', 'pop');
  stage.sub(W.length > 1 ? `Ganan ${quien}: se reparten el premio` : W.length ? 'Ha llegado a la cima' : `Quien más ha subido: ${lejos.p.nm}`);
  for (const r of winners) { lugar(r.q.x, r.q.y + 1.6, r.q.s, V3); confetti(stage, V3.clone(), 30, 0.8); }
  if (winners.length) sfx.good(); else sfx.lose();
  drawHud();
  live({ ph: 'end', out: rig.filter((r) => !r.q.alive).map((r) => r.p.id) }, true);
  await wait(2700);
  simOn = false;
  // Puntos: todos los que llegan a la cima empatan en el primer puesto; los demás, por los segundos que han aguantado
  const val = (r) => (r.q.top ? P.T + 20 : r.q.alive ? P.T + 1 : r.q.outT);
  const vals = teamAvg(teams, (id) => val(byPid.get(id)));
  const rank = rankBy(vals);
  rank.pos = [];
  rank.forEach((ti, k) => rank.pos.push(k && Math.abs(vals[ti] - vals[rank[k - 1]]) < 0.07 ? rank.pos[k - 1] : k + 1));
  if (MGDBG.dbg) MGDBG.dbg.parkour.end = { vals, rank: rank.slice(), pos: rank.pos.slice(), t: g.t };
  S.fog = null; stage.camera.fov = FOV0; stage.camera.updateProjectionMatrix();
  for (const r of rig) { r.sh.visible = r.ring.visible = false; r.tag.visible = false; r.a.visible = false; r.fly = null; }
  stage.frame = (dtS) => stepFx(stage, dtS);
  info.marcas(rig, (r) => (r.q.top ? r.q.topT : null));
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando del móvil: joystick y botón de salto (la fila se da la vuelta con el botón «Lado») ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="pktop"><div class="pkst" id="pkst">¡Mira la pantalla!</div><div class="pkvi" id="pkvi" aria-label="Vidas"></div></div>
      <div class="swaprow pkrow"><div id="pkjoy"></div>
      <button class="rnd pkj" id="pkjump" aria-label="Saltar">SALTA</button></div>`;
    Object.assign(g, { x: 0, y: 0, j: 1, sent: 0, tm: 0, sx: 0, sy: 0 });
    const out = (fast) => {
      g.sent = performance.now(); g.sx = g.x; g.sy = g.y;
      send({ g: mg.n, k: 'pk', x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100, j: g.j }, fast);
    };
    // Hasta 30 envíos por segundo mientras mueves el joystick; el salto, soltar y los cambios bruscos salen al momento.
    const push = (now) => {
      clearTimeout(g.tm);
      const w = 33 - (performance.now() - g.sent);
      if (now) out(true); else if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w);
    };
    dpad(el.querySelector('#pkjoy'), (x, y) => {
      const sharp = (x === 0 && y === 0) || (g.sx === 0 && g.sy === 0) || Math.hypot(x - g.sx, y - g.sy) > 0.7;
      g.x = x; g.y = y; push(sharp);
    }, 'Toca donde quieras y arrastra');
    holdBtn(el.querySelector('#pkjump'), () => { g.j++; push(true); vibrate(12); sfx.hop(); });
    c.onLeave(() => clearTimeout(g.tm));
    out(false);
  }
  const L = lv;
  if (!L) return;
  const st = el.querySelector('#pkst');
  const has = (k) => Array.isArray(L[k]) && L[k].includes(mine.id);
  const dead = has('out'), stunned = has('stn'), vi = clamp(Number(L.vi?.[mine.id] ?? P.VIDAS), 0, P.VIDAS);
  if (vi !== g.vi) { if (g.vi > vi && !dead) { vibrate([120, 60, 120]); sfx.bad(); g.pierde = performance.now(); } g.vi = vi; el.querySelector('#pkvi').innerHTML = '♥'.repeat(vi) + `<s>${'♥'.repeat(P.VIDAS - vi)}</s>`; }
  let txt = '', cls = 'pkst';
  if (L.ph === 'end') txt = 'Mira el podio en la pantalla';
  else if (dead) { txt = '¡A la lava! Anima a los demás'; cls += ' dead'; }
  else if (has('top')) { txt = '¡Estás en la cima!'; cls += ' hot'; }
  else if (stunned) { txt = '¡Te han pisado! 2 segundos quieto'; cls += ' dead'; }
  else if (L.ph === 'run' && performance.now() - (g.pierde || -9e9) < 2600) { txt = '¡Última vida!'; cls += ' dead'; }
  else if (L.ph === 'prac') txt = 'Prueba a moverte y a saltar';
  else if (L.ph === 'intro' || L.ph === 'count') txt = '¡Preparados!';
  else if (has('hot')) { txt = '¡Corre, que sube la lava!'; cls += ' hot'; }
  else if (has('fan')) { txt = '¡Viento! No te pares'; cls += ' hot'; }
  else if (L.ph === 'run') txt = '¡Sube, que viene la lava!';
  if (st.textContent !== txt) st.textContent = txt;
  st.className = cls;
  el.querySelector('#pkjump').classList.toggle('off', dead && L.ph !== 'end');
  if (stunned && !g.wasStun) vibrate([90, 40, 90]);
  if (dead && !g.wasDead) vibrate([120, 60, 120, 60, 200]);
  if (L.ph === 'run' && g.lastPh !== 'run') vibrate(80);
  g.wasStun = stunned; g.wasDead = dead; g.lastPh = L.ph;
}
