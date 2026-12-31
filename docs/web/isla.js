// El tablero de verdad, dibujado en SVG con los mismos datos que usa el juego (board.js) y las mismas reglas de las casillas (rules.js).
// Dos dibujos uno encima de otro: abajo lo que no se mueve (isla, árboles y casillas) y arriba lo que sí (ficha, tiburones, marea, lava…).
import { BRANCHES, LAKES, RIVERS, SUB, SUB_N, SUMMIT, TIDE, TILES, VOL, flooded, islandD, lakeE, riverD, volcanoBase } from '../board.js';
import { AWARDS, CARDS, GOALS, ISLE, JEFE, MISSIONS, PASS_BONUS, SQ, ZIP_COST, DURA, DUELO, TREBOL } from '../rules.js';
import { $, $$, azar, calma, chispas, espera, mio, monedas, pon, uno, vivo } from './web.js';

const P = (x, y, z) => [x * 10, z * 6.6 - y * 6], f1 = (v) => Math.round(v * 10) / 10;
const CIMA = 17.8;   // la altura del borde del cráter
// En cada partida el cangrejo se esconde en tres sitios: aquí se enseña uno de los repartos
[27, 60, 118].forEach((i) => { TILES[i].t = 'c'; });
const XY = TILES.map((t) => P(t.x, t.y, t.z)), INK = '#1d1b3a', otro = () => (window.CCi && CCi.lang !== 'es' ? '-' + CCi.lang : ''), cas = (l) => `img/cas/${l}${l === 'S' ? otro() : ''}.webp`, FIJAS = TIDE.first;
let sem = 11; const R = () => (sem = (sem * 16807) % 2147483647) / 2147483647;   // al azar, pero siempre igual

/* ---------- La isla ---------- */
function borde(k, dy = 0) {
  const l = []; for (let a = 0; a < 360; a += 4) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); let lo = 8, hi = 130; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (islandD(c * m, s * m) < k) lo = m; else hi = m; } l.push([c * lo * 10, s * lo * 6.6 + dy]); }
  const m = (p, q) => `${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}`; return `M${m(l[0], l[1])}${l.map((_, i) => { const p = l[(i + 1) % l.length], q = l[(i + 2) % l.length]; return `Q${f1(p[0])} ${f1(p[1])} ${m(p, q)}`; }).join('')}z`;
}
const mancha = (l, r) => l.map(([x, y]) => `M${f1(x - r)} ${f1(y)}a${r} ${f1(r * 0.7)} 0 1 0 ${2 * r} 0a${r} ${f1(r * 0.7)} 0 1 0 ${-2 * r} 0z`).join('');
const linea = (l) => l.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('');
const mezcla = (a, b, k) => { const n = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k)).join(',')})`; };
const DIBUJOS = `
<g id="m-hx"><path d="M0-13 17-6.500V7.500L0 14-17 7.500V-6.500z" transform="translate(0 6)" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></g>
<g id="m-pl"><ellipse cx="5" cy="1" rx="14" ry="4.500" opacity=".2"/><path d="M-3 1C-3-14 0-24 6-34l5 2C6-23 4-12 4 1z" fill="#b97a45" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M8-34C1-46-12-45-18-34c9-3 17-3 26 0zM8-34C5-49 18-55 29-49c-9 2-15 7-21 15zM8-34c13-6 24 1 25 13-7-7-14-11-25-13zM8-34c-11-1-20 6-20 17 6-8 11-13 20-17z" fill="#2fb457" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/></g>
<g id="m-ar"><ellipse cx="4" cy="1" rx="15" ry="4.500" opacity=".2"/><path d="M-3.500 1v-13h7V1z" fill="#8a5a35" stroke="${INK}" stroke-width="2.500"/><path d="M-13-12a9 9 0 0 1 2-16 12 12 0 0 1 22 0 9 9 0 0 1 2 16q-13 5-26 0z" fill="#38a34c" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M-8-25a8 8 0 0 1 9-8" fill="none" stroke="#8fe07a" stroke-width="3" stroke-linecap="round"/></g>
<g id="m-ro"><ellipse cx="4" cy="1" rx="15" ry="4.500" opacity=".2"/><path d="M-3.500 1v-13h7V1z" fill="#8a5a35" stroke="${INK}" stroke-width="2.500"/><path d="M-13-12a9 9 0 0 1 2-16 12 12 0 0 1 22 0 9 9 0 0 1 2 16q-13 5-26 0z" fill="#ff8fbd" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M-8-25a8 8 0 0 1 9-8" fill="none" stroke="#ffd0e4" stroke-width="3" stroke-linecap="round"/></g>
<g id="m-pi"><path d="M-12 2q-4-10 4-15 8-6 15 2 8 5 5 13z" fill="#a9a3bd" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M-5-8q4-4 8-2" fill="none" stroke="#dcd8ea" stroke-width="2.500" stroke-linecap="round"/></g>
<g id="m-ma"><path d="M-12 1q-3-9 5-10 3-7 10-4 9-1 9 7 4 5-2 7z" fill="#4cb653" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><g fill="#ffd23f" stroke="${INK}" stroke-width="1.300"><circle cx="-5" cy="-4" r="2.400"/><circle cx="3" cy="-8" r="2.400"/><circle cx="8" cy="-3" r="2.400"/></g></g>
<g id="m-ca"><path d="M-15 1v-15h30V1z" fill="#f7d794" stroke="${INK}" stroke-width="2.500"/><path d="M-5 1v-9h10v9z" fill="#8a5a35" stroke="${INK}" stroke-width="2.200"/><path d="M-21-13 0-32l21 19q-21 7-42 0z" fill="#ff7a4d" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/></g>`;
function fondo() {
  const tierra = (b) => TILES.slice(0, FIJAS).filter((t) => t.b === b && !t.pier).map((t) => P(t.x, 0.6, t.z)); let h = `<clipPath id="m-costa"><path d="${borde(1)}"/></clipPath>`;
  // Mar, arena y hierba
  h += `<path d="${borde(1.15, 12)}" fill="#7fe0f6" opacity=".55"/><path d="${borde(1.065, 13)}" fill="#c9f6ff" opacity=".85"/><path d="${borde(1, 15)}" fill="#d19a52" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="${borde(1)}" fill="#ffe6ad" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="${borde(0.845)}" fill="#97d95f"/><path d="${borde(0.8)}" fill="#86cf55"/>`;
  h += `<path d="${mancha(tierra(1), 74)}" fill="#5fbb55"/><path d="${mancha(tierra(4), 66)}" fill="#c3ea74"/>`;
  // Lagos y ríos
  RIVERS.forEach((r) => { const l = linea(r.filter((p, i) => i % 6 === 0 && islandD(p.x, p.z) < 1.2 && volcanoBase(p.x, p.z) < 7).map((p) => P(p.x, 0.4, p.z))); h += `<g clip-path="url(#m-costa)"><path d="${l}" fill="none" stroke="#2a86c9" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/><path d="${l}" fill="none" stroke="#4cc7f0" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/></g>`; });
  LAKES.forEach((l) => { const [x, y] = P(l.x, 0.3, l.z); h += `<ellipse cx="${x}" cy="${y}" rx="${l.rx * 10 + 6}" ry="${l.rz * 6.6 + 5}" fill="#2a86c9"/><ellipse cx="${x}" cy="${y + 3}" rx="${l.rx * 10}" ry="${l.rz * 6.6}" fill="#4cc7f0"/><path d="M${x - 34} ${y - 4}q8-6 16 0t16 0M${x + 6} ${y + 12}q8-6 16 0t16 0" fill="none" stroke="#dff8ff" stroke-width="3" stroke-linecap="round"/>`; });
  // El volcán, por curvas de nivel
  const radio = (y) => { let lo = 4, hi = VOL.R + 8; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (volcanoBase(VOL.x + m, VOL.z) > y) lo = m; else hi = m; } return lo; }, N = 9, top = CIMA;
  for (let i = 0; i <= N; i++) { const y = 0.7 + (top - 0.7) * i / N, r = radio(y), [cx, cy] = P(VOL.x, y, VOL.z); h += `<ellipse cx="${cx}" cy="${f1(cy)}" rx="${f1(r * 10)}" ry="${f1(r * 6.6)}" fill="${mezcla('#b9805a', '#5b3049', i / N)}" stroke="${i ? mezcla('#8d5a48', '#3a1d38', i / N) : INK}" stroke-width="${i ? 2.5 : 5}"/>`; }
  const [vx, vy] = P(VOL.x, top, VOL.z), cr = radio(top) * 10;
  h += `<path d="M${vx - 30} ${vy + 14}c-6 40-32 50-30 92 1 14 18 14 19 0 1-20 12-20 13-4 1 22 0 40 12 40 13 0 9-22 11-42 2-18 14-16 16 2 2 14 20 13 20-2 0-40-28-44-31-86z" fill="#ff6a1f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M${vx - 20} ${vy + 26}c-4 30-22 44-23 70M${vx + 2} ${vy + 26}c2 30-4 50-4 92" fill="none" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/><ellipse cx="${vx}" cy="${f1(vy)}" rx="${f1(cr)}" ry="${f1(cr * 0.66)}" fill="#ff6a1f" stroke="${INK}" stroke-width="5"/><ellipse cx="${vx}" cy="${f1(vy + 4)}" rx="${f1(cr * 0.7)}" ry="${f1(cr * 0.42)}" fill="#ffb52e"/>`;
  // El túnel de cristal bajo el mar
  const tubo = linea(SUB.filter((p) => p.k > 1.4 && p.k < SUB_N - 0.4).filter((_, i) => i % 5 === 0).map((p) => P(p.x, p.y, p.z)));
  h += `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${tubo}" stroke="${INK}" stroke-width="58"/><path d="${tubo}" stroke="#2f7fc4" stroke-width="50"/><path d="${tubo}" stroke="#8fe4ff" stroke-width="40"/><path d="${tubo}" stroke="#fff" stroke-width="4" stroke-dasharray="46 60" opacity=".85" transform="translate(-4 -15)"/></g>`;
  // Senderos y muelle
  const tr = { a: '', m: '' }; TILES.slice(0, FIJAS).forEach((t, i) => t.nx.forEach((j) => { if (t.b === 5 && TILES[j].b === 5) return; tr[t.pier || TILES[j].pier ? 'm' : 'a'] += `M${f1(XY[i][0])} ${f1(XY[i][1])}L${f1(XY[j][0])} ${f1(XY[j][1])}`; }));
  h += `<g fill="none" stroke-linecap="round"><path d="${tr.a}" stroke="${INK}" stroke-width="20" opacity=".28"/><path d="${tr.a}" stroke="#f4dcae" stroke-width="14"/><path d="${tr.m}" stroke="${INK}" stroke-width="44"/><path d="${tr.m}" stroke="#c98a4f" stroke-width="36"/><path d="${tr.m}" stroke="#8a5a35" stroke-width="36" stroke-dasharray="3 13" stroke-linecap="butt"/></g>`;
  // Árboles, piedras y cabañas, sin tapar ninguna casilla; todo ordenado de lejos a cerca
  const cosas = XY.slice(0, FIJAS).map(([x, y], i) => [y, `<g class="cs" data-i="${i}" transform="translate(${f1(x)} ${f1(y)})"><use href="#m-hx"/><image href="${cas(TILES[i].t)}" x="-19" y="-15.500" width="38" height="31" preserveAspectRatio="none"/></g>`]), puestas = [];
  for (let k = 0; k < 1500 && puestas.length < 92; k++) {
    const x = -72 + R() * 146, z = -52 + R() * 108, d = islandD(x, z); if (d > 0.93 || riverD(x, z) < 3.4 || LAKES.some((l) => lakeE(l, x, z) < 2)) continue;
    const y = volcanoBase(x, z), [px, py] = P(x, Math.max(0.6, y), z); if (Math.hypot(x - VOL.x, z - VOL.z) < 9 || (y > 1.5 && R() < 0.72)) continue;
    if (XY.some(([a, b], i) => i < FIJAS && Math.abs(a - px) < 40 && b > py - 66 && b < py + 26) || puestas.some(([a, b]) => Math.abs(a - px) < 24 && Math.abs(b - py) < 17)) continue;
    let c = 1e9, bi = 0; TILES.forEach((t, i) => { if (i < FIJAS) { const e = (t.x - x) ** 2 + (t.z - z) ** 2; if (e < c) { c = e; bi = t.b; } } });
    const m = y > 1.5 ? 'pi' : d > 0.84 || bi === 0 ? (R() < 0.8 ? 'pl' : 'pi') : bi === 4 ? uno3(R(), 'ma', 'ar', 'ro') : R() < 0.1 ? 'ca' : uno3(R(), 'ar', 'ar', R() < 0.4 ? 'ro' : 'ma'); puestas.push([px, py]); cosas.push([py, `<use href="#m-${m}" transform="translate(${f1(px)} ${f1(py)}) scale(${f1(1 + R() * 0.35)})"/>`]);
  }
  // Alrededor, en el mar: olitas, un islote y un barco
  let mar = ''; for (let k = 0; k < 60; k++) { const x = -90 + R() * 180, z = -62 + R() * 130; if (islandD(x, z) < 1.34 || (x < 0 && z > 30 && x > -70)) continue; const [a, b] = P(x, 0, z); mar += `M${f1(a)} ${f1(b)}q9-8 18 0t18 0`; }
  const [bx, by] = P(50, 0, 50); h += `<path d="${mar}" fill="none" stroke="#e6fbff" stroke-width="4" stroke-linecap="round" opacity=".75"/><g transform="translate(${bx} ${by})"><path d="M-46 14q46 16 92 0l-15 30q-32 12-62 0z" fill="#ff3d7f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M0 14V-78" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M5-74C38-54 44-22 40 2H5z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-5-60C-26-44-34-20-32 2h27z" fill="#ffd23f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g><g transform="translate(-745 -250)"><ellipse cx="0" cy="8" rx="78" ry="26" fill="#c9f6ff" opacity=".8"/><path d="M-56 6q8-28 56-28t56 28q-56 26-112 0z" fill="#ffe6ad" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><use href="#m-pl" transform="translate(-8 -6) scale(1.500)"/><use href="#m-pi" transform="translate(30 0)"/></g>`;
  return h + cosas.sort((a, b) => a[0] - b[0]).map((c) => c[1]).join('');
}
const uno3 = (k, a, b, c) => (k < 0.4 ? a : k < 0.72 ? b : c);

/* ---------- Lo que se mueve ---------- */
const enc = (i, dentro, c = '') => `<g transform="translate(${f1(XY[i][0])} ${f1(XY[i][1])})"><g class="${c}">${dentro}</g></g>`;
function arriba() {
  const inun = TILES.map((_, i) => i).filter((i) => flooded(i)), agua = mancha(inun.map((i) => P(TILES[i].x, 1, TILES[i].z)), 62), [vx, vy] = P(VOL.x, CIMA, VOL.z), mt = TILES.map((_, i) => i).slice(FIJAS), tab = linea([XY[0], ...mt.map((i) => XY[i]), XY[TIDE.to]]);
  const seco = (i) => enc(i, `<ellipse cy="3" rx="36" ry="24" fill="#ffe6ad" stroke="${INK}" stroke-width="4"/><use href="#m-hx"/><image href="${cas(TILES[i].t)}" x="-19" y="-15.500" width="38" height="31" preserveAspectRatio="none"/>`);
  return `<g id="m-ev"></g><g class="marea"><path d="${agua}" fill="#fff" stroke="#fff" stroke-width="12"/><path d="${agua}" fill="#36c0ea"/><path d="${mancha(inun.filter((i) => i % 2).map((i) => P(TILES[i].x + 2, 1, TILES[i].z - 1)), 20)}" fill="#7fe0f6" opacity=".7"/><path d="${tab}" fill="none" stroke="${INK}" stroke-width="26" stroke-dasharray="22 10"/><path d="${tab}" fill="none" stroke="#c98a4f" stroke-width="19" stroke-dasharray="20 12" stroke-dashoffset="-1"/>${seco(0)}${seco(TIDE.to)}${mt.map((i) => enc(i, `<use href="#m-hx"/><image href="${cas(TILES[i].t)}" x="-19" y="-15.500" width="38" height="31" preserveAspectRatio="none"/>`)).join('')}</g>
  <g class="humos" transform="translate(${vx} ${f1(vy - 4)})"><circle r="26" fill="#fff" stroke="${INK}" stroke-width="4"/><circle r="20" fill="#fff" stroke="${INK}" stroke-width="4"/><circle r="23" fill="#fff" stroke="${INK}" stroke-width="4"/></g>
  <g class="aletas">${[[-300, 392, 1], [330, 372, 2], [640, -230, 3]].map(([x, y, k]) => `<g transform="translate(${x} ${y})"><g class="aleta a${k}"><path d="M-17 8C-12-14 2-26 18-28 12-14 15-2 22 8z" fill="#5a7d9e" stroke="${INK}" stroke-width="4.500" stroke-linejoin="round"/><path d="M-34 10q10-8 19 0t19 0 19 0 19 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g></g>`).join('')}</g>
  <g id="m-luz"></g><path id="m-cable" d="M${XY[SUMMIT].map(f1).join(' ')}L${XY[0].map(f1).join(' ')}" stroke="${INK}" stroke-width="4" fill="none" opacity="0"/>
  <g id="m-yo"><ellipse class="som" rx="17" ry="7" opacity=".28"/><g class="cu"><image href="${mio.src}" x="-27" y="-66" width="54" height="70"/></g><g class="faltan" opacity="0"><circle cy="-84" r="17" fill="#ff3d7f" stroke="${INK}" stroke-width="4"/><text y="-77" text-anchor="middle" font-size="21" fill="#fff" font-family="Lilita One,sans-serif"></text></g></g>`;
}

/* ---------- Cámara ---------- */
let caja, S1, S2, asp = 1.8, cam, meta, moviendo = false, modo = 'todo', pos = 0, rastro = [0], ocupado = false, extra = false, resuelve = null, ahora = {}, marea = false, montones = {};
const movil = () => innerWidth <= 860, todo = () => { const w = Math.max(movil() ? 1570 : 1780, 860 * asp); return { x: 0, y: 24, w }; }, cerca = (i = pos) => { const w = movil() ? 560 : 900; return { x: XY[i][0], y: XY[i][1] - 20, w }; };
function encuadra() { const h = cam.w / asp, v = `${f1(cam.x - cam.w / 2)} ${f1(cam.y - h / 2)} ${f1(cam.w)} ${f1(h)}`; S1.setAttribute('viewBox', v); S2.setAttribute('viewBox', v); }
function ve(m, ya) { meta = m; if (ya || calma) { cam = { ...m }; encuadra(); return; } if (!moviendo) { moviendo = true; let u = 0; const paso = (t) => { const k = 1 - Math.exp(-pon((t - (u || t - 16)) / 1000, 0.004, 0.05) * 5.5); u = t; for (const c of ['x', 'y', 'w']) cam[c] += (meta[c] - cam[c]) * k; encuadra(); if (Math.abs(meta.x - cam.x) + Math.abs(meta.y - cam.y) + Math.abs(meta.w - cam.w) < 0.8) { cam = { ...meta }; encuadra(); moviendo = false; } else requestAnimationFrame(paso); }; requestAnimationFrame(paso); } }
function pideModo(m) { modo = m; caja.classList.toggle('cerca', m === 'cerca'); const b = $('#lupa'); b.setAttribute('aria-pressed', m === 'cerca'); $('span', b).textContent = m === 'cerca' ? 'Ver toda la isla' : 'Acercar'; ve(m === 'cerca' ? cerca() : todo()); }
function mide() { const r = caja.getBoundingClientRect(); if (!r.width) return; asp = r.width / r.height; ve(modo === 'cerca' ? cerca() : todo(), true); }
const enPantalla = (x, y) => { const r = caja.getBoundingClientRect(), k = r.width / cam.w; return [r.left + r.width / 2 + (x - cam.x) * k, r.top + r.height / 2 + (y - cam.y) * k]; };

/* ---------- La ficha ---------- */
const yo = () => $('#m-yo', S2), planta = (x, y, z = 0, sx = 1, sy = 1) => { yo().setAttribute('transform', `translate(${f1(x)} ${f1(y)})`); $('.cu', yo()).setAttribute('transform', `translate(0 ${f1(-z)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`); $('.som', yo()).setAttribute('transform', `scale(${(1 - z / 130).toFixed(2)})`); };
const anima = (ms, f) => new Promise((r) => { if (calma || document.hidden) { f(1); r(); return; } const t0 = performance.now(), p = (t) => { const k = pon((t - t0) / ms, 0, 1); f(k); if (k < 1) requestAnimationFrame(p); else r(); }; requestAnimationFrame(p); });
async function salta(a, b, ms = 250, alto = 30) {
  const [x, y] = XY[a], [u, v] = XY[b]; if (modo === 'cerca') ve(cerca(b));
  await anima(ms, (k) => { const s = Math.sin(Math.PI * k), e = k < 0.12 ? 1 - k / 0.12 : k > 0.88 ? (k - 0.88) / 0.12 : 0; planta(x + (u - x) * k, y + (v - y) * k, s * alto, 1 + e * 0.16 - s * 0.04, 1 - e * 0.16 + s * 0.06); }); planta(u, v);
}
const faltan = (n) => { const g = $('.faltan', yo()); g.setAttribute('opacity', n > 0 ? 1 : 0); if (n > 0) $('text', g).textContent = n; };
const sigue = (i) => (marea && i === 0 ? [TIDE.first] : TILES[i].nx), previa = (i) => TILES.findIndex((t) => t.nx.includes(i));
const tipo = (i) => (marea && flooded(i) ? 'M' : ahora[i] || TILES[i].t);

/* ---------- El cartel de lo que pasa ---------- */
const cartel = $('#suceso');
function di(nm, txt, letra, botones = []) {
  cartel.innerHTML = `${letra ? `<img src="${cas(letra)}" alt="" width="128" height="128">` : ''}<b></b><p></p>${botones.length ? '<div class="elige"></div>' : ''}`; $('b', cartel).textContent = nm; $('p', cartel).textContent = txt; cartel.classList.toggle('sinimg', !letra);
  botones.forEach(([t, f, c]) => { const b = document.createElement('button'); b.type = 'button'; b.className = `btn ${c || ''}`; const s = document.createElement('span'); s.textContent = t; b.append(s); b.onclick = f; $('.elige', cartel).append(b); });
  cartel.classList.remove('nuevo'); void cartel.offsetWidth; cartel.classList.add('nuevo');
}
const ensena = (l) => di(SQ[l].nm, SQ[l].txt, l);
const premio = (k) => { if (!k) return; const [x, y] = enPantalla(XY[pos][0], XY[pos][1] - 50); monedas(k, x, y); if (k < 0) chispas(x, y, { n: 12, col: ['#ffd23f', '#ff9d1f', '#fff'], v: 6 }); flota(k); };
function flota(k) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'text'); g.setAttribute('text-anchor', 'middle'); g.setAttribute('font-size', 38); g.setAttribute('font-family', 'Lilita One,sans-serif'); g.setAttribute('fill', k > 0 ? '#ffd23f' : '#ff5b6e'); g.setAttribute('stroke', INK); g.setAttribute('stroke-width', 8); g.setAttribute('paint-order', 'stroke'); g.textContent = `${k > 0 ? '+' : '−'}${Math.abs(k)}`; const [x, y] = XY[pos]; S2.append(g); anima(1300, (t) => { g.setAttribute('x', x); g.setAttribute('y', f1(y - 78 - t * 46)); g.setAttribute('opacity', t > 0.7 ? (1 - t) / 0.3 : 1); }).then(() => g.remove()); }
// Las luces que marcan casillas: para elegir camino o para enseñar dónde hay
const luces = (l) => { $('#m-luz', S2).innerHTML = l.map(([i, c]) => enc(i, `<path d="M0-17 23-8.500V10L0 18.500-23 10V-8.500z" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="M0-17 23-8.500V10L0 18.500-23 10V-8.500z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`, 'luz')).join(''); };
const pregunta = (nm, txt, letra, ops) => new Promise((r) => { const nace = performance.now(), fin = (v) => { if (performance.now() - nace < 300) return; cartel.parentNode.classList.remove('duda'); resuelve = null; luces([]); const e = $('.elige', cartel); if (e) e.remove(); r(v); }; resuelve = { ops, fin }; luces(ops.filter((o) => o.i !== undefined).map((o) => [o.i, o.luz])); di(nm, txt, letra, ops.map((o) => [o.t, () => fin(o.v), o.c])); cartel.parentNode.classList.add('duda'); });

/* ---------- Un turno ---------- */
const dados = $('#dados'), bt = $('#tirar'), RIESGO = { muelle: '¡Ojo, hay tiburones!', lago: '¡Ojo, hay arenas movedizas!', valle: '¡Ojo, hay desprendimientos!' };
async function mueve(j) { rastro.push(j); if (rastro.length > 60) rastro.shift(); await salta(pos, j); pos = j; if (j === 0) { premio(PASS_BONUS); } if (montones[j]) { delete montones[j]; const m = $(`#m-ev [data-m="${j}"]`, S2); if (m) m.remove(); premio(2); } }
const cortes = new Set(); let oscuro = false;   // por dónde cruzan ahora los cangrejos · si es de noche
async function anda(n) { for (; n > 0; n--) { faltan(n); await mueve(sigue(pos)[0]); if (cortes.has(pos) && n > 1) { faltan(0); di(ISLE.desfile.nm, 'Pasan los cangrejos: tu turno se acaba aquí.'); await espera(900); return; } } faltan(0); }
async function retrocede(n) { for (; n > 0; n--) { if (rastro.length > 1) rastro.pop(); const j = rastro.length > 1 ? rastro[rastro.length - 1] : previa(pos); if (j < 0) return; await salta(pos, j, 210, 18); pos = j; } }
async function tirolina() {
  const c = $('#m-cable', S2), [x, y] = XY[SUMMIT], [u, v] = XY[0]; c.setAttribute('opacity', 1); premio(-ZIP_COST);
  await anima(1700, (k) => { const e = k * k * (3 - 2 * k); planta(x + (u - x) * e, y + (v - y) * e, 14 + Math.sin(k * 20) * 3); if (modo === 'cerca') ve({ x: x + (u - x) * e, y: y + (v - y) * e, w: movil() ? 620 : 980 }); }); c.setAttribute('opacity', 0); pos = 0; rastro = [0]; planta(u, v); premio(PASS_BONUS);
}
function aVista() { const m = innerWidth <= 860, y = m ? 66 : 84, r = caja.getBoundingClientRect(), l = cartel.parentNode.getBoundingClientRect(); if (r.top < y - 6 || l.bottom + 40 > innerHeight - (m ? 80 : 0)) scrollBy({ top: r.top - y, behavior: calma ? 'auto' : 'smooth' }); }
async function tira() {
  if (ocupado) return; ocupado = true; aVista(); bt.disabled = true; const ds = $$('.pip', dados); ds[1].style.display = extra ? 'none' : ''; dados.classList.add('rueda'); luces([]);
  const v = ds.slice(0, extra ? 1 : 2).map(() => 1 + Math.floor(Math.random() * 6)); for (let k = 0; k < (calma ? 1 : 7); k++) { ds.forEach((d) => { d.dataset.n = 1 + Math.floor(Math.random() * 6); }); await espera(80); }
  ds.forEach((d, i) => { if (v[i]) d.dataset.n = v[i]; }); dados.classList.remove('rueda'); if (modo !== 'cerca') pideModo('cerca'); let n = v.reduce((a, b) => a + b, 0), corta = false; faltan(n); await espera(calma ? 0 : 420);
  while (n > 0) {
    faltan(n); const s = sigue(pos); let j = s[0];
    if (pos === SUMMIT) { const k = await pregunta('Cima del volcán', 'Desde aquí arriba puedes bajar andando o en tirolina, directo a la Salida.', 'Z', [{ t: 'Tirolina por 3 monedas', v: 'zip', c: 'amarillo' }, { t: 'Bajar andando', v: 'pie', i: s[0], luz: '#ffd23f' }]); if (k === 'zip') { faltan(0); await tirolina(); corta = true; break; } }
    else if (s.length > 1) { const b = BRANCHES.find((o) => o.id === TILES[pos].br); j = await pregunta('Hay un cruce', RIESGO[b.id], 'X', [{ t: 'Camino principal', v: s[0], i: s[0], luz: '#ffd23f', c: 'amarillo' }, { t: `${b.nm} · −${b.saves} casillas`, v: s[1], i: s[1], luz: '#ff3d7f', c: 'rosa' }]); }
    await mueve(j); n--;
  }
  faltan(0); extra = !extra && v.length === 2 && v[0] === v[1] && !corta; if (corta) di('¡Directo a la Salida!', 'Aterrizas en la playa y cobras 10 monedas. Aquí acaba tu turno.', 'S'); else await cae();
  $('span:last-child', bt).textContent = extra ? '¡Dobles! Tira otro dado' : 'Tirar los dados'; ds[1].style.display = extra ? 'none' : ''; bt.disabled = false; ocupado = false; cierraMarea();
}
async function cae() {
  const t = tipo(pos), [x, y] = enPantalla(...XY[pos]), pega = (n) => premio(n), va = (sel) => () => $(sel).scrollIntoView({ behavior: calma ? 'auto' : 'smooth', block: 'center' }); chispas(x, y, { n: 14, col: [SQ[t].col, '#fff'], v: 6 }); ensena(t);
  if (t === 'L') pega(TREBOL[oscuro ? 1 : 0]); else if (t === 'G') pega(6); else if (t === 'P') pega(-4); else if (t === 'J') pega(-8); else if (t === 'E') pega(-10); else if (t === 'M') pega(-3); else if (t === 'O') pega(Math.round(azar(9, 24)));
  else if (t === 'T') di(SQ.T.nm, SQ.T.txt, 'T', [['Ver qué venden', va('#objetos')]]);
  else if (t === 'R') di(SQ.R.nm, SQ.R.txt, 'R', [['Ver uno al azar', () => document.dispatchEvent(new CustomEvent('ver-juego', { detail: '1v1' }))]]);
  else if (t === 'H') { const a = 1 + Math.floor(Math.random() * 6), b = (a + Math.floor(Math.random() * 5)) % 6 + 1; pega(a > b ? DUELO : -DUELO); di(SQ.H.nm, a > b ? `Sacas un ${a} y tu rival un ${b}: te llevas sus ${DUELO} monedas.` : `Sacas un ${a} y tu rival un ${b}: se lleva ${DUELO} de tus monedas.`, 'H'); }
  else if (t === 'c') { await espera(700); await suceso('jefe'); }
  else if (t === 'I') di(SQ.I.nm, SQ.I.txt, 'I', [['Ver qué objetos hay', va('#objetos')]]);
  else if (t === 'F') { await espera(650); let j = pos; for (let k = 12 + Math.floor(Math.random() * 16); k > 0; k--) j = sigue(j)[0]; await salta(pos, j, 1300, 260); if (j < pos && j < 30) premio(PASS_BONUS); pos = j; rastro.push(j); }
  else if (t === 'C') { await espera(700); await suceso(uno(['lluvia', 'volcan', 'rebajas', 'niebla', 'sismo', 'desfile'])); }
  else if (t === 'V') { pega(-6); await espera(700); await mueve(sigue(pos)[0]); }
  else if (t === 'A' || t === 'Y' || t === 'D') { await espera(650); if (t === 'A') await anda(3); else { const n = t === 'Y' ? 4 : 5; let j = pos; for (let k = 0; k < n; k++) j = sigue(j)[0]; await salta(pos, j, t === 'Y' ? 900 : 800, t === 'Y' ? 170 : 6); if (j < pos && j < 20) premio(PASS_BONUS); pos = j; rastro.push(j); } }
  else if (t === 'B') { pega(-2); await espera(650); await retrocede(3); } else if (t === 'Q') { pega(-3); await espera(650); await retrocede(4); } else if (t === 'U') { pega(-4); await espera(650); await retrocede(2); }
  else if (t === 'W') { await espera(600); if (Math.random() < 0.5) await anda(2); else { pega(-2); await retrocede(2); } }
}

/* ---------- Los sucesos de la isla ---------- */
const EV = {
  volcan: ['#ffb08a', 'Caen bolas de lava y esas casillas arden durante tres rondas.', '<path d="M6 42 18 18q6-6 12 0l12 24z" fill="#8b4a52"/><path d="M17 20q7 6 14 0l3 6q-3 7-6 2t-6 3-5 1-5-6z" fill="#ff6a1f"/><path d="M24 12V4M14 13l-4-6M34 13l4-6" fill="none"/>'],
  marea: ['#8fe3ff', 'El agua tapa la playa y el muelle, y se cruza por un camino de tablas flotantes.', '<path d="M3 30q7-9 14 0t14 0 14 0v14H3z" fill="#2fb4e8"/><path d="M10 22h28v7H10z" fill="#c98a4f"/><path d="M19 22v7M29 22v7M24 15V4M18 9l6-6 6 6" fill="none"/>'],
  lluvia: ['#ffe48a', 'Salen montones por toda la isla y se cogen al pasar por encima.', '<circle cx="15" cy="17" r="9" fill="#ffd23f"/><circle cx="33" cy="12" r="7" fill="#ffd23f"/><circle cx="29" cy="33" r="10" fill="#ffd23f"/><path d="M15 13v8M33 9v6M29 28v10" fill="none"/>'],
  rebajas: ['#ffb8d2', 'Las tiendas venden a mitad de precio durante tres rondas.', '<path d="M8 22h32v20H8z" fill="#fff"/><path d="M4 22 9 7h30l5 15q-5 6-10 0-5 6-10 0-5 6-10 0-5 6-10 0z" fill="#ff3d7f"/><path d="M19 42V31h10v11" fill="#ffd23f"/>'],
  niebla: ['#d3dded', 'No se ve qué hay en cada casilla hasta que alguien cae en ella.', '<path d="M13 27a7.500 7.500 0 0 1-.5-15A10.500 10.500 0 0 1 32 9.500 8.800 8.800 0 0 1 35.500 27z" fill="#fff"/><path d="M7 34h27M14 41h27" fill="none"/>'],
  sismo: ['#e3bf95', 'La isla tiembla y un montón de casillas cambian de sitio.', '<path d="M3 20l13-7 6 8-4 7 6 7-9 5L3 31z" fill="#5fc75a"/><path d="M45 28l-13 7-6-8 4-7-6-7 9-5 12 9z" fill="#ffd23f"/>'],
  desfile: ['#ffc2ac', 'Cruzan el camino por varios sitios y quien llega hasta ellos se para.', '<path d="M12 30l-6 5M13 35l-4 7M36 30l6 5M35 35l4 7M13 26 8 19M35 26l5-7M19 22v-6M29 22v-6" fill="none"/><path d="M8 19a5.500 5.500 0 1 1 3-9.500L7 12l4.500 1.500A5.500 5.500 0 0 1 8 19zM40 19a5.500 5.500 0 1 0-3-9.500l4 2.500-4.500 1.500A5.500 5.500 0 0 0 40 19z" fill="#ff6242"/><ellipse cx="24" cy="30" rx="13" ry="9" fill="#ff6242"/><circle cx="19" cy="14.500" r="3" fill="#fff"/><circle cx="29" cy="14.500" r="3" fill="#fff"/>'],
  jefe: ['#ffb39c', 'Sale del mar y toca jugar en equipo contra él. Si lo vencéis, cobra todo el mundo.', '<path d="M10 29C3 26 1 17 5 10l5 7 4-7c4 7 1 15-2 18M38 29c7-3 9-12 5-19l-5 7-4-7c-4 7-1 15 2 18" fill="#ff5a36"/><path d="M19 21v-8M29 21v-8" fill="none"/><path d="M7 36c0-9 7-15 17-15s17 6 17 15z" fill="#ff5a36"/><circle cx="18.500" cy="11.500" r="4.600" fill="#fff"/><circle cx="29.500" cy="11.500" r="4.600" fill="#fff"/><path d="M18 28.500q6 5 12 0" fill="none"/><path d="M3 38q5-5 10.500 0t10.500 0 10.500 0T45 38v6H3z" fill="#2fb4e8"/>'],
  noche: ['#bdb8f5', 'Los tréboles dan más monedas y la Ardilla ladrona roba dos objetos en vez de uno.', '<path d="M30 6a18 18 0 1 0 12 26A15 15 0 0 1 30 6z" fill="#ffe48a"/><path d="M38 9v7M34.500 12.500h7M43 20v4M41 22h4" fill="none" stroke-width="2.500"/>'],
};
const evNm = (k) => (ISLE[k] ? ISLE[k].nm : k === 'jefe' ? 'El cangrejo gigante' : 'De noche');
// El cangrejo gigante, con el agua por la cintura
const GIGANTE = `<clipPath id="m-flota"><path d="M-300-420H300V0H-300z"/></clipPath><g clip-path="url(#m-flota)"><g class="gsube"><g class="gcu" fill="#ff5a36" stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M-118 6-150-34-172 24M118 6 150-34 172 24M-96-14-128-62-158-20M96-14 128-62 158-20" fill="none" stroke-width="17"/><path d="M-118 6-150-34-172 24M118 6 150-34 172 24M-96-14-128-62-158-20M96-14 128-62 158-20" fill="none" stroke="#ff5a36" stroke-width="7"/><g class="gpz"><path d="M-92-46q-34-14-46-52" fill="none" stroke-width="30"/><path d="M-92-46q-34-14-46-52" fill="none" stroke="#ff5a36" stroke-width="17"/><path d="M-140-92c-44-8-60-52-38-92l24 30 18-40c26 26 30 74 8 100z"/></g><g class="gpz b"><path d="M92-46q34-14 46-52" fill="none" stroke-width="30"/><path d="M92-46q34-14 46-52" fill="none" stroke="#ff5a36" stroke-width="17"/><path d="M140-92c44-8 60-52 38-92l-24 30-18-40c-26 26-30 74-8 100z"/></g><path d="M-34-96v-40M34-96v-40" stroke-width="15"/><path d="M-122 40c-14-90 44-146 122-146s136 56 122 146z"/><path d="M-84-44q20-34 56-42" fill="none" stroke="#ff9473" stroke-width="11"/><g class="gojo"><circle cx="-34" cy="-146" r="25" fill="#fff"/><circle cx="34" cy="-146" r="25" fill="#fff"/><g fill="${INK}" stroke="none"><circle cx="-29" cy="-142" r="10"/><circle cx="29" cy="-142" r="10"/></g><path d="M-62-162-12-150M62-162 12-150" fill="none"/></g><path class="gboca" d="M-46-44Q0-62 46-44 40 4 0 4T-46-44z" fill="#6d1430"/><path d="M-34-46l9 13 10-15M34-46l-9 13-10-15" fill="#fff" stroke-width="5"/></g></g></g><g class="gmar" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"><path d="M-196 2q14-20 32-8 12-20 34-8 16-18 36-4 18-16 38-2 18-18 40-2 18-16 38 0 18-16 36 2 20-14 34 4 22-10 30 10 8 18-22 22-80 14-160 14T-172 24q-32-6-24-22z"/></g>`;
let turnoEv = 0;
const boton = (k, si) => { const b = $(`.evento[data-e="${k}"]`); if (b) b.setAttribute('aria-pressed', si); };
function cierraMarea(forzar) { if (!marea || marea > Date.now()) return; if (!forzar && (TILES[pos].tide !== undefined || ocupado)) return; marea = false; caja.classList.remove('agua'); boton('marea', false); di(ISLE.marea.nm, ISLE.marea.off); }
async function suceso(k) {
  if (k === 'marea' && marea) return; const id = ++turnoEv, antes = modo, g = $('#m-ev', S2), [vx, vy] = P(VOL.x, CIMA, VOL.z); boton(k, true); if (modo === 'cerca') ve(todo()); await espera(calma ? 0 : 650);
  di(evNm(k), EV[k][1]); const libres = TILES.map((_, i) => i).filter((i) => i > 0 && i < FIJAS && i !== pos && !ahora[i] && !montones[i] && !'SXZTO'.includes(TILES[i].t));
  if (k === 'volcan') {
    caja.classList.add('tiembla'); setTimeout(() => caja.classList.remove('tiembla'), 900); const [sx, sy] = enPantalla(vx, vy); for (let i = 0; i < 8; i++) setTimeout(() => chispas(sx, sy, { n: 13, col: ['#ff6a1f', '#ffd23f', '#ff3d2e', '#5b3a52'], v: 7, r: 6, sube: 9, vida: 70 }), i * 90);
    const l = libres.filter((i) => TILES[i].b !== 5).sort(() => Math.random() - 0.5).slice(0, 11), mias = [];
    await Promise.all(l.map((i, n) => espera(calma ? 0 : 160 + n * 90).then(async () => { const b = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); b.setAttribute('r', 11); b.setAttribute('fill', '#ff6a1f'); b.setAttribute('stroke', INK); b.setAttribute('stroke-width', 4); g.append(b); const [x, y] = XY[i]; await anima(620, (t) => { b.setAttribute('cx', f1(vx + (x - vx) * t)); b.setAttribute('cy', f1(vy + (y - vy) * t - Math.sin(Math.PI * t) * 170)); }); b.remove(); ahora[i] = 'V'; mias.push(i); g.insertAdjacentHTML('beforeend', enc(i, `<image href="${cas('V')}" x="-19" y="-15.500" width="38" height="31" preserveAspectRatio="none"/>`, 'brota').replace('<g ', `<g data-v="${i}" `)); chispas(...enPantalla(x, y), { n: 8, col: ['#ff6a1f', '#ffd23f'], v: 4 }); })));
    setTimeout(() => { mias.forEach((i) => { if (i !== pos || !ocupado) delete ahora[i]; const e = $(`[data-v="${i}"]`, g); if (e) e.remove(); }); boton('volcan', false); if (id === turnoEv && !ocupado) di(ISLE.volcan.nm, ISLE.volcan.off); }, 14000);
  } else if (k === 'marea') { marea = Date.now() + 14000; caja.classList.add('agua'); setTimeout(() => cierraMarea(), 14200); }
  else if (k === 'lluvia') {
    const l = libres.sort(() => Math.random() - 0.5).slice(0, 16); l.forEach((i, n) => { montones[i] = 1; g.insertAdjacentHTML('beforeend', enc(i, '<image href="../img/moneda.png" x="-15" y="-27" width="30" height="30"/>', 'llueve').replace('<g ', `<g data-m="${i}" `).replace('class="llueve"', `class="llueve" style="animation-delay:${n * 55}ms"`)); });
    setTimeout(() => premio(3), calma ? 0 : 900); setTimeout(() => { l.forEach((i) => { delete montones[i]; const e = $(`[data-m="${i}"]`, g); if (e) e.remove(); }); boton('lluvia', false); }, 15000);
  } else if (k === 'niebla') {
    const l = TILES.map((_, i) => i).filter((i) => i > 0 && i < FIJAS && i !== pos && 'LNGRCAPBWKHFIDJQE'.includes(tipo(i))), n = document.createElementNS('http://www.w3.org/2000/svg', 'g'); n.setAttribute('class', 'niebla');
    n.innerHTML = l.map((i) => enc(i, `<image href="${cas('h')}" x="-19" y="-15.500" width="38" height="31" preserveAspectRatio="none"/>`)).join('') + l.filter((_, j) => j % 3 === 0).map((i, j) => enc(i, `<g fill="#fff" opacity=".66"><ellipse rx="46" ry="15" cy="-6"/><ellipse cx="22" cy="-15" rx="27" ry="13"/><ellipse cx="-20" cy="-13" rx="23" ry="11"/></g>`, 'banco').replace('class="banco"', `class="banco" style="animation-delay:-${(j * 0.7) % 5}s"`)).join('');
    g.append(n); setTimeout(() => n.classList.add('seva'), 13000); setTimeout(() => { n.remove(); boton('niebla', false); if (id === turnoEv && !ocupado) di(ISLE.niebla.nm, ISLE.niebla.off); }, 14000);
  } else if (k === 'sismo') {
    for (let v = 0; v < 2; v++) setTimeout(() => { caja.classList.remove('tiembla'); void caja.offsetWidth; caja.classList.add('tiembla'); }, v * 950); setTimeout(() => caja.classList.remove('tiembla'), 2000);
    const mz = (l) => l.sort(() => Math.random() - 0.5), a = mz(libres.filter((i) => 'GRCAPBHIKF'.includes(TILES[i].t))).slice(0, 14), b = mz(libres.filter((i) => 'LN'.includes(TILES[i].t))).slice(0, a.length), mias = [], pon = (i, t) => { ahora[i] = t; mias.push(i); const [x, y] = XY[i]; g.insertAdjacentHTML('beforeend', enc(i, `<image href="${cas(t)}" x="-19" y="-15.500" width="38" height="31" preserveAspectRatio="none"/>`, 'brota').replace('<g ', `<g data-s="${i}" `)); chispas(...enPantalla(x, y), { n: 5, col: ['#c9a36a', '#fff'], v: 4 }); };
    await Promise.all(b.map((j, n) => espera(calma ? 0 : 350 + n * 95).then(() => { const i = a[n], ti = TILES[i].t; pon(i, TILES[j].t); pon(j, ti); })));
    setTimeout(() => { mias.forEach((i) => { delete ahora[i]; const e = $(`[data-s="${i}"]`, g); if (e) e.remove(); }); boton('sismo', false); }, 15000);
  } else if (k === 'jefe') {
    const [x, y] = [575, 398], n = document.createElementNS('http://www.w3.org/2000/svg', 'g'), salpica = (m, c = '#fff') => { const [a, b] = enPantalla(x, y - 20); chispas(a, b, { n: m, col: [c, '#8fe3ff', '#2fb4e8'], v: 9, r: 6, sube: 8, vida: 60 }); }, tiembla = () => { caja.classList.remove('tiembla'); void caja.offsetWidth; caja.classList.add('tiembla'); };
    n.setAttribute('transform', `translate(${x} ${y})`); n.setAttribute('class', 'gigante'); n.innerHTML = GIGANTE; g.append(n); salpica(26); await espera(calma ? 0 : 1100); tiembla(); n.classList.add('ruge'); await espera(calma ? 900 : 1300);
    const coco = async (i) => { const c = document.createElementNS('http://www.w3.org/2000/svg', 'g'), [ox, oy] = [x - 270 - i * 26, y - 190 + i * 22]; c.innerHTML = `<circle r="15" fill="#7a4a2b" stroke="${INK}" stroke-width="5"/><path d="M-5-3h.1M4-5h.1M0 3h.1" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`; g.append(c); await anima(520, (t) => c.setAttribute('transform', `translate(${f1(ox + (x - ox) * t)} ${f1(oy + (y - 30 - oy) * t - Math.sin(Math.PI * t) * 90)}) rotate(${Math.round(t * 300)})`)); c.remove(); n.classList.remove('dolor'); void n.getBoundingClientRect(); n.classList.add('dolor'); const [a, b] = enPantalla(x, y - 40); chispas(a, b, { n: 9, col: ['#ffd23f', '#fff', '#7a4a2b'], v: 6 }); };
    for (let i = 0; i < 5; i++) { coco(i); await espera(calma ? 0 : 330); } await espera(calma ? 0 : 700); n.classList.add('seva'); salpica(20); di('¡Cangrejo vencido!', `${JEFE[0]} monedas para cada persona, y ${JEFE[1]} más para quien más ha ayudado.`, 'c', [['Ver uno de sus juegos', () => document.dispatchEvent(new CustomEvent('ver-juego', { detail: 'jefe' }))]]); premio(JEFE[0]);
    setTimeout(() => { n.remove(); caja.classList.remove('tiembla'); boton('jefe', false); }, 1300);
  } else if (k === 'desfile') {
    const l = libres.filter((i) => TILES[i].nx.length === 1 && TILES[i].b !== 5 && Math.abs(i - pos) > 2), n = document.createElementNS('http://www.w3.org/2000/svg', 'g'), sitios = []; while (sitios.length < 5 && l.length) { const i = l.splice(Math.floor(Math.random() * l.length), 1)[0]; if (sitios.every((j) => Math.hypot(XY[i][0] - XY[j][0], XY[i][1] - XY[j][1]) > 150)) sitios.push(i); }
    n.setAttribute('class', 'desfile'); n.innerHTML = sitios.map((i) => { const [ax, ay] = XY[previa(i)] || XY[i], [bx, by] = XY[TILES[i].nx[0]], d = Math.hypot(bx - ax, by - ay) || 1, x = -(by - ay) / d * 74, y = (bx - ax) / d * 74; return enc(i, [0, 1, 2, 3, 4, 5].map((q) => `<g class="cang" style="--x:${f1(x)}px;--y:${f1(y)}px;animation-delay:-${(q * 0.9).toFixed(1)}s"><g class="cpata"><path d="M-8 1-13 5M8 1l5 4M-7-3-11-8M7-3l4-5" stroke="${INK}" stroke-width="2.600" fill="none"/><circle cx="-12" cy="-10" r="4" fill="#ff6242" stroke="${INK}" stroke-width="2"/><circle cx="12" cy="-10" r="4" fill="#ff6242" stroke="${INK}" stroke-width="2"/><ellipse rx="9.500" ry="6.500" cy="-2" fill="#ff6242" stroke="${INK}" stroke-width="2.200"/><circle cx="-3.500" cy="-9" r="2.600" fill="#fff" stroke="${INK}" stroke-width="1.500"/><circle cx="3.500" cy="-9" r="2.600" fill="#fff" stroke="${INK}" stroke-width="1.500"/></g></g>`).join('')); }).join('');
    g.append(n); sitios.forEach((i) => cortes.add(i)); setTimeout(() => n.classList.add('seva'), 15000); setTimeout(() => { n.remove(); sitios.forEach((i) => cortes.delete(i)); boton('desfile', false); if (id === turnoEv && !ocupado) di(ISLE.desfile.nm, ISLE.desfile.off); }, 16000);
  } else if (k === 'noche') {
    oscuro = true; caja.classList.add('oscura'); luces(TILES.map((_, i) => i).filter((i) => i < FIJAS && tipo(i) === 'L').map((i) => [i, '#c9ff5a'])); setTimeout(() => { if (!resuelve) luces([]); }, 9000);
    setTimeout(() => { oscuro = false; caja.classList.remove('oscura'); boton('noche', false); }, 15000);
  } else { const l = TILES.map((_, i) => i).filter((i) => i < FIJAS && TILES[i].t === 'T'); g.insertAdjacentHTML('beforeend', `<g class="puestos">${l.map((i, n) => enc(i, `<path d="M-20-18-15-34h30l5 16q-5 6-10 0-5 6-10 0-5 6-10 0-5 6-10 0z" fill="#ff3d7f" stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"/><path d="M-10-18.500-7-34h6v15.500zM10-18.500 7-34H1v15.500z" fill="#fff"/>`, 'brota').replace('class="brota"', `class="brota" style="animation-delay:${n * 60}ms"`)).join('')}</g>`); setTimeout(() => { const e = $('.puestos', g); if (e) e.remove(); boton('rebajas', false); if (id === turnoEv && !ocupado) di(ISLE.rebajas.nm, ISLE.rebajas.off); }, 13000); }
  await espera(calma ? 0 : 1900); if (antes === 'cerca') ve(cerca());
}

/* ---------- Objetos, misión secreta y cómo se gana ---------- */
const DIB = {
  dado2: '<rect x="4" y="17" width="24" height="24" rx="6" fill="#fff" transform="rotate(-10 16 29)"/><rect x="21" y="6" width="23" height="23" rx="6" fill="#ff3d7f" transform="rotate(12 32.500 17.500)"/><g fill="#1d1b3a" stroke="none"><circle cx="10.500" cy="25" r="2.300"/><circle cx="16" cy="29.500" r="2.300"/><circle cx="21.500" cy="34" r="2.300"/></g><g fill="#fff" stroke="none"><circle cx="28.500" cy="13" r="2.200"/><circle cx="37" cy="22" r="2.200"/></g>',
  trucado: '<rect x="6" y="14" width="28" height="28" rx="7" fill="#7b5cff"/><path d="M20 19.500l2.500 5.200 5.700.700-4.200 4 1.100 5.600-5.100-2.800-5.100 2.800 1.100-5.600-4.200-4 5.700-.700z" fill="#ffd23f" stroke-width="2.200"/><path d="M39 3.500l1.600 4.400L45 9.500l-4.400 1.600L39 15.500l-1.600-4.400L33 9.500l4.400-1.600z" fill="#ffd23f" stroke-width="2"/>',
  escudo: '<path d="M24 4l16 6v12c0 10-6.500 17.500-16 22C14.500 39.500 8 32 8 22V10z" fill="#3fa9ff"/><path d="M24 6.800V40.800c7.600-3.900 13-10.300 13-18.800V12z" fill="#1f6fe0" stroke="none" opacity=".5"/><path d="M16.500 23.500l5.500 5.500 10-11.500" fill="none" stroke="#fff" stroke-width="4.600"/>',
  robo: '<circle cx="24" cy="30" r="14" fill="#ffd23f"/><circle cx="24" cy="30" r="8.500" fill="none" stroke="#d98a00" stroke-width="2.400"/><path d="M4 8.500c6.500-3 13-3 20 .500 7-3.500 13.500-3.500 20-.500v8.500c-6.500 4-13.500 4.200-20 1-6.500 3.200-13.500 3-20-1z" fill="#1d1b3a"/><g fill="#fff" stroke="none"><ellipse cx="14.500" cy="13" rx="4.400" ry="2.900"/><ellipse cx="33.500" cy="13" rx="4.400" ry="2.900"/></g>',
  trampa: '<path d="M6 30a18 18 0 0 1 36 0z" fill="#c3c8d6"/><path d="M8 30l4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8z" fill="#fff" stroke-width="2.200"/><rect x="3.500" y="30" width="41" height="9.500" rx="4.700" fill="#ff4d5e"/><circle cx="24" cy="34.700" r="2.300" fill="#1d1b3a" stroke="none"/>',
  cambio: '<g fill="none"><path d="M8 16h31M30 7.500l9 8.500-9 8.500" stroke-width="9.500"/><path d="M8 16h31M30 7.500l9 8.500-9 8.500" stroke="#3fa9ff" stroke-width="4.600"/><path d="M40 33H9M18 24.500L9 33l9 8.500" stroke-width="9.500"/><path d="M40 33H9M18 24.500L9 33l9 8.500" stroke="#ff3d7f" stroke-width="4.600"/></g>',
};
const dib = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
const elige1 = (c, b) => $$('button', c).forEach((o) => o.setAttribute('aria-pressed', o === b));
function cosas() {
  const mo = $('#mochila'), ob = $('#objeto'); mo.innerHTML = Object.keys(CARDS).map((k) => `<button type="button" data-k="${k}" aria-label="${CARDS[k].nm}" aria-pressed="false">${dib(DIB[k])}</button>`).join('');
  const abre = (b) => { elige1(mo, b); const c = CARDS[b.dataset.k]; ob.innerHTML = '<b></b><br><span></span>'; $('b', ob).textContent = c.nm; $('span', ob).textContent = c.txt; }; $$('button', mo).forEach((b) => { b.onclick = () => abre(b); }); abre($('button', mo));
  const mi = $('#mision'), lista = ['anda', 'brilla', 'tesoro', 'gana', 'ultimo', 'atajo', 'seis', 'dobles', 'junto', 'intacto', 'vuela', 'malas', 'adelanta', 'pierde', 'alta', 'racha', 'escudo', 'tiro'].filter((k) => MISSIONS[k]); let m = '';
  mi.onclick = () => { if (mi.classList.toggle('vista')) { m = uno(lista.filter((k) => k !== m)); $('#mision-t').textContent = MISSIONS[m].txt(); $('#mision-v').textContent = `Premio: ${MISSIONS[m].v} monedas`; } };
  const me = $('#metas');
  me.innerHTML = GOALS.map((g, i) => `<button type="button" data-i="${i}" aria-pressed="false">${g.k === 'tg' ? `${g.v} monedas` : g.k === 'vu' ? `${g.v} vueltas` : g.k === 'to' ? `${g.v} minijuegos` : `${g.v} rondas`}</button>`).join('');
  const dice = (b) => { elige1(me, b); const g = GOALS[b.dataset.i], [min, , max] = DURA[g.k + g.v]; $('#meta').textContent = `${g.k === 'tg' ? `Gana quien llegue antes a ${g.v} Monedas Doradas.` : g.k === 'vu' ? `Gana quien complete antes ${g.v} vueltas a la isla.` : g.k === 'to' ? `Torneo sin tablero: gana quien sume más puntos en ${g.v} minijuegos.` : `Gana quien más Monedas Doradas tenga al acabar la ronda ${g.v}.`} ${min === max ? `Dura unos ${min} minutos.` : `Dura de ${min} a ${max} minutos, según cuántos juguéis.`}`; };
  $$('button', me).forEach((b) => { b.onclick = () => dice(b); }); dice($$('button', me)[0]);
  const pr = document.createElement('p'); pr.className = 'obj'; pr.innerHTML = `<span>Y al acabar se reparten premios sorpresa:</span> ${Object.values(AWARDS).map((a) => `<span class="premio">${a.nm}</span>`).join(' ')}`; $('#ganar').append(pr);
}
function leyenda() {
  const c = $('#casillas'), t = $('#casilla'), l = ['S', 'L', 'G', 'O', 'T', 'R', 'H', 'I', 'F', 'C', 'c', 'A', 'Y', 'D', 'W', 'K', 'X', 'Z', 'N', 'P', 'B', 'V', 'J', 'Q', 'E', 'U'].filter((k) => SQ[k]);
  c.innerHTML = l.map((k) => `<button type="button" data-k="${k}" aria-pressed="false"><img src="${cas(k)}" alt="" loading="lazy" width="128" height="128"><span>${SQ[k].nm}</span></button>`).join('');
  $$('button', c).forEach((b) => { b.onclick = () => { const k = b.dataset.k; elige1(c, b); t.hidden = false; t.innerHTML = `<img src="${cas(k)}" alt="" width="128" height="128"><b></b><p></p><div class="elige"><button class="btn" type="button"><span>Verlas en el mapa</span></button></div>`; $('b', t).textContent = SQ[k].nm; $('p', t).textContent = SQ[k].txt; const son = TILES.map((_, i) => i).filter((i) => TILES[i].t === k && (i < FIJAS || k === 'U')); $('.btn', t).onclick = () => { caja.scrollIntoView({ behavior: calma ? 'auto' : 'smooth', block: 'center' }); if (k === 'U') suceso('marea'); ilumina(son); }; ilumina(son); }; });
}
let apaga = 0; function ilumina(l) { if (ocupado) return; if (modo === 'cerca') pideModo('todo'); luces(l.map((i) => [i, '#ffd23f'])); clearTimeout(apaga); apaga = setTimeout(() => { if (!resuelve) luces([]); }, 9000); }

// La casilla de Salida lleva su nombre dibujado: cambia con el idioma
const salidas = () => { $$('#tablero img[src*="cas/S"]').forEach((i) => { i.src = cas('S'); }); $$('#mapa image').forEach((i) => { if (/cas\/S/.test(i.getAttribute('href'))) i.setAttribute('href', cas('S')); }); };
export function monta() {
  salidas(); addEventListener('cc-idioma', salidas);
  caja = $('#mapa'); const at = 'xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"';
  caja.innerHTML = `<svg ${at} class="quieta" role="img" aria-label="Mapa de la isla con todas sus casillas"><defs>${DIBUJOS}</defs>${fondo()}</svg><svg ${at} class="viva" aria-hidden="true">${arriba()}</svg>`; [S1, S2] = $$('svg', caja); cam = todo(); mide(); planta(...XY[0]);
  new ResizeObserver(mide).observe(caja); document.addEventListener('mi-animal', () => { const im = $('.cu image', S2); im.setAttribute('href', mio.src); im.setAttribute('x', -42); im.setAttribute('y', -76); im.setAttribute('width', 84); im.setAttribute('height', 84); }); if (mio.suyo) document.dispatchEvent(new CustomEvent('mi-animal', { detail: { ...mio } }));
  bt.onclick = tira; $('#lupa').onclick = () => pideModo(modo === 'cerca' ? 'todo' : 'cerca');
  // Tocar una casilla la explica (o elige camino, si estás en un cruce); arrastrar mueve el mapa
  let p0 = null, mv = 0; S1.addEventListener('pointerdown', (e) => { p0 = [e.clientX, e.clientY, cam.x, cam.y]; mv = 0; });
  addEventListener('pointermove', (e) => { if (!p0) return; const k = cam.w / caja.clientWidth, dx = e.clientX - p0[0], dy = e.pointerType === 'mouse' ? e.clientY - p0[1] : 0; mv = Math.max(mv, Math.abs(dx) + Math.abs(dy)); if (mv > 6 && modo === 'cerca' && !ocupado) ve({ x: pon(p0[2] - dx * k, -760, 760), y: pon(p0[3] - dy * k, -330, 400), w: cam.w }, true); });
  addEventListener('pointerup', () => { p0 = null; }); addEventListener('pointercancel', () => { p0 = null; });
  S1.addEventListener('click', (e) => { if (mv > 6) return; const c = e.target.closest('.cs'); if (!c) return; const i = +c.dataset.i; if (resuelve) { const o = resuelve.ops.find((q) => q.i === i); if (o) resuelve.fin(o.v); return; } if (!ocupado) { ensena(tipo(i)); const [x, y] = enPantalla(...XY[i]); chispas(x, y, { n: 7, v: 4, r: 4 }); } });
  const ev = $('#eventos'); ev.innerHTML = Object.keys(EV).map((k) => `<button class="evento" type="button" data-e="${k}" aria-pressed="false" style="--c:${EV[k][0]}">${dib(EV[k][2])}<b>${evNm(k)}</b><span>${EV[k][1]}</span></button>`).join('');
  $$('.evento', ev).forEach((b) => { b.onclick = () => { if (ocupado || b.getAttribute('aria-pressed') === 'true') return; const r = caja.getBoundingClientRect(); if (r.bottom < 260 || r.top > innerHeight - 200) caja.scrollIntoView({ behavior: calma ? 'auto' : 'smooth', block: 'center' }); suceso(b.dataset.e); }; });
  leyenda(); cosas();
  if (!calma) setInterval(() => { if (!ocupado && vivo('tablero')) anima(420, (k) => planta(XY[pos][0], XY[pos][1], Math.sin(Math.PI * k) * 16)); }, 3600);
}
