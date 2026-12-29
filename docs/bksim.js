// Mates Salvajes: la física del partido, sin dibujo. Pasos fijos de 1/60. La pista va de x = -W a W y de z = Z0 (fondo,
// donde está la canasta) a Z1 (el lado de la cámara). El juego llama a press y release por cada botón; los bots también.
export const P = {
  H: 1 / 60, T: 75, W: 7.4, Z0: 1.0, Z1: 10.8,      // pista
  HZ: 1.7, HY: 3.0, RR: 0.62, ARC: 6.1,             // canasta: fondo, altura, radio del aro y línea de triple
  V: 5.3, SLOW: 0.88, CHG: 0.42,                    // carrera; con la pelota, un 12 % menos; cargando el tiro, menos de la mitad
  LV: 9.6, LT: 0.34, LJ: 4.6, CD: 0.72,             // salto para robar: velocidad, duración, brinco y descanso
  STUN: 0.6, SAFE: 1.2, HOLD: 8, WARN: 3,           // aturdido, protegido tras un robo, segundos con la pelota y aviso
  G: 22, BG: 16, BR: 0.3,                           // gravedad de los animales y de la pelota, y radio de la pelota
  PADV: 9.4, PADR: 0.8, DUNK: 1.8, FLY: 7.6,      // trampolín y distancias de mate
  MOVE: 37.5, MA: 2.3, MW: 0.95, GOLD: 25,          // cuándo empieza a moverse la canasta, cuánto y con qué ritmo; cuándo sale la dorada
  CX: 0, CZ: 7.2,                                   // el cañón de pelotas
};
export const PADS = [[-5.1, 5.6], [5.1, 5.6]];
// Barra de tiro: sube y baja (BP segundos cada ida y vuelta). La zona verde está en BC y es más estrecha cuanto más lejos.
export const BP = 1.3, BC = 0.72, BN = 0.12;
export const barAt = (t) => { const k = (((t / BP) % 1) + 1) % 1; return k < 0.5 ? k * 2 : 2 - k * 2; };
export const greenHalf = (d) => 0.17 - 0.085 * Math.max(0, Math.min(1, (d - 1.5) / 6));
export const judge = (pos, half) => { const e = Math.abs(pos - BC); return e <= half ? 2 : e <= half + BN ? 1 : 0; };   // 2 dentro, 1 casi, 0 fuera

const cl = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

export function hoopX(g, ahead = 0) {
  if (g.mv < 0) return 0;
  const t = g.mv + ahead;
  return t <= 0 ? 0 : P.MA * Math.min(1, t / 2.5) * Math.sin(P.MW * t);
}
export const hoopD = (g, p) => Math.hypot(p.x - hoopX(g), p.z - P.HZ);

export function newGame(players, opt = {}) {
  const n = players.length;
  const g = {
    t: 0, clk: 0, fever: !!opt.fever, run: false, prac: false, over: false, mv: -1, ev: [], rnd: rng(opt.seed || 1 + Math.floor(Math.random() * 1e9)),
    pl: players.map((p, i) => ({
      id: p.id, team: p.team, bot: p.bot || 0, i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: Math.PI, ix: 0, iz: 0,
      stun: 0, safe: 0, lg: 0, lx: 0, lz: 0, cd: 0, rv: 0, np: 0, b: -1, ht: 0, ch: -1, dk: null, pad: false, padT: 0,
      pts: 0, dunks: 0, threes: 0, steals: 0, blocks: 0, plan: '', th: 0, re: -1, wx: 0, wz: 0, cr: 0, cq: 0,
    })),
    balls: [0, 1].map((i) => ({ i, on: false, gold: false, st: 0, x: 0, y: 1, z: P.CZ, vx: 0, vy: 0, vz: 0, own: -1, t: 0, T: 1, pts: 2, res: 0, rat: false, idle: 0, to: -1, wait: 0 })),
  };
  place(g);
  g.n = n;
  return g;
}
// Cada uno en su sitio, en abanico alrededor del cañón
export function place(g) {
  const n = g.pl.length;
  g.pl.forEach((p, i) => {
    const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2;
    Object.assign(p, { x: a * 4.6, z: P.CZ + 1.1 + (1 - Math.abs(a)) * 1.6, y: 0, vx: 0, vy: 0, vz: 0, face: Math.PI, stun: 0, safe: 0, lg: 0, cd: 0, rv: 0, np: 0, b: -1, ht: 0, ch: -1, dk: null, pad: false, plan: '', th: 0, re: -1 });
  });
  for (const b of g.balls) { b.on = false; b.st = 0; b.own = -1; b.wait = 0; }
}
// Nivel de cada bot según la dificultad elegida (0 fácil, 1 normal, 2 difícil). Por debajo de 0 son lentos, fallan y se lo piensan más.
export const LVS = [[-3.8, -2.8, -3.4, -2.4], [1, 2, 1.4, 1.8], [3.8, 4.8, 4.4, 4]];
export const LV_AWAY = 1.6;   // el que se queda jugando por alguien que se ha desconectado
// Un móvil se cae y juega el bot (lv distinto de 0), o vuelve y suelta el mando el bot (lv 0)
export function setBot(g, id, lv) {
  const p = g.pl.find((o) => o.id === id);
  if (!p || p.bot === lv) return;
  Object.assign(p, { bot: lv, ix: 0, iz: 0, plan: '', th: 0.4, re: -1, cr: 0, cq: 0 });
  if (p.ch >= 0) p.ch = -1;   // el tiro que estuviera cargando el otro se cancela
}
// Con la «Fiebre del oro» (g.fever) todas las pelotas son doradas y las dos están en juego desde el principio
export function spawn(g, i, gold = false) {
  if (g.fever) gold = true;
  const b = g.balls[i], a = g.rnd() * 6.28, v = 1 + g.rnd() * 1.6;
  Object.assign(b, { on: true, gold, st: 1, own: -1, x: P.CX, y: 0.4, z: P.CZ, vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.8, vy: 10.2 + g.rnd() * 1.2, idle: 0, wait: 0, to: -1 });
  g.ev.push({ k: 'spawn', b: i, gold });
}
const drop = (g, p, vx, vy, vz, np) => {
  const b = g.balls[p.b];
  if (!b) return;
  Object.assign(b, { st: 1, own: -1, x: p.x, y: p.y + 1.2, z: p.z, vx, vy, vz, idle: 0 });
  p.b = -1; p.ch = -1; p.ht = 0; p.np = np;
};
const grab = (g, p, b, how) => {
  b.st = 2; b.own = p.i; b.to = -1; p.b = b.i; p.ht = 0; p.ch = -1; p.plan = ''; p.re = -1;
  g.ev.push({ k: how, id: p.id, b: b.i });
};
export function canDunk(g, p) {
  if (p.b < 0 || p.dk || p.stun > 0) return false;
  const d = hoopD(g, p);
  return p.pad && p.y > 0.25 ? d < P.FLY : d < P.DUNK;
}

// ---------- Botón ----------
export function press(g, p) {
  if (g.over || p.stun > 0 || p.dk) return;
  if (p.bot) g.ded?.(p.id, p.b >= 0 ? 1 : 2);   // (la explicación, demo.js)
  if (p.b >= 0) {
    if (canDunk(g, p)) {
      const fly = p.pad && p.y > 0.25, d = hoopD(g, p);
      p.dk = { t: 0, T: fly ? 0.42 + d * 0.045 : 0.4, x0: p.x, y0: p.y, z0: p.z, fly, hang: -1 };
      p.ch = -1; p.lg = 0;
      g.balls[p.b].st = 6;
      g.ev.push({ k: 'dunk0', id: p.id, fly });
    } else if (p.ch < 0) { p.ch = 0; g.ev.push({ k: 'charge', id: p.id }); }
    return;
  }
  if (p.cd > 0) return;
  // Sin pelota: salto hacia delante. Si hay un rival con pelota (o una suelta) más o menos en esa dirección, se corrige el rumbo
  let dx = p.ix, dz = p.iz;
  if (Math.hypot(dx, dz) < 0.3) { dx = Math.sin(p.face); dz = Math.cos(p.face); }
  const m = Math.hypot(dx, dz) || 1; dx /= m; dz /= m;
  let best = 0, bx = dx, bz = dz;
  const aim = (x, z, w) => {
    const ex = x - p.x, ez = z - p.z, d = Math.hypot(ex, ez);
    if (d > 3.7 || d < 0.05) return;
    const c = (ex * dx + ez * dz) / d;
    if (c < 0.42 && d > 1.5) return;
    const s = w * (1.6 + c - d * 0.3);
    if (s > best) { best = s; bx = ex / d; bz = ez / d; }
  };
  for (const o of g.pl) if (o !== p && o.b >= 0 && o.team !== p.team && !o.dk) aim(o.x + o.vx * 0.12, o.z + o.vz * 0.12, 1.4);
  for (const b of g.balls) if (b.on && b.st === 1) aim(b.x + b.vx * 0.12, b.z + b.vz * 0.12, 1);
  p.lx = bx; p.lz = bz; p.lg = P.LT; p.cd = P.CD; p.face = Math.atan2(bx, bz);
  if (p.y <= 0.01) p.vy = P.LJ;
  g.ev.push({ k: 'lunge', id: p.id });
}
// res: 2 dentro, 1 casi, 0 fuera; null = el móvil no sabía que tenía la pelota (se cancela)
export function release(g, p, res) {
  if (p.bot) g.ded?.(p.id, 0);
  if (p.ch < 0 || p.b < 0 || p.dk) { p.ch = -1; return; }
  p.ch = -1;
  if (res === null || res === undefined) return;
  shoot(g, p, res);
}
export function mateFor(g, p) {
  let best = null, bs = -9;
  for (const o of g.pl) {
    if (o === p || o.team !== p.team || o.b >= 0 || o.dk) continue;
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1, c = (dx * Math.sin(p.face) + dz * Math.cos(p.face)) / d, s = c * 2 - d * 0.08;
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// Botón PASA (por parejas): se la da al compañero, aunque estuviera apuntando
export function passBtn(g, p) {
  if (p.b < 0 || p.dk || p.stun > 0) return;
  const to = mateFor(g, p);
  if (to) { p.ch = -1; pass(g, p, to); }
}
function pass(g, p, o) {
  const b = g.balls[p.b];
  p.b = -1; p.ht = 0; p.np = 0.3; p.plan = '';
  Object.assign(b, { st: 5, own: p.i, to: o.i, x: p.x, y: p.y + 1.25, z: p.z, t: 0 });
  p.face = Math.atan2(o.x - p.x, o.z - p.z);
  g.ev.push({ k: 'pass', id: p.id, to: o.id });
}
function shoot(g, p, res) {
  const b = g.balls[p.b], d = hoopD(g, p), T = 0.56 + d * 0.055, three = d > P.ARC;
  p.b = -1; p.ht = 0; p.np = 0.45; p.plan = '';
  const hx = hoopX(g, T);
  p.face = Math.atan2(hx - p.x, P.HZ - p.z);
  let tx = hx, tz = P.HZ, ty = P.HY, ok = res === 2;
  if (res === 1) { const a = g.rnd() * 6.28; tx += Math.cos(a) * P.RR; tz += Math.sin(a) * P.RR * 0.8; ty += 0.12; ok = g.rnd() < 0.45; }
  if (res === 0) { const sd = g.rnd() < 0.5 ? -1 : 1; tx += sd * (0.75 + g.rnd() * 0.6); tz += (g.rnd() - 0.35) * 0.9; ty += 0.15; }
  const x0 = p.x + Math.sin(p.face) * 0.3, y0 = p.y + 1.85, z0 = p.z + Math.cos(p.face) * 0.3;
  Object.assign(b, { st: 3, own: p.i, x: x0, y: y0, z: z0, x0, y0, z0, t: 0, T, tx, tz, vy: (ty - y0 + 0.5 * P.BG * T * T) / T, ty, res, ok, rat: false, pts: (three ? 3 : 2) * (b.gold ? 2 : 1), three });
  if (p.y <= 0.01) p.vy = 3.4;
  g.ev.push({ k: 'shot', id: p.id, res, three });
}
function score(g, p, b, how) {
  const n = how === 'fly' ? 3 : how === 'dunk' ? 2 : b.pts / (b.gold ? 2 : 1), pts = n * (b.gold ? 2 : 1);
  if (!g.prac) { p.pts += pts; if (how === 'dunk' || how === 'fly') p.dunks++; if (how === 'three') p.threes++; }
  g.ev.push({ k: 'score', id: p.id, pts, how, gold: b.gold, b: b.i });
  Object.assign(b, { st: 4, t: 0, own: p.i });
}
function loose(b, vx, vy, vz) { b.st = 1; b.own = -1; b.to = -1; b.vx = vx; b.vy = vy; b.vz = vz; b.idle = 0; }

// ---------- Un paso ----------
export function step(g, dt = P.H) {
  g.clk += dt;
  if (g.run) {
    const was = g.t;
    g.t = Math.min(P.T, g.t + dt);
    if (was < P.MOVE && g.t >= P.MOVE) { g.mv = 0; g.ev.push({ k: 'move' }); }
    if (g.fever && was < 1.5 && g.t >= 1.5) spawn(g, 1);
    if (!g.fever && was < P.T - P.GOLD && g.t >= P.T - P.GOLD) spawn(g, 1, true);
    if (g.t >= P.T && !g.over) { g.over = true; for (const p of g.pl) { p.ch = -1; p.ix = p.iz = 0; } g.ev.push({ k: 'time' }); }
  }
  if (g.mv >= 0 && !g.stop) g.mv += dt;
  const active = (g.run || g.prac) && !g.over;
  for (const p of g.pl) {
    if (p.bot && active) think(g, p, dt);
    move(g, p, dt);
  }
  // Los cuerpos no se atraviesan
  for (let i = 0; i < g.pl.length; i++) for (let j = i + 1; j < g.pl.length; j++) {
    const a = g.pl[i], c = g.pl[j];
    if (a.dk || c.dk || Math.abs(a.y - c.y) > 1) continue;
    const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || 0.01;
    if (d < 0.86) { const k = (0.86 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; c.x += dx * k; c.z += dz * k; }
  }
  for (const b of g.balls) if (b.on) ball(g, b, dt, active);
}

function move(g, p, dt) {
  p.stun = Math.max(0, p.stun - dt); p.safe = Math.max(0, p.safe - dt); p.cd = Math.max(0, p.cd - dt); p.rv = Math.max(0, p.rv - dt);
  p.np = Math.max(0, p.np - dt); p.padT = Math.max(0, p.padT - dt);
  if (p.dk) return dunk(g, p, dt);
  if (p.b >= 0) {
    if (!g.over) p.ht += dt;
    if (p.ch >= 0) p.ch += dt;
    if (p.ht >= P.HOLD) { g.ev.push({ k: 'late', id: p.id }); drop(g, p, (g.rnd() - 0.5) * 4, 5.5, (g.rnd() - 0.5) * 4, 1.1); }
  }
  const air = p.y > 0.01;
  if (p.lg > 0) {
    p.lg -= dt; p.vx = p.lx * P.LV; p.vz = p.lz * P.LV;
    if (p.lg <= 0) p.rv = 0.24;
    steal(g, p);
  } else {
    let tx = 0, tz = 0;
    if (p.stun <= 0) {
      const m = Math.hypot(p.ix, p.iz), k = m > 1 ? 1 / m : 1;
      const v = P.V * (p.b >= 0 ? P.SLOW : 1) * (p.ch >= 0 ? P.CHG : 1) * (p.rv > 0 ? 0.45 : 1) * (p.bot ? 0.84 + p.bot * 0.03 : 1);
      tx = p.ix * k * v; tz = p.iz * k * v;
      if (m > 0.2 && p.ch < 0) p.face = turn(p.face, Math.atan2(p.ix, p.iz), dt * 14);
    }
    const a = Math.min(1, dt * (air ? 4 : p.stun > 0 ? 5 : 12));
    p.vx += (tx - p.vx) * a; p.vz += (tz - p.vz) * a;
  }
  if (p.ch >= 0) p.face = turn(p.face, Math.atan2(hoopX(g) - p.x, P.HZ - p.z), dt * 12);
  p.x += p.vx * dt; p.z += p.vz * dt;
  if (p.x < -P.W || p.x > P.W) { p.x = cl(p.x, -P.W, P.W); p.vx = 0; }
  if (p.z < P.Z0 || p.z > P.Z1) { p.z = cl(p.z, P.Z0, P.Z1); p.vz = 0; }
  if (air || p.vy > 0) {
    p.vy -= (p.pad ? 17 : P.G) * dt; p.y += p.vy * dt;
    if (p.y <= 0) { if (p.pad) g.ev.push({ k: 'land', id: p.id }); p.y = 0; p.vy = 0; p.pad = false; }
  }
  if (p.y <= 0.01 && p.padT <= 0 && p.stun <= 0) for (let i = 0; i < 2; i++) {
    if (Math.hypot(p.x - PADS[i][0], p.z - PADS[i][1]) < P.PADR) { p.vy = P.PADV; p.y = 0.02; p.pad = true; p.padT = 1.25; p.ch = -1; p.lg = 0; g.ev.push({ k: 'pad', id: p.id, i }); }
  }
}
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
function steal(g, p) {
  if (p.b >= 0) return;
  for (const o of g.pl) {
    if (o === p || o.b < 0 || o.team === p.team || o.safe > 0 || o.dk) continue;
    if (Math.hypot(o.x - p.x, o.z - p.z) > 0.98 || Math.abs(o.y - p.y) > 1.25) continue;
    const b = g.balls[o.b];
    o.b = -1; o.ch = -1; o.ht = 0; o.stun = P.STUN; o.np = 0.7; o.vx = p.lx * 5; o.vz = p.lz * 5; o.plan = '';
    p.steals += g.prac ? 0 : 1; p.safe = P.SAFE; p.lg = 0; p.rv = 0;
    grab(g, p, b, 'steal');
    g.ev[g.ev.length - 1].from = o.id;
    return;
  }
}
function dunk(g, p, dt) {
  const D = p.dk, b = g.balls[p.b];
  D.t += dt;
  if (D.hang < 0) {
    const k = Math.min(1, D.t / D.T), hx = hoopX(g, Math.max(0, D.T - D.t)), e = k * k * (3 - 2 * k), side = p.x > hx ? 1 : -1;
    p.x = D.x0 + (hx - D.x0) * e; p.z = D.z0 + (P.HZ + 0.62 - D.z0) * e;
    p.y = D.y0 + (1.5 - D.y0) * e + Math.sin(k * Math.PI) * (D.fly ? 1.15 : 0.75);
    p.face = turn(p.face, Math.atan2(hx - p.x + side * 0.001, P.HZ - p.z), dt * 14);
    // Un rival que salta contra él a tiempo le tapona el mate
    if (k < 0.72) for (const o of g.pl) {
      if (o === p || o.team === p.team || o.lg <= 0 || o.stun > 0 || Math.hypot(o.x - p.x, o.z - p.z) > 1.05) continue;
      if (!g.prac) o.blocks++;
      g.ev.push({ k: 'block', id: o.id, b: b.i, dunk: true });
      p.dk = null; p.pad = false; p.stun = P.STUN * 0.8; p.vx = o.lx * 4; p.vz = o.lz * 4; p.vy = 1;
      const a = g.rnd() * 6.28;
      drop(g, p, Math.cos(a) * 3.2, 5.5, 2.5 + g.rnd() * 2.5, 0.8);
      return;
    }
    if (k >= 1) {
      D.hang = 0.42;
      p.b = -1; p.ht = 0; p.np = 0.8;
      b.x = hx; b.z = P.HZ; b.y = P.HY;
      score(g, p, b, D.fly ? 'fly' : 'dunk');
      // La onda del mate empuja a los rivales de alrededor
      for (const o of g.pl) {
        if (o === p || o.team === p.team || o.dk) continue;
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 0.1;
        if (d > 3.6) continue;
        const f = 11 * (1 - d / 4.4);
        o.vx = dx / d * f; o.vz = dz / d * f + 1.5; o.lg = 0;
        if (o.y <= 0.01) o.vy = 3.2;
        if (d < 2.6) { o.stun = Math.max(o.stun, 0.4); if (o.b >= 0) drop(g, o, dx / d * 3, 4.5, dz / d * 3, 0.6); }
      }
    }
  } else {
    D.hang -= dt;
    p.x = hoopX(g); p.y = 1.5 - Math.sin(D.hang * 9) * 0.06; p.vx = p.vz = p.vy = 0;
    if (D.hang <= 0) { p.dk = null; p.pad = false; p.y = Math.max(0.02, p.y); p.vy = -0.5; p.vz = 1.6; }
  }
}

function ball(g, b, dt, active) {
  if (b.st === 0) {
    if (b.wait > 0 && !g.over) { b.wait -= dt; if (b.wait <= 0) spawn(g, b.i, b.gold); }
    return;
  }
  if (b.st === 2 || b.st === 6) {   // en las manos (la escena la coloca mejor)
    const p = g.pl[b.own];
    b.x = p.x + Math.sin(p.face) * 0.45; b.z = p.z + Math.cos(p.face) * 0.45; b.y = p.y + (b.st === 6 || p.ch >= 0 ? 1.9 : 0.7);
    return;
  }
  b.t += dt;
  if (b.st === 4) {   // cae por la red
    b.x = hoopX(g); b.z = P.HZ; b.y = P.HY - 0.15 - b.t * 3.4;
    if (b.t > 0.42) { b.st = 0; b.wait = 1.35; b.y = -5; }
    return;
  }
  if (b.st === 3) {
    const k = Math.min(1, b.t / b.T);
    b.x = b.x0 + (b.tx - b.x0) * k; b.z = b.z0 + (b.tz - b.z0) * k; b.y = b.y0 + b.vy * b.t - 0.5 * P.BG * b.t * b.t;
    // Tapón: un rival en el aire, cerca de la pelota cuando sale
    if (!b.rat && b.t < 0.34 && active) for (const p of g.pl) {
      if (p.i === b.own || p.team === g.pl[b.own].team || p.y < 0.12 || p.stun > 0 || p.dk) continue;
      if (Math.hypot(p.x - b.x, p.z - b.z) < 1.05 && Math.abs(b.y - p.y - 1.5) < 1.15) {
        if (!g.prac) p.blocks++;
        g.ev.push({ k: 'block', id: p.id, b: b.i });
        const a = Math.atan2(b.x - hoopX(g), b.z - P.HZ);
        return loose(b, Math.sin(a) * 4.5, 3.5, Math.cos(a) * 4.5);
      }
    }
    if (k < 1) return;
    const own = g.pl[b.own];
    if (b.res === 2 || b.rat) return score(g, own, b, b.three ? 'three' : 'in');
    g.ev.push({ k: 'rim', res: b.res, ok: b.ok });
    if (b.ok) {   // toca el aro, bota y entra
      const T = 0.46; b.rat = true;
      Object.assign(b, { x0: b.x, y0: b.y, z0: b.z, t: 0, T, tx: hoopX(g, T), tz: P.HZ, vy: (P.HY - b.y + 0.5 * P.BG * T * T) / T });
      return;
    }
    const s = b.x > hoopX(g) ? 1 : -1;
    return loose(b, s * (0.6 + g.rnd() * 3.4), 3.6 + g.rnd() * 2.6, 2 + g.rnd() * 3.8);
  }
  if (b.st === 5) {   // pase: va a las manos del compañero; un rival que salta en medio se la lleva
    const o = g.pl[b.to], dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz), v = 13.5;
    if (o.b >= 0 || o.dk || b.t > 1.6) return loose(b, dx * 0.6, 3, dz * 0.6);
    if (d < 0.7) return grab(g, o, b, 'catch');
    b.x += dx / d * v * dt; b.z += dz / d * v * dt; b.y += (o.y + 1.2 - b.y) * Math.min(1, dt * 6);
    for (const p of g.pl) if (p.team !== o.team && p.b < 0 && p.lg > 0 && p.stun <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 0.95) { p.safe = 0.6; p.steals += g.prac ? 0 : 1; p.lg = 0; return grab(g, p, b, 'steal'); }
    return;
  }
  // Suelta: bota, rueda y rebota en las vallas
  b.vy -= P.BG * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  if (b.y < P.BR) {
    b.y = P.BR;
    if (b.vy < -1.4) { g.ev.push({ k: 'bounce', b: b.i, v: -b.vy }); b.vy *= -0.68; } else b.vy = 0;
    b.vx *= 0.86; b.vz *= 0.86;
  }
  if (b.y <= P.BR + 0.01) { const f = Math.exp(-dt * 0.9); b.vx *= f; b.vz *= f; }
  if (Math.abs(b.x) > P.W + 0.3) { b.x = Math.sign(b.x) * (P.W + 0.3); b.vx *= -0.7; }
  if (b.z < P.Z0 - 0.2) { b.z = P.Z0 - 0.2; b.vz = Math.abs(b.vz) * 0.7; }
  if (b.z > P.Z1 + 0.3) { b.z = P.Z1 + 0.3; b.vz = -Math.abs(b.vz) * 0.7; }
  b.idle += dt;
  if (b.idle > 9 && active) { b.st = 0; b.wait = 0.3; b.y = -5; return; }
  if (!active) return;
  let best = null, bd = 9;
  for (const p of g.pl) {
    if (p.b >= 0 || p.np > 0 || p.stun > 0 || p.dk) continue;
    const jump = p.y > 0.12, d = Math.hypot(p.x - b.x, p.z - b.z);
    if (d < (jump ? 1.2 : 0.92) && b.y - p.y < (jump ? 2.7 : 1.75) && d < bd) { bd = d; best = p; }
  }
  if (best) { if (best.lg > 0) { best.lg = 0; best.rv = 0; } best.safe = Math.max(best.safe, 0.35); grab(g, best, b, 'grab'); }
}

// ---------- Bots (nivel 1 a 3): fallan tiros, reaccionan tarde y no persiguen todos a la vez ----------
function think(g, p, dt) {
  const R = g.rnd, L = p.bot;
  if (p.stun > 0 || p.dk) { p.ix = p.iz = 0; p.re = -1; return; }
  p.th -= dt;
  const go = (x, z, near = 0.25) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < near) p.ix = p.iz = 0; else { p.ix = dx / d; p.iz = dz / d; } return d; };
  const rivals = g.pl.filter((o) => o.team !== p.team);
  const gap = rivals.reduce((m, o) => (o.stun > 0 ? m : Math.min(m, Math.hypot(o.x - p.x, o.z - p.z))), 99);
  if (p.b >= 0) {
    const d = hoopD(g, p), hx = hoopX(g);
    if (p.ch >= 0) { p.ix *= 0.9; p.iz *= 0.9; p.cr -= dt; if (p.cr <= 0) release(g, p, p.cq); return; }
    const fire = () => {
      const far = cl((d - 1.5) / 6, 0, 1), pg = Math.min(0.86, 0.52 + L * 0.09) - far * 0.32, r = R();
      p.cq = r < pg ? 2 : r < pg + (1 - pg) * 0.5 ? 1 : 0;
      p.cr = 0.42 + R() * 0.45; press(g, p);
    };
    if (!p.plan) {
      const r = R();
      p.plan = p.pad ? 'fly' : d > 4.6 && r < 0.4 ? 'three' : r < 0.62 ? 'dunk' : r < 0.74 ? 'pad' : 'mid';
      p.th = (0.35 + R() * 0.5) * (L < 0 ? 1.7 : 1); p.wx = (R() - 0.5) * 7; p.re = -1;
    }
    if (p.ht < p.th * 0.6 && !p.pad) { p.ix *= 0.6; p.iz *= 0.6; return; }   // se lo piensa un momento
    if (p.pad && p.y > 0.3 && canDunk(g, p)) { if (p.re < 0) p.re = 0.12 + R() * 0.3; p.re -= dt; if (p.re <= 0) { p.re = -1; press(g, p); } go(hx, P.HZ); return; }
    // Con un compañero libre y un rival encima, pase
    if (gap < 1.7 && p.th <= 0) {
      p.th = 0.5;
      const m = mateFor(g, p);
      if (m && R() < 0.3 + L * 0.1 && rivals.every((o) => Math.hypot(o.x - m.x, o.z - m.z) > 1.8)) { (g.ded?.(p.id, 3), pass(g, p, m)); return; }
    }
    // Un compañero suelto y mejor colocado: se la pasa aunque nadie le apriete, y más a menudo si es una persona
    if (p.ht > 0.7 && !p.ps) {
      p.ps = 1;
      const m = mateFor(g, p);
      if (m && R() < (m.bot ? 0.25 : 0.6) && hoopD(g, m) < d - 0.8 && rivals.every((o) => Math.hypot(o.x - m.x, o.z - m.z) > 1.6)) { (g.ded?.(p.id, 3), pass(g, p, m)); return; }
    }
    if (p.ht > P.HOLD - 2.6 - R() * 0.4 && !canDunk(g, p)) { fire(); return; }
    if (canDunk(g, p) && p.plan !== 'three') { if (p.re < 0) p.re = 0.1 + R() * (0.5 - L * 0.1); p.re -= dt; go(hx, P.HZ + 0.6); if (p.re <= 0) { p.re = -1; press(g, p); } return; }
    if (p.plan === 'three') {
      if (d > P.ARC + 0.2) { if (gap > 1.5 || p.ht > 2.6) { fire(); return; } go(p.x + (p.x - hx) * 0.2 + p.wx * 0.3, p.z + 1); }
      else { const a = Math.atan2(p.x - hx, Math.max(0.4, p.z - P.HZ)); go(cl(hx + Math.sin(a) * 7, -P.W + 0.4, P.W - 0.4), cl(P.HZ + Math.cos(a) * 7, 1, P.Z1 - 0.4)); }
    } else if (p.plan === 'pad') { const q = PADS[p.x < 0 ? 0 : 1]; go(q[0], q[1], 0.05); if (p.ht > 3.4) p.plan = 'dunk'; }
    else if (p.plan === 'mid' && d < 4.3) { fire(); return; }
    else {
      // Hacia el aro, esquivando al rival que tenga delante
      let tx = hx - p.x, tz = P.HZ + 0.7 - p.z; const m = Math.hypot(tx, tz) || 1; tx /= m; tz /= m;
      for (const o of rivals) { const ex = p.x - o.x, ez = p.z - o.z, e = Math.hypot(ex, ez) || 0.1; if (e < 2.4 && o.stun <= 0) { const w = (2.4 - e) * 0.42; const s = tx * ez - tz * ex > 0 ? 1 : -1; tx += (-tz * -s) * w; tz += (tx * -s) * w * 0.6; } }
      const n = Math.hypot(tx, tz) || 1; p.ix = tx / n; p.iz = tz / n;
    }
    return;
  }
  p.plan = ''; p.ps = 0;
  // La pelota suelta más cercana, si soy de los que mejor llegan
  let lb = null, ld = 99;
  for (const b of g.balls) if (b.on && (b.st === 1 || b.st === 3 && b.t > 0.35 && !b.ok)) { const x = b.st === 3 ? b.tx : b.x + b.vx * 0.35, z = b.st === 3 ? P.HZ + 2.2 : b.z + b.vz * 0.35, d = Math.hypot(x - p.x, z - p.z); if (d < ld) { ld = d; lb = { b, x, z }; } }
  const holder = rivals.filter((o) => o.b >= 0).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
  const hd = holder ? Math.hypot(holder.x - p.x, holder.z - p.z) : 99;
  if (lb && ld < hd + 2.5) {
    go(cl(lb.x, -P.W, P.W), cl(lb.z, P.Z0, P.Z1), 0.1);
    const b = lb.b, d = Math.hypot(b.x - p.x, b.z - p.z);
    if (b.st === 1 && p.cd <= 0 && d < 2.1 && (b.y > 1.8 && b.vy < 1 || d > 1.1) && R() < dt * Math.max(0.3, 1.6 + L)) press(g, p);
    return;
  }
  if (holder) {
    // Solo los dos rivales más cercanos van a por él; los demás esperan cerca del aro
    const order = g.pl.filter((o) => o.team !== holder.team).sort((a, c) => Math.hypot(a.x - holder.x, a.z - holder.z) - Math.hypot(c.x - holder.x, c.z - holder.z));
    if (order.indexOf(p) < 2) {
      go(holder.x + holder.vx * 0.22, holder.z + holder.vz * 0.22, 0.2);
      if (holder.safe <= 0 && p.cd <= 0 && hd < 2.3) { if (p.re < 0) p.re = holder.dk ? 0.05 + R() * 0.35 : 0.5 - L * 0.1 + R() * 0.5; p.re -= dt; if (p.re <= 0) { p.re = -1; press(g, p); } } else if (hd > 3) p.re = -1;
    } else { if (p.th <= 0) { p.th = 0.8 + R(); p.wx = hoopX(g) + (R() - 0.5) * 5; p.wz = P.HZ + 1.6 + R() * 2.4; } go(p.wx, p.wz, 0.4); }
    return;
  }
  // La tiene un compañero (o va por el aire): a un sitio libre
  if (p.th <= 0) { p.th = 1 + R(); p.wx = (R() - 0.5) * 11; p.wz = 2.6 + R() * 6; }
  go(p.wx, p.wz, 0.5);
}
// ¿Queda alguna pelota tirada antes de la bocina?
export const inFlight = (g) => g.balls.some((b) => b.on && (b.st === 3 || b.st === 4)) || g.pl.some((p) => p.dk && p.dk.hang < 0);
