// Podio final de los minijuegos: un escenario de fiesta con rayos que giran y bombillas. Los puestos suben del suelo
// del último al primero; cada animal entra de un salto y quien gana sale disparado del cajón, da volteretas, cae con
// un golpe que sacude el escenario, recibe la corona y le llueven las monedas. El último se queda bajo una nubecita.
// Los textos (puesto, nombre y monedas) son tarjetas pegadas al frente de cada cajón y medidas con él: no pueden
// taparse entre sí ni salirse de la pantalla.
import * as THREE from './vendor/three.module.min.js';
import { animateAnimal, toon, flat, mesh, G, coinMesh, starMesh, fuse } from './scene.js';
import { sfx } from './sfx.js';
import { esc, wait, rand, clamp, lerp, ease, confetti, stepFx, teamName } from './mgkit.js';
import { cangrejon } from './cangrejon.js';

const COIN = '<svg class="pdcoin" viewBox="0 0 32 32" aria-label="monedas"><circle cx="16" cy="16" r="13.5" fill="#ffc21f" stroke="#1d1b3a" stroke-width="3"/><circle cx="16" cy="16" r="8.6" fill="none" stroke="#e39a12" stroke-width="2.2"/><circle cx="12" cy="11.5" r="2.2" fill="#fff3b0"/></svg>';
const PUNTO = '<svg class="pdcoin" viewBox="0 0 32 32" aria-label="puntos"><path d="M16 2.2l4.2 8.700 9.500 1.300-6.900 6.600 1.700 9.500L16 23.800l-8.500 4.500 1.700-9.500-6.900-6.600 9.500-1.300z" fill="#ffd23f" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round"/></svg>';   // en un torneo se ganan puntos
const ESTRELLA = '<svg class="pdest" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5l4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.4L16 23.6l-8.4 4.6 1.8-9.4-6.9-6.5 9.4-1.2z" fill="#fff" stroke="#1d1b3a" stroke-width="2.8" stroke-linejoin="round"/></svg>';
const STEP = [['#ffd23f', '#ffb000'], ['#e8ecf6', '#b9c0d6'], ['#f0a868', '#c97a3c'], ['#a9b4ff', '#7a86e0']];   // frente y canto de cada cajón
const NO = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const outBack = (k) => { k = clamp(k, 0, 1) - 1; return 1 + 2.4 * k * k * k + 1.4 * k * k; };

function css() {
  if (document.getElementById('pdcss')) return;
  const s = document.createElement('style');
  s.id = 'pdcss';
  s.textContent = (self.PAz || String)(`
.mgx .pod.pd{left:0;right:0;top:0;transform:none;display:flex;justify-content:center;align-items:center;padding:0 4vw;box-sizing:border-box}
.mgx .pod.pd h2{white-space:normal;text-align:center;text-wrap:balance;line-height:1.02;max-width:100%;opacity:0;transform:scale(.4)}
.mgx .pod.pd h2.on{opacity:1;transform:none;transition:transform .5s cubic-bezier(.3,1.7,.5,1),opacity .15s}
.mgx .pod.pd h2.ask{opacity:.95;transform:none;font-size:clamp(22px,3.6vw - 2px,42px);animation:pdask .5s ease-in-out infinite alternate}
@keyframes pdask{to{transform:scale(1.05)}}
.mgx .pdlay{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mgx .pdc{position:absolute;left:0;top:0;width:var(--w);height:var(--h);font-size:min(calc(var(--w) / 10),calc(var(--h) / 6.1));will-change:transform;visibility:hidden}
.mgx .pdc.on{visibility:visible}
.mgx .pdc>div{box-sizing:border-box;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1em;padding:.1em .3em}
.mgx .pdc.on>div{animation:pdin .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes pdin{from{transform:scale(0) rotate(-12deg)}to{transform:none}}
.mgx .pdc>div>*{flex:none}
.mgx .pdc .pl{font:400 2.3em/.95 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:.16em #1d1b3a;paint-order:stroke fill}
.mgx .pdc .pl small{font:900 .62em/1 Nunito,sans-serif;margin-left:.06em;vertical-align:.42em;-webkit-text-stroke:.2em #1d1b3a}
.mgx .pdc .nm{max-width:100%;box-sizing:border-box;font:400 1.25em/1.3 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:.2em #1d1b3a;paint-order:stroke fill;background:var(--c);border:.16em solid #1d1b3a;border-radius:.6em;padding:0 .5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mgx .pdc .mo{display:flex;align-items:center;justify-content:center;gap:.2em;font:400 1.75em/1.1 "Lilita One",sans-serif;color:#1d1b3a;white-space:nowrap}
.mgx .pdc .mo.no{opacity:.6}
.mgx .pdc .pdrec{position:absolute;left:50%;top:-1.95em;margin:0;transform:translateX(-50%) rotate(-3deg);max-width:108%;box-sizing:border-box;padding:.12em .6em;border:.18em solid #1d1b3a;border-radius:.6em;background:#ffd23f;color:#1d1b3a;font:400 1.05em/1.2 "Lilita One",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mgx .pdc.on .pdrec{animation:pdrec .45s cubic-bezier(.3,1.6,.5,1) both .25s}@keyframes pdrec{from{transform:translateX(-50%) rotate(-3deg) scale(0)}}
.mgx .pdc .mo.neg{color:#c01838}
.mgx .pdc .mo small{font:800 .5em Nunito,sans-serif}
.mgx .pdc .mo.pop{animation:pdpop .3s ease-out}
@keyframes pdpop{40%{transform:scale(1.35)}}
.mgx .pdcoin{width:.95em;height:.95em;flex:none}.mgx .pdc .pdest{width:2.7em;height:2.7em}
.mgx .pdflash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
`);
  document.head.appendChild(s);
}

// Corona de la coronación
function crownMesh() {
  const g = new THREE.Group(), gold = toon('#ffc928'), red = flat('#ff3d7f'), blue = flat('#3fd0ff');
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.22, 16), gold, [0, 0, 0]));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, x = Math.sin(a) * 0.37, z = Math.cos(a) * 0.37;
    g.add(mesh(new THREE.ConeGeometry(0.15, 0.36, 8), gold, [x, 0.25, z]));
    g.add(mesh(G.sphere, i % 2 ? red : blue, [x, 0.46, z], 0.075));
  }
  fuse(g);
  return g;
}
// Nubecita de lluvia para el último
function cloudMesh() {
  const g = new THREE.Group(), m = toon('#8f97b8');
  for (const [x, y, z, s] of [[0, 0, 0, 0.34], [-0.36, -0.04, 0.02, 0.25], [0.36, -0.05, 0, 0.27], [0.12, 0.17, -0.02, 0.26], [-0.16, 0.13, 0.05, 0.22]]) g.add(mesh(G.sphere, m, [x, y, z], [s, s * 0.8, s * 0.8]));
  fuse(g);
  const drops = [];
  const dm = NO(flat('#7fd4ff'));
  for (let i = 0; i < 9; i++) { const d = mesh(G.sphere, dm, [rand(-0.42, 0.42), 0, rand(-0.15, 0.2)], [0.028, 0.085, 0.028]); d.userData.o = Math.random(); g.add(d); drops.push(d); }
  g.userData.drops = drops;
  return g;
}

export async function podium(stage, info, rank, animals) {
  css(); stage.palco?.cierra(); info.alFin?.(rank);
  const { mg, pl } = info;
  const pz = info.prizes(rank) || {};
  const S = stage.scene;
  stage.big(''); stage.sub(''); stage.bars.innerHTML = ''; stage.pads.innerHTML = ''; stage.help(''); stage.hud.innerHTML = '';
  // Escenario limpio: fuera todo lo que quede del minijuego, en 3D y en pantalla
  for (const o of S.children) if (!o.isCamera) o.visible = false;
  for (const o of stage.el.children) if (o !== stage.canvas && o !== stage.pod && o !== stage.bigEl && o !== stage.subEl) o.style.display = 'none';
  stage.fx = []; stage.draw = null; stage.camGoal = null; stage.dentro = true;
  S.fog = null; S.background = new THREE.Color('#3a1f8f');
  const O = new THREE.Vector3(300, 0, 0);
  const grp = new THREE.Group();
  grp.position.copy(O);
  S.add(grp);
  grp.add(new THREE.HemisphereLight('#ffffff', '#8a90b8', 1.7));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.1);
  sun.position.set(-6, 14, 12); sun.target.position.set(0, 0, 0);
  grp.add(sun, sun.target);

  // ---------- Quién va en cada cajón ----------
  const nmOf = (id) => pl.find((p) => p.id === id)?.nm || '?', coOf = (id) => pl.find((p) => p.id === id)?.co || '#ff3d7f';
  const list = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}` : l[0]);
  const ffa = mg.tm.every((t) => t.length === 1);
  // Puestos compartidos (rank.pos, por ejemplo [1, 2, 2, 4]): los empatados suben a cajones iguales
  const okPos = Array.isArray(rank.pos) && rank.pos.length === rank.length && rank.pos[0] === 1 && rank.pos.every((p, i) => i === 0 || p === rank.pos[i - 1] || p === i + 1);
  const jf = mg.mode === 'jefe', puesto = rank.map((_, i) => (okPos ? rank.pos[i] - 1 : i)), place = jf ? puesto.map(() => 0) : puesto;   // contra el cangrejo ganan todos; quien más ha ayudado sube a un cajón más alto
  const tied = place[1] === 0;
  const last = Math.max(...place);
  const H = [3.0, 2.35, 1.95, 1.6], spots = [];
  if (ffa) {
    const n = rank.length, GAP = 2.72;
    // Primero en el centro, segundo a su izquierda, tercero a su derecha y cuarto en la punta; dos jugadores, uno al lado del otro
    const X = n === 2 ? [-GAP / 2, GAP / 2] : n === 3 ? [0, -GAP, GAP] : [-GAP / 2, -GAP * 1.5, GAP / 2, GAP * 1.5];
    rank.forEach((ti, i) => spots.push({ ids: mg.tm[ti], ti, h: H[jf && puesto[i] ? 1 : place[i]], mas: jf && !puesto[i], st: jf && puesto[i] ? 3 : place[i], x: X[i], w: 2.5, place: place[i], nm: nmOf(mg.tm[ti][0]), col: coOf(mg.tm[ti][0]) }));
  } else {
    const w = rank.map((ti) => 1.75 * mg.tm[ti].length + 0.9), tot = w[0] + w[1] + 0.4;
    rank.forEach((ti, i) => spots.push({ ids: mg.tm[ti], ti, h: H[place[i] ? 2 : 0], x: i ? tot / 2 - w[1] / 2 : -tot / 2 + w[0] / 2, w: w[i], place: place[i], nm: list(mg.tm[ti].map(nmOf)), col: info.teams[ti]?.col || '#ff3d7f' }));
  }
  const halfW = Math.max(...spots.map((s) => Math.abs(s.x) + s.w / 2));

  // ---------- Decorado ----------
  // Rayos de colores que giran detrás
  const rayN = 28, pos = [], col = [], cA = new THREE.Color('#7a3cf0'), cB = new THREE.Color('#5a27c9'), cM = new THREE.Color('#ff6fae'), cc = new THREE.Color();
  for (let i = 0; i < rayN; i++) {
    const a0 = (i / rayN) * Math.PI * 2, a1 = ((i + 1) / rayN) * Math.PI * 2, base = i % 2 ? cA : cB;
    pos.push(0, 0, 0, Math.cos(a0) * 34, Math.sin(a0) * 34, 0, Math.cos(a1) * 34, Math.sin(a1) * 34, 0);
    cc.copy(base).lerp(cM, 0.62); col.push(cc.r, cc.g, cc.b, base.r, base.g, base.b, base.r, base.g, base.b);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const rays = new THREE.Mesh(rg, NO(new THREE.MeshBasicMaterial({ vertexColors: true })));
  rays.position.set(0, 4.2, -9);
  grp.add(rays);
  // Suelo redondo con bombillas en el borde
  const R = Math.max(6.2, halfW + 1.5);
  grp.add(mesh(new THREE.CylinderGeometry(R, R + 0.25, 0.5, 48), toon('#ff5fa2'), [0, -0.25, 0], [1, 1, 0.62]));
  grp.add(mesh(new THREE.CylinderGeometry(R * 0.93, R * 0.93, 0.04, 48), NO(toon('#f8d894')), [0, 0.02, 0], [1, 1, 0.62]));
  const nb = 34, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), NO(new THREE.MeshBasicMaterial({ color: '#ffffff' })), nb), M4 = new THREE.Matrix4();
  for (let i = 0; i < nb; i++) { const a = (i / nb) * Math.PI * 2; M4.makeTranslation(Math.sin(a) * (R + 0.12), -0.2, Math.cos(a) * (R + 0.12) * 0.62); bulbs.setMatrixAt(i, M4); bulbs.setColorAt(i, cc.set('#ffd23f')); }
  bulbs.frustumCulled = false;
  grp.add(bulbs);
  // El cangrejo gigante, fuera de combate detrás de todos
  const KG = jf ? cangrejon(undefined, {}) : null; if (KG) { KG.g.position.set(0, 0.1, -4.4); KG.g.scale.setScalar(1.22); KG.ko = true; KG.boca = 0.5; KG.mano[0] = { p: new THREE.Vector3(-4.7, 2.3, 1.2), r: [0.3, 0, 1.2], ab: 0.9 }; KG.mano[1] = { p: new THREE.Vector3(4.7, 2.3, 1.2), r: [0.3, 0, -1.2], ab: 0.9 }; grp.add(KG.g); }
  // Estrellas grandes que flotan a los lados
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.45 : 1; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.24, bevelEnabled: false }), stars = [];
  for (const [x, y, z, s, c] of [[-1, 5.6, -4.5, 0.75, '#ffd23f'], [1, 6.2, -4.5, 0.62, '#3fd0ff'], [-0.62, 7.6, -5.5, 0.5, '#ff7ac8'], [0.66, 8.1, -5.5, 0.55, '#ffd23f'], [-1.12, 2.6, -4, 0.45, '#8cff9e'], [1.12, 3.1, -4, 0.5, '#ff9a4d']]) {
    const m = mesh(starGeo, toon(c), [x * (halfW + 1.3), y, z], s);
    m.userData.p = Math.random() * 6; m.userData.y = y; grp.add(m); stars.push(m);
  }
  // Focos: conos de luz que barren y acaban en quien gana
  const beamGeo = new THREE.ConeGeometry(1.5, 11, 20, 1, true); beamGeo.translate(0, -5.5, 0);
  const beams = [-1, 1].map((s) => {
    const m = new THREE.Mesh(beamGeo, NO(new THREE.MeshBasicMaterial({ color: '#fff2a8', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
    m.position.set(s * (halfW * 0.75), 10.6, -2.2); m.userData.s = s; grp.add(m);
    return m;
  });

  // ---------- Cajones, animales y tarjetas ----------
  const lay = document.createElement('div');
  lay.className = 'pdlay';
  const flash = document.createElement('div');
  flash.className = 'pdflash';
  stage.el.append(lay, flash);
  const acts = [];
  // Orden de entrada: del último puesto al primero; los que empatan en cabeza salen a la vez
  const order = [...spots].sort((a, b) => b.place - a.place);
  let at = 0.35;
  for (const s of order) if (s.place > 0) { s.at = at; at += 0.62; }
  const T1 = at + 0.95;   // redoble y salida de quien gana
  for (const s of spots) {
    if (s.place === 0) s.at = T1 - 0.75;
    const [front, side] = STEP[Math.min(3, s.st ?? s.place)];
    const box = new THREE.Group();
    box.add(mesh(G.box, toon(front), [0, -0.5, 0], [s.w, 1, 2.0]));
    box.position.set(s.x, 0.001, 0);
    const lid = new THREE.Group();   // tapa: no se estira con el cajón
    lid.add(mesh(G.box, toon(side), [0, -0.08, 0], [s.w + 0.16, 0.18, 2.16]));
    lid.position.set(s.x, 0, 0);
    grp.add(box, lid);
    s.box = box; s.lid = lid; s.up = 0;
    const v = pz[s.ids[0]] || 0, same = s.ids.every((id) => (pz[id] || 0) === v);
    const c = document.createElement('div');
    c.className = 'pdc';
    c.style.setProperty('--c', s.col);
    c.innerHTML = `<div>${jf ? (s.mas ? ESTRELLA : '') : `<span class="pl">${s.place + 1}<small translate="no">${window.CCi?.suf(s.place + 1) || 'º'}</small></span>`}<span class="nm">${esc(s.nm)}</span><span class="mo${v ? (v < 0 ? ' neg' : '') : ' no'}"><b style="font-weight:400">${v > 0 ? '+0' : v < 0 ? `−${-v}` : '0'}</b>${info.pts ? PUNTO : COIN}${s.ids.length > 1 && same ? '<small>cada uno</small>' : ''}</span></div>`;
    lay.appendChild(c);
    s.card = c; s.num = c.querySelector('.mo b'); s.v = v;
    s.ids.forEach((id, k) => {
      const a = animals.get(id);
      if (!a) return;
      a.parent?.remove(a);
      const x = s.x + (k - (s.ids.length - 1) / 2) * 1.75;
      a.rotation.set(0, 0, 0); a.scale.setScalar(1); a.visible = false;
      a.userData.rig.position.y = 0; a.userData.rig.rotation.set(0, 0, 0);
      for (const arm of a.userData.arms) { arm.rotation.x = 0; arm.scale.setScalar(1); }
      const top = Math.min(3.1, new THREE.Box3().setFromObject(a).max.y);   // hasta dónde llega con orejas y sombrero
      grp.add(a);
      const act = { top, a, s, x, k, id, win: s.place === 0, worst: s.place === last && !tied && last > 0 && s.place > 0, land: 0, dance: Math.floor(Math.random() * 3), ph: Math.random() * 6 };
      if (act.win) { act.crown = crownMesh(); act.crown.visible = false; grp.add(act.crown); }
      else if (act.worst && k === s.ids.length - 1) { act.cloud = cloudMesh(); act.cloud.visible = false; grp.add(act.cloud); }
      acts.push(act);
    });
  }
  const headY = (act) => act.top;
  // Quien ha batido su récord (lo dice su móvil): una cinta en su tarjeta
  info.pintaRec = (pid) => { const s = spots.find((q) => q.ids.includes(pid)); if (!s || s.card.querySelector('.pdrec')) return; const e = document.createElement('p'); e.className = 'pdrec'; e.textContent = info.nuevos.get(pid) === 2 ? '¡Reto conseguido!' : s.ids.length > 1 ? `¡Récord de ${nmOf(pid)}!` : '¡Nuevo récord!'; s.card.append(e); };
  for (const id of info.nuevos?.keys() || []) info.pintaRec(id);

  // Título: en su franja de arriba; el dibujo empieza debajo
  const firsts = rank.filter((_, i) => place[i] === 0).flatMap((ti) => mg.tm[ti]).map(nmOf);
  const w0 = mg.tm[rank[0]];
  const title = jf ? '¡Cangrejo vencido!' : tied ? (ffa ? (firsts.length > 2 ? `¡Empate a ${firsts.length}! Se reparten el premio` : `¡Empate! ${list(firsts)} se reparten el premio`) : '¡Empate!') : w0.length === 1 ? `¡Gana ${nmOf(w0[0])}!` : `¡Gana el ${teamName(mg, rank[0], nmOf).replace(/^Equipo/, 'equipo')}!`;
  stage.pod.className = 'pod pd';
  stage.pod.innerHTML = `<h2 class="ask">${jf ? '¡Todos a una!' : '¿Quién ha ganado?'}</h2>`;
  const padH = () => Math.round(clamp(innerHeight * 0.15, 54, 120) * (self.PAz?.k || 1));
  stage.topPad = padH();
  stage.pod.style.height = `${stage.topPad}px`;
  const TOP = H[0] + 3.5;
  const camP = new THREE.Vector3(), camL = new THREE.Vector3();
  let dist = 14, shake = 0;
  stage.onResize = (asp) => {
    const tan = Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2));
    dist = Math.max((halfW + 0.75) / tan / asp, (TOP / 2 + 1.15) / tan) + 1;
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  // Coloca cada tarjeta sobre el frente de su cajón
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  const cards = () => {
    const cam = stage.camera, W = stage.w || innerWidth, Hh = stage.h || innerHeight, y0 = stage.topPad;
    cam.updateMatrixWorld();
    for (const s of spots) {
      const top = s.h * s.up;
      A.set(O.x + s.x - s.w / 2, top - 0.2, 1.0).project(cam); B.set(O.x + s.x + s.w / 2, top - (s.place ? 1.55 : 1.95), 1.0).project(cam);
      const x0 = (A.x * 0.5 + 0.5) * W, x1 = (B.x * 0.5 + 0.5) * W, t = (-A.y * 0.5 + 0.5) * Hh + y0, b = (-B.y * 0.5 + 0.5) * Hh + y0;
      const w = (x1 - x0) * 0.97;   // la letra sale del ancho y del alto del cajón (ver css): en los anchos, de equipo, manda el alto
      s.card.style.setProperty('--w', `${w.toFixed(1)}px`); s.card.style.setProperty('--h', `${(b - t).toFixed(1)}px`);
      s.card.style.transform = `translate(${((x0 + x1) / 2 - w / 2).toFixed(1)}px,${t.toFixed(1)}px)`;
    }
  };

  // ---------- Monedas que llueven sobre quien gana ----------
  const coins = [];
  const rain = (act, n) => {
    for (let i = 0; i < n; i++) {
      const m = info.pts ? starMesh(0.2) : coinMesh(0.2);
      m.visible = false; grp.add(m);
      coins.push({ m, act, t: -i * 0.055, x: act.x + rand(-0.95, 0.95), z: rand(0.05, 0.95), y: 0, vy: 0, vx: rand(-0.5, 0.5), b: 0, on: false, r: rand(4, 10) });
    }
  };

  // ---------- Coreografía ----------
  const t0 = stage.t;
  let fired = false, ringT = -1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 36), NO(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })));
  ring.rotation.x = Math.PI / 2; ring.visible = false; grp.add(ring);
  const FLY = 1.25, dances = [
    (a, t) => { animateAnimal(a, t, (t * 1.7) % 1, 1, 0.8); a.rotation.y = Math.sin(t * 3) * 0.4; },
    (a, t) => { const k = (t * 0.75) % 1; animateAnimal(a, t, clamp(k * 1.7, 0, 1) % 1, 2, 1.0); a.rotation.y = k < 0.59 ? ease(k / 0.59) * Math.PI * 2 : 0; },
    (a, t) => { const s = Math.sin(t * 7.5); animateAnimal(a, t, 0, 0); a.userData.arms[0].rotation.z = s > 0 ? -2.7 : -0.7; a.userData.arms[1].rotation.z = s > 0 ? 0.7 : 2.7; a.rotation.z = s * 0.12; a.rotation.y = s * 0.25; },
  ];
  stage.frame = (dt, t) => {
    const e = t - t0, wt = e - T1;   // wt: desde que sale disparado quien gana
    rays.rotation.z = t * 0.12; if (KG) { KG.g.rotation.z = Math.sin(t * 1.6) * 0.05; KG.paso(dt, t); }
    const chase = Math.floor(e * (wt > 0 ? 9 : 5));
    for (let i = 0; i < nb; i++) bulbs.setColorAt(i, cc.set((i + chase) % 3 === 0 ? '#ffffff' : (i + chase) % 3 === 1 ? '#ffd23f' : '#ff9a2f'));
    bulbs.instanceColor.needsUpdate = true;
    for (const m of stars) { m.rotation.y = Math.sin(t * 1.3 + m.userData.p) * 0.7; m.rotation.z = Math.sin(t * 0.8 + m.userData.p) * 0.2; m.position.y = m.userData.y + Math.sin(t * 1.4 + m.userData.p) * 0.25; }
    const win = acts.filter((q) => q.win);
    for (const m of beams) {
      const tgt = wt > 0 ? win[m.userData.s < 0 ? 0 : win.length - 1] : null;
      const want = tgt ? Math.atan2(tgt.x - m.position.x, 7) : Math.sin(t * 2.3 + m.userData.s) * 0.5 - m.userData.s * 0.25;
      m.rotation.z += (want - m.rotation.z) * Math.min(1, dt * 7);
      m.material.opacity = 0.16 + 0.06 * Math.sin(t * 5 + m.userData.s);
    }
    for (const s of spots) {
      const k = clamp((e - s.at) / 0.5, 0, 1), up = k <= 0 ? 0 : outBack(k);
      if (k > 0 && !s.snd) { s.snd = true; sfx.kpop(); }
      s.up = up;
      s.box.scale.y = Math.max(0.001, s.h * up); s.box.position.y = s.h * up; s.lid.position.y = s.h * up + 0.02;
      s.box.visible = s.lid.visible = k > 0;
      // Suspense: el cajón de quien gana tiembla antes del disparo
      const tr = s.place === 0 && wt < 0 && k >= 1 ? 0.05 * clamp(1 + wt / 0.7, 0, 1) : 0;
      s.box.position.x = s.lid.position.x = s.x + Math.sin(t * 60) * tr;
      if (!s.card.classList.contains('on') && (s.place ? k >= 1 : wt > FLY + 0.1)) s.card.classList.add('on');
      // Las monedas se cuentan hacia arriba
      const ct = s.place ? e - s.at - 0.8 : wt - FLY - 0.35;
      if (s.v > 0) {
        const n = Math.min(s.v, Math.max(0, Math.floor(ct / Math.min(0.11, 0.9 / s.v))));
        if (n !== s.shown) { s.shown = n; s.num.textContent = `+${n}`; if (n === s.v) { s.num.parentNode.classList.add('pop'); sfx.coin(2); } else if (n > 0 && s.place === 0) sfx.tick(); }
      }
    }
    for (const q of acts) {
      const a = q.a, gy = q.s.h * q.s.up, ud = a.userData;
      a.rotation.z = 0;
      if (!q.win) {
        // Entra de un salto desde detrás
        const k = clamp((e - q.s.at - 0.25 - q.k * 0.12) / 0.6, 0, 1);
        a.visible = k > 0;
        a.position.set(q.x, lerp(-0.5, gy, k) + Math.sin(k * Math.PI) * 2.2, lerp(-3.2, 0.05, k));
        if (k < 1) { animateAnimal(a, t, 0, 2); a.rotation.y = 0; continue; }
        if (!q.land) { q.land = t; sfx.hop(); }
        const j = t - q.land;
        if (q.worst) {
          animateAnimal(a, t, 0, -1); a.rotation.y = Math.sin(t * 0.9 + q.ph) * 0.2; ud.head.rotation.x = 0.34;
          if (q.cloud) {
            const c = q.cloud, k2 = clamp((j - 0.5) / 0.5, 0, 1);
            c.visible = k2 > 0;
            c.position.set(q.s.x + Math.sin(t * 1.1) * 0.14, gy + headY(q) + 0.75, 0.15); c.scale.setScalar(Math.max(0.01, outBack(k2)) * (q.s.ids.length > 1 ? 1.5 : 1));
            for (const d of c.userData.drops) { const f = (t * 1.5 + d.userData.o) % 1; d.position.y = -0.15 - f * 1.0; d.visible = f < 0.92; }
          }
        } else {
          // Aplaude (y de vez en cuando mira a quien ha ganado)
          animateAnimal(a, t, 0, 0); a.rotation.y = wt > FLY ? clamp((win[0].x - q.x) * 0.16, -0.5, 0.5) : Math.sin(t * 1.3 + q.ph) * 0.2;
          const cl = Math.abs(Math.sin(t * 9 + q.ph));
          ud.arms[0].rotation.x = ud.arms[1].rotation.x = -1.35; ud.arms[0].rotation.z = 0.12 + cl * 0.35; ud.arms[1].rotation.z = -0.12 - cl * 0.35;
        }
        if (j < 0.22) { const sq = 1 - Math.sin((j / 0.22) * Math.PI) * 0.24; ud.rig.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); }
        continue;
      }
      // Quien gana: sale disparado del cajón, da volteretas y cae de pie
      a.visible = wt > 0;
      if (wt <= 0) continue;
      const k = clamp((wt - q.k * 0.08) / FLY, 0, 1);
      if (k < 1) {
        animateAnimal(a, t, 0, 1);
        a.position.set(q.x, gy + Math.sin(k * Math.PI) * 2.6 - (1 - Math.min(1, k * 6)) * 1.6, 0.05);
        // Gira alrededor de su propio centro
        const r = ease(k) * Math.PI * 4, cy = 1.1;
        a.rotation.x = r; a.position.y += cy - Math.cos(r) * cy; a.position.z += -Math.sin(r) * cy;
        continue;
      }
      a.rotation.x = 0; a.position.set(q.x, gy, 0.05);
      if (!q.land) {
        q.land = t; shake = 0.35; ringT = 0; ring.position.set(q.x, gy + 0.08, 0.05);
        sfx.stamp(); sfx.win(); sfx.kcheer();
        confetti(stage, new THREE.Vector3(O.x + q.x, gy + 1.5, 0.4), Math.round(60 / win.length), 1.2);
        rain(q, clamp(Math.round((pz[q.id] || 0) * 1.6), 0, Math.round(22 / win.length)));
        const h = stage.pod.querySelector('h2');
        if (h.classList.contains('ask')) { h.className = ''; h.textContent = title; h.style.fontSize = (self.PAz?.v || String)(`clamp(22px, min(5.4vw, ${(155 / title.length).toFixed(2)}vw), 60px)`); void h.offsetWidth; h.className = 'on'; }
      }
      const j = t - q.land;
      dances[q.dance](a, t + q.ph);
      if (j < 0.25) { const sq = 1 - Math.sin((j / 0.25) * Math.PI) * 0.34; ud.rig.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); }
      // Corona: baja girando y rebota al llegar
      const c = q.crown, kc = clamp((j - 0.3) / 0.7, 0, 1), y1 = gy + headY(q) + ud.rig.position.y + 0.12;
      c.visible = kc > 0;
      if (kc > 0) { const b = kc < 0.7 ? 1 - (kc / 0.7) ** 2 : Math.sin(((kc - 0.7) / 0.3) * Math.PI) * 0.09; c.position.set(q.x + Math.sin(a.rotation.z) * -2.2, y1 + b * 3.2 + Math.sin(t * 3) * 0.03, 0.05); c.rotation.y = t * 1.6 + (1 - kc) * 9; }
    }
    if (ringT >= 0) { ringT += dt; const k = ringT / 0.55; ring.visible = k < 1; ring.scale.setScalar(0.6 + k * 3.4); ring.material.opacity = 1 - k; if (k >= 1) ringT = -1; }
    if (!fired && wt > 0) { fired = true; sfx.kboost(); sfx.crash(); flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 320 }); shake = 0.25; for (const q of win) confetti(stage, new THREE.Vector3(O.x + q.x, q.s.h + 0.4, 0.5), Math.round(26 / win.length), 0.9); }
    // Monedas: caen, rebotan en el cajón y se escurren por delante
    for (const c of coins) {
      c.t += dt;
      if (c.t < 0) continue;
      if (!c.on) { c.on = true; c.m.visible = true; c.y = TOP + 2.2; }
      c.vy -= 15 * dt; c.y += c.vy * dt;
      const inside = Math.abs(c.x - c.act.s.x) < c.act.s.w / 2 && c.z < 1.08, fl = (inside ? c.act.s.h : 0) + 0.14;
      if (c.y < fl) { c.y = fl; c.vy = c.b < 3 ? -c.vy * 0.42 : 0; if (c.b === 0) sfx.coin(1); c.b++; }
      if (c.b < 6 && c.b > 0) { c.x += c.vx * dt; c.z += 0.25 * dt; }
      if (c.b < 4) { c.m.rotation.set(t * c.r, t * c.r * 0.6, 0); } else c.m.rotation.set(Math.PI / 2, 0, c.r);
      c.m.position.set(c.x, c.y, c.z);
    }
    // Cámara: se acerca despacio, se inclina hacia quien gana y tiembla con el golpe
    const cx = O.x + (wt > 0 ? (win.reduce((m, q) => m + q.x, 0) / win.length) * 0.08 : 0) + Math.sin(t * 0.5) * 0.12;
    shake = Math.max(0, shake - dt);
    camL.set(cx, TOP / 2 - 0.45, 0);
    camP.set(cx + Math.sin(t * 0.33) * 0.35, TOP / 2 + 1.1 + Math.sin(t * 70) * shake * 0.35, dist + (1 - ease(clamp(e / 2.2, 0, 1))) * 2.2);
    stage.setCam(camP, camL);
    cards();
    stepFx(stage, dt);
  };
  sfx.whoosh();
  const until = async (s) => { while (stage.alive && stage.t - t0 < s) await wait(40); };
  await until(T1 - 0.95);
  sfx.drum(0.9);
  await until(T1 + FLY + 1.1);
  const wx = acts.filter((q) => q.win);
  for (const q of wx) confetti(stage, new THREE.Vector3(O.x + q.x, 6, 0.4), Math.round(44 / wx.length), 1);
  await until(T1 + FLY + 4.4);
}
