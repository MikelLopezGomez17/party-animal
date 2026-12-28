// Equilibrio Mortal: física del equilibrista. Lógica pura (sin DOM ni Three.js): la usan la tablet (bots y
// jugadores sin móvil), cada móvil (su propio animal, para que responda al instante) y las pruebas.
//
// El ángulo th va en radianes: 0 es recto y positivo es hacia la derecha de la pantalla. El equilibrio es
// 100 % recto y 50 % al llegar a FALL (casi 45°); por debajo del 50 % se cae.
// Cada botón carga peso hacia su lado: u = -1 izquierda, +1 derecha, 0 ninguno (o los dos).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const FALL = 0.77;        // rad, unos 44°
export const T_MAX = 90;         // s: a partir de aquí sopla un huracán que tira a cualquiera
export const STEP = 1 / 120;     // paso fijo de la simulación
// Ajustes: fuerza de los pesos (U), freno (DAMP), lo que tarda el peso en hacer efecto (LAG), inestabilidad (G0 + G1·dificultad),
// tembleque (N0 + N1·d), vaivén de los pasos (S0 + S1·d) y viento (W0 + W1·d).
// El viento es brusco: la racha llega casi de golpe (RAMP), empieza con un empujón extra que se pasa enseguida
// (KICK veces más fuerte, se apaga en KICK_T s) y, cuando la cosa ya está difícil, a veces viene seguida de otra
// del lado contrario casi sin aviso (contrarracha: probabilidad BACK·dificultad).
// Pájaros: de vez en cuando uno se posa en una de las dos pesas y añade peso a ese lado (B0 + B1·d; en el ensayo, BE)
// mientras está, entre 2 y 3,5 s. Empuja menos que una racha, pero dura más: hay que mantener el contrapeso hasta
// que se va. Se posa de golpe (un tirón BK veces más fuerte que se apaga en BKT s) y su peso hace palanca: cuanto más
// vencido estás hacia su lado, más tira (BL), así que con él encima cuesta más enderezarse por ese lado.
// Entre pájaro y pájaro pasan BG0 − BG1·d segundos, más un azar de hasta BR0 − BR1·d. Puede llegar hasta BPRE s antes
// de que amaine una racha del lado contrario y aguantar los primeros BOV s de la siguiente si también es del contrario.
export const P = {
  U: 3.0, DAMP: 2.5, LAG: 12, G0: 1.0, G1: 3.6, N0: 0.3, N1: 0.55, S0: 0.16, S1: 0.2, W0: 0.8, W1: 1.1, KICK: 0.9, KICK_T: 0.2, BACK: 0.4,
  B0: 0.5, B1: 0.85, BE: 0.45, BG0: 6.5, BG1: 5, BR0: 5, BR1: 4, BPRE: 0.5, BOV: 0.5, BK: 0.9, BKT: 0.2, BL: 2.5,
};

export const balance = (th) => Math.round(100 - 50 * Math.min(1, Math.abs(th) / FALL));
// Dificultad: 0 al empezar, 1 al minuto, y sigue subiendo.
export const diff = (t) => clamp(t / 60, 0, 1.5);

function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// Rachas de viento de toda la partida, iguales para todos: [{ t0, t1, dir, f }]. Entre racha y racha hay calma.
// easy: ensayo (rachas flojas y espaciadas). storm: versión sorpresa «Ventisca», rachas más cortas pero mucho
// más seguidas, casi siempre alternando el lado, y sin pájaros.
export function makeWind(seed, easy = false, storm = false) {
  if (storm) return makeStorm(seed, easy);
  const rnd = seeded(seed * 7919 + 13), out = [];
  let t = easy ? 2.5 : 4 + rnd() * 1.5, last = 0;
  while (t < T_MAX) {
    const k = easy ? 0.15 : diff(t);
    const dur = 1.6 + rnd() * (2.2 - 0.6 * Math.min(1, k));
    // Nunca más de dos rachas seguidas hacia el mismo lado
    let dir = rnd() < 0.5 ? -1 : 1;
    if (out.length >= 2 && out[out.length - 1].dir === dir && out[out.length - 2].dir === dir) dir = -dir;
    out.push({ t0: t, t1: t + dur, dir, f: (P.W0 + P.W1 * Math.min(1.2, k)) * (0.85 + rnd() * 0.3) });
    last = t + dur;
    t = last + (easy ? 3 : 3.6 - 1.9 * Math.min(1, k)) + rnd() * (easy ? 1.5 : 2.2 - 1.1 * Math.min(1, k));
    // Contrarracha: otra racha corta del lado contrario, casi pegada a la anterior
    if (!easy && k > 0.3 && rnd() < P.BACK * Math.min(1, k) && last + 2.2 < T_MAX) {
      const t0 = last + 0.45 + rnd() * 0.25, d2 = 1.1 + rnd() * 0.7;
      out.push({ t0, t1: t0 + d2, dir: -dir, f: (P.W0 + P.W1 * Math.min(1.2, k)) * (0.8 + rnd() * 0.25), back: true });
      last = t0 + d2;
      t = last + 3.2 - 1.6 * Math.min(1, k) + rnd() * (2.2 - 1.1 * Math.min(1, k));
    }
  }
  // Huracán final: siempre llega, y con él se acaba
  out.push({ t0: Math.max(T_MAX, last + 0.6), t1: T_MAX + 30, dir: rnd() < 0.5 ? -1 : 1, f: P.U * 2.4, end: true });
  // Los pájaros de la partida van con las rachas (gusts.birds): quien tiene unas tiene los otros, y stepBal los cuenta solo
  out.birds = makeBirds(seed, out, easy);
  return out;
}

function makeStorm(seed, easy) {
  const rnd = seeded(seed * 6151 + 29), out = [];
  let t = 2.4 + rnd() * 0.8, dir = rnd() < 0.5 ? -1 : 1;
  while (t < T_MAX) {
    const k = easy ? 0.1 : diff(t), k1 = Math.min(1, k);
    const dur = 1.15 + rnd() * 0.9;
    out.push({ t0: t, t1: t + dur, dir, f: (P.W0 + P.W1 * Math.min(1.2, k)) * (easy ? 0.75 : 0.98 + rnd() * 0.26) });
    if (rnd() < 0.8 || (out.length >= 2 && out[out.length - 2].dir === dir)) dir = -dir;
    t += dur + (easy ? 1.3 : 0.95 - 0.35 * k1) + rnd() * (0.75 - 0.3 * k1);
  }
  out.push({ t0: Math.max(T_MAX, t), t1: T_MAX + 30, dir, f: P.U * 2.4, end: true });
  out.birds = [];
  return out;
}

// Pájaros de toda la partida, iguales para todos: [{ t0, t1, dir, f }]; dir es la pesa en la que se posa (-1 izquierda,
// +1 derecha) y, por tanto, hacia dónde empuja. Salen de la misma semilla que el viento, pero con su propia tirada,
// así que las rachas son las mismas que sin pájaros. Nunca en los primeros 8 s y cada vez más seguidos.
// Llegan cuando amaina una racha: o justo cuando se acaba una del lado contrario (el viento deja de empujar y el
// pájaro ya está tirando hacia el otro lado) o un momento después. Nunca están a la vez que una racha que empuje
// hacia su mismo lado; si la siguiente es del lado contrario, aguantan sus primeros instantes y el viento los espanta.
const BIRD_AFTER = 0.15, BIRD_BEFORE = 0.3;
function makeBirds(seed, gusts, easy) {
  const rnd = seeded(seed * 104729 + 71), out = [];
  if (easy) {
    // Ensayo: uno solo y flojo, en la calma que sigue a la primera racha, para aprenderlo
    const t0 = gusts[0].t1 + 0.5;
    out.push({ t0, t1: t0 + 2.2, dir: rnd() < 0.5 ? -1 : 1, f: P.BE });
    return out;
  }
  let free = 8 + rnd() * 3;   // hasta aquí no puede llegar el siguiente
  for (let i = 0; i < gusts.length - 1; i++) {
    const A = gusts[i], B = gusts[i + 1], C = gusts[i + 2];
    if (B.t0 - BIRD_BEFORE - 2 < free || B.t0 - A.t1 < 1) continue;   // demasiado pronto, o la siguiente racha viene pegada
    const k = Math.min(1, diff(A.t1)), want = 2 + rnd() * 1.5, lead = rnd() * P.BPRE, late = BIRD_AFTER + rnd() * 0.35, flip = rnd() < 0.5, heavy = 0.9 + rnd() * 0.2;
    let best = null;
    for (const dir of flip ? [-1, 1] : [1, -1]) {
      // Si se posa en el lado contrario al de la racha que amaina, puede llegar antes de que se acabe del todo
      const t0 = Math.max(free, dir === -A.dir ? A.t1 - lead : A.t1 + late);
      // Se va antes de que llegue una racha de su mismo lado; si la que viene es del contrario, aguanta su principio
      let end = B.dir === dir ? B.t0 - BIRD_BEFORE : Math.min(B.end ? B.t0 - 1 : B.t0 + P.BOV, C && C.dir === dir ? C.t0 - BIRD_BEFORE : 1e9);
      end = Math.min(end, t0 + want, T_MAX - 1);
      if (end - t0 >= 2 && (!best || end - t0 > best.t1 - best.t0 + 0.01)) best = { t0, t1: end, dir, f: (P.B0 + P.B1 * k) * heavy };
    }
    if (!best) continue;
    out.push(best);
    free = best.t1 + P.BG0 - P.BG1 * k + rnd() * (P.BR0 - P.BR1 * k);
  }
  return out;
}

const RAMP = 0.14, RAMP_OUT = 0.4, WARN = 0.9;
// Viento en el instante t: f es la fuerza con signo; warn, el lado de la racha que está a punto de llegar (o 0);
// k va de 0 a 1 (intensidad para dibujarlo).
export function windAt(gusts, t, hint = 0) {
  let i = hint;
  while (i < gusts.length - 1 && gusts[i].t1 < t) i++;
  while (i > 0 && gusts[i - 1].t1 >= t) i--;
  const g = gusts[i];
  if (!g || t >= g.t1) return { f: 0, warn: 0, k: 0, dir: 0, i };
  if (t < g.t0) return { f: 0, warn: g.t0 - t <= WARN ? g.dir : 0, k: 0, dir: 0, i };
  const e = Math.min(1, (t - g.t0) / RAMP, (g.t1 - t) / RAMP_OUT);
  // Empujón del principio de la racha (el huracán final no lo lleva: ya tira a cualquiera)
  const kick = g.end ? 0 : P.KICK * Math.exp(-(t - g.t0) / P.KICK_T);
  return { f: g.dir * g.f * e * (1 + kick), warn: 0, k: Math.min(1, e * Math.min(1, g.f / 2) * (1 + kick)), dir: g.dir, i, end: !!g.end };
}

// El pájaro avisa BIRD_WARN segundos antes de posarse (se le ve venir), se posa en un momento y se va con calma.
export const BIRD_WARN = 0.6;
const BIRD_IN = 0.16, BIRD_OUT = 0.3;
const birdIdx = (birds, t, i) => {
  if (!(i >= 0 && i < birds.length)) i = 0;
  while (i < birds.length - 1 && birds[i].t1 < t) i++;
  while (i > 0 && birds[i - 1].t1 >= t) i--;
  return i;
};
// Pájaro en el instante t (para dibujarlo y avisar): warn es el lado del que está a punto de posarse (o 0); dir, el
// lado en el que está posado (o 0); k va de 0 a 1 (cuánto pesa ya); ev es ese pájaro ({ t0, t1, dir, f }) o null,
// y last, el último que se fue (o null).
export function birdAt(gusts, t, hint = 0) {
  const birds = gusts && gusts.birds;
  if (!birds || !birds.length) return { warn: 0, dir: 0, k: 0, i: 0, ev: null, last: null };
  const i = birdIdx(birds, t, hint), b = birds[i];
  if (t >= b.t1) return { warn: 0, dir: 0, k: 0, i, ev: null, last: b };
  const last = i > 0 ? birds[i - 1] : null;
  if (t < b.t0) return { warn: b.t0 - t <= BIRD_WARN ? b.dir : 0, dir: 0, k: 0, i, ev: b, last };
  return { warn: 0, dir: b.dir, k: Math.min(1, (t - b.t0) / BIRD_IN, (b.t1 - t) / BIRD_OUT), i, ev: b, last };
}
// Lo mismo, solo el peso y sin crear nada (para la simulación, que lo pide 120 veces por segundo).
// Se posa de golpe (BK) y, cuanto más vencido estás hacia su lado, más tira su peso (BL).
function birdForce(birds, t, st) {
  if (!birds || !birds.length) return 0;
  const i = st.bi = birdIdx(birds, t, st.bi), b = birds[i];
  if (t < b.t0 || t >= b.t1) return 0;
  const e = Math.min(1, (t - b.t0) / BIRD_IN, (b.t1 - t) / BIRD_OUT);
  return b.dir * b.f * e * (1 + P.BK * Math.exp(-(t - b.t0) / P.BKT) + P.BL * Math.max(0, b.dir * Math.sin(st.th)));
}

// Estado de un equilibrista. idx distingue a cada jugador (cada uno tiene su propio tembleque).
export function newBal(seed, idx = 0) {
  const rnd = seeded(seed * 31 + idx * 977 + 5);
  return { th: 0, om: 0, c: 0, ph: [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], gi: 0, bi: 0, down: false };
}

// Avanza dt segundos desde el instante t con el mando u. Devuelve el instante exacto de la caída, o -1.
export function stepBal(b, u, t, dt, gusts, easy = false) {
  if (b.down) return -1;
  let left = dt, tt = t;
  while (left > 1e-6) {
    const h = Math.min(STEP, left);
    const k = easy ? 0.1 : diff(tt);
    const w = windAt(gusts, tt, b.gi);
    b.gi = w.i;
    // Tembleque propio: unas ondas lentas más el vaivén de cada paso
    const n = (P.N0 + P.N1 * k) * (0.55 * Math.sin(1.31 * tt + b.ph[0]) + 0.3 * Math.sin(2.83 * tt + b.ph[1]) + 0.42 * Math.sin(0.61 * tt + b.ph[2]))
      + (P.S0 + P.S1 * k) * Math.sin(Math.PI * tt / 0.56);
    b.c += (clamp(u, -1, 1) - b.c) * Math.min(1, h * P.LAG);
    b.om += ((P.G0 + P.G1 * k) * Math.sin(b.th) + w.f + birdForce(gusts.birds, tt, b) + n + P.U * b.c - P.DAMP * b.om) * h;
    b.th += b.om * h;
    tt += h; left -= h;
    if (Math.abs(b.th) >= FALL) { b.down = true; b.th = Math.sign(b.th) * FALL; return tt; }
  }
  return -1;
}

// ---------- Bots ----------
// Corrigen con retraso y con despistes: cuanto peor el bot (skill más bajo), más tarda en reaccionar.
export function newBot(skill = 0.5, rnd = Math.random) {
  return { lag: 0.4 - 0.14 * skill + rnd() * 0.05, dead: 0.05 + 0.05 * (1 - skill), look: 0.36 + rnd() * 0.1, hist: [], u: 0, nap: 0, napAt: 9 + rnd() * 6, skill };
}
export function botThink(bot, b, t, dt, rnd = Math.random) {
  bot.hist.push([t, b.th, b.om]);
  while (bot.hist.length > 2 && bot.hist[1][0] <= t - bot.lag) bot.hist.shift();
  const [, th, om] = bot.hist[0];
  // Despistes: de vez en cuando se queda un momento sin corregir (más a menudo según avanza)
  if (bot.nap > 0) { bot.nap -= dt; return bot.u; }
  if (t >= bot.napAt) {
    bot.nap = 0.2 + rnd() * (0.55 - 0.25 * bot.skill);
    bot.napAt = t + (2 + rnd() * 4.5) * (1.25 - 0.6 * diff(t)) * (0.55 + 0.8 * bot.skill);
    return bot.u;
  }
  const p = th + om * bot.look;
  bot.u = p > bot.dead ? -1 : p < -bot.dead ? 1 : 0;
  return bot.u;
}
