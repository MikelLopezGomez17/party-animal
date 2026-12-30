// Animaciones de las casillas del tablero: qué le pasa al animal al caer en cada una.
// Cada efecto es una función que prepara sus piezas y devuelve paso(t, dt), con t en segundos desde que cae.
import { CAL } from './calidad.js';
import * as THREE from './vendor/three.module.min.js';
import { RAMPA } from './luz.js';
import { dado, tinte } from './dados.js';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (x) => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const back = (x) => { x = cl(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };   // llega, se pasa un poco y vuelve
const YEL = '#ffe14d', INK = '#1d1b3a';

export class TileFx {
  constructor(view, kit) { this.view = view; this.kit = kit; this.list = []; this.geo = {}; this.sound = null; }
  // Formas propias, hechas una sola vez
  shape(k) {
    if (this.geo[k]) return this.geo[k];
    let g;
    if (k === 'star') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }); g.translate(0, 0, -0.15); }
    else if (k === 'fin') { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.quadraticCurveTo(-0.1, 0.4, 0.35, 1); s.quadraticCurveTo(0.36, 0.4, 0.5, 0); s.closePath(); g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.translate(0, 0, -0.06); }
    else if (k === 'wave') { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.bezierCurveTo(-0.9, 0.2, -0.5, 1.9, 0.5, 2.0); s.bezierCurveTo(1.25, 2.0, 1.4, 1.25, 0.95, 1.05); s.bezierCurveTo(0.75, 1.5, 0.2, 1.3, 0.35, 0); s.closePath(); g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.25, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -2); }
    else if (k === 'arrow') { const s = new THREE.Shape(); for (const [i, p] of [[0, .6], [.6, 0], [.3, 0], [.3, -.5], [-.3, -.5], [-.3, 0], [-.6, 0]].entries()) s[i ? 'lineTo' : 'moveTo'](p[0], p[1]); s.closePath(); g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }); }
    else if (k === 'spiral') { const p = []; for (let i = 0; i <= 90; i++) { const a = i * 0.19, r = 0.1 + i * 0.0165; p.push(V3(Math.cos(a) * r, 0, Math.sin(a) * r)); } g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 120, 0.07, 5); }
    else if (k === 'rock') g = new THREE.DodecahedronGeometry(1, 0);
    else if (k === 'jaw') { g = new THREE.TorusGeometry(1, 0.13, 6, 18, Math.PI); }
    g.userData.keep = true;
    return (this.geo[k] = g);
  }
  clear() { for (const f of this.list) this.end(f); this.list = []; }
  end(f) { this.view.scene.remove(f.g); for (const m of f.own) { m.map?.dispose?.(); m.dispose(); } if (f.tk.pose === f.pose) f.tk.pose = null; }
  // La ficha se pone en marcha: el efecto deja de moverla, pero lo que ya está en el aire termina
  release(tk) { for (const f of this.list) if (f.tk === tk && !f.free) { f.free = true; f.over = Math.max(f.over || 0, 0.3); f.t = Math.max(f.t, f.D - 0.12); tk.pose = null; } }
  busy(tk) { return this.list.some((f) => f.tk === tk); }

  // k: tipo de casilla; tk: ficha; o: { sh escudo, sp velocidad, msg título, co color, D duración }
  play(k, tk, pos, o = {}) {
    const fn = FX[k];
    if (!fn) return false;
    this.list = this.list.filter((q) => { if (q.tk === tk) { this.end(q); return false; } return true; });
    const { mesh, G, toon, flat, coinMesh } = this.kit, view = this.view, g = new THREE.Group();
    g.position.copy(pos);
    view.scene.add(g);
    const az = view.camAz, R = V3(Math.cos(az), 0, -Math.sin(az)), F = V3(Math.sin(az), 0, Math.cos(az));   // derecha de la cámara y hacia la cámara
    const f = {
      g, tk, view, dir: o.dir || 0, t: -0.1, D: (o.D || 2.3), sp: o.sp || 1, sh: !!o.sh, msg: o.msg || '', body: o.body || '', potAt: o.pot || null, co: o.co || '#ffffff', az, R, F, parts: [], coins: [], own: [], done: new Set(), pose: { y: 0, sx: 1, sy: 1, rx: 0, ry: 0, rz: 0, hide: false, mood: 0 }, mesh, G, toon, flat, coinMesh, shape: (s) => this.shape(s),
      add: (geo, mat, p, s, r, to = g) => { const m = mesh(geo, mat, p, s, r); to.add(m); return m; },
      group: (p = [0, 0, 0], to = g) => { const q = new THREE.Group(); q.position.set(...p); to.add(q); return q; },
      flatT: (c, op = 1) => { const m = flat(c, { transparent: true, opacity: op, depthWrite: false }); m.side = THREE.DoubleSide; f.own.push(m); return m; },
      once: (name, t0, cb) => { if (f.t >= t0 && !f.done.has(name)) { f.done.add(name); cb(); } },
      at: (r, y, c = 0) => V3(R.x * r + F.x * c, y, R.z * r + F.z * c),
      snd: (n) => this.sound?.(n),
      ring: (c, y = 0, kind = 0, p = null) => view.ringFx(V3(pos.x + (p ? p.x : 0), pos.y + y, pos.z + (p ? p.z : 0)), c, kind),
      shake: (a) => view.shake(a),
      // Trocitos que saltan y caen
      burst: (p, n, cols, { v = 2.2, up = 3.4, size = 0.12, life = 0.8, geo = G.sphere, spread = 1, grav = 11 } = {}) => {
        n = Math.ceil(n * CAL.fx);
        for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * 0.6, q = v * (0.55 + Math.random() * 0.6), m = mesh(geo, typeof cols[0] === 'string' ? toon(cols[i % cols.length], { outline: false }) : cols[i % cols.length], [p.x + Math.cos(a) * 0.15 * spread, p.y, p.z + Math.sin(a) * 0.15 * spread], size); m.castShadow = false; g.add(m); f.parts.push({ m, t: 0, life: life * (0.8 + Math.random() * 0.4), size: size * (0.7 + Math.random() * 0.6), v: V3(Math.cos(a) * q, up * (0.6 + Math.random() * 0.6), Math.sin(a) * q), grav, w: Math.random() * 8 }); }
      },
      // Moneda que cae del cielo y se mete en el cuerpo
      drop: (n, t0, gap = 0.12, size = 0.26) => { for (let i = 0; i < n; i++) { const m = coinMesh(size), a = i * 2.4, r = 0.25 + (i % 3) * 0.22; m.visible = false; g.add(m); f.coins.push({ m, t0: t0 + i * gap, x: Math.cos(a) * r, z: Math.sin(a) * r, dur: 0.42 }); } },
      // Monedas que se le caen al suelo
      spill: (n, y = 1.1) => { for (let i = 0; i < n; i++) { const m = coinMesh(0.2), a = i / n * TAU + 0.4; m.position.set(0, y, 0); g.add(m); f.parts.push({ m, t: 0, life: 1.05, size: 1, coin: true, v: V3(Math.cos(a) * (1.5 + (i % 3) * 0.4), 4.2 + (i % 2), Math.sin(a) * (1.5 + (i % 3) * 0.4)), grav: 13, w: 9 }); } },
      stars: null,
      stun: () => { if (f.stars) return; f.stars = f.group([0, 2.15, 0]); for (let i = 0; i < 4; i++) { const m = f.add(this.shape('star'), toon(YEL), [0, 0, 0], 0.17, [0, 0, 0], f.stars); m.userData.a = i / 4 * TAU; } },
    };
    f.step = fn(f) || (() => {});
    if (f.sh) { f.bub = f.add(G.sphere, f.flatT('#6fd0ff', 0.34), [0, 1.05, 0], 0.01); f.bub.castShadow = false; f.bub.renderOrder = 6; }
    f.pulse = 0;
    this.list.push(f);
    return true;
  }

  update(dt) {
    const keep = [];
    for (const f of this.list) {
      const d = dt * f.sp;
      f.t += d;
      const p = f.pose; p.y = 0; p.sx = p.sy = 1; p.rx = p.ry = p.rz = 0; p.hide = false; p.mood = 0;
      f.step(f.t, d);
      for (const c of f.coins) {
        const u = (f.t - c.t0) / c.dur;
        if (u < 0) continue;
        if (u >= 1) { if (!c.hit) { c.hit = true; f.g.remove(c.m); f.pulse = 1; f.snd('coin1'); f.burst(V3(c.x * 0.6, 1.5, c.z * 0.6), 3, [YEL, '#ffffff'], { v: 1.2, up: 1.6, size: 0.06, life: 0.4 }); } continue; }
        c.m.visible = true;
        c.m.position.set(c.x * (1 - u * 0.7), 5.4 - 4.2 * u * u, c.z * (1 - u * 0.7));
        c.m.rotation.set(f.t * 6 + c.x, f.t * 9, 0); c.m.scale.setScalar(u > 0.8 ? 1 - (u - 0.8) * 3 : 1);
      }
      f.pulse = Math.max(0, f.pulse - d * 6);
      if (f.pulse) { p.sy *= 1 - 0.16 * Math.sin(f.pulse * Math.PI); p.sx *= 1 + 0.12 * Math.sin(f.pulse * Math.PI); }
      f.parts = f.parts.filter((q) => {
        q.t += d; q.v.y -= q.grav * d; q.m.position.addScaledVector(q.v, d);
        if (q.m.position.y < 0.08 && q.v.y < 0 && q.grav > 0) { q.m.position.y = 0.08; q.v.y *= -0.4; q.v.x *= 0.6; q.v.z *= 0.6; }
        q.m.rotation.x += q.w * d; q.m.rotation.y += q.w * d;
        const k = q.t / q.life, s = q.size * (k > 0.65 ? Math.max(0.001, (1 - k) / 0.35) : 1); q.m.scale.setScalar(s);
        if (k < 1) return true; f.g.remove(q.m); return false;
      });
      if (f.stars) { f.stars.rotation.y += d * 4; f.stars.position.y = 2.15 * p.sy + p.y; f.stars.visible = !p.hide; for (const m of f.stars.children) { const a = m.userData.a; m.position.set(Math.cos(a) * 0.62, Math.sin(f.t * 6 + a) * 0.08, Math.sin(a) * 0.62); m.rotation.y = -f.stars.rotation.y + f.az; m.rotation.z = f.t * 3; } p.mood = -1; }
      if (f.bub) { const k = back(f.t / 0.35) * (1 - sm(f.D - 0.35, f.D, f.t)); f.bub.scale.setScalar(Math.max(0.01, 1.5 * k * (1 + 0.03 * Math.sin(f.t * 14)))); }
      if (f.t < f.D + (f.over || 0)) { if (!f.free) f.tk.pose = f.t < f.D ? p : null; keep.push(f); } else this.end(f);
    }
    this.list = keep;
  }
}

// ---------- piezas ----------
function shark(f) {
  const { G, toon } = f, g = f.group(), b = '#5d7f9e', w = '#eef4f8';
  const body = f.add(G.sphere, toon(b), [0, 0, -0.2], [0.72, 0.68, 1.55], [0, 0, 0], g); f.add(G.sphere, toon(w), [0, -0.16, -0.05], [0.62, 0.58, 1.42], [0, 0, 0], g);
  f.add(f.shape('fin'), toon(b), [0, 0.5, -0.35], [0.9, 0.85, 1], [0, Math.PI / 2, 0], g);
  const tail = f.group([0, 0, -1.6], g); f.add(G.cone, toon(b), [0, 0, 0.1], [0.34, 0.9, 0.3], [-Math.PI / 2, 0, 0], tail); f.add(f.shape('fin'), toon(b), [0, 0, -0.3], [0.8, 0.9, 1], [0, Math.PI / 2, 0], tail); f.add(f.shape('fin'), toon(b), [0, 0, -0.3], [0.7, -0.65, 1], [0, Math.PI / 2, 0], tail);
  for (const s of [-1, 1]) { f.add(G.sphere, toon('#ffffff'), [s * 0.5, 0.28, 0.72], 0.15, [0, 0, 0], g); f.add(G.sphere, toon(INK), [s * 0.58, 0.3, 0.8], 0.085, [0, 0, 0], g); f.add(G.box, toon(INK), [s * 0.5, 0.46, 0.76], [0.26, 0.06, 0.1], [0, 0, s * 0.4], g); f.add(G.cone, toon(b), [s * 0.75, -0.25, -0.1], [0.22, 0.75, 0.1], [0, 0, s * 2.1], g); }
  const up = f.group([0, 0.05, 0.75], g), dn = f.group([0, -0.1, 0.75], g);
  f.add(G.half, toon(b), [0, 0, 0.1], [0.62, 0.42, 0.72], [0, 0, 0], up); f.add(G.cyl, toon('#c43a4e', { outline: false }), [0, -0.005, 0.1], [0.55, 0.03, 0.64], [0, 0, 0], up);
  f.add(G.half, toon(w), [0, 0, 0.06], [0.56, 0.34, 0.62], [Math.PI, 0, 0], dn); f.add(G.cyl, toon('#c43a4e', { outline: false }), [0, 0.005, 0.06], [0.49, 0.03, 0.55], [0, 0, 0], dn);
  for (let i = 0; i < 9; i++) { const a = -1.25 + i * 0.3125; f.add(G.cone, toon('#ffffff', { outline: false }), [Math.sin(a) * 0.53, -0.09, 0.1 + Math.cos(a) * 0.62], [0.075, 0.2, 0.075], [Math.PI, 0, 0], up); f.add(G.cone, toon('#ffffff', { outline: false }), [Math.sin(a) * 0.47, 0.08, 0.06 + Math.cos(a) * 0.53], [0.07, 0.17, 0.07], [0, 0, 0], dn); }
  return { g, tail, body, jaw(k) { up.rotation.x = -0.75 * k; dn.rotation.x = 0.7 * k; } };
}
function water(f, r = 2.6, c = '#2f9fe0') {
  const g = f.group([0, 0.1, 0]), a = f.add(f.G.cyl, f.flatT(c, 0.88), [0, 0, 0], [1, 0.02, 1], [0, 0, 0], g), b = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), f.flatT('#ffffff', 0.9)); a.castShadow = false;
  b.rotation.x = -Math.PI / 2; b.position.y = 0.03; b.renderOrder = 5; a.renderOrder = 4; g.add(b);
  return (k, t) => { const s = Math.max(0.001, r * k); g.scale.set(s, 1, s); b.scale.setScalar(1 + 0.03 * Math.sin(t * 9)); };
}
const splash = (f, p, n = 16, big = 1) => f.burst(p, n, ['#8fe0ff', '#ffffff', '#4fb6ea'], { v: 2.6 * big, up: 5.2 * big, size: 0.15, life: 0.85, grav: 13 });

const FX = {
  // Trébol: crece de golpe a su lado y caen cuatro monedas
  L(f) {
    const g = f.group(), hojas = [], G4 = f.toon('#2bb35a'); f.add(f.G.cyl, f.toon('#1f8f46'), [0, 0.42, 0], [0.05, 0.84, 0.05], [0, 0, 0.12], g);
    const c = f.group([-0.05, 0.95, 0], g); for (let i = 0; i < 4; i++) { const h = f.group([0, 0, 0], c); h.rotation.z = i * Math.PI / 2 + Math.PI / 4; for (const s of [-1, 1]) f.add(f.G.sphere, G4, [s * 0.11, 0.36, 0], [0.17, 0.2, 0.07], [0, 0, -s * 0.35], h); f.add(f.G.sphere, G4, [0, 0.18, 0], [0.12, 0.18, 0.06], [0, 0, 0], h); hojas.push(h); }
    f.drop(4, 0.25, 0.2, 0.34); f.ring('#a6dc3c', 0.05, 0);
    return (t) => { const k = back(cl(t / 0.32)) * (1 - sm(f.D - 0.25, f.D, t)); g.position.copy(f.at(1.15, 0, -0.25)); g.rotation.set(0, f.az, Math.sin(t * 5) * 0.08); g.scale.setScalar(Math.max(0.01, 1.25 * k)); c.rotation.z = Math.sin(t * 3) * 0.2; f.pose.mood = 1; if (t > 1.05) f.pose.y = Math.abs(Math.sin((t - 1.05) * 7)) * 0.3 * (1 - sm(1.25, f.D, t)); };
  },
  G(f) {
    // Bolsa que cae, se abre encima y suelta un chorro de monedas
    const b = f.group([0, 7, 0]); f.add(f.G.sphere, f.toon('#b9793a'), [0, 0, 0], [0.72, 0.66, 0.72], [0, 0, 0], b); f.add(f.G.cyl, f.toon('#d79a55'), [0, 0.66, 0], [0.3, 0.3, 0.3], [0, 0, 0], b); f.add(f.G.torus, f.toon('#ffd23f'), [0, 0.56, 0], [0.32, 0.32, 0.6], [Math.PI / 2, 0, 0], b); f.add(f.G.sphere, f.toon('#ffd23f'), f.at(0, 0, 0.68).toArray(), [0.3, 0.3, 0.16], [0, f.az, 0], b);
    f.drop(9, 0.85, 0.11, 0.28);
    return (t) => { b.position.y = 7 - 3.6 * sm(0, 0.4, t) + Math.sin(t * 9) * 0.06; b.rotation.z = t > 0.6 ? 2.5 * sm(0.55, 0.8, t) + Math.sin(t * 26) * 0.12 : 0; b.scale.setScalar(Math.max(0.01, 1 - sm(1.85, 2.1, t))); f.pose.mood = 1; f.once('p', 0.7, () => f.snd('pop')); };
  },
  // Tranquila: mariposas alrededor
  N(f) { const bs = [0, 1, 2].map((i) => { const g = f.group(), c = ['#ff9cc0', '#8fd0ff', '#ffe14d'][i]; const w = [-1, 1].map((s) => { const h = f.group([0, 0, 0], g); f.add(f.G.sphere, f.toon(c), [s * 0.17, 0, 0], [0.18, 0.03, 0.14], [0, 0, 0], h); return h; }); f.add(f.G.sphere, f.toon(INK), [0, 0, 0], [0.03, 0.03, 0.13], [0, 0, 0], g); return { g, w }; }); return (t) => { const k = back(t / 0.3) * (1 - sm(f.D - 0.25, f.D, t)); bs.forEach((b, i) => { const a = t * 2.6 + i * 2.1; b.g.position.set(Math.cos(a) * 1.05, 1.5 + 0.35 * Math.sin(t * 3.4 + i * 2), Math.sin(a) * 1.05); b.g.rotation.y = -a; b.g.scale.setScalar(Math.max(0.01, k)); b.w[0].rotation.z = -Math.sin(t * 24 + i) * 0.9; b.w[1].rotation.z = Math.sin(t * 24 + i) * 0.9; }); }; },
  // Cactus: sale de la arena y pincha; o una gaviota que se lleva una carta
  P(f) {
    if (/gaviota/i.test(f.msg)) {
      const g = f.group(), w = [-1, 1].map((s) => { const h = f.group([s * 0.2, 0.1, 0], g); f.add(f.G.box, f.toon('#ffffff'), [s * 0.55, 0, 0], [1.1, 0.08, 0.5], [0, 0, 0], h); f.add(f.G.box, f.toon('#7d869a'), [s * 1.2, 0, -0.04], [0.4, 0.07, 0.4], [0, 0, 0], h); return h; });
      f.add(f.G.sphere, f.toon('#ffffff'), [0, 0, 0], [0.34, 0.32, 0.75], [0, 0, 0], g); f.add(f.G.sphere, f.toon('#ffffff'), [0, 0.22, 0.65], 0.27, [0, 0, 0], g); f.add(f.G.cone, f.toon('#ffb13d'), [0, 0.18, 1.0], [0.1, 0.36, 0.1], [Math.PI / 2, 0, 0], g); for (const s of [-1, 1]) f.add(f.G.sphere, f.toon(INK), [s * 0.16, 0.3, 0.84], 0.05, [0, 0, 0], g);
      const card = f.add(f.G.box, f.toon('#ff3d7f'), [0, -0.45, 0.2], [0.42, 0.56, 0.06], [0, 0, 0], g); card.visible = false;
      return (t) => { const u = t / 1.7, x = 6 - 12 * u; g.visible = u < 1; g.position.copy(f.at(x, 1.9 + 0.32 * x * x * 0.28, 0.3)); g.rotation.set(0, f.az - Math.PI / 2, 0); w[0].rotation.z = Math.sin(t * 16) * 0.5; w[1].rotation.z = -Math.sin(t * 16) * 0.5; f.once('c', 0.85, () => { card.visible = true; f.burst(V3(0, 1.8, 0), 6, ['#ffffff'], { size: 0.09 }); f.snd('steal'); }); if (t > 0.8 && !f.sh) { f.pose.mood = -1; f.pose.ry = Math.sin((t - 0.8) * 9) * 0.5 * (1 - sm(0.8, f.D, t)); } };
    }
    const c = f.group(), V = f.toon('#2f9e57'), P = f.toon('#eaffdf', { outline: false }), F = f.toon('#ff5fa2');
    const palo = (x, y, r, h) => { f.add(f.G.cyl, V, [x, y + h / 2, 0], [r, h, r], [0, 0, 0], c); f.add(f.G.sphere, V, [x, y + h, 0], r, [0, 0, 0], c); f.add(f.G.sphere, V, [x, y, 0], r, [0, 0, 0], c); for (let i = 0; i < 6; i++) { const a = i * 1.05 + y; f.add(f.G.cone, P, [x + Math.cos(a) * r * 1.05, y + h * (0.15 + i * 0.15), Math.sin(a) * r * 1.05], [0.025, 0.14, 0.025], [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4], c); } };
    palo(0, 0, 0.27, 1.25); palo(-0.5, 0.62, 0.15, 0.36); palo(0.5, 0.42, 0.15, 0.42);
    for (const s of [-1, 1]) { f.add(f.G.cyl, V, [s * 0.36, s < 0 ? 0.62 : 0.42, 0], [0.14, 0.34, 0.14], [0, 0, Math.PI / 2], c); f.add(f.G.sphere, f.toon('#ffffff'), [s * 0.11, 1.08, 0.23], 0.085, [0, 0, 0], c); f.add(f.G.sphere, f.toon(INK), [s * 0.11, 1.08, 0.3], 0.042, [0, 0, 0], c); }
    for (let i = 0; i < 5; i++) f.add(f.G.sphere, F, [Math.cos(i * 1.257) * 0.12, 1.58, Math.sin(i * 1.257) * 0.12], [0.1, 0.06, 0.1], [0, 0, 0], c); f.add(f.G.sphere, f.toon('#ffe14d'), [0, 1.61, 0], 0.07, [0, 0, 0], c);
    f.ring('#f4b183', 0.05, 0);
    return (t) => {
      const k = back(cl((t - 0.05) / 0.3)) * (1 - sm(1.95, 2.25, t)), em = Math.sin(cl((t - 0.5) / 0.3) * Math.PI);
      c.position.copy(f.at(1.25 - 0.55 * em, -0.05, 0.2)); c.rotation.set(0, f.az, 0.3 * em); c.scale.setScalar(Math.max(0.01, k * 1.05));
      f.once('m', 0.64, () => { f.snd('kpop'); if (!f.sh) { f.shake(0.35); f.spill(4); f.burst(f.at(0.45, 0.8), 7, ['#eaffdf', YEL, '#ffffff'], { size: 0.1, geo: f.shape('star') }); } });
      if (t > 0.64 && t < 2.1 && !f.sh) { const u = cl((t - 0.64) / 0.55); f.pose.y = 1.15 * Math.sin(Math.PI * u); f.pose.mood = u < 1 ? 2 : -1; f.pose.rz = Math.sin(t * 30) * 0.1 * (1 - sm(1.1, 1.7, t)); }
    };
  },
  // Tiburón: sale del agua, se lo traga y lo escupe atontado
  J(f) {
    const pool = water(f, 3.1), fin = f.add(f.shape('fin'), f.toon('#5d7f9e'), [0, 0, 0], [0.8, 0.8, 1]), s = shark(f); s.g.visible = false; s.g.scale.setScalar(1.18);
    f.snd('splash');
    return (t) => {
      pool(back(t / 0.3) * (1 - sm(2.0, 2.3, t)), t);
      const a = 4.2 * t; fin.visible = t < 0.62; fin.position.set(Math.cos(a) * 2.1, -0.15 + 0.3 * sm(0.05, 0.25, t) - 0.5 * sm(0.5, 0.62, t), Math.sin(a) * 2.1); fin.rotation.y = -a + Math.PI / 2;
      const u = (t - 0.6) / 0.85; s.g.visible = u > 0 && u < 1;
      if (s.g.visible) { const x = 2.7 * (1 - 2 * u), y = -1.3 + 4 * u * (1 - u) * 3.0, vy = 12 * (1 - 2 * u), p = f.at(x, y); s.g.position.copy(p); s.g.rotation.set(-Math.atan2(vy, 5.4), f.az - Math.PI / 2, 0, 'YXZ'); s.jaw(f.sh ? (u < 0.4 ? 1 : 0.15) : u < 0.42 ? sm(0, 0.2, u) : 1 - sm(0.42, 0.5, u)); s.tail.rotation.y = Math.sin(t * 22) * 0.5; }
      f.once('a', 0.6, () => { splash(f, f.at(2.7, 0.1), 18, 1.1); f.snd('ksplash'); });
      f.once('b', 0.99, () => { f.shake(0.6); f.snd(f.sh ? 'kpop' : 'punch'); if (!f.sh) f.spill(7, 1.8); });
      f.once('c', 1.42, () => { splash(f, f.at(-2.7, 0.1), 18, 1.1); f.snd('splash'); });
      if (f.sh) return;
      f.pose.hide = t > 0.98 && t < 1.55;
      if (t >= 1.55) { const v = sm(1.55, 1.78, t); f.pose.y = 4 * (1 - v * v); f.pose.rx = (1 - v) * 3; if (t > 1.78) { const k = Math.sin(cl((t - 1.78) / 0.25) * Math.PI); f.pose.sy = 1 - 0.45 * k; f.pose.sx = 1 + 0.3 * k; f.pose.rz = Math.sin(t * 7) * 0.13; f.once('d', 1.78, () => { splash(f, V3(0, 0.1, 0), 10, 0.7); f.stun(); f.snd('kbonk'); }); } }
      else if (t > 0.5) { f.pose.mood = 2; f.pose.sy = 1.08; }
    };
  },
  // Remolino de la marea
  U(f) {
    const pool = water(f, 2.7, '#1f6fc4'), sp = [0, 1].map((i) => { const m = f.add(f.shape('spiral'), f.toon(i ? '#ffffff' : '#9fdcff', { outline: false }), [0, 0.15 + i * 0.05, 0], 1); m.castShadow = false; return m; });
    f.snd('splash');
    return (t) => { const k = back(t / 0.35) * (1 - sm(1.95, 2.25, t)); pool(k, t); sp.forEach((m, i) => { m.rotation.y = t * (9 + i * 2) + i * 2; m.scale.set(1.45 * k + 0.001, 0.8, 1.45 * k + 0.001); }); if (f.sh) return; const d = sm(0.2, 1.2, t), o = sm(1.5, 1.85, t); f.pose.ry = t * 15 * (0.3 + d) * (1 - o); f.pose.y = -1.35 * d * (1 - o) + 2.3 * Math.sin(Math.PI * cl((t - 1.5) / 0.7)); f.pose.mood = 2; f.once('s', 0.9, () => { f.spill(4, 0.8); f.snd('kgulp'); }); f.once('o', 1.55, () => { splash(f, V3(0, 0.2, 0), 16); f.snd('ksplash'); f.stun(); }); };
  },
  // Charco de lava: se hunde y sale disparado (el salto lo da la ficha hacia la casilla de delante)
  V(f) {
    f.snd('kfire');
    return (t) => {
      f.pose.mood = 2;
      if (f.sh) { f.pose.y = -0.3 * sm(0.1, 0.5, t); return; }
      const d = sm(0.1, 1.15, t), q = sm(1.75, 2.2, t); f.pose.y = -1.95 * d - 0.15 * q; f.pose.rz = Math.sin(t * 13) * 0.16 * (1 - d * 0.5); f.pose.ry = Math.sin(t * 5) * 0.4;
      for (let i = 0; i < 6; i++) f.once('b' + i, 0.15 + i * 0.27, () => { f.burst(V3((i % 3 - 1) * 0.5, 0.25, (i % 2 - 0.5) * 0.8), 5, ['#ff6a1f', '#ffd23f', '#ff3d1f'], { up: 3.4, v: 1.4, size: 0.13, life: 0.7 }); });
      f.once('c', 0.5, () => { f.spill(6, 1.1); f.snd('ksizzle'); });
      f.once('h', 2.1, () => { f.burst(V3(0, 0.3, 0), 18, ['#ff6a1f', '#ffd23f', '#4a3e50'], { up: 6.4, v: 2.6, size: 0.17, life: 0.9 }); f.snd('boing'); });
    };
  },
  // Arenas movedizas
  Q(f) {
    const s = f.add(f.G.cyl, f.toon('#dcb468', { outline: false }), [0, 0.09, 0], [0.01, 0.03, 0.01]), sp = f.add(f.shape('spiral'), f.toon('#a87b38', { outline: false }), [0, 0.12, 0], 0.01);
    return (t) => { const k = Math.max(0.01, back(t / 0.3) * (1 - sm(2.0, 2.3, t))); s.scale.set(1.9 * k, 0.03, 1.9 * k); sp.scale.set(1.15 * k, 0.5, 1.15 * k); sp.rotation.y = t * 5; const d = sm(0.2, 1.35, t), o = sm(1.65, 1.9, t); f.pose.y = -1.25 * d * (1 - o) + 0.9 * Math.sin(Math.PI * cl((t - 1.65) / 0.45)); f.pose.ry = t * 4 * (1 - o); f.pose.rz = Math.sin(t * 10) * 0.12 * (1 - o); f.pose.mood = 2; for (let i = 0; i < 5; i++) f.once('b' + i, 0.3 + i * 0.25, () => f.burst(V3(0, 0.15, 0), 5, ['#e8c987', '#c99a4b'], { up: 1.8, v: 1.8, size: 0.12, life: 0.5 })); f.once('s', 1.1, () => { if (!f.sh) f.spill(3, 0.6); f.snd('kgulp'); }); f.once('o', 1.66, () => { f.snd('pop'); f.burst(V3(0, 0.2, 0), 12, ['#e8c987', '#c99a4b'], { up: 4, size: 0.14 }); }); };
  },
  // Desprendimiento: piedras encima y aplastado
  E(f) {
    const rs = Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, r = i ? 0.5 + (i % 3) * 0.42 : 0, m = f.add(f.shape('rock'), f.toon(['#8d7b70', '#a5938a', '#76665d'][i % 3]), [Math.cos(a) * r, 9, Math.sin(a) * r], i ? 0.34 + (i % 3) * 0.1 : 0.85, [i, i * 2, 0]); return { m, a, r, t0: i ? 0.12 + i * 0.09 : 0.42 }; });
    f.snd('rumble');
    return (t) => { f.pose.mood = 2; rs.forEach((q, i) => { const u = (t - q.t0) / 0.38, y1 = i ? 0.25 : f.sh ? 2.6 : 0.95; if (u < 1) q.m.position.y = 9 - (9 - y1) * cl(u) * cl(u); else { const v = u - 1, o = 1 + v * (i ? 1.4 : 1.8); q.m.position.set(Math.cos(q.a + (i ? 0 : 0.6)) * (i ? q.r * o : v * 1.7), Math.max(0.2, y1 + (i ? 2.2 : 3) * v - 5.2 * v * v), Math.sin(q.a + (i ? 0 : 0.6)) * (i ? q.r * o : v * 1.7)); } q.m.rotation.x += 0.09; q.m.scale.setScalar((i ? 0.34 + (i % 3) * 0.1 : 0.85) * Math.max(0.01, 1 - sm(1.8, 2.2, t))); }); f.once('h', 0.8, () => { f.shake(0.9); f.snd('kbonk'); f.burst(V3(0, 0.3, 0), 14, ['#cdbfb4', '#ffffff', '#a5938a'], { up: 2.2, v: 3, size: 0.24, life: 0.8 }); if (!f.sh) { f.spill(8, 0.6); f.stun(); } }); if (!f.sh && t > 0.8) { const o = back((t - 1.55) / 0.4) * (t > 1.55 ? 1 : 0); f.pose.sy = 0.28 + 0.72 * o; f.pose.sx = 1.5 - 0.5 * o; } };
  },
  // Caos: vórtice morado con interrogaciones
  C(f) {
    const cs = ['#9b5cff', '#ff5fd2', '#5cc8ff', '#ffe14d'], rg = [0, 1, 2, 3].map((i) => f.add(f.G.torus, f.toon(cs[i], { outline: false }), [0, 0.4, 0], 0.01, [Math.PI / 2, 0, 0])), st = Array.from({ length: 10 }, (_, i) => f.add(f.shape('star'), f.toon(cs[i % 4]), [0, 0, 0], 0.01));
    f.snd('swap');
    return (t) => { const k = back(t / 0.35) * (1 - sm(1.8, 2.2, t)); rg.forEach((m, i) => { const h = ((t * 0.8 + i / 4) % 1); m.position.y = h * 3.2; const r = (1.55 - h * 0.7) * k + 0.001; m.scale.set(r, r, 1); m.rotation.y = Math.sin(t * 5 + i) * 0.2; }); st.forEach((m, i) => { const h = (t * 0.6 + i / 10) % 1, a = t * 6 + i * 0.63; m.position.set(Math.cos(a) * (1.6 - h * 0.8), h * 3.6, Math.sin(a) * (1.6 - h * 0.8)); m.scale.setScalar(0.17 * k + 0.001); m.rotation.set(0, t * 4 + i, t * 3); }); f.pose.ry = t * 9 * (1 - sm(1.4, 2.1, t)); f.pose.y = 0.75 * k * (0.8 + 0.2 * Math.sin(t * 6)); f.pose.mood = 2; };
  },
  // Reto: dos guantes que chocan
  R(f) {
    const gl = [-1, 1].map((s) => { const g = f.group(); f.add(f.G.sphere, f.toon(s < 0 ? '#ff3d4e' : '#3f8cff'), [0, 0, 0], [0.62, 0.56, 0.56], [0, 0, 0], g); f.add(f.G.sphere, f.toon(s < 0 ? '#ff3d4e' : '#3f8cff'), [-s * 0.12, 0.38, 0.22], [0.3, 0.2, 0.2], [0, 0, 0], g); f.add(f.G.cyl, f.toon('#ffffff'), [s * 0.62, 0, 0], [0.42, 0.34, 0.42], [0, 0, Math.PI / 2], g); g.rotation.y = f.az; return g; });
    return (t) => { const h = t < 0.35 ? 3.4 - 2.75 * sm(0, 0.35, t) : 0.65 + 0.9 * Math.abs(Math.sin((t - 0.35) * 5.5)) * (t < 1.5 ? 1 : 0); gl.forEach((g, i) => { g.position.copy(f.at((i ? 1 : -1) * h, 3.1, 0.2)); g.scale.setScalar(Math.max(0.01, back(t / 0.2) * (1 - sm(1.7, 2.0, t)))); }); for (let i = 0; i < 3; i++) f.once('k' + i, 0.35 + i * 0.571, () => { f.burst(V3(0, 3.1, 0), 9, [YEL, '#ffffff', '#ff8a1f'], { up: 1.5, v: 3, size: 0.14, geo: f.shape('star'), grav: 5 }); f.snd('punch'); f.shake(0.18); }); f.pose.mood = 1; };
  },
  // Duelo de dados: dos dados que botan uno contra otro
  H(f) {
    const ds = [0, 1].map((i) => { const m = dado(RAMPA()); if (i) tinte(m, 2); f.g.add(m); return m; }); f.snd('kpop');
    return (t) => { const k = back(cl(t / 0.25)) * (1 - sm(f.D - 0.3, f.D, t)); ds.forEach((m, i) => { const s = i ? 1 : -1, u = (t * 1.7) % 1, c = Math.abs(Math.sin(t * 5.34)); m.position.copy(f.at(s * (0.5 + 1.15 * (1 - (1 - c) ** 3)), 2.7 + 0.55 * c, 0.3)); m.rotation.set(t * 6 * s, t * 4 + i, u); m.scale.setScalar(Math.max(0.01, 0.8 * k)); }); for (let i = 0; i < 3; i++) f.once('t' + i, 0.588 * (i + 1), () => { f.burst(V3(0, 2.75, 0), 8, [YEL, '#ffffff', '#ff9ad0'], { up: 1.5, v: 2.6, size: 0.13, geo: f.shape('star'), grav: 5 }); f.snd('pop'); }); f.pose.mood = 1; };
  },
  // Catapulta: sale del suelo con el animal en la cuchara, se carga y lo lanza (el vuelo lo lleva scene.js)
  F(f) {
    const { G, toon } = f, w = '#a8703c', o = '#7a4a28', g = f.group(), L = 1.5, Y = 0.72; g.rotation.y = f.dir;
    const c = f.group([0, 0, L * 0.94], g);   // el eje queda por delante del animal, hacia donde va a salir
    for (const s of [-1, 1]) { f.add(G.box, toon(w), [s * 0.46, 0.22, 0], [0.16, 0.18, 2.1], [0, 0, 0], c); f.add(G.box, toon(o), [s * 0.46, 0.5, -0.26], [0.13, 0.86, 0.14], [0.52, 0, 0], c); f.add(G.box, toon(o), [s * 0.46, 0.5, 0.26], [0.13, 0.86, 0.14], [-0.52, 0, 0], c); for (const z of [-0.78, 0.78]) { f.add(G.cyl, toon('#ffd23f'), [s * 0.62, 0.22, z], [0.27, 0.12, 0.27], [0, 0, Math.PI / 2], c); f.add(G.cyl, toon(o), [s * 0.7, 0.22, z], [0.1, 0.06, 0.1], [0, 0, Math.PI / 2], c); } }
    f.add(G.cyl, toon('#5b5566'), [0, Y, 0], [0.08, 1.16, 0.08], [0, 0, Math.PI / 2], c); f.add(G.box, toon(w), [0, 0.22, 0.95], [1.0, 0.16, 0.16], [0, 0, 0], c);
    const b = f.group([0, Y, 0], c); f.add(G.box, toon('#d79a55'), [0, 0, -L * 0.4], [0.2, 0.16, L * 1.02], [0, 0, 0], b); f.add(G.half, toon(o), [0, 0.12, -L], [0.5, 0.3, 0.5], [Math.PI, 0, 0], b); f.add(G.box, toon('#5b5566'), [0, -0.1, 0.36], [0.34, 0.36, 0.3], [0, 0, 0], b);
    const dx = Math.sin(f.dir), dz = Math.cos(f.dir); f.snd('kbonk'); f.D = 1.8;   // la cuchara no lo suelta hasta que empieza el vuelo
    return (t) => {
      const e = back(cl(t / 0.22)), x = 1 - sm(f.D, f.D + 0.26, t), q = sm(0.84, 1.08, t), a = -0.2 - 0.3 * sm(0.26, 0.7, t) + Math.sin(t * 70) * 0.02 * sm(0.4, 0.8, t) * (1 - q) + 1.95 * q * q;   // a: cuánto sube el brazo
      g.scale.setScalar(Math.max(0.01, e * x)); b.rotation.x = a; const h = Y + L * Math.sin(a) + 0.16, z = L * 0.94 - L * Math.cos(a), m = sm(0.05, 0.24, t), l = cl(t / 0.26);
      f.pose.y = Math.max(0, h) * m + 0.7 * Math.sin(l * Math.PI) * (t < 0.26 ? 1 : 0); f.pose.off = { x: dx * z * m, z: dz * z * m }; f.pose.sy = 1 - 0.14 * sm(0.3, 0.75, t) * (1 - q); f.pose.sx = 2 - f.pose.sy; f.pose.mood = 2;
      f.once('c', 0.32, () => f.snd('kscrape')); f.once('l', 0.9, () => { f.shake(0.35); f.snd('boing'); f.burst(V3(dx * 1.2, 0.3, dz * 1.2), 10, ['#e8dcc6', '#ffffff', '#cdbfa8'], { up: 2, v: 2.4, size: 0.2, life: 0.6 }); });
    };
  },
  // Loro vendedor: llega volando con su bolsa, se queda aleteando mientras se decide y se va
  I(f) {
    const { G, toon } = f, r = '#ff4d5e', z = '#3f8cff', y = '#ffd23f', g = f.group(), p = f.group([0, 0, 0], g);
    f.add(G.sphere, toon(r), [0, 0, 0], [0.34, 0.46, 0.36], [0.35, 0, 0], p); f.add(G.sphere, toon('#ff8a7a', { outline: false }), [0, -0.05, 0.13], [0.24, 0.33, 0.26], [0.35, 0, 0], p); f.add(G.sphere, toon(r), [0, 0.52, 0.12], 0.3, [0, 0, 0], p);
    for (const s of [-1, 1]) { f.add(G.sphere, toon('#ffffff', { outline: false }), [s * 0.15, 0.55, 0.29], [0.13, 0.15, 0.1], [0, 0, 0], p); f.add(G.sphere, toon(INK, { outline: false }), [s * 0.16, 0.57, 0.38], 0.055, [0, 0, 0], p); f.add(G.cone, toon(s < 0 ? z : y), [s * 0.08, 0.86, 0.02], [0.08, 0.3, 0.05], [-0.4, 0, s * -0.3], p); f.add(G.box, toon(s < 0 ? z : y), [s * 0.09, -0.52, -0.34], [0.12, 0.6, 0.05], [0.75, 0, s * 0.12], p); }
    f.add(G.cone, toon('#ffc21f'), [0, 0.44, 0.44], [0.13, 0.3, 0.14], [2.5, 0, 0], p);
    const al = [-1, 1].map((s) => { const a = f.group([s * 0.26, 0.16, -0.04], p); f.add(G.sphere, toon(r), [s * 0.26, 0, 0], [0.32, 0.07, 0.24], [0, 0, 0], a); f.add(G.sphere, toon(z), [s * 0.58, 0, -0.06], [0.3, 0.06, 0.2], [0, 0, 0], a); return a; });
    const bo = f.group([0, -0.72, 0.18], p); f.add(G.sphere, toon('#b9793a'), [0, -0.16, 0], [0.26, 0.25, 0.22], [0, 0, 0], bo); f.add(G.cyl, toon('#7a4a28'), [0, 0.08, 0], [0.1, 0.08, 0.1], [0, 0, 0], bo); f.add(f.shape('star'), toon(y, { outline: false }), [0, -0.16, 0.22], 0.11, [0, 0, 0], bo);
    const v = f.view, n = v.st?.ph === 'ask' ? v.st.pr?.n ?? 1 : 0, fin = f.D; let sale = -1; f.snd('ding'); if (n) f.D = 1e3;   // mientras se decide, el loro espera
    return (t) => {
      const st = v.st; if (sale < 0 && (n ? st?.ph !== 'ask' : t > fin - 0.75)) { sale = t; f.D = t + 0.75; if (n && st?.msg?.ob) { f.burst(V3(0, 1.7, 0), 12, [YEL, '#ffffff', '#7af0c2'], { geo: f.shape('star'), up: 2.4, v: 2, size: 0.13, life: 0.9, grav: 5 }); f.pulse = 1; f.snd('pop'); } }
      const i = 1 - (1 - cl((t + 0.1) / 0.62)) ** 3, o = sale < 0 ? 0 : cl((t - sale) / 0.75), q = o * o, A = f.at(4.6, 4.4, -1.2), B = f.at(1.5, 1.75 + Math.sin(t * 4.2) * 0.1, 0.35), Z = f.at(-4.8, 5.2, -1.4);
      g.position.lerpVectors(A, B, i); if (q) g.position.lerp(Z, q); const s = Math.max(0.01, 1.08 * Math.min(1, i * 3) * (1 - sm(0.8, 1, o))); g.scale.setScalar(s);
      g.rotation.y = f.az + (o > 0.05 ? -1.25 : -0.62 + (1 - i) * -0.6) + Math.sin(t * 2) * 0.08; p.rotation.x = 0.1 + 0.25 * (1 - i) + 0.3 * q; const w = Math.sin(t * (o || i < 1 ? 30 : 21)); al.forEach((a, j) => { a.rotation.z = (j ? 1 : -1) * (0.25 + 0.75 * w); }); bo.rotation.z = Math.sin(t * 5) * 0.14; f.pose.mood = 1;
    };
  },
  // Botín: chorro de monedas desde el montón
  O(f) {
    const n = /\+(\d+)/.exec(f.msg), k = n ? Math.min(18, 4 + Number(n[1])) : 0, src = f.potAt || f.at(-2.2, 0.6);
    const cs = Array.from({ length: k }, (_, i) => { const m = f.coinMesh(0.3); m.visible = false; f.g.add(m); return { m, t0: 0.15 + i * 0.075, i }; });
    if (!k) return (t) => { f.pose.mood = -1; f.pose.rz = Math.sin(t * 6) * 0.05; };
    return (t) => { f.pose.mood = 1; f.pose.sx = f.pose.sy = 1 + 0.16 * sm(0.4, 1.4, t) * (1 - sm(1.9, 2.3, t)); for (const c of cs) { const u = (t - c.t0) / 0.5; if (u < 0) continue; if (u >= 1) { if (c.m.parent) { f.g.remove(c.m); f.pulse = 1; if (c.i % 2 === 0) f.snd('coin1'); f.burst(V3(0, 1.4, 0), 3, [YEL, '#ffffff'], { size: 0.07, v: 1.6, up: 2, life: 0.4 }); } continue; } c.m.visible = true; const view = V3(src.x, 0.5, src.z); c.m.position.set(view.x * (1 - u), 0.5 + 0.7 * u + 4 * u * (1 - u) * 2.4, view.z * (1 - u)); c.m.rotation.set(t * 8, t * 11 + c.i, 0); } };
  },
  // Turbo: flechas verdes y arranque
  A(f) { const ar = [0, 1, 2].map((i) => f.add(f.shape('arrow'), f.toon('#2fcf76'), [0, 0, 0], 0.01, [0, f.az, 0])); f.snd('kturbo'); return (t) => { ar.forEach((m, i) => { const h = (t * 1.6 + i / 3) % 1; m.position.copy(f.at(i === 1 ? 0 : (i - 1) * 1.15, 0.3 + h * 2.7, i === 1 ? -0.75 : 0.1)); m.scale.setScalar(0.62 * Math.sin(h * Math.PI) + 0.001); }); f.pose.sy = 1 - 0.3 * sm(0.1, 0.7, t); f.pose.sx = 1 + 0.16 * sm(0.1, 0.7, t); f.pose.rx = 0.2 * sm(0.1, 0.7, t); f.pose.rz = Math.sin(t * 60) * 0.03; f.pose.mood = 1; for (let i = 0; i < 6; i++) f.once('d' + i, 0.15 + i * 0.18, () => f.burst(V3(0, 0.15, 0), 5, ['#d6ffe6', '#8fe8b4'], { up: 1.1, v: 2.4, size: 0.17, life: 0.45 })); }; },
  // Resbalón: piel de plátano, voltereta y de culo
  B(f) {
    const b = f.group(f.at(0.1, 0.1, 0.35).toArray()); for (let i = 0; i < 4; i++) f.add(f.G.sphere, f.toon('#ffd93b'), [Math.cos(i * 1.57) * 0.26, 0.02, Math.sin(i * 1.57) * 0.26], [0.27, 0.06, 0.1], [0, -i * 1.57, 0], b); f.add(f.G.cone, f.toon('#ffd93b'), [0, 0.16, 0], [0.12, 0.32, 0.12], [0, 0, 0], b);
    return (t) => { const u = cl((t - 0.2) / 0.75), q = sm(0.25, 0.9, t); b.position.copy(f.at(0.1 + 4.5 * q, 0.1 + 2.2 * Math.sin(q * Math.PI), 0.35 + q)); b.rotation.y = t * 14; b.scale.setScalar(Math.max(0.01, 1 - sm(1.1, 1.4, t))); f.pose.y = 1.9 * Math.sin(u * Math.PI); const up = sm(1.7, 2.1, t); f.pose.rx = u < 1 ? -(TAU + 1.25) * sm(0, 1, u) : -1.25 * (1 - up); f.once('w', 0.2, () => f.snd('kslip')); f.once('h', 0.95, () => { f.shake(0.4); f.snd('kbonk'); f.spill(3, 0.6); f.stun(); f.burst(V3(0, 0.15, 0), 9, ['#ffffff', '#ffe9f3'], { up: 1.5, size: 0.16 }); }); };
  },
  // Tienda: lluvia de confeti y etiqueta
  T(f) { f.snd('ding'); f.once('x', -1, () => f.burst(V3(0, 2.4, 0), 22, ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ffffff'], { geo: f.G.box, up: 3, v: 2.4, size: 0.12, life: 1.3, grav: 5 })); return (t) => { f.pose.mood = 1; f.pose.y = Math.abs(Math.sin(t * 8)) * 0.3 * (1 - sm(0.4, 1, t)); }; },
  // Ola: rompe por encima y lo arrastra
  W(f) {
    const back2 = /atrás/.test(f.body || ''), d = back2 ? -1 : 1, w = f.group(); f.add(f.shape('wave'), f.toon('#2fa9e6'), [0, 0, 0], [1.15, 1.2, 0.72], [0, 0, 0], w); f.add(f.shape('wave'), f.toon('#8fdcf8', { outline: false }), [0.05, 0.05, 0], [0.88, 0.94, 0.75], [0, 0, 0], w); for (let i = 0; i < 8; i++) f.add(f.G.sphere, f.toon('#ffffff', { outline: false }), [0.75 + (i % 2) * 0.35, 2.05 + (i % 3) * 0.14, -1.4 + i * 0.4], 0.34, [0, 0, 0], w); w.rotation.y = f.az + (d > 0 ? 0 : Math.PI);
    f.snd('ksplash');
    return (t) => { const u = sm(0, 1, t / 1.35), x = (-5 + 9 * u) * d; w.position.copy(f.at(x, -2.4 + 2.4 * sm(0, 0.3, t) - 2.6 * sm(1.05, 1.4, t))); const k = sm(0.45, 0.75, t) * (1 - sm(1.1, 1.45, t)); f.pose.y = 1.35 * k; f.pose.rz = -d * 1.1 * k + Math.sin(t * 12) * 0.1 * k; f.pose.mood = 2; f.once('h', 0.62, () => { splash(f, V3(0, 1, 0), 18, 1); if (back2) f.spill(2); }); };
  },
  // Ardilla: da vueltas con la carta y se la entrega
  K(f) {
    const g = f.group(), c = '#b8652a', tl = f.group([0, 0.35, -0.35], g); f.add(f.G.sphere, f.toon(c), [0, 0.38, 0], [0.26, 0.34, 0.32], [0, 0, 0], g); f.add(f.G.sphere, f.toon('#f3d2ad'), [0, 0.36, 0.12], [0.18, 0.25, 0.22], [0, 0, 0], g); f.add(f.G.sphere, f.toon(c), [0, 0.8, 0.12], 0.26, [0, 0, 0], g); f.add(f.G.sphere, f.toon('#f3d2ad'), [0, 0.74, 0.32], [0.13, 0.1, 0.1], [0, 0, 0], g); f.add(f.G.sphere, f.toon(INK), [0, 0.79, 0.41], 0.045, [0, 0, 0], g);
    for (const s of [-1, 1]) { f.add(f.G.cone, f.toon(c), [s * 0.15, 1.06, 0.08], [0.08, 0.2, 0.06], [0, 0, 0], g); f.add(f.G.sphere, f.toon(INK), [s * 0.11, 0.86, 0.34], 0.05, [0, 0, 0], g); f.add(f.G.sphere, f.toon(c), [s * 0.16, 0.1, 0.1], [0.11, 0.1, 0.18], [0, 0, 0], g); }
    f.add(f.G.sphere, f.toon('#d98a4a'), [0, 0.35, -0.1], [0.2, 0.52, 0.24], [-0.35, 0, 0], tl); f.add(f.G.sphere, f.toon('#d98a4a'), [0, 0.85, -0.02], [0.2, 0.24, 0.24], [0, 0, 0], tl);
    const card = /2 monedas/.test(f.body || '') ? f.coinMesh(0.26) : f.mesh(f.G.box, f.toon('#ffd23f'), [0, 0, 0], [0.36, 0.48, 0.06]); f.g.add(card);
    return (t) => { const a = f.az + 0.4 + t * 5.2, k = back(t / 0.25), e = sm(1.45, 1.75, t); g.position.set(Math.cos(a) * 1.35, Math.abs(Math.sin(t * 13)) * 0.35, Math.sin(a) * 1.35); g.rotation.y = -a; g.scale.setScalar(Math.max(0.01, k * (1 - sm(2.0, 2.25, t)))); tl.rotation.x = Math.sin(t * 13) * 0.25; card.position.copy(g.position).add(V3(0, 1.35, 0)).lerp(V3(0, 1.4, 0), e); card.position.y += Math.sin(e * Math.PI) * 1.1; card.rotation.y = t * 5; card.scale.multiplyScalar(1); card.visible = t < 1.78; f.once('g', 1.75, () => { f.pulse = 1; f.snd('pop'); f.burst(V3(0, 1.5, 0), 8, [YEL, '#ffffff'], { size: 0.1, geo: f.shape('star') }); }); f.pose.mood = t > 1.7 ? 1 : 0; };
  },
  // Géiser: chorro que lo lanza (sigue por el aire mientras avanza)
  Y(f) {
    const c = f.add(f.G.cyl, f.flatT('#c9f2ff', 0.82), [0, 0, 0], [0.7, 0.01, 0.7]), c2 = f.add(f.G.cyl, f.flatT('#ffffff', 0.8), [0, 0, 0], [0.4, 0.01, 0.4]); c.castShadow = c2.castShadow = false;
    f.snd('kfire'); f.over = 0.25;
    return (t) => { const r = sm(0, 0.3, t) * 0.12, u = sm(0.45, 0.85, t), h = Math.max(0.02, 3.4 * u * (1 - sm(f.D - 0.05, f.D + 0.25, t))); for (const m of [c, c2]) { m.scale.y = h; m.position.y = h / 2; } c.scale.x = c.scale.z = 0.7 * (1 + 0.1 * Math.sin(t * 30)); f.pose.rz = Math.sin(t * 50) * r * (1 - u); f.pose.y = h - 0.05 + 0.12 * Math.sin(t * 18) * u; f.pose.mood = 2; for (let i = 0; i < 6; i++) f.once('s' + i, 0.45 + i * 0.16, () => splash(f, V3(0, h, 0), 6, 0.7)); f.once('w', 0.45, () => { f.shake(0.4); f.snd('ksplash'); }); };
  },
  // Tobogán hinchable
  D(f) {
    const g = f.group(), col = ['#8a7dff', '#b3a9ff']; g.rotation.y = f.az; for (let i = 0; i < 9; i++) { const u = i / 8, x = -2.1 + u * 4.2, y = 2.5 * (1 - sm(0, 0.9, u)); f.add(f.G.box, f.toon(col[i % 2]), [x, y, 0], [0.62, 0.22, 1.2], [0, 0, -0.75 * Math.sin(u * Math.PI)], g); for (const s of [-1, 1]) f.add(f.G.sphere, f.toon('#ffd23f'), [x, y + 0.2, s * 0.68], [0.34, 0.2, 0.17], [0, 0, 0], g); } f.add(f.G.cyl, f.toon('#ff5fd2'), [-2.0, 1.2, 0], [0.3, 2.4, 0.3], [0, 0, 0], g);
    f.snd('kwhoosh');
    return (t) => { const k = back(t / 0.3) * (1 - sm(1.2, 1.4, t)); g.scale.setScalar(Math.max(0.01, k)); const u = sm(0.3, 1.15, t); f.pose.y = Math.max(0, 2.75 * sm(0.05, 0.3, t) * (1 - sm(0, 0.95, u))); f.pose.off = f.at((-2.0 + 4.0 * u) * sm(0.05, 0.25, t) * (1 - sm(1.15, 1.38, t)), 0); f.pose.rx = -0.5 * k; f.pose.mood = 1; };
  },
  // Cruce: dos flechas de colores; cima y salida: fuegos y confeti
  X(f) { const a = [-1, 1].map((s) => f.add(f.shape('arrow'), f.toon(s < 0 ? '#ff3d7f' : '#3f8cff'), [0, 0, 0], 0.01)); return (t) => { a.forEach((m, i) => { const s = i ? 1 : -1; m.position.copy(f.at(s * (0.95 + 0.25 * Math.abs(Math.sin(t * 6))), 2.2)); m.rotation.set(0, f.az, -s * 0.9, 'YXZ'); m.scale.setScalar(0.8 * back(t / 0.3) * (1 - sm(1.15, 1.4, t)) + 0.001); }); }; },
  Z(f) { return (t) => { for (let i = 0; i < 3; i++) f.once('f' + i, 0.1 + i * 0.35, () => { f.burst(f.at((i - 1) * 1.6, 3.4 + (i % 2) * 0.6), 16, [['#ff3d7f', '#ffd23f'], ['#36c9ff', '#ffffff'], ['#2fcf76', '#ffe14d']][i], { up: 1.6, v: 4, size: 0.12, life: 0.9, grav: 4 }); f.snd('kpop'); }); f.pose.mood = 1; }; },
  S(f) { return (t) => { f.once('c', 0.05, () => f.burst(V3(0, 2.2, 0), 26, ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ffffff'], { geo: f.G.box, up: 4, v: 2.8, size: 0.12, life: 1.3, grav: 6 })); f.pose.mood = 1; f.pose.y = Math.abs(Math.sin(t * 7)) * 0.4 * (1 - sm(0.8, 1.3, t)); }; },
  // Marea antigua
  M(f) { return (t) => { f.once('s', 0.1, () => { splash(f, V3(0, 0.2, 0), 18); f.snd('splash'); f.spill(3); }); f.pose.y = -0.7 * sm(0.1, 0.5, t) * (1 - sm(1.4, 1.8, t)); }; },
  // Trampa de otro jugador: el cepo se cierra
  trampa(f) {
    const j = [-1, 1].map((s) => { const h = f.group([0, 0.12, 0]); h.rotation.order = 'YXZ'; h.rotation.y = f.az; f.add(f.shape('jaw'), f.toon('#5a5f70'), [0, 0, 0], [0.95, 0.95, 1], [0, 0, 0], h); for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; f.add(f.G.cone, f.toon('#e4e8f2'), [Math.cos(a) * 0.95, Math.sin(a) * 0.95, -s * 0.12], [0.09, 0.26, 0.09], [-s * Math.PI / 2, 0, 0], h); } return h; });
    return (t) => { const c = sm(0.28, 0.38, t) * (1 - sm(1.7, 2.0, t)); j[0].rotation.x = -1.45 + 1.0 * c; j[1].rotation.x = 1.45 - 1.0 * c; j.forEach((h) => h.scale.setScalar(Math.max(0.01, back(t / 0.2) * (1 - sm(2.05, 2.25, t))))); f.once('s', 0.36, () => { f.snd('trap'); f.shake(0.5); if (!f.sh) f.spill(8); f.burst(V3(0, 0.8, 0), 8, [YEL, '#ffffff'], { geo: f.shape('star'), size: 0.14 }); }); if (t > 0.36 && !f.sh) { const u = cl((t - 0.36) / 0.8); f.pose.y = 1.7 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0); f.pose.rz = Math.sin(t * 24) * 0.16 * (1 - sm(0.4, 1.8, t)); if (t > 1.1) f.stun(); f.pose.mood = -1; } };
  },
};

// Burbuja del escudo: casi transparente por el centro, con el borde marcado, un reflejo y una franja de luz que sube
const BUR_VS = 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix * mv; }';
const BUR_FS = `uniform vec3 uC; uniform float uT; varying vec3 vN; varying vec3 vV; varying float vY;
void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))), rim = f * f * f;
 float band = smoothstep(0.9, 1.0, sin(vY * 4.0 - uT * 3.0)) * 0.16, spot = smoothstep(0.9, 0.975, dot(n, normalize(vec3(-0.5, 0.68, 0.54))));
 gl_FragColor = vec4(mix(uC, vec3(1.0), clamp(rim * 0.45 + spot + band, 0.0, 1.0)), clamp(0.12 + rim * 0.75 + band + spot * 0.7, 0.0, 1.0));
 #include <colorspace_fragment>
}`;
let burG = null;
export function burbuja(col) {
  burG ||= new THREE.SphereGeometry(1, 26, 18);
  const m = new THREE.ShaderMaterial({ vertexShader: BUR_VS, fragmentShader: BUR_FS, uniforms: { uC: { value: new THREE.Color(col) }, uT: { value: 0 } }, transparent: true, depthWrite: false });
  m.userData.outlineParameters = { visible: false };
  const o = new THREE.Mesh(burG, m); o.renderOrder = 4; return o;
}
