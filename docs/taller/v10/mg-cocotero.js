// Sube el cocotero (todos contra todos o 1 contra 1): cada ronda se elige en secreto subir 1, 3 o 5 pasos y, si dos coinciden, no suben.
// Siete rondas; la última vale doble. Versión sorpresa «El mono mandón» (mg.vr = 1): un número prohibido por ronda.
import * as THREE from './vendor/three.module.min.js';
import { bag, palmTree, motes, cbox, D } from './mg-mates.js';
import { buildAnimal, animateAnimal, textSprite } from './scene.js';
import { sfx, tone } from './sfx.js';
import { rand, clamp, lerp, ease, vibrate } from './mgkit.js';
import { css, splats, giro } from './mgequipo.js';
import { performance, setTimeout } from './reloj.js';
import { SOL, isla, cielo, nube, cosas, figuras, nivel, partido } from './mgisla.js';

const OP = [1, 3, 5], RON = 7, META = 12, PASO = 0.6, SEP = 3.3, ELIGE = 7, BASE = 0.12;   // opciones, rondas, pasos hasta la copa, altura de un paso, separación y segundos para elegir

export async function play(stage, info) {
  css();
  const { mg, pl } = info, S = stage.scene, MONO = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, N = pl.length, X = (i) => (i - (N - 1) / 2) * SEP, ALTO = BASE + META * PASO;
  S.background = new THREE.Color('#ffd9a8'); S.add(world); const splat = splats(stage);
  // ---------- Playa al amanecer ----------
  isla(world, clock, N * SEP * 0.5 + 2.6, 3.4, 2.6, { agua: ['#8fe6d6', '#5cc0e0', '#7f9ce8'] });
  cielo(world, ['#5aa7f0', '#a9d8ff', '#ffe3b8', '#ffc58f'], -58, 16, (c, w, h) => { for (const [q, a] of [[150, 0.25], [100, 0.4], [62, 1]]) { c.fillStyle = `rgba(255,250,224,${a})`; c.beginPath(); c.arc(w * 0.72, h * 0.6, q * 0.62, 0, 7); c.fill(); } for (const [x, y, s] of [[180, 70, 24], [430, 110, 16], [560, 50, 20], [900, 60, 18], [60, 150, 14], [980, 140, 14]]) nube(c, x, y, s, '#ffffff', '#ffd9c8'); c.fillStyle = '#7fb6a8'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 12) c.lineTo(x, h * 0.86 - 26 * Math.max(0, Math.sin(x * 0.011 + 1)) - 9 * Math.sin(x * 0.03)); c.lineTo(w, h); c.fill(); });
  { const B = bag(SOL), F = bag({ ...SOL, k: 0.95 }), q = cosas(B);
    for (let i = 0; i < N; i++) { palmTree(B, F, X(i), -0.55, (ALTO + 1.35) / 1.3, 0, i * 1.3, 1.3); for (let k = 3; k < META; k += 3) { const y = BASE + k * PASO; B.add(D.cyl, '#ffffff', [X(i), y, -0.55], [0.36, 0.13, 0.36]).add(D.cyl, info.pl[i].co, [X(i), y, -0.55], [0.37, 0.07, 0.37]); } }
    const L = N * SEP * 0.5 + 1.4; q.roca(-L, -1.4, 0.9, '#b0a49a'); q.roca(L + 0.2, -1.2, 1.1, '#b0a49a'); q.sombrilla(L - 0.2, 1.4, '#ff5f9e', '#ffffff'); q.toalla(L - 1.2, 2.3, 0.3, '#3fbdf0', '#ffffff'); q.estrella(-L + 0.6, 2, 0.32); q.concha(-1, 2.6); q.concha(2.2, 2.8, 0.2, '#fff1c9'); q.flotador(-L, 0.5, 1.2, 0.62); world.add(B.mesh({ ink: 0.0026 }), F.mesh({ two: true, sway: clock, amp: 0.1 })); }
  world.add(motes(clock, { n: 20, box: [-9, 9, 0.5, 9, -5, 4], vel: [0.25, 0.12, 0], cols: ['#fff6d0'], alpha: 0.5 }));
  // Coco dorado en cada copa: quien llega, gana
  const oros = pl.map((_, i) => { const g = new THREE.Group(), B = bag(SOL); B.add(D.ball, '#ffc21f', [0, 0, 0], 0.32, null, { low: '#d08a10' }).add(D.dot, '#fff6c8', [-0.12, 0.13, 0.25], 0.07); g.add(B.mesh({ ink: 0.0035 })); g.position.set(X(i), ALTO + 1.15, 0.05); world.add(g); return g; });
  // El mono, en lo alto de un poste con su cartel
  let mono = null; if (MONO) { mono = buildAnimal({ an: 'mono', co: '#9b5cff', h: 'pirata', e: 'no', n: 'no' }); const g = new THREE.Group(), B = bag(SOL), mx = -(N * SEP * 0.5 + 1.1); B.add(D.cyl, '#a9764a', [0, 1.5, 0], [0.16, 3, 0.16], null, { low: '#7a4a2a' }).add(cbox(1.5, 0.16, 1.1, 0.05), '#c98a4c', [0, 3.05, 0]); g.add(B.mesh({ ink: 0.003 }), mono); mono.position.y = 3.12; mono.scale.setScalar(0.72); g.position.set(mx, 0, -1.2); world.add(g); }
  // ---------- Animales, con sus cartas ----------
  const rig = figuras(stage, info, world, 0.72), byPid = new Map(rig.map((r) => [r.p.id, r]));
  const carta = (txt, col, s) => { const q = textSprite(txt, col, s); q.material.depthTest = false; q.renderOrder = 8; q.visible = false; q.userData.s = q.scale.clone(); return q; };
  rig.forEach((r) => { r.num = { 1: carta('1', '#3fd0ff', 1.25), 3: carta('3', '#ffb020', 1.25), 5: carta('5', '#ff5fa2', 1.25) }; r.listo = carta('¡Listo!', '#2fcf76', 0.62); world.add(r.num[1], r.num[3], r.num[5], r.listo); r.coco = new THREE.Group(); const B = bag(SOL); B.add(D.ball, '#8a5530', [0, 0, 0], 0.26, null, { low: '#4a2c18' }); r.coco.add(B.mesh({ ink: 0.003 })); r.coco.visible = false; world.add(r.coco); });
  const proh = MONO ? { 1: carta('Prohibido el 1', '#ff3d5a', 0.8), 3: carta('Prohibido el 3', '#ff3d5a', 0.8), 5: carta('Prohibido el 5', '#ff3d5a', 0.8) } : null; if (proh) for (const k of OP) { proh[k].position.set(-(N * SEP * 0.5 + 1.1) + 0.7, 5.6, -0.6); world.add(proh[k]); }
  stage.onResize = (asp) => { const an = N * SEP + (MONO ? 4.2 : 2.4), d = Math.max(10.8 / 2 / Math.tan(Math.PI / 9), an / asp / 2 / Math.tan(Math.PI / 9)) + 1.5, x = MONO ? -0.7 : 0; stage.setCam(new THREE.Vector3(x, 5.9, d), new THREE.Vector3(x, 4.75, 0)); }; stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  // ---------- Partida ----------
  let ronda = 0, fase = '', tf = 0, veto = 0, acabo = false; const hist = new Map(rig.map((r) => [r, { 1: 1, 3: 1, 5: 1 }]));
  const J = {
    id: 'cocotero', world, rig, T: 200, sinT: true, clock, titulo: MONO ? 'El mono mandón' : 'Sube el cocotero', sub: 'Elige 1, 3 o 5… y que nadie elija lo mismo', ayuda: 'En el móvil: toca 1, 3 o 5 en secreto · Si coincides con alguien, no subes', ya: '¡A trepar!',
    prepara() { J.tp = 0; ronda = 0; fase = ''; tf = 0.1; acabo = false; rig.forEach((r) => { Object.assign(r, { h: 0, h0: 0, h1: 0, hv: 0, el: 0, bt: 0, res: '', golpe: 0 }); for (const k of OP) r.num[k].visible = false; r.listo.visible = r.coco.visible = false; }); if (proh) for (const k of OP) proh[k].visible = false; },
    marca: () => info.teams.map((t) => `${byPid.get(t.ids[0]).h}`), lider: () => { const m = Math.max(...rig.map((r) => r.h)); return m ? rig.filter((r) => r.h === m).map((r) => r.ti) : []; },
    reloj: () => (J.E.ph === 'go' || J.E.prac ? `Ronda ${Math.max(1, Math.min(RON, ronda))}/${RON}${fase === 'elige' ? ` · ${Math.max(0, Math.ceil(tf))} s` : ''}` : `${RON} rondas`),
    acaba: () => acabo, valor: (id) => byPid.get(id).h,
    vivo: () => ({ f: fase, r: ronda, tq: Math.max(0, Math.ceil(tf)), mo: veto, do: ronda === RON ? 1 : 0, me: rig.map((r) => [r.p.id, r.h, r.el ? 1 : 0]), re: fase === 'mira' || fase === 'sube' ? rig.map((r) => [r.p.id, r.el, r.res === 'ok' ? 1 : r.res === 'mal' ? 2 : 0]) : [] }),
    final: (rank) => { const em = rank.pos?.[1] === 1, r = byPid.get(info.teams[rank[0]].ids[0]); return { big: em ? '¡Empate arriba!' : `¡${r.p.nm} gana!`, sub: r.h >= META ? 'Ha llegado hasta el coco dorado' : `Ha subido ${r.h} pasos` }; },
    sim, pinta,
  };
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'cc' || fase !== 'elige' || Number(mi.r) !== ronda || !OP.includes(Number(mi.n))) return; const era = r.el; r.el = Number(mi.n); if (!era) { sfx.tap(); r.lt = 0; } J.envia(true); };
  // El bot fuerte se fija en lo que más repite cada rival
  function elige(r) {
    const L = lv(r.p); if (Math.random() < [1, 0.75, 0.35][L]) { let s = Math.random() * 3.1; for (const [k, p] of [[5, 1.15], [3, 1.05], [1, 0.9]]) { s -= p; if (s <= 0 && (k !== veto || (!L && Math.random() < 0.3))) return k; } return veto === 1 ? 3 : 1; }
    let best = null;
    for (const k of OP) { if (k === veto) continue; let p = 1; for (const o of rig) if (o !== r) { const q = hist.get(o), s = q[1] + q[3] + q[5]; p *= 1 - (q[k] * (L === 2 ? 1 : 0.3) + (L === 2 ? 0 : 0.7 * s / 3)) / s; } const v = (Math.min(k, META - r.h) + 0.9) * p * rand(...(L === 2 ? [0.55, 1.45] : [0.35, 1.65])); if (!best || v > best.v) best = { v, k }; } return best.k;
  }
  function abre() {
    if (ronda >= RON && !J.E.prac || rig.some((r) => r.h >= META)) { acabo = true; fase = 'fin'; if (J.E.prac) { acabo = false; J.prepara(); } return; }
    ronda++; fase = 'elige'; tf = ELIGE; veto = MONO ? OP[Math.floor(Math.random() * 3)] : 0; rig.forEach((r) => { r.el = 0; r.res = ''; r.bt = rand(0.9, 4.2); for (const k of OP) r.num[k].visible = false; }); if (proh) for (const k of OP) proh[k].visible = k === veto;
    stage.big(ronda === RON ? '¡Última ronda: vale doble!' : `Ronda ${ronda}`, 'pop'); J.cartel = true; J.borra = 1.3; sfx.whoosh(); J.envia(true);
  }
  function mira() {
    fase = 'mira'; tf = 1.25; for (const r of rig) if (!r.el) r.res = 'nada'; for (const r of rig) if (r.el) { r.res = r.el === veto ? 'veto' : rig.some((o) => o !== r && o.el === r.el) ? 'mal' : 'ok'; hist.get(r)[r.el] += 1; }
    rig.forEach((r) => { r.listo.visible = false; r.pt = 0; }); sfx.drum(); J.envia(true);
  }
  function sube() {
    fase = 'sube'; tf = 1.55; let n = 0; for (const r of rig) { r.h0 = r.h; r.h1 = r.h; if (r.res === 'ok') { r.h1 = Math.min(META, r.h + r.el * (ronda === RON ? 2 : 1)); n++; } else if (r.res === 'veto') r.h1 = Math.max(0, r.h - 1); if (r.res === 'mal' || r.res === 'veto') { r.coco.visible = true; r.ct = 0; } }
    if (n) sfx.hop(); if (rig.some((r) => r.res === 'mal')) setTimeout(() => { if (stage.alive) sfx.kbonk(); }, 420); if (!n) { stage.big('¡Nadie sube!', 'pop'); J.cartel = true; J.borra = 1.2; } J.envia(true);
  }
  function sim(dt) {
    if (J.borra > 0) { J.borra -= dt; if (J.borra <= 0) { stage.big(''); J.cartel = false; } }
    const n = performance.now(); tf -= Math.min(0.5, Math.max(0, n - (J.tp || n)) / 1000); J.tp = n;   // el tiempo para elegir va con el reloj, no con los fotogramas
    if (fase === 'elige') { const p = ELIGE - tf; for (const r of rig) if (r.p.bot && !r.el && p > r.bt) { r.el = elige(r); r.lt = 0; J.envia(true); } if (rig.every((r) => r.el) && tf > 0.35) tf = 0.35; if (tf <= 3 && Math.ceil(tf) !== J.pi && tf > 0.4) { J.pi = Math.ceil(tf); sfx.count(); } }
    if (tf > 0) return; if (fase === 'elige') mira(); else if (fase === 'mira') sube(); else if (fase === 'sube') { for (const r of rig) { r.h = r.h1; r.coco.visible = false; } fase = 'pausa'; tf = 0.55; J.envia(true); } else if (fase !== 'fin') abre();
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    oros.forEach((g, i) => { g.rotation.y = t * 1.4 + i; g.position.y = ALTO + 1.15 + Math.sin(t * 2 + i) * 0.05; });
    if (mono) { animateAnimal(mono, t, fase === 'elige' && tf > ELIGE - 0.6 ? (ELIGE - tf) / 0.6 : 0, fase === 'elige' ? 1 : 0, 0.4); if (proh && veto) { const q = proh[veto]; q.scale.copy(q.userData.s).multiplyScalar(1 + 0.05 * Math.sin(t * 8)); } }
    for (const r of rig) {
      const u = r.u, k = fase === 'sube' ? 1 - clamp(tf / 1.55, 0, 1) : 0, sub = fase === 'sube' && r.res === 'ok', baja = fase === 'sube' && (r.res === 'mal' || r.res === 'veto'); let h = r.h; if (sub) { const n = r.h1 - r.h0, q = clamp(k / 0.9, 0, 1) * n, e = Math.floor(q); h = r.h0 + Math.min(n, e + ease(clamp((q - e) * 1.3, 0, 1))); if (e !== r.pe && e < n) { r.pe = e; tone(430 + 45 * (r.h0 + e), 0.07, 'triangle', 0.09); splat(X(r.i) + 0.3, BASE + h * PASO + 0.4, 0, '#c08a52', 2, 0.5); } } else r.pe = -1;
      if (baja) h = lerp(r.h0, r.h1, k) - Math.sin(clamp((k - 0.27) / 0.6, 0, 1) * Math.PI) * 0.9 * (r.h0 > 0 ? 1 : 0.2); r.hv = h; animateAnimal(r.a, t, 0, r.gana ? 2 : 0, 0); const y = BASE + Math.max(0, h) * PASO; r.a.position.set(X(r.i) + (baja && k > 0.27 ? Math.sin(t * 34) * 0.06 * (1 - k) : 0), y, 0.22); r.sh.position.set(X(r.i), 0.03, 0.2); r.sh.visible = y < 1.2;
      const sube_ = sub && k < 0.92; r.a.rotation.y = giro(r.a.rotation.y, sube_ ? Math.PI : 0, dt * 14); const c = Math.sin(k * (r.h1 - r.h0) * Math.PI * 1.1); r.a.rotation.z = baja && k > 0.27 ? Math.sin(t * 22) * 0.2 * (1 - k) : 0; r.star.visible = baja && k > 0.27; r.star.rotation.y = t * 8;
      if (!r.gana) { u.arms[0].rotation.set(sube_ ? -2.6 + c * 0.7 : 0, 0, sube_ ? -0.2 : y > 0.3 ? -2.5 : -0.5); u.arms[1].rotation.set(sube_ ? -2.6 - c * 0.7 : 0, 0, sube_ ? 0.2 : y > 0.3 ? 2.5 : 0.5); }
      // Cartas: «¡Listo!» mientras se elige y el número al descubrirlo
      const cy = y + 2.35; r.lt = (r.lt || 0) + dt; r.listo.visible = fase === 'elige' && !!r.el; r.listo.position.set(X(r.i), cy, 0.7); r.listo.scale.copy(r.listo.userData.s).multiplyScalar(Math.min(1, r.lt * 5)); r.tag.visible = !(fase === 'mira' || fase === 'sube' || r.listo.visible) || !r.el;
      if (r.el && (fase === 'mira' || fase === 'sube')) { r.pt = (r.pt || 0) + dt; const q = r.num[r.el], b = Math.min(1, r.pt * 4), ok = r.res === 'ok', de = fase === 'sube' || r.pt > 0.55; q.visible = !(fase === 'sube' && k > 0.75); q.position.set(X(r.i) + (de && !ok ? Math.sin(t * 40) * 0.07 : 0), cy + 0.25 + (de && ok ? 0.14 : 0), 0.8); q.scale.copy(q.userData.s).multiplyScalar(b * (1 + 0.35 * Math.sin(b * Math.PI)) * (de ? (ok ? 1.18 : 0.72) : 1)); q.material.opacity = de && !ok ? 0.55 : 1; }
      if (r.coco.visible) { r.ct += dt; const q = r.ct / 0.42; r.coco.position.set(X(r.i) + (q > 1 ? (q - 1) * 1.1 : 0), q < 1 ? lerp(ALTO + 1, y + 1.7, q * q) : y + 1.7 + (q - 1) * 1.6 - (q - 1) * (q - 1) * 2.2, 0.45); r.coco.rotation.z = -r.ct * 9; }
      if (r.gana && J.E.ph === 'end') r.a.position.y = y + Math.abs(Math.sin(t * 6)) * 0.18;
    }
    oros.forEach((g, i) => { g.visible = !(rig[i].h >= META && J.E.ph !== 'intro'); });
  }
  return partido(stage, info, J);
}

// ---------- Mando ----------
const estilo = () => { if (document.getElementById('cccss')) return; const e = document.createElement('style'); e.id = 'cccss'; e.textContent = `
#cmg .ccw{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:3cqw;align-items:stretch}#cmg .ccw button{position:relative;border:6px solid #fff;border-radius:28px;background:var(--c);color:#fff;font:400 clamp(60px,30cqmin,170px)/1 "Lilita One",sans-serif;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;box-shadow:0 10px 0 #0e0c24;display:grid;place-content:center;justify-items:center;touch-action:none}
#cmg .ccw button small{font:400 clamp(15px,5cqmin,26px) "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a}#cmg .ccw button.on{transform:translateY(7px);box-shadow:0 3px 0 #0e0c24,0 0 0 6px #ffd23f;border-color:#ffd23f}#cmg .ccw.ya button:not(.on){filter:saturate(.4) brightness(.55)}#cmg .ccw.no button{filter:saturate(.3) brightness(.5)}#cmg .ccw.no button.on{filter:none}#cmg .ccw button.vt::after{content:"";position:absolute;inset:10%;background:linear-gradient(to top right,transparent 47%,#ff2f4a 47% 53%,transparent 53%),linear-gradient(to bottom right,transparent 47%,#ff2f4a 47% 53%,transparent 53%)}
#cmg .cch{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;font:800 clamp(13px,3.6cqmin,18px) Nunito,sans-serif}#cmg .cch i{display:inline-block;width:.8em;height:.8em;border-radius:50%;border:2px solid #fff;margin-right:5px;vertical-align:-1px}`; document.head.appendChild(e); };
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c; css(); estilo();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la tablet!</div><div class="ccw no" id="ccw">${OP.map((n, i) => `<button data-n="${n}" style="--c:${['#2fa8e8', '#ff9a1f', '#f0468f'][i]}" aria-label="Subir ${n}">${n}<small>${n === 1 ? 'paso' : 'pasos'}</small></button>`).join('')}</div><div class="cch" id="cch"></div>`;
    el.querySelector('#ccw').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-n]'); if (!b) return; e.preventDefault(); if (g.f !== 'elige') { vibrate(20); return; } g.el = +b.dataset.n; g.er = g.r; vibrate(35); sfx.tap(); send({ g: mg.n, k: 'cc', n: g.el, r: g.r }, true); g.pinta(); });
    g.pinta = () => { const w = el.querySelector('#ccw'), el2 = g.er === g.r ? g.el : 0; w.classList.toggle('no', g.f !== 'elige'); w.classList.toggle('ya', g.f === 'elige' && !!el2); w.querySelectorAll('[data-n]').forEach((b) => { b.classList.toggle('on', +b.dataset.n === el2); b.classList.toggle('vt', +b.dataset.n === g.mo); }); };
  }
  if (!lv) return; if (lv.r !== g.r || lv.f !== g.f) { if (lv.f === 'elige' && g.f !== 'elige') vibrate([40, 40, 80]); if (lv.r !== g.r && lv.r === 1) g.er = 0; g.r = lv.r; g.f = lv.f; g.mo = lv.mo; g.pinta(); }
  // Si el toque se perdió por el camino, se vuelve a mandar
  const yo = (lv.me || []).find((x) => x[0] === mine.id) || [0, 0, 0]; if (lv.f === 'elige' && g.er === g.r && g.el && !yo[2] && performance.now() - (g.rs || 0) > 400) { g.rs = performance.now(); send({ g: mg.n, k: 'cc', n: g.el, r: g.r }, true); }
  const re = (lv.re || []).find((x) => x[0] === mine.id), st = el.querySelector('#pqst'); let tx = '¡Preparados!', cl = '';
  if (lv.ph === 'end') tx = 'Mira la tablet'; else if (lv.f === 'elige') { tx = g.er === g.r && g.el ? `Has elegido ${g.el}. Puedes cambiar · ${lv.tq} s` : `${lv.do ? '¡Vale doble! ' : ''}¿Cuántos pasos? ${lv.tq} s`; cl = lv.do ? 's' : ''; } else if (re) { tx = !re[1] ? 'No has elegido' : re[2] === 1 ? `¡Subes ${re[1] * (lv.do ? 2 : 1)}!` : re[2] === 2 ? '¡Habéis elegido lo mismo!' : 'Número prohibido: bajas uno'; cl = re[2] === 1 ? 's' : 'mal'; if (g.rv !== lv.r) { g.rv = lv.r; vibrate(re[2] === 1 ? [40, 40, 40, 40, 120] : [200]); } } else if (lv.r) tx = 'Siguiente ronda…';
  if (st.textContent !== tx) st.textContent = tx; st.className = `pqst ${cl}`;
  const h = (lv.me || []).map(([id, n]) => { const p = s.pl.find((q) => q.id === id) || {}; return `<span><i style="background:${/^#[0-9a-f]{3,8}$/i.test(p.co) ? p.co : '#fff'}"></i>${id === mine.id ? 'Tú' : String(p.nm || '?').replace(/[<>&"]/g, '')}: ${Number(n) || 0}</span>`; }).join(''); if (g.hh !== h) { g.hh = h; el.querySelector('#cch').innerHTML = h; }
}
