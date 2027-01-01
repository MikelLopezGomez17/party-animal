// Los decorados de la página de CoCo Party (docs/web/img/*.svg). Se dibujan con números para que todos tengan el mismo trazo,
// la misma luz (arriba a la izquierda) y los mismos colores que el juego.   node herramientas/web/dibujos.mjs
import fs from 'node:fs';
const D = new URL('../../docs/web/img/', import.meta.url).pathname, INK = '#1d1b3a';
let sem = 7, nid = 0; const az = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + (b - a) * (sem / 2147483647); };
let FINO = 10; const u = (x) => Math.round(x * FINO) / FINO, P = (l, z = 'z') => 'M' + l.map(([x, y]) => u(x) + ' ' + u(y)).join('L') + z;
const circ = (x, y, r) => `M${u(x - r)} ${u(y)}a${u(r)} ${u(r)} 0 1 1 ${u(2 * r)} 0a${u(r)} ${u(r)} 0 1 1 ${u(-2 * r)} 0z`;
const p = (d, f, mas = '') => `<path d="${d}" fill="${f}"${mas ? ' ' + mas : ''}/>`, raya = (w, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
// Varios círculos fundidos en una sola forma, con su contorno por fuera, la sombra abajo a la derecha y un brillo arriba a la izquierda
const bulto = (cs, c, luz, som, w = 5) => { const d = cs.map((q) => circ(...q)).join(''), id = 'r' + (++nid); return p(d, som, raya(w * 2)) + `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">` + p(d, som) + p(cs.map(([x, y, r]) => circ(x - r * 0.17, y - r * 0.2, r * 0.95)).join(''), c) + p(cs.filter((q, i) => cs.length > 9 ? i % 2 : q[1] === Math.min(...cs.map((o) => o[1]))).map(([x, y, r]) => circ(x - r * 0.36, y - r * 0.44, r * 0.34)).join(''), luz) + '</g>'; };
const guarda = (n, w, h, x, mas = '') => { fs.writeFileSync(D + n + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${mas}>${x}</svg>\n`); console.log(n.padEnd(12), (fs.statSync(D + n + '.svg').size / 1024).toFixed(1) + ' KB'); };
// Una hoja de palmera: el nervio cae con su peso y el borde lleva cortes
function fronda(x, y, a, l, cae, W, c, luz, som, w = 5) {
  const N = 9, en = (t) => [x + Math.cos(a) * l * t, y + Math.sin(a) * l * t + cae * t * t], no = (t) => { const vx = Math.cos(a) * l, vy = Math.sin(a) * l + 2 * cae * t, m = Math.hypot(vx, vy); return [-vy / m, vx / m]; }, an = (t) => W * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.75) * (1 - 0.25 * t);
  const lado = (s) => { const o = []; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 0.82) / N, t2 = (i + 0.95) / N; for (const [t, k] of [[t0 + 0.02, i ? 0.42 : 0], [t1, 1], [t2, 0.86]]) { const q = en(t), n = no(t), v = an(t) * k * s; o.push([q[0] + n[0] * v, q[1] + n[1] * v]); } } return o; };
  const arr = lado(-1), aba = lado(1), pu = en(1.03), d = P([[x, y], ...arr, pu, ...aba.reverse()]), ner = P([en(0), en(0.2), en(0.4), en(0.6), en(0.8), en(0.97)], '');
  return p(d, som, raya(w * 2)) + p(d, som) + p(P([[x, y], ...arr, pu, en(0.8), en(0.6), en(0.4), en(0.2)]), c) + p(P([en(0.12), ...arr.slice(4, 16).map(([q, r], i) => { const m = en(0.16 + i * 0.045); return [m[0] + (q - m[0]) * 0.55, m[1] + (r - m[1]) * 0.55]; }), en(0.62)]), luz, 'opacity=".55"') + p(ner, 'none', raya(w * 0.8));
}
// ---------- Nubes ----------
guarda('nube', 320, 150, bulto([[70, 96, 40], [120, 66, 52], [186, 58, 46], [244, 92, 42], [160, 100, 42], [105, 104, 36], [205, 106, 34]], '#ffffff', '#ffffff', '#cfeaff', 4.5));
guarda('nube2', 240, 110, bulto([[56, 70, 30], [100, 48, 38], [150, 62, 34], [186, 78, 24], [120, 78, 28]], '#ffffff', '#ffffff', '#d9efff', 4));
// ---------- Volcán ----------
{
  const cono = 'M10 560C170 520 300 330 356 126C372 112 392 118 404 124C420 112 446 110 462 122C476 112 500 112 516 124C528 118 540 120 548 128C606 330 742 520 890 560z', id = 'v';
  let x = p(cono, '#8d4b50', raya(12)) + `<clipPath id="${id}"><path d="${cono}"/></clipPath><g clip-path="url(#${id})">` + p(cono, '#a9605a');
  x += p('M470 100C520 250 560 420 520 570H900V100z', '#83434f') + p('M600 240C640 360 720 470 800 570H900V240z', '#6f3748');
  for (const [a, b, c, d] of [[330, 250, 262, 380], [402, 300, 372, 452], [300, 400, 214, 500], [560, 260, 600, 372], [640, 400, 706, 492]]) x += p(`M${a} ${b}Q${(a + c) / 2 + 14} ${(b + d) / 2} ${c} ${d}`, 'none', raya(6, '#6b3346') + ' opacity=".6"');
  x += p('M340 128C356 104 540 104 562 130C550 156 520 152 508 170C500 196 520 220 512 262C506 292 470 292 466 262C462 232 474 210 456 196C444 188 436 204 436 232C436 300 420 330 424 392C428 430 384 432 384 392C384 340 404 300 398 244C394 212 376 216 372 236C366 262 338 258 342 232C346 200 372 176 352 158z', '#ff7a1f', raya(9)) + p('M372 134C410 122 500 122 534 138C520 150 500 148 494 170C488 196 502 222 494 256C490 268 484 268 482 256C480 232 490 206 470 184C452 168 424 178 422 222C420 290 408 330 408 388C406 402 400 402 400 388C400 330 420 290 412 230C408 194 384 188 370 206C376 176 384 160 372 134z', '#ffd23f');
  x += '</g>' + p('M346 130C356 98 384 112 402 104C420 90 450 92 462 102C480 92 512 92 522 106C540 104 556 112 556 132C520 150 390 152 346 130z', '#5a2c40', raya(9)) + `<ellipse cx="452" cy="124" rx="84" ry="13" fill="#ffb020"/><ellipse cx="444" cy="122" rx="52" ry="7" fill="#fff0a0"/>`;
  const f = []; for (let i = 0; i < 15; i++) f.push([20 + i * 62 + az(-10, 10), 540 - 34 * Math.sin(i / 14 * Math.PI) + az(-6, 12), az(38, 56)]); x += bulto(f, '#3fa872', '#62c48b', '#2d8760', 5) + '<path d="M0 560h900v60H0z" fill="#2d8760"/>';
  guarda('volcan', 900, 600, x);
}
// ---------- Selva: copas redondas, pinos y árboles rosas, como en la isla ----------
{
  const tr = (x, y, h) => p(`M${x - 9} ${y}L${x - 6} ${y - h}h12L${x + 9} ${y}z`, '#8a5636', raya(5)); const V = [['#33b25e', '#6fd884', '#238d4b'], ['#27a052', '#58c878', '#1b7c40'], ['#4cc36a', '#8ce69a', '#2f9c50']], R = ['#ff9ccb', '#ffc9e3', '#ea6ea9'];
  const copa = (x, y, r, c) => tr(x, y + r * 1.7, r) + bulto([[x - r * 0.6, y + r * 0.2, r * 0.62], [x + r * 0.62, y + r * 0.22, r * 0.6], [x, y - r * 0.32, r * 0.74], [x, y + r * 0.42, r * 0.6]], ...c, 5);
  const pino = (x, y, h, c = ['#1f8a55', '#136b40']) => { let o = tr(x, y, h * 0.3); for (let i = 0; i < 3; i++) { const w = h * (0.36 - i * 0.075), b = y - h * (0.16 + i * 0.25), t = b - h * 0.4; o += p(`M${u(x - w)} ${u(b)}Q${x} ${u(b + 14)} ${u(x + w)} ${u(b)}L${x} ${u(t)}z`, c[0], raya(5)) + p(`M${x} ${u(b + 6)}Q${u(x + w * 0.6)} ${u(b + 5)} ${u(x + w - 5)} ${u(b - 2)}L${x} ${u(t + 6)}z`, c[1]); } return o; };
  let x = ''; { const g = []; for (let i = 0; i < 24; i++) g.push([i * 70 + az(-10, 10), 214 + az(-10, 10), az(48, 62)]); x += bulto(g, '#1c7f45', '#1c7f45', '#17703c', 4) + '<path d="M0 220h1600v80H0z" fill="#17703c"/>'; }
  const L = []; for (let i = 0; i < 26; i++) L.push([20 + i * 63 + az(-16, 16), az(118, 150), i % 5 === 2 ? 'p' : 'c', i]);
  for (const [a, b, t, i] of L) x += t === 'p' ? pino(a, b + 110, az(170, 205)) : copa(a, b, az(44, 58), i === 7 || i === 18 || i === 23 ? R : V[i % 3]);
  const f = []; for (let i = 0; i < 30; i++) f.push([i * 56 + az(-12, 12), 268 + az(-12, 14), az(34, 50)]); x += bulto(f, '#3dbb63', '#7fdf8f', '#279250', 5) + '<path d="M-10 290h1640v60H-10z" fill="#279250"/>';
  guarda('selva', 1600, 320, x);
}
// ---------- Playa ----------
{
  const bor = 'M-20 84L0 74C120 40 210 62 330 50C470 34 560 70 700 54C850 36 960 66 1090 46C1230 28 1330 66 1450 48C1510 40 1560 48 1600 56L1620 62V440H-20z'; let x = p(bor, '#ffe2a0', raya(7)) + p('M0 150C200 118 420 170 640 138C900 104 1180 176 1600 128V420H0z', '#ffd88a') + p('M0 268C260 236 520 290 820 258C1100 232 1380 290 1600 252V420H0z', '#f9cb74');
  for (let i = 0; i < 70; i++) x += `<ellipse cx="${u(az(10, 1590))}" cy="${u(az(96, 400))}" rx="${u(az(2.5, 5))}" ry="${u(az(1.6, 3))}" fill="${az() > 0.5 ? '#e9b45a' : '#fff1c6'}"/>`;
  for (const [a, b, s] of [[96, 66, 1], [520, 62, 0.9], [905, 56, 1.1], [1290, 50, 0.9]]) x += `<g transform="translate(${a} ${b}) scale(${s})">` + p('M-26 6C-34 -14 -30 -30 -24 -40C-20 -26 -14 -14 -12 2C-12 -20 -4 -40 2 -52C8 -36 8 -16 6 2C10 -14 18 -28 28 -36C30 -18 24 -4 16 8z', '#3dbb63', raya(5)) + '</g>';
  // Estrella, concha y pelota de playa
  const est = (a, b, r, g) => { const l = []; for (let k = 0; k < 10; k++) { const q = g + k * Math.PI / 5, v = k % 2 ? r * 0.5 : r; l.push([a + Math.cos(q) * v, b + Math.sin(q) * v * 0.72]); } return p(P(l), '#ff8a4a', raya(5)) + [0, 2, 4, 6, 8].map((k) => { const q = g + k * Math.PI / 5; return `<circle cx="${u(a + Math.cos(q) * r * 0.42)}" cy="${u(b + Math.sin(q) * r * 0.3)}" r="2.4" fill="#ffd2a8"/>`; }).join(''); };
  x += est(250, 196, 25, 0.4) + est(1330, 214, 22, 1); x += p('M700 214C684 190 706 172 726 172C748 172 768 190 752 214C740 224 712 224 700 214z', '#ffc4d8', raya(5)) + p('M726 176V216M712 178L716 216M740 178L736 216', 'none', raya(3, '#e88aa9'));
  guarda('playa', 1600, 420, x);
}
// ---------- Palmera ----------
{
  const T = (t) => [120 + 150 * t + 60 * Math.sin(t * Math.PI) * 0.6, 800 - 560 * t], iz = [], de = []; for (let i = 0; i <= 14; i++) { const t = i / 14, [a, b] = T(t), w = 34 - 15 * t; iz.push([a - w, b + 4]); de.push([a + w, b - 4]); }
  const d = P([...iz, ...de.reverse()]); let x = p(d, '#b97a45', raya(12)) + p(d, '#b97a45') + p(P([...iz.map(([a, b]) => [a + 22, b]), ...de.slice().reverse().map(([a, b]) => [a, b]).reverse()]), '#96592f', 'opacity=".75"');
  for (let i = 1; i < 14; i++) { const [a, b] = T(i / 14), w = 34 - 15 * i / 14; x += p(`M${u(a - w)} ${u(b + 4)}Q${u(a)} ${u(b + 18)} ${u(a + w)} ${u(b - 4)}`, 'none', raya(5, '#6e3f22')); }
  const [cx, cy] = T(1), A = Math.PI / 180, h = [[-158, 250, 150, 0, 1], [-22, 250, 150, 0, 1], [-126, 250, 70, 0, 1], [-56, 250, 74, 0, 1], [178, 262, 236, 1], [6, 262, 232, 1], [-145, 262, 118, 1], [-34, 262, 120, 1], [-90, 208, 40, 1]];
  const hj = (l) => l.map(([g, l2, c, f]) => fronda(cx, cy, g * A, l2, c, f ? 42 : 40, ...(f ? ['#35b860', '#8be594', '#1f8f49'] : ['#23924c', '#3fae63', '#17733a']), 4.5)).join('');
  x += hj(h.slice(0, 4)) + hj(h.slice(4)); guarda('palmera', 560, 800, x);
}
// ---------- Olas (se repiten a lo ancho) ----------
const ola = (n, w, h, al, c1, c2, esp) => {
  const N = 30, y = (t) => 8 + al * (0.5 + 0.5 * Math.cos(2 * Math.PI * t) + 0.16 * Math.sin(4 * Math.PI * t)) * 0.86, l = [], m = []; for (let i = -1; i <= N + 1; i++) { const t = i / N; l.push([w * t, y(t)]); m.push([w * t, y(t) + esp * (1.15 + 0.55 * Math.sin(2 * Math.PI * t + 0.8) + 0.3 * Math.cos(6 * Math.PI * t))]); }
  guarda(n, w, h, p(P([...l, [w * 1.1, h + 20], [-w * 0.1, h + 20]]), c1, raya(6)) + (esp ? p(P([...l, ...m.slice().reverse()]), '#ffffff') + p(P(l, ''), 'none', raya(6)) : p(P(m.map(([q, r]) => [q, r + 12]), ''), 'none', raya(7, c2))) + p(`M${w * 0.1} ${h * 0.7}q${w * 0.07} -9 ${w * 0.14} 0t${w * 0.14} 0M${w * 0.58} ${h * 0.62}q${w * 0.06} -8 ${w * 0.12} 0t${w * 0.12} 0`, 'none', raya(5, c2)));
};
ola('ola-a', 300, 130, 30, '#2fc4ea', '#8be8fa', 11); ola('ola-b', 360, 150, 36, '#1fa3dd', '#6fd6f6', 12); ola('ola-c', 420, 170, 40, '#1482cb', '#4fb8ee', 12); ola('ola-lava', 340, 130, 26, '#ff6a1f', '#ffd23f', 0);
{ // Las burbujas del fondo del mar, repartidas sin orden y repetibles hacia los lados y hacia arriba
  let s = 5, b = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, ya = [];
  for (let k = 0; k < 400 && ya.length < 21; k++) { const R = 4 + r() ** 2.4 * 24, x = R + 6 + r() * (688 - 2 * R), y = R + 6 + r() * (888 - 2 * R); if (ya.some(([a, c, q]) => Math.hypot(a - x, c - y) < q + R + 58)) continue; ya.push([x, y, R]); b += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${R.toFixed(1)}" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".5" stroke-width="${(1.6 + R / 14).toFixed(1)}"/><path d="M${(x - R * 0.55).toFixed(1)} ${(y - R * 0.1).toFixed(1)}a${(R * 0.6).toFixed(1)} ${(R * 0.6).toFixed(1)} 0 0 1 ${(R * 0.45).toFixed(1)} ${(-R * 0.47).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${(1.4 + R / 12).toFixed(1)}" stroke-linecap="round"/>`; }
  guarda('burbujas', 700, 900, b); }
// Las orillas: el color del apartado que empieza, con su espuma
ola('orilla', 460, 130, 34, '#ffe2a0', '#f1c878', 13); ola('orilla-mar', 400, 130, 32, '#3ccbee', '#8be8fa', 12); ola('orilla-honda', 440, 130, 34, '#1482cb', '#4fb8ee', 10);
// ---------- Hojas grandes: el borde de la selva ----------
{
  const plat = (x, y, a, l, W, c, luz, som) => { const g = `rotate(${a} ${x} ${y})`, d = `M${x} ${y}C${x - W} ${y - l * 0.25} ${x - W * 0.9} ${y - l * 0.8} ${x} ${y - l}C${x + W * 0.9} ${y - l * 0.8} ${x + W} ${y - l * 0.25} ${x} ${y}z`; let r = `<g transform="${g}">` + p(d, som, raya(6)) + p(`M${x} ${y}C${x - W} ${y - l * 0.25} ${x - W * 0.9} ${y - l * 0.8} ${x} ${y - l}z`, c) + p(`M${x} ${y - 6}V${y - l + 12}`, 'none', raya(5, luz)); for (let i = 1; i < 5; i++) { const q = y - l * (0.12 + i * 0.15), v = W * 0.62 * Math.sin(Math.PI * (0.16 + i * 0.16)); r += p(`M${x} ${u(q)}Q${u(x - v * 0.6)} ${u(q - 10)} ${u(x - v)} ${u(q - l * 0.1)}M${x} ${u(q)}Q${u(x + v * 0.6)} ${u(q - 10)} ${u(x + v)} ${u(q - l * 0.1)}`, 'none', raya(3.5, luz) + ' opacity=".6"'); } return r + '</g>'; };
  FINO = 1; let x = ''; { const g = []; for (let i = 0; i < 26; i++) g.push([i * 65 + az(-12, 12), 236 + az(-12, 12), az(44, 58)]); x += bulto(g, '#1a7c44', '#1a7c44', '#14663a', 5) + '<path d="M0 236h1600v70H0z" fill="#14663a"/>'; }
  const A = Math.PI / 180, C = [['#1f8f4d', '#4fbf74', '#167039'], ['#2aa95a', '#7fdf93', '#1c8244'], ['#178a5a', '#49bd8a', '#0f6a43']];
  for (let i = 0; i < 21; i++) x += plat(i * 80 + az(-14, 14), 292, az(-24, 24), az(166, 236), az(44, 60), ...C[i % 3]);
  for (let i = 0; i < 6; i++) x += fronda(130 + i * 262, 300, (-90 + az(-38, 38)) * A, az(170, 215), az(26, 56), 34, ...C[(i + 1) % 3], 4.5);
  for (let i = 0; i < 18; i++) x += plat(50 + i * 92 + az(-20, 20), 330, az(-34, 34), az(128, 168), az(40, 52), ...C[(i + 2) % 3]);
  FINO = 10; guarda('hojas', 1600, 300, x + '<path d="M0 286h1600v20H0z" fill="#14663a"/>');
}
// Una rama grande para los lados
{ let x = ''; const A = Math.PI / 180; for (const [g, l, c, k] of [[-62, 420, 150, 0], [-30, 440, 190, 1], [4, 430, 210, 0], [40, 360, 160, 1], [-88, 330, 60, 1]]) x += fronda(-20, 300, g * A, l, c, 66, ...(k ? ['#1f9a50', '#5fcf80', '#157a3d'] : ['#178044', '#3fae66', '#0f6233']), 6); guarda('rama', 480, 760, x); }
// ---------- Roca del volcán ----------
{
  const l = []; let a = 0; while (a < 1600) { l.push([a, az(20, 120)]); a += az(34, 84); } l.push([1600, 60]); const d = P([[0, 240], ...l, [1600, 240]]); let x = p(d, '#4a2046', raya(9)); const id = 'q'; x += `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`;
  for (let i = 1; i < l.length - 1; i += 1) { const [q, r] = l[i], s = l[i + 1]; x += p(P([[q, r], [s[0], s[1]], [s[0] - 14, 240], [q + az(-14, 14), 240]]), i % 2 ? '#5d2a52' : '#6d3358'); }
  for (const [q, r, h] of [[150, 96, 74], [196, 108, 40], [610, 92, 96], [655, 104, 52], [1040, 90, 70], [1392, 100, 92], [1440, 108, 48]]) x += p(`M${q - 17} ${r - 60}V${r + h}a17 17 0 0 0 34 0V${r - 60}z`, '#ff6a1f', raya(6)) + p(`M${q - 5} ${r - 60}V${r + h - 8}a5 5 0 0 0 10 0V${r - 60}z`, '#ffd23f');
  guarda('roca', 1600, 220, x + '</g><path d="M0 210h1600v12H0z" fill="#2d1236"/>');
}
// ---------- Fondo del mar ----------
{
  let x = ''; const alga = (a, b, h, c, s) => { let d = `M${a - 9} ${b}`; const N = 5; for (let i = 1; i <= N; i++) d += `Q${u(a - 9 + (i % 2 ? -22 : 22) * s)} ${u(b - h * (i - 0.5) / N)} ${u(a - 8 + 6 * i / N)} ${u(b - h * i / N)}`; for (let i = N - 1; i >= 0; i--) d += `Q${u(a + 13 + (i % 2 ? 22 : -22) * s)} ${u(b - h * (i + 0.5) / N)} ${u(a + 12 - 3 * i / N)} ${u(b - h * i / N)}`; return p(d + 'z', c, raya(5)); };
  const coral = (a, b, s, c, som) => { const r = (q, t, l, w, n) => { if (!n) return ''; const e = [q[0] + Math.cos(t) * l, q[1] + Math.sin(t) * l]; return P([q, e], '') + '|' + w + '#' + r(e, t - az(0.35, 0.6), l * 0.76, w * 0.8, n - 1) + r(e, t + az(0.35, 0.6), l * 0.76, w * 0.8, n - 1); }; const t = r([a, b], -Math.PI / 2, 46 * s, 26 * s, 4).split('#').filter(Boolean).map((q) => q.split('|')); return t.map(([d, w]) => p(d, 'none', raya(+w + 9))).join('') + t.map(([d, w]) => p(d, 'none', raya(+w, c))).join('') + t.map(([d, w]) => p(d, 'none', raya(w * 0.26, som) + ' opacity=".8"')).join(''); };
  const roca = (a, b, r) => { const l = []; for (let k = 0; k <= 8; k++) { const g = Math.PI + k / 8 * Math.PI; l.push([a + Math.cos(g) * r * az(0.9, 1.1), b + Math.sin(g) * r * az(0.62, 0.8)]); } return p(P(l), '#31508f', raya(6)) + p(P([l[1], l[2], l[3], l[4], [a - r * 0.1, b - r * 0.3], [a - r * 0.5, b - r * 0.12]]), '#4c70b8'); };
  for (const [a, h, c, s] of [[60, 190, '#1fae7a', 1], [110, 140, '#178c63', 0.8], [470, 160, '#1fae7a', 0.9], [980, 200, '#178c63', 1], [1030, 150, '#1fae7a', 0.8], [1520, 210, '#1fae7a', 1], [1470, 140, '#178c63', 0.8]]) x += alga(a, 300, h, c, s);
  x += coral(300, 300, 1.05, '#ff5f8f', '#ffb3c8') + coral(780, 306, 0.85, '#ffb020', '#ffe08a') + coral(1300, 300, 1.1, '#9b5cff', '#cdb0ff') + roca(190, 272, 66) + roca(620, 276, 92) + roca(1150, 274, 78) + roca(1400, 274, 62);
  x += p('M0 268C140 238 250 262 380 250C560 232 700 274 880 254C1060 236 1200 272 1360 250C1460 238 1540 246 1600 256V330H0z', '#1d1b3a', raya(6)); guarda('fondo', 1600, 320, x);
}
// ---------- El barco del preregistro: lo de detrás (caseta, chimenea, mástil y banderines) y lo de delante (casco y barandilla). En medio van los personajes ----------
{
  const W = 1000, H = 760, sombra = (d, c) => p(d, c), post = (x, y0, y1, w = 9) => p(`M${x} ${y0}V${y1}`, 'none', raya(w + 9)) + p(`M${x} ${y0}V${y1}`, 'none', raya(w, '#ffffff'));
  // Chimenea y caseta
  let a = p('M330 176h86l10 160H320z', '#ffb020', raya(12)) + p('M330 176h86l10 160H320z', '#ffd23f') + sombra('M384 176h32l10 160h-36z', '#f2a71b') + p('M322 150h102v44H322z', INK, raya(12)) + p('M334 160h40v12h-40z', '#4a4780');
  a += `<circle cx="368" cy="258" r="27" fill="#7d4527" ${raya(6)}/><path d="M368 233a25 25 0 0 0-25 25c0 9 5 17 12 21 15-2 28-14 31-30A25 25 0 0 0 368 233z" fill="#9c5c36"/><circle cx="359" cy="255" r="4.500" fill="${INK}"/><circle cx="377" cy="255" r="4.500" fill="${INK}"/><path d="M361 267q7 7 14 0" fill="none" ${raya(4)}/>`;
  a += p('M104 322h292v230H104z', '#ffffff', raya(12)) + sombra('M330 322h66v230h-66z', '#d5e6fb') + p('M104 496h292v56H104z', '#3f8cff') + p('M104 496h292', 'none', raya(6));
  for (const x of [136, 224]) a += p(`M${x} 372q0-16 16-16h36q16 0 16 16v66h-68z`, '#8be0fb', raya(8)) + p(`M${x + 12} 426l34-58h14l-34 58z`, '#ffffff', 'opacity=".8"');
  a += p('M318 366q0-14 14-14h26q14 0 14 14v186h-54z', '#ff9d3f', raya(8)) + `<circle cx="345" cy="396" r="13" fill="#8be0fb" ${raya(6)}/><circle cx="330" cy="470" r="5" fill="${INK}"/>`;
  // Mástil y banderines: la cuerda cae con su peso desde el mástil hasta la caseta
  a += p('M858 500V92', 'none', raya(24)) + p('M858 500V92', 'none', raya(13, '#b97a45')) + `<circle cx="858" cy="84" r="13" fill="#ffd23f" ${raya(6)}/>` + p('M866 108c26-16 44 12 74-4v62c-30 16-48-12-74 4z', '#2fcf76', raya(8)) + p('M868 150c24-12 42 10 70-2v18c-30 16-48-12-70 2z', '#1fae5e');
  const C = (t) => [410 + 440 * t, 158 - 50 * t + 34 * 4 * t * (1 - t)], col = ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ff9d3f', '#9b5cff'], cu = []; for (let i = 0; i <= 24; i++) cu.push(C(i / 24));
  for (let i = 0; i < 8; i++) { const [x, y] = C((i + 0.32) / 8), [q, r] = C((i + 0.84) / 8); a += p(P([[x, y], [q, r], [(x + q) / 2 + 4, (y + r) / 2 + 44]]), col[i % 6], raya(6)); }
  a += p(P(cu, ''), 'none', raya(6));
  // El suelo de la cubierta y el techo, donde pisan
  a += p('M84 318q0-20 20-20h292q20 0 20 20v10H84z', '#ff5a92', raya(11)) + p('M100 306h240', 'none', raya(7, '#ffb3cd'));
  guarda('barco-a', W, H, a);
  // Casco: más alto por la proa, con su franja blanca, los ojos de buey y el salvavidas
  const casco = 'M44 520C210 560 620 566 964 478C958 604 900 704 842 760H142C88 700 52 612 44 520z', id = 'casco';
  let b = p(casco, '#ff3d7f', raya(13)) + `<clipPath id="${id}"><path d="${casco}"/></clipPath><g clip-path="url(#${id})">` + p(casco, '#ff3d7f') + p('M30 610C240 660 640 664 990 560V780H30z', '#e0296a') + p('M36 516C210 556 620 562 980 470V514C620 608 210 604 36 562z', '#ffffff') + p('M36 562C210 604 620 608 980 514', 'none', raya(7)) + p('M30 690C240 726 660 724 990 640V800H30z', INK, 'opacity=".28"') + '</g>';
  for (const [x, y] of [[500, 636], [606, 628], [712, 614]]) b += `<circle cx="${x}" cy="${y}" r="25" fill="#fff" ${raya(7)}/><circle cx="${x}" cy="${y}" r="15" fill="#8be0fb" ${raya(5)}/><path d="M${x - 8} ${y + 1}a8 8 0 0 1 8-8" fill="none" ${raya(4, '#ffffff')}/>`;
  b += `<g transform="rotate(-8 250 632)"><circle cx="250" cy="632" r="40" fill="none" stroke="${INK}" stroke-width="32"/><circle cx="250" cy="632" r="40" fill="none" stroke="#fff" stroke-width="19"/><circle cx="250" cy="632" r="40" fill="none" stroke="#ffd23f" stroke-width="19" stroke-dasharray="31.400 31.400" stroke-dashoffset="15.700"/></g>`;
  // Barandillas: la de cubierta y la del techo
  const cub = (x) => 548 - 0.0000011 * Math.pow(Math.max(0, x - 430), 3) * 0.55 - Math.max(0, x - 430) * 0.045, ba = []; for (let x = 424; x <= 930; x += 84) ba.push([x, cub(x)]);
  b = ba.map(([x, y]) => post(x, y - 70, y)).join('') + ((l) => p(P(l, ''), 'none', raya(20)) + p(P(l, ''), 'none', raya(10, '#ffffff')))(ba.map(([x, y]) => [x, y - 72])) + b;
  b += [122, 180, 238, 296].map((x) => post(x, 250, 300, 7)).join('') + p('M116 250H302', 'none', raya(18)) + p('M116 250H302', 'none', raya(9, '#ffffff'));
  guarda('barco-b', W, H, b);
}
