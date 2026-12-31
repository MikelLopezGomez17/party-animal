// Equilibrio Mortal: los animales cruzan una cuerda finísima e interminable con una pesa en cada mano.
// Se les ve de espaldas, alejándose: su izquierda es la izquierda de la pantalla, la misma del botón IZQ del móvil.
// En el móvil hay dos botones, izquierda y derecha: mantener uno carga peso hacia ese lado para hacer contrapeso.
// Recto es el 100 % de equilibrio y el 50 % es casi 45°: por debajo, te caes. De vez en cuando sopla una racha
// de viento que obliga a cargar más un lado, o se posa un pájaro en una de las pesas y hay que aguantarle el peso
// hasta que se va. Cada vez cuesta más; gana quien más aguante.
// Cada móvil calcula el equilibrio de su propio animal (así responde al instante) y la tablet lo dibuja.
// Todo lo que tiene lado va en coordenadas de pantalla: negativo es la izquierda de la pantalla y positivo la derecha,
// en la tablet y en el móvil (ángulo, viento, pájaro y botones).
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, mesh, G, fuse } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { buildMundo } from './eqmundo.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, liveSender, vibrate, practice, holdBtn, MGDBG } from './mgkit.js';
import { FALL, T_MAX, BIRD_WARN, balance, makeWind, windAt, birdAt, newBal, stepBal, newBot, botThink } from './eqsim.js';
import { performance, setTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame } from './reloj.js';

const LANE = 2.7, PRAC = 10, SPEED = 2.4, STRIDE = 0.56;
const FLAG_GEO = new THREE.ConeGeometry(1, 1, 4), ROPE_GEO = new THREE.CylinderGeometry(1, 1, 1, 8);   // un banderín es plano y la cuerda, finísima
FLAG_GEO.userData.keep = ROPE_GEO.userData.keep = true;
// El pájaro se ve pequeño: con las piezas normales cada uno costaba unos 7.000 triángulos por fotograma (contorno incluido)
const BIRD_SPH = new THREE.SphereGeometry(1, 10, 7), BIRD_DOT = new THREE.SphereGeometry(1, 6, 4), BIRD_CONE = new THREE.ConeGeometry(1, 1, 8);
BIRD_SPH.userData.keep = BIRD_DOT.userData.keep = BIRD_CONE.userData.keep = true;
const SIDE = ['#ff8a1f', '#9b5cff'];   // pesa izquierda naranja y derecha morada, como los botones del móvil
const fmtT = (s) => (Math.round(s * 10) / 10).toFixed(1).replace('.', ',');
const balCls = (v) => (v >= 80 ? '' : v >= 65 ? ' warn' : ' bad');

function css() {
  if (document.getElementById('eqcss')) return;
  const s = document.createElement('style');
  s.id = 'eqcss';
  s.textContent = (self.PAz || String)(`
.mgx .eqlab{position:absolute;left:0;top:0;display:grid;justify-items:center;pointer-events:none;will-change:transform;transform-origin:50% 100%}
.mgx .eqlab b{font:400 clamp(22px,3.8vw - 2px,48px)/1 "Lilita One",sans-serif;color:#7dff9a;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-shadow:0 3px 0 #1d1b3a}
.mgx .eqlab.warn b{color:#ffd23f}
.mgx .eqlab.bad b{color:#ff5a5a;animation:eqshake .12s linear infinite}
.mgx .eqlab.out b{color:#e6e8f5;font-size:clamp(16px,2.6vw - 2px,32px)}
.mgx .eqlab.win b{color:#ffd23f}
.mgx .eqlab span{font:400 clamp(11px,1.7vw - 2px,18px)/1.25 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;background:var(--c);border:3px solid #1d1b3a;border-radius:10px;padding:0 9px;margin-top:3px;white-space:nowrap}
@keyframes eqshake{0%,100%{transform:translateX(-2px)}50%{transform:translateX(2px)}}
.mgx .eqtop{position:absolute;left:50%;top:clamp(62px,11vh,112px);transform:translateX(-50%);display:grid;justify-items:center;gap:6px;pointer-events:none}
.mgx .eqtop.low{top:136px}
.mgx .eqwd,.mgx .eqbd{display:none;font:400 clamp(18px,3.2vw - 2px,40px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;background:rgba(29,27,58,.32);border-radius:16px;padding:6px 18px;white-space:nowrap}
.mgx .eqbd{font-size:clamp(15px,2.6vw - 2px,32px);align-items:center;gap:.35em}
.mgx .eqwd.on{display:block;animation:eqpop .2s both}
.mgx .eqbd.on{display:flex;animation:eqpop .2s both}
.mgx .eqwd.warn,.mgx .eqbd.warn{color:#ffd23f}
.mgx .eqbd svg{width:1.25em;height:1.25em;flex:none}
.mgx .eqbd.r svg{transform:scaleX(-1)}
@keyframes eqpop{0%{transform:scale(.6);opacity:0}100%{transform:none;opacity:1}}
#cmg .eqsn{position:absolute;inset:0;pointer-events:none;opacity:.75;background-image:radial-gradient(circle,#fff 0 2.2px,transparent 3px),radial-gradient(circle,#fff 0 1.5px,transparent 2.2px),radial-gradient(circle,#dfeaff 0 3px,transparent 3.8px);background-size:74px 92px,52px 66px,118px 140px;background-position:0 0,20px 30px,50px 10px;animation:eqsn 3.2s linear infinite}
@keyframes eqsn{to{background-position:74px 184px,72px 162px,168px 290px}}
#cmg .eqw.snow>*:not(.eqsn){position:relative}
#cmg .eqvt{font:400 clamp(16px,6.6cqmin - 2px,30px)/1.1 "Lilita One",sans-serif;color:#1d3f78;background:#eaf4ff;border:3px solid #1d1b3a;border-radius:14px;padding:.3cqh 4cqmin .5cqh}
#cmg .eqw{display:grid;grid-template:"m m" auto "l r" 1fr / 1fr 1fr;gap:2cqh 3cqw;flex:1;min-height:0;width:100%}
#cmg .eqm{grid-area:m;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8cqh;min-width:0}
#cmg .eqwind{min-height:1.3em;font:400 clamp(13px,4.6cqmin - 2px,22px)/1.3 "Lilita One",sans-serif;color:#fff;white-space:nowrap}
#cmg .eqwind.warn{color:#ffd23f}
#cmg .eqn{font:400 clamp(44px,20cqmin - 2px,110px)/1 "Lilita One",sans-serif;color:#7dff9a;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill}
#cmg .eqn i{font-style:normal;font-size:.48em;margin-left:.06em}
#cmg .eqn.warn{color:#ffd23f}
#cmg .eqn.bad{color:#ff5a5a}
#cmg .eqn.off{color:#c9cbe0}
#cmg .eqg{position:relative;width:min(94%,440px);height:clamp(18px,5cqmin,26px);border-radius:99px;border:3px solid #1d1b3a;background:linear-gradient(90deg,#ff5a5a 0 6%,#ffd23f 22%,#5fe08a 40% 60%,#ffd23f 78%,#ff5a5a 94% 100%);box-shadow:0 4px 0 #0e0c24}
#cmg .eqg u{position:absolute;top:50%;left:50%;width:clamp(24px,7cqmin,34px);aspect-ratio:1;border-radius:50%;background:#fff;border:4px solid #1d1b3a;transform:translate(-50%,-50%);will-change:left}
#cmg .eqg s{position:absolute;left:50%;top:-5px;bottom:-5px;width:3px;margin-left:-1.5px;background:#1d1b3a;border-radius:2px;opacity:.55}
#cmg .eqg i{position:absolute;bottom:58%;width:clamp(32px,10cqmin,48px);aspect-ratio:1;opacity:0;transform:translateY(-70%) scale(.5);transition:opacity .12s,transform .22s cubic-bezier(.3,1.7,.5,1);pointer-events:none}
#cmg .eqg i.l{left:-5px}
#cmg .eqg i.r{right:-5px}
#cmg .eqg i svg{display:block;width:100%;height:100%}
#cmg .eqg i.r svg{transform:scaleX(-1)}
#cmg .eqg i.on{opacity:1;transform:none}
#cmg .eqg i.on.warn{animation:eqblink .22s steps(2,jump-none) infinite}
@keyframes eqblink{0%{opacity:1}100%{opacity:.25}}
#cmg .st.bird{color:#ffd23f}
#cmg .eqb{min-width:0;min-height:0;border-radius:28px;border:5px solid #fff;box-shadow:0 10px 0 #0e0c24;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1cqh;touch-action:none;transition:transform .04s,box-shadow .04s,filter .2s;color:#fff;font:400 clamp(20px,8cqmin - 2px,38px) "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill;padding:0}
#cmg .eqb.l{grid-area:l;background:radial-gradient(circle at 35% 30%,#ffc98a,#ff8a1f 58%,#c45f06)}
#cmg .eqb.r{grid-area:r;background:radial-gradient(circle at 65% 30%,#cdb0ff,#9b5cff 58%,#6a35c9)}
#cmg .eqb.dn{transform:translateY(8px);box-shadow:0 2px 0 #0e0c24}
#cmg .eqb.off{filter:grayscale(.85) brightness(.72)}
#cmg .eqb svg{width:min(40%,24cqmin,120px);height:auto;pointer-events:none}
#cmg .eqb b{pointer-events:none;font-weight:400}
@container cmg (min-aspect-ratio:1/1){
  #cmg .eqw{grid-template:"l m r" 1fr / 1fr minmax(0,1.1fr) 1fr}
}
`);
  document.head.appendChild(s);
}
// Pesa con una flecha hacia el lado del botón
const WEIGHT = (dir) => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M24 22a8 8 0 1 1 16 0" fill="none" stroke-width="6"/><path d="M17 24h30l7 27a5 5 0 0 1-5 6H15a5 5 0 0 1-5-6z" fill="#fff"/><path d="${dir < 0 ? 'M38 33 26 41l12 8' : 'M26 33l12 8-12 8'}" fill="none" stroke-width="5"/></g></svg>`;

// Pájaro tropical visto de lado, mirando a la derecha (el del lado derecho se dibuja en espejo, mirando hacia dentro)
const BIRD = '<svg viewBox="0 0 42 40" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path d="M7 19 1 28l11-2z" fill="#2f7dff"/><path d="M16 31v6M23 32v5" fill="none"/><ellipse cx="18" cy="23" rx="11" ry="9.5" fill="#ff3b4a"/><circle cx="27" cy="13" r="7.6" fill="#ff3b4a"/><path d="M26 6 29 1l2 5.5" fill="#ffd23f"/><path d="M33.5 9.5 41 14l-7.5 3.5z" fill="#ffd23f"/><path d="M11 21c5-6 11-5 14 1-4 6-10 6-14-1z" fill="#2f7dff"/><circle cx="29.5" cy="11.5" r="1.7" fill="#1d1b3a" stroke="none"/></g></svg>';

// Mancuerna para la mano: barra y dos discos del color de su lado (una sola malla).
function dumbbell(col) {
  const g = new THREE.Group();
  g.add(mesh(G.cyl, toon('#56577a'), [0, 0, 0], [0.035, 0.46, 0.035], [Math.PI / 2, 0, 0]));
  for (const z of [-0.21, 0.21]) {
    g.add(mesh(G.cyl, toon(col), [0, 0, z], [0.15, 0.1, 0.15], [Math.PI / 2, 0, 0]));
    g.add(mesh(G.cyl, toon('#2b2d42'), [0, 0, z + Math.sign(z) * 0.07], [0.085, 0.05, 0.085], [Math.PI / 2, 0, 0]));
  }
  fuse(g);
  g.position.set(0, -0.42, 0);
  return g;
}
// Pájaro tropical: mira hacia +z y tiene las patas en el origen. Son dos mallas: el cuerpo entero y las dos alas,
// que aletean cambiando de escala (hacia arriba en uve, hacia abajo pegadas al cuerpo).
function makeBird() {
  const g = new THREE.Group(), body = new THREE.Group(), wings = new THREE.Group();
  const red = toon('#ff3b4a'), blue = toon('#2f7dff'), yel = toon('#ffd23f');
  body.add(mesh(BIRD_SPH, red, [0, 0.16, 0], [0.135, 0.155, 0.17]));
  body.add(mesh(BIRD_SPH, toon('#ffe9a8'), [0, 0.13, 0.065], [0.1, 0.11, 0.115]));
  body.add(mesh(BIRD_SPH, red, [0, 0.345, 0.075], 0.108));
  body.add(mesh(BIRD_CONE, yel, [0, 0.33, 0.235], [0.058, 0.17, 0.075], [Math.PI / 2, 0, 0]));
  body.add(mesh(BIRD_CONE, yel, [0, 0.475, 0.04], [0.032, 0.11, 0.032], [-0.45, 0, 0]));
  body.add(mesh(G.box, blue, [0, 0.11, -0.215], [0.1, 0.03, 0.24], [0.55, 0, 0]));
  for (const sx of [-1, 1]) {
    body.add(mesh(BIRD_DOT, toon('#ffffff'), [sx * 0.068, 0.375, 0.135], 0.036));
    body.add(mesh(BIRD_DOT, toon('#1d1b3a'), [sx * 0.08, 0.378, 0.158], 0.019));
    body.add(mesh(BIRD_DOT, toon('#ff8a1f'), [sx * 0.055, 0.018, 0.03], [0.032, 0.022, 0.05]));
    wings.add(mesh(BIRD_SPH, blue, [sx * 0.21, 0.07, 0], [0.14, 0.022, 0.105], [0, 0, sx * 0.5]));
  }
  fuse(body); fuse(wings);
  wings.position.set(0, 0.2, -0.015);
  g.add(body, wings);
  g.scale.setScalar(1.3);
  g.visible = false;
  return { g, wings, mode: 0, side: 0, t: 0, ry: 0, from: new THREE.Vector3(), ph: Math.random() * 6 };
}

function flakeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 15);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
export async function play(stage, info) {
  css();
  const { pl, team, teams, mg } = info;
  const S = stage.scene;
  const n = pl.length, W = n * LANE;
  const teamed = teams.some((t) => t.ids.length > 1);
  const seed = 1 + Math.floor(Math.random() * 1e6);

  // ---------- Escenario: una cuerda sobre un mar de nubes ----------
  const SKY = '#8fd6ff';
  // Versión sorpresa «Ventisca» (mg.vr = 1): cielo gris, nieve y rachas mucho más seguidas (makeWind con storm)
  const SNOW = info.mg.vr === 1;
  const lvOf = (p) => (p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);   // dificultad: 0 fácil, 1 normal, 2 difícil
  const mkBot = (p, a = 0.15) => { const [x, y] = [[-0.55, -0.1], [a, 0.75], [0.85, 1.2]][lvOf(p)]; return newBot(rand(x, y)); };
  stage.lejos = 6; S.background = new THREE.Color(SNOW ? '#aebfd8' : SKY);
  S.fog = SNOW ? new THREE.Fog('#aebfd8', 20, 82) : new THREE.Fog('#c9ecff', 40, 150);
  const world = buildMundo(S, { W, SNOW, seed });

  // Rachas de viento: rayas blancas que cruzan la pantalla
  const streakM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false });
  streakM.userData.outlineParameters = { visible: false };
  // Nieve: copos sueltos que caen y se van con el viento
  const NF = 420, flakes = SNOW ? (() => {
    const pos = new Float32Array(NF * 3), geo = new THREE.BufferGeometry();
    for (let i = 0; i < NF; i++) pos.set([rand(-13, 13), rand(-2, 7.5), rand(-14, 7)], i * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.PointsMaterial({ color: '#ffffff', size: 0.25, map: flakeTex(), transparent: true, depthWrite: false, fog: false });
    m.userData.outlineParameters = { visible: false };
    const o = new THREE.Points(geo, m);
    o.frustumCulled = false; S.add(o);
    return { o, pos, geo, vx: 0 };
  })() : null;
  function snowStep(dt, t, f) {
    flakes.vx += (f * 5.5 - flakes.vx) * (1 - Math.exp(-dt * 4));
    const { pos } = flakes;
    for (let i = 0; i < NF; i++) {
      const j = i * 3;
      pos[j] += (flakes.vx + Math.sin(t * 1.3 + i) * 0.5) * dt; pos[j + 1] -= (1.5 + (i % 7) * 0.22) * dt;
      if (pos[j + 1] < -2) pos[j + 1] += 9.5;
      if (pos[j] > 13) pos[j] -= 26; else if (pos[j] < -13) pos[j] += 26;
    }
    flakes.geo.attributes.position.needsUpdate = true;
  }
  const streaks = Array.from({ length: SNOW ? 26 : 16 }, () => {
    const m = mesh(G.box, streakM, [rand(-12, 12), rand(0.2, 3.8), rand(-5, 4.5)], [rand(1.2, 2.6), 0.035, 0.035]);
    m.visible = false; m.userData.v = rand(13, 22);
    S.add(m);
    return m;
  });

  const flagCol = ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76'];
  // Todas las cuerdas en una malla y todos los banderines en otra. Los banderines van cada FLAG_D y repiten color cada 4:
  // la malla entera avanza con los pasos y vuelve atrás cada 4 banderines, que no se nota.
  const FLAG_D = 5.2, ropes = new THREE.Group(), flags = new THREE.Group();
  const rig = pl.map((p, i) => {
    const x0 = (i - (n - 1) / 2) * LANE;
    // Su cuerda, hasta donde alcanza la vista, con banderines
    ropes.add(mesh(ROPE_GEO, toon('#e0b77a'), [x0, -0.042, -60], [0.042, 150, 0.042], [Math.PI / 2, 0, 0]));
    for (let k = -4; k <= 12; k++) {
      flags.add(mesh(FLAG_GEO, toon(teamed ? teams[team.get(p.id)].col : flagCol[(k + i + 8) % 4], { outline: false }), [x0, -0.24, -52 + k * FLAG_D + (i % 2) * 2.6], [0.13, 0.3, 0.03], [Math.PI, 0, 0]));
    }
    const a = buildAnimal(p);
    a.position.set(x0, 0, 0);
    a.rotation.y = Math.PI;   // de espaldas a la cámara: su izquierda es la izquierda de la pantalla
    S.add(a);
    // Brazos y pesas por lado de PANTALLA: índice 0, izquierda; 1, derecha. De espaldas, el de la izquierda de la pantalla
    // es su brazo izquierdo (arms[1], el que de frente quedaría a nuestra derecha).
    const u = a.userData;
    const arms = [u.arms[1], u.arms[0]];
    const hands = arms.map((arm, k) => { const d = dumbbell(SIDE[k]); arm.add(d); return d; });
    const bird = makeBird();
    S.add(bird.g);
    const lab = document.createElement('div');
    lab.className = 'eqlab';
    lab.style.setProperty('--c', (teamed ? teams[team.get(p.id)].col : p.co) || '#ff3d7f');
    lab.innerHTML = `<b>100 %</b><span>${esc(p.nm)}</span>`;
    stage.el.insertBefore(lab, stage.hud);
    return {
      p, a, x0, arms, hands, bird, dip: 0, lab, num: lab.firstChild, shown: '', idx: i, get puppet() { return !p.bot; },
      b: newBal(seed, i), bot: p.bot ? mkBot(p) : null, u: 0, seq: 0, last: 0, lost: false,
      vis: 0, out: false, time: 0, fall: null, mood: 0, oops: 0,
    };
  });
  fuse(ropes); fuse(flags);
  S.add(ropes, flags);
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  const animals = new Map(rig.map((r) => [r.p.id, r.a]));
  const top = document.createElement('div');
  top.className = 'eqtop';
  top.innerHTML = '<div class="eqwd"></div><div class="eqbd"></div>';
  stage.el.insertBefore(top, stage.hud);
  const wd = top.firstChild, bd = top.lastChild;
  stage.onResize = (asp) => {
    const k = clamp((W + 3.4) / (asp * 7.3), 0.62, 3);
    stage.setCam(new THREE.Vector3(0, 1.5 + 1.5 * k, 9.9 * k), new THREE.Vector3(0, 1.3, 0));
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  let phase = 'intro', ep = -1, r0 = 0, lastT = 0, prac = false, cd = 0, gusts = makeWind(seed, true, SNOW), dist = 0, windKey = '', gustOn = false, endT = 0;
  const live = liveSender(info, 'eq', 120);
  const el = () => performance.now() - r0;
  const timeOf = (r) => (r.out ? r.time : phase === 'go' ? el() / 1000 : endT);
  const teamVal = () => teamAvg(teams, (id) => timeOf(byPid.get(id)));
  const sendLive = (force) => live({
    ph: phase, ep, cd, sd: seed, el: phase === 'go' ? Math.round(el()) : 0,
    out: Object.fromEntries(rig.filter((r) => r.out).map((r) => [r.p.id, Math.round(r.time * 10)])), al: rig.filter((r) => !r.out).length,
  }, force);
  let hudKey = '';
  const drawHud = () => {
    const tt = phase === 'go' ? el() / 1000 : endT;
    const clock = `<div class="sc clock">${prac ? 'Ensayo' : `${Math.floor(tt)} s`}</div>`;
    let vals, lead;
    if (teamed) {
      const v = teamVal(), mx = Math.max(...v);
      vals = v.map((x) => `${fmtT(x)} s`); lead = v.map((x, i) => (x > 0 && x === mx ? i : -1));
    } else {
      vals = rig.map((r) => (r.out ? `${fmtT(r.time)} s` : `${balance(r.vis)} %`));
      lead = rig.map((r, i) => (!r.out && phase === 'go' ? i : -1));
    }
    const key = vals.join() + clock + lead.join();
    if (key === hudKey) return;
    hudKey = key;
    scoreHud(stage, info, vals, clock, lead);
  };
  function fallen(r, at) {
    if (r.out) return;
    r.out = true; r.time = Math.max(0.1, at);
    r.fall = { t: 0, dir: Math.sign(r.b.th) || (Math.random() < 0.5 ? -1 : 1), th: Math.abs(r.vis) };
    r.b.down = true;
    r.lab.className = 'eqlab out';
    sfx.fall();
    sendLive(true);
  }
  // Cambia quien juega en un sitio: un bot por quien se fue, o quien ha vuelto (que empieza recto, igual que su móvil)
  info.fuera = () => rig.filter((r) => r.out).map((r) => r.p.id);   // al palco
  info.onSeat = (pid, bot) => {
    const r = byPid.get(pid);
    if (!r) return;
    r.bot = bot ? mkBot(r.p, 0.4) : null;
    r.seq = 0; r.u = 0; r.last = performance.now(); r.lost = false;
    if (!r.out && !(r.oops > 0)) r.b = newBal(seed, r.idx);
  };
  // Lo que manda cada móvil: su ángulo, su velocidad y qué botón tiene pulsado; y el instante en que se cae.
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'eq' || mi.e !== ep || phase !== 'go') return;
    const r = byPid.get(pid);
    if (!r || !r.puppet || r.out || !(mi.s > r.seq)) return;
    r.seq = mi.s; r.last = performance.now(); r.lost = false;
    r.b.th = clamp((Number(mi.a) || 0) / 1000, -FALL, FALL);
    r.b.om = clamp((Number(mi.o) || 0) / 100, -6, 6);
    r.u = clamp(Math.round(Number(mi.c) || 0), -1, 1);
    r.b.down = false;
    const f = Number(mi.f) || 0;
    if (f > 0) {
      if (prac) { if (!(r.oops > 0)) r.oops = 1.1; r.b.th = Math.sign(r.b.th) * FALL; }
      else fallen(r, clamp(f / 1000, el() / 1000 - 2, el() / 1000));
    }
  };
  // ¿Está ya decidido? Todos contra todos: cuando queda uno. Por equipos cuenta la media de lo que aguanta cada uno:
  // se acaba cuando el único equipo en pie ya supera al otro (o cuando no queda nadie).
  const decided = () => {
    const up = rig.filter((r) => !r.out);
    if (!up.length) return true;
    if (!teamed) return up.length <= 1 && n > 1;
    const upTeams = new Set(up.map((r) => team.get(r.p.id)));
    if (upTeams.size > 1) return false;
    const v = teamVal(), ti = [...upTeams][0];
    return v.every((x, i) => i === ti || x < v[ti]);
  };

  // ---------- Pájaros: uno por jugador; todos llegan a la vez y por el mismo lado ----------
  const APPR = 1.0, LEAVE = 1.0;   // segundos que se le ve venir y que tarda en perderse de vista
  const NOB = { warn: 0, dir: 0, k: 0, i: 0, ev: null, last: null };
  const PERCH = new THREE.Vector3(), AWAY = new THREE.Vector3();
  let birdI = 0, birdKey = '', birdK = 0;
  // Sonidos propios, montados con las piezas de sfx.js
  const snd = {
    flap: () => { for (let i = 0; i < 5; i++) hiss(0.05, 0.07, 'bandpass', 1150 - i * 70, i * 0.1, 480, 1.4); },
    squawk: () => { tone(1450, 0.1, 'sawtooth', 0.05, 0, -650); tone(1750, 0.14, 'sawtooth', 0.05, 0.11, -850); hiss(0.06, 0.05, 'bandpass', 1000, 0, 600, 1.2); },
  };
  // Dónde se posa: encima de la pesa de ese lado de la pantalla (la pesa se mueve con el brazo y con el cuerpo)
  const perchOf = (r, side) => {
    const h = r.hands[side < 0 ? 0 : 1];
    h.getWorldPosition(PERCH);
    // Sobre el disco de la pesa que da a la cámara y un pelín hacia fuera: así la cabeza de su animal no lo tapa
    PERCH.x += side * 0.04 * h.scale.x; PERCH.y += 0.15 * h.scale.x; PERCH.z += 0.2 * h.scale.x;
    return PERCH;
  };
  // want: 0 nada, 1 viene volando (p de 0 a 1), 2 posado. Si su animal se cae o se acaba el tiempo, echa a volar.
  function birdStep(r, dt, t, want, side, p) {
    const B = r.bird, g = B.g;
    if (want === 1 && B.mode === 0) { B.mode = 1; B.side = side; B.t = 0; B.from.copy(perchOf(r, side)).add(AWAY.set(side * 8.5, 3.1, -2.6)); g.visible = true; }
    else if (want === 2 && B.mode !== 2) { if (B.mode !== 1) B.side = side; B.mode = 2; B.t = 0; g.visible = true; r.dip = 1; }
    else if (want === 0 && (B.mode === 1 || B.mode === 2)) { B.mode = 3; B.t = 0; B.from.copy(g.position); B.ry = g.rotation.y; }
    if (!B.mode) return;
    B.t += dt;
    const s = B.side;
    if (B.mode === 1) {
      const e = 1 - (1 - p) * (1 - p);
      g.position.lerpVectors(B.from, perchOf(r, s), e);
      g.position.y += Math.sin(p * Math.PI) * 0.45;
      g.rotation.set(0, -s * Math.PI / 2, 0);
      B.wings.scale.set(1, Math.sin(t * 30 + B.ph), 1);
    } else if (B.mode === 2) {
      g.position.copy(perchOf(r, s));
      // Recién posado, o si su animal se vence mucho, aletea para no caerse; si no, alas plegadas y un aleteo de vez en cuando
      const flut = B.t < 0.35 || Math.abs(r.vis) > 0.42 || Math.sin(t * 1.7 + B.ph) > 0.93;
      B.wings.scale.set(flut ? 1 : 0.6, flut ? Math.sin(t * 34 + B.ph) : -0.85, 1);
      g.position.y += Math.abs(Math.sin(t * 5 + B.ph)) * 0.025;
      // Llega mirando a su animal y se gira de tres cuartos hacia la cámara: se le ve la cara
      g.rotation.set(0, -s * (Math.PI / 2 - 0.95 * Math.min(1, B.t / 0.4)), Math.sin(t * 2.3 + B.ph) * 0.08);
    } else {
      const q = B.t / LEAVE;
      if (q >= 1) { B.mode = 0; g.visible = false; return; }
      g.position.set(B.from.x + s * 9 * q * q, B.from.y + 3.4 * q - 0.6 * q * q, B.from.z - 5 * q * q);
      g.rotation.set(0, B.ry + (s * Math.PI / 2 - B.ry) * Math.min(1, q * 5), 0);
      B.wings.scale.set(1, Math.sin(t * 30 + B.ph), 1);
    }
  }

  const V = new THREE.Vector3();
  stage.frame = (dt, t) => {
    const going = phase === 'go';
    const tt = going ? el() / 1000 : lastT;
    const step = going ? clamp(tt - lastT, 0, 0.25) : 0;
    const t0 = lastT;
    if (going) lastT = tt;
    // Viento
    const w = going ? windAt(gusts, tt) : { f: 0, warn: 0, k: 0, dir: 0 };
    const key = w.dir ? `b${w.dir}${w.end ? 'h' : ''}` : w.warn ? `w${w.warn}` : '';
    if (key !== windKey) {
      windKey = key;
      const arrows = (d) => (d < 0 ? '◀◀◀' : '▶▶▶');
      wd.className = 'eqwd' + (key ? ' on' : '') + (w.warn ? ' warn' : '');
      if (w.dir) wd.textContent = w.dir < 0 ? `${arrows(-1)} ${w.end ? '¡HURACÁN!' : 'VIENTO'}` : `${w.end ? '¡HURACÁN!' : 'VIENTO'} ${arrows(1)}`;
      else if (w.warn) wd.textContent = w.warn < 0 ? `${arrows(-1)} ¡Viene viento!` : `¡Viene viento! ${arrows(1)}`;
      if (w.dir && !gustOn) sfx.gust();
      gustOn = !!w.dir;
    }
    const wk = Math.min(1, Math.abs(w.f) / 2);
    if (SNOW) snowStep(dt, t, w.f);
    streakM.opacity = wk * 0.85;
    for (const m of streaks) {
      m.visible = wk > 0.03;
      if (!m.visible) continue;
      m.position.x += Math.sign(w.f) * m.userData.v * (0.5 + wk) * dt;
      if (m.position.x > 13) m.position.x = -13; else if (m.position.x < -13) m.position.x = 13;
    }
    // Pájaros: se les ve venir APPR segundos antes, el aviso sale BIRD_WARN antes, se posan y se van
    const bw = going ? birdAt(gusts, tt, birdI) : NOB;
    birdI = bw.i;
    const till = bw.ev && !bw.dir && tt < bw.ev.t0 ? bw.ev.t0 - tt : -1;
    const bStage = bw.dir ? 2 : till >= 0 && till <= APPR ? 1 : 0, bSide = bw.dir || (bw.ev ? bw.ev.dir : 0), bP = bStage === 1 ? 1 - till / APPR : 0;
    birdK = bw.k;
    const bkey = bw.dir ? `b${bw.dir}` : bw.warn ? `w${bw.warn}` : '';
    if (bkey !== birdKey) {
      const was = birdKey;
      birdKey = bkey;
      bd.className = 'eqbd' + (bkey ? ' on' : '') + (bw.warn ? ' warn' : '') + ((bw.dir || bw.warn) > 0 ? ' r' : '');
      if (bw.dir) bd.innerHTML = bw.dir < 0 ? `${BIRD}<span>◀ ¡PÁJARO EN LA IZQUIERDA!</span>` : `<span>¡PÁJARO EN LA DERECHA! ▶</span>${BIRD}`;
      else if (bw.warn) bd.innerHTML = bw.warn < 0 ? `${BIRD}<span>◀ ¡Viene un pájaro!</span>` : `<span>¡Viene un pájaro! ▶</span>${BIRD}`;
      if (bw.dir) snd.squawk(); else if (bw.warn || was[0] === 'b') snd.flap();
    }
    // De espaldas andan hacia el fondo: el mundo viene hacia la cámara y la plataforma de salida se queda atrás
    if (going) dist += SPEED * step;
    world(dist, t);
    flags.position.z = dist % (FLAG_D * 4);

    for (const r of rig) {
      const u = r.a.userData;
      // Caída: se vence del todo, resbala de la cuerda y se pierde entre las nubes
      if (r.fall) {
        const f = r.fall;
        f.t += dt;
        const th = f.th + 2.2 * f.t + 5 * f.t * f.t;
        r.a.rotation.z = f.dir * th;   // de espaldas: positivo vence hacia la derecha de la pantalla
        r.a.position.x = r.x0 + f.dir * (0.9 * f.t + 1.2 * f.t * f.t);
        r.a.position.y = -9 * Math.max(0, f.t - 0.22) ** 2;
        animateAnimal(r.a, t * 3, 0, -1);
        u.arms[0].rotation.z = -2.6 + Math.sin(t * 22) * 0.5; u.arms[1].rotation.z = 2.6 + Math.sin(t * 22 + 2) * 0.5;
        if (f.t > 2.4) { r.a.visible = false; r.fall = null; }
      } else if (!r.out) {
        let uu = 0;
        if (going && step > 0) {
          if (r.bot) {
            // El bot piensa por dentro cada 1/60 s aunque la tablet vaya a tirones: pensando una vez por fotograma,
            // a 15 fotogramas por segundo aguantaba un 20 % menos y a 8, la mitad
            let at = -1;
            for (let ts = t0, left = step; left > 1e-6 && at < 0;) {
              const h = Math.min(left, 1 / 60);
              uu = r.u = botThink(r.bot, r.b, ts + h, h);
              at = stepBal(r.b, uu, ts, h, gusts, prac);
              ts += h; left -= h;
            }
            if (info.dedo) { info.dedo.pon(r.p.id, '#eql', uu < 0 && at < 0, true); info.dedo.pon(r.p.id, '#eqr', uu > 0 && at < 0); }
            if (at >= 0) { if (prac) { r.oops = 1.1; } else fallen(r, at); }
          } else {
            // Entre aviso y aviso del móvil se sigue la misma física; si el móvil calla 2 s, manda la tablet (sin pulsar nada)
            if (!r.lost && performance.now() - r.last > 2000 && tt > 2) { r.lost = true; r.u = 0; }
            uu = r.u;
            const at = stepBal(r.b, uu, t0, step, gusts, prac);
            if (at >= 0) {
              if (r.lost && !prac) fallen(r, at);
              else { r.b.down = false; r.b.th = Math.sign(r.b.th) * (FALL - 0.004); r.b.om = 0; }   // quien decide la caída es su móvil
            }
          }
        }
        // Ensayo: quien se cae vuelve a ponerse recto al momento
        if (r.oops > 0) {
          r.oops -= dt;
          if (r.oops <= 0) { r.b = newBal(seed, r.idx); r.vis = 0; }
        }
        if (!r.out) {
          r.vis += (r.b.th - r.vis) * Math.min(1, dt * 16);
          const bal = balance(r.vis), walk = going && !r.oops;
          r.mood = r.win ? 1 : bal < 66 ? -1 : 0;
          animateAnimal(r.a, t, r.win ? (t * 1.6) % 1 : 0, r.mood, 0.5);
          const sw = walk ? Math.sin(Math.PI * tt / STRIDE) : 0;
          // Los ganadores se dan la vuelta para celebrarlo de cara
          if (r.win) r.a.rotation.y += (0 - r.a.rotation.y) * Math.min(1, dt * 6);
          r.a.rotation.z = -r.vis * Math.cos(r.a.rotation.y);   // de espaldas (π) es +vis: positivo, hacia la derecha de la pantalla
          r.a.position.set(r.x0, walk ? Math.abs(sw) * 0.05 : 0, 0);
          u.rig.rotation.y = sw * 0.2;
          // Brazos en cruz; el del lado que carga baja y su pesa crece
          const c = r.b.c, shake = bal < 66 ? Math.sin(t * 30) * 0.07 : 0;
          const l0 = Math.max(0, -c), l1 = Math.max(0, c);
          // El pájaro pesa: el brazo de su lado baja, con un tirón al posarse
          r.dip = Math.max(0, r.dip - dt * 3.2);
          const bk = r.bird.mode === 2 ? 0.2 * birdK + 0.3 * r.dip : 0, b0 = r.bird.side < 0 ? bk : 0, b1 = bk - b0;
          if (!r.win) {
            r.arms[0].rotation.z = 1.36 - l0 * 0.3 + l1 * 0.16 - b0 + shake;
            r.arms[1].rotation.z = -(1.36 - l1 * 0.3 + l0 * 0.16 - b1) + shake;
          }
          r.hands[0].scale.setScalar(1 + l0 * 0.55); r.hands[1].scale.setScalar(1 + l1 * 0.55);
        }
      }
      birdStep(r, dt, t, r.out || r.fall || r.oops > 0 ? 0 : bStage, bSide, bP);
      // Etiqueta: su equilibrio (o lo que aguantó)
      const txt = r.out ? `${fmtT(r.time)} s` : r.oops > 0 ? '¡Ups!' : `${balance(r.vis)} %`;
      if (txt !== r.shown) {
        r.shown = txt; r.num.textContent = txt;
        if (!r.out) r.lab.className = 'eqlab' + (r.win ? ' win' : balCls(balance(r.vis)));
      }
      if (stage.w) {
        V.set(r.x0 + (r.out ? 0 : Math.sin(r.vis) * 1.45), r.out ? 0.5 : 2.42, 0).project(stage.camera);   // sigue a la cabeza sin montarse en la etiqueta del vecino
        const px = (V.x * 0.5 + 0.5) * stage.w, py = (-V.y * 0.5 + 0.5) * stage.h + (stage.topNow || 0);
        r.lab.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
      }
    }
    stepFx(stage, dt);
  };
  const start = (e) => {
    ep = e; prac = e === 0;
    gusts = makeWind(seed + e, prac, SNOW);
    for (const r of rig) { r.b = newBal(seed, r.idx); r.u = 0; r.vis = 0; r.oops = 0; r.last = performance.now(); r.lost = false; if (r.bot) r.bot = newBot(r.bot.skill); }
    for (const r of rig) { r.bird.mode = 0; r.bird.g.visible = false; r.dip = 0; }
    birdI = 0; birdKey = ''; bd.className = 'eqbd';
    top.classList.toggle('low', prac);   // en el ensayo, por debajo del cartel de «Ensayo»
    r0 = performance.now(); lastT = 0; phase = 'go';
  };
  if (MGDBG.dbg) MGDBG.dbg.eq = { rig, phase: () => phase, ep: () => ep, t: () => el() / 1000, seed, gusts: () => gusts, stage, birdKey: () => birdKey };

  // ---------- Desarrollo ----------
  drawHud();
  stage.big(SNOW ? '¡Ventisca!' : 'Equilibrio Mortal', 'pop'); stage.sub(SNOW ? 'El viento no para y sopla por los dos lados' : 'Cruza la cuerda sin caerte');
  stage.help('Mantén pulsado IZQ o DER en el móvil para cargar peso hacia ese lado y enderezarte');
  sendLive(true);
  const hudT = setInterval(() => { if (stage.alive) drawHud(); }, 100);
  await wait(2600);
  if (mg.prac && stage.alive) {
    // Ensayo: viento flojo y, si te caes, vuelves a empezar
    stage.big(''); stage.sub('');
    start(0);
    sendLive(true);
    await practice(stage, info, () => sendLive(), PRAC);
    phase = 'ready'; prac = false; dist = 0;
    for (const r of rig) { r.b = newBal(seed, r.idx); r.vis = 0; r.oops = 0; r.u = 0; }
    sendLive(true);
    await wait(500);
  }
  phase = 'ready';
  for (cd = 3; cd >= 1 && stage.alive; cd--) {
    stage.big(String(cd), 'pop'); stage.sub(cd === 3 ? '¡Pesas arriba!' : '');
    sfx.count();
    sendLive(true);
    await wait(800);
  }
  cd = 0;
  start(1);
  stage.big('¡A cruzar!', 'pop go'); stage.sub('');
  sfx.go();
  sendLive(true);
  setTimeout(() => { if (phase === 'go') stage.big(''); }, 900);
  const tl = setInterval(() => sendLive(), 250);
  let said = 0, saidAt = 0;
  while (stage.alive) {
    await wait(50);
    const up = rig.filter((r) => !r.out).length;
    if (up !== said && up < n) {
      said = up; saidAt = performance.now();
      stage.sub(up > 1 ? `Quedan ${up} en pie` : up === 1 && teamed ? '¡Solo queda uno!' : '');
    } else if (saidAt && performance.now() - saidAt > 1800) { saidAt = 0; stage.sub(''); }
    if (decided()) break;
    if (el() / 1000 > T_MAX + 12) break;   // por si acaso: el huracán ya ha tirado a todos mucho antes
  }
  clearInterval(tl);
  endT = el() / 1000;
  phase = 'end';
  sendLive(true);
  await wait(700);
  phase = 'res';
  const val = teamAvg(teams, (id) => { const r = byPid.get(id); return r.out ? r.time : endT + 0.5; });
  const rank = rankBy(val);
  const win = teams[rank[0]];
  for (const r of rig) {
    const won = win.ids.includes(r.p.id);
    r.win = won; r.shown = '';
    if (won && !r.out) { r.b.th = 0; r.b.om = 0; confetti(stage, new THREE.Vector3(r.x0, 2.4, 0.3), 45, 0.9); }
  }
  const stood = rig.filter((r) => !r.out && win.ids.includes(r.p.id));
  // Uno solo o un equipo entero en pie: «no se cae». Si no, lo que aguantó (la media, por equipos).
  const who = win.nm === 'Equipo' ? 'El equipo' : win.nm, shownT = fmtT(teamVal()[rank[0]]);
  stage.big(stood.length === win.ids.length ? `¡${who} no se cae!` : win.ids.length === 1 ? `¡${who}: ${shownT} s!` : `¡${who}: ${shownT} s de media!`, 'pop');
  stage.sub('');
  wd.className = 'eqwd'; bd.className = 'eqbd';
  sfx.good();
  drawHud(); sendLive(true);
  await wait(2800);
  clearInterval(hudT);
  // El podio coloca a los animales: se deja de animar aquí y se les quitan las pesas
  stage.frame = null;
  top.remove();
  S.fog = null; if (flakes) flakes.o.visible = false;
  for (const r of rig) {
    r.lab.remove();
    r.hands.forEach((h) => stage.free(h));
    stage.free(r.bird.g);
    r.a.visible = true; r.a.rotation.set(0, 0, 0); r.a.position.y = 0;
    r.a.userData.rig.rotation.y = 0;
  }
  info.marcas(rig, (r) => (r.out ? r.time : endT));
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mando del móvil: dos botones, uno por lado, y el medidor de equilibrio ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="eqw${mg.vr === 1 ? ' snow' : ''}">${mg.vr === 1 ? '<div class="eqsn"></div>' : ''}<div class="eqm">${mg.vr === 1 ? '<div class="eqvt">¡Ventisca!</div>' : ''}<div class="eqwind" id="eqwind"></div><div class="eqn" id="eqn">100<i>%</i></div>
      <div class="eqg"><s></s><u id="eqdot"></u><i class="l" id="eqbl">${BIRD}</i><i class="r" id="eqbr">${BIRD}</i></div><div class="st" id="eqst">Mira la pantalla…</div></div>
      <button class="eqb l off" id="eql" aria-label="Peso a la izquierda">${WEIGHT(-1)}<b>IZQ</b></button>
      <button class="eqb r off" id="eqr" aria-label="Peso a la derecha">${WEIGHT(1)}<b>DER</b></button></div>`;
    Object.assign(g, { L: false, R: false, ep: -1, on: false, base: 0, b: null, gusts: null, t: 0, seq: 0, sent: 0, fell: 0, easy: false, key: '', shown: -1, warnK: '', birdK: '', bi: 0, buzz: 0, reset: 0, idx: Math.max(0, mg.tm.flat().indexOf(mine.id)), seed: 0 });
    g.btns = [el.querySelector('#eql'), el.querySelector('#eqr')];
    const u = () => (g.R ? 1 : 0) - (g.L ? 1 : 0);
    g.push = () => {
      if (!g.b || g.ep < 0) return;
      g.sent = performance.now();
      send({ g: mg.n, k: 'eq', s: ++g.seq, e: g.ep, a: Math.round(g.b.th * 1000), o: Math.round(g.b.om * 100), c: u(), f: g.fell });
    };
    holdBtn(g.btns[0], () => { g.L = true; vibrate(8); g.push(); }, () => { g.L = false; g.push(); });
    holdBtn(g.btns[1], () => { g.R = true; vibrate(8); g.push(); }, () => { g.R = false; g.push(); });
    const num = el.querySelector('#eqn'), dot = el.querySelector('#eqdot'), wind = el.querySelector('#eqwind'), st = el.querySelector('#eqst');
    // Pájaro: su dibujo en el extremo del medidor del lado en el que se posa (parpadea mientras viene), aviso en el texto
    // y vibración. Va aparte del aviso del viento, que tiene su propia línea. Con null se quita.
    const bl = el.querySelector('#eqbl'), br = el.querySelector('#eqbr');
    g.bird = (bw) => {
      const k = bw && !g.fell ? (bw.dir ? `b${bw.dir}` : bw.warn ? `w${bw.warn}` : '') : '';
      if (k === g.birdK) return;
      const had = g.birdK, side = k ? (bw.dir || bw.warn) : 0, coming = k[0] === 'w';
      g.birdK = k;
      bl.className = 'l' + (side < 0 ? ' on' : '') + (coming && side < 0 ? ' warn' : '');
      br.className = 'r' + (side > 0 ? ' on' : '') + (coming && side > 0 ? ' warn' : '');
      if (k) {
        st.className = 'st bird';
        st.textContent = coming ? (side < 0 ? '◀ ¡Viene un pájaro!' : '¡Viene un pájaro! ▶') : side < 0 ? 'Pájaro: ¡pulsa DER!' : 'Pájaro: ¡pulsa IZQ!';
        vibrate(coming ? 18 : [35, 45, 35]);
      } else if (had) {
        st.className = 'st';
        if (g.on && !g.fell) st.textContent = g.easy ? 'Prueba: mantén el equilibrio' : '¡Aguanta en la cuerda!';
      }
    };
    const paint = (th) => {
      const v = balance(th);
      if (v !== g.shown) { g.shown = v; num.innerHTML = `${v}<i>%</i>`; num.className = 'eqn' + balCls(v); }
      dot.style.left = `${50 + clamp(th / FALL, -1, 1) * 46}%`;
    };
    const tick = () => {
      g.raf = requestAnimationFrame(tick);
      if (!g.on || !g.b) return;
      const now = performance.now(), tt = (now - g.base) / 1000;
      // Ensayo: tras caerse, vuelve a ponerse recto
      if (g.reset && now >= g.reset) { g.reset = 0; g.fell = 0; g.b = newBal(g.seed, g.idx); g.t = tt; st.textContent = 'Prueba: mantén el equilibrio'; g.btns.forEach((b) => b.classList.remove('off')); }
      if (!g.fell && tt > g.t) {
        const at = stepBal(g.b, u(), g.t, Math.min(tt - g.t, 0.25), g.gusts, g.easy);
        g.t = tt;
        if (at >= 0) {
          // Me he caído: lo decide mi móvil, con mi reloj
          g.fell = Math.max(1, Math.round(at * 1000));
          g.bird(null);
          g.push();
          vibrate([120, 60, 260]);
          sfx.fall();
          num.className = 'eqn off';
          g.btns.forEach((b) => b.classList.add('off'));
          if (g.easy) { st.textContent = '¡Te has caído! Otra vez…'; g.reset = now + 1100; } else { st.textContent = `¡Te has caído! Has aguantado ${fmtT(at)} s`; }
        }
      }
      paint(g.b.th);
      if (g.fell) return;
      // Viento: aviso y racha
      const w = windAt(g.gusts, tt);
      const wk = w.dir ? `b${w.dir}${w.end ? 'h' : ''}` : w.warn ? `w${w.warn}` : '';
      if (wk !== g.warnK) {
        g.warnK = wk;
        wind.className = 'eqwind' + (w.warn ? ' warn' : '');
        wind.textContent = w.dir ? (w.dir < 0 ? `◀◀ ${w.end ? '¡HURACÁN!' : 'VIENTO'}` : `${w.end ? '¡HURACÁN!' : 'VIENTO'} ▶▶`) : w.warn ? (w.warn < 0 ? '◀ ¡Viene viento!' : '¡Viene viento! ▶') : '';
        if (wk) vibrate(w.dir ? 45 : 20);
      }
      // Pájaro: aviso y posado
      const bw = birdAt(g.gusts, tt, g.bi);
      g.bi = bw.i;
      g.bird(bw);
      // A punto de caerse: el móvil vibra
      if (balance(g.b.th) < 62 && now - g.buzz > 320) { g.buzz = now; vibrate(28); }
      if (now - g.sent > 70) g.push();
    };
    g.raf = requestAnimationFrame(tick);
    c.onLeave(() => cancelAnimationFrame(g.raf));
    g.paint = paint;
  }
  if (!lv) return;
  const st = el.querySelector('#eqst'), num = el.querySelector('#eqn'), wind = el.querySelector('#eqwind');
  const out = lv.out && typeof lv.out === 'object' ? lv.out : {};
  if (lv.ph === 'go') {
    const base = performance.now() - (Number(lv.el) || 0);
    if (lv.ep !== g.ep || !g.on) {
      // Empieza una tanda (0 ensayo, 1 de verdad): mi reloj arranca con el aviso de la tablet
      const seed = Number(lv.sd) || 1, easy = lv.ep === 0;
      Object.assign(g, { ep: lv.ep, on: true, base, seed, easy, gusts: makeWind(seed + lv.ep, easy, mg.vr === 1), b: newBal(seed, g.idx), t: Math.max(0, (performance.now() - base) / 1000), fell: 0, reset: 0, warnK: '', shown: -1, bi: 0 });
      g.bird(null);
      g.btns.forEach((b) => b.classList.remove('off'));
      st.textContent = easy ? 'Prueba: mantén el equilibrio' : '¡Aguanta en la cuerda!';
      wind.textContent = '';
      vibrate(40);
    } else if (base < g.base) g.base = base;   // me quedo con el aviso que menos tardó en llegar
    // La tablet me da por caído (me quedé sin conexión un rato)
    if (!g.easy && !g.fell && out[mine.id]) {
      g.fell = Math.round(Number(out[mine.id]) * 100) || 1;
      g.bird(null);
      num.className = 'eqn off'; g.btns.forEach((b) => b.classList.add('off'));
      st.textContent = '¡Te has caído!';
    }
    if (g.fell && !g.easy) {
      const al = Number(lv.al) || 0;
      st.textContent = `¡Te has caído! Aguantaste ${fmtT(g.fell / 1000)} s${al > 0 ? ` · quedan ${al}` : ''}`;
    }
  } else if (lv.ph === 'ready') {
    if (g.on || g.key !== 'ready') {
      g.on = false; g.b = null; g.fell = 0; g.ep = -1;
      g.bird(null);
      g.btns.forEach((b) => b.classList.add('off'));
      num.className = 'eqn'; num.innerHTML = '100<i>%</i>'; g.shown = -1;
      el.querySelector('#eqdot').style.left = '50%';
      wind.textContent = '';
    }
    st.textContent = Number(lv.cd) ? `¡Prepárate! ${Number(lv.cd)}` : '¡Ahora va en serio!';
  } else if ((lv.ph === 'end' || lv.ph === 'res') && g.key !== lv.ph) {
    const was = g.on && !g.fell;
    g.on = false;
    g.bird(null);
    g.btns.forEach((b) => b.classList.add('off'));
    wind.textContent = '';
    if (lv.ph === 'res') {
      const mineT = out[mine.id] ? Number(out[mine.id]) / 10 : 0;
      st.textContent = mineT ? `Aguantaste ${fmtT(mineT)} s · mira el podio` : '¡No te has caído! Mira el podio';
    } else if (was) st.textContent = '¡Sigues en pie!';
  }
  g.key = lv.ph;
}
