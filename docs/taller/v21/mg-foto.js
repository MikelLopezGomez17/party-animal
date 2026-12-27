// ¡Foto! (todos contra todos o 1 contra 1): un loro fotógrafo avisa de dónde va a disparar. Hay que llegar al recuadro, posar a tiempo y que nadie te tape.
// Las fotos se sacan de verdad y las mejores se enseñan al final. Versión sorpresa «Foto loca» (mg.vr = 1): el loro cambia de sitio en el último segundo.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, motes, paint, skin, D } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { wait, rand, clamp, lerp, ease, vibrate } from './mgkit.js';
import { css, splats, trot, giro, separa, mandoCorre, estado } from './mgequipo.js';
import { SOL, lisa, isla, cielo, pintaArena, cosas, figuras, nivel, leeMando, partido, camara, letreros } from './mgisla.js';
import { decorado, cieloCoco, gaviotas, LUZ, PAL } from './decor.js';
import { performance, setTimeout } from './reloj.js';

const HX = 7.2, HZ = 4.2, VEL = 4.7, FOTOS = 8, AW = 1.95, AD = 1.45, POSA = 1.05, DIST = 5;   // arena, velocidad, fotos, medio recuadro, lo que dura la pose y a qué distancia se pone el loro
const cuentaT = (n) => Math.max(2.1, 3.6 - n * 0.2);
const POSES = [[[0, 0, -2.5], [0, 0, 2.5], 0], [[-2.7, 0, 0.1], [0.3, 0, 0.9], 0.18], [[0.2, 0, -0.95], [0.2, 0, 0.95], -0.14], [[-1.6, 0.6, 0], [0, 0, 2.6], 0.2], [[0, 0, -1.55], [0, 0, 1.55], 0]];

const estilo = () => { if (document.getElementById('ftcss')) return; const e = document.createElement('style'); e.id = 'ftcss'; e.textContent = `.mgx .ftp{position:absolute;right:2.2%;bottom:4%;width:clamp(120px,19vw,250px);padding:7px 7px 24px;background:#fffdf4;border:4px solid #1d1b3a;border-radius:8px;box-shadow:0 8px 0 rgba(29,27,58,.35);transform:rotate(4deg);pointer-events:none;z-index:2}.mgx .ftp.sale{animation:ftp .45s cubic-bezier(.3,1.6,.5,1)}@keyframes ftp{from{transform:translateY(130%) rotate(-14deg)}}.mgx .ftp canvas{position:static;display:block;width:100%;height:auto;border-radius:3px}.mgx .ftp b{position:absolute;left:0;right:0;bottom:3px;text-align:center;font:400 clamp(11px,1.4vw - 2px,15px) "Lilita One",sans-serif;color:#1d1b3a}.mgx .ftf{position:absolute;inset:0;background:#fff;pointer-events:none;opacity:0;z-index:1}.mgx .ftf.ya{animation:ftf .5s ease-out}@keyframes ftf{0%{opacity:1}100%{opacity:0}}.mgx .ftg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:2.5vw;padding:9% 4% 4%;background:rgba(29,27,58,.72);z-index:3}.mgx .ftg .ftp{position:relative;right:auto;bottom:auto;width:min(29vw,46vh);padding-bottom:34px;animation:ftp .5s cubic-bezier(.3,1.6,.5,1) backwards}.mgx .ftg .ftp:nth-child(1){--r:-5deg}.mgx .ftg .ftp:nth-child(2){--r:2deg;animation-delay:.25s}.mgx .ftg .ftp:nth-child(3){--r:6deg;animation-delay:.5s}.mgx .ftg .ftp{transform:rotate(var(--r))}.mgx .ftg b{font-size:clamp(11px,1.9vw - 2px,22px);bottom:6px}@media (orientation:portrait){.mgx .ftg{flex-direction:column;gap:2vh}.mgx .ftg .ftp{width:min(60vw,30vh)}}`; document.head.appendChild(e); };

export async function play(stage, info) {
  css(); estilo();
  const { pl, mg } = info, S = stage.scene, LOCA = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, 12.6, 9.2, 4.4); cieloCoco(world, 'dia', { y: 13 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(16.8, 10.8).rotateX(-Math.PI / 2), skin(paint(1344, 864, (c, w, h) => { pintaArena(c, w, h, '#ffe2a0', 15); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 9; c.setLineDash([30, 26]); c.beginPath(); c.roundRect(w * 0.06, h * 0.1, w * 0.88, h * 0.8, 120); c.stroke(); }))); m.position.y = 0.005; world.add(m); }
  // ---------- El jardín de las fotos: arco de flores, parterres, chiringuito, torre y los peñones detrás ----------
  { const d = decorado(LUZ.dia, 15), { B } = d; d.horizonte(-34, 0.95, -0.4);
    for (const [x, z, a, b] of [[-7.4, -7, 3.6, 2.2], [7.4, -7, 3.6, 2.2], [0, -8.2, 5, 1.8], [-11, 0.6, 1.9, 4], [11, 0.6, 1.9, 4]]) d.prado(x, z, a, b);
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; B.add(D.rock, PAL.mata[i % 2], [Math.cos(a) * 2.1, 0.2 + Math.sin(a) * 2.9, -5.6], [0.44, 0.4, 0.36], [i, i, 0], { low: PAL.copaBaja, jit: 0.07 }); B.add(D.dot, PAL.flor[i % 4], [Math.cos(a) * 2.1, 0.25 + Math.sin(a) * 2.95, -5.22], 0.18); }
    for (const s of [-1, 1]) { d.palmera(s * 9.4, -5.8, 5, 1.3, s > 0 ? 0.3 : 2.8, 1.25).palmera(s * 4.6, -8.8, 4.4, 0.9, s > 0 ? 1 : 2.1, 1.1).palmera(s * 11.4, 1.4, 4.1, 1, s > 0 ? 0.3 : 2.8, 1.1).arbol(s * 3.2, -7.9, 0.95, 0, 1).arbol(s * 11.4, -4.2, 1.15, 0, s > 0 ? 2 : 0).mata(s * 3, -6, 0.8, 0, 2).mata(s * 5.2, -6.4, 0.9, 0, 3).mata(s * 10.8, -1.6, 0.9, 0, 1).flores(s * 4, -5.4, 0.8, 8).flores(s * 10.4, 3.2, 0.9, 8).flores(s * 8.8, -4.5, 0.7, 7).roca(s * 10.8, 4.6, 0.8).helecho(s * 6, -5.4, 0.8).antorcha(s * 2.9, -4.95, 1.7); }
    d.surf(-3.9, -5.1).surf(4, -5.1, '#3fbdf0', '#ffd23f').surf(4.7, -5.3, '#b57bff', '#ffffff', -0.06).chiringuito(-7.4, -5.9, 0.4, 0.82, 'COCO BAR').torre(7.6, -6.2, 0, 0.85).sombrilla(-9.8, 2.6).toalla(-9.4, 4, 0.3).sombrilla(9.8, -0.8, '#22b8c4').castillo(6.6, 5.4, 0.8).cubo(-6.8, 5.4).pelota(3, 5.5, 0.36).estrella(-2.6, 5.5).conchas(0, 5.5, 3, 8);
    d.mastil(-5.4, -4.9, 3.4).mastil(5.4, -4.9, 3.4).banderines([-5.4, 3.3, -4.9], [-2.1, 3, -5.4], 0.4, 7).banderines([2.1, 3, -5.4], [5.4, 3.3, -4.9], 0.4, 7);
    d.mete(world, clock); }
  gaviotas(world, clock, 7.6, -24);
  world.add(motes(clock, { n: 24, box: [-8, 8, 0.5, 5, -5, 5], vel: [0.25, 0.05, 0], cols: ['#ffffff', '#ffd6f4', '#fff1c9'], leaf: true, alpha: 0.85 }));
  // ---------- El loro fotógrafo y su recuadro ----------
  const loro = new THREE.Group(), alas = [];
  { const B = bag({ ...SOL, k: 0.74 }); B.add(D.ball, '#ff4b4b', [0, 0, 0], [0.55, 0.72, 0.52], null, { low: '#b81f33' }).add(D.ball, '#ffe9b8', [0, -0.08, 0.26], [0.36, 0.48, 0.32]).add(D.ball, '#ff4b4b', [0, 0.78, 0.06], [0.46, 0.44, 0.44]); for (const s of [-1, 1]) B.add(D.ball, '#ffffff', [s * 0.2, 0.86, 0.36], [0.17, 0.2, 0.12]).add(D.dot, '#1d1b3a', [s * 0.19, 0.86, 0.47], [0.07, 0.1, 0.04]).add(D.cone, '#ff9a2a', [s * 0.17, -0.78, 0.08], [0.1, 0.24, 0.1], [Math.PI, 0, 0]); B.add(D.cone, '#ffc531', [0, 0.72, 0.54], [0.15, 0.36, 0.15], [1.9, 0, 0]); for (const [x, c] of [[-0.14, '#3fbdf0'], [0, '#ffd23f'], [0.14, '#2fcf76']]) B.add(D.ball, c, [x, -0.7, -0.5], [0.09, 0.62, 0.07], [0.8, 0, 0]).add(D.ball, c, [x * 0.8, 1.26, -0.05], [0.06, 0.24, 0.06], [-0.5, 0, -x * 2]);
    // Cámara de fotos y chaleco
    B.add(D.box, '#2d2752', [0, 0.02, 0.72], [0.66, 0.44, 0.32]).add(D.cyl, '#4b4380', [0, 0.02, 0.95], [0.2, 0.26, 0.2], [Math.PI / 2, 0, 0]).add(D.cyl, '#8fe0ff', [0, 0.02, 1.08], [0.15, 0.04, 0.15], [Math.PI / 2, 0, 0]).add(D.box, '#ffd23f', [0.2, 0.29, 0.72], [0.16, 0.1, 0.16]); loro.add(B.mesh({ ink: 0.0036 }));
    for (const s of [-1, 1]) { const g = new THREE.Group(), A = bag(SOL); A.add(D.ball, '#ff4b4b', [s * 0.4, 0, 0], [0.45, 0.1, 0.32]).add(D.ball, '#ffd23f', [s * 0.72, -0.02, -0.04], [0.32, 0.08, 0.25]).add(D.ball, '#3fbdf0', [s * 0.98, -0.04, -0.08], [0.24, 0.06, 0.18]); g.add(A.mesh({ ink: 0.0032 })); g.position.set(s * 0.42, 0.22, 0); loro.add(g); alas.push(g); } world.add(loro); }
  const flash = mesh(D.ball, lisa('#ffffff', 0.9), [0, 0.02, 1.15], 0.01); loro.add(flash);
  const cuad = new THREE.Group(), qM = lisa('#ffffff', 0.95), rel = lisa('#ffffff', 0.22); { cuad.add(new THREE.Mesh(new THREE.PlaneGeometry(AW * 2, AD * 2).rotateX(-Math.PI / 2), rel)); for (const x of [-1, 1]) for (const z of [-1, 1]) for (const [w, d] of [[0.9, 0.14], [0.14, 0.9]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), qM); m.position.set(x * (AW - w / 2 + 0.07), 0.004, z * (AD - d / 2 + 0.07)); cuad.add(m); } const c = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 24).rotateX(-Math.PI / 2), qM); c.position.y = 0.004; cuad.add(c); cuad.position.y = 0.04; cuad.visible = false; world.add(cuad); }
  const som = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2), lisa('#3a2a20', 0.28)); som.position.y = 0.035; world.add(som);
  const rig = figuras(stage, info, world), byPid = new Map(rig.map((r) => [r.p.id, r])), camF = new THREE.PerspectiveCamera(34, 1, 0.1, 200), rec = document.createElement('div'), blanco = document.createElement('div'); blanco.className = 'ftf'; stage.el.append(blanco); rec.className = 'ftp'; rec.hidden = true; stage.el.append(rec);
  let n = 0, fase = 'vuela', ft = 0, F = { x: 0, z: 0, a: 0 }, de = { x: 0, y: 4, z: -3 }, saco = false, cambio = false, fotos = [], finT = 0, ult = -1;
  camara(stage, 1.5, 9.6, 11.4, [0, 0.35, -0.5], 1, 1.85);
  const sitio = (lejos) => { for (let i = 0; i < 30; i++) { const o = { x: rand(-HX + 2.3, HX - 2.3), z: rand(-HZ + 1.9, HZ - 2.7), a: rand(-0.5, 0.5) }, d = Math.hypot(o.x - F.x, o.z - F.z); if (lejos ? d > 1.9 && d < 4 : d > 2.8) return o; } return { x: -F.x, z: 0, a: 0 }; };
  const loc = (r) => { const s = Math.sin(F.a), c = Math.cos(F.a), dx = r.x - F.x, dz = r.z - F.z; return [dx * c - dz * s, dx * s + dz * c]; };   // de lado, y hacia la cámara
  const J = {
    id: 'foto', world, rig, T: 170, clock, titulo: LOCA ? '¡Foto loca!' : '¡Foto!', sub: 'Métete en el recuadro y posa a tiempo', ayuda: 'Salir: 1 punto · Posando: +1 · En el centro: +1 · Si alguien te tapa, nada', ya: '¡Sonreíd!',
    prepara() { n = 0; fase = 'espera'; ft = 0; fotos = []; finT = 0; cuad.visible = false; rec.hidden = true; F = { x: 0, z: -0.5, a: 0 }; de = { x: 0, y: 3, z: -3.4 }; loro.position.set(de.x, de.y, de.z); rig.forEach((r, i) => { const a = (i / N) * Math.PI * 2 + 0.785; Object.assign(r, { x: Math.cos(a) * 3.4, z: Math.sin(a) * 2.4, y: 0, vx: 0, vz: 0, pts: 0, pose: 0, desc: 0, want: -1, wd: [0, 0], nt: 0, of: null, pp: 0, alive: true }); r.a.rotation.set(0, Math.atan2(-r.x, -r.z), 0); }); },
    marca: () => info.teams.map((t) => String(byPid.get(t.ids[0]).pts)), reloj: () => (n ? (n >= FOTOS ? '¡Última: doble!' : `Foto ${n} de ${FOTOS}`) : '¡Atentos!'), lider: () => { const m = Math.max(...rig.map((r) => r.pts)); return m ? info.teams.map((_, i) => i).filter((i) => byPid.get(info.teams[i].ids[0]).pts === m) : []; },
    acaba: () => finT > 0 && J.E.t() > finT, valor: (id) => byPid.get(id).pts,
    vivo: () => ({ fo: rig.map((r) => { const [v, u] = loc(r); return [r.p.id, r.pts, fase === 'cuenta' && Math.abs(v) < AW && Math.abs(u) < AD ? 1 : 0, r.pose > 0 ? 1 : 0, r.res || 0]; }), cu: fase === 'cuenta' ? Math.max(0, Math.ceil((cuentaT(n) - ft) / cuentaT(n) * 3)) : 0, nn: n }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return { big: rank.pos?.[1] === 1 ? '¡Empate!' : `¡${r.p.nm} gana!`, sub: `${r.pts} puntos de pura elegancia` }; }, cierre: galeria, sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (r && !r.p.bot && mi?.k === 'fo') leeMando(r, mi); };
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } };
  // ---------- La foto de verdad ----------
  function retrata(pie, pts) {
    try {
      const W = stage.w, H = stage.h, ch = Math.min(H, W * 0.75), r = stage.renderer, d = [Math.sin(F.a), Math.cos(F.a)]; camF.aspect = W / H; camF.fov = (2 * Math.atan(Math.tan(0.3) * (H / ch)) * 180) / Math.PI; camF.position.set(F.x + d[0] * (DIST + 0.6), 2, F.z + d[1] * (DIST + 0.6)); camF.lookAt(F.x, 1.02, F.z); camF.updateProjectionMatrix();
      const ocul = [cuad, loro, som, ...rig.map((q) => q.tag), ...rig.map((q) => q.star)], vis = ocul.map((o) => o.visible); ocul.forEach((o) => { o.visible = false; }); if (stage.q?.lvl >= 3) r.render(S, camF); else stage.effect.render(S, camF); ocul.forEach((o, i) => { o.visible = vis[i]; });
      const cv = document.createElement('canvas'), q = r.domElement, k = q.height / H, sw = ch * (4 / 3) * k, sh = ch * k; cv.width = 400; cv.height = 300; cv.getContext('2d').drawImage(q, (q.width - sw) / 2, (q.height - sh) / 2, sw, sh, 0, 0, 400, 300); fotos.push({ cv, pie, pts }); rec.replaceChildren(cv, Object.assign(document.createElement('b'), { textContent: pie })); rec.hidden = false; rec.classList.remove('sale'); void rec.offsetWidth; rec.classList.add('sale');
    } catch (e) { console.warn(e); }
  }
  function dispara() {
    const doble = n >= FOTOS ? 2 : 1, den = rig.map((r) => { const [v, u] = loc(r); return { r, v, u, in: Math.abs(v) < AW && Math.abs(u) < AD + 0.1 }; }), si = den.filter((o) => o.in); let salen = 0;
    for (const o of si) o.tap = si.some((q) => q !== o && q.u > o.u + 0.3 && Math.abs(q.v - o.v) < 0.5); const cen = si.filter((o) => !o.tap).sort((a, b) => Math.hypot(a.v, a.u * 0.6) - Math.hypot(b.v, b.u * 0.6))[0];
    for (const o of den) { const r = o.r; r.res = 0; if (!o.in) continue; if (o.tap) { r.res = 4; let3.pon('¡Tapado!', r.x, 2.9, r.z, '#ff8fa8'); continue; } const p = (1 + (r.pose > 0 ? 1 : 0) + (o === cen ? 1 : 0)) * doble; r.res = p / doble; salen++; let3.pon(`+${p}`, r.x, 2.9, r.z, p >= 3 ? '#ffd23f' : '#ffffff', p >= 3 ? 1.25 : 1); if (!J.E.prac) r.pts += p; splat(r.x, 1.4, r.z, '#ffd23f', 5 + p * 3); }
    saco = { pie: !si.length ? '¡No sale nadie!' : cen ? `${cen.r.p.nm}, en el centro` : '¡Menudo lío!', pts: si.reduce((a, o) => a + (o.r.res % 4 || 0), 0) }; sfx.ding?.(); tone(1500, 0.05, 'square', 0.14); hiss(0.12, 0.3, 'highpass', 3000); tone(900, 0.05, 'square', 0.1, 0.09); blanco.classList.remove('ya'); void blanco.offsetWidth; blanco.classList.add('ya'); if (salen) sfx.coin(); J.envia?.(true);
  }
  async function galeria() { const l = [...fotos].sort((a, b) => b.pts - a.pts).slice(0, 3); if (!l.length) return; rec.hidden = true; const g = document.createElement('div'); g.className = 'ftg'; l.forEach((f) => { const p = document.createElement('div'); p.className = 'ftp'; p.append(f.cv, Object.assign(document.createElement('b'), { textContent: f.pie })); g.append(p); }); stage.el.append(g); stage.big('Las mejores fotos', 'pop'); stage.bigEl.style.zIndex = 4; stage.bigEl.style.top = '9%'; sfx.sparkle(); await wait(4300); stage.big(''); stage.bigEl.style.zIndex = ''; g.remove(); }
  // ---------- Bots ----------
  function piensa(r, dt) {
    r.nt -= dt; const L = lv(r.p), q = cuentaT(n) - ft; if (fase !== 'cuenta') { r.of = null; r.pp = 0; if (r.nt <= 0) { r.nt = rand(0.5, 1.2); const a = rand(0, 6.28), k = Math.random() < 0.55 ? 0.5 : 0; r.wd = [Math.cos(a) * k - r.x * 0.05, Math.sin(a) * k - r.z * 0.05]; } return; }
    if (!r.of || r.of.n !== F) { const er = [1.1, 0.7, 0.4][L]; r.of = { n: F, v: rand(-er, er), u: rand(0, AD * 0.7) * [0.4, 0.8, 1][L], t: rand(0.1, 0.35) + [0.45, 0.2, 0.05][L], pt: rand(0.15, [1.35, 0.95, 0.75][L]) }; r.pp = 0; } r.of.t -= dt; if (r.of.t > 0) return;
    const s = Math.sin(F.a), c = Math.cos(F.a), x = F.x + r.of.v * c + r.of.u * s - r.x, z = F.z - r.of.v * s + r.of.u * c - r.z, d = Math.hypot(x, z); r.wd = d < 0.16 ? [0, 0] : [(x / d) * Math.min(1, d * 1.5), (z / d) * Math.min(1, d * 1.5)]; if (q < r.of.pt && !r.pp && (d < 0.9 || q < 0.3)) { r.pp = 1; r.want = performance.now(); }
  }
  // ---------- Reglas ----------
  function sim(dt, t) {
    ft += dt; if (fase === 'espera' && ft > 0.7) nueva(); else if (fase === 'vuela' && ft >= 0.75) { fase = 'cuenta'; ft = 0; cambio = false; J.envia?.(true); }
    else if (fase === 'cuenta') { const T = cuentaT(n), a = Math.ceil(((T - ft) / T) * 3); if (a !== ult && a > 0) { ult = a; stage.big(String(a), 'pop'); J.cartel = true; tone(520 + (3 - a) * 120, 0.09, 'triangle', 0.18); } if (LOCA && !cambio && T - ft < 1.0) { cambio = true; de = { x: loro.position.x, y: loro.position.y, z: loro.position.z }; F = sitio(true); vt = 0; sfx.whoosh(); let3.pon('¡Allí!', F.x, 2.4, F.z, '#ffd23f', 1.2); J.envia?.(true); } if (ft >= T) { stage.big(''); J.cartel = false; dispara(); fase = 'mira'; ft = 0; } }
    else if (fase === 'mira' && ft > 1.25) { if (n >= FOTOS && !J.E.prac) { if (!finT) finT = t + 0.1; } else nueva(); }
    for (const r of rig) {
      for (const k of ['pose', 'desc']) r[k] = Math.max(0, r[k] - dt); if (r.p.bot) { piensa(r, dt); r.ix = r.wd[0]; r.iz = r.wd[1]; }
      if (r.want > 0 && performance.now() - r.want < 200 && r.pose <= 0 && r.desc <= 0) { r.want = -1; r.pose = POSA; r.desc = POSA + 0.25; r.po = Math.floor(Math.random() * POSES.length); sfx.pop(); }
      const h = Math.hypot(r.ix, r.iz), m = Math.min(1, h), v = r.pose > 0 ? 0 : VEL, ac = 1 - Math.exp(-dt * 11); r.vx += ((h > 0.05 ? (r.ix / h) * m * v : 0) - r.vx) * ac; r.vz += ((h > 0.05 ? (r.iz / h) * m * v : 0) - r.vz) * ac; r.x = clamp(r.x + r.vx * dt, -HX, HX); r.z = clamp(r.z + r.vz * dt, -HZ, HZ);
    } separa(rig, 0.42);
  }
  let vt = 0; function nueva() { n++; de = { x: loro.position.x, y: loro.position.y, z: loro.position.z }; F = sitio(false); fase = 'vuela'; ft = 0; vt = 0; ult = -1; rig.forEach((r) => { r.res = 0; }); sfx.swish(); if (n === FOTOS) let3.pon('¡La última vale doble!', 0, 3.4, 0, '#ffd23f', 1.3); J.envia?.(true); }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    if (saco) { const s = saco; saco = false; retrata(s.pie, s.pts); } let3.pinta(dt); vt += dt; const k = ease(Math.min(1, vt / 0.7)), tx = F.x + Math.sin(F.a) * DIST, tz = F.z + Math.cos(F.a) * DIST, act = fase !== 'espera'; loro.position.set(lerp(de.x, act ? tx : 0, k), lerp(de.y, act ? 1.75 : 3, k) + Math.sin(k * Math.PI) * 1.4 + Math.sin(t * 3) * 0.1, lerp(de.z, act ? tz : -3.4, k)); loro.rotation.y = giro(loro.rotation.y, act ? F.a + Math.PI : 0, dt * 8); loro.rotation.z = Math.sin(t * 2.2) * 0.06; som.position.set(loro.position.x, 0.035, loro.position.z);
    alas.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.1 + Math.sin(t * 17) * 0.55); }); cuad.visible = (fase === 'cuenta' || fase === 'mira' || (fase === 'vuela' && k > 0.4)) && J.E.go; cuad.position.set(F.x, 0.04, F.z); cuad.rotation.y = F.a; const ur = fase === 'cuenta' ? ft / cuentaT(n) : 0; qM.color.set(ur > 0.66 ? '#ff3d5a' : ur > 0.33 ? '#ffd23f' : '#ffffff'); rel.opacity = 0.2 + ur * 0.16; cuad.scale.setScalar(1 + (fase === 'cuenta' ? 0.03 * Math.sin(t * (6 + ur * 16)) : 0)); flash.scale.setScalar(fase === 'cuenta' ? 0.04 + ur * 0.1 : 0.01);
    for (const r of rig) { const u = r.u, sp = Math.hypot(r.vx, r.vz), po = r.pose > 0; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); r.a.position.set(r.x, 0, r.z); r.sh.position.set(r.x, 0.03, r.z); if (r.gana) { r.a.rotation.set(0, giro(r.a.rotation.y, 0, dt * 8), 0); continue; }
      r.a.rotation.y = giro(r.a.rotation.y, po ? F.a : sp > 0.4 ? Math.atan2(r.vx, r.vz) : r.a.rotation.y, dt * (po ? 22 : 12)); trot(r, u, dt, po ? 0 : sp, false); const P = POSES[r.po || 0]; r.a.rotation.z = po ? P[2] : 0; if (po) { u.arms[0].rotation.set(...P[0]); u.arms[1].rotation.set(...P[1]); u.head.rotation.z = -P[2] * 1.4; u.rig.position.y = r.po === 4 ? 0.3 : 0; if (Math.random() < dt * 8) splat(r.x + rand(-0.6, 0.6), rand(1, 2), r.z, '#fff6c8', 1, 0.5); } }
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
export function ctrl(c) {
  const { el, g, mine, lv } = c; css();
  if (c.first) { mandoCorre(c, 'fo', 'POSA', 'Toca donde quieras y arrastra'); el.querySelector('#pqbt').style.setProperty('--g', 'radial-gradient(circle at 35% 30%,#ffd6f4,#c45bff 58%,#6a1fb0)'); }
  if (!lv) return; const y = (lv.fo || []).find((x) => x[0] === mine.id); if (!y) return; const [, pts, den, po, res] = y, jug = lv.ph === 'go' || lv.ph === 'prac'; if (lv.cu && lv.cu !== g.cu) vibrate(lv.cu === 1 ? 45 : 18); if (res && !g.res) { vibrate(res === 4 ? 160 : [40, 40, 40 + res * 40]); if (res < 4) sfx.coin(); } g.cu = lv.cu; g.res = res;
  el.querySelector('#pqbt').classList.toggle('vac', !!po); estado(el, lv.ph === 'end' ? 'Mira la tablet' : !jug ? '¡Preparados!' : res === 4 ? '¡Te han tapado!' : res ? `¡Has salido! ${pts} puntos` : lv.cu ? (den ? (lv.cu === 1 ? '¡POSA!' : 'Estás dentro. Espera…') : '¡Corre al recuadro!') : `${pts} ${pts === 1 ? 'punto' : 'puntos'}`, res === 4 ? 'mal' : res || (den && lv.cu === 1) ? 's' : '');
}
