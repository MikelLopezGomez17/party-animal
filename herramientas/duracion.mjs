// Lo que dura una partida de verdad, para la sala y la web (tabla DURA de docs/rules.js).
//   node herramientas/duracion.mjs              calcula la tabla y la enseña
//   node herramientas/duracion.mjs --comprueba  dice si la de rules.js sigue valiendo (se avisa a partir de un 12 % de diferencia)
//   node herramientas/duracion.mjs --equipos    además, lo que dura por equipos: tiene que parecerse a lo de cuatro por libre (tabla META_EQ de rules.js)
// Juega partidas enteras a cámara rápida con las reglas de verdad: suma las esperas del tablero, lo que se tarda en decidir y lo que dura cada minijuego.
const R = await import('../docs/rules.js');

// Segundos de cada minijuego, de la cortina de entrada a la de salida, medidos con bots. Minijuego nuevo: medirlo y apuntarlo aquí.
const SEG = {
  todos: { ya: 90, lava: 172, comba: 90, saco: 49, equilibrio: 49, canoas: 61, karts: 139, parkour: 65, flechas: 97, baile: 61, bomba: 121, cocotero: 91, pesca: 68, balsa: 58, cangrejo: 48, coquito: 80, mecha: 82, trileros: 97, laberinto: 106, tesoro: 78, vacas: 63, loros: 101, muro: 73, contar: 88, farol: 82 },
  '1v1': { ya: 77, mates: 92, lava: 151, comba: 72, saco: 48, equilibrio: 37, canoas: 28, karts: 131, parkour: 65, flechas: 92, baile: 60, pesca: 67, balsa: 57, cangrejo: 40, coquito: 76, voley: 106, globos: 58, mecha: 57, trileros: 93, laberinto: 70, tesoro: 77, vacas: 67, loros: 85, muro: 70, contar: 85, farol: 71 },
  '2v2': { mates: 93, saco: 48, karts: 135, remo: 84, sierra: 77, tarta: 56, voley: 110, mecha: 67, futbolin: 98, caja: 85, carro: 81, munecos: 50, zumos: 77, submarino: 77, vuelo: 77 },
  jefe: { boca: 71, cuerda: 72, caparazon: 75 },
  '1vN': { chef: 62, museo: 64, pulpo: 50, camuflados: 71, apisona: 69, galeon: 72, ovejas: 68, manguera: 66, gancho: 70, topo: 71, toro: 75, via: 70, cambio: 86, orquesta: 71 },
};
// Lo que tarda alguien en decidirse, en segundos: mirar la pantalla, coger el móvil y tocar
const DECIDE = { turn: 3, shop: 7, loro: 4, branch: 3.5 }, OTRA = 3.5;

// Azar siempre igual y reloj propio: la misma tabla cada vez que se calcula
let T = 1e12, s = 11;
Date.now = () => T;
Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const N = 24, FALTA = new Set(), TODO = R.MINIGAMES.flatMap((m) => [m.id, m.id + '*']);
function partida(goal, n, sabe, bots = 0, op = {}) {
  const st = R.newGame(Array.from({ length: n }, (_, i) => ({ id: 'b' + i, nm: 'N' + i, an: 'cabra', co: '#fff', h: 'no', e: 'no', n: 'no', ty: i >= n - bots ? 'bot' : 'mov' })), { ...goal }, op);
  if (sabe) st.sb = Object.fromEntries(st.pl.map((p) => [p.id, TODO]));
  let seg = 0;
  for (let c = 0; st.ph !== 'over'; c++) {
    if (c > 3e5) throw new Error('no acaba: ' + st.ph);
    if (st.ph === 'ask') { const pr = st.pr; seg += st.pl.find((p) => p.id === pr.p).ty === 'bot' ? R.T.bot / 1000 : DECIDE[pr.k] ?? OTRA; if (!R.act(st, pr.p, { ...R.botAct(st), pid: pr.id })) throw new Error('no vale ' + pr.k); continue; }
    if (st.ph === 'mg') {
      const mg = st.mg, md = mg.mode === 'jefe' ? 'jefe' : mg.mode === 'reto' || mg.tm.length === 2 && mg.tm.every((x) => x.length === 1) ? '1v1' : mg.mode, x = SEG[md]?.[mg.id];
      if (!x) FALTA.add(mg.id + ' ' + md);
      seg += (x || 80) + 1; R.act(st, '#host', { k: 'mgres', v: mg.tm.map((_, i) => i).sort(() => Math.random() - 0.5), ...(md === 'jefe' ? { w: Math.random() < 0.7 } : {}) }); continue;
    }
    const t0 = T; T = Math.max(T, st.until || T) + 1; seg += (T - t0) / 1000; R.tick(st, T);
  }
  return seg / 60;
}
const redondo = (m) => Math.round(m / 5) * 5, OUT = {};
for (const g of R.GOALS) OUT[g.k + g.v] = [2, 3, 4].map((n) => { let t = 0; for (let k = 0; k < N; k++) t += partida(g, n, k % 2); return t / N; });   // la mitad de las veces, con los minijuegos ya sabidos
if (process.argv.includes('--bots')) for (const n of [2, 3, 4]) for (let b = 1; b < n; b++) { let t = 0; for (let k = 0; k < N; k++) t += partida(R.GOALS[4], n, k % 2, b); console.log(`${n} jugadores, ${b} bots: ${(t / N / OUT.rd30[n - 2] * 100).toFixed(0)} % de lo que dura sin bots`); }
if (process.argv.includes('--equipos')) for (const g of R.GOALS) { let t = 0; for (let k = 0; k < N; k++) t += partida(g, 4, k % 2, 0, { eq: 1 }); console.log(`${g.k + g.v} por equipos: ${(t / N).toFixed(0)} min (por libre, ${OUT[g.k + g.v][2].toFixed(0)})`); }
if (FALTA.size) { console.error('Sin medir: ' + [...FALTA].join(', ')); process.exitCode = 1; }
if (process.argv.includes('--comprueba')) {
  const D = R.DURA, mal = [];
  for (const [k, v] of Object.entries(OUT)) v.forEach((x, i) => { if (Math.abs((D[k]?.[i] || 0) - x) > Math.max(4, x * 0.12)) mal.push(`${k} con ${i + 2}: pone ${D[k]?.[i]}, dura ${x.toFixed(0)}`); });
  console.log(mal.length ? 'La sala no dice la verdad:\n  ' + mal.join('\n  ') : 'Duración al día.'); if (mal.length) process.exitCode = 1;
} else {
  for (const [k, v] of Object.entries(OUT)) console.log(k.padEnd(6), v.map((x) => x.toFixed(1).padStart(6)).join(' '));
  console.log(`export const DURA = { ${Object.entries(OUT).map(([k, v]) => `${k}: [${v.map(redondo).join(', ')}]`).join(', ')} };`);
}
