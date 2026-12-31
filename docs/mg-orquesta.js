// La orquesta de la selva (1 contra todos): de noche, en un claro. Quien va solo dirige: con la palanca hacia arriba el compás acelera y hacia abajo frena, y con AMAGO la
// batuta se para a medio camino. Los demás tocan cuando la batuta llega abajo; el aro del suelo se cierra justo en ese momento. Tocar a destiempo o saltarse un golpe quita
// una vida (5 por persona, 6 si solo tocan dos). La canción sigue a la batuta (sigueMusica) y cada golpe bien dado toca una nota de la melodía. Si alguien llega al final, gana la orquesta.
// El móvil manda la hora a la que se ha pulsado, para que la red no cuente. Versión sorpresa «Golpes mudos» (mg.vr = 1): con la batuta en rojo, ese golpe no se toca.
import * as THREE from './vendor/three.module.min.js';
import { bag, turned, tube, cbox, motes, paint, skin, planks, glowTex, D } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone, hiss, sigueMusica } from './sfx.js';
import { rand, clamp, lerp, gauss, vibrate, holdBtn, nowMs, hostNow, clockOk } from './mgkit.js';
import { css, splats, aviso, estado } from './mgequipo.js';
import { lisa, isla, figuras, nivel, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco, LUZ } from './decor.js';
import { mandoVista, recarga, vistaFija, aro, CON_MANDO } from './mguno.js';

const TOPE = 60, VIDAS = { 1: 5, 2: 6, 3: 5 }, PRO = 0.17, TAR = 0.22, RED = 0.13, VE = 0.26, F0 = 1.62, SX = { 1: [0], 2: [-2.5, 2.5], 3: [-3.7, 0, 3.7] };   // segundos, vidas según cuántas personas tocan, cuánto se puede adelantar y retrasar, margen de la red, lo que hay como poco entre el amago y el golpe (para que dé tiempo a verlo), compás normal (golpes por segundo) y dónde va cada músico
const TONO = [0, 4, 7, 4, 9, 9, 7, 4, 0, 4, 7, 12, 11, 7, 2, 2, 9, 12, 9, 5, 7, 12, 7, 4, 2, 7, 11, 7, 12, 7, 0, 0], hz = (n) => 440 * 2 ** ((n + 3) / 12), alto = (f) => Math.sin(Math.PI * clamp(f, 0, 1)) ** 0.8;   // la melodía, y la altura de la batuta entre golpe y golpe
const suena = (k, n, v = 1) => { const f = hz(n); if (k === 1) { tone(n % 2 ? 210 : 165, 0.17, 'sine', 0.34 * v, 0, 92); hiss(0.05, 0.1 * v, 'bandpass', 950); } else if (k === 2) { tone(f * 2, 0.55, 'triangle', 0.1 * v); tone(f * 5.4, 0.18, 'sine', 0.035 * v); } else { tone(f, 0.3, 'sine', 0.24 * v); tone(f * 4, 0.07, 'sine', 0.07 * v); } };

const viva = (c, o = 1) => { const m = lisa(c, o); m.userData.luz = 1; return m; };   // no se apaga con la noche

export async function play(stage, info) {
  css();
  const { mg } = info, S = stage.scene, VI = mg.vr === 1, ESP = info.espejo, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world), warn = ESP ? () => {} : aviso(stage), SOLO = mg.tm[0][0], NC = mg.tm[1].length, VID = VIDAS[NC], CAM = NC > 2 ? 5.2 : 4.5, TOT = VID * NC, SOL = LUZ.noche;   // CAM: lo que tarda en volver el amago
  stage.hora = 'noche'; S.background = new THREE.Color('#141a4a'); S.add(world); { const g = new THREE.Group(); g.position.z = 2.6; world.add(g); isla(g, clock, 13.6, 10.4, 4.6); } cieloCoco(world, 'noche', { y: 13 });
  // ---------- El claro: árboles enormes, antorchas, setas y el escenario de tablas ----------
  { const d = decorado(SOL, 63), { B } = d; d.prado(0, -6.4, 12, 3).prado(-10, 1, 4, 5).prado(10, 1, 4, 5).prado(0, 6.4, 9, 1.6);
    d.arbol(-9.6, -4.4, 1.75).arbol(9.8, -4.6, 1.8, 0, 1).arbol(-5.2, -7.2, 1.5, 0, 2).arbol(5.4, -7.4, 1.55).palmera(-12, 1.6, 5.4, 1.1, 0.5, 1.3).palmera(12, 1.8, 5.2, 1.1, 2.6, 1.3).mata(-7.6, -4.6, 1.1, 0, 1).mata(7.7, -4.8, 1.1, 0, 2).helecho(-7, 4.9, 1).helecho(7.3, 5, 1.1).helecho(-9.2, 3.2, 1.2).helecho(9.4, 3.1, 1.1).seta(-6.9, 2.9, 1.3).seta(-7.4, 3.5, 0.8).seta(7.1, 3, 1.2).seta(7.7, 3.6, 0.7).roca(-8.6, 5.2, 0.7).roca(8.8, 5.3, 0.8).flores(-5.2, 5.6, 0.9, 7).flores(5.4, 5.7, 0.9, 7).tronco(-9.4, -0.4, 0.5, 1.8).tronco(9.5, -0.2, 2.6, 1.8);
    for (const s of [-1, 1]) d.antorcha(s * 6.4, -3, 2.2).antorcha(s * 6.7, 2, 1.7).publico(s * 8.4, 1.7, -s * 1.1, 0.9).publico(s * 8.9, 0.4, -s * 1.2, 0.95).publico(s * 7.9, -1.6, -s * 0.9, 0.9); d.mastil(-5.8, -3.6, 4.7).mastil(5.8, -3.6, 4.7).banderines([-5.8, 4.6, -3.6], [5.8, 4.6, -3.6], 0.8, 17);
    // Escenario: tarima redonda con su canto, concha de hojas detrás y el tocón de quien dirige
    B.add(new THREE.CylinderGeometry(5.9, 6.1, 0.5, 34), '#a8713f', [0, 0.1, -0.5], [1, 1, 0.62], null, { low: '#5d3a22' }).add(new THREE.TorusGeometry(5.95, 0.11, 6, 60).rotateX(Math.PI / 2), '#ffcf7a', [0, 0.35, -0.5], [1, 1, 0.62]);
    for (let i = 0; i < 11; i++) { const a = Math.PI * (0.08 + i * 0.084); B.add(D.ball, i % 2 ? '#2f9a5a' : '#3fb86c', [Math.cos(a) * 4.3, 0.6 + Math.sin(a) * 3.4, -4.3], [0.62, 1.7, 0.16], [0, 0, a - Math.PI / 2], { low: '#1c6a3c' }); }
    B.add(turned([[0, 0], [1.25, 0], [1.08, 0.5], [1.05, 1.15], [1.12, 1.3], [0, 1.3]], 18), '#8a5a38', [0, 0.3, -2.5], 1, null, { low: '#4f301c' }).add(D.cyl, '#e8bf84', [0, 1.62, -2.5], [1.04, 0.04, 1.04]).add(new THREE.TorusGeometry(0.62, 0.03, 5, 26).rotateX(Math.PI / 2), '#b9834c', [0, 1.65, -2.5]).add(new THREE.TorusGeometry(0.3, 0.03, 5, 20).rotateX(Math.PI / 2), '#b9834c', [0, 1.65, -2.5]);
    d.mete(world, clock);
    const s = new THREE.Mesh(new THREE.CircleGeometry(5.88, 48).rotateX(-Math.PI / 2), skin(paint(900, 900, (c, w, h) => { planks(c, w, h, 12, ['#d8a066', '#cf9558', '#e0ab72'], 9, 1); const g = c.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.5); g.addColorStop(0, 'rgba(255,230,160,.3)'); g.addColorStop(1, 'rgba(40,16,50,.42)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), { suelo: true, L: SOL })); s.scale.z = 0.62; s.position.set(0, 0.36, -0.5); world.add(s, motes(clock, { n: 42, box: [-9, 9, 0.4, 5, -5, 5], vel: [0.05, 0.08, 0], cols: ['#e8ff8a', '#ffe98a'], alpha: 0.95 })); }
  // ---------- El tambor al que baja la batuta, y la batuta ----------
  const PX = 0.42, PY = 2.66, PZ = -2.2, LB = 1.72, tam = new THREE.Group(), bat = new THREE.Group(); tam.position.set(1.98, 0.35, -2.15); world.add(tam, bat); bat.position.set(PX, PY, PZ);
  { const B = bag(SOL); B.add(turned([[0, 0], [0.5, 0], [0.42, 0.7], [0.62, 1.42], [0.6, 1.5], [0, 1.5]], 18), '#d2453f', [0, 0, 0], 1, null, { low: '#7a1f2a' }).add(D.cyl, '#fff3dc', [0, 1.5, 0], [0.58, 0.05, 0.58]).add(new THREE.TorusGeometry(0.62, 0.06, 6, 24).rotateX(Math.PI / 2), '#ffcf4a', [0, 1.45, 0]); for (let i = 0; i < 10; i++) { const a = i * 0.628; B.add(D.box, '#ffcf4a', [Math.cos(a) * 0.5, 0.95, Math.sin(a) * 0.5], [0.05, 0.9, 0.05], [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]); } tam.add(B.mesh({ ink: 0.0034 })); }
  { const B = bag(SOL); B.add(new THREE.CylinderGeometry(0.045, 0.075, LB, 8).rotateZ(-Math.PI / 2), '#fff3dc', [LB / 2, 0, 0]).add(D.ball, '#8a5a34', [0, 0, 0], 0.12); bat.add(B.mesh({ ink: 0.003 })); }
  const pun = new THREE.Mesh(D.ball, viva('#ffe066')), hal = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffd23f', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })), est = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(D.dot, viva('#ffe066', 0.42 - i * 0.055)); m.material.depthWrite = false; world.add(m); return m; }), TINTA = { thickness: 0.004, color: [0.114, 0.106, 0.227], alpha: 1, visible: true };
  pun.scale.setScalar(0.27); pun.material.userData.outlineParameters = TINTA; hal.scale.setScalar(2.1); world.add(pun, hal);
  // ---------- Instrumentos: marimba, bongós y campanas ----------
  const rig = figuras(stage, info, world, 0.86), byPid = new Map(rig.map((r) => [r.p.id, r])), jefe = byPid.get(SOLO), cor = rig.filter((r) => r !== jefe), ENC = viva('#ffd23f'), APA = viva('#3b3560');
  const arG = aro(0.93, 1.06, 48), fiG = aro(0.97, 1.03, 48); cor.forEach((r, i) => {
    const g = (r.ins = new THREE.Group()), B = bag(SOL); r.k = i; r.x = SX[NC][i]; r.z = 0.62 + (NC === 3 && i === 1 ? 0.42 : 0); g.position.set(r.x, 0.36, r.z + 0.74);
    if (i === 0) { for (const s of [-1, 1]) B.add(D.cyl, '#8a5a34', [s * 0.85, 0.32, 0], [0.06, 0.66, 0.06]).add(cbox(0.12, 0.12, 0.8, 0.03), '#8a5a34', [s * 0.85, 0.62, 0]); ['#ff5f6e', '#ff9f3f', '#ffd23f', '#5fdc7a', '#4fb8ff', '#a87bff'].forEach((c, k) => B.add(cbox(0.25, 0.09, 0.98 - k * 0.09, 0.03), c, [-0.72 + k * 0.29, 0.73, 0])); }
    else if (i === 1) { for (const [x, s, c, l] of [[-0.36, 0.42, '#3fa8ff', '#1f5fb0'], [0.4, 0.35, '#ff8a3d', '#b8501c']]) { B.add(turned([[0, 0], [s * 0.78, 0], [s * 1.04, 0.56], [s, 0.68], [0, 0.68]], 16), c, [x, 0, 0], 1, null, { low: l }).add(D.cyl, '#fff3dc', [x, 0.69, 0], [s * 0.95, 0.05, s * 0.95]).add(new THREE.TorusGeometry(s, 0.045, 6, 20).rotateX(Math.PI / 2), '#ffd23f', [x, 0.64, 0]); } }
    else { for (const s of [-1, 1]) B.add(D.cyl, '#8a5a34', [s * 0.86, 0.66, 0], [0.06, 1.32, 0.06]); B.add(D.cyl, '#8a5a34', [0, 1.3, 0], [0.06, 1.9, 0.06], [0, 0, Math.PI / 2]); ['#ffd23f', '#ff8fb0', '#7fe0ff'].forEach((c, k) => B.add(turned([[0, 0.1], [0.21, 0], [0.28, 0], [0.19, 0.16], [0.13, 0.4], [0, 0.46]], 14), c, [-0.52 + k * 0.52, 0.72, 0], 1 - k * 0.1)); }
    g.add(B.mesh({ ink: 0.0032 })); world.add(g);
    r.ar = new THREE.Mesh(arG, viva('#ffffff', 0.9)); r.fi = new THREE.Mesh(fiG, viva('#ffffff', 0.45)); for (const m of [r.ar, r.fi]) { m.position.set(r.x, 0.4, r.z + 0.35); m.material.depthWrite = false; m.renderOrder = 2; world.add(m); } r.fi.scale.set(1.32, 1, 1.05);
    r.pi = Array.from({ length: VID }, (_, k) => { const m = new THREE.Mesh(D.ball, ENC); m.scale.setScalar(0.12); m.position.set(r.x + (k - (VID - 1) / 2) * 0.32, 0.5, r.z + 1.62); world.add(m); return m; });
  });
  const T = { fi: -2, fr: F0, pa: 0, qa: false, ca: 0, js: null, tb: [], bs: [], mu: false, pm: false, hi: [], nt: 0, ob: 0, na: 1.5, gol: 0, luz: 0 }; let finT = 0;
  const vidas = () => cor.reduce((s, r) => s + r.v, 0), frac = () => T.fi - Math.floor(T.fi);
  camara(stage, 1.62, 5.5, 11.6, [0, 1.75, -0.9], 1, 1.8);
  const J = {
    id: 'orquesta', world, rig, T: TOPE, clock, ms: 80, titulo: VI ? '¡Golpes mudos!' : 'La orquesta de la selva', sub: 'Tocad cuando la batuta llegue abajo', ayuda: VI ? 'Si la batuta se pone roja, en ese golpe no se toca' : 'El aro del suelo se cierra justo en el golpe', ya: '¡Música!',
    prepara() { Object.assign(T, { fi: -2, fr: F0, pa: 0, qa: false, ca: 1.5, tb: [], bs: [], mu: false, pm: false, hi: [], nt: 1.5, ob: 0, na: 2, gol: 0, rl: 0, te: 0 }); finT = 0; cor.forEach((r) => { Object.assign(r, { v: VID, y: 0.36, pe: null, sig: null, gr: 0, sal: 0, go: 0, ro: 0, rc: 0, rs: null, alive: true, cai: 0 }); }); Object.assign(jefe, { x: 0, z: -2.62, y: 1.64, ix: 0, iz: 0 }); },
    sale() { if (!ESP && !info.dedo) sigueMusica({ n: 700, faltan: (i) => (T.tb[i] !== undefined ? T.tb[i] - ya() : (i - 1 - T.fi) / Math.max(0.3, T.pa > 0 ? F0 : T.fr) + Math.max(0, T.pa) + T.rl - ya()), hueco: Array.from({ length: 700 }, (_, i) => i * 4) }); }, quita() { sigueMusica(null); },
    marca: () => [`${TOT - vidas()}`, `${vidas()}/${TOT}`], lider: () => [], acaba: () => finT > 0 && T.rl > finT, valor: (id) => { const v = vidas() > 0; return id === SOLO ? (v ? 0 : 1) : v ? 1 : 0; },
    vivo: () => ({ mu: cor.map((r) => [r.p.id, r.v, r.rc, r.ro]), nt: [vidas(), TOT], am: Math.round((T.ca / CAM) * 100), rj: T.mu ? 1 : 0, ...(jefe.p.bot && !info.dedo ? {} : { fi: [Math.round((((T.fi % 4) + 4) % 4) * 200), Math.round(T.fr * 100), T.pa > 0 ? 1 : 0] }) }),
    final: () => (vidas() > 0 ? { big: '¡Menudo concierto!', sub: 'La orquesta aguanta hasta el final' } : { big: `¡${jefe.p.nm} gana!`, sub: 'Nadie ha podido seguir la batuta' }), sim, pinta, cierre: async () => { warn(''); sigueMusica(null); },
  };
  info.input = (pid, mi) => {
    const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'or') return;
    if (r === jefe) { r.iz = clamp(Number(mi.y) || 0, -1, 1); const j = Number(mi.j) || 0; if (T.js !== null && j !== T.js) amago(); T.js = j; return; }
    const s = Number(mi.s) || 0; if (s <= (r.sq || 0) && s > 1) return; r.sq = s; if (!J.E.go) return; const n = nowMs(), at = Number(mi.t) || 0; golpea(r, ya() - (at > 0 ? clamp((n - at) / 1000, 0, 0.45) : 0.06));
  };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.iz = 0; r.sq = 0; if (r === jefe) T.js = null; } };
  function amago(en = 9) { if (!J.E.go || T.ca > 0 || T.qa) return; T.qa = en; T.ca = CAM; }   // se para cuando falten en segundos para el golpe (quien juega: en cuanto se pueda)
  // ---------- Cada toque: con qué golpe va ----------
  const ya = () => T.rl + clamp(J.E.t() - T.te, 0, 0.1);
  function golpea(r, at) {
    if (r.v <= 0 || finT) return; r.go = 1; const b = T.bs.find((q) => at - q.t >= -q.pr && at - q.t <= q.ta && !q.h.has(r)); if (b) return b.mu ? falla(r, b, '¡Ese no!') : acierta(r, b, at - b.t); if (ya() < r.gr) return; r.pe = at;
  }
  function acierta(r, b, d) { b.h.add(r); r.pe = null; r.ro = 1; r.rc++; r.bi = 1; suena(r.k, TONO[(b.n + 33) % 32]); splat(r.x, 1.4, r.z + 0.8, ['#ffd23f', '#7fe0ff', '#ff9fd0'][r.k], Math.abs(d) < 0.07 ? 7 : 3, 0.7); }
  function falla(r, b, txt) {
    if (b) b.h.add(r); r.pe = null; const t = ya(); if (t < r.gr) return; r.gr = t + 0.34; if (b?.li) return; r.ro = 0; r.rc++; r.v = Math.max(0, r.v - 1); r.tr = 0.7; tone(hz(TONO[Math.max(0, T.bs.length) % 32]) * 0.93, 0.32, 'sawtooth', 0.09, 0, 150); let3.pon(txt, r.x, 2.9, r.z, '#ff9fb4', 0.95); if (info.dedo && r.v <= 0) r.v = VID; if (r.v <= 0) { r.alive = false; sfx.crash?.(); if (!vidas()) finT = t + 1.4; } J.envia?.(true);
  }
  function bota(tb) {   // la batuta llega abajo
    const n = Math.floor(T.fi), b = { n, t: tb, h: new Set(), mu: T.mu, li: n < 1, pr: Math.min(PRO, 0.36 / T.fr), ta: Math.min(TAR, 0.44 / T.fr) }; T.tb.push(tb); T.bs.push(b); if (T.bs.length > 6) T.bs.shift(); T.gol = 1; T.pm = T.mu; T.mu = VI && n > 3 && !T.pm && Math.random() < 0.26; if (!b.mu) { tone(118, 0.16, 'sine', 0.26, 0, 62); hiss(0.05, 0.07, 'lowpass', 900); } if (T.mu) { J.envia?.(true); }
    for (const r of cor) if (r.pe !== null && r.v > 0) { if (tb - r.pe <= b.pr) { if (b.mu) falla(r, b, '¡Ese no!'); else acierta(r, b, r.pe - tb); } }
  }
  // ---------- Bots ----------
  function dirige(dt, t) {
    const L = info.dedo ? 1 : lv(jefe.p); T.nt -= dt; T.na -= dt; if (T.nt <= 0) { T.nt = [1.9, 1.45, 1.1][L] * rand(0.7, 1.5); const s = T.ob <= 0 ? 1 : -1; T.ob = (Math.random() < 0.78 ? s : -s) * rand([0.4, 0.6, 0.75][L], 1); } jefe.iz += (-T.ob - jefe.iz) * (1 - Math.exp(-dt * 6));
    if (T.na <= 0 && T.ca <= 0) { T.na = [3.4, 1.5, 0.5][L] * rand(0.5, 1.5); info.dedo?.toca(SOLO, '#pqbt', 200); amago(rand(0.27, [0.5, 0.38, 0.31][L])); }
  }
  function toca(r, t) {   // ve la batuta con el retraso de cualquier persona y se imagina el resto: por eso pica en los amagos
    const L = lv(r.p), h = T.hi; let g = r.sig, i = h.length - 1;
    if (!g || g.ya) { const n = Math.max(g ? g.n + 1 : 1, Math.ceil(T.fi + 0.1)); g = r.sig = { n, e: gauss() * [0.075, 0.06, 0.046][L] * clamp(F0 / T.fr, 0.75, 1.2), d: clamp([0.3, 0.275, 0.255][L] + gauss() * 0.05, 0.16, 0.45), ya: false, ve: Math.random() < [0.66, 0.82, 0.93][L] }; }
    while (i > 0 && t - h[i][2] < g.d) i--; let k = i; const q = h[i], ta = g.d + [0.34, 0.27, 0.18][L]; while (k > 0 && t - h[k][2] < ta) k--;   // y calcula el compás con lo que acaba de ver: si cambia, se equivoca un poco
    if (!q || q[0] + (q[1] && h[k][1] ? (q[1] + h[k][1]) / 2 : q[1]) * (t - q[2]) < g.n + g.e * T.fr) return; g.ya = true; const mu = Math.floor(T.fi) + 1 === g.n ? T.mu : T.pm; if (mu && g.ve) return; info.dedo?.toca(r.p.id, '#orbt', 110); golpea(r, t);
  }
  // ---------- En el móvil de quien dirige ----------
  if (ESP) {
    J.recibe = (l) => { if (l.fi) { T.of = l.fi[0] / 200; T.fr = l.fi[1] / 100; T.pz = l.fi[2]; } T.mu = !!l.rj; (l.mu || []).forEach(([, v, rc, ro], i) => { const r = cor[i]; if (!r) return; if (rc !== r.rc && r.rs !== null) { r.go = 1; if (!ro) { r.tr = 0.7; let3.pon('−1', r.x, 2.9, r.z, '#ff9fb4', 1); } } r.rs = r.rc = rc; r.v = v; }); };
    J.sigue = (dt) => { const a = Math.floor(T.fi); if (!T.pz) T.fi += T.fr * dt; T.of = (T.of ?? 0) + (T.pz ? 0 : T.fr * dt); const d = ((((T.of - T.fi) % 4) + 6) % 4) - 2; T.fi += d * (1 - Math.exp(-dt * 8)); if (Math.floor(T.fi) > a) T.gol = 1; jefe.iz = ESP.mando?.()[1] || 0; };
    vistaFija(stage, [[-5.3, 0.3, 2], [5.3, 0.3, 2], [0, 4.9, -2.5], [-4.6, 3.2, -3], [4.6, 3.2, -3]], 20, CON_MANDO);
  }
  // ---------- Lo que pasa ----------
  function sim(dt, te) {
    T.te = te; T.rl += dt; const t = T.rl;   // el tiempo propio de la batuta: avanza con cada paso, así que un tirón o una pantalla a pocas imágenes no descuadra a nadie
    T.ca = T.qa ? CAM : Math.max(0, T.ca - dt); if (jefe.p.bot) dirige(dt, t); const s = -jefe.iz, sube = 0.95 + 0.35 * Math.min(1, t / 50), o = F0 + (s > 0 ? s * sube : s * 0.72); T.fr += clamp(o - T.fr, -1.5 * dt, 1.25 * dt); const f = frac();
    const fa = (1 - f) / T.fr; if (T.qa && f > 0.2 && fa >= VE && fa <= T.qa) { T.qa = false; T.pa = rand(0.46, 0.62); T.ca = CAM; tone(520, 0.12, 'triangle', 0.09, 0, 380); J.envia?.(true); }
    if (T.pa > 0) T.pa -= dt; else { const a = Math.floor(T.fi); T.fi += T.fr * dt; if (Math.floor(T.fi) > a) bota(t - frac() / T.fr); } T.hi.push([T.fi, T.pa > 0 ? 0 : T.fr, t]); if (T.hi.length > 60) T.hi.shift();
    for (const r of cor) {
      if (r.v <= 0 || finT) continue; if (r.p.bot) toca(r, t); if (r.pe !== null && t - r.pe > PRO + RED) { const u = T.bs[T.bs.length - 1], b = u && r.pe > u.t && r.pe - u.t < 0.42 && !u.h.has(r) ? u : null; const an = r.pe; falla(r, b, b ? '¡Tarde!' : '¡Pronto!'); if (!b) { if (u && u.t >= an) u.h.add(r); else r.sal = Math.floor(T.fi) + 1; } }
      for (const b of T.bs) if (!b.h.has(r) && t - b.t > b.ta + RED) { b.h.add(r); if (b.mu || b.li) continue; if (r.sal === b.n) continue; falla(r, b, '¡Se te pasó!'); }
    }
  }
  // ---------- Dibujo ----------
  const AMA = new THREE.Color('#ffe066'), ROJ = new THREE.Color('#ff3d4f'), P = new THREE.Vector3(), col = new THREE.Color();
  function pinta(dt, t) {
    let3.pinta(dt); const fin = J.E.ph === 'end', go = J.E.go || fin, f = go ? frac() : 0.35, h = alto(f), an = lerp(-0.36, 1.12, h); T.gol = Math.max(0, T.gol - dt * 5); bat.rotation.z = an; const te = T.pa > 0 || T.pz ? Math.sin(t * 60) * 0.03 : 0; P.set(PX + Math.cos(an) * LB + te, PY + Math.sin(an) * LB, PZ);
    col.copy(T.mu ? ROJ : AMA); pun.material.color.copy(col); hal.material.color.copy(col); pun.position.copy(P); hal.position.copy(P); pun.scale.setScalar(0.27 + T.gol * 0.12); hal.scale.setScalar(2.1 + T.gol * 1.7); tam.scale.set(1 + T.gol * 0.09, 1 - T.gol * 0.13, 1 + T.gol * 0.09);
    T.es = T.es || []; T.es.unshift([P.x, P.y]); if (T.es.length > 22) T.es.pop(); est.forEach((m, i) => { const q = T.es[(i + 1) * 3]; m.visible = !!q; if (q) { m.position.set(q[0], q[1], PZ - 0.04); m.scale.setScalar(0.2 - i * 0.018); m.material.color.copy(col); } });
    if (!ESP) warn(J.E.go && T.mu && VI ? '¡Este golpe no!' : '');
    { const r = jefe, u = r.u; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(-0.08, r.y + T.gol * 0.03, r.z); r.sh.position.set(0, r.y + 0.03, r.z); r.a.rotation.y = 0; if (!r.gana) { u.arms[1].rotation.set(-0.5, 0, 1.15 + an * 0.75); u.arms[0].rotation.set(-0.4, 0, -1 - h * 0.8); } }
    for (const r of cor) {
      const u = r.u, viva = r.v > 0; r.go = Math.max(0, r.go - dt * 6); r.tr = Math.max(0, (r.tr || 0) - dt); r.cai = lerp(r.cai || 0, viva ? 0 : 1, 1 - Math.exp(-dt * 5)); animateAnimal(r.a, t + r.i, 0, r.gana ? 2 : !viva || r.tr > 0 ? -1 : 0, 0);
      r.a.position.set(r.x, 0.36 + (viva && go ? Math.max(0, T.gol) * 0.05 : 0) - r.cai * 0.16, r.z - 0.12); r.sh.position.set(r.x, 0.39, r.z); r.a.rotation.set(0, r.tr > 0 ? Math.sin(t * 40) * 0.08 : 0, 0); if (!r.gana) { if (viva) { const g = r.go, k = Math.floor(T.fi) % 2; u.arms[0].rotation.set(-1.75 + (k ? g : g * 0.4) * 1.05, 0, 0.18); u.arms[1].rotation.set(-1.75 + (k ? g * 0.4 : g) * 1.05, 0, -0.18); } else { u.arms[0].rotation.set(-0.2, 0, 0.15); u.arms[1].rotation.set(-0.2, 0, -0.15); } }
      r.ins.scale.set(1 + r.go * 0.06, 1 - r.go * 0.12, 1 + r.go * 0.06); r.ins.rotation.set(0, 0, r.cai * 0.5); r.ins.position.y = 0.36 - r.cai * 0.08; const e = 1 + (1 - f) * 1.15; r.ar.visible = r.fi.visible = viva && J.E.go; r.ar.scale.set(1.32 * e, 1, 1.05 * e); r.ar.material.opacity = 0.25 + f * 0.7; r.ar.material.color.copy(T.mu ? ROJ : r.go > 0.2 && r.ro ? col.set('#7dffb0') : AMA); r.fi.material.color.set(T.gol > 0.3 ? '#ffffff' : '#fff6d0'); r.fi.material.opacity = 0.4 + T.gol * 0.6;
      r.pi.forEach((m, k) => { m.material = k < r.v ? ENC : APA; });
    }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c, solo = mg.tm[0][0] === mine.id; css();
  if (c.first) {
    if (solo) mandoVista(c, 'or', 'AMAGO', 'Arriba acelera, abajo frena', play, '#ff4d6d');
    else {
      g.s = 0; g.rc = null; el.innerHTML = '<div class="pqst" id="pqst">¡Mira la pantalla!</div><button type="button" class="pqbig" id="orbt" style="--a:#ffe27a;--b:#f5a524">TOCA</button>';
      const b = el.querySelector('#orbt'); holdBtn(b, (e) => { const pn = performance.now(), at = e && e.timeStamp > 0 && pn - e.timeStamp >= 0 && pn - e.timeStamp < 250 ? pn - e.timeStamp : 0; send({ g: mg.n, k: 'or', s: ++g.s, t: clockOk() ? Math.round(hostNow() - at) : 0 }, true); vibrate(14); });
    }
  }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac', [v, tot] = lv.nt || [0, 15]; g.v3?.pon(lv);
  if (solo) { recarga(el, (lv.am || 0) / 100); estado(el, lv.ph === 'end' || (jug && !v) ? 'Mira la pantalla' : !jug ? '¡Que pierdan el compás!' : v === 1 ? '¡Solo les queda 1 vida!' : v <= 3 ? `¡Solo les quedan ${v} vidas!` : `Vidas de la orquesta: ${v} de ${tot}`, v <= 3 && jug ? 's' : ''); return; }
  const y = (lv.mu || []).find((x) => x[0] === mine.id); if (!y) return; const [, vi, rc, ro] = y, b = el.querySelector('#orbt'); if (g.rc !== null && rc !== g.rc && !ro) vibrate([120, 40, 60]); if (rc !== g.rc) { g.rc = rc; g.ok = ro; clearTimeout(g.cl); b.style.setProperty('--a', ro ? '#a8ffcc' : '#ff9fb4'); b.style.setProperty('--b', ro ? '#1fae5c' : '#d8344f'); g.cl = setTimeout(() => { b.style.setProperty('--a', '#ffe27a'); b.style.setProperty('--b', '#f5a524'); }, 230); }
  b.classList.toggle('wt', vi <= 0 && jug); estado(el, lv.ph === 'end' || (jug && vi <= 0) ? 'Mira la pantalla' : !jug ? '¡Preparados!' : lv.rj ? '¡Este golpe no!' : vi === 1 ? '¡Última vida!' : `Vidas: ${vi}`, jug && (lv.rj || vi === 1) ? 'mal' : '');
}
