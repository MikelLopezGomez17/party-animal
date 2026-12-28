// Gran Premio Animal: lógica pura de la carrera (circuito, karts, objetos y bots).
// Aquí no se dibuja nada: mg-karts.js lo usa en la tablet y las pruebas lo ejecutan solo.
//
// Convenios: el suelo es el plano X-Z. Un kart con rumbo h mira hacia (sin h, cos h); girar a la izquierda sube h.
// En el circuito, s es la distancia recorrida desde la meta y d la distancia al centro (positiva = a la derecha).

export const LAPS = 2;
export const HALF = 6.4;          // media anchura de la calzada
export const SHOULDER = 1.6;      // arcén: se puede pisar, pero frena
export const EDGE = HALF + SHOULDER;
export const VMAX = 30;           // velocidad punta (antes 23, con el circuito corto)
const ACC = 12.5;
// Todos los karts son iguales, también los de los bots: misma punta, mismo acelerón y mismo volante, sea cual sea la dificultad.
// Dirección: TURN es el giro a tope del volante (rad/s) y TURN_D el del derrape. La curva la hace casi entera quien conduce: solo hay
// una ayuda pequeña, que sigue un poco la pista (FOLLOW) y endereza un pelín si se está yendo por el borde (ASSIST_K, rad/s).
const TURN = 1.32, TURN_D = 1.56, FOLLOW = 0.2, ASSIST_W = 1.9, ASSIST_K = 0.42;
const SCRUB = 0.18;               // con el volante a tope se pierde esta parte de la punta: por eso en las horquillas compensa derrapar
// Derrape: al empezar elige un lado y no lo suelta. Sin tocar nada el kart se va poco a poco hacia ese lado (DRIFT_B, rad/s), girando
// hacia ahí se cierra más, y el lado contrario no hace nada hasta soltar el botón. Mientras tanto se pierde algo de velocidad.
const DRIFT_B = 0.16, DRIFT_V = 0.91, DRIFT_SC = 0.07;
const SLIDE0 = 0.26, SLIDE_S = 0.16, SLIDE_W = 5.5;   // lo que se cruza la carrocería (radianes) por ir derrapando y por el volante, y lo suave que entra
// El volante entra despacio (algo más de un tercio de segundo hasta el tope) y vuelve al centro más deprisa: un toque corto mueve poco
const STEER_IN = 2.8, STEER_OUT = 7;
// Quitamiedos: en esos tramos el kart no se cae; roza la barrera, pierde velocidad y sigue
export const RAIL_GAP = 1.1;      // del centro de un kart pegado a la barrera hasta la barrera
const RAIL_D = HALF - 0.05;       // hasta dónde llega el centro del kart (las ruedas siguen en la calzada)
const RAIL_OPEN = EDGE - 0.35;    // …y en los extremos, donde la barrera se abre hacia fuera para recoger a quien viene por el arcén
const RAIL_K = 0.78;              // rozándola no se pasa de esta parte de la velocidad punta
const RAIL_T = 0.2;               // segundos que dura el roce tras el último toque
const LANE = HALF - 1.1, LANE0 = HALF * 0.52;   // bots: hasta dónde se abren y cuánto varía el carril que prefieren
// Bots por dificultad (fácil, normal, difícil). No cambia lo que corren, solo lo bien que conducen y lo que hacen con los objetos:
// cada cuántos segundos se despistan (y qué parte de esas veces hacen un trompo en vez de salirse), si derrapan, si ven la miel, si van a por
// las placas de turbo, si apuntan antes de usar el objeto y cuánto tardan en usarlo si no tienen a nadie a tiro
const BOT = {
  falla: [[4.5, 8], [9, 15], [24, 44]], trompo: [0.5, 0.45, 0.35], derrapa: [0.25, 0.7, 1], aguanta: [0.1, 0.3, 0.5], ve: [0.45, 0.8, 0.96],
  placa: [0.15, 0.45, 0.8], apunta: [0.15, 0.6, 1], tarda: [[7, 9], [2.5, 6], [1.2, 4]],
};
const BOOST_K = 1.35, GOLD_K = 1.34, PAD_K = 1.24, FLAT_K = 0.72;
export const BOOST_T = 3, GOLD_T = 6, SHIELD_T = 6, MILK_T = 6, MILK_FULL = 2;
// Turbo del derrape: con 1 s sale uno muy corto (verde), con 2 s uno más largo (amarillo) y con 3 s el bueno (blanco)
export const DRIFT_CHARGE = 3;
export const driftLevel = (t) => Math.min(3, Math.floor(t + 1e-6));
const MINI_T = [0, 0.55, 1.25, 2.8], MINI_K = [1, 1.18, 1.22, 1.28];
export const FLAT_T = 2;          // aplastado por la cabrita dorada: pequeño y algo más lento
export const PAD_T = 1.5;         // turbo de las placas del suelo
export const STUN_T = 1, PROT_T = 1.5, OUT_T = 1;
const R_KART = 1.0, COCO_V = 48, COCO_BOUNCES = 3, BOX_T = 1.6, CHILI_GROUND_T = 10, ROLL_T = 1.1;
export const END_AFTER = 20;      // segundos que tienen los demás desde que llega el primero

export const ITEMS = ['banana', 'coco', 'chili', 'shield', 'gold', 'milk'];
export const ITEM_N = { banana: 2, coco: 2, chili: 2, shield: 1, gold: 1, milk: 1 };
// Probabilidad de cada objeto según el puesto (1.º, 2.º, 3.º y 4.º), en %. De mejor a peor: cabrita, guindillas, leche, escudo, miel y cocos.
// El primero recibe sobre todo lo peor y el último, sobre todo lo mejor.
export const ODDS = {
  coco: [34, 26, 11, 4], banana: [28, 23, 13, 6], shield: [19, 19, 16, 11],
  milk: [11, 14, 19, 18], chili: [6, 11, 20, 27], gold: [2, 7, 21, 34],
};
// Con 2 karts se usan las columnas del 1.º y del 4.º; con 3, las del 1.º, 2.º y 4.º
const COLS = { 1: [0], 2: [0, 3], 3: [0, 1, 3], 4: [0, 1, 2, 3] };
export function rollItem(place, n, rnd = Math.random) {
  const col = (COLS[n] || COLS[4])[Math.max(0, Math.min((COLS[n] || COLS[4]).length - 1, place - 1))];
  let r = rnd() * 100;
  for (const k of ITEMS) { r -= ODDS[k][col]; if (r < 0) return k; }
  return 'banana';
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrapA = (a) => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };

// ---------- Circuito ----------
// Puntos que guían el centro de la pista (curva cerrada): [x, z, zona]. La meta está junto al primero, en la recta de la playa.
// Zonas: 0 playa, 1 lava, 2 palmeral, 3 puente. Cada punto marca la zona desde él hasta el siguiente.
export const CTRL = [
[0, 104, 0], [58, 106, 0], [114, 99, 0], [153, 76, 1], [160, 38, 1], [136, 6, 1], [142, -30, 1], [170, -56, 1], [167, -92, 1], [134, -108, 1],
  [106, -92, 1], [100, -58, 1], [78, -34, 1], [52, -48, 1], [50, -80, 2], [26, -104, 2], [-4, -92, 2], [-6, -58, 2], [18, -30, 2], [40, 0, 2],
  [42, 34, 2], [18, 56, 2], [-12, 48, 2], [-20, 16, 2], [-20, -20, 2], [-42, -44, 2], [-40, -80, 2], [-66, -102, 2], [-96, -86, 2], [-108, -56, 2],
  [-140, -62, 2], [-172, -44, 2], [-182, -8, 3], [-178, 32, 3], [-176, 66, 0], [-194, 98, 0], [-196, 132, 0], [-168, 154, 0], [-136, 144, 0], [-124, 114, 0], [-92, 101, 0], [-46, 103, 0],
];
// Tramos con quitamiedos: [desde, hasta, lado] en metros desde la meta. Lado: -1 izquierda, 1 derecha, 0 los dos.
// El puente (los dos lados) se añade solo. Los demás van por fuera de las curvas más peligrosas.
export const RAILS = [
  [296, 402, 1],     // la curva larga de la lava, que va en alto
  [414, 496, -1],    // la horquilla de la lava
  [546, 616, 1],     // la salida de la curva cerrada con la que empieza el palmeral
  [662, 780, -1],    // la horquilla del palmeral
  [878, 948, 1],     // la curva cerrada antes de la chicane
  [1194, 1280, 1],  // la curva larga de la playa, la que da la vuelta junto al mar
];
// Cambios de rasante: altura del centro de la pista en metros, [distancia desde la meta, altura]. Entre dos puntos sube o baja suave.
// Es solo lo que se ve (la simulación va en llano): por eso no pasan de 3 m y siempre están a nivel en la meta y en el puente.
export const HILLS = [
  [0, 0], [192, 0], [232, 1.9], [274, 0], [300, 0], [342, 2.9], [388, 2.9], [430, 0],
  [796, 0], [838, 2.8], [896, 2.8], [948, 0],
];
// Rampas de salto: dónde está el borde. La pista sube RAMP_IN metros hasta RAMP_H y al otro lado baja en RAMP_OUT.
// La segunda, en la recta de meta, es mucho más alta: el salto es solo espectáculo (en la simulación el kart no se despega).
export const RAMPS = [640, 1345];
export const RAMP_IN = 15, RAMP_OUT = 13, RAMP_H = 1.4;
export const RAMP_BIG = { i: 1, in: 24, out: 11, h: 3.4 };
const rampOf = (i) => (i === RAMP_BIG.i ? RAMP_BIG : { in: RAMP_IN, out: RAMP_OUT, h: RAMP_H });
// Placas de turbo: [metros desde la meta, distancia al centro]. Una en cada parte de la pista y siempre a un lado: hay que ir a por ellas.
export const PADS = [[70, 3], [212, -2.8], [611, 2.6], [1106, -2.6]];
export const PAD_W = 2.6, PAD_L = 3.6;
// Filas de cestas con objetos (metros desde la meta): siempre en recta o casi
const BOX_ROWS = [118, 408, 800, 1190];
// B-spline cúbica: pasa cerca de los puntos (no justo por ellos) y las curvas salen redondas, sin tirones de volante
const cr = (a, b, c, d, t) => ((1 - t) ** 3 * a + (3 * t ** 3 - 6 * t * t + 4) * b + (-3 * t ** 3 + 3 * t * t + 3 * t + 1) * c + t ** 3 * d) / 6;

const hillAt = (s) => {
  let y = 0;
  for (let i = 0; i < HILLS.length; i++) {
    const a = HILLS[i], b = HILLS[i + 1];
    if (!b) y = a[1]; else if (s < b[0]) { y = a[1] + (b[1] - a[1]) * smooth(a[0], b[0], s); break; }
  }
  RAMPS.forEach((r, i) => {
    const u = s - r, q = rampOf(i);
    if (u > -q.in && u <= 0) y += q.h * (1 + u / q.in) ** 1.7; else if (u > 0 && u < q.out) y += q.h * (1 - smooth(0, q.out, u));
  });
  return y;
};
// Altura de la pista en un punto cualquiera (entre dos muestras, la intermedia: si no, en las cuestas el kart subiría a escalones)
export const yAt = (T, s) => { const f = ((s / T.step) % T.N + T.N) % T.N, i = Math.floor(f) % T.N, t = f - Math.floor(f); return T.y[i] + (T.y[(i + 1) % T.N] - T.y[i]) * t; };

export function buildTrack(ctrl = CTRL, rails = RAILS) {
  const CTRL = ctrl;
  const n = CTRL.length, SUB = 48, dense = [], cpAt = [];
  for (let i = 0; i < n; i++) {
    const a = CTRL[(i + n - 1) % n], b = CTRL[i], c = CTRL[(i + 1) % n], d = CTRL[(i + 2) % n];
    cpAt.push(dense.length);
    for (let k = 0; k < SUB; k++) dense.push([cr(a[0], b[0], c[0], d[0], k / SUB), cr(a[1], b[1], c[1], d[1], k / SUB)]);
  }
  const M = dense.length, cum = new Float64Array(M + 1);
  for (let i = 0; i < M; i++) { const p = dense[i], q = dense[(i + 1) % M]; cum[i + 1] = cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1]); }
  const L = cum[M], N = Math.round(L / 2), step = L / N;
  const T = {
    N, L, step, x: new Float32Array(N), z: new Float32Array(N), tx: new Float32Array(N), tz: new Float32Array(N),
    rx: new Float32Array(N), rz: new Float32Array(N), hd: new Float32Array(N), k: new Float32Array(N), y: new Float32Array(N), zone: new Uint8Array(N),
  };
  // Remuestreo a paso fijo
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * step;
    while (j < M - 1 && cum[j + 1] < s) j++;
    const p = dense[j], q = dense[(j + 1) % M], t = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    T.x[i] = p[0] + (q[0] - p[0]) * t; T.z[i] = p[1] + (q[1] - p[1]) * t;
  }
  for (let i = 0; i < N; i++) {
    const a = (i + N - 1) % N, b = (i + 1) % N;
    const dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz) || 1;
    T.tx[i] = dx / l; T.tz[i] = dz / l;
    T.rx[i] = -T.tz[i]; T.rz[i] = T.tx[i];
    T.hd[i] = Math.atan2(T.tx[i], T.tz[i]);
  }
  // Curvatura (positiva = curva a la izquierda), algo suavizada
  const raw = new Float32Array(N);
  for (let i = 0; i < N; i++) raw[i] = wrapA(T.hd[(i + 1) % N] - T.hd[(i + N - 1) % N]) / (2 * step);
  for (let i = 0; i < N; i++) T.k[i] = (raw[(i + N - 1) % N] + raw[i] * 2 + raw[(i + 1) % N]) / 4;
  const cps = cpAt.map((k) => cum[k]);
  T.cps = cps;
  // Zona de cada muestra: la del último punto guía que ha dejado atrás
  let br0 = -1, br1 = -1;
  for (let c = 0; c < n; c++) if (CTRL[c][2] === 3) { if (br0 < 0) br0 = cps[c]; br1 = c + 1 < n ? cps[c + 1] : L; }
  T.bridge = [br0, br1];
  let c = 0;
  for (let i = 0; i < N; i++) {
    const s = i * step;
    while (c + 1 < n && cps[c + 1] <= s) c++;
    T.zone[i] = CTRL[c][2] || 0;
    // El puente sube un poco sobre el agua
    T.y[i] = (br0 < 0 ? 0 : 1.25 * smooth(-16, 14, s - br0) * smooth(-16, 14, br1 - s)) + hillAt(s);
  }
  // Cajas de objetos: filas de cuatro que cubren toda la calzada
  T.boxes = [];
  for (const bs of BOX_ROWS) {
    const i = Math.round(bs / step) % N;
    for (const d of [-0.74, -0.25, 0.25, 0.74]) T.boxes.push({ i, s: i * step, d: d * HALF, x: T.x[i] + T.rx[i] * d * HALF, z: T.z[i] + T.rz[i] * d * HALF, y: T.y[i] });
  }
  T.pads = PADS.map(([ps, d]) => { const i = Math.round(ps / step) % N; return { i, s: ps, d, x: T.x[i] + T.rx[i] * d, z: T.z[i] + T.rz[i] * d, y: T.y[i], h: T.hd[i] }; });
  // Quitamiedos: por cada muestra y lado, hasta dónde puede llegar el centro de un kart (0 = sin barrera).
  // En los extremos de cada tramo la barrera se abre hacia el borde del arcén.
  T.railL = new Float32Array(N); T.railR = new Float32Array(N);
  T.rails = [];
  const list = rails.map((r) => [...r]);
  if (br0 >= 0) list.push([br0 - 8, br1 + 8, 0]);
  for (const [s0, s1, side] of list) {
    const i0 = Math.round(s0 / step), n = Math.max(2, Math.round((s1 - s0) / step) + 1), FL = Math.min(5, (n - 1) / 2);
    for (const sd of side ? [side] : [-1, 1]) {
      const arr = sd < 0 ? T.railL : T.railR;
      for (let m = 0; m < n; m++) arr[((i0 + m) % N + N) % N] = RAIL_D + (RAIL_OPEN - RAIL_D) * (1 - smooth(0, FL, Math.min(m, n - 1 - m)));
      T.rails.push({ i0: (i0 % N + N) % N, n, side: sd });
    }
  }
  return T;
}
export const TRACK = buildTrack();

// Punto de la pista más cercano a (x, z). Con hint >= 0 solo se mira alrededor de esa muestra
// (así un kart nunca «salta» a otro tramo que pase cerca); con hint < 0 se mira todo el circuito.
export function locate(T, x, z, hint = -1, back = 4, fwd = 8) {
  let best = 0, bd = Infinity;
  const N = T.N;
  if (hint < 0) {
    for (let i = 0; i < N; i++) { const dx = x - T.x[i], dz = z - T.z[i], d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = i; } }
  } else {
    for (let o = -back; o <= fwd; o++) {
      const i = ((hint + o) % N + N) % N, dx = x - T.x[i], dz = z - T.z[i], d2 = dx * dx + dz * dz;
      if (d2 < bd) { bd = d2; best = i; }
    }
  }
  const dx = x - T.x[best], dz = z - T.z[best];
  return { i: best, s: best * T.step + dx * T.tx[best] + dz * T.tz[best], d: dx * T.rx[best] + dz * T.rz[best] };
}
// Posición y altura de un punto dado por (s, d)
export function trackPoint(T, s, d = 0) {
  const f = ((s / T.step) % T.N + T.N) % T.N, i = Math.floor(f) % T.N, j = (i + 1) % T.N, t = f - Math.floor(f);
  const rx = T.rx[i] + (T.rx[j] - T.rx[i]) * t, rz = T.rz[i] + (T.rz[j] - T.rz[i]) * t;
  return { x: T.x[i] + (T.x[j] - T.x[i]) * t + rx * d, z: T.z[i] + (T.z[j] - T.z[i]) * t + rz * d, y: T.y[i] + (T.y[j] - T.y[i]) * t, h: T.hd[i], i };
}
const wrapS = (T, ds) => { ds %= T.L; if (ds > T.L / 2) ds -= T.L; else if (ds < -T.L / 2) ds += T.L; return ds; };

// ---------- Carrera ----------
// defs: [{ id, bot, team }] en el orden de la parrilla (el primero sale delante).
// opt: { laps, free } — free: ensayo libre, sin vueltas ni meta.
export class Race {
  constructor(defs, opt = {}) {
    const T = this.T = TRACK;
    this.laps = opt.laps || LAPS;
    this.free = !!opt.free;
    this.lv = opt.lv === 0 || opt.lv === 2 ? opt.lv : 1;   // dificultad de los bots: 0 fácil, 1 normal, 2 difícil
    this.t = 0;
    this.phase = 'grid';      // grid (parados) → race → done
    this.endAt = 0;
    this.events = [];
    this.cocos = [];
    this.ground = [];         // charcos de miel y guindillas en el suelo
    this.gid = 1;
    this.boxes = T.boxes.map((b) => ({ ...b, t: 0 }));
    this.karts = defs.map((def, i) => {
      // Parrilla de dos en dos, escalonada, detrás de la meta
      const back = 5 + Math.floor(i / 2) * 6 + (i % 2) * 2.4, d = (i % 2 ? 0.48 : -0.48) * HALF;
      const p = trackPoint(T, T.L - back, d);
      const loc = locate(T, p.x, p.z, -1);
      return {
        i, id: def.id, bot: !!def.bot, team: def.team ?? i, auto: !!def.bot,
        x: p.x, z: p.z, y: p.y, h: T.hd[loc.i], v: 0, steer: 0, slide: 0, spin: 0, fall: 0,
        in: { s: 0, d: 0, u: 0 }, uSeen: 0,
        idx: loc.i, s: loc.s, d: loc.d, prog: -back, lap: 1, lapMax: 1, fin: 0, place: i + 1, off: false, wrong: 0,
        stun: 0, stunK: '', prot: 0, boost: 0, mini: 0, miniL: 0, pad: 0, padI: -1, flat: 0, gold: 0, shield: 0, milk: 0, out: 0, outSide: 1, rail: 0,
        drift: 0, driftT: 0, item: null, vk: 1, hits: 0,
        ai: { t: Math.random() * 9, ph: Math.random() * 6, lane: d, lane0: d, laneT: 1 + Math.random() * 3, drifty: Math.random() < BOT.derrapa[def.bot ? this.lv : 1], hold: false, see: BOT.ve[def.bot ? this.lv : 1], malT: 0, mal: 0, useT: 0, pressT: 0, seen: {} },
      };
    });
    this.place();
  }
  ev(k, i, o) { this.events.push({ k, i, ...o }); }
  start() { if (this.phase === 'grid') { this.phase = 'race'; this.t = 0; } }
  input(i, s, d, u) {
    const k = this.karts[i];
    if (!k || k.auto) return;
    k.in.s = clamp(Number(s) || 0, -1, 1); k.in.d = d ? 1 : 0;
    if (Number.isFinite(u)) k.in.u = u;
  }

  step(dt) {
    if (this.phase !== 'race') {
      // Parados en la parrilla: las pulsaciones del objeto no se acumulan
      for (const k of this.karts) k.uSeen = k.in.u;
      return;
    }
    this.t += dt;
    for (const k of this.karts) if (k.auto) this.think(k, dt);
    for (const k of this.karts) {
      if (k.in.u !== k.uSeen) { k.uSeen = k.in.u; this.use(k); }
      this.drive(k, dt);
    }
    this.bumps();
    this.items(dt);
    this.place();
    if (!this.free) {
      const left = this.karts.filter((k) => !k.fin).length;
      if (!left || (this.endAt && this.t >= this.endAt)) { this.phase = 'done'; this.ev('done', -1); }
    }
  }

  // ---------- Conducción ----------
  drive(k, dt) {
    const T = this.T;
    for (const f of ['prot', 'boost', 'mini', 'pad', 'flat', 'gold', 'shield', 'milk']) if (k[f] > 0) k[f] = Math.max(0, k[f] - dt);
    if (k.item && k.item.roll > 0) { k.item.roll -= dt; if (k.item.roll <= 0) { k.item.roll = 0; this.ev('ready', k.i, { it: k.item.k }); } }
    if (k.out > 0) {
      // Fuera de la pista: medio segundo saliéndose (la vista se va a negro) y medio recolocado y parado
      const was = k.out;
      k.out -= dt;
      if (was > OUT_T / 2) {
        k.v = Math.max(0, k.v - 26 * dt);
        k.x += Math.sin(k.h) * k.v * dt; k.z += Math.cos(k.h) * k.v * dt;
        k.fall += dt;
        if (k.out <= OUT_T / 2) {
          const i = k.idx, d = k.outSide * (HALF - 1.6);
          k.x = T.x[i] + T.rx[i] * d; k.z = T.z[i] + T.rz[i] * d; k.y = T.y[i]; k.h = T.hd[i];
          k.v = 0; k.steer = 0; k.slide = 0; k.fall = 0; k.spin = 0; k.stun = 0; k.rail = 0;
          const loc = locate(T, k.x, k.z, i); this.advance(k, loc);
          this.ev('back', k.i);
        }
      }
      if (k.out <= 0) { k.out = 0; k.prot = Math.max(k.prot, 1); }
      return;
    }
    if (k.stun > 0) {
      k.stun -= dt;
      k.v = Math.max(0, k.v - (k.stunK === 'banana' ? 7 : 13) * dt);
      k.spin += dt * Math.PI * 4;
      k.slide *= Math.max(0, 1 - dt * 8);
      if (k.stun <= 0) { k.stun = 0; k.spin = 0; }
    } else {
      const tgt = clamp(k.in.s, -1, 1);
      // Volante progresivo: primero se deshace lo que sobra (rápido) y después se gira hacia donde se pide (más despacio)
      {
        let st = k.steer, left = dt;
        if (st !== 0 && (tgt * st <= 0 || Math.abs(tgt) < Math.abs(st))) {
          const goal = tgt * st > 0 ? tgt : 0, need = Math.abs(st - goal), can = STEER_OUT * left;
          if (can >= need) { st = goal; left -= need / STEER_OUT; } else { st += Math.sign(goal - st) * can; left = 0; }
        }
        if (left > 0) st += clamp(tgt - st, -STEER_IN * left, STEER_IN * left);
        k.steer = st;
      }
      const wantD = !!k.in.d && k.v > 8;
      if (wantD && !k.drift) {
        // Hace falta pulsar un lado: el derrape empieza con un saltito hacia ahí
        if (Math.abs(tgt) > 0.3) { k.drift = Math.sign(tgt); k.driftT = 0; this.ev('drift', k.i); }
      } else if (!wantD && k.drift) {
        // Al soltar, otro saltito, el kart se endereza y sale con el turbo que haya cargado
        const n = driftLevel(k.driftT);
        if (n) { k.mini = MINI_T[n]; k.miniL = n; this.ev('mini', k.i, { n }); }
        this.ev('undrift', k.i, { n }); k.drift = 0; k.driftT = 0;
      }
      let turn = k.steer * TURN, yaw = FOLLOW * T.k[k.idx] * k.v * Math.max(0, Math.cos(wrapA(k.h - T.hd[k.idx])));
      if (k.drift) {
        const was = driftLevel(k.driftT);
        if (!(k.rail > 0)) k.driftT += dt;   // rozando un quitamiedos el turbo no se carga
        const n = driftLevel(k.driftT); if (n > was) this.ev('charged', k.i, { n });
        // El lado contrario no cuenta hasta soltar el derrape
        turn = k.drift * (DRIFT_B + (TURN_D - DRIFT_B) * Math.max(0, k.steer * k.drift));
      }
      // Ayuda del borde: si el kart se va hacia fuera, se le endereza un poco. No conduce sola: sin girar, en una curva te sales igual
      if (!(k.ai.mal > 0)) {
        const over = Math.abs(k.d) - (HALF - ASSIST_W), side = Math.sign(k.d);
        if (over > 0 && (Math.sin(k.h) * T.rx[k.idx] + Math.cos(k.h) * T.rz[k.idx]) * side > -0.04) {
          const fade = Math.abs(k.d) <= HALF ? 1 : Math.max(0, 1 - (Math.abs(k.d) - HALF) / SHOULDER);
          turn -= side * ASSIST_K * Math.min(1, over / ASSIST_W) * fade * (k.steer * side > 0.3 ? 0.3 : 1);
        }
      }
      // Muy cruzado (tras un golpe o un trompo), volver a ponerse derecho cuesta menos
      const rel = wrapA(k.h - T.hd[k.idx]);
      if (turn * rel > 0) turn *= 1 + clamp((Math.abs(rel) - 0.3) / 0.4, 0, 1);
      k.h = wrapA(k.h + (yaw - turn * Math.min(1, k.v / 9)) * dt);
      k.slide += (-k.drift * (SLIDE0 + SLIDE_S * clamp(k.steer * k.drift, 0, 1)) - k.slide) * Math.min(1, dt * SLIDE_W);
      const fast = k.boost > 0 || k.gold > 0 || k.mini > 0 || k.pad > 0;
      let vm = VMAX * k.vk * Math.max(k.gold > 0 ? GOLD_K : 1, k.boost > 0 ? BOOST_K : 1, k.mini > 0 ? MINI_K[k.miniL] || 1 : 1, k.pad > 0 ? PAD_K : 1);
      if (k.flat > 0) vm *= FLAT_K;
      vm *= k.drift ? DRIFT_V - DRIFT_SC * Math.max(0, k.steer * k.drift) ** 2 : 1 - SCRUB * k.steer * k.steer;
      if (k.off) vm *= fast ? 0.85 : 0.6;
      if (k.rail > 0) vm *= RAIL_K;
      if (k.v < vm) k.v = Math.min(vm, k.v + ACC * (fast ? 2.2 : 1) * (1 - 0.45 * k.v / vm) * dt);
      else k.v = Math.max(vm, k.v - 9 * dt);
    }
    k.x += Math.sin(k.h) * k.v * dt; k.z += Math.cos(k.h) * k.v * dt;
    const loc = locate(T, k.x, k.z, k.idx);
    this.advance(k, loc);
    // Quitamiedos: la barrera devuelve el kart a la pista. Del golpe se pierde más velocidad cuanto más de frente llega,
    // y después el kart queda paralelo a la barrera para seguir rozándola (más despacio) o separarse.
    if (k.rail > 0) k.rail -= dt;
    const lim = k.d < 0 ? T.railL[k.idx] : T.railR[k.idx];
    if (lim > 0 && Math.abs(k.d) > lim) {
      const i = k.idx, side = k.d < 0 ? -1 : 1, rx = T.rx[i], rz = T.rz[i], over = Math.abs(k.d) - lim;
      k.x -= rx * side * over; k.z -= rz * side * over; k.d = side * lim;
      const lat = (Math.sin(k.h) * rx + Math.cos(k.h) * rz) * side;   // > 0: el morro apunta hacia fuera
      if (lat > 0) {
        if (!(k.rail > 0)) { k.v *= 1 - 0.5 * lat; this.ev('rail', k.i, { f: lat, side }); }
        const along = Math.sin(k.h) * T.tx[i] + Math.cos(k.h) * T.tz[i];
        const dh = wrapA((along >= -0.3 ? T.hd[i] : T.hd[i] + Math.PI) - k.h);
        k.h = wrapA(k.h + Math.sign(dh) * Math.min(Math.abs(dh), (5 + 9 * Math.abs(dh)) * dt));
      }
      k.rail = RAIL_T;
    }
    k.off = Math.abs(k.d) > HALF;
    // ¿Sentido contrario?
    const along = Math.sin(k.h) * T.tx[k.idx] + Math.cos(k.h) * T.tz[k.idx];
    k.wrong = along < -0.25 && k.v > 3 ? k.wrong + dt : 0;
    if (Math.abs(k.d) > EDGE) {
      k.out = OUT_T; k.outSide = Math.sign(k.d) || 1; k.fall = 0;
      k.drift = 0; k.driftT = 0; k.boost = 0; k.mini = 0; k.pad = 0;
      // Al caerse se pierde todo: los objetos que llevaba y lo que tuviera puesto (escudo, cabrita dorada…)
      k.item = null; k.shield = 0; k.gold = 0; k.milk = 0; k.flat = 0;
      this.ev('out', k.i);
    }
  }
  advance(k, loc) {
    const T = this.T;
    k.prog += wrapS(T, loc.s - k.s);
    k.idx = loc.i; k.s = loc.s; k.d = loc.d; k.y = yAt(T, loc.s);
    if (this.free || k.fin) return;
    const lap = clamp(Math.floor(k.prog / T.L) + 1, 1, this.laps);
    if (lap > k.lapMax) { k.lapMax = lap; this.ev('lap', k.i, { lap }); }
    k.lap = k.lapMax;
    if (k.prog >= this.laps * T.L) {
      k.fin = this.t; k.auto = true; k.item = null; k.milk = 0;
      k.ai.drifty = false; k.ai.mal = 0;
      if (!this.endAt) this.endAt = this.t + END_AFTER;
      this.place();
      this.ev('finish', k.i, { place: k.place });
    }
  }

  // Choques entre karts: se apartan; el de la cabrita dorada aplasta a quien toca
  bumps() {
    const K = this.karts;
    for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) {
      const p = K[a], q = K[b];
      if (p.out > 0 || q.out > 0) continue;
      const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz), min = R_KART * 2;
      if (dist >= min || dist < 1e-4) continue;
      const nx = dx / dist, nz = dz / dist, push = (min - dist) / 2;
      p.x -= nx * push; p.z -= nz * push; q.x += nx * push; q.z += nz * push;
      const vp = p.v, vq = q.v;
      p.v = vp * 0.92 + vq * 0.08; q.v = vq * 0.92 + vp * 0.08;
      if (p.team !== q.team) {
        if (p.gold > 0 && q.gold <= 0) this.squash(q, p.i);
        else if (q.gold > 0 && p.gold <= 0) this.squash(p, q.i);
      }
      if (Math.abs(vp - vq) > 3 && !(p.bumpT > this.t)) { p.bumpT = q.bumpT = this.t + 0.6; this.ev('bump', p.i, { o: q.i }); }
    }
  }

  // La cabrita dorada pasa por encima: dos segundos pequeño, aplastado y algo más lento (sin perder el control)
  squash(k, by) {
    if (k.out > 0 || k.fin || k.flat > 0) return;
    if (k.shield > 0) { this.ev('block', k.i, { kind: 'gold' }); return; }
    if (k.prot > 0) return;
    k.flat = FLAT_T; k.drift = 0; k.driftT = 0; k.boost = 0; k.mini = 0; k.pad = 0; k.v *= 0.7;
    if (this.karts[by]) this.karts[by].hits++;
    this.ev('flat', k.i, { by });
  }
  // Golpe a un kart. Devuelve 'hit' (aturdido), 'block' (lo paró el escudo o la cabrita) o '' (no le afecta).
  hit(k, kind, by) {
    if (k.out > 0 || k.fin) return '';
    if (k.gold > 0 || k.shield > 0) { this.ev('block', k.i, { kind }); return 'block'; }
    if (k.prot > 0) return '';
    k.stun = STUN_T; k.stunK = kind; k.prot = STUN_T + PROT_T;   // protegido hasta 1,5 s después de recuperarse
    k.drift = 0; k.driftT = 0; k.boost = 0; k.mini = 0; k.pad = 0;
    k.v = kind === 'banana' ? Math.max(k.v * 0.6, 7) : k.v * 0.35;
    // Las guindillas que llevaba se quedan en el suelo, separadas
    if (k.item && k.item.k === 'chili') {
      const n = k.item.n;
      for (let j = 0; j < n; j++) {
        const side = n === 1 ? 0 : (j ? 1 : -1) * 1.8;
        this.drop('chili', k.x - Math.cos(k.h) * side - Math.sin(k.h) * 1.2, k.z + Math.sin(k.h) * side - Math.cos(k.h) * 1.2, k, CHILI_GROUND_T, 0.6);
      }
      k.item = null;
    }
    if (by >= 0 && this.karts[by] && by !== k.i) this.karts[by].hits++;
    this.ev('hit', k.i, { kind, by });
    return 'hit';
  }
  drop(kind, x, z, k, life, arm) {
    const loc = locate(this.T, x, z, k.idx, 6, 6);
    // Nunca fuera de la pista
    const i = loc.i, T = this.T;
    const d = clamp(loc.d, -(T.railL[i] > 0 ? T.railL[i] + 0.2 : EDGE - 0.8), T.railR[i] > 0 ? T.railR[i] + 0.2 : EDGE - 0.8);
    const g = { id: this.gid++, k: kind, x: T.x[i] + T.rx[i] * d + T.tx[i] * (loc.s - i * T.step), z: T.z[i] + T.rz[i] * d + T.tz[i] * (loc.s - i * T.step), y: yAt(T, loc.s), s: loc.s, d, own: k.i, team: k.team, arm, life };
    this.ground.push(g);
    return g;
  }

  // ---------- Usar el objeto ----------
  use(k) {
    const it = k.item;
    if (!it || it.roll > 0 || k.stun > 0 || k.out > 0 || k.fin) return;
    const fx = Math.sin(k.h), fz = Math.cos(k.h);
    if (it.k === 'banana') {
      this.drop('banana', k.x - fx * 2.3, k.z - fz * 2.3, k, 1e9, 0.5);
      it.n--;
    } else if (it.k === 'coco') {
      this.cocos.push({ id: this.gid++, x: k.x + fx * 1.6, z: k.z + fz * 1.6, y: k.y, vx: fx * COCO_V, vz: fz * COCO_V, idx: k.idx, own: k.i, team: k.team, grace: 0.45, b: 0, life: 12, rot: 0 });
      it.n--;
    } else if (it.k === 'chili') {
      k.boost = BOOST_T; it.n--;
    } else if (it.k === 'shield') {
      k.shield = SHIELD_T; it.n = 0;
    } else if (it.k === 'gold') {
      k.gold = GOLD_T; it.n = 0;
    } else if (it.k === 'milk') {
      it.n = 0;
      const got = [];
      for (const o of this.karts) {
        if (o === k || o.team === k.team || o.fin) continue;
        if (o.shield > 0 || o.gold > 0) { this.ev('block', o.i, { kind: 'milk' }); continue; }
        o.milk = MILK_T; got.push(o.i);
      }
      this.ev('milk', k.i, { got });
    }
    this.ev('use', k.i, { it: it.k, left: it.n });
    if (it.n <= 0) k.item = null;
  }

  // ---------- Cajas, objetos del suelo y cocos ----------
  items(dt) {
    const T = this.T, K = this.karts;
    for (const b of this.boxes) {
      if (b.t > 0) { b.t -= dt; if (b.t <= 0) { b.t = 0; this.ev('box', -1, { b: this.boxes.indexOf(b) }); } continue; }
      for (const k of K) {
        if (k.item || k.out > 0 || k.fin) continue;
        const dx = k.x - b.x, dz = k.z - b.z;
        if (dx * dx + dz * dz > 1.75 * 1.75) continue;
        b.t = BOX_T;
        const it = rollItem(k.place, K.length);
        k.item = { k: it, n: ITEM_N[it], roll: ROLL_T };
        this.ev('pick', k.i, { b: this.boxes.indexOf(b) });
        break;
      }
    }
    // Placas de turbo: cuentan si está encima un trozo de la carrocería (al menos un 15 % del ancho del kart; solo una rueda no vale)
    T.pads.forEach((p, n) => {
      for (const k of K) {
        if (k.out > 0 || k.fin || k.stun > 0) continue;
        const ds = wrapS(T, k.s - p.s), on = Math.abs(ds) < PAD_L / 2 + 0.9 && Math.abs(k.d - p.d) < PAD_W / 2 + R_KART - 0.15 * 2 * R_KART;
        if (on && k.padI !== n) { k.padI = n; k.pad = PAD_T; k.v = Math.max(k.v, VMAX * k.vk * 1.05); this.ev('pad', k.i, { p: n }); } else if (k.padI === n && Math.abs(ds) > 12) k.padI = -1;
      }
    });
    // Suelo
    for (let n = this.ground.length - 1; n >= 0; n--) {
      const g = this.ground[n];
      g.life -= dt; if (g.arm > 0) g.arm -= dt;
      if (g.life <= 0) { this.ground.splice(n, 1); this.ev('gone', -1, { g: g.id }); continue; }
      for (const k of K) {
        if (k.out > 0 || k.fin) continue;
        const dx = k.x - g.x, dz = k.z - g.z;
        if (dx * dx + dz * dz > 1.45 * 1.45) continue;
        if (g.k === 'chili') {
          if (k.stun > 0 || g.arm > 0) continue;
          k.boost = BOOST_T;
          this.ground.splice(n, 1);
          this.ev('chili', k.i, { g: g.id });
          break;
        }
        if (g.own === k.i ? g.arm > 0 : g.team === k.team) continue;   // el tuyo te afecta (pasado un instante); el de tu compañero, no
        const r = this.hit(k, 'banana', g.own);
        if (r) { this.ground.splice(n, 1); this.ev('gone', k.i, { g: g.id, r }); break; }
      }
    }
    // Cocos
    for (let n = this.cocos.length - 1; n >= 0; n--) {
      const c = this.cocos[n];
      c.life -= dt; if (c.grace > 0) c.grace -= dt;
      c.x += c.vx * dt; c.z += c.vz * dt; c.rot += dt * 14;
      const loc = locate(T, c.x, c.z, c.idx, 6, 10);
      c.idx = loc.i; c.y = yAt(T, loc.s);
      let dead = c.life <= 0;
      const rl = loc.d < 0 ? T.railL[loc.i] : T.railR[loc.i], wall = rl > 0 ? rl + 0.5 : EDGE - 0.5;
      if (!dead && Math.abs(loc.d) > wall) {
        // Rebote en el borde de la pista o en el quitamiedos (como mucho tres)
        if (c.b >= COCO_BOUNCES) dead = true;
        else {
          c.b++;
          const rx = T.rx[loc.i], rz = T.rz[loc.i], vn = c.vx * rx + c.vz * rz;
          if (vn * loc.d > 0) { c.vx -= 2 * vn * rx; c.vz -= 2 * vn * rz; }
          const over = Math.abs(loc.d) - wall, sg = Math.sign(loc.d);
          c.x -= rx * sg * (over + 0.05); c.z -= rz * sg * (over + 0.05);
          this.ev('bounce', -1, { c: c.id });
        }
      }
      if (!dead) {
        for (let m = this.ground.length - 1; m >= 0; m--) {
          const g = this.ground[m];
          if (g.k !== 'banana') continue;
          const dx = g.x - c.x, dz = g.z - c.z;
          if (dx * dx + dz * dz < 1.2 * 1.2) { this.ground.splice(m, 1); this.ev('gone', -1, { g: g.id, r: 'coco' }); }
        }
        for (const k of K) {
          if (k.out > 0 || k.fin || k.team === c.team && k.i !== c.own) continue;
          if (k.i === c.own && c.grace > 0) continue;
          const dx = k.x - c.x, dz = k.z - c.z;
          if (dx * dx + dz * dz > 1.5 * 1.5) continue;
          if (k.item && k.item.k === 'coco' && k.item.roll <= 0 && k.item.n > 0 && k.gold <= 0 && k.shield <= 0) {
            // Cada coco que llevas dando vueltas para uno que te llega
            k.item.n--; if (k.item.n <= 0) k.item = null;
            this.ev('block', k.i, { kind: 'coco', own: true });
            dead = true; break;
          }
          const r = this.hit(k, 'coco', c.own);
          if (r) { dead = true; break; }
        }
      }
      if (dead) { this.cocos.splice(n, 1); this.ev('cocoEnd', -1, { c: c.id, x: c.x, z: c.z, y: c.y }); }
    }
  }

  // Puestos: primero quien ya ha llegado (por orden de llegada) y luego por distancia recorrida
  place() {
    const o = [...this.karts].sort((a, b) => (a.fin || 1e9) - (b.fin || 1e9) || b.prog - a.prog || a.i - b.i);
    o.forEach((k, n) => { k.place = n + 1; });
    return o;
  }

  // ---------- Bots (y piloto automático de quien ya ha llegado) ----------
  think(k, dt) {
    const T = this.T, a = k.ai, N = T.N;
    a.t += dt;
    a.laneT -= dt;
    if (a.laneT <= 0) { a.laneT = 2.5 + Math.random() * 4; a.lane0 = (Math.random() * 2 - 1) * LANE0; }
    // Despistes: de vez en cuando hace un trompo o no gira a tiempo y se va por fuera de la curva
    if (k.bot && !k.fin && !this.free) this.despista(k, dt);
    // Trazada: por dentro de la curva que viene
    const kA = T.k[(k.idx + 9) % N];
    let lane = a.lane0 * 0.5 - clamp(kA * 55, -1, 1) * (k.drift ? 1.5 : 2.1);
    // Esquivar la miel (no siempre los ve) y karts más lentos
    for (const g of this.ground) {
      if (g.k !== 'banana' || (g.team === k.team && g.own !== k.i)) continue;
      if (a.seen[g.id] === undefined) a.seen[g.id] = Math.random() < a.see;
      if (!a.seen[g.id]) continue;
      const ds = wrapS(T, g.s - k.s);
      if (ds > 0 && ds < 23 && Math.abs(g.d - lane) < 2) lane = clamp(g.d + (g.d > lane ? -2.7 : 2.7), -LANE, LANE);
    }
    // Las placas de turbo: unas veces van a por ellas y otras no
    T.pads.forEach((p, n) => { const ds = wrapS(T, p.s - k.s), id = 'p' + n + '-' + k.lap; if (ds > 0 && ds < 34) { if (a.seen[id] === undefined) a.seen[id] = Math.random() < BOT.placa[this.lv]; if (a.seen[id]) lane = p.d; } });
    for (const o of this.karts) {
      if (o === k || o.out > 0) continue;
      const ds = o.prog - k.prog;
      if (ds > 0 && ds < 8 && Math.abs(o.d - lane) < 2.2 && o.v < k.v + 0.5) lane = clamp(o.d + (o.d > lane ? -2.5 : 2.5), -LANE, LANE);
    }
    if (k.milk > 0) lane += Math.sin(a.t * 2.3 + a.ph) * 3;   // con la leche en los ojos conducen peor
    lane = clamp(lane, -LANE - 0.1, LANE + 0.1);
    if (a.mal > 0) lane = a.malS * (EDGE + 5);
    a.lane += (lane - a.lane) * Math.min(1, dt * (a.mal > 0 ? 7 : 2.5));
    const la = 6 + k.v * 0.45, j = (k.idx + Math.max(2, Math.round(la / T.step))) % N;
    const tx = T.x[j] + T.rx[j] * a.lane - k.x, tz = T.z[j] + T.rz[j] * a.lane - k.z;
    const err = wrapA(Math.atan2(tx, tz) - k.h), gr = Math.min(1, k.v / 9) || 1, kH = T.k[k.idx];
    // Volante: el giro justo para pasar por el punto al que apunta (ni más ni menos)
    const ask = 2 * k.v * Math.sin(err) / Math.max(4, Math.hypot(tx, tz));
    let st = -(ask - FOLLOW * kH * k.v) / (gr * TURN);
    // Derrape en las curvas cerradas y largas: lo aguantan hasta cargar el miniturbo y lo sueltan a la salida
    const kN = T.k[(k.idx + 1) % N], kF = T.k[(k.idx + 8) % N], kFF = T.k[(k.idx + 13) % N];
    const inside = -Math.sign(kN) * k.d;   // > 0: va por el lado de dentro de la curva
    if (!k.drift) {
      const want = a.drifty && a.t > (a.noDrift || 0) && k.v > 13 && Math.abs(kN) > 0.03 && Math.abs(kF) > 0.04 && Math.abs(kFF) > 0.036 && kN * kF > 0 && kF * kFF > 0 && inside < HALF - 3;
      k.in.d = want ? 1 : 0;
      if (want) a.hold = Math.random() < BOT.aguanta[k.bot ? this.lv : 1];   // unas veces aguantan los tres segundos y otras solo la curva
      if (want) st = -Math.sign(kF) * Math.max(0.6, Math.abs(st));   // para arrancar el derrape hay que girar hacia dentro
    } else {
      // Derrapando se conduce igual (el volante solo gira un poco más hacia ese lado). Se suelta a la salida de la curva, o
      // más tarde si esta vez van a por el turbo (entonces esperan a tener la pista recta para soltarlo)
      const need = st * TURN * k.drift, open = Math.abs(kF) < 0.036, full = k.driftT >= DRIFT_CHARGE + 0.05; st = k.drift * clamp((need - DRIFT_B) / (TURN_D - DRIFT_B), 0, 1);
      if (open && (full || !a.hold || driftLevel(k.driftT) < 1) || k.driftT > DRIFT_CHARGE + 2 || inside > HALF - 0.8 || need < -0.12) { k.in.d = 0; a.noDrift = a.t + 1.4; }
    }
    k.in.s = clamp(st, -1, 1);
    // Velocidad: a tope, como todos. Después de llegar a la meta, de paseo; con la leche en los ojos, más despacio
    let vk = k.fin ? 0.72 : k.bot && k.milk > 0 ? 0.9 : 1;
    // Frenada: mira la curva que viene (más lejos cuanto más corre) y no entra más deprisa de lo que da el volante
    {
      let lim = 9, tw = k.drift ? (TURN + TURN_D) / 2 : TURN;
      for (let o = 2, m = Math.round((8 + k.v * 0.75) / T.step); o <= m; o += 2) {
        const c = Math.abs(T.k[(k.idx + o) % N]) * 0.8;   // por dentro de la calzada la curva se abre un poco
        if (c > 0.02) lim = Math.min(lim, Math.sqrt((tw * 0.94 / (c - FOLLOW * c)) ** 2 + 2 * 9 * Math.max(0, (o - 5) * T.step)) / VMAX);
      }
      if (!(a.mal > 0)) vk = Math.min(vk, Math.max(0.6, lim));
    }
    k.vk = vk;
    // Objetos
    const it = k.item;
    if (!it || it.roll > 0 || k.fin) { a.useT = 0; return; }
    if (!a.useT) { const [m, x] = BOT.tarda[k.bot ? this.lv : 1]; a.useT = a.t + m + Math.random() * x; a.apunta = Math.random() < BOT.apunta[k.bot ? this.lv : 1]; }
    a.pressT -= dt;
    if (a.pressT > 0) return;
    let go = a.t >= a.useT;
    if (!go && a.apunta) {
      if (it.k === 'banana') {
        for (const o of this.karts) { const ds = k.prog - o.prog; if (o !== k && o.team !== k.team && ds > 3 && ds < 14 && Math.abs(o.d - k.d) < 2.6) go = true; }
      } else if (it.k === 'coco') {
        const fx = Math.sin(k.h), fz = Math.cos(k.h);
        for (const o of this.karts) {
          if (o === k || o.team === k.team || o.out > 0) continue;
          const dx = o.x - k.x, dz = o.z - k.z, f = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
          if (f > 4 && f < 30 && side < 1.6) go = true;
        }
      } else if (it.k === 'chili') {
        let straight = true;
        for (let o = 0; o < 16; o++) if (Math.abs(T.k[(k.idx + o) % N]) > 0.014) { straight = false; break; }
        go = straight && a.t > a.useT - 3.5;
      } else if (it.k === 'shield') {
        for (const c of this.cocos) if (c.team !== k.team && Math.hypot(c.x - k.x, c.z - k.z) < 16) go = true;
      } else go = a.t > a.useT - 4;
    }
    if (go) { k.in.u++; a.pressT = 0.6 + Math.random() * 0.6; a.useT = 0; }
  }
  // Un despiste: trompo (gira sobre sí mismo un segundo) o salirse por fuera en una curva sin quitamiedos
  despista(k, dt) {
    const T = this.T, a = k.ai, N = T.N, [m, x] = BOT.falla[this.lv];
    if (a.mal > 0) { a.mal -= dt; if (k.out > 0 || k.stun > 0 || k.rail > 0) a.mal = 0; return; }
    if (!a.malT) a.malT = a.t + m * (0.6 + Math.random() * 0.6) + Math.random() * x;
    if (a.t < a.malT || k.out > 0 || k.stun > 0 || k.gold > 0 || k.shield > 0 || k.prot > 0 || k.v < 12) return;
    if (a.quiere === undefined) a.quiere = Math.random() < BOT.trompo[this.lv] ? 'trompo' : 'fuera';
    if (a.quiere === 'fuera') {   // espera a una curva sin barrera por fuera; si tarda en llegar, acaba en trompo
      const c = T.k[(k.idx + 6) % N], s = Math.sign(c), ab = (o) => (s < 0 ? T.railL : T.railR)[(k.idx + o) % N] > 0;
      if (Math.abs(c) > 0.018 && !ab(4) && !ab(10) && !ab(16) && !ab(22)) { a.mal = 1.7; a.malS = s; } else if (a.t < a.malT + 7) return;
    }
    if (!(a.mal > 0)) { k.stun = STUN_T; k.stunK = 'banana'; k.prot = STUN_T + PROT_T; k.drift = 0; k.driftT = 0; k.boost = k.mini = k.pad = 0; k.v = Math.max(k.v * 0.45, 6); this.ev('trompo', k.i); }
    a.malT = 0; a.quiere = undefined;
  }
}

// Clasificación de equipos (índices de mg.tm, del mejor al peor) a partir de los puestos.
// todos: orden de llegada · 2v2: 3, 2, 1 y 0 puntos según el puesto; gana la pareja que más suma y puede haber empate (rank.pos = [1, 1])
// 1vN: el que va solo gana si queda 1.º o 2.º (contra dos, solo si queda 1.º) · reto: quien llega antes.
export const PTS = [3, 2, 1, 0];
export function teamRank(mode, tm, placeOf) {
  if (mode === '2v2') {
    const sum = tm.map((ids) => ids.reduce((a, id) => a + (PTS[placeOf(id) - 1] || 0), 0)), r = sum[1] > sum[0] ? [1, 0] : [0, 1];
    if (sum[0] === sum[1]) r.pos = [1, 1];
    return r;
  }
  if (mode === '1vN') {
    const need = tm[1].length >= 3 ? 2 : 1;
    return placeOf(tm[0][0]) <= need ? [0, 1] : [1, 0];
  }
  return tm.map((ids, i) => ({ i, p: Math.min(...ids.map(placeOf)) })).sort((a, b) => a.p - b.p).map((o) => o.i);
}
