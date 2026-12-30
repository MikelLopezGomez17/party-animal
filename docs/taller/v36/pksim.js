// Parkour extremo — simulación pura (sin dibujo ni pantalla): recorrido con semilla, física, lava que sube y bots.
// La usan el juego (mg-parkour.js) y las pruebas con node. El recorrido es una escalera de caracol alrededor de una torre, pero
// aquí se calcula «desenrollado»: x = hacia fuera de la torre, y = altura, s = avance (vuelta a la torre). El dibujo lo enrolla.
export const P = {
  T: 48, V0: 2.75, V1: 4.25, RAMP: 2,        // lo que tarda la lava en llegar arriba y avance (u/s), con arranque suave
  SL: 0.15, TOP: 160, CUP: 8.4, XM: 3.1,     // subida por metro, dónde empieza la cima, lo que mide y medio ancho del camino
  RUN: 5.5, ACC: 60, AIRACC: 30,             // carrera y aceleraciones (suelo / aire)
  G: 30, JUMP: 9.5, BOUNCE: 12.4, STOMPV: 8.5,
  COYOTE: 0.1, BUFFER: 0.12,                 // margen para el retraso de la red
  R: 0.36, FOOT: 0.2, STEP: 0.35, HEAD: 0.95, BODY: 0.9,
  STOMP_R: 0.75, STUN: 2, IMMUNE: 2,         // aturdido no se mueve nada, ni con el viento
  VIDAS: 2, SAFE: 7.5, CALM: 2.5,            // vidas, a qué distancia de la lava se vuelve y segundos sin que te puedan pisar
  MARG: 0.8, BACK: 3.5, AHEAD: 11.5, SHAKE: 0.7,   // MARG: lo que le falta a la lava para tapar la plataforma que ya tiembla
  WRATE: 16, LIFT: 22, LIFTV: 3.2,           // viento: lo rápido que te coge y la columna de aire que sube
  H: 1 / 60,
};
// Versión especial «Gravedad lunar»: se salta el doble de alto y de lejos, y las plataformas están más separadas (K)
export const MOON = { G: 14, JUMP: 8.8, BOUNCE: 10.6, STOMPV: 6.4, LIFTV: 5.4, K: 1.42 };
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
export function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// Avance de la cámara: arranca suave (RAMP s) y acelera de V0 a V1 a lo largo de la carrera.
export function camAt(t) {
  if (t <= 0) return 0;
  const a = (P.V1 - P.V0) / P.T, r = Math.min(t, P.RAMP);
  return P.V0 * t + 0.5 * a * t * t - P.V0 * (r - (r * r) / (2 * P.RAMP));
}
export const camV = (t) => (t <= 0 ? 0 : P.V0 * Math.min(1, t / P.RAMP) + ((P.V1 - P.V0) / P.T) * t);
// Altura del camino y de la lava en cada momento (la lava se para justo debajo de la cima)
export const alt = (s) => P.SL * s;
export const lavaAt = (cam) => Math.min(alt(cam - P.BACK) - P.MARG, alt(P.TOP) - 1.25);
export const platX = (p, c) => (p.k === 'lat' ? p.x + p.ax * Math.sin((TAU * c) / p.per + p.ph) : p.x);
export const platY = (p, c) => (p.k === 'ver' ? p.y + p.ay * 0.5 * (1 - Math.cos((TAU * c) / p.per + p.ph)) : p.y);
export const fanOn = (f, c) => f.off <= 0 || ((c + f.ph) % (f.on + f.off)) < f.on;

// ---------- Recorrido ----------
// Plataformas: fix (losa fija) · lat (va de lado a lado) · ver (sube y baja) · pad (trampolín).
// Ventiladores: side (empuja de lado, estorba) · up (columna que te sube, ayuda) · tail (viento a favor, ayuda).
export function makeCourse(seed = 1, moon = false) {
  const rnd = seeded((seed * 2654435761 + 12345) >>> 0), rr = (a, b) => a + rnd() * (b - a);
  const plats = [], fans = [];
  let s = 0, x = 0, last = null, sec = 'ini';
  const add = (k, xc, y, s0, w, d, o = {}) => {
    const p = { i: plats.length, k, x: xc, y: 0, rel: y, s: s0 + d / 2, w, d, h: k === 'fix' ? 0.9 : 0.55, ax: 0, ay: 0, per: 1, ph: 0, nx: -1, sec, ...o };
    plats.push(p);
    return p;
  };
  const link = (p) => { if (last) last.nx = p; last = p; s = p.s + p.d / 2; x = p.x; return p; };
  // Losa fija a `gap` de lo último, sin alejarse de lado más de lo que da un salto cómodo
  const slab = (xc, gap, w, d, y = 0) => {
    xc = clamp(xc, -P.XM + w / 2, P.XM - w / 2);
    if (last) {
      const lat = Math.sqrt(Math.max(0.09, 2.3 * 2.3 - gap * gap)), lim = last.w / 2 + w / 2 + (gap > 2.4 ? -0.4 : lat) - (last.k === 'lat' ? last.ax : 0);
      xc = clamp(xc, last.x - Math.max(0, lim), last.x + Math.max(0, lim));
    }
    return link(add('fix', xc, y, s + gap, w, d));
  };
  const XC = (w) => Math.max(0, P.XM - w / 2);
  const D = () => clamp((s - 12) / (moon ? 95 : 135), 0, 1);
  const gapN = (d) => rr(1.2, 1.5) + d * 0.7;
  let nextK = '';
  // Losa de descanso al acabar cada tramo: ancha si lo siguiente lo pide
  const rest = (d, gap = gapN(d)) => (nextK === 'lat' || nextK === 'split' ? slab(0, gap, 6, 2.4) : slab(x + rr(-1, 1), gap, lerp(4.5, 3.3, d), rr(2.2, 2.7)));
  // Losa de llegada de los tramos con hueco largo: alineada con `fx` y ancha si lo siguiente lo pide
  const exitAt = (fx, gap, w, d) => (nextK === 'lat' || nextK === 'split' ? link(add('fix', clamp(fx, -0.2, 0.2), 0, s + gap, 5.8, d)) : link(add('fix', clamp(fx + rr(-0.4, 0.4), -XC(w), XC(w)), 0, s + gap, w, d)));
  const S = {
    flat(d) {
      slab(x + rr(-1.6, 1.6) * (0.6 + d), gapN(d), lerp(4.4, 2.8, d) * rr(0.9, 1.1), rr(2.3, 3));
      rest(d);
    },
    zig(d) {
      let sg = x > 0 ? -1 : 1;
      const n = 3, w = lerp(3, 2.2, d);
      for (let i = 0; i < n; i++) { slab(sg * rr(1.2, 1.8), rr(0.5, 0.9), w, 2.2); sg = -sg; }
      rest(d);
    },
    split(d) {
      const e = last, n = 2, w = lerp(2.6, 2.1, d), side = rnd() < 0.5 ? -1 : 1;
      let a = e, b = e, s1 = s;
      for (let i = 0; i < n; i++) {
        const g = rr(1.2, 1.9), dd = rr(2.1, 2.6);
        const pa = add('fix', side * XC(w), 0, s1 + g, w, dd), pb = add('fix', -side * XC(w), 0, s1 + g, w, dd);
        a.nx = pa; if (b !== e) b.nx = pb;
        a = pa; b = pb; s1 += g + dd;
      }
      const o = add('fix', 0, 0, s1 + 1.4, 5.8, 2.5);
      a.nx = o; b.nx = o; last = null; link(o);
    },
    stairs(d) {
      slab(x + rr(-0.8, 0.8), rr(1, 1.3), 3.2, 2.2, 0.35);
      slab(x + rr(-0.8, 0.8), rr(1, 1.3), 3, 2.2, 0.7);
      slab(x + rr(-1.2, 1.2), rr(1.2, 1.6), 3, 2.4, 0.7);
      rest(d, rr(1.8, 2.3));
    },
    lat(d) {
      const n = d > 0.22 && rnd() < 0.75 ? 2 : 1;
      for (let i = 0; i < n; i++) link(add('lat', 0, 0, s + 1.5, 2.6, 2.4, { ax: lerp(1.3, 1.8, d), per: lerp(4.4, 3.2, d), ph: rr(0, TAU) + i * Math.PI }));
      exitAt(0, 1.4, 5.8, 2.5);
    },
    bob(d) {
      const n = 2 + (d > 0.5 && rnd() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) link(add('ver', clamp(x + rr(-1.1, 1.1), -XC(2.5), XC(2.5)), -0.6, s + 1.25, 2.5, 2.3, { ay: 1.5, per: lerp(3.6, 2.8, d), ph: rr(0, TAU) }));
      rest(d, 1.3);
    },
    lift(d) {
      link(add('ver', clamp(x + rr(-0.5, 0.5), -XC(2.5), XC(2.5)), 0, s + 1.2, 2.5, 2.4, { ay: 1.9, per: lerp(4, 3, d), ph: rr(0, TAU) }));
      slab(x + rr(-0.8, 0.8), 1.2, 3.2, 2.6, 1.7);
      slab(x + rr(-1.4, 1.4), rr(1.4, 1.8), 3, 2.6, 1.5);
      rest(d, rr(1.8, 2.3));
    },
    pad(d) {
      link(add('pad', x, -0.05, s + 1.2, 1.7, 1.7));
      slab(x + rr(-0.5, 0.5), 1, 3.4, 2.8, 1.5);
      if (rnd() < 0.6) slab(x + rr(-1.5, 1.5), rr(1.4, 1.8), 3, 2.6, 1.4);
      rest(d, rr(1.8, 2.3));
    },
    padgap(d) {
      link(add('pad', x, -0.05, s + 1.2, 1.7, 1.7));
      exitAt(x, 2.2, 4.2, 3.2);
    },
    fan(d) {
      const w = lerp(2.7, 2.1, d), bx = clamp(x + rr(-0.6, 0.6), -1.2, 1.2), s0 = s + 1.3;
      for (let i = 0; i < 3; i++) link(add('fix', bx, 0, i ? s : s0, w, 2.2, { br: 1 }));
      const n = d < 0.25 ? 1 : 2;
      let sg = rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const fs = s0 + (n === 1 ? 3.3 : i ? 5.1 : 1.5);
        fans.push({ k: 'side', x: bx + sg * (w / 2 + 2), y: 0.8, s: fs, dx: -sg, ds: 0, x0: bx - (w / 2 + 2), x1: bx + (w / 2 + 2), s0: fs - 1, s1: fs + 1, y0: -0.6, y1: 3, str: lerp(2.6, 3.8, d), on: 1.5, off: lerp(1.7, 1.1, d), ph: rr(0, 3) });
        sg = -sg;
      }
      rest(d, 1.3);
    },
    up(d) {
      const L = 6, mid = s + L / 2, fx = x;
      fans.push({ k: 'up', x: fx, y: -1.4, s: mid, dx: 0, ds: 0, x0: fx - 1.6, x1: fx + 1.6, s0: mid - 1.5, s1: mid + 1.5, y0: -9, y1: 2.8, str: 0, on: 1, off: 0, ph: 0 });
      exitAt(fx, L, 4.4, 3);
    },
    tail(d) {
      const L = 3.4, e = s, fx = x;
      fans.push({ k: 'tail', x: fx, y: -1.2, s: e + 0.55, dx: 0, ds: 1, x0: fx - 1.4, x1: fx + 1.4, s0: e - 0.6, s1: e + L + 0.2, y0: -1.6, y1: 3.4, str: 3.2, on: 1, off: 0, ph: 0 });
      exitAt(fx, L, 4.2, 3.2);
    },
    islets(d) {
      const n = 3 + (rnd() < 0.5 ? 1 : 0), w = lerp(2.1, 1.7, d);
      let sg = rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) { slab(x + sg * rr(0.9, 1.6), rr(1.1, 1.6), w, w); if (rnd() < 0.7) sg = -sg; }
      rest(d, rr(1.3, 1.8));
    },
  };
  // Salida: losa grande. Los primeros tramos enseñan cada pieza por orden; luego, al azar y cada vez más difícil.
  link(add('fix', 0, 0, -5.4, 6.6, 8.2));
  const first = ['flat', 'lat', 'pad', 'bob', 'fan', 'up'];
  const pool = ['lat', 'lat', 'lat', 'pad', 'pad', 'fan', 'fan', 'fan', 'up', 'up', 'bob', 'bob', 'tail', 'tail', 'lift', 'lift', 'padgap', 'padgap', 'zig', 'islets', 'split', 'stairs'];
  const order = first.slice();
  while (order.length < 40) { let k; do k = pool[Math.floor(rnd() * pool.length)]; while (k === order[order.length - 1]); order.push(k); }
  // Antes de un tramo que pide entrada ancha, la losa anterior ya lo es (rest mira nextK)
  const f = (v) => 0.5 + (v - 0.5) * MOON.K, fi = (v) => 0.5 + (v - 0.5) / MOON.K, FIN = (moon ? fi(P.TOP) : P.TOP) - 5;   // con gravedad lunar todo se estira hacia delante
  nextK = order[0];
  for (let i = 0; i < order.length && s < FIN; i++) {
    sec = order[i]; nextK = order[i + 1] || '';
    S[sec](D());
  }
  // Orden por borde cercano (la ventana de plataformas activas lo necesita) y enlaces por índice
  const sorted = plats.slice().sort((a, b) => (a.s - a.d / 2) - (b.s - b.d / 2));
  sorted.forEach((p, i) => { p.i = i; });
  for (const p of sorted) p.nx = p.nx && typeof p.nx === 'object' ? p.nx.i : -1;
  fans.sort((a, b) => a.s0 - b.s0);
  if (moon) {
    // Mismo recorrido, estirado hacia delante: las losas miden igual y los huecos crecen
    for (const p of sorted) p.s = f(p.s);
    for (const w of fans) { w.s = f(w.s); w.s0 = f(w.s0); w.s1 = f(w.s1); }
    sorted.sort((a, b) => (a.s - a.d / 2) - (b.s - b.d / 2));
    const at = new Map(sorted.map((p, i) => [p.i, i]));
    for (const p of sorted) p.nx = p.nx >= 0 ? at.get(p.nx) : -1;
    sorted.forEach((p, i) => { p.i = i; });
    s = f(s);
  }
  // La cima: una plataforma grande en lo alto de la torre, a un salto de la última. Quien la pisa, gana.
  let u = sorted[sorted.length - 1]; for (const p of sorted) if (p.s + p.d / 2 > u.s + u.d / 2) u = p;
  const top = { i: sorted.length, k: 'fix', x: 0, y: 0, rel: 0, s: u.s + u.d / 2 + (moon ? 2 : 1.4) + P.CUP / 2, w: P.XM * 2 + 1.2, d: P.CUP, h: 0.9, ax: 0, ay: 0, per: 1, ph: 0, nx: -1, sec: 'cima', top: 1 };
  sorted.push(top); for (const p of sorted) if (p.nx < 0 && p !== top) p.nx = top.i;
  // La escalera sube sin parar: cada plataforma, a la altura que le toca por donde está
  for (const p of sorted) p.y = (p.s < 0 ? 0 : alt(p.s)) + p.rel;
  top.y = alt(P.TOP) + 0.5; { const g0 = top.s - top.d / 2; top.y = Math.min(top.y, u.y + 1.05); top.s0 = g0; }
  for (const w of fans) { const b = alt(w.s); w.y += b; w.y0 += b; w.y1 += b + (moon ? 1.2 : 0); }
  return { seed, plats: sorted, fans, len: top.s, top: top.i, first: 0, moon };
}

// ---------- Partida ----------
// players: [{ id, team, bot: 0 (persona) | 1..3 (nivel) | 9 (perfecto) }]
export const newBrain = () => ({ T: -1, cur: -1, ox: 0, os: 0, wait: 0, tk: 0, stuck: 0, back: 0, aim: 0 });
export function newGame(course, players, opt = {}) {
  const n = course.plats.length, F = () => new Float32Array(n);
  const g = {
    c: course, t: 0, clock: 0, run: false, prac: !!opt.prac, lava: lavaAt(0), nTop: 0, cam: 0, v: 0, col: -P.BACK, gl: P.AHEAD, lo: 0, hi: 0, ev: [],
    st: new Uint8Array(n), stT: new Float32Array(n), px: F(), py: F(), qx: F(), qy: F(),
    rnd: opt.rnd || Math.random, ghost: false,
    K: course.moon ? MOON : P,   // gravedad y saltos de esta partida
  };
  g.W = { px: g.px, py: g.py, qx: g.qx, qy: g.qy, st: g.st, lo: 0, hi: 0, clock: 0, gl: g.gl, ghost: false };
  g.GW = { px: F(), py: F(), qx: F(), qy: F(), st: g.st, lo: 0, hi: 0, clock: 0, gl: g.gl, ghost: true };
  g.gp = {};
  for (let i = 0; i < n; i++) { const p = course.plats[i]; g.px[i] = g.qx[i] = platX(p, 0); g.py[i] = g.qy[i] = platY(p, 0); }
  const m = players.length;
  g.pl = players.map((q, i) => ({
    id: q.id, team: q.team ?? i, lv: q.bot || 0, x: (i - (m - 1) / 2) * 1.6, y: 0, s: 0.3, vx: 0, vy: 0, vs: 0, wx: 0, ws: 0,
    on: 0, coy: 0, buf: 0, ix: 0, is: 0, stun: 0, imm: 0, cae: false, face: 0, alive: true, outT: 0, bnc: -1, stomps: 0, fan: 0, vidas: opt.vidas ?? P.VIDAS, caidas: 0,
    bot: q.bot ? newBrain() : null, top: false, topT: 0,
  }));
  window1(g);
  return g;
}
function window1(g) {
  const PL = g.c.plats;
  while (g.lo < PL.length && g.st[g.lo] === 3) g.lo++;
  while (g.hi < PL.length && PL[g.hi].s - PL[g.hi].d / 2 < g.cam + 30) g.hi++;
  g.W.lo = g.lo; g.W.hi = g.hi; g.W.clock = g.clock; g.W.gl = g.gl;
}
const solidAt = (W, i) => W.st[i] < 2;

function bounceOn(g, r, i, W) {
  r.vy = g.K.BOUNCE; r.on = -1; r.coy = 9; r.bnc = i;
  if (!W.ghost) g.ev.push({ k: 'bounce', id: r.id, i });
}
// Mueve a un jugador un paso (vale también para el «fantasma» con el que los bots prueban un salto antes de darlo).
function move(g, r, dt, W) {
  const c = g.c, PL = c.plats, gh = W.ghost;
  if (r.stun > 0) r.stun = Math.max(0, r.stun - dt);
  if (r.imm > 0) r.imm = Math.max(0, r.imm - dt);
  if (r.buf > 0) r.buf -= dt;
  if (r.on < 0) r.coy += dt;
  if (r.cae && r.on < 0) r.buf = 0;
  const stunned = r.stun > 0 || r.cae;   // aturdido, o cayendo de vuelta tras perder una vida: no manda sobre él hasta que pisa la baldosa
  let ix = stunned ? 0 : r.ix, is = stunned ? 0 : r.is;
  const m = Math.hypot(ix, is);
  if (m > 1) { ix /= m; is /= m; }
  if (m > 0.2) r.face = Math.atan2(ix, is);
  const tvx = ix * P.RUN;
  let tvs = is * P.RUN;
  // Límite delantero suave: andando no se adelanta a la cámara
  if (r.on >= 0 && tvs > 0) { const dd = W.gl - r.s; tvs = Math.min(tvs, dd <= 0 ? 0 : dd >= 0.8 ? P.RUN : g.v + (P.RUN - g.v) * (dd / 0.8)); }
  const acc = (r.on >= 0 ? P.ACC : P.AIRACC) * dt, dvx = tvx - r.vx, dvs = tvs - r.vs, dv = Math.hypot(dvx, dvs);
  if (dv <= acc) { r.vx = tvx; r.vs = tvs; } else { r.vx += (dvx / dv) * acc; r.vs += (dvs / dv) * acc; }
  // Viento de los ventiladores
  let wxT = 0, wsT = 0, lift = 0;
  r.fan = 0;
  for (const f of c.fans) {
    if (r.s < f.s0) break;
    if (r.s > f.s1 || r.x < f.x0 || r.x > f.x1 || r.y < f.y0 || r.y > f.y1 || f.s < g.col || !fanOn(f, W.clock)) continue;
    r.fan = f.k === 'side' ? 2 : 1;
    if (f.k === 'up') { if (!r.cae) lift = Math.max(lift, clamp((f.y1 - r.y) / 0.7, 0, 1)); }
    else if (!stunned) { wxT += f.dx * f.str; wsT += f.ds * f.str; }
  }
  const wr = P.WRATE * dt;
  r.wx += clamp(wxT - r.wx, -wr, wr); r.ws += clamp(wsT - r.ws, -wr, wr);
  // Salto (con margen: un pelín después de salir del borde y un pelín antes de tocar suelo)
  if (r.buf > 0 && !stunned && (r.on >= 0 || r.coy < P.COYOTE) && r.s <= W.gl + 0.4) {
    r.vy = g.K.JUMP; r.on = -1; r.coy = 9; r.buf = 0;
    if (!gh) g.ev.push({ k: 'jump', id: r.id });
  }
  const y0 = r.y;
  if (r.on >= 0) { r.x += W.px[r.on] - W.qx[r.on]; r.y = W.py[r.on]; r.vy = 0; }
  else {
    if (lift > 0) { const v0 = r.vy; r.vy += (g.K.G + P.LIFT) * lift * dt; const lv = g.K.LIFTV; if (r.vy > lv) r.vy = Math.max(lv, v0); }
    r.vy = Math.max(-22, r.vy - g.K.G * dt);
    r.y += r.vy * dt;
  }
  r.x += (r.vx + r.wx) * dt; r.s += (r.vs + r.ws) * dt;
  // Apoyo
  if (r.on >= 0) {
    const p = PL[r.on];
    if (!solidAt(W, r.on) || Math.abs(r.x - W.px[r.on]) > p.w / 2 + P.FOOT || Math.abs(r.s - p.s) > p.d / 2 + P.FOOT) {
      let nw = -1;
      for (let i = W.lo; i < W.hi; i++) {
        if (i === r.on || !solidAt(W, i)) continue;
        const q = PL[i];
        if (Math.abs(r.s - q.s) <= q.d / 2 + P.FOOT && Math.abs(r.x - W.px[i]) <= q.w / 2 + P.FOOT && Math.abs(W.py[i] - r.y) <= P.STEP) { nw = i; break; }
      }
      if (nw >= 0) { r.on = nw; r.y = W.py[nw]; if (PL[nw].k === 'pad') bounceOn(g, r, nw, W); }
      else { r.on = -1; r.coy = 0; r.vy = 0; }
    }
  } else {
    for (let i = W.lo; i < W.hi; i++) {
      if (!solidAt(W, i)) continue;
      const p = PL[i], ds = Math.abs(r.s - p.s);
      if (ds > p.d / 2 + P.R + 0.01) continue;
      const dx = Math.abs(r.x - W.px[i]), top = W.py[i], tq = W.qy[i];
      if (dx > p.w / 2 + P.R + 0.01) continue;
      const inF = dx <= p.w / 2 + P.FOOT && ds <= p.d / 2 + P.FOOT;
      // Cae encima (o le falta un escalón pequeño para subirse)
      if (inF && r.vy <= (top - tq) / dt + 0.01 && r.y <= top && (y0 >= tq - 0.05 || (r.y >= top - P.STEP && r.vy <= 3))) {
        r.y = top; r.vy = 0; r.coy = 0;
        if (p.k === 'pad') bounceOn(g, r, i, W);
        else { r.on = i; if (!gh) g.ev.push({ k: 'land', id: r.id, i }); }
        break;
      }
      // Choque de lado con el cuerpo de la plataforma
      if (r.y < top - P.STEP && r.y + P.BODY > top - p.h) {
        const ox = p.w / 2 + P.R - dx, os = p.d / 2 + P.R - ds;
        if (ox > 0.6 && os > 0.6) { if (r.vy > 0) r.vy = 0; }
        else if (ox > 0 && os > 0) {
          if (ox < os) { const sg = r.x >= W.px[i] ? 1 : -1; r.x += sg * ox; if (r.vx * sg < 0) r.vx = 0; }
          else { const sg = r.s >= p.s ? 1 : -1; r.s += sg * os; if (r.vs * sg < 0) r.vs = 0; }
        }
      }
    }
  }
  if (r.cae && r.on >= 0) r.cae = false;
  if (r.y <= g.lava + 0.15) r.dead = true;
}

function respawn(g, r) {
  const PL = g.c.plats;
  let best = -1, bd = 1e9;
  for (let i = g.lo; i < g.hi; i++) {
    const p = PL[i];
    if (p.k !== 'fix' || g.st[i] || p.s > g.gl) continue;
    const d = Math.hypot(p.x - r.x, p.s - r.s);
    if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) best = g.lo;
  const p = PL[best];
  Object.assign(r, { x: p.x, y: p.y, s: p.s, vx: 0, vy: 0, vs: 0, wx: 0, ws: 0, on: best, coy: 0, buf: 0, stun: 0, cae: false, dead: false });
  g.ev.push({ k: 'respawn', id: r.id });
}

// Le queda una vida: vuelve a caer sobre una losa fija a la que la lava todavía tarda en llegar
function revive(g, r) {
  const PL = g.c.plats, s0 = g.col + P.SAFE; let best = null, bd = 1e9;
  for (let i = g.lo; i < g.hi; i++) { const p = PL[i], d = Math.abs(p.s - Math.max(r.s, s0)); if (p.k === 'fix' && !g.st[i] && !p.top && p.s - p.d / 2 > s0 - 2 && p.s <= g.gl + 1 && d < bd) { bd = d; best = p; } }
  if (!best) { respawn(g, r); best = PL[r.on]; }
  Object.assign(r, { x: best.x, s: best.s, y: best.y + 2.4, vx: 0, vy: 0, vs: 0, wx: 0, ws: 0, on: -1, coy: 9, buf: 0, stun: 0, imm: P.CALM, bnc: -1, cae: true, dead: false });
  if (r.bot) r.bot = newBrain();
}
export function step(g, dt = P.H) {
  const PL = g.c.plats;
  g.clock += dt;
  if (g.run) { g.t += dt; g.cam = camAt(g.t); g.v = camV(g.t); } else g.v = 0;
  g.col = g.cam - P.BACK; g.gl = g.cam + P.AHEAD; g.lava = lavaAt(g.cam);
  window1(g);
  for (let i = g.lo; i < g.hi; i++) {
    const p = PL[i];
    g.qx[i] = g.px[i]; g.qy[i] = g.py[i];
    if (p.k === 'lat') g.px[i] = platX(p, g.clock); else if (p.k === 'ver') g.py[i] = platY(p, g.clock);
    if (!g.run || g.prac || p.top) continue;
    // La lava la toca: tiembla, se pone al rojo y se hunde
    if (g.st[i] === 0) { if (p.s + p.d / 2 < g.col + 0.8) { g.st[i] = 1; g.stT[i] = P.SHAKE; g.ev.push({ k: 'shake', i }); } }
    else if (g.st[i] === 1) { if ((g.stT[i] -= dt) <= 0) { g.st[i] = 2; g.stT[i] = 0; g.ev.push({ k: 'fall', i }); } }
    else if (g.st[i] === 2) { g.stT[i] += dt; if (g.stT[i] > 1.3) g.st[i] = 3; }
  }
  for (const r of g.pl) {
    if (!r.alive) continue;
    // Arriba del todo ya está a salvo: se va a su sitio en la cima y celebra
    if (r.top) { const t = PL[g.c.top]; goTo(r, (r.slot % 2 ? 1 : -1) * (0.75 + (r.slot >> 1) * 1.5), t.s + 0.6, 2); r.buf = 0; } else if (r.bot) botThink(g, r, dt);
    r.dead = false;
    move(g, r, dt, g.W);
    if (r.dead) {
      if (g.prac || !g.run) respawn(g, r);
      else if (r.top) respawn(g, r);
      else if (--r.vidas > 0) { const x = r.x, s = r.s; r.caidas++; revive(g, r); g.ev.push({ k: 'vida', id: r.id, x, s }); }
      else { r.alive = false; r.outT = g.t; g.ev.push({ k: 'out', id: r.id, x: r.x, s: r.s }); }
    }
  }
  if (g.run && !g.prac) for (const r of g.pl) if (r.alive && !r.top && r.on === g.c.top && r.s > PL[g.c.top].s - P.CUP / 2 + 0.3) { r.top = true; r.topT = g.t; r.slot = g.nTop++; r.stun = 0; g.ev.push({ k: 'top', id: r.id }); }
  // Pisotones: quien cae sobre la cabeza de otro que está en el suelo lo aturde y rebota
  for (const a of g.pl) {
    if (!a.alive || a.top || a.on >= 0 || a.vy > -0.5) continue;
    for (const b of g.pl) {
      if (b === a || !b.alive || b.top || b.on < 0 || b.imm > 0 || b.team === a.team) continue;
      if (Math.hypot(a.x - b.x, a.s - b.s) > P.STOMP_R || a.y > b.y + P.HEAD + 0.1 || a.y < b.y + 0.35) continue;
      b.stun = P.STUN; b.imm = P.STUN + P.IMMUNE; b.vx = b.vs = 0; b.buf = 0;
      a.vy = g.K.STOMPV; a.y = b.y + P.HEAD; a.coy = 9; a.stomps++;
      g.ev.push({ k: 'stomp', id: a.id, to: b.id });
      break;
    }
  }
  // En el suelo no os atravesáis (al aturdido no se le mueve)
  for (let i = 0; i < g.pl.length; i++) for (let j = i + 1; j < g.pl.length; j++) {
    const a = g.pl[i], b = g.pl[j];
    if (!a.alive || !b.alive || a.on < 0 || b.on < 0 || Math.abs(a.y - b.y) > 0.4) continue;
    const dx = b.x - a.x, ds = b.s - a.s, d = Math.hypot(dx, ds);
    if (d >= P.R * 2 || d < 1e-4) continue;
    const o = P.R * 2 - d, ka = a.stun > 0 ? 0 : b.stun > 0 ? 1 : 0.5, kb = b.stun > 0 ? 0 : a.stun > 0 ? 1 : 0.5;
    a.x -= (dx / d) * o * ka; a.s -= (ds / d) * o * ka; b.x += (dx / d) * o * kb; b.s += (ds / d) * o * kb;
  }
}

// ---------- Bots ----------
// Miran la plataforma siguiente del recorrido, se colocan en el borde y prueban el salto con un «fantasma» antes de darlo.
// Nivel 9 = perfecto (para las pruebas). Los niveles 1 a 6 tardan en reaccionar, apuntan peor y a veces se precipitan.
const LV = {
  9: { react: [0, 0], aim: 0, need: 0.3, rush: 0, gain: 3, stomp: 0, slip: 0 },
  3: { react: [0.05, 0.18], aim: 0.14, need: 0.2, rush: 0.05, gain: 3, stomp: 0.12, slip: 0.05 },
  2: { react: [0.12, 0.35], aim: 0.25, need: 0.1, rush: 0.14, gain: 2.6, stomp: 0.07, slip: 0.1 },
  1: { react: [0.25, 0.6], aim: 0.36, need: 0.03, rush: 0.3, gain: 2.2, stomp: 0.03, slip: 0.15 },
  4: { react: [0.02, 0.12], aim: 0.1, need: 0.24, rush: 0.02, gain: 3, stomp: 0.2, slip: 0.018 },
  5: { react: [0.35, 0.8], aim: 0.42, need: 0.02, rush: 0.4, gain: 2, stomp: 0, slip: 0.24 },
  6: { react: [0.45, 1], aim: 0.5, need: 0, rush: 0.55, gain: 1.9, stomp: 0, slip: 0.32 },
};
// Nivel de cada bot según la dificultad elegida: 0 fácil, 1 normal, 2 difícil
export const LVS = [[5, 6, 5, 6], [2, 3, 1, 2], [4, 3, 4, 3]];
function gaussR(rnd) { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd()); }
function goTo(r, tx, ts, gain) {
  r.ix = clamp((tx - r.x) * gain, -1, 1); r.is = clamp((ts - r.s) * gain, -1, 1);
  if (Math.abs(tx - r.x) < 0.05) r.ix = 0;
  if (Math.abs(ts - r.s) < 0.05) r.is = 0;
}
function aimAt(g, r, T, W, noise) {
  const mx = Math.max(0, T.w / 2 - 0.55), ms = Math.max(0, T.d / 2 - 0.55);
  let ox = clamp(r.x - W.px[T.i], -mx, mx) * 0.85, os = clamp(Math.min(0, -T.d / 2 + 1.05), -ms, ms);
  if (noise) { ox += gaussR(g.rnd) * noise; os += gaussR(g.rnd) * noise; }
  return [ox, os];
}
// Prueba el salto: devuelve si cae en la plataforma elegida (o en la que sigue a un trampolín) y con cuánto margen.
function ghostJump(g, r, T, ox, os) {
  const G = g.GW, PL = g.c.plats, q = g.gp;
  Object.assign(q, { x: r.x, y: r.y, s: r.s, vx: r.vx, vy: r.vy, vs: r.vs, wx: r.wx, ws: r.ws, on: r.on, coy: r.coy, buf: P.BUFFER, stun: 0, imm: 0, ix: r.ix, is: r.is, face: 0, dead: false, bnc: -1, fan: 0 });
  let tgt = T, tox = ox, tos = os;
  const fin = T.k === 'pad' && T.nx >= 0 ? T.nx : T.i;
  G.lo = Math.max(g.lo, Math.min(r.on < 0 ? T.i : r.on, T.i) - 3); G.hi = Math.min(g.hi, Math.max(r.on, fin) + 4);
  G.clock = g.clock; G.gl = g.gl;
  for (let i = G.lo; i < G.hi; i++) { G.px[i] = g.px[i]; G.py[i] = g.py[i]; }
  for (let n = 0, m = g.c.moon ? 260 : 120; n < m; n++) {
    G.clock += P.H;
    for (let i = G.lo; i < G.hi; i++) { const p = PL[i]; G.qx[i] = G.px[i]; G.qy[i] = G.py[i]; if (p.k === 'lat') G.px[i] = platX(p, G.clock); else if (p.k === 'ver') G.py[i] = platY(p, G.clock); }
    goTo(q, G.px[tgt.i] + tox, tgt.s + tos, 3);
    move(g, q, P.H, G);
    if (q.dead) return { ok: false, m: -1 };
    if (q.bnc >= 0) { const b = PL[q.bnc]; q.bnc = -1; if (b.nx >= 0) { tgt = PL[b.nx]; [tox, tos] = aimAt(g, q, tgt, G, 0); } }
    if (q.on >= 0 && n > 0) {
      const p = PL[q.on];
      return { ok: q.on === fin, m: Math.min(p.w / 2 - Math.abs(q.x - G.px[q.on]), p.d / 2 - Math.abs(q.s - p.s)), on: q.on, x: q.x, s: q.s };
    }
  }
  return { ok: false, m: -1 };
}
function botThink(g, r, dt) {
  const b = r.bot, PL = g.c.plats, W = g.W, L = LV[r.lv] || LV[2];
  if (r.bnc >= 0) {           // acaba de rebotar en un trampolín: a por la siguiente
    const pd = PL[r.bnc]; r.bnc = -1;
    if (pd.nx >= 0) { b.T = pd.nx; [b.ox, b.os] = aimAt(g, r, PL[pd.nx], W, L.aim * 0.5); }
  }
  if (r.on < 0) {
    if (b.T >= 0) goTo(r, W.px[b.T] + b.ox, PL[b.T].s + b.os, L.gain); else r.ix = r.is = 0;
    return;
  }
  const cur = PL[r.on];
  if (b.cur !== r.on) { b.cur = r.on; b.T = -1; b.mean = undefined; b.occ = 0; b.wait = L.react[0] + g.rnd() * (L.react[1] - L.react[0]); b.stuck = 0; b.back = 0; }
  if (cur.nx < 0) { r.ix = r.is = 0; return; }
  const T = PL[cur.nx];
  if (b.T !== T.i) { b.T = T.i; [b.ox, b.os] = aimAt(g, r, T, W, L.aim); }
  if (b.wait > 0) b.wait -= dt;
  const ax = W.px[T.i] + b.ox, as = T.s + b.os, cx = W.px[cur.i];
  // ¿Está pegada y a la misma altura? Entonces se pasa andando
  if (T.s - T.d / 2 - (cur.s + cur.d / 2) < 0.3 && Math.abs(W.py[T.i] - r.y) < P.STEP && T.k !== 'pad' && Math.abs(W.px[T.i] - cx) < (T.w + cur.w) / 2 - 0.4) {
    goTo(r, ax, as, L.gain);
    return;
  }
  // Punto de salida: el más cercano al objetivo dentro de la plataforma en la que está
  let lx = clamp(ax, cx - cur.w / 2 + 0.12, cx + cur.w / 2 - 0.12), ls = clamp(as, cur.s - cur.d / 2 + 0.12, cur.s + cur.d / 2 - 0.12);
  if (b.back > 0) {           // coge carrerilla
    b.back -= dt;
    const d = Math.hypot(ax - lx, as - ls) || 1;
    lx = clamp(lx - ((ax - lx) / d) * 1.4, cx - cur.w / 2 + 0.2, cx + cur.w / 2 - 0.2); ls = clamp(ls - ((as - ls) / d) * 1.4, cur.s - cur.d / 2 + 0.2, cur.s + cur.d / 2 - 0.2);
    goTo(r, lx, ls, L.gain);
    return;
  }
  goTo(r, lx, ls, L.gain);
  const dL = Math.hypot(lx - r.x, ls - r.s);
  if (dL > 0.7 || b.wait > 0 || r.s > g.gl + 0.3 || r.stun > 0) return;
  b.tk ^= 1;
  if (b.tk && r.lv !== 9) return;
  const res = ghostJump(g, r, T, b.ox, b.os);
  const need = Math.min(L.need, Math.min(T.w, T.d) / 2 - 0.3);
  if (res.ok && res.m >= need) {
    // ¿Hay alguien justo donde va a caer? Los bots solo pisan a un rival a propósito de vez en cuando
    let occ = null;
    for (const o of g.pl) if (o !== r && o.alive && (o.on >= 0 ? Math.hypot(o.x - res.x, o.s - res.s) < 0.95 : Math.hypot(o.x + o.vx * 0.3 - res.x, o.s + o.vs * 0.3 - res.s) < 1.5)) { occ = o; break; }
    if (occ && g.st[cur.i] !== 1) {
      if (b.mean === undefined) b.mean = occ.on >= 0 && occ.team !== r.team && occ.imm <= 0 && g.rnd() < L.stomp;
      if (!b.mean) { b.occ = (b.occ || 0) + 1; if (b.occ > 8) { b.occ = 0; b.ox = clamp(b.ox + (g.rnd() < 0.5 ? -1 : 1) * 0.9, -Math.max(0, T.w / 2 - 0.45), Math.max(0, T.w / 2 - 0.45)); } return; }
    }
    r.buf = P.BUFFER; b.stuck = 0; b.mean = undefined;
    if (L.slip && g.rnd() < L.slip) { b.ox += gaussR(g.rnd) * 0.9; b.os += gaussR(g.rnd) * 0.9; }
    return;
  }
  // No sale: espera (plataformas que se mueven), prueba con carrerilla o, si es de los torpes, se precipita
  b.stuck += dt * 2;
  if (dL < 0.15 && b.stuck > 0.5 && T.k === 'fix' && cur.k === 'fix' && !(b.stuck > 4)) { b.back = 0.45; b.stuck = 0.2; [b.ox, b.os] = aimAt(g, r, T, W, L.aim); return; }
  if (L.rush && (g.rnd() < L.rush * dt * 2 || (g.st[cur.i] === 1 && g.rnd() < 0.2))) { r.buf = P.BUFFER; b.stuck = 0; }
}

export const aliveN = (g) => g.pl.filter((r) => r.alive).length;
export const decided = (g) => g.pl.every((r) => !r.alive || r.top);
