// Canoas Perdidas: reglas puras (sin dibujo), para poder probarlas aparte.
// El río se parte en tres caminos. Las primeras rondas hay dos buenos y uno malo; después, solo uno bueno.
// Quien entra en un camino malo se va al agua y queda fuera. Si caen a la vez todos los que quedan,
// esa ronda no cuenta. Gana la última canoa a flote (o el último bando con alguna).
export const SAFE2 = 4;     // rondas con dos caminos buenos y uno malo
export const MAX_TR = 7;    // tope de rondas de «¡Trampas al río!»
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

// Versión sorpresa «¡Trampas al río!»: cada camino con alguna trampa es malo. tr: { jugador: camino }.
// La corriente es fuerte al principio: las dos primeras rondas solo aguanta el camino con más trampas; después, hasta dos.
// Así siempre queda alguno bueno. A igualdad, al azar.
export function trampas(tr, rd = 9, rnd = Math.random) {
  const n = [0, 0, 0]; for (const c of Object.values(tr)) n[c]++;
  const malos = [0, 1, 2].filter((c) => n[c]).map((c) => [n[c] + rnd() * 0.5, c]).sort((a, b) => b[0] - a[0]).map((q) => q[1]), van = malos.splice(rd <= 2 ? 1 : 2);
  let k = rnd() < 0.5 ? LOG : FALL;
  return { van, lay: n.map((v, c) => { if (!malos.includes(c)) return OK; const q = k; k = k === LOG ? FALL : LOG; return q; }) };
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
