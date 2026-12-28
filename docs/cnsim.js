// Canoas Perdidas: reglas puras (sin dibujo), para poder probarlas aparte.
// El río se parte en tres caminos. Las primeras rondas hay dos buenos y uno malo; después, solo uno bueno.
// Quien entra en un camino malo se va al agua y queda fuera. Si caen a la vez todos los que quedan,
// esa ronda no cuenta. Gana la última canoa a flote (o el último bando con alguna).
export const SAFE2 = 4;     // rondas con dos caminos buenos y uno malo
export const MAX_RD = 12;   // tope de rondas: si aún quedan varios, se reparten el premio
export const OK = 0, LOG = 1, FALL = 2;   // camino libre, tronco cruzado o catarata

// Qué hay en cada camino en la ronda rd (1, 2, 3…): [izquierda, medio, derecha].
export function layout(rd, rnd = Math.random) {
  const lay = [OK, OK, OK];
  const good = Math.floor(rnd() * 3);
  if (rd <= SAFE2) {
    let bad = Math.floor(rnd() * 2);
    if (bad >= good) bad++;
    lay[bad] = rnd() < 0.5 ? LOG : FALL;
  } else {
    // dos malos: un tronco y una catarata, para que se vean las dos cosas
    const first = rnd() < 0.5 ? LOG : FALL;
    let k = 0;
    for (let c = 0; c < 3; c++) if (c !== good) lay[c] = k++ ? (first === LOG ? FALL : LOG) : first;
  }
  return lay;
}

// ---------- Versión sorpresa «¡Rápidos!» ----------
// Sin niebla ni secretos: río abajo cada vez más deprisa, esquivando lo que viene. Cada 18 metros hay algo que esquivar: dos filas
// en el río abierto (rocas, troncos a la deriva y cocodrilos) y luego la bifurcación, con sus troncos y sus cataratas, donde ya no se
// puede cambiar de camino hasta que se sale. Cada canoa aguanta un golpe con su flotador; al segundo, fuera. Gana la última a flote.
// Medidas en «coordenadas de río»: x, de lado a lado; d, metros río abajo.
export const ROCA = 3, RAMA = 4, COCO = 5;                          // estorbos del río abierto: roca, tronco a la deriva y cocodrilo
export const VID_R = 2, TOPE_R = 90, AGUA_R = 1.6, INV_R = 2.2;     // golpes hasta quedar fuera, segundos como mucho, los que se pasan en el agua y los de respiro al volver
const PASO = 18, PROA = 1.7, LAT = 21, ANCHO = 2.15;                // metros entre filas, lo que sobresale la proa, metros por segundo de lado y a cuánto del centro del estorbo se choca
export const velR = (t) => 12 + 15 * Math.min(1, t / 62);           // metros por segundo río abajo a los t segundos
// Cuánto fallan los bots en cada fila: [al principio, a toda velocidad], en fácil, normal y difícil
const FALLO = [[0.05, 0.3], [0.02, 0.19], [0.006, 0.12]];
const az = (a, rnd) => a[Math.floor(rnd() * a.length)], L3 = [0, 1, 2];
// Qué hay en cada camino en la fila n (0, 1, 2…): [izquierda, medio, derecha]. antes: lo que había en la fila anterior.
// Siempre queda alguno libre, y casi siempre toca moverse: lo que estaba libre deja de estarlo.
export function fila(n, antes, tipos, rnd = Math.random) {
  const l = [0, 0, 0], libres = L3.filter((k) => !antes || !antes[k]);
  if (n > 3 && rnd() < Math.min(0.85, 0.1 + n * 0.032)) {
    const libre = az(rnd() < 0.85 && libres.length === 1 ? L3.filter((k) => k !== libres[0]) : L3, rnd);
    for (const k of L3) if (k !== libre) l[k] = az(tipos, rnd);
  } else l[az(rnd() < 0.75 ? libres : L3, rnd)] = az(tipos, rnd);
  return l;
}
// ids: quién juega. rio: dónde está cada bifurcación y lo que mide (tip(i), fork, lo que hay hasta el tronco y hasta la catarata) y lo que separa los caminos (ch)
export function nuevoRap(ids, rio, rnd = Math.random) {
  const g = { t: 0, d: 0, v: velR(0), rio, rnd, filas: [], ev: [], can: [] };
  const sale = ids.length === 1 ? [1] : ids.length === 2 ? [0, 2] : [0, 1, 2, 1];
  g.can = ids.map((id, i) => ({ id, i, bot: null, want: sale[i % 4], x: (sale[i % 4] - 1) * rio.ch, z: 0, tx: 0, tz: 0, k: 1, vi: VID_R, out: 0, agua: 0, inv: 0, fk: -1, sal: 0, mal: null, n: 0, bd: -1, lead: 1.1 }));
  return g;
}
// La fila n: { n, s: a qué altura del río, bl: lo que hay, i: su bifurcación (o −1) }
export function filaR(g, n) {
  while (g.filas.length <= n) {
    const m = g.filas.length, j = m % 3, i = Math.floor(m / 3), fk = j === 2;
    g.filas.push({ n: m, s: g.rio.tip(i) - (2 - j) * PASO, bl: fila(m, m ? g.filas[m - 1].bl : null, fk ? [LOG, FALL] : [ROCA, RAMA, COCO], g.rnd), i: fk ? i : -1 });
  }
  return g.filas[n];
}
const cerca = (k, bl) => L3.filter((q) => !bl[q]).sort((a, b) => Math.abs(a - k) - Math.abs(b - k))[0];
// Por dónde va: por donde quiere, salvo dentro de la bifurcación o, recién vuelto del agua, si ahí hay algo (la corriente le aparta)
function camino(g, r) {
  if (r.fk >= 0) return r.fk;
  const q = filaR(g, r.n);
  if (r.inv > 0 && q.bl[r.want] && q.s - (g.d - r.z + PROA) < 22) { r.inv = Math.max(r.inv, 0.35); return cerca(r.want, q.bl); }
  return r.want;
}
function golpe(g, r, q, k) {
  r.vi--; r.agua = AGUA_R; r.mal = null; r.fk = -1; r.inv = 0;
  if (r.vi <= 0) r.out = q.n + 1;
  g.ev.push({ k: 'golpe', id: r.id, q: k, i: q.i, s: g.d - r.z, x: r.x, fuera: r.vi <= 0 });
}
function vuelve(g, r) {
  while (filaR(g, r.n).s < g.d + 1) r.n++;
  const q = r.n ? g.filas[r.n - 1] : null, sig = filaR(g, r.n), dentro = q && q.i >= 0 && g.d < q.s + g.rio.fork - 1 ? q : sig.i >= 0 && sig.s - g.d < 8 ? sig : null;
  r.agua = 0; r.inv = INV_R; r.z = 3.4;
  if (dentro) { r.fk = cerca(r.want, dentro.bl); r.sal = dentro.s + g.rio.fork - 1; if (dentro === sig) r.n++; }   // vuelve por un camino bueno
  r.x = ((r.fk >= 0 ? r.fk : r.want) - 1) * g.rio.ch; r.bd = -1;
  g.ev.push({ k: 'vuelve', id: r.id });
}
const enAgua = (r) => r.vi <= 0 || r.agua > 0;
// Cada uno a su camino; si coinciden, van de dos en dos y en fila
export function acomoda(g) {
  const L = [[], [], []];
  for (const r of g.can) if (!enAgua(r)) { const k = camino(g, r); if (k !== r.k) { r.k = k; g.ev.push({ k: 'cambia', id: r.id }); } L[k].push(r); }
  L.forEach((l, k) => l.forEach((r, j) => { r.tx = (k - 1) * g.rio.ch + (l.length === 1 ? 0 : j % 2 ? 1.05 : -1.05); r.tz = (j >> 1) * 3 + (j % 2) * 0.9; }));
}
export function pasoRap(g, dt) {
  const { ch } = g.rio;
  g.t += dt; g.v += (velR(g.t) - g.v) * Math.min(1, dt * 3); g.d += g.v * dt;
  for (const r of g.can) if (!enAgua(r)) {
    const q = filaR(g, r.n);
    if (r.bot !== null && r.bd !== r.n && r.fk < 0 && q.s - (g.d - r.z + PROA) < r.lead * g.v) {
      const f = FALLO[r.bot] || FALLO[1], p = f[0] + (f[1] - f[0]) * Math.min(1, Math.max(0, (g.v - 12) / 15)), malos = L3.filter((k) => q.bl[k]);
      r.bd = r.n; r.lead = 0.75 + g.rnd() * 0.55;
      r.want = g.rnd() < p ? (q.bl[r.want] ? r.want : az(malos, g.rnd)) : cerca(r.want + (g.rnd() - 0.5) * 0.2, q.bl);
    }
  }
  acomoda(g);
  for (const r of g.can) {
    if (r.vi <= 0) continue;
    if (r.agua > 0) { if ((r.agua -= dt) <= 0) vuelve(g, r); continue; }
    if (r.inv > 0) r.inv -= dt;
    const dx = (r.tx - r.x) * Math.min(1, dt * 16), mx = LAT * dt; r.x += Math.max(-mx, Math.min(mx, dx)); r.z += (r.tz - r.z) * Math.min(1, dt * 2.5);
    const pos = g.d - r.z + PROA;
    if (r.fk >= 0 && pos >= r.sal) r.fk = -1;
    for (let q = filaR(g, r.n); pos >= q.s && !enAgua(r); q = filaR(g, r.n)) {
      r.n++;
      if (q.i >= 0) {        // entra en la bifurcación: se queda en el camino que tiene delante hasta salir
        const k = r.x < -ch / 2 ? 0 : r.x > ch / 2 ? 2 : 1;
        r.fk = q.bl[k] && r.inv > 0 ? cerca(k, q.bl) : k; r.sal = q.s + g.rio.fork - 1;
        if (q.bl[r.fk]) r.mal = { q, k: q.bl[r.fk], s: q.s + (q.bl[r.fk] === FALL ? g.rio.pozo : g.rio.tronco) };
      } else if (r.inv <= 0) { const k = L3.find((c) => q.bl[c] && Math.abs(r.x - (c - 1) * ch) < ANCHO); if (k !== undefined) golpe(g, r, q, q.bl[k]); }
    }
    if (r.mal && pos >= r.mal.s) golpe(g, r, r.mal.q, r.mal.k);
  }
  return g;
}
// Se acaba cuando solo queda un bando. Quien iba a chocar en la misma fila que el último en caer (o ya está dentro de su camino malo) choca antes: es un empate
export function finRap(g, tm) {
  if (g.t >= TOPE_R) return true;
  if (tm.filter((t) => t.some((id) => g.can.find((r) => r.id === id).vi > 0)).length > 1) return false;
  const ult = Math.max(...g.can.map((r) => r.out));
  return g.can.every((r) => enAgua(r) || (r.n >= ult && !r.mal));
}
// Clasificación: primero quien sigue a flote (con flotador, mejor) y luego quien más lejos llegó. Los que caen en la misma fila empatan.
export function clasRap(g, tm) {
  const val = tm.map((t) => Math.max(...t.map((id) => { const r = g.can.find((q) => q.id === id); return r.vi > 0 ? 1e6 + r.vi : r.out; })));
  const rank = tm.map((_, i) => i).sort((a, b) => val[b] - val[a] || a - b), pos = [];
  rank.forEach((ti, i) => pos.push(i > 0 && val[ti] === val[rank[i - 1]] ? pos[i - 1] : i + 1));
  return { rank, pos };
}

// tm: bandos como listas de jugadores (mg.tm). En «uno contra todos», quien va solo lleva un flotador: aguanta una caída.
export function newRace(tm, mode) {
  const ids = tm.flat();
  const team = {}, lives = {};
  tm.forEach((t, ti) => t.forEach((id) => { team[id] = ti; lives[id] = 1; }));
  if (mode === '1vN' && tm[0].length === 1 && tm.length === 2) lives[tm[0][0]] = 2;
  return { tm, ids, team, lives, out: {}, rd: 0, nul: 0, over: false };
}
export const afloat = (race) => race.ids.filter((id) => race.lives[id] > 0);

// Resuelve una ronda. picks: { jugador: 0 | 1 | 2 }; lay: lo que devuelve layout().
// Devuelve { rd, fell: los que se van al agua, nul: si la ronda no cuenta, out: los que quedan fuera, saved: los que gastan el flotador }.
export function resolve(race, picks, lay) {
  race.rd++;
  const up = afloat(race);
  const fell = up.filter((id) => lay[picks[id]] !== OK);
  const res = { rd: race.rd, fell, nul: false, out: [], saved: [] };
  if (fell.length && fell.length === up.length) { res.nul = true; race.nul++; }
  else for (const id of fell) {
    if (--race.lives[id] <= 0) { race.out[id] = race.rd; res.out.push(id); } else res.saved.push(id);
  }
  const sides = new Set(afloat(race).map((id) => race.team[id]));
  race.over = sides.size <= 1 || race.rd >= (race.max || MAX_RD);
  return res;
}

// Clasificación final: rank (bandos, del mejor al peor) y pos (puesto de cada uno; los empatados comparten puesto).
export function standing(race) {
  const { tm } = race;
  if (tm.every((t) => t.length === 1)) {
    // Cada uno por su cuenta: manda la ronda en la que cayó; los que caen en la misma empatan
    const val = tm.map((t) => (race.lives[t[0]] > 0 ? 999 : race.out[t[0]] || 0));
    const rank = tm.map((_, i) => i).sort((a, b) => val[b] - val[a] || a - b);
    const pos = [];
    rank.forEach((ti, i) => { pos.push(i > 0 && val[ti] === val[rank[i - 1]] ? pos[i - 1] : i + 1); });
    return { rank, pos };
  }
  // Dos bandos: gana el que siga a flote. Si con el tope de rondas siguen los dos: por parejas, el que conserve más canoas; si no, empate.
  const up = tm.map((t) => t.filter((id) => race.lives[id] > 0).length);
  if (up[0] > 0 && up[1] > 0) {
    const pairs = tm.every((t) => t.length === tm[0].length);
    if (!pairs || up[0] === up[1]) return { rank: [0, 1], pos: [1, 1] };
    return up[0] > up[1] ? { rank: [0, 1], pos: [1, 2] } : { rank: [1, 0], pos: [1, 2] };
  }
  return up[0] > 0 ? { rank: [0, 1], pos: [1, 2] } : { rank: [1, 0], pos: [1, 2] };
}
