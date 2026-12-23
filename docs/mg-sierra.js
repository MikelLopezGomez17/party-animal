// Sierra de dos (dos contra dos): cada pareja corta rodajas de un tronco con una sierra larga. Uno tira y luego el otro, siempre
// alternando y al compás del tambor. Cuanto más clavado, más corta y más sube la racha; si tiras cuando no te toca, la sierra se atasca.
//   · Los golpes pares del tambor son del de la izquierda y los impares, del de la derecha. Se juzga con la hora de cada toque en el
//     reloj común (la apunta el móvil): el retraso de la red no cuenta.
//   · El tambor se acelera cada poco. Hay rodajas gordas y con nudo, que cuestan más, y doradas, que valen por dos.
// Gana la pareja que más corte en 45 segundos. Versión sorpresa «Ritmo loco» (mg.vr = 1): el compás cambia de golpe, con un aviso antes.
import * as THREE from 'three';
import { bag, cbox, turned, lump, motes, paint, puff, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { esc, wait, rand, clamp, lerp, gauss, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, holdBtn, nowMs, hostNow, toLocal, clockOk, rankBy, MGDBG } from './mgkit.js';
import { css, splats, cuenta, aviso } from './mgequipo.js';

const TIME = 45, TX = 4.2, PER = 80, BIEN = 165, JAM = 850, B0 = 640;      // ms de margen para perfecto y bien, atasco y compás del principio
const KIND = { n: { w: 1, r: 0.82, c: '#c98a4c' }, g: { w: 1.45, r: 1.08, c: '#b9743c' }, k: { w: 1.7, r: 0.9, c: '#a5643a' }, o: { w: 1.35, r: 0.86, c: '#ffc21f', v: 2 } };

// ---------- Claro del bosque con serrería ----------
function forest(S) {
  const clock = { value: 0 }, sun = { key: [-0.5, 0.75, 0.45], keyCol: '#fff0c8', sky: '#bcd6ee', gnd: '#6f7a5a', k: 0.78 }, B = bag(sun), F = bag({ ...sun, k: 0.9 }), R = rng(12);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 30), skin(paint(1024, 341, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#58a8f0'); g.addColorStop(0.6, '#b9e4ff'); g.addColorStop(1, '#fff0c9'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, y, s] of [[120, 74, 24], [430, 50, 18], [760, 82, 26], [940, 40, 16]]) puff(c, x, y, s, '#ffffff', '#d3e3f8', 0.95);
    const hill = (y, a, col, sd) => { const q = rng(sd); c.fillStyle = col; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (let x = 0; x <= w; x += 64) c.quadraticCurveTo(x + 32, y - a * (0.4 + q() * 0.8), x + 64, y); c.lineTo(w, h); c.fill(); }, tr = (y, col, sd, n) => { const q = rng(sd); c.fillStyle = col; for (let i = 0; i < n; i++) { const x = q() * w, t = 34 + q() * 34; c.beginPath(); c.moveTo(x, y - t); c.lineTo(x + t * 0.3, y + 8); c.lineTo(x - t * 0.3, y + 8); c.fill(); } };
    hill(h * 0.78, 70, '#8fc6d8', 4); hill(h * 0.86, 44, '#6fb894', 9); tr(h * 0.92, '#4f9f78', 6, 70); tr(h * 0.99, '#3a8562', 7, 90);
  }), { depthWrite: false })); sky.position.set(0, 8, -22); sky.renderOrder = -5; S.add(sky);
  const fl = new THREE.Mesh(SUELO(60, 34), skin(paint(1024, 580, (c, w, h) => { c.fillStyle = '#7fc45a'; c.fillRect(0, 0, w, h); const q = rng(3); for (let i = 0; i < 900; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,255,190,.16)' : 'rgba(40,110,50,.16)'; c.beginPath(); c.ellipse(q() * w, q() * h, 5 + q() * 14, 2 + q() * 5, 0, 0, 7); c.fill(); } for (const x of [w / 2 - TX * w / 60, w / 2 + TX * w / 60]) { const g = c.createRadialGradient(x, h * 0.5, 10, x, h * 0.5, 78); g.addColorStop(0, '#e8cf94'); g.addColorStop(0.75, '#dcb878'); g.addColorStop(1, 'rgba(220,184,120,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, h * 0.5, 84, 78, 0, 0, 7); c.fill(); } }))); S.add(fl); const gr = new THREE.Mesh(SUELO(160, 110), flat('#7fc45a', { outline: false })); gr.position.set(0, -0.03, 38); S.add(gr);
  const pine = (x, z, s) => { B.add(new THREE.CylinderGeometry(0.16, 0.24, 1.2, 7), '#8a5a3a', [x, 0.6 * s, z], s); for (let i = 0; i < 4; i++) F.add(new THREE.ConeGeometry(1.25 - i * 0.25, 1.35, 9), ['#2f9a5c', '#37a865', '#41b56e', '#4cc279'][i], [x, (1.35 + i * 0.78) * s, z], s, [0, i, 0], { low: '#1f7a4c', lk: 0.9, sw: 0.04 + i * 0.05 }); };
  for (let i = 0; i < 17; i++) { const x = -16 + i * 2 + R() * 1.2; if (Math.abs(x) < 2.6) continue; pine(x, -7.5 - R() * 6, 1.2 + R() * 0.8); } pine(-10.6, -2, 1.3); pine(10.6, -2.2, 1.4); pine(-12, 2, 1.2); pine(12.2, 1.6, 1.25);
  // Cabaña con rueda de sierra y cartel, tocones, setas, pila de leña y valla
  B.add(cbox(4.4, 2.7, 2.8, 0.08), '#c9803f', [0, 1.35, -7], 1, null, { low: '#94542a' }); for (let i = 0; i < 5; i++) B.add(cbox(4.5, 0.07, 2.9, 0.02), '#8a4c26', [0, 0.5 + i * 0.52, -7]); B.add(cbox(5.2, 0.22, 2.4, 0.06), '#e2574c', [0, 3.35, -6.15], 1, [0.52, 0, 0]).add(cbox(5.2, 0.22, 2.4, 0.06), '#c9443c', [0, 3.35, -7.85], 1, [-0.52, 0, 0]).add(cbox(1.1, 1.8, 0.14, 0.04), '#6d3b1f', [-1.2, 0.9, -5.55]).add(cbox(1.2, 0.9, 0.14, 0.04), '#fff0c0', [1.1, 1.6, -5.55], 1, null, { glow: 0.95 }).add(cbox(1.35, 0.12, 0.2, 0.03), '#fff6e2', [1.1, 1.1, -5.5]).add(cbox(0.1, 0.9, 0.18, 0.02), '#fff6e2', [1.1, 1.6, -5.5]).add(cbox(0.5, 1.4, 0.5), '#9aa0b8', [1.5, 4.1, -7.6]);
  { const s = new THREE.Shape(), n = 18; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.95, Math.sin(a) * 0.95); if (i < n) s.lineTo(Math.cos(b) * 0.74, Math.sin(b) * 0.74); } B.add(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), '#d8deec', [0, 4.35, -5.7]).add(D.ball, '#ff8a4a', [0, 4.35, -5.62], [0.2, 0.2, 0.1]); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) B.add(new THREE.CylinderGeometry(0.34, 0.34, 1.7, 12), '#b9743c', [s * (8.6 + (j - (2 - i) / 2) * 0.7), 0.34 + i * 0.6, -4.2], 1, [Math.PI / 2, 0, 0]).add(new THREE.CylinderGeometry(0.29, 0.29, 1.74, 12), '#f3cf94', [s * (8.6 + (j - (2 - i) / 2) * 0.7), 0.34 + i * 0.6, -4.2], 1, [Math.PI / 2, 0, 0]); B.add(turned([[0, 0], [0.5, 0], [0.42, 0.5], [0, 0.5]], 14), '#a5643a', [s * 8.9, 0, 2.6]).add(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 14), '#f3cf94', [s * 8.9, 0.51, 2.6]); for (let i = 0; i < 3; i++) B.add(D.pole, '#fff3df', [s * (7.2 + i * 0.5), 0.12, 3.3 - i * 0.7], [0.07, 0.24, 0.07]).add(new THREE.SphereGeometry(1, 10, 6, 0, 7, 0, Math.PI / 2), i % 2 ? '#ffb020' : '#ff4b5c', [s * (7.2 + i * 0.5), 0.22, 3.3 - i * 0.7], [0.2, 0.18, 0.2]); }
  for (let i = 0; i < 46; i++) { const x = (R() - 0.5) * 26, z = -4.5 + R() * 9; if (Math.abs(Math.abs(x) - TX) < 3.1 && Math.abs(z) < 2.4) continue; F.add(D.dot, ['#ffffff', '#ffd23f', '#ff9fc0'][i % 3], [x, 0.16, z], 0.1); F.add(D.cone, '#5cb04a', [x + 0.2, 0.12, z], [0.05, 0.3, 0.05], null, { sw: 0.1 }); }
  // Caballetes
  for (const s of [-1, 1]) for (const z of [-1.5, 0.5]) for (const q of [-1, 1]) B.add(cbox(0.2, 1.35, 0.2, 0.04), '#8a5a3a', [s * TX + q * 0.42, 0.5, z], 1, [0, 0, q * 0.55]).add(cbox(1.3, 0.14, 0.16, 0.03), '#9c6a44', [s * TX, 0.3, z]);
  S.add(B.mesh({ ink: 0.0028 }), F.mesh({ sway: clock, amp: 0.2, ink: 0.0022 })); S.add(motes(clock, { n: 26, box: [-10, 10, 0.4, 5, -6, 4], vel: [0.3, -0.12, 0], size: [0.04, 0.08], cols: ['#fff3b0', '#ffffff', '#c9f0a0'], leaf: true, glow: false, alpha: 0.8 }));
  return { step(t) { clock.value = t; } };
}
const endTex = new Map();
function ringTex(k) { if (!endTex.has(k)) { const o = k === 'o', t = paint(128, 128, (c) => { c.fillStyle = o ? '#ffe58a' : '#f6d59c'; c.fillRect(0, 0, 128, 128); c.strokeStyle = o ? '#e8a21a' : '#c98f52'; for (let r = 8; r < 62; r += 9) { c.lineWidth = 3.4; c.beginPath(); c.ellipse(64 + (r % 2), 64, r, r * 0.95, 0.3, 0, 7); c.stroke(); } if (k === 'k') { c.fillStyle = '#7a3f24'; c.beginPath(); c.ellipse(78, 52, 22, 17, 0.5, 0, 7); c.fill(); c.strokeStyle = '#4f2614'; c.lineWidth = 3; for (const r of [9, 15]) { c.beginPath(); c.ellipse(78, 52, r, r * 0.76, 0.5, 0, 7); c.stroke(); } } }); endTex.set(k, noInk(new THREE.MeshBasicMaterial({ map: t }))); t.userData = { keep: 1 }; } return endTex.get(k); }

export async function play(stage, info) {
  css(); endTex.clear();
  const { pl, teams, mg } = info, S = stage.scene, WILD = mg.vr === 1, lvl = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lvl);
  S.background = new THREE.Color('#bfe6ff'); for (const l of S.children) if (l.isDirectionalLight) l.color.set('#fff1cf'); else if (l.isHemisphereLight) { l.color.set('#f4fbff'); l.groundColor.set('#8a9a78'); }
  const world = new THREE.Group(); S.add(world); const set = forest(world), splat = splats(stage), warn = aviso(stage);
  // La misma tanda de rodajas para las dos parejas
  const order = []; { const bagK = ['n', 'n', 'g', 'n', 'k', 'n', 'o', 'n', 'g', 'k', 'n', 'o']; for (let i = 0; i < 40; i++) order.push(i < 2 ? 'n' : bagK[(i + Math.floor(rand(0, 3))) % bagK.length]); }
  const byPid = new Map(), TH = 0.62, bark = (c) => toon(c);
  const saws = teams.map((tm, ti) => {
    const g = new THREE.Group(), cx = ti ? TX : -TX; g.position.set(cx, 0, 0); world.add(g);
    // Sierra: hoja con dientes y dos mangos
    const saw = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-1.9, 0.2); sh.quadraticCurveTo(0, 0.34, 1.9, 0.2); sh.lineTo(1.9, -0.06); for (let i = 0; i < 26; i++) { const x = 1.9 - (i * 3.8) / 26; sh.lineTo(x - 0.073, -0.2 - 0.05 * Math.cos((x / 1.9) * 1.5)); sh.lineTo(x - 0.146, -0.06); } sh.lineTo(-1.9, 0.2);
    saw.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), toon('#dfe5f2'))); for (const s of [-1, 1]) saw.add(mesh(G.cyl, toon(tm.col), [s * 1.98, 0.36, 0.02], [0.09, 0.62, 0.09])); saw.position.set(0, 1.9, 0); g.add(saw);
    const T = { ti, tm, g, saw, cx, n: 0, done: 0, p: 0, logs: [], sx: 0, tx: 0, combo: 0, best: 0, per: 0, jam: 0, lastN: -1, shown: 0, pile: [], jams: 0, bots: [null, null], cut: 0, ev: 0, ek: 0 };
    T.row = tm.ids.map((id, k) => { const p = pl.find((q) => q.id === id), a = buildAnimal(p), s = k ? 1 : -1; a.scale.setScalar(0.92); a.position.set(s * 2.65, 0, 0.1); a.rotation.y = -s * 1.18; const tag = nameTag(p.nm, p.co, 0.5); tag.position.set(0, 2.35, 0); a.add(tag); g.add(a); byPid.set(id, [T, k]); return { p, a, s, pull: 9, seq: undefined }; });
    T.lab = document.createElement('div'); T.lab.className = 'pqc'; T.lab.style.left = ti ? '75%' : '25%'; stage.el.insertBefore(T.lab, stage.hud);
    return T;
  });
  // Un tronco: el trozo largo de detrás y la rodaja de delante, que es la que se corta
  const mkSlice = (k) => { const K = KIND[k], m = new THREE.Group(), s = mesh(G.cyl, bark(K.c), [0, 0, 0], [K.r, TH, K.r], [Math.PI / 2, 0, 0]), f = new THREE.Mesh(new THREE.CircleGeometry(K.r * 0.88, 26), ringTex(k)); f.position.z = TH / 2 + 0.012; m.add(s, f); return m; };
  const setLog = (T) => { const k = order[T.n % order.length], k2 = order[(T.n + 1) % order.length]; T.k = k; if (T.cur) g0(T.cur); if (T.back) g0(T.back); T.cur = mkSlice(k); T.back = mkSlice(k2); T.back.children[0].scale.y = 2.6; T.back.children[0].position.z = -1.3 + TH / 2; T.g.add(T.cur, T.back); T.y0 = 1.2 + KIND[k].r; T.cur.position.set(0, 1.2, TH / 2 + 0.05); T.back.position.set(0, 1.2, -TH / 2 - 0.05); T.slide = 0.32; T.p = 0; };
  const g0 = (o) => o.removeFromParent();
  stage.onResize = (asp) => { const k = clamp(1.55 / asp, 1, 3.2); stage.setCam(new THREE.Vector3(0, 1.4 + 3.6 * k, 14.6 * k), new THREE.Vector3(0, 1.55, -0.6)); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Compás ----------
  // Tramos [hora, golpe, ms]: el golpe n cae en hora + (n − golpe) × ms. Los cambios se apuntan con antelación
  let seg = [[0, 0, B0]], phase = 'intro', prac = false, go = false, T0 = 0, hudK = '', beep = 9, lastBeat = -1, nextCh = 9, endL = 0;
  const at = (ta) => { let s = seg[0]; for (const q of seg) if (ta >= q[0] - q[2] * 0.5) s = q; return s; }, beatOf = (ta) => { const s = at(ta); return s[1] + (ta - s[0]) / s[2]; }, timeOf = (n) => { let s = seg[0]; for (const q of seg) if (n >= q[1]) s = q; return s[0] + (n - s[1]) * s[2]; };
  const change = (ms) => { const n = Math.ceil(beatOf(nowMs())) + 4, t = timeOf(n); seg.push([t, n, ms]); if (seg.length > 3) seg.shift(); return t; };
  const tNow = () => (go ? (nowMs() - T0) / 1000 : 0), val = (T) => T.done + T.p, live = liveSender(info, 'si', 100), rd = Math.round;
  const sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), sg: go ? seg.map((s) => [rd(s[0]), s[1], s[2]]) : [], tm: saws.map((T) => [T.done, T.combo, T.jam > nowMs() ? 1 : 0, T.ev, T.ek, rd(T.p * 100)]) }, force);
  const drawHud = () => { const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, key = `${left}|${saws.map((T) => T.done)}|${phase}|${prac}`; if (key === hudK) return; hudK = key; const v = saws.map((T) => T.done), mx = Math.max(...v); scoreHud(stage, info, v.map((x) => `${x} ${x === 1 ? 'rodaja' : 'rodajas'}`), `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`, mx ? v.map((x, i) => (x === mx ? i : -1)) : []); };
  if (MGDBG.dbg) MGDBG.dbg.sierra = { sum: () => saws.map((T) => `${val(T).toFixed(1)}(a${T.jams} p${T.per} x${T.best})`).join('-'), saws, phase: () => phase, secs: tNow, timeOf, beatOf };
  const say = (T, txt, cls = '') => { T.lab.textContent = txt; T.lab.className = 'pqc'; void T.lab.offsetWidth; T.lab.className = `pqc on pop ${cls}`; T.sayT = 0.7; };
  // Un tirón: lado k (0 izquierda, 1 derecha) a la hora ta del reloj común
  function pull(T, k, ta) {
    if (!go || phase === 'end') return; const n = nowMs(), b = beatOf(ta), bn = Math.round(b), err = Math.abs(b - bn) * at(ta)[2]; if (T.jam > ta) return;
    T.row[k].pull = 0;
    if (((bn % 2) + 2) % 2 !== k) { // no le toca: se atasca
      T.jam = n + JAM; T.combo = 0; T.jams++; T.ev++; T.ek = 0; say(T, '¡Atascada!'); sfx.kbonk(); tone(170, 0.2, 'sawtooth', 0.07, 0, -60); for (let i = 0; i < 2; i++) splat(T.cx, T.saw.position.y, 0.3, '#ffd23f', 4, 0.8); return;
    }
    if (bn === T.lastN) return; const miss = T.lastN >= 0 && bn - T.lastN > 1; T.lastN = bn; if (miss) T.combo = 0;
    const q = err <= PER ? 2 : err <= BIEN ? 1 : 0; if (q) T.combo++; else T.combo = 0; if (q === 2) T.per++; T.best = Math.max(T.best, T.combo); T.ev++; T.ek = q + 1; T.tx = (k ? 1 : -1) * 0.75;
    const c = [0.05, 0.1, 0.14][q] * (1 + Math.min(T.combo, 12) * 0.022); T.p += c / KIND[T.k].w; hiss(0.17, 0.06 + 0.03 * q, 'bandpass', k ? 1500 : 1150, 0, k ? 900 : 1900); splat(T.cx + (k ? 0.5 : -0.5) * KIND[T.k].r, T.saw.position.y - 0.1, 0.1, '#f6d59c', 3 + q * 2, 0.75);
    if (q === 2) { if (T.combo > 2) say(T, `¡Perfecto! ×${T.combo}`, 's'); else say(T, '¡Perfecto!', 's'); if (T.combo % 8 === 0) sfx.sparkle(); } else if (q === 0) say(T, 'A destiempo');
    if (T.p >= 1) slice(T);
  }
  function slice(T) {
    const v = KIND[T.k].v || 1; T.done += v; T.p = 0; const m = T.cur; T.cur = null; T.logs.push({ m, t: 0, i: T.pile.length }); T.pile.push(m); T.n++; sfx.kpop(); if (v > 1) { sfx.kgold(); say(T, '¡Dorada! +2', 's'); confetti(stage, new THREE.Vector3(T.cx, 2, 1), 18, 0.6); } else say(T, '¡Rodaja!', 's'); setLog(T); drawHud(); sendLive(true);
  }
  info.input = (pid, mi) => { const q = byPid.get(pid); if (!q || !mi || mi.k !== 'si' || q[0].row[q[1]].p.bot) return; const r = q[0].row[q[1]], s = Number(mi.s) || 0; if (r.seq !== undefined && s <= r.seq) return; r.seq = s; const n = nowMs(), t = Number(mi.t) || 0; pull(q[0], q[1], t > 0 ? clamp(t, n - 700, n + 30) : n - 70); };
  info.onSeat = (pid) => { const q = byPid.get(pid); if (q) q[0].row[q[1]].seq = undefined; };
  // Bot: prepara su próximo golpe con el error propio de su nivel
  function bots(T) { const n = nowMs(); for (const k of [0, 1]) { const p = T.row[k].p; if (!p.bot) continue; const L = lvOf(p); let b = T.bots[k]; if (!b) { let m = Math.ceil(beatOf(n) + 0.35); if (((m % 2) + 2) % 2 !== k) m++; b = T.bots[k] = { m, e: gauss() * [98, 66, 42][L], no: Math.random() < [0.12, 0.05, 0.02][L], mal: Math.random() < [0.035, 0.014, 0.004][L] }; } const w = timeOf(b.m) + (b.mal ? -0.8 * at(n)[2] : clamp(b.e, -230, 230)); if (n >= w) { T.bots[k] = null; if (!b.no) pull(T, k, w); } } }
  const reset = () => saws.forEach((T) => { T.logs.forEach((l) => g0(l.m)); T.pile.forEach(g0); Object.assign(T, { n: 0, done: 0, p: 0, logs: [], pile: [], combo: 0, best: 0, per: 0, jam: 0, lastN: -1, jams: 0, bots: [null, null], tx: 0 }); setLog(T); });
  let lastR = 0;
  stage.frame = (dt, t) => {
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now; set.step(t); const n = nowMs(), s = tNow();
    if (go) {
      for (const T of saws) bots(T);
      if (!prac && phase === 'go' && s > nextCh && s < TIME - 5) { const cur = seg[seg.length - 1][2]; let ms = cur * 0.88; if (WILD) { do { ms = [400, 480, 580, 720][Math.floor(Math.random() * 4)]; } while (Math.abs(ms - cur) < 90); } ms = rd(clamp(ms, 400, 760)); change(ms); warn(ms < cur ? '¡Más rápido!' : '¡Más lento!'); sfx.alert(); sendLive(true); setTimeout(() => { if (stage.alive) warn(''); }, 1500); nextCh = s + (WILD ? rand(5.5, 7.5) : 11); }
      const bn = Math.floor(beatOf(n)); if (bn !== lastBeat && phase !== 'end') { lastBeat = bn; const o = ((bn % 2) + 2) % 2; tone(o ? 175 : 112, 0.13, 'sine', 0.2, 0, -45); hiss(0.03, 0.03, 'lowpass', 900); for (const T of saws) T.pu = [o, 0.25]; }
    }
    for (const T of saws) {
      const K = KIND[T.k], jam = T.jam > n; T.sx += ((jam ? T.tx * 0.4 : T.tx) - T.sx) * Math.min(1, dt * 15); T.shown += (T.p - T.shown) * Math.min(1, dt * 14); const y = T.y0 - 2 * K.r * T.shown + 0.1; T.saw.position.set(T.sx + (jam ? Math.sin(t * 60) * 0.04 : 0), lerp(T.saw.position.y, y, dt * 12), 0); T.saw.rotation.z = jam ? Math.sin(t * 40) * 0.05 : T.sx * 0.03;
      if (T.slide > 0) { T.slide = Math.max(0, T.slide - dt * 1.6); T.cur.position.z = TH / 2 + 0.05 - T.slide * 2; T.back.position.z = -TH / 2 - 0.05 - T.slide * 2; } if (T.p > 0.7) T.cur.rotation.x = (T.p - 0.7) * 0.25;
      if (T.pu && T.pu[1] > 0) T.pu[1] -= dt;
      for (const r of T.row) { const u = r.a.userData, k = r.s < 0 ? 0 : 1; r.pull += dt; animateAnimal(r.a, t, 0, phase === 'end' && T.win ? 2 : 0, 0); if (phase === 'end') { u.rig.rotation.x = 0; u.arms[0].rotation.x = u.arms[1].rotation.x = 0; r.a.rotation.y = lerp(r.a.rotation.y, 0, dt * 5); continue; } const ex = r.s * T.sx / 0.75; u.rig.rotation.x = -0.02 - 0.3 * ex; r.a.position.x = r.s * 2.65 + T.sx * 0.35; for (const i of [0, 1]) { u.arms[i].rotation.x = -1.35 + 0.35 * ex; u.arms[i].rotation.z = (i ? -1 : 1) * 0.16; } u.rig.position.y = go && T.pu && T.pu[1] > 0 && T.pu[0] === k ? T.pu[1] * 0.35 : 0; }
      // Rodajas cortadas: caen rodando y se apilan delante
      for (const l of T.logs) { l.t += dt; const u = Math.min(1, l.t / 0.75), row = Math.floor(l.i / 6), col = l.i % 6, gx = -1.9 + col * 0.76 + (row % 2) * 0.38, gy = 0.33 + row * 0.62, gz = 2.35; if (!l.f) l.f = [l.m.position.x, l.m.position.y, l.m.position.z]; l.m.position.set(lerp(l.f[0], gx, u), lerp(l.f[1], gy, u * u) + Math.sin(u * Math.PI) * 0.5, lerp(l.f[2], gz + row * -0.1, u)); l.m.rotation.set(0, 0, -u * 6.28 * Math.sign(gx || 1)); l.m.scale.setScalar(lerp(1, 0.42, u)); if (u >= 1 && !l.end) { l.end = 1; sfx.stamp(); } } T.logs = T.logs.filter((l) => !l.end);
      if (T.sayT > 0) { T.sayT -= dt; if (T.sayT <= 0) T.lab.classList.remove('on', 'pop'); }
    }
    stepFx(stage, dt); drawHud(); if (phase === 'go' && !prac) { const l = Math.ceil(TIME - s); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- Partida ----------
  const start = () => { T0 = nowMs(); seg = [[T0 + 900, 0, B0]]; lastBeat = -1; saws.forEach((T) => { T.lastN = -1; T.bots = [null, null]; }); go = true; };
  reset(); drawHud(); stage.big(WILD ? '¡Ritmo loco!' : 'Sierra de dos', 'pop'); stage.sub('¡Tirad uno detrás de otro, al ritmo del tambor!'); stage.help('Tira solo cuando te toque: si os pisáis, la sierra se atasca'); sendLive(true); await wait(3300);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = true; start(); phase = 'prac'; sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); saws.forEach((T) => { T.lab.className = 'pqc'; }); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true); await cuenta(stage, '¡A serrar!'); start(); phase = 'go'; sendLive(true); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); while (stage.alive && tNow() < TIME) await wait(50); clearInterval(tl); if (!stage.alive) return null;
  // Cuentan las rodajas; si hay empate, lo que lleven cortado de la siguiente
  const rank = rankBy(saws.map((T) => T.done), saws.map((T) => -Math.round(T.p * 100))), w = saws[rank[0]], tie = val(saws[0]).toFixed(2) === val(saws[1]).toFixed(2); go = false; phase = 'end'; w.win = true; if (tie) saws.forEach((T) => { T.win = true; }); endL = 0; warn(''); hudK = ''; drawHud(); sendLive(true);
  stage.big(tie ? '¡Empate!' : `¡Gana el ${teams[rank[0]].nm.toLowerCase()}!`, 'pop go'); stage.sub(saws[0].done === saws[1].done && !tie ? '¡Por un pelo: llevaba más cortado de la siguiente!' : `${w.done} ${w.done === 1 ? 'rodaja' : 'rodajas'} · mejor racha: ×${w.best}`); for (const T of saws) if (T.win) confetti(stage, new THREE.Vector3(T.cx, 2.4, 0.5), 40, 0.8); sfx.good(); await wait(2800);
  stage.big(''); stage.sub(''); saws.forEach((T) => T.lab.remove()); world.visible = false; stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt); await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)]))); return rank;
}

// ---------- Mando: un botón enorme que se enciende cuando te toca ----------
const SAW = `<svg viewBox="0 0 120 50" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"><path d="M14 14q46-9 92 0v14l-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8-7-8-7 8z" fill="#e6ebf7"/><path d="M12 5v26M108 5v26" stroke-width="12" stroke-linecap="round"/><path d="M12 5v26M108 5v26" stroke="#ff8a4a" stroke-width="5" stroke-linecap="round"/></g></svg>`;
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, ti = mg.tm.findIndex((t) => t.includes(mine.id)), k = mg.tm[ti].indexOf(mine.id), mate = s.pl.find((q) => q.id === mg.tm[ti][1 - k])?.nm || 'tu pareja'; css();
  if (c.first) {
    const [a, b] = ti ? ['#ff8fb4', '#e0246a'] : ['#8cc0ff', '#2468e0'];
    el.innerHTML = `<div class="pqw"><div class="pqst" id="pqst">¡Mira la tablet!</div><button class="pqbig wt" id="pqbig" style="--a:${a};--b:${b}"><i class="pqr" id="pqr"></i>${SAW}<span id="sitx">¡TIRA!</span><small>Estás a la ${k ? 'derecha' : 'izquierda'}</small></button></div>`;
    Object.assign(g, { seq: Date.now() % 1e9, sg: [], ev: 0, last: 0, ek: 0 }); const btn = el.querySelector('#pqbig'), ring = el.querySelector('#pqr'), tx = el.querySelector('#sitx');
    holdBtn(btn, (e) => { const pn = performance.now(), ago = e && e.timeStamp > 0 && pn - e.timeStamp >= 0 && pn - e.timeStamp < 250 ? pn - e.timeStamp : 0; send({ g: mg.n, k: 'si', s: ++g.seq, t: clockOk() ? Math.round(hostNow() - ago) : 0 }, true); vibrate(14); });
    // El aro se cierra justo en tu golpe y el botón solo brilla cuando te toca (con la hora de la tablet)
    const tick = () => { g.raf = requestAnimationFrame(tick); if (!g.sg.length) { ring.style.opacity = 0; if (!btn.classList.contains('wt')) btn.classList.add('wt'); return; } const n = nowMs(); let q = g.sg[0]; for (const x of g.sg) if (n >= x[0] - x[2] * 0.5) q = x; const b = q[1] + (n - q[0]) / q[2], d = ((((b - k + 1) % 2) + 2) % 2) - 1, mine1 = b > k - 0.6 && Math.abs(d) < 0.42 && !g.jam; if (mine1 === btn.classList.contains('wt')) { btn.classList.toggle('wt', !mine1); tx.textContent = g.jam ? '¡ATASCO!' : mine1 ? '¡TIRA!' : 'Espera'; } const p = d < 0 ? 1 + d : 0; ring.style.opacity = d < 0 ? (0.15 + 0.75 * p).toFixed(2) : 0; ring.style.transform = `translate(-50%,-50%) scale(${(1.65 - 0.85 * p).toFixed(3)})`; };
    g.raf = requestAnimationFrame(tick); c.onLeave(() => cancelAnimationFrame(g.raf));
  }
  if (!lv) return; const m = Array.isArray(lv.tm) ? lv.tm[ti] : null, on = lv.ph === 'go' || lv.ph === 'prac'; g.sg = on && clockOk() && Array.isArray(lv.sg) ? lv.sg.map((q) => [toLocal(Number(q[0]) || 0), Number(q[1]) || 0, Math.max(200, Number(q[2]) || B0)]) : []; if (!on) el.querySelector('#sitx').textContent = '¡TIRA!';
  let txt = on ? 'Tira cuando se encienda el botón' : lv.ph === 'end' ? 'Mira el podio en la tablet' : `Vas con ${mate}. ¡Preparados!`, cls = '';
  if (m && on) { const n = nowMs(); g.jam = !!m[2]; if (m[3] > g.ev) { g.ek = m[4]; g.last = n; if (!m[4]) vibrate([60, 40, 60]); } g.ev = m[3]; if (m[2]) { txt = '¡Atascada! Esperad un momento'; cls = 'mal'; } else if (n - g.last < 900) { if (g.ek === 3) { txt = m[1] > 1 ? `¡Perfecto! ×${m[1]}` : '¡Perfecto!'; cls = 's'; } else if (g.ek === 2) txt = 'Bien'; else if (g.ek === 1) txt = 'A destiempo'; } }
  const st = el.querySelector('#pqst'); if (st.textContent !== txt) st.textContent = txt; st.className = `pqst ${cls}`;
}
