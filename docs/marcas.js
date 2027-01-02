// CoCo Party: los récords y el reto del día. Qué se mide en cada minijuego, la mejor marca de cada persona (en su cuenta o, si juega de invitada,
// en su aparato) y el minijuego de hoy con la marca que hay que superar en el entrenamiento.
// Cada minijuego dice al acabar la marca de cada persona (info.rec), la pantalla grande las manda en su último aviso (rec) y cada móvil mira la suya.
import { cartera, marca as sube, logra, hoy } from './cartera.js';
import { VALE, juntaMarca } from './misiones.js';

// t: qué se mide · s: son segundos, con cuántos decimales · m: gana la más baja · r: victorias seguidas (en los de una persona contra el resto) · re: la marca del reto del día
// k: con qué nombre se guarda, si antes se medía otra cosa (para no mezclar segundos con metros)
// u: acaba al quedar una sola persona en juego, así que en el reto también vale quedar en primer lugar (si no, dependería de cuánto aguanten los bots)
const P = 'Puntos', T = 'Tiempo total', E = 'Tiempo en pie', V = 'Victorias seguidas', A = 'Aciertos', R = 'Rondas';
export const MARCAS = {
  ya: { t: 'Error más pequeño', s: 2, m: 1, re: 0.1 }, mates: { t: P, re: 9 }, lava: { t: R, re: 8, u: 1 }, comba: { t: 'Saltos', re: 24, u: 1 }, saco: { t: 'Golpes', re: 190 }, equilibrio: { t: E, s: 1, re: 24, u: 1 }, canoas: { t: 'Tramos' }, karts: { t: T, s: 1, m: 1, re: 108 },
  parkour: { t: 'Tiempo hasta la cima', s: 1, m: 1, re: 52 }, flechas: { t: A, re: 31 }, baile: { t: P, re: 80 }, remo: { t: T, s: 1, m: 1, re: 72 }, sierra: { t: 'Trozos', re: 5 }, tarta: { t: 'Tiempo, y 5 s más por piso caído', s: 1, m: 1, re: 38 },
  bomba: { t: E, s: 1, re: 85, u: 1 }, cocotero: { t: 'Altura', re: 7 }, pesca: { t: P, re: 34 }, balsa: { t: E, s: 1, re: 45, u: 1 }, cangrejo: { t: E, s: 1, re: 22, u: 1 }, coquito: { t: T, s: 1, m: 1, re: 60 }, voley: { t: 'Toques seguidos', re: 14 }, globos: { t: 'Dianas' }, mecha: { t: E, s: 1, re: 50, u: 1 },
  trileros: { t: P, re: 6 }, laberinto: { t: T, s: 1, m: 1, re: 65 }, tesoro: { t: P, re: 7 }, vacas: { t: T, s: 1, m: 1, re: 60, k: 'vacast' }, loros: { t: P, re: 30, k: 'lorosp' }, muro: { t: 'Muros', re: 36, u: 1 }, contar: { t: P, re: 8 }, farol: { t: P, re: 17 },
  caja: { t: T, s: 1, m: 1, re: 62 }, carro: { t: P, re: 27 }, munecos: { t: 'Victoria más rápida', s: 1, m: 1, re: 34 }, zumos: { t: 'Zumos', re: 9 }, submarino: { t: P, re: 24 }, vuelo: { t: P, re: 25 }, boca: { t: P }, cuerda: { t: P }, caparazon: { t: P },
  chef: { t: V, r: 1 }, museo: { t: V, r: 1 }, pulpo: { t: V, r: 1 }, camuflados: { t: V, r: 1 }, apisona: { t: V, r: 1 }, galeon: { t: V, r: 1 }, ovejas: { t: V, r: 1 }, gancho: { t: V, r: 1 }, topo: { t: V, r: 1 }, toro: { t: V, r: 1 }, via: { t: V, r: 1 }, cambio: { t: V, r: 1 }, orquesta: { t: V, r: 1 },
};
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const suyas = () => { const c = cartera(), x = c ? c.p.rec : lee('pa.rec'); return x && typeof x === 'object' ? x : {}; };
const guarda = (id, op) => { if (cartera()) { sube({ i: id, ...op }); return; } const x = suyas(); x[id] = juntaMarca(x[id], op); pon('pa.rec', x); };
const lla = (id) => MARCAS[id]?.k || id;

// ---------- Cómo se escribe una marca ----------
const coma = (x) => (window.CCi?.lang === 'en' ? x : x.replace('.', ','));
export function escrita(id, v) {
  const d = MARCAS[id].s; if (d === undefined) return String(v);
  const m = Math.floor(v / 60); return m ? `${m}:${coma((v - m * 60).toFixed(d).padStart(3 + d, '0'))}` : `${coma(v.toFixed(d))} s`;
}
/** «Saltos 18», con el nombre y la cifra por separado para poder traducirlos. */
export const vista = (id, v) => `<span class="mrc"><em>${MARCAS[id].t}</em><b translate="no">${escrita(id, v)}</b></span>`;
/** La mejor marca de quien juega con este aparato, o null si aún no tiene. */
export function mejor(id) { const x = suyas()[lla(id)], v = Array.isArray(x) ? x[0] : x; return MARCAS[id] && typeof v === 'number' && (v > 0 || MARCAS[id].m) ? v : null; }
export const miRecord = (id) => { const v = mejor(id); return v === null ? '' : vista(id, v); };

// ---------- Al acabar un minijuego ----------
/** Las marcas que valen de esta vez: { quién: marca }. Los bots no tienen, y las versiones sorpresa no cuentan. */
export function deEsta(mg, pl, rec, rank) {
  const M = MARCAS[mg.id], o = {}; if (!M || mg.vr) return null;
  const gana = (rank || []).filter((_, i) => i === 0 || rank.pos?.[i] === 1).flatMap((t) => mg.tm[t]);
  for (const p of pl) { if (p.bot) continue; const v = M.r ? (gana.includes(p.id) && rank.ok !== false ? 1 : 0) : rec[p.id]; if (typeof v === 'number' && isFinite(v) && v >= 0) o[p.id] = Math.round(v * 1000) / 1000; }
  if (mg.rt && M.u) for (const id of gana) if (id in o) (o.g ||= []).push(id);
  return Object.keys(o).length ? o : null;
}
/** La última marca hecha en este aparato: { n: minijuego, id, v, si: es récord, reto: Cocotazos del reto si se acaba de conseguir }. */
export let ultima = null;
/** Mira la marca que acaba de hacer quien juega aquí: la guarda si es la mejor y devuelve lo que hay que enseñarle: { si, h } o null. */
export function mira(s, v0, gana) {
  const mg = s.mg, id = mg.id, M = MARCAS[id]; if (!M || typeof v0 !== 'number') return null;
  const x = suyas()[lla(id)];
  if (M.r) {   // victorias seguidas: [la mejor racha, la de ahora]
    const [mx, va] = Array.isArray(x) ? x : [0, 0], v = v0 ? va + 1 : 0;
    if (v || va) guarda(lla(id), { v, r: 1 });
    ultima = { n: mg.n, id, v, si: v > 1 && v > mx };
    return v > 1 ? { si: ultima.si, h: cartel(id, v, ultima.si, mx) } : null;
  }
  const v = Number(v0.toFixed(M.s || 0)), prim = typeof x !== 'number', si = !prim && (M.m ? v < x : v > x);
  if ((prim && (v || M.m)) || si) guarda(lla(id), { v, ...(M.m ? { m: 1 } : {}) });
  ultima = { n: mg.n, id, v, si };
  let h = prim && !v && !M.m ? '' : cartel(id, v, si, prim ? null : x, prim);
  if (s.tr && s.rt && llega(id, v, gana)) { const g = consigue(s.rt); if (g !== null) { ultima.reto = g; h = `<b>¡Reto del día conseguido!</b>${h}${g ? `<small>+${g} Cocotazos</small>` : ''}`; return { si: true, k: 2, h }; } }
  return h ? { si, h } : null;
}
const cartel = (id, v, si, antes, prim) => `${si ? '<b>¡Nuevo récord!</b>' : prim ? '<b>Tu primera marca</b>' : ''}${vista(id, v)}${antes ? `<small class="mra"><em>${si ? 'Antes' : 'Tu récord'}</em><u translate="no">${escrita(id, antes)}</u></small>` : ''}`;

// ---------- El reto del día ----------
export const PREMIO = VALE.reto;
const mcd = (a, b) => (b ? mcd(b, a % b) : a);
const hecho = (d) => { const c = cartera(); return c ? c.p.rd === d : lee('pa.reto') === d; };
/** El de hoy: { d: día, id, v: la marca que hay que superar, ok: ya conseguido }. sin: los que están con candado. No se repite ninguno hasta que salen todos. */
export function retoHoy(sin = []) {
  const l = Object.keys(MARCAS).filter((k) => MARCAS[k].re !== undefined && !sin.includes(k)), d = hoy(); let p = 11; while (mcd(p, l.length) > 1) p++;
  const id = l[(d * p) % l.length]; return { d, id, v: MARCAS[id].re, ok: hecho(d) };
}
export const llega = (id, v, gana) => { const M = MARCAS[id]; return M?.re !== undefined && typeof v === 'number' && ((!!gana && !!M.u) || (M.m ? v <= M.re : v >= M.re)); };
/** Reto conseguido: los Cocotazos que da (0 sin cuenta), o null si no es el de hoy o ya estaba. */
function consigue(d) { if (d !== hoy() || hecho(d)) return null; if (!cartera()) { pon('pa.reto', d); return 0; } return logra().reduce((a, x) => a + x.v, 0); }

export const CSSM = `
.mrc{display:inline-flex;align-items:baseline;justify-content:center;gap:.4em;flex-wrap:wrap}.mrc em{font:800 .72em/1.2 Nunito,sans-serif}.mrc b{font:400 1em/1.1 "Lilita One",sans-serif;white-space:nowrap;padding:0}
.cmrec{position:absolute;z-index:8;left:50%;top:calc(50px + env(safe-area-inset-top));transform:translateX(-50%);display:grid;justify-items:center;gap:2px;width:max-content;max-width:88%;box-sizing:border-box;padding:8px 16px;border:3px solid #1d1b3a;border-radius:16px;background:#fff;color:#1d1b3a;box-shadow:0 4px 0 #1d1b3a;text-align:center;pointer-events:none;animation:cmrec .45s cubic-bezier(.3,1.6,.5,1) both}
.cmrec.si{background:#ffd23f}.cmrec>b{font:400 20px/1.1 "Lilita One",sans-serif;text-wrap:balance}.cmrec .mrc{font-size:20px}.cmrec small{font:800 12.5px/1.2 Nunito,sans-serif}.cmrec .mra{display:flex;gap:5px}.cmrec .mra em{font-style:normal}.cmrec .mra u{text-decoration:none;font-weight:900}
@keyframes cmrec{from{transform:translate(-50%,-24px) scale(.7);opacity:0}to{transform:translate(-50%,0) scale(1);opacity:1}}
.gmtu{display:flex;align-items:baseline;justify-content:center;gap:6px;color:#ffd23f;font-size:16px}.gmtu>small{font:800 .75em Nunito,sans-serif;color:#fff}
`;
