// La guía de los minijuegos: lo que sale antes de cada uno, 10 segundos como mucho. Tres dibujos que se mueven (cuatro si uno va
// contra los demás) con una frase cada uno: qué hay que hacer, con qué botones y qué te puede fastidiar.
// Los dibujos son iconos negros en SVG con su propia animación en bucle: no pesan nada y se ven igual en la tele, la tablet y el móvil.
const K = '#1d1b3a', W = '#ffffff', Y = '#ffd23f', R = '#ff4d6d', G = '#2fcf76', B = '#3f9bff', H = '#c9c4d6', N = '#ff8a3d';
let D = 2.6;   // lo que dura el bucle del dibujo que se está haciendo, en segundos

// ---------- Movimiento ----------
const fx = (n) => Math.round(n * 100) / 100;
const an = (tipo, v, k) => `<animateTransform attributeName="transform" type="${tipo}" dur="${D}s" repeatCount="indefinite" values="${v}"${k ? ` keyTimes="${k}"` : ''}/>`;
const mv = (s, v, k) => `<g>${s}${an('translate', v, k)}</g>`, gi = (s, v, k) => `<g>${s}${an('rotate', v, k)}</g>`, es = (s, v, k) => `<g>${s}${an('scale', v, k)}</g>`;
const ve = (s, v, k) => `<g>${s}<animate attributeName="opacity" dur="${D}s" repeatCount="indefinite" values="${v}"${k ? ` keyTimes="${k}"` : ''}/></g>`;
const en = (x, y, s, e = 1, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}${e !== 1 ? ` scale(${e})` : ''}">${s}</g>`;

// ---------- Piezas (todas alrededor del 0,0) ----------
const INK = `stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, f = K, o = '') => `<path d="${d}" fill="${f}" ${o}/>`, li = (d, c = K, w = 3, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const ci = (x, y, r, f = K, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`, re = (x, y, w, h, f = K, r = 0, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`;
const tx = (s, x = 0, y = 5, z = 14, c = K, o = '') => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="middle" ${o}>${s}</text>`;
// Animalito de pie, con los pies en el 0,0
const bicho = (c = K, ojo = c === K ? W : K) => p('M-9 0v-11q0-8 9-8t9 8v11z', c) + ci(0, -25, 10.5, c) + p('M-10-27l-1-10 8 4zM10-27l1-10-8 4z', c) + ci(-4, -26, 2, ojo) + ci(4, -26, 2, ojo);
const cabeza = (c = K) => en(0, 25, ci(0, -25, 10.5, c) + p('M-10-27l-1-10 8 4zM10-27l1-10-8 4z', c) + ci(-4, -26, 2, W) + ci(4, -26, 2, W));
const dedo = p('M-4 6V3a4 4 0 0 1 8 0v12l10 3a5 5 0 0 1 4 6l-2 9a8 8 0 0 1-8 6H4a9 9 0 0 1-7-3L-13 24a3.600 3.600 0 0 1 5-5l4 3z', W, INK);
const ancho = (s) => Math.max(30, String(s).length * 8.6 + 15);
const boton = (s, c = W, w = ancho(s)) => re(-w / 2, -12, w, 24, c, 9, INK) + tx(s, 0, 5, 14, c === K || c === R || c === B ? W : K);
const PUL = '0;.3;.38;.56;.64;1';
// El dedo entra por la esquina para no tapar lo que pone el botón
const pulsa = (x, y, s, c = Y, k = PUL, w) => { const a = fx((w || ancho(s)) / 2 - 7); return en(x, y, es(boton(s, c, w), '1;1;.86;.86;1;1', k) + mv(en(0, 0, dedo, 0.8), `${a + 5} 20;${a + 5} 20;${a} 7;${a} 7;${a + 5} 20;${a + 5} 20`, k)); };
const deja = (x, y, s, c = Y, a = '.1', b = '.75') => { const q = fx(ancho(s) / 2 - 7), k = `0;${a};${b};${fx(+b + 0.06)};1`; return en(x, y, es(boton(s, c), '1;.88;.88;1;1', k) + mv(en(0, 0, dedo, 0.8), `${q + 5} 20;${q} 7;${q} 7;${q + 5} 20;${q + 5} 20`, k)); };
const palanca = (x, y, v, k, r = 17) => en(x, y, ci(0, 0, r, W, INK) + mv(ci(0, 0, 8, K), v, k));
const flecha = (c = K) => p('M-13-4H2v-9L15 0 2 13V4h-15z', c), punta = (c = Y) => p('M-12-4H2v-8L14 0 2 12V4h-14z', c, INK);
const coco = (r = 9, c = K) => ci(0, 0, r, c) + ci(-r * 0.34, -r * 0.2, r * 0.17, W) + ci(r * 0.34, -r * 0.2, r * 0.17, W) + ci(0, r * 0.32, r * 0.2, W);
const cora = (c = R) => p('M0 9C-14-2-9-11-4-10Q-1-10 0-6 1-10 4-10C9-11 14-2 0 9z', c, `stroke="${K}" stroke-width="2.500"`);
const no = (s = 1) => en(0, 0, li('M-9-9L9 9M9-9L-9 9', K, 9) + li('M-9-9L9 9M9-9L-9 9', R, 5), s), si = (s = 1) => en(0, 0, li('M-10 0l7 7L10-8', K, 9) + li('M-10 0l7 7L10-8', G, 5), s);
const estre = (r = 8, c = Y) => p(Array.from({ length: 10 }, (_, i) => { const a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.45 : r; return `${i ? 'L' : 'M'}${fx(Math.cos(a) * q)} ${fx(Math.sin(a) * q)}`; }).join('') + 'z', c, `stroke="${K}" stroke-width="2.500" stroke-linejoin="round"`);
const nota = p('M-5 8a4 3.300 0 1 1 2-3V-9l9-2v13a4 3.300 0 1 1-2.500-3v-6L0-5.500V6z', K), rayas = li('M0-7h-10M2 0h-15M0 7h-10', K, 3);
const suelo = (y = 82, a = 14, b = 146) => li(`M${a} ${y}H${b}`, K, 3), agua = (y = 80, a = 8, b = 152, c = B) => mv(li('M' + (a - 16) + ' ' + y + Array.from({ length: Math.ceil((b - a + 32) / 16) }, () => 'q4-5 8 0t8 0').join(''), c, 4), '0 0;16 0');
const lava = (y) => agua(y, 8, 152, N), polvo = (x, y) => en(x, y, es(ci(-8, 0, 4, H) + ci(0, -4, 5, H) + ci(9, 0, 4, H), '.2;1.2;.2'));
const reloj = (r = 15, k) => ci(0, 0, r, W, INK) + re(-3, -r - 6, 6, 5, K, 1) + gi(li(`M0 0V${-r + 5}`, K, 3.500), '0;360', k), tele = re(-34, -24, 68, 44, K, 7) + re(-29, -19, 58, 34, W, 4) + li('M-12 26h24', K, 4);
const joya = p('M-9-3l4-6H5l4 6L0 9z', B, INK) + li('M-9-3H9', K, 2), cofre = (c = Y) => re(-13, -6, 26, 16, c, 3, INK) + p('M-13-4q0-10 13-10t13 10z', c, INK) + re(-3, -5, 6, 7, K, 1);
const pez = (c = K, s = 1) => en(0, 0, p('M12 0Q4-9-6-2l-8-6v16l8-6Q4 9 12 0z', c) + ci(6, -1.500, 1.600, c === K ? W : K), s), medusa = p('M-10 0a10 10 0 0 1 20 0z', '#c77bff', INK) + li('M-6 3q-3 4 0 8M0 3q-3 4 0 9M6 3q-3 4 0 8', K, 2.500);
const setos = p('M-44-30H44M-44-30V30H30M-18-30V10M12 30V-8H30', 'none', 'stroke="#1f6b3c" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"') + p('M-44-30H44M-44-30V30H30M-18-30V10M12 30V-8H30', 'none', 'stroke="#54bd5c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"'), arco = re(-25, -26, 7, 46, '#c98a4e', 3, INK) + re(18, -26, 7, 46, '#c98a4e', 3, INK) + re(-29, -33, 58, 11, R, 4, INK) + en(0, -42, coco(9, '#e0a010'));
const vaso = p('M-13-34h26l7 34h-40z', R, INK) + p('M-15.500-20h31l2.200 10h-35.400z', '#fff1d2', INK) + re(-22, -5, 44, 8, Y, 3, INK);
const capi = (c = '#a5683f') => p('M-17 8v-10q1-9 13-9h5q3-6 10-5 8 1 7 9t-6 8v7h-5v-5h-14v5z', c, INK) + ci(8, -8, 1.6, K);
const res = (c, m, toro) => re(-20, -14, 34, 18, c, 8, INK) + re(-16, 1, 7, 11, c, 2, INK) + re(5, 1, 7, 11, c, 2, INK) + (toro ? '' : p('M-14-12q8-2 9 4t-9 4q-4-4 0-8z', m) + ci(3, -4, 4, m)) + li(toro ? 'M12-20q-8-3-5-11M22-21q8-2 6-11' : 'M13-22l-3-5M22-22l3-5', K, 3.500) + re(9, -23, 17, 15, c, 6, INK) + ci(25, -13, 4, toro ? '#d9a892' : '#ff9fb4', INK) + ci(19, -17, 1.800), vaca = res(W, K), toro = res('#a0633c', K, 1);
const avestruz = li('M-3-4L-9 6l4 6M4-4l7 8-3 8', K, 3) + li('M7-18Q15-26 12-36', K, 6) + li('M7-18Q15-26 12-36', '#ffb0a0', 3) + ci(-13, -17, 6, W, INK) + ci(0, -14, 11.500, '#4a4668', INK) + p('M17-40l10 3-9 4z', N, INK) + ci(13, -38, 5.500, '#ffb0a0', INK) + ci(14.500, -39, 1.500);
const lorito = (c, abre) => li('M-5 16v5M5 16v5', '#c97a1a', 3) + p('M-13 4C-15-18-4-28 5-27 16-26 17-12 15 2 13 14 7 18 0 18T-12 14z', c, INK) + p('M-13 0q-7 10-3 20 9-4 11-14z', c, INK) + ci(4, -17, 5.500, W) + ci(5.500, -17, 2.200) + p('M12-20q11 1 9 12-6-1-9-5z', K) + (abre ? p('M12-10q7 1 6 7-6 0-7-4z', K) : '') + li('M1-27q-3-7-8-7M5-28q0-6-2-9', K, 3);
const CL4 = [R, B, Y, G], cuatro = (k) => CL4.map((c, i) => en(i % 2 ? 13 : -13, i > 1 ? 13 : -13, (k && k[i] ? (s) => es(s, ...k[i]) : (s) => s)(re(-11, -11, 22, 22, c, 5, INK)))).join('');
const cruz = (i) => [[0, -17, -90], [-17, 0, 180], [0, 17, 90], [17, 0, 0]].map(([x, y, g], k) => en(x, y, (k === i ? (s) => es(s, '1;1;.82;.82;1;1', PUL) : (s) => s)(re(-8, -8, 16, 16, k === i ? G : W, 4, INK) + en(0, 0, p('M-3-5l6 5-6 5z'), 1, g)))).join('') + (i === undefined ? '' : mv(en(0, 0, dedo, 0.7), '14 4;14 4;5 -16;5 -16;14 4;14 4', PUL));
const castillo = p('M-14 14V-8h6v5h5v-5h6v5h5v-5h6v22z', '#f1c27b', INK), gota = p('M0-9q7 8 7 12a7 7 0 0 1-14 0q0-4 7-12z', B, `stroke="${K}" stroke-width="2.500"`);

const tabla = re(-16, -4, 32, 8, '#e8b46a', 2, INK) + ci(-11, 0, 1.4) + ci(11, 0, 1.4), balsa = (n = 5) => re(-34, -4, 68, 9, '#b07a42', 4, INK) + Array.from({ length: n }, (_, i) => re(-31 + i * 12.6, -7, 11, 13, '#e8b46a', 2, INK)).join('');
const barco = li('M-2-4V-36', K, 4) + p('M2-35q20 9 17 27H2z', W, INK) + p('M-6-30q-15 8-14 22h14z', W, INK) + p('M-32-6H34q-5 20-15 20h-32q-14-2-19-20z', '#a96c3c', INK) + ci(-10, 3, 3) + ci(4, 3, 3) + ci(18, 3, 3), diana = (c = R) => ci(0, 0, 13, 'rgba(255,77,109,.3)', `stroke="${c}" stroke-width="3.500"`);
const oveja = (c = K) => li('M-5 0v-5M5 0v-5', c, 5) + [[-9, -6], [9, -6], [0, -5], [-8, -14], [8, -14], [0, -15]].map(([x, y]) => ci(x, y, 6.500, W, `stroke="${K}" stroke-width="2"`)).join('') + ci(0, -26, 9.500, c) + p('M-9-28l-8 3 7 4zM9-28l8 3-7 4z', c) + ci(-3.500, -27, 1.900, c === K ? W : K) + ci(3.500, -27, 1.900, c === K ? W : K) + ci(-4, -35, 4, W, `stroke="${K}" stroke-width="2"`) + ci(4, -35, 4, W, `stroke="${K}" stroke-width="2"`);
const perro = (c = '#c98a4e') => p('M-9 0v-11q0-8 9-8t9 8v11z', c, INK) + ci(0, -26, 10.5, c, INK) + p('M-9-34q-11 1-8 16 7 1 8-9zM9-34q11 1 8 16-7 1-8-9z', '#7a4a26', INK) + ci(-4, -28, 2) + ci(4, -28, 2) + ci(0, -23, 2.500) + re(-9, -17, 18, 4, R, 2), cerca = (x, y, w) => li(`M${x} ${y - 6}h${w}M${x} ${y - 15}h${w}`, '#a9683a', 4) + Array.from({ length: Math.round(w / 14) + 1 }, (_, i) => re(x - 2.500 + i * (w / Math.round(w / 14)), y - 21, 5, 22, '#a9683a', 1)).join('');
const paca = re(-17, -17, 34, 18, Y, 3, INK) + li('M-7-17v18M7-17v18', R, 3), matorral = (c = '#3fae58') => p('M-24 0q-8-14 6-18 2-14 18-12 16-2 18 12 14 4 6 18z', c, INK) + ci(-9, -12, 2, W) + ci(8, -16, 2, Y) + ci(4, -6, 2, R);
const fuego = p('M1-30q3 9 9 13 8 7 4 16-4 8-13 8t-14-8q-4-9 4-15 8-5 10-14z', N, INK) + p('M0-14q7 7 5 13-1 5-5 5t-5-5q-2-6 5-13z', Y), lena = li('M-15 6L13-4M15 6L-13-4', K, 9) + li('M-15 6L13-4M15 6L-13-4', '#a5683f', 5) + [-20, -10, 0, 10, 20].map((x) => ci(x, 9, 5, '#a9adc4', INK)).join(''), palo = li('M0 18V2', K, 7) + li('M0 18V2', '#a5683f', 3.500), chorro = (d) => li(d, K, 11) + li(d, '#8fe0ff', 7) + li(d, W, 2.500);
const grieta = li('M-20 2l9-8 6 9 9-11 6 10 10-7', K, 7) + li('M-20 2l9-8 6 9 9-11 6 10 10-7', B, 2.500), parche = en(0, 0, re(-19, -5, 38, 10, '#e8b46a', 2, INK), 1, 24) + en(0, 0, re(-19, -5, 38, 10, '#f3cd8d', 2, INK), 1, -22), mazo = li('M0 0V-20', K, 7) + li('M0 0V-20', '#a5683f', 3) + re(-10, -29, 20, 12, H, 3, INK), geiser = p('M-7 0q-4-18-13-20 8-8 14-2 2-10 8-10t7 10q8-6 13 2-9 2-13 20z', B, INK);
const pinza = (ab = 1) => li('M0-60V-14', K, 3.500) + p('M-9-8q0-9 9-9t9 9z', Y, INK) + li(`M-7-8L${-15 * ab}-1L${-11 * ab} 12M7-8L${15 * ab}-1L${11 * ab} 12M0-8V9`, K, 7) + li(`M-7-8L${-15 * ab}-1L${-11 * ab} 12M7-8L${15 * ab}-1L${11 * ab} 12M0-8V9`, H, 3), peluche = (c = '#c98a4e') => bicho(c, K), hoyo = p('M-22 0a22 7 0 0 1 44 0 22 7 0 0 1-44 0z', K, `stroke="${Y}" stroke-width="4"`);
// ---------- Los mandos que se repiten: palanca y botón, con el animal haciendo lo mismo ----------
const ACC = {
  salta: (s) => mv(s, '0 0;0 0;0 -14;0 0;0 0', '0;.36;.5;.64;1'),
  corre: (s) => mv(s + ve(en(-16, -14, rayas, 0.8), '0;0;1;1;0;0', '0;.36;.42;.6;.66;1'), '-14 0;-14 0;26 0;26 0;-14 0', '0;.36;.58;.8;1'),
  mueve: (s) => mv(s, '0 0;26 0;26 0;-26 0;-26 0;0 0', '0;.2;.45;.65;.88;1'),
};
const mando = (bt, acc = 'mueve', o = {}) => (bt
  ? en(80, 47, ACC[acc](bicho()) + (o.x || ''), 0.85) + li('M20 48H140', H, 3) + palanca(40, 76, '0 0;8 0;8 0;-8 0;0 0', '0;.15;.7;.85;1') + pulsa(112, 74, bt, o.c || Y)
  : en(80, 47, ACC.mueve(bicho()) + (o.x || ''), 0.85) + li('M20 48H140', H, 3) + palanca(80, 76, '0 0;9 0;9 0;-9 0;-9 0;0 0', '0;.2;.45;.65;.88;1', 19) + mv(en(80, 80, dedo, 0.8), '0 0;9 0;9 0;-9 0;-9 0;0 0', '0;.2;.45;.65;.88;1'));
const vidas = (n, malo) => Array.from({ length: n }, (_, i) => en(80 + (i - (n - 1) / 2) * 32, 38, i === n - 1 ? es(cora(), '1.300;1.300;1.600;0;0', '0;.4;.5;.62;1') : cora(), i === n - 1 ? 1 : 1.3)).join('') + en(80, 92, malo ? mv(bicho(), '0 0;0 0;-3 0;3 0;0 0;0 0', '0;.45;.5;.55;.6;1') : bicho(), 0.95);
const barra = (cs, v, k, y = 0) => { const w = 116 / cs.length; return re(-61, y - 11, 122, 22, K, 9) + cs.map((c, i) => re(-58 + i * w, y - 8, w, 16, c, i && i < cs.length - 1 ? 0 : 5)).join('') + mv(re(-4, y - 15, 8, 30, W, 4, INK), v, k); };

// ---------- Los dibujos y sus frases ----------
// [dibujo, frase, de quién es]: en los de uno contra los demás, 0 = el malo y 1 = los otros. Una función por dibujo, para no hacerlos todos de golpe
const D3 = (d, f) => () => { D = d; return f(); };
// Cangrejo, langosta, tronco del muro, carta con cocos, bocadillo, carro con cañón y puerta de caja fuerte
const cangre = (c = R, s = 1) => en(0, 0, li('M-9 4l-6 5M-5 7l-4 6M9 4l6 5M5 7l4 6M-11-4l-6-5M11-4l6-5', K, 3) + p('M-22-8a6 6 0 1 1 9-2l-5-1zM22-8a6 6 0 1 0-9-2l5-1z', c, INK) + `<ellipse cx="0" cy="0" rx="13" ry="9.500" fill="${c}" ${INK}/>` + ci(-4, -3, 1.900) + ci(4, -3, 1.900) + li('M-4 3q4 3 8 0', K, 2.200), s);
const langos = p('M-26-9a6 6 0 1 1 9-2l-6 0zM-26 9a6 6 0 1 0 9 2l-6 0z', N, INK) + re(-16, -7, 28, 14, N, 7, INK) + p('M12-5l9-5v20l-9-5z', N, INK) + ci(-10, -2, 1.800) + li('M-3-7v14M4-7v14', K, 2.200);
const troncos = (hueco, w = 124, h = 58) => re(-w / 2, -h / 2, w, h, '#c98a4e', 6, INK) + li(Array.from({ length: 7 }, (_, i) => `M${-w / 2 + 16 + i * 15.500} ${-h / 2 + 3}V${h / 2 - 3}`).join(''), '#8f5a2c', 2.500) + hueco;
const carta = (n, c = Y) => re(-15, -21, 30, 42, c, 6, INK) + [[[0, 0]], [[0, -9], [0, 9]], [[0, -12], [0, 0], [0, 12]]][n - 1].map(([x, y]) => en(x, y, coco(n > 2 ? 5 : 6.500, '#7a4a26'))).join(''), dice = (s, c = W, w = 34) => re(-w / 2, -14, w, 26, c, 9, INK) + p('M-6 11l-3 10 11-10z', c, INK) + re(-7, 7, 9, 5, c) + tx(s, 0, 5, 17);
const carro = (c = B) => re(-24, -13, 48, 15, c, 5, INK) + ci(-14, 5, 7.500, '#c98a4e', INK) + ci(14, 5, 7.500, '#c98a4e', INK) + ci(-14, 5, 1.800) + ci(14, 5, 1.800), canon = re(0, -5, 27, 10, '#e8b46a', 4, INK) + re(21, -7, 7, 14, Y, 3, INK) + ci(0, 0, 6);
const pinata = p('M0-17l5 9 10-5-4 10 9 5-10 4 3 10-10-4-7 8-2-10-11 1 6-9-8-7 10-1z', '#ff5fa8', INK) + ci(0, 1, 6, W, INK), caja = (c = '#b9c6da') => ci(0, 0, 27, c, INK) + ci(0, 0, 20, 'none', `stroke="${K}" stroke-width="2"`) + li('M0-12V12M-10.500-6l21 12M-10.500 6l21-12', K, 4) + ci(0, 0, 5, Y, INK), aba = (c, s) => en(0, 0, re(-16, -27, 32, 54, K, 6) + re(-12.500, -23, 25, 46, c, 3) + s);
// El cangrejo gigante de frente: a y k son los momentos en que abre la boca (de 0 a 1)
const grande = (a = '0;0', k = '0;1') => li('M-30 14l-14 14M-24 20l-10 14M30 14l14 14M24 20l10 14', K, 5) + p('M-40-10q-16-8-8-26l8 9 8-10q8 16-4 28zM40-10q16-8 8-26l-8 9-8-10q-8 16 4 28z', R, INK) + `<ellipse rx="38" ry="24" fill="${R}" ${INK}/>` + li('M-12-20V-32M12-20V-32', K, 5) + ci(-12, -34, 8, W, INK) + ci(12, -34, 8, W, INK) + ci(-10, -33, 3) + ci(10, -33, 3) + li('M-20-42l14 5M20-42l-14 5', K, 4) + ve(li('M-14 8q14 8 28 0', K, 4), a.split(';').map((x) => (+x ? 0 : 1)).join(';'), k) + ve(`<ellipse cx="0" cy="8" rx="15" ry="11" fill="${K}"/><ellipse cx="0" cy="14" rx="8" ry="4" fill="#ff8a9a"/>`, a, k);
const garra = p('M-9-34h18l4 20q12 8 7 30l-10 14q0-14-6-20-1 12-10 18-12-20-5-40z', R, INK), arcon = re(-17, -22, 34, 22, '#a96c3c', 2, INK) + re(-17, -31, 34, 12, '#c98a4a', 6, INK) + re(-4, -22, 8, 9, Y, 2, INK), lomo = `<ellipse cx="80" cy="62" rx="74" ry="38" fill="#ff7a55" ${INK}/>` + ci(30, 60, 5, '#ffa98a') + ci(126, 66, 6, '#ffa98a') + ci(70, 34, 4, '#ffa98a') + ci(100, 84, 5, '#ffa98a');
export const GUIA = {
  ya: [
    [D3(3, () => en(80, 50, tele) + ve(en(80, 51, tx('3,45', 0, 5, 24)), '0;1;1', '0;.2;1')), 'Mira el tiempo que sale en la pantalla'],
    [D3(3.6, () => en(50, 88, bicho(), 1.5) + ci(76, 44, 3) + ci(84, 36, 4) + p('M92 30a18 15 0 1 1 20 14q-6 6-14 4-12-2-6-18z', W, INK) + ['1', '2', '3'].map((n, i) => ve(tx(n, 108, 36, 22), ['0;1;1;0;0', '0;0;1;1;0;0', '0;0;1;1'][i], ['0;.05;.3;.34;1', '0;.33;.38;.62;.66;1', '0;.66;.7;1'][i])).join('')), 'Con el ¡YA!, cuenta en tu cabeza'],
    [D3(2.6, () => en(46, 48, reloj(22)) + en(110, 46, es(ci(0, 0, 21, R, INK), '1;1;.86;.86;1;1', PUL) + mv(dedo, '6 16;6 16;2 2;2 2;6 16;6 16', PUL))), 'Pulsa el botón rojo cuando creas que ha llegado'],
  ],
  mates: [
    [D3(2.6, () => mando('ROBA', 'salta')), 'Muévete con la palanca; el botón roba la pelota'],
    [D3(2.8, () => en(66, 24, barra([R, Y, G, Y, R], '-50 0;0 0;0 0;-50 0', '0;.45;.8;1')) + li('M134 30v52M118 44h16', K, 4) + li('M106 46h16', N, 5) + mv(ci(0, 0, 8, N, INK), '50 78;50 78;84 12;114 46;114 80;114 80', '0;.45;.62;.76;.9;1') + en(36, 92, bicho())), 'Mantén pulsado y suelta en lo verde para tirar'],
    [D3(2.4, () => li('M134 18v66M118 34h16', K, 4) + li('M100 36h20', N, 5) + suelo(86) + mv(en(0, 0, bicho() + ci(12, -34, 7, N, INK)), '34 84;60 84;92 58;92 58;92 84;34 84', '0;.3;.5;.62;.75;1')), 'Cerca del aro, el botón hace un mate: 2 puntos'],
  ],
  lava: [
    [D3(1.6, () => en(80, 84, gi(bicho(), '-14;14;-14'), 1.4) + en(36, 38, mv(nota, '0 4;0 -6;0 4'), 1.5) + en(124, 34, mv(nota, '0 -6;0 4;0 -6'), 1.5) + suelo(86)), 'Baila mientras suene la música'],
    [D3(2.6, () => lava(90) + [30, 80, 130].map((x, i) => re(x - 20, 66, 40, 14, i === 2 ? G : H, 6, INK)).join('') + mv(bicho(), '30 66;30 66;55 40;80 66;105 40;130 66;130 66', '0;.2;.32;.44;.56;.68;1')), 'Cuando pare, corre a una piedra encendida'],
    [D3(2.6, () => lava(90) + en(40, 0, re(-20, 56, 40, 14, G, 6, INK) + en(0, 56, bicho())) + mv(re(92, 56, 36, 14, H, 6, INK) + li('M104 57l6 6-4 6', K, 2.500), '0 0;-2 0;2 0;-2 0;0 0;0 50;0 50', '0;.2;.28;.36;.42;.66;1') + mv(en(110, 56, bicho(H, K)), '0 0;0 0;0 50;0 50', '0;.42;.66;1')), 'Las demás se rompen y caen a la lava'],
  ],
  comba: [
    [D3(1.8, () => en(80, 80, mv(bicho(), '0 0;0 0;0 -24;0 0;0 0', '0;.34;.52;.7;1')) + `<path fill="none" stroke="${R}" stroke-width="5" stroke-linecap="round" d="M22 50Q80 0 138 50"><animate attributeName="d" dur="${D}s" repeatCount="indefinite" values="M22 50Q80 -10 138 50;M22 50Q80 118 138 50;M22 50Q80 -10 138 50" keyTimes="0;.52;1"/></path>` + ci(18, 50, 7) + ci(142, 50, 7)), 'Salta justo antes de que llegue la cuerda'],
    [D3(1.8, () => pulsa(80, 30, 'SALTA', Y, '0;.24;.34;.48;.56;1') + en(80, 88, tx('Un toque, un salto', 0, 0, 15))), 'Pulsa SALTA; no puedes saltar en el aire'],
    [D3(2.6, () => vidas(3, 1)), 'Si te da la cuerda, pierdes una de tus 3 vidas'],
  ],
  saco: [
    [D3(0.7, () => en(44, 44, es(boton('IZQ', R), '1;.84;1;1', '0;.25;.5;1') + mv(dedo, '6 14;3 3;6 14;6 14', '0;.25;.5;1')) + en(114, 44, es(boton('DER', B), '1;1;.84;1', '0;.5;.75;1') + mv(dedo, '6 14;6 14;3 3;6 14', '0;.5;.75;1'))), 'Pulsa los dos botones lo más rápido que puedas'],
    [D3(0.7, () => suelo(90) + li('M112 6v10', K, 4) + en(112, 16, gi(re(-15, 0, 30, 54, R, 11, INK) + li('M-15 14h30', K, 3), '0;-14;0')) + en(62, 88, bicho(), 1.25) + mv(ci(0, 0, 8, R, INK), '74 60;92 52;74 60')), 'Cada pulsación es un puñetazo'],
    [D3(3, () => en(46, 50, reloj(20)) + en(112, 58, ve(tx('60', 0, 0, 34), '0;0;1;1', '0;.5;.55;1') + ve(tx('24', 0, 0, 34), '1;1;0;0', '0;.5;.55;1'))), 'Tienes 30 segundos: gana quien más golpes dé'],
  ],
  equilibrio: [
    [D3(3, () => li('M8 80H152', K, 3) + en(80, 80, gi(bicho() + li('M-34-14H34', K, 4) + re(-42, -22, 12, 16, K, 3) + re(30, -22, 12, 16, K, 3), '0;24;0;0', '0;.4;.75;1')) + ve(en(34, 26, boton('IZQ', Y)) + en(38, 30, dedo, 0.8), '.25;.25;1;1;.25', '0;.36;.42;.72;1')), 'Si te vences a un lado, pulsa el botón contrario'],
    [D3(2.2, () => li('M8 84H152', K, 3) + en(96, 84, gi(bicho(), '0;0;26;26;0', '0;.3;.5;.7;1')) + mv(li('M0 0h34q9-1 7-9t-10-3M4 12h42q9 1 7 9t-10 3', B, 5), '-50 26;-10 26;24 26;60 26')), 'El viento empuja: carga peso en contra'],
    [D3(2.6, () => li('M8 44H152', K, 3) + en(80, 44, gi(bicho(), '0;30;62;62;0', '0;.25;.42;.99;1')) + ve(en(80, 72, no(1.300)), '0;0;1;1;0', '0;.45;.5;.95;1')), 'Si te inclinas demasiado, te caes'],
  ],
  canoas: [
    [D3(3, () => li('M80 98V66M80 66Q30 56 24 6M80 66V6M80 66Q130 56 136 6', B, 17) + mv(p('M0-15q9 15 0 30q-9-15 0-30z', R, INK), '80 90;80 66;80 66;80 90', '0;.45;.95;1') + ve(en(80, 34, p('M-46 10a13 13 0 0 1 10-21 17 17 0 0 1 30-6 16 16 0 0 1 30 2 13 13 0 0 1 12 25z', W, INK)), '0;1;1;0', '0;.3;.8;1')), 'La niebla tapa los tres caminos del río'],
    [D3(2.6, () => [['‹', 34], ['^', 80], ['›', 126]].map(([, x], i) => en(x, 36, re(-18, -18, 36, 36, i === 1 ? Y : W, 9, INK) + en(0, 0, flecha(), 0.85, [-150, -90, -30][i]))).join('') + mv(dedo, '126 48;80 60;80 44;80 44;80 60;126 48', '0;.35;.45;.65;.75;1')), 'Elige uno en tu móvil, en secreto'],
    [D3(2.8, () => re(56, 0, 48, 100, '#9adcf5', 0) + en(80, 38, re(-34, -8, 68, 16, '#a5683f', 7, INK)) + mv(p('M0-17q10 17 0 34q-10-17 0-34z', R, INK), '80 90;80 64;80 64;80 64', '0;.4;.95;1') + ve(en(80, 38, no(1.600)), '0;0;1;1;0', '0;.42;.48;.95;1')), 'Si hay un tronco o una catarata, quedas fuera'],
  ],
  // «¡Rápidos!», la sorpresa de Canoas, no se juega como las canoas de siempre: lleva su propia guía
  'canoas*': [
    [D3(2.6, () => [['‹', 34], ['^', 80], ['›', 126]].map(([, x], i) => en(x, 36, re(-18, -18, 36, 36, i === 2 ? Y : W, 9, INK) + en(0, 0, flecha(), 0.85, [-150, -90, -30][i]))).join('') + mv(dedo, '34 60;34 44;34 44;80 60;126 44;126 44;34 60', '0;.12;.24;.4;.56;.76;1')), 'Toca un lado y tu canoa cambia de camino al momento'],
    [D3(2.6, () => re(8, 0, 144, 100, '#9adcf5', 0) + mv(en(80, 0, re(-20, -8, 40, 16, '#a5683f', 7, INK)), '0 -12;0 114;0 114', '0;.62;1') + mv(en(126, 0, p('M-19 9q-2-15 9-17 7-8 15 0 12 1 13 17z', H, INK)), '0 -14;0 -14;0 116', '0;.42;1') + mv(en(80, 78, p('M0-17q10 17 0 34q-10-17 0-34z', R, INK)), '0 0;0 0;46 0;46 0;0 0;0 0', '0;.2;.33;.6;.73;1')), 'Esquiva todo lo que venga: cada vez se va más deprisa'],
    [D3(3, () => re(8, 0, 144, 100, '#9adcf5', 0) + en(66, 26, re(-24, -8, 48, 16, '#a5683f', 7, INK)) + mv(p('M0-17q10 17 0 34q-10-17 0-34z', R, INK), '66 82;66 56;66 82;66 82;66 56;66 56', '0;.2;.28;.5;.7;1') + en(122, 58, ci(0, 0, 15, W, INK) + ci(0, 0, 11, 'none', `stroke="${R}" stroke-width="6" stroke-dasharray="8.64 8.64"`) + ci(0, 0, 7, '#9adcf5', INK) + ve(no(1.3), '0;0;1;1;0', '0;.2;.24;.97;1')) + ve(en(66, 34, no(1.700)), '0;0;1;1;0', '0;.7;.75;.96;1')), 'El flotador te salva una vez. Al segundo golpe, fuera'],
  ],
  karts: [
    [D3(2.6, () => en(80, 40, gi(re(-13, -22, 26, 42, R, 8, INK) + re(-20, -17, 7, 12) + re(13, -17, 7, 12) + re(-20, 7, 7, 12) + re(13, 7, 7, 12) + ci(0, 0, 7), '0;-22;-22;22;22;0', '0;.2;.4;.6;.85;1')) + en(28, 78, ve(re(-16, -14, 32, 28, Y, 8, INK), '1;1;.3;.3;1', '0;.4;.45;.85;1') + en(0, 0, flecha(), 0.75, 180)) + en(132, 78, ve(re(-16, -14, 32, 28, Y, 8, INK), '.3;.3;1;1;.3', '0;.4;.45;.85;1') + en(0, 0, flecha(), 0.75))), 'Gira con las flechas: el kart acelera solo'],
    [D3(3, () => deja(80, 26, 'DERRAPE', Y, '.08', '.6') + mv(ve(en(-20, 0, p('M0-7l-18 7 18 7z', N, INK)), '0;0;1;1;0', '0;.62;.66;.95;1') + gi(re(-18, -9, 36, 18, R, 7, INK) + ci(-10, 11, 5) + ci(11, 11, 5), '0;-14;-14;0;0', '0;.1;.6;.66;1'), '20 78;60 78;70 78;170 78', '0;.4;.62;1')), 'Mantén DERRAPE en la curva y suelta: sale el turbo'],
    [D3(2.8, () => mv(re(-18, -9, 36, 18, R, 7, INK) + ci(-10, 11, 5) + ci(11, 11, 5), '20 74;74 74;74 74;110 74', '0;.4;.6;1') + ve(en(76, 40, p('M-14-2h28l-5 14H-9z', '#e3a969', INK) + ci(-6, -7, 6, R, INK) + ci(6, -7, 6, Y, INK)), '1;1;0;0;1', '0;.36;.42;.96;1') + ve(en(118, 26, boton('OBJETO')), '.25;.25;1;1;.25', '0;.42;.48;.96;1')), 'Coge las cestas de fruta y usa el OBJETO'],
  ],
  parkour: [
    [D3(2.6, () => mando('SALTA', 'salta')), 'Muévete y salta de plataforma en plataforma'],
    [D3(3.4, () => re(20, 60, 34, 10, H, 4, INK) + re(66, 42, 34, 10, H, 4, INK) + re(112, 24, 34, 10, Y, 4, INK) + mv(en(0, 0, bicho(), 0.75), '37 60;37 60;60 26;83 42;83 42;106 8;129 24;129 24', '0;.1;.2;.3;.45;.55;.65;1') + mv(re(0, 0, 160, 60, N) + agua(0, 0, 160, R), '0 96;0 66;0 66', '0;.9;1')), 'La lava sube sin parar: llega a la cima'],
    [D3(2.6, () => vidas(2, 1)), 'Tienes 2 vidas: a la segunda, fuera'],
  ],
  flechas: [
    [D3(3.6, () => [-90, 0, 90].map((a, i) => ve(en(34 + i * 46, 46, ci(0, 0, 19, Y, INK) + en(0, 0, flecha(), 0.85, a)), ['0;1;1;1', '0;0;1;1;1', '0;0;1;1'][i], ['0;.08;.9;1', '0;.28;.36;.9;1', '0;.56;.64;1'][i])).join('') + tx('1.º   2.º   3.º', 80, 88, 16, K, 'xml:space="preserve" textLength="112"')), 'Mira en qué orden señala la pata de piedra'],
    [D3(3.6, () => [[0, -26, -90], [27, 0, 0], [0, 26, 90], [-27, 0, 180]].map(([x, y, a]) => en(80 + x, 44 + y, re(-13, -13, 26, 26, W, 7, INK) + en(0, 0, flecha(), 0.62, a))).join('') + mv(en(0, 0, dedo, 0.8), '84 38;80 20;84 34;108 46;104 60;80 70;84 70;84 38', '0;.15;.28;.42;.55;.7;.85;1')), 'Repítelas en tu móvil en el mismo orden'],
    [D3(3, () => [0, 1, 2, 3].map((i) => { const s = en(28 + i * 35, 48, ci(0, 0, 15, i > 1 ? Y : W, INK) + en(0, 0, flecha(), 0.68, [-90, 0, 90, 180][i])); return i > 1 ? ve(s, '0;0;1;1;0', `0;${0.2 + i * 0.1};${0.26 + i * 0.1};.95;1`) : s; }).join('') + ve(en(116, 86, tx('+2', 0, 0, 22)), '0;0;1;1;0', '0;.5;.56;.95;1')), 'Cada ronda se añaden 2 flechas más'],
  ],
  baile: [
    [D3(2.2, () => re(60, 4, 40, 92, W, 8, INK) + re(56, 62, 48, 30, 'none', 9, `stroke="${G}" stroke-width="5"`) + mv(en(80, 0, en(0, 0, punta(), 0.9, -90)), '0 -10;0 77;0 77;0 110', '0;.6;.75;1')), 'Bajan flechas por tu columna'],
    [D3(2.2, () => re(50, 6, 60, 88, W, 11, INK) + ve(en(80, 32, punta(), 1.100), '0;1;1;0', '0;.15;.7;1') + mv(dedo, '66 58;66 58;98 58;98 58;66 58', '0;.3;.55;.9;1')), 'Desliza el dedo hacia donde apunta'],
    [D3(2.6, () => re(28, 24, 44, 40, 'none', 9, `stroke="${G}" stroke-width="5"`) + en(50, 44, punta(), 0.9, -90) + ve(tx('GENIAL', 50, 88, 16), '0;1;1') + re(92, 24, 44, 40, 'none', 9, `stroke="${H}" stroke-width="5"`) + en(114, 24, punta(H), 0.9, -90) + ve(tx('MAL', 114, 88, 16), '0;0;1;1', '0;.4;.6;1')), 'Hazlo cuando esté dentro del marco'],
  ],
  chef: [
    [D3(2.8, () => re(14, 8, 132, 34, H, 8, INK) + li('M34 16l-8 9 8 9M70 16l-8 9 8 9M106 16l-8 9 8 9', W, 4) + mv(ci(0, 0, 10, R, INK) + p('M-5-9l5-5 5 5z', G), '40 78;40 78;104 24;104 24;40 78', '0;.2;.6;.9;1') + mv(dedo, '40 80;40 80;104 27;112 44;40 80', '0;.2;.6;.75;1')), 'Arrastra comida hasta la cinta y suéltala', 0],
    [D3(2.4, () => en(120, 58, p('M-24-14h48v18a18 18 0 0 1-18 18H-6a18 18 0 0 1-18-18z', K) + li('M-28-14h56', K, 6)) + mv(bicho(), '30 60;76 60;104 30;120 60;120 60', '0;.45;.62;.8;1') + re(94, 58, 52, 22, K, 8) + re(8, 60, 80, 8, H, 4, INK)), 'Haz que caigan a la olla', 0],
    [D3(2.6, () => re(14, 40, 132, 9, H, 4, INK) + mv(li('M0-5l-6 5 6 5', K, 3), '130 60;20 60') + en(80, 40, bicho()) + en(56, 26, rayas, 0.7) + palanca(80, 78, '0 0;0 7;0 7;0 0', '0;.2;.85;1', 16)), 'La cinta te arrastra: corre hacia abajo', 1],
    [D3(2.2, () => suelo(84) + mv(ci(0, 0, 11, G, INK) + li('M-6-7q3 7 0 14M4-9q3 9 0 18', K, 2.500), '150 72;6 72') + en(80, 84, mv(bicho(), '0 0;0 0;0 -32;0 0;0 0', '0;.28;.48;.68;1')) + ve(en(80, 22, boton('SALTA')), '.3;.3;1;1;.3', '0;.22;.3;.6;1')), 'SALTA por encima de las sandías', 1],
  ],
  remo: [
    [D3(1.5, () => agua(92) + en(80, 46, p('M0-34q18 34 0 68q-18-34 0-68z', '#d99a5c', INK) + en(-1, 0, cabeza(), 0.7) + gi(li('M8 0H46', K, 5) + re(40, -6, 14, 12, B, 4, INK), '-24;24;-24') + gi(li('M-8 0H-46', K, 5) + re(-54, -6, 14, 12, B, 4, INK), '24;-24;24'))), 'Remad los dos a la vez para ir más rápido'],
    [D3(2, () => agua(92) + en(80, 50, gi(p('M0-32q17 32 0 64q-17-32 0-64z', '#d99a5c', INK) + gi(li('M-8 0H-44', K, 5) + re(-52, -6, 14, 12, B, 4, INK), '24;-24;24') + li('M8 0H40', H, 5), '0;32;32;0', '0;.6;.85;1')) + ve(li('M104 18q22 8 22 30M118 42l8 8 8-9', K, 4), '0;1;1;0')), 'Si rema solo uno, la barca gira'],
    [D3(3, () => ve(en(118, 30, ci(0, 0, 0) + p('M-18 12q-3-26 16-24 20 0 20 24z', '#9aa0aa', INK)), '1;1') + en(52, 28, li('M-12 8L0-4l12 12M-12 20L0 8l12 12', Y, 7)) + mv(p('M0-17q10 17 0 34q-10-17 0-34z', R, INK), '110 88;96 70;58 48;52 14;52 -20', '0;.25;.5;.75;1')), 'Esquivad las rocas; las flechas dan impulso'],
  ],
  museo: [
    [D3(2.8, () => ve(re(0, 0, 160, 100, Y, 12), '0;0;.75;.75;0', '0;.42;.48;.75;1') + en(46, 60, bicho(), 1.200) + en(46, 24, p('M-9-6h18l5 14h-28z', K)) + pulsa(112, 46, '¡LUCES!', W, '0;.32;.4;.6;.7;1')), 'Pulsa ¡LUCES! para pillar a quien se mueva', 0],
    [D3(2.6, () => suelo(86) + mv(en(0, 0, p('M-14 6q0-9 14-9t14 9z', K) + li('M-9-4l3-7 3 7 3-7 3 7 3-7 3 7', R, 3)), '40 40;40 40;104 78;104 78', '0;.2;.6;1') + mv(dedo, '40 44;40 44;104 82;118 60', '0;.2;.6;1')), 'Arrastra trampas al suelo: no las ven', 0],
    [D3(3, () => re(104, 66, 44, 22, G, 5, INK) + mv(bicho() + ve(en(13, -34, joya, 0.95), '0;0;1;1;0;0', '0;.3;.32;.86;.9;1'), '30 84;30 84;126 80;126 80', '0;.35;.85;1') + ve(en(32, 32, joya), '1;1;0;0', '0;.28;.32;1')), 'Coge joyas y llévalas a la alfombra verde', 1],
    [D3(2.8, () => en(52, 88, bicho(H, K), 1.300) + re(32, 88, 40, 8, H, 2, INK) + deja(112, 56, 'ESTATUA', Y, '.2', '.8') + ve(en(112, 20, gi(p('M-9 6q1-15 9-15t9 15z', R, INK), '-14;14;-14')), '0;1;1;0', '0;.12;.8;1')), 'Suena la alarma: mantén ESTATUA', 1],
  ],
  pulpo: [
    [D3(2.8, () => re(28, 36, 104, 54, '#d99a5c', 6, INK) + li('M28 54h104M28 72h104', K, 2) + mv(ci(0, 0, 14, 'none', `stroke="${R}" stroke-width="5"`) + ci(0, 0, 4, R), '50 20;50 20;100 62;100 62;50 20', '0;.15;.55;.95;1') + mv(dedo, '50 22;50 22;100 64;114 74;50 22', '0;.15;.55;.7;1')), 'Elige un ataque, arrastra y suelta', 0],
    [D3(2.6, () => agua(88) + re(16, 62, 60, 10, '#d99a5c', 4, INK) + mv(bicho(), '50 62;50 62;96 34;118 92;118 110', '0;.35;.55;.78;1') + mv(li('M0 0q24-6 40 12', '#ff5fa2', 11), '-50 44;4 44;4 44;-50 44', '0;.35;.55;1')), 'Tíralos a todos de la balsa', 0],
    [D3(2.6, () => re(16, 70, 128, 14, '#d99a5c', 4, INK) + ve(en(56, 68, `<ellipse rx="22" ry="6" fill="none" stroke="${R}" stroke-width="4"/>`), '0;1;1;0', '0;.15;.7;1') + mv(bicho(), '56 68;56 68;112 68;112 68;56 68', '0;.25;.5;.95;1') + mv(p('M-10-60v48q10 14 20 0v-48z', '#ff5fa2', INK), '56 -10;56 -10;56 74;56 74;56 -10', '0;.5;.62;.75;1')), 'Apártate de la diana antes del golpe', 1],
    [D3(2.2, () => re(16, 78, 128, 12, '#d99a5c', 4, INK) + mv(li('M0 0h30', '#ff5fa2', 12), '-34 70;164 70') + en(80, 78, mv(bicho(), '0 0;0 0;0 -32;0 0;0 0', '0;.26;.48;.7;1')) + ve(en(80, 20, boton('SALTA')), '.3;.3;1;1;.3', '0;.2;.3;.6;1')), 'SALTA el barrido y los agujeros', 1],
  ],
  sierra: [
    [D3(2.6, () => en(80, 30, barra([R, Y, G, Y, R], '-50 0;50 0;0 0;0 0;-50 0', '0;.3;.45;.8;1')) + en(80, 74, es(boton('CORTA', Y), '1;1;.86;.86;1;1', '0;.42;.47;.6;.66;1') + mv(dedo, '9 15;9 15;5 3;5 3;9 15;9 15', '0;.42;.47;.6;.66;1'))), 'Pulsa cuando la flecha esté en el centro'],
    [D3(2.4, () => en(80, 60, ci(0, 0, 21, Y, INK) + ci(-7, -5, 3.500, N) + ci(7, 5, 4.500, N)) + mv(li('M-44-24H44', K, 5) + li('M-40-20l5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5 5-5', K, 2), '72 62;88 62;72 62') + en(20, 92, bicho(), 0.95) + en(140, 92, bicho(), 0.95) + ve(en(20, 38, p('M-8-8h16L0 4z', G, INK)), '1;1;0;0', '0;.48;.52;1') + ve(en(140, 38, p('M-8-8h16L0 4z', G, INK)), '0;0;1;1', '0;.48;.52;1')), 'Os turnáis: primero uno y luego el otro'],
    [D3(2.6, () => en(62, 46, ci(0, 0, 26, Y, INK) + ci(-8, -8, 4, N) + ci(2, 10, 5, N)) + mv(p('M0-26a26 26 0 0 1 0 52z', Y, INK), '66 46;66 46;104 70;104 70', '0;.35;.6;1') + ve(en(128, 34, tx('+1', 0, 0, 26)), '0;0;1;1', '0;.6;.68;1')), 'Al 100 % cae un trozo de queso: un punto'],
  ],
  tarta: [
    [D3(2, () => suelo(90) + mv(en(0, 0, re(-20, -36, 40, 14, '#ffb3cf', 4, INK) + re(-15, -50, 30, 14, W, 4, INK) + re(-9, -63, 18, 13, '#ffb3cf', 4, INK) + ci(0, -67, 4, R) + li('M-30-20H30', K, 4)) + en(-32, 0, bicho(), 0.9) + en(32, 0, bicho(), 0.9), '66 88;94 88;66 88')), 'Llevad la tarta entre los dos, al mismo paso'],
    [D3(2.6, () => suelo(90) + en(50, 88, bicho(), 0.95) + mv(en(0, 0, bicho(), 0.95), '102 88;124 88;124 88;102 88', '0;.35;.9;1') + en(78, 66, gi(re(-20, -14, 40, 14, '#ffb3cf', 4, INK) + re(-15, -27, 30, 13, W, 4, INK), '0;22;22;0', '0;.35;.9;1')) + mv(re(-9, -13, 18, 13, '#ffb3cf', 4, INK), '78 38;92 42;128 80;128 84;78 38', '0;.35;.6;.95;1')), 'Si uno corre más, se inclina y se cae un piso'],
    [D3(3, () => en(80, 40, re(-14, -12, 28, 26, B, 4, INK) + li('M0-12v26', Y, 5) + li('M-7-18q7 0 7 6 0-6 7-6', K, 3)) + mv(re(-13, -9, 26, 18, '#ffb3cf', 5, INK) + en(-20, 10, cabeza(), 0.7) + en(20, 10, cabeza(), 0.7), '80 88;80 80;36 52;36 26;80 -14', '0;.2;.5;.75;1')), 'Rodead los regalos y las pelotas'],
  ],
  bomba: [
    [D3(2.4, () => mando('CORRE', 'corre')), 'Muévete con la palanca; CORRE da un acelerón'],
    [D3(2.8, () => suelo(86) + en(116, 84, bicho(H, K), 1.100) + mv(en(0, 0, bicho(), 1.100), '30 84;84 84;84 84;30 84', '0;.4;.6;1') + mv(coco(11) + li('M7-9q6-6 4-11', K, 3) + es(en(11, -21, estre(6, N)), '1;1.300;1'), '30 32;84 32;116 32;116 32;30 32', '0;.4;.52;.96;1')), 'Acércate a otro para pasarle el coco; al recibirlo, espera 3 segundos'],
    [D3(2.6, () => en(80, 92, bicho()) + ve(en(80, 40, coco(13) + tx('1', 0, -20, 20)), '1;1;0;0', '0;.4;.44;1') + ve(en(80, 40, es(estre(24, N), '.4;.4;1.500;1.600;.4', '0;.42;.55;.75;1')), '0;0;1;1;0;0', '0;.42;.46;.75;.85;1') + en(128, 30, es(cora(), '1.300;1.300;0;0', '0;.5;.6;1')) + en(32, 30, cora(), 1.3)), 'Si te explota encima, pierdes una vida'],
  ],
  cocotero: [
    [D3(3, () => ['1', '2', '3'].map((n, i) => en(36 + i * 44, 34, re(-17, -17, 34, 34, i === 1 ? Y : W, 9, INK) + tx(n, 0, 8, 22))).join('') + mv(dedo, '124 46;80 58;80 42;80 42;80 58;124 46', '0;.35;.45;.65;.75;1')), 'Elige cuántos pasos subir, en secreto'],
    [D3(2.4, () => li('M80 98V12', '#a87647', 12) + p('M80 14q-26-14-40 6 22-8 40-4 18-4 40 4-14-20-40-6z', G, INK) + mv(en(0, 0, bicho(), 0.95), '80 92;80 92;80 58;80 58', '0;.3;.6;1') + ve(en(124, 56, tx('+2', 0, 0, 24)), '0;0;1;1', '0;.4;.5;1') + ve(en(34, 56, si(1.300)), '0;0;1;1', '0;.4;.5;1')), 'Si nadie más ha elegido lo mismo, subes'],
    [D3(2.4, () => en(48, 92, mv(bicho(), '0 0;14 0;0 0;0 0', '0;.3;.45;1')) + en(112, 92, mv(bicho(), '0 0;-14 0;0 0;0 0', '0;.3;.45;1')) + en(48, 34, re(-14, -15, 28, 28, W, 8, INK) + tx('3', 0, 6, 19)) + en(112, 34, re(-14, -15, 28, 28, W, 8, INK) + tx('3', 0, 6, 19)) + ve(en(80, 58, no(1.300)), '0;0;1;1', '0;.28;.34;1')), 'Si coincidís, no sube ninguno'],
  ],
  pesca: [
    [D3(3, () => agua(26, 40, 152) + li('M96 6v0', K, 1) + `<line x1="104" y1="4" x2="104" y2="30" ${INK}><animate attributeName="y2" dur="${D}s" repeatCount="indefinite" values="30;80;30"/></line>` + mv(li('M0 0v8a6 6 0 0 0 12 0', K, 4), '104 28;104 78;104 28') + en(34, 50, es(ci(0, 0, 17, Y, INK), '1;.86;.86;1;1', '0;.05;.5;.56;1') + mv(dedo, '6 14;3 2;3 2;6 14;6 14', '0;.05;.5;.56;1'))), 'Mantén pulsado para bajar; suelta para subir'],
    [D3(3, () => agua(16) + mv(li('M0-70V0a6 6 0 0 0 12 0', K, 4), '56 70;56 40;56 10;56 70') + mv(pez(B, 1.300), '120 74;60 74;60 44;60 -20', '0;.25;.5;1') + mv(pez(Y, 0.85), '6 48;58 48;58 48;58 10', '0;.45;.5;1') + tx('1', 118, 46, 17) + en(136, 40, pez(B, 0.9)) + tx('3', 118, 72, 17) + en(136, 66, pez(Y, 0.8))), 'Coge hasta 3 peces: los dorados valen más'],
    [D3(2.6, () => agua(16) + li('M66-6V54a6 6 0 0 0 12 0', K, 4) + mv(en(0, 0, medusa, 1.400), '130 56;84 56;84 56;130 56', '0;.35;.8;1') + ve(en(72, 34, p('M4-16l-14 18h9l-5 15 15-20H0z', Y, INK), 1.200), '0;0;1;0;1;0;0', '0;.36;.4;.48;.56;.8;1') + mv(pez(K), '66 66;66 66;40 104;40 104', '0;.42;.75;1')), 'Si tocas una medusa, lo sueltas todo'],
  ],
  balsa: [
    [D3(2.4, () => mando('EMPUJA', 'corre', { x: en(38, 0, mv(bicho(H, K), '0 0;0 0;22 0;22 0;0 0', '0;.52;.68;.85;1')) })), 'Muévete y EMPUJA a los demás'],
    [D3(3, () => agua(88) + en(80, 70, gi(re(-56, -5, 112, 11, '#d99a5c', 5, INK) + mv(bicho(), '34 -5;34 -5;-30 -5;-30 -5;34 -5', '0;.3;.6;.8;1') + en(18, -5, bicho(H, K)), '0;13;13;-9;0', '0;.25;.4;.75;1'))), 'La balsa se inclina: corre cuesta arriba'],
    [D3(2.6, () => agua(90) + re(50, 60, 60, 11, '#d99a5c', 3, INK) + en(80, 60, bicho()) + [22, 114].map((x) => mv(re(x, 60, 24, 11, '#d99a5c', 3, INK), '0 0;-2 0;2 0;-2 0;0 0;0 46;0 46', '0;.2;.28;.36;.42;.7;1')).join('')), 'Los trozos de fuera se rompen: ve al centro'],
  ],
  cangrejo: [
    [D3(3, () => en(80, 40, p('M-24 8a24 17 0 0 1 48 0q-24 14-48 0z', N, INK) + ci(-7, -12, 5, W, INK) + ci(7, -12, 5, W, INK) + ci(-7, -12, 2) + ci(7, -12, 2) + mv(ci(-37, 4, 11, R, INK), '0 0;0 0;0 -22;0 -22;0 0', '0;.15;.28;.8;1') + ci(37, 4, 11, B, INK)) + en(50, 84, es(boton('ROJA', R), '1;1;.86;.86;1;1', '0;.42;.5;.65;.72;1')) + en(112, 84, boton('AZUL', B)) + mv(en(0, 0, dedo, 0.8), '60 100;60 100;56 86;56 86;60 100;60 100', '0;.42;.5;.65;.72;1')), 'Pulsa el color de la pinza que levante'],
    [D3(2.6, () => en(80, 52, p('M-24 8a24 17 0 0 1 48 0q-24 14-48 0z', N, INK) + ci(-7, -12, 5, W, INK) + ci(7, -12, 5, W, INK) + ci(-7, -12, 2) + ci(7, -12, 2) + ci(-37, 4, 11, R, INK) + mv(ci(37, 4, 11, B, INK), '0 0;0 -8;2 -9;-2 -8;2 -9;-2 -8;0 0;0 0', '0;.15;.25;.35;.45;.55;.7;1')) + ve(tx('Espera…', 80, 94, 17), '0;1;1;0', '0;.15;.6;.8')), 'Si la pinza tiembla, es un amago: espera'],
    [D3(2.6, () => en(80, 56, p('M-24 8a24 17 0 0 1 48 0q-24 14-48 0z', N, INK) + ci(-7, -12, 5, W, INK) + ci(7, -12, 5, W, INK) + ci(-7, -12, 2) + ci(7, -12, 2) + mv(ci(-37, 4, 11, R, INK) + ci(37, 4, 11, B, INK), '0 0;0 -26;0 -26;0 0', '0;.2;.8;1')) + ve(en(80, 86, no()), '0;0;1;1;0', '0;.2;.28;.8;1')), 'Si levanta las dos, no toques nada'],
  ],
  coquito: [
    [D3(2.8, () => suelo(50) + mv(bicho() + ve(en(-18, -14, rayas, 0.7), '1;1;0;0', '0;.6;.64;1'), '24 48;100 48;100 48', '0;.62;1') + en(136, 38, coco(10, '#e0a800')) + deja(80, 74, 'CORRE', Y, '.04', '.6')), 'Mantén pulsado para avanzar'],
    [D3(2.8, () => ve(en(52, 24, boton('¿SE GIRA?', N)), '0;1;1;0', '0;.1;.85;1') + en(118, 58, es(`<ellipse rx="25" ry="20" fill="#2c8a4a" ${INK}/>` + li('M-9-9l9 8 9-8M0-1v12', K, 2.500) + ci(0, -24, 10, G, INK) + ci(-4, -25, 2) + ci(4, -25, 2), '.1 1;1 1;1 1;.1 1', '0;.25;.85;1')) + en(44, 88, bicho())), 'Si empieza a girarse, suelta… o juégatela: igual es un amago'],
    [D3(2.8, () => suelo(80) + mv(bicho(), '96 78;104 78;104 78;30 78;30 78', '0;.2;.3;.6;1') + ve(en(66, 30, tx('−3 m', 0, 6, 25, R)), '0;0;1;1', '0;.3;.38;1') + ve(en(118, 40, li('M0-12V2M0 10v0', R, 7)), '0;0;1;0;0', '0;.18;.24;.5;1')), 'Si te ve moverte, 3 metros atrás'],
  ],
  voley: [
    [D3(2.4, () => suelo(56) + en(112, 55, es(`<ellipse rx="17" ry="5" fill="none" stroke="${R}" stroke-width="4"/>`, '1;1.250;1')) + mv(coco(9), '10 8;60 -4;112 18;112 18', '0;.4;.75;1') + mv(bicho(), '40 55;112 55;112 55', '0;.6;1') + palanca(40, 80, '0 0;8 0;8 0;0 0', '0;.1;.6;.7', 14)), 'Corre a la marca: ahí va a caer el coco'],
    [D3(2.8, () => suelo(90) + en(40, 89, mv(bicho(), '0 0;0 0;0 -18;0 0;0 0', '0;.44;.54;.7;1')) + mv(coco(9) + [[R, 25, '1;1;0;0;0', '0;.18;.2;.6;1'], [N, 19, '0;0;1;1;0;0', '0;.18;.2;.36;.38;1'], [G, 14, '0;0;1;1;0;0', '0;.36;.38;.54;.56;1']].map(([c, r, v, k]) => ve(ci(0, 0, r, 'none', `stroke="${c}" stroke-width="5"`), v, k)).join(''), '46 22;46 32;146 78;146 78', '0;.5;.8;1') + pulsa(112, 26, '¡DALE!', G, '0;.38;.46;.58;.64;1')), 'GOLPE lo manda al otro campo: en verde sale fuerte'],
    [D3(2.4, () => suelo(90) + mv(gi(bicho(), '0;0;82;82;0', '0;.3;.42;.85;1'), '26 89;40 89;86 86;92 86;26 89', '0;.3;.55;.85;1') + mv(coco(9), '126 40;126 40;122 76;104 44;104 44', '0;.2;.55;.85;1') + palanca(34, 24, '0 0;8 0;8 0;0 0', '0;.16;.8;.9', 14) + pulsa(86, 24, 'TÍRATE', B, '0;.24;.32;.5;.56;1')), 'Si no llegas, palanca y SALTA: te tiras a por él'],
    [D3(2.6, () => suelo(90) + en(64, 89, mv(bicho(), '0 0;0 0;0 4;0 0;0 0', '0;.34;.42;.52;1')) + mv(coco(9), '30 4;64 44;70 8;78 40;78 40', '0;.4;.72;.98;1') + ve(en(116, 40, li('M0 14V-12M-9-3L0-13 9-3', '#0f7d42', 6)), '0;0;1;1;0', '0;.4;.46;.9;1')), 'Si choca contigo, el coco sube: ¡salvado!'],
  ],
  globos: [
    [D3(3, () => en(46, 66, castillo, 1.500) + mv(en(0, 0, bicho(), 0.95), '112 86;46 86;46 86;112 86', '0;.35;.7;1') + en(46, 66, ve(castillo, '0;0;1;1;0;0', '0;.28;.3;.72;.74;1'), 1.500) + en(130, 34, ci(0, 0, 17, W, INK) + mv(ci(0, 0, 8), '0 0;-8 0;-8 0;8 0;8 0;0 0', '0;.05;.35;.6;.9;1'))), 'Con la palanca, escóndete detrás de un castillo'],
    [D3(2.8, () => suelo(90) + en(26, 88, bicho(), 0.95) + li('M36 54Q82-8 130 60', H, 4, 'stroke-dasharray="3 9"') + mv(gota, '36 54;36 54;82 18;130 66;130 66', '0;.55;.72;.9;1') + mv(dedo, '60 58;60 58;84 44;84 44;60 58', '0;.1;.45;.6;1')), 'Arrastra para apuntar y suelta: se ve dónde va a caer'],
    [D3(3.2, () => en(56, 92, bicho(), 1.300) + [0, 1, 2, 3].map((i) => ve(en(98 + (i % 2) * 32, 26 + (i > 1 ? 36 : 0), gota, 1.400), '0;0;1;1', `0;${0.12 + i * 0.18};${0.16 + i * 0.18};1`)).join('')), 'Con 4 globazos estás fuera'],
  ],
  mecha: [
    [D3(3, () => { const q = (x, y) => en(x, y, ci(0, 0, 13, N) + ci(0, 0, 8, Y)); return [[36, 26], [36, 74], [116, 26], [116, 74]].map(([x, y]) => re(x - 13, y - 13, 26, 26, H, 6, INK)).join('') + ve(en(76, 50, coco(11) + li('M7-9q3-7 9-5', K, 3)), '1;1;0;0', '0;.5;.52;1') + ve(q(76, 50) + q(50, 50) + q(102, 50) + q(76, 26) + q(76, 74) + q(24, 50) + q(128, 50), '0;0;1;1;0', '0;.5;.54;.82;.92'); }), 'Deja un coco: explota en cruz'],
    [D3(3, () => re(63, 14, 34, 40, H, 7, INK) + en(38, 64, coco(11) + li('M7-9q3-7 9-5', K, 3)) + ve([14, 38, 62, 86, 110, 134].map((x) => en(x, 66, ci(0, 0, 12, N) + ci(0, 0, 7, Y))).join(''), '0;0;1;1;0', '0;.56;.6;.86;.94') + mv(bicho(), '56 80;112 80;112 46;112 46;56 80', '0;.26;.46;.94;1')), 'Escóndete detrás de una esquina: a ti también te da'],
    [D3(3.2, () => [['#8fe0ff', coco(8) + li('M5-7q2-5 7-4', K, 2.5)], ['#ff9a3d', p('M0-11c11 8 9 21 0 22-9-1-11-9-5-15 1 4 5 3 5-7z')], ['#58e08c', li('M-7-7L0 0-7 7M1-7L8 0 1 7', K, 4)], ['#ffd23f', p('M-7-10h9V1l7 2q2 4 1 7H-7z')]].map(([c, d], k) => en(26 + k * 36, 40, ci(0, 0, 15, c, INK) + d)).join('') + mv(en(0, 0, bicho(), 0.9), '-10 92;170 92', '0;1') + suelo(94, 6, 154)), 'En las cajas hay mejoras: cocos, alcance, velocidad y patada'],
    [D3(3, () => [22, 51, 109, 138].map((x) => en(x, 72, re(-13, -13, 26, 26, H, 6, INK))).join('') + mv(re(-13, -13, 26, 26, H, 6, INK), '80 -20;80 -20;80 72;80 72', '0;.5;.62;1') + ve(ci(80, 86, 14, 'rgba(60,30,40,.35)'), '0;1;1;0', '0;.4;.6;.62') + mv(bicho(), '80 84;80 84;80 40;80 40;80 84', '0;.2;.4;.94;1') + suelo(88, 6, 154)), 'Al final el patio se cierra: no te quedes debajo'],
  ],
  trileros: [
    [D3(3, () => en(80, 74, coco(12, '#e0a010')) + [30, 130].map((x) => en(x, 86, vaso)).join('') + mv(vaso, '80 40;80 40;80 86;80 86;80 40', '0;.3;.42;.94;1')), 'Fíjate en qué vaso esconde el coco'],
    [D3(2.4, () => mv(vaso, '30 74;80 88;130 74;80 60;30 74') + mv(vaso, '130 74;80 60;30 74;80 88;130 74') + en(80, 30, li('M-34 6Q0-16 34 6M26-6l8 12-14 2', K, 5))), 'Los baraja: en cada ronda, más deprisa'],
    [D3(2.6, () => [34, 126].map((x) => en(x, 88, vaso)).join('') + mv(coco(11, '#e0a010'), '34 60;34 60;56 34;80 24;104 34;126 60;126 60', '0;.3;.4;.5;.6;.7;1')), 'Desde la tercera ronda, el coco salta de vaso'],
    [D3(2.8, () => [34, 80, 126].map((x, i) => en(x, 52, vaso + (i === 1 ? '' : ''))).join('') + ve(en(126, 22, si(1.1)), '0;0;1;1;0', '0;.4;.46;.92;1') + mv(en(0, 0, dedo, 0.95), '96 78;96 78;128 56;128 56;96 78', '0;.2;.38;.9;1')), 'Toca tu vaso: si empatáis, gana quien elija antes'],
  ],
  laberinto: [
    [D3(3.2, () => en(80, 50, setos) + mv(en(0, 0, bicho(R), 0.62), '50 62;50 38;80 38;80 62;110 62;110 38;110 38', '0;.16;.36;.52;.72;.88;1')), 'Mueve la palanca y busca la salida'],
    [D3(2.6, () => [[43, 28, R, '-9 4;-9 -5;5 -5;5 -5'], [117, 28, B, '-9 4;5 4;5 -5;5 -5'], [43, 73, Y, '-9 4;-9 -5;-9 -5;5 -5'], [117, 73, G, '-9 4;-2 4;5 4;5 4']].map(([x, y, c, m]) => en(x, y, re(-34, -20, 68, 40, '#f1d9a2', 6, `stroke="${c}" stroke-width="5"`) + en(0, 0, setos, 0.44) + mv(ci(0, 0, 5, c, INK), m))).join('')), 'Cada uno tiene su trozo de pantalla y el mismo laberinto'],
    [D3(3.4, () => en(80, 50, setos) + mv(en(0, 0, bicho(R), 0.62), '50 62;50 38;80 38;80 62;80 38;80 38', '0;.2;.42;.6;.82;1') + ve(en(104, 24, ci(0, 0, 15, W, INK) + li('M-5-4q0-6 6-6t5 5q0 4-5 6v2', K, 4) + ci(1, 9, 2.4, K)), '0;0;1;1;0', '0;.58;.62;.94;1')), 'Cada vez es distinto y no quedan huellas: no te pierdas'],
    [D3(2.6, () => en(112, 60, arco) + mv(en(0, 0, bicho(R), 0.9), '30 66;104 66;104 66', '0;.6;1') + en(40, 24, reloj(13)) + ve(en(112, 22, si(1)), '0;0;1;1', '0;.6;.66;1')), 'Tienes 2 minutos: gana quien antes salga'],
  ],
  camuflados: [
    [D3(3.2, () => [[30, 74], [72, 80]].map(([x, y]) => en(x, y, mv(capi(), '0 0;0 0;0 -20;0 0;0 0', '0;.2;.3;.4;1'))).join('') + en(118, 76, capi() + ve(en(0, -34, tx('¿?', 0, 8, 26, R)), '0;0;1;1;0', '0;.42;.46;.94;1')) + mv(li('M11 11l13 13', K, 8) + ci(0, 0, 17, 'rgba(255,255,255,.35)', `stroke="${K}" stroke-width="5"`), '46 40;46 40;118 74;118 74;46 40', '0;.48;.66;.94;1')), 'Busca a quien no hace lo mismo que la manada', 0],
    [D3(2.8, () => en(50, 60, capi(), 1.25) + mv(ci(0, 0, 27, 'none', INK) + li('M-19-19L19 19M-26-5L5 26M-5-26L26 5M19-19L-19 19M26-5L-5 26M5-26L-26 5', K, 2), '50 -40;50 -40;50 58;50 58;50 -40', '0;.45;.58;.92;1') + en(116, 26, reloj(14)) + pulsa(116, 66, 'ATRAPA', Y)), 'ATRAPA: redes sin límite, una cada 2 segundos', 0],
    [D3(3, () => [[24, 40], [70, 34]].map(([x, y]) => en(x, y, mv(capi(H), '0 0;0 0;0 -16;0 0;0 0', '0;.28;.4;.52;1'))).join('') + en(46, 84, mv(capi() + en(4, -24, p('M-8-8h16L0 4z', Y, INK)), '0 0;0 0;0 -16;0 0;0 0', '0;.4;.52;.64;1')) + pulsa(118, 66, 'SALTA', '#8fe0ff', '0;.3;.38;.5;.58;1')), 'Haz lo mismo que la manada: salta, gira, túmbate o corre a la charca', 1],
    [D3(3, () => [[28, 44], [80, 36]].map(([x, y]) => en(x, y, mv(capi(H), '0 0;0 0;0 -18;0 0;0 0', '0;.16;.26;.36;1'))).join('') + en(66, 84, gi(capi(), '0;0;78;78;0;0', '0;.38;.46;.8;.88;1') + ve(en(0, -30, tx('¿?', 0, 8, 26, R)), '0;0;1;1;0', '0;.42;.46;.94;1')) + mv(li('M11 11l13 13', K, 8) + ci(0, 0, 17, 'none', `stroke="${K}" stroke-width="5"`), '140 24;140 24;72 72;72 72;140 24', '0;.55;.72;.94;1')), 'Si te equivocas o llegas tarde, te sale un «¿?»', 1],
  ],
  tesoro: [
    [D3(3.4, () => en(80, 20, barra([B, '#7cc6ea', Y, N, R], '-50 0;50 0;50 0;-50 0', '0;.55;.85;1')) + suelo(92) + mv(bicho(), '26 90;124 90;124 90;26 90', '0;.55;.85;1')), 'La barra dice si estás frío o caliente'],
    [D3(2.6, () => li('M8 60h42q8 0 10 8t14 8h16q10 0 14-8t12-8h36', K, 3) + mv(cofre(), '82 84;82 84;82 40;82 40', '0;.5;.75;1') + en(34, 60, bicho()) + pulsa(124, 28, 'CAVA', Y, '0;.24;.32;.46;.54;1')), 'Cuando queme, pulsa CAVA'],
    [D3(2.6, () => en(52, 58, es(cofre(Y), '1.700;1.950;1.700')) + en(116, 62, tx('+3', 0, 0, 34)) + en(52, 20, ve(estre(8), '0;1;0')) + en(24, 34, ve(estre(6), '1;0;1'))), 'El cofre dorado vale 3 puntos'],
  ],
  vacas: [
    [D3(2.8, () => re(62, 34, 92, 32, '#d9a86e', 4) + li('M62 34H154M62 66H154', '#54bd5c', 5) + mv(vaca, '66 56;104 56;150 56;178 56;178 56', '0;.3;.6;.72;1') + mv(en(0, 0, bicho(R), 0.72), '84 92;84 92;84 62;84 28;84 28', '0;.42;.56;.72;1') + en(30, 54, cruz(0), 0.95)), 'Un toque, un salto: cruza cuando no pase nadie'],
    [D3(4, () => [[31, '#e6bd84'], [61, '#dfa070'], [91, '#f1dcae']].map(([y, c]) => re(6, y - 21, 148, 24, c, 4)).join('') + mv(en(0, 0, vaca, 0.72), '24 24;118 24') + mv(en(0, 0, toro, 0.72) + en(-24, -4, rayas, 0.6), '0 54;178 54;178 54', '0;.62;1') + mv(en(0, 0, avestruz, 0.62) + en(-20, -8, rayas, 0.7), '-10 86;-10 86;180 86;180 86', '0;.42;.7;1') + ve(ci(146, 80, 5, R, INK), '.25;.25;1;.25;1;1;.25;.25', '0;.2;.24;.29;.34;.6;.68;1')), 'La vaca va despacio, el toro corre y el avestruz vuela'],
    [D3(2.8, () => re(8, 26, 144, 30, '#dfa070', 4) + li('M8 26H152M8 56H152', '#54bd5c', 5) + mv(toro, '-20 46;58 46;150 46;184 46;184 46', '0;.3;.62;.74;1') + mv(gi(bicho(R), '0;0;-300;-360;-360', '0;.3;.5;.62;1'), '88 50;88 50;110 14;88 94;88 94', '0;.3;.42;.62;1') + ve(en(96, 34, estre(12)), '0;0;1;1;0;0', '0;.28;.31;.42;.5;1')), 'Si te dan, vuelves a la última hierba'],
  ],
  loros: [
    [D3(3.2, () => li('M8 72H152', '#8a5a32', 7) + CL4.map((c, i) => { const a = [0.06, 0.52, 0.29, 0.75][i], k = `0;${a};${fx(a + 0.05)};${fx(a + 0.14)};${fx(a + 0.2)};1`; return en(26 + i * 36, 50, mv(lorito(c, 1), '0 0;0 0;0 -7;0 -7;0 0;0 0', k) + ve(en(15, -30, nota, 0.9), '0;0;1;1;0;0', k)); }).join('')), 'Escucha la canción: cada ronda tiene una nota más'],
    [D3(3.2, () => re(48, 8, 64, 84, W, 12, INK) + en(80, 50, cuatro([['1;1;.8;1;1', '0;.08;.14;.22;1'], ['1;1;.8;1;1', '0;.54;.6;.68;1'], ['1;1;.8;1;1', '0;.31;.37;.45;1'], ['1;1;.8;1;1', '0;.77;.83;.91;1']])) + mv(en(0, 0, dedo, 0.8), '67 42;67 38;67 42;67 68;67 64;67 68;93 42;93 38;93 42;93 68;93 64;93 68', '0;.12;.24;.3;.36;.46;.52;.6;.68;.75;.83;1')), 'Repítela en tu móvil con los cuatro colores'],
    [D3(2.6, () => suelo(90) + en(80, 88, es(bicho(), '1 1;1 1;1.2 .7;1 1;1 1', '0;.34;.4;.55;1'), 1.2) + mv(coco(9), '80 -14;80 36;104 20;122 82;122 82', '0;.36;.5;.7;1') + ve(en(80, 36, estre(9)), '0;0;1;0;0', '0;.34;.42;.6;1') + en(28, 30, cora()) + ve(en(28, 54, cora()), '1;1;0;0', '0;.4;.48;1')), 'Si fallas, te cae un coco: tienes dos vidas'],
  ],
  apisona: [
    [D3(2.6, () => suelo(56) + mv(gi(coco(17), '0;360') + en(0, -16, bicho(), 0.7), '30 38;126 38;126 38;30 38', '0;.55;.7;1') + palanca(40, 80, '0 0;8 0;8 0;-8 0;0 0', '0;.1;.55;.75;1', 14) + pulsa(112, 76, 'TURBO', Y)), 'Rueda encima de los demás; TURBO acelera', 0],
    [D3(2.6, () => suelo(86) + en(122, 70, p('M-18 15q-4-32 18-30 22 0 18 30z', '#9aa0aa', INK)) + mv(gi(coco(20), '0;300;300;0', '0;.45;.6;1'), '28 64;82 64;66 64;28 64', '0;.45;.6;1') + ve(en(100, 30, estre(11, N)), '0;0;1;0;0', '0;.43;.48;.7;1')), 'Cuidado: las rocas y la valla te frenan', 0],
    [D3(2.6, () => suelo(86) + en(104, 70, p('M-16 15q-4-30 16-28 20 0 16 28z', '#9aa0aa', INK)) + mv(gi(coco(14), '0;-260;-260;-200', '0;.4;.7;1'), '176 70;134 70;134 70;150 70', '0;.4;.7;1') + en(0, 86, mv(bicho(), '84 0;62 0;62 0;40 0', '0;.3;.6;1'))), 'Corre y ponte detrás de una roca: el coco choca con ella', 1],
    [D3(3, () => en(46, 48, reloj(20)) + en(112, 86, mv(bicho(), '0 0;0 -8;0 0;0 -8;0 0'), 1.400)), 'Aguantad 1 minuto en pie para ganar', 1],
  ],
  boca: [
    [D3(3, () => suelo(88) + ve(en(70, 79, coco(8)), '1;1;0;0;1', '0;.4;.41;.98;1') + mv(bicho() + ve(en(0, -45, coco(8)), '0;0;1;1;0', '0;.4;.41;.98;1'), '24 88;70 88;70 88;122 88;122 88', '0;.4;.48;.86;1')), 'Pasa por encima de un coco para cogerlo'],
    [D3(3.2, () => agua(96, 66, 152) + en(112, 50, grande('0;0;1;1;0;0', '0;.34;.4;.76;.82;1')) + suelo(92, 6, 62) + en(32, 90, bicho(), 0.85) + mv(coco(7), '32 50;32 50;72 30;112 62;112 62', '0;.42;.52;.62;1') + ve(en(112, 60, estre(13)), '0;0;1;1;0;0', '0;.61;.64;.74;.8;1')), 'Tíralo cuando abra la boca: cerrada, rebota'],
    [D3(3, () => suelo(90) + en(96, 88, ve(es('<ellipse rx="26" ry="6" fill="#1d1b3a" opacity=".4"/><ellipse rx="26" ry="6" fill="none" stroke="#ff3d3d" stroke-width="3"/>', '.4;1;1;1', '0;.4;.6;1'), '1;1;0;0', '0;.62;.7;1')) + mv(garra, '96 -30;96 -8;96 62;96 62;96 -30', '0;.42;.52;.72;1') + mv(bicho(), '96 88;96 88;36 88;36 88;96 88', '0;.12;.42;.86;1')), 'Huye de la sombra: ahí cae la pinza'],
    [D3(3, () => agua(96, 30, 130) + en(80, 44, grande('0;1;1;1', '0;.1;.9;1')) + mv(coco(6), '20 92;50 26;74 56;74 56', '0;.3;.5;1') + mv(coco(6), '140 92;110 26;86 56;86 56', '0;.34;.54;1') + mv(coco(6), '80 104;80 20;80 58;80 58', '0;.32;.56;1') + ve(en(80, 16, tx('x2', 0, 8, 30, Y, 'stroke="#1d1b3a" stroke-width="6" paint-order="stroke"')), '0;0;1;1;0', '0;.56;.6;.94;1')), 'Si le entran varios a la vez, valen el doble'],
  ],
  cuerda: [
    [D3(2.4, () => en(54, 52, arcon) + ci(54, 48, 27, 'none', `stroke="${W}" stroke-width="7"`) + ci(54, 48, 27, 'none', INK) + en(54, 48, es(ci(0, 0, 27, 'none', `stroke="${Y}" stroke-width="6"`), '1.9;1;1;1.9', '0;.42;.6;1')) + pulsa(118, 54, '¡TIRA!', G, '0;.34;.42;.54;.62;1')), 'Pulsa ¡TIRA! justo cuando se cierre el aro'],
    [D3(3, () => en(54, 52, arcon) + ci(54, 48, 27, 'none', `stroke="${W}" stroke-width="7"`) + ci(54, 48, 27, 'none', INK) + en(54, 48, es(ci(0, 0, 27, 'none', 'stroke="#ff4fa0" stroke-width="6"'), '1.9;1;1;1.9', '0;.3;.84;1')) + pulsa(118, 54, '¡TIRA!', '#ff9ac8', '0;.26;.32;.82;.88;1')), 'Con el aro rosa, deja el botón pulsado'],
    [D3(3, () => suelo(88) + en(34, 87, '<ellipse rx="24" ry="5" fill="#2fcf76"/>') + mv(li('M-92-18H74', '#a96c3c', 4) + en(0, 0, arcon) + en(-34, 0, bicho(), 0.8) + en(-62, 0, bicho(R), 0.8) + en(-90, 0, bicho(B), 0.8) + en(70, -26, grande('0;0', '0;1'), 0.72), '92 86;92 86;72 86;72 86;52 86;52 86;34 86;34 86', '0;.12;.2;.36;.44;.6;.68;1')), 'Todos a la vez tiráis más fuerte: llevad el cofre al verde'],
  ],
  caparazon: [
    [D3(3, () => lomo + [[46, 42, 20, 74, K], [110, 36, 140, 72, R], [82, 66, 82, 96, B]].map(([x, y, a, b, c]) => ve(en(x, y, '<ellipse rx="17" ry="8" fill="#ffe14d" stroke="#fff" stroke-width="3"/>'), '1;1;0;0', '0;.72;.74;1') + mv(en(0, 0, bicho(c), 0.72), `${a} ${b};${x} ${y + 2};${x} ${y + 2};${x} ${y + 2}`, '0;.5;.9;1')).join('') + ve([[46, 40], [110, 34], [82, 64]].map(([x, y]) => en(x, y, estre(13))).join(''), '0;0;1;1;0;0', '0;.7;.74;.84;.92;1')), 'Un punto para cada persona: pisadlos todos a la vez'],
    [D3(2.4, () => lomo + mv(en(0, 0, gi(garra, '90;90'), 1), '196 58;196 58;-40 58;-40 58', '0;.2;.8;1') + mv(bicho(), '78 74;78 74;78 34;78 34;78 74;78 74', '0;.32;.46;.56;.7;1') + pulsa(128, 88, 'SALTA', Y, '0;.24;.32;.46;.54;1')), 'SALTA cuando pase la pinza'],
    [D3(3, () => lomo + [[44, 44, R, 118, 66], [112, 40, B, 40, 78]].map(([x, y, c, a, b]) => en(x, y, `<ellipse rx="19" ry="9" fill="${c}" stroke="#fff" stroke-width="3"/>`) + mv(en(0, 0, bicho(c), 0.76), `${a} ${b};${a} ${b};${x} ${y + 2};${x} ${y + 2}`, '0;.14;.62;1')).join('') + ve(en(44, 40, estre(12)) + en(112, 36, estre(12)), '0;0;1;1;0', '0;.62;.66;.9;1')), 'A mitad del juego, cada cual va al punto con su nombre'],
  ],
  galeon: [
    [D3(2.8, () => en(38, 40, barco, 0.9) + suelo(92, 60) + en(116, 78, ve(es(diana(), '1 .45;1 .45'), '0;0;1;1;0;0', '0;.2;.24;.72;.78;1')) + mv(coco(8), '44 22;44 22;84 6;116 74;116 74', '0;.3;.5;.72;1') + ve(en(116, 74, estre(12, N)), '0;0;1;0;0', '0;.7;.74;.9;1') + mv(en(0, 0, dedo, 0.8), '134 90;134 90;118 78;118 78;134 90;134 90', '0;.12;.2;.27;.36;1')), 'Toca la arena: ahí caerá el coco', 0],
    [D3(3, () => en(30, 40, barco, 0.75) + suelo(92, 40) + en(0, 90, mv(gi(bicho(R), '0;0;-80;-80;0', '0;.42;.52;.9;1'), '74 0;106 0;112 0;112 0;74 0', '0;.42;.52;.96;1')) + mv(gi(tabla, '0;0;-360;-360', '0;.42;.8;1'), '74 42;106 42;64 0;32 34;32 34', '0;.42;.62;.8;1') + mv(coco(8), '36 22;36 22;80 8;110 58;128 82;128 82', '0;.1;.26;.42;.56;1')), 'Dale a quien lleve una tabla: volverá volando al barco', 0],
    [D3(3.4, () => suelo(86, 8, 92) + agua(94, 92, 152) + en(120, 86, balsa(3)) + mv(bicho(), '20 84;44 84;106 78;106 78;20 84', '0;.2;.62;.8;1') + mv(tabla, '44 82;44 82;44 38;106 32;132.500 86;132.500 86', '0;.2;.26;.62;.76;1')), 'Coge una tabla y llévala a la balsa', 1],
    [D3(2.8, () => suelo(72, 10, 96) + en(36, 68, ve(es(diana(), '1.200 .5;1.200 .5'), '0;1;1;0;0', '0;.08;.62;.68;1')) + mv(coco(8), '36 -14;36 -14;36 64;36 64', '0;.3;.6;1') + mv(gi(en(0, 14, bicho(), 0.85), '0;0;360;360', '0;.3;.56;1'), '36 56;36 56;80 56;80 56;36 56', '0;.3;.56;.92;1') + pulsa(122, 66, 'RUEDA', Y, '0;.2;.28;.42;.5;1')), 'Apártate de la sombra roja o pulsa RUEDA', 1],
  ],
  ovejas: [
    [D3(3, () => suelo(90) + mv(oveja(), '66 88;84 88;104 34;132 66;132 66', '0;.34;.5;.62;1') + en(0, 0, cerca(108, 74, 46)) + mv(perro(), '14 88;62 88;62 88;14 88', '0;.34;.8;1') + ve(en(76, 52, estre(9)), '0;0;1;0;0', '0;.32;.38;.52;1')), 'Corre y toca a las ovejas: van al corral', 0],
    [D3(2.6, () => suelo(56) + en(30, 54, perro()) + en(34, 38, ve(es(li('M0-16A16 16 0 0 1 0 16M10-24A26 26 0 0 1 10 24', N, 4), '.4;.4;1.500;1.500'), '0;0;1;0;0', '0;.38;.5;.72;1')) + en(104, 54, mv(oveja(), '0 0;0 0;-2 0;2 0;-2 0;2 0;0 0;0 0', '0;.5;.54;.6;.66;.72;.78;1') + ve(en(0, -44, tx('!', 0, 6, 24, R)), '0;0;1;1;0;0', '0;.5;.54;.8;.86;1')) + pulsa(80, 78, 'LADRA', N)), 'LADRA: las deja de piedra y las saca de las matas', 0],
    [D3(2.8, () => suelo(60) + en(74, 59, paca) + mv(oveja(), '36 58;54 58;74 26;100 58;120 58;120 58', '0;.34;.48;.62;.76;1') + mv(perro(), '4 58;20 58;42 58;42 58', '0;.34;.62;1') + pulsa(120, 82, 'SALTA', Y, '0;.24;.32;.46;.54;1')), 'Salta las pacas: el perro las tiene que rodear', 1],
    [D3(3.2, () => suelo(88) + mv(ve(oveja(), '1;1;0;0;1;1', '0;.24;.28;.74;.78;1'), '34 86;78 86;78 86;78 86;78 86;34 86', '0;.26;.5;.74;.78;1') + en(80, 87, es(matorral(), '1;1;1.120;1;1;1.120;1', '0;.24;.3;.36;.72;.78;1'), 1.250) + mv(en(0, 0, perro()), '176 86;176 86;126 86;126 86;176 86', '0;.3;.46;.62;.76') + ve(en(128, 34, tx('¿?', 0, 0, 24)), '0;0;1;1;0;0', '0;.46;.5;.62;.66;1')), 'Escóndete en las matas y salta la onda del ladrido', 1],
  ],
  manguera: [
    [D3(3.2, () => suelo(90) + re(12, 56, 44, 34, '#c98a4e', 4, INK) + re(19, 63, 30, 18, B, 3, INK) + en(34, 56, bicho()) + en(124, 82, lena) + en(124, 76, es(fuego, '1;1;1;0;0;1', '0;.32;.4;.7;.96;1')) + ve(chorro('M48 38Q92 2 123 70'), '0;0;1;1;0;0', '0;.24;.3;.72;.78;1') + mv(en(0, 0, dedo, 0.8), '140 88;128 70;128 70;140 88;140 88', '0;.22;.74;.86;1')), 'Deja el dedo puesto y sale agua: apaga los fuegos', 0],
    [D3(4.4, () => re(44, 8, 46, 80, W, 9, INK) + `<rect x="49" y="13" width="36" height="70" rx="5" fill="${B}"><animate attributeName="y" dur="${D}s" repeatCount="indefinite" values="13;13;80;80;13;13" keyTimes="0;.1;.46;.54;.94;1"/><animate attributeName="height" dur="${D}s" repeatCount="indefinite" values="70;70;3;3;70;70" keyTimes="0;.1;.46;.54;.94;1"/></rect>` + mv(en(0, 0, dedo, 1.1), '126 54;112 36;112 36;126 54;126 54', '0;.08;.46;.54;1') + ve(en(116, 32, ci(0, 0, 13, 'none', `stroke="${N}" stroke-width="4"`)), '0;1;1;0;0', '0;.1;.44;.5;1')), 'El agua se gasta: levanta el dedo y se vuelve a llenar', 0],
    [D3(1.5, () => suelo(66) + en(112, 58, lena) + en(112, 52, es(fuego, '.15;.45;.8;1.1;1.1;.15', '0;.25;.5;.7;.94;1')) + en(62, 66, bicho()) + en(77, 42, palo) + en(77, 42, fuego, 0.5) + ve(en(92, 40, li('M-3-6h10M-3 0h13M-3 6h10', H, 3)), '0;1;0;1;0', '0;.2;.36;.56;.8') + pulsa(44, 86, 'SOPLA', Y, '0;.14;.24;.4;.5;1')), 'Ponte con la antorcha junto a una hoguera y SOPLA deprisa', 1],
    [D3(3.6, () => suelo(88) + en(134, 80, lena) + en(134, 74, fuego) + mv(bicho() + en(15, -24, palo) + ve(en(15, -24, fuego, 0.5), '1;1;0;0;1;1', '0;.2;.24;.66;.7;1'), '40 88;40 88;104 88;104 88;40 88', '0;.36;.62;.84;1') + mv(en(0, 0, gota, 1.5), '55 -20;55 48;55 -30;55 -30', '0;.2;.21;1') + ve(en(55, 52, li('M-12-6l-7-6M12-6l7-6M0-10v-8', B, 4)), '0;0;1;0;0', '0;.2;.24;.36;1')), 'Si te mojan, vuelve a encenderla en otro fuego', 1],
  ],
  gancho: [
    [D3(3.2, () => suelo(88, 4, 156) + en(30, 88, peluche()) + en(80, 88, peluche()) + mv(gi(peluche(), '0;0;-8;8;-8;8;0;0', '0;.1;.16;.22;.28;.34;.4;1'), '122 88;122 88;130 88;130 88;122 88', '0;.1;.4;.94;1') + mv(pinza(1.15), '30 14;30 14;130 14;130 44;130 44;130 14;30 14', '0;.2;.5;.64;.8;.92;1') + pulsa(48, 24, 'BAJA', R, '0;.46;.52;.62;.68;1')), 'Fíjate en quién se mueve y BAJA el gancho encima', 0],
    [D3(3.4, () => suelo(88, 58, 156) + en(30, 90, hoyo) + en(98, 88, peluche()) + en(138, 88, peluche()) + mv(pinza(0.9) + ve(en(0, 38, peluche()), '1;1;0;0;1', '0;.62;.66;.98;1'), '118 40;118 14;30 14;30 14;118 14', '0;.2;.56;.72;1') + ve(mv(peluche(), '30 52;30 52;30 116;30 116', '0;.62;.82;1'), '0;0;1;1;0;0', '0;.61;.63;.78;.8;1')), 'A quien pesques, al agujero. ¡Que no quede nadie dentro!', 0],
    [D3(3.4, () => suelo(88, 4, 156) + en(24, 88, peluche()) + en(134, 88, peluche()) + en(98, 88, peluche()) + mv(pinza(1.15), '60 12;60 12;60 46;60 46;60 12', '0;.3;.46;.62;.8') + mv(gi(peluche(), '0;0;-9;9;-9;0;0', '0;.32;.36;.41;.46;.5;1') + en(0, -46, gi(punta(R), '90;90')), '60 88;60 88;116 88;116 88;60 88', '0;.32;.5;.94;1')), 'Sin moverte pareces un peluche. Si baja el gancho, ¡corre!', 1],
    [D3(2.4, () => suelo(94, 4, 156) + mv(pinza(0.9), '104 14;104 14') + mv(gi(peluche(), '0;-14;14;-14;14;-14;14;0;0', '0;.08;.16;.24;.32;.4;.5;.56;1'), '104 54;104 54;104 94;104 94', '0;.56;.74;1') + pulsa(42, 34, 'PATALEA', G, '0;.1;.18;.3;.38;1')), 'Si te pesca, PATALEA deprisa: a lo mejor te sueltas', 1],
  ],
  topo: [
    [D3(3.2, () => suelo(88, 4, 156) + en(40, 88, bicho()) + mv(gi(mazo, '-20;-20;40;-20;40;-20;-20', '0;.08;.16;.24;.32;.4;1'), '58 70;58 70') + en(96, 80, ve(grieta, '1;1;0;0;0;1', '0;.4;.41;.7;.99;1')) + en(96, 80, ve(parche, '0;0;1;1;0;0', '0;.4;.41;.7;.71;1')) + en(96, 76, ve(es(geiser, '.3;.3;1.3;1.15;1.25;1.2', '0;.7;.78;.86;.94;1'), '0;0;1;1;1;0', '0;.7;.71;.9;.98;1')) + pulsa(118, 26, 'REPARA', Y, '0;.1;.18;.26;.34;1')), 'Repara como los demás: tus tablas se rompen solas', 0],
    [D3(3.6, () => en(30, 96, bicho(B)) + en(80, 96, bicho()) + en(130, 96, bicho(G)) + en(80, 38, ve(tx('?', 0, 9, 34, R, `stroke="${K}" stroke-width="1.500"`), '0;1;1;0', '0;.2;.8;1')) + en(30, 46, ve(gi(punta(Y), '0;0'), '0;0;1;1;0', '0;.3;.4;.9;1')) + en(130, 46, ve(en(0, 0, punta(Y), 1, 180), '0;0;1;1;0', '0;.45;.55;.9;1')) + en(80, 70, no(0))), 'Hunde el barco, o que nadie sospeche de ti al votar', 0],
    [D3(2.8, () => suelo(88, 4, 156) + mv(bicho(), '20 88;66 88;66 88;66 88', '0;.25;.9;1') + mv(gi(mazo, '-20;-20;40;-20;40;-20;-20', '0;.3;.4;.5;.6;.7;1'), '38 70;84 70;84 70;84 70', '0;.25;.9;1') + en(118, 80, ve(grieta, '1;1;0;0', '0;.6;.61;1')) + en(118, 80, ve(es(parche, '1.400;1.400;1;1', '0;.6;.7;1'), '0;0;1;1', '0;.6;.61;1')) + pulsa(46, 26, 'REPARA', Y, '0;.3;.4;.5;.6;1')), 'Repara las grietas antes de que entre el agua', 1],
    [D3(3.6, () => en(80, 50, re(-62, -38, 124, 76, K, 12) + re(-55, -31, 110, 62, '#4a3f8c', 7)) + [[44, B], [80, '#c98a4e'], [116, G]].map(([x, c], i) => en(x, 50, (i === 1 ? (s) => es(s, '1;1;.86;1.100;1.100;1', '0;.5;.58;.66;.95;1') : (s) => s)(re(-15, -17, 30, 34, W, 6, INK) + en(0, 1, cabeza(c), 0.95)))).join('') + en(80, 50, ve(li('M-18-20H18V20H-18z', Y, 5), '0;0;1;1;0', '0;.58;.6;.95;1')) + mv(en(0, 0, dedo, 0.9), '118 96;84 66;82 62;84 66;118 96;118 96', '0;.45;.56;.66;.9;1')), 'Mira quién pone las que se rompen, y vota al topo', 1],
  ],
  muro: [
    [D3(2.6, () => mv(es(troncos(re(10, -17, 26, 46, '#8cf0a8', 6, INK), 108), '.5;1;1', '0;.7;1'), '96 20;96 56;96 56', '0;.7;1') + suelo(86) + mv(bicho(), '52 85;119 85;119 85', '0;.5;1') + palanca(20, 22, '0 0;7 0;7 0;0 0', '0;.1;.5;.6', 13)), 'Corre a un hueco antes de que llegue el muro'],
    [D3(2.4, () => suelo(88) + mv(re(-9, -19, 18, 19, Y, 5, INK), '166 88;-14 88') + en(62, 87, mv(bicho(), '0 0;0 0;0 -34;0 0;0 0', '0;.38;.56;.74;1')) + pulsa(112, 24, 'SALTA', Y, '0;.3;.38;.5;.56;1')), 'Los tramos amarillos se saltan'],
    [D3(2.8, () => agua(95) + mv(re(-64, -8, 74, 16, '#c98a4e', 5, INK) + re(42, -8, 22, 16, '#c98a4e', 5, INK), '80 42;80 70;80 76;80 76', '0;.6;.8;1') + mv(cabeza(B), '44 62;44 62;44 82;106 82;106 64', '0;.1;.58;.8;1') + palanca(138, 17, '0 0;0 0;7 0;7 0;0 0', '0;.56;.62;.82;1', 12)), 'Si te empuja, corre de lado: aún te puedes salvar'],
  ],
  contar: [
    [D3(4, () => suelo(80, 4, 156) + mv([[0, cangre(), 66], [40, en(0, 0, lorito(G), 0.8), 62], [84, cangre(), 66], [126, en(0, 0, vaca, 0.8), 68], [170, cangre(), 66]].map(([x, d, y]) => en(-x, y, d)).join('') + [0, 84, 170].map((x, i) => en(-x, 38, ve(tx(i + 1, 0, 6, 22, '#0f7d42'), '0;1', '0;1'))).join(''), '0 0;205 0')), 'Pasa un desfile: cuenta solo los cangrejos'],
    [D3(3.2, () => en(80, 50, re(-34, -44, 68, 88, K, 11) + re(-29, -38, 58, 76, '#4a3f8c', 7) + en(0, -22, cangre(R, 0.8)) + en(0, 28, boton('LISTO', G, 50)) + re(-12, -10, 24, 24, W, 6, INK) + ve(tx(4, 0, 9, 18), '1;1;0;0', '0;.38;.39;1') + ve(tx(5, 0, 9, 18), '0;0;1;1', '0;.38;.39;1') + en(-21, 2, tx('−', 0, 6, 20, W)) + en(21, 2, tx('+', 0, 6, 20, W))) + mv(en(0, 0, dedo, 0.8), '124 66;102 54;106 60;108 78;99 74;108 78;124 66', '0;.34;.46;.66;.76;.86;1')), 'Al acabar, di en secreto cuántos había'],
    [D3(3, () => en(80, 24, re(-17, -17, 34, 34, W, 7, INK) + tx(5, 0, 8, 24)) + [[30, 5, '+3', G], [80, 4, '+1', Y], [130, 2, '0', H]].map(([x, n, q, c], i) => en(x, 74, cabeza() + ve(en(0, -24, tx(q, 0, 5, 17, K)), '0;0;1;1', `0;${0.2 + i * 0.15};${0.24 + i * 0.15};1`) + en(17, 8, ci(0, 0, 9, c, INK) + tx(n, 0, 4.500, 12)))).join('')), 'Clavarlo vale 3 puntos; fallar por uno, 1'],
    [D3(2.6, () => en(44, 62, cangre() + mv(en(0, -20, cangre(R, 0.6)), '0 0;0 -3;0 0')) + en(44, 24, si(1.1)) + en(114, 60, langos) + en(114, 24, no(1.1)) + suelo(80)), 'Los pequeños y los subidos cuentan; las langostas, no'],
  ],
  'contar*': [
    [D3(4, () => suelo(80, 4, 156) + mv([[0, cangre(), 66], [42, en(0, 0, lorito(G), 0.8), 62], [86, en(0, 0, lorito(B), 0.8), 62], [128, en(0, 0, vaca, 0.8), 68], [172, cangre(), 66]].map(([x, d, y]) => en(-x, y, d)).join(''), '0 0;205 0') + en(80, 28, es(tx('?', 0, 10, 32, R), '1;1.250;1'))), 'Pasa un desfile de bichos: fíjate en todos'],
    [D3(3.6, () => en(80, 50, re(-40, -42, 80, 84, K, 11) + re(-35, -36, 70, 72, '#4a3f8c', 7) + ve(en(-10, -8, lorito(G)), '0;0;1;1', '0;.3;.34;1') + ve(en(20, -6, tx('?', 0, 6, 26, Y)), '0;0;1;1', '0;.3;.34;1')) + en(80, 78, boton('LISTO', G, 50))), 'Al acabar sale la pregunta: ¿cuántos había?'],
    [D3(3, () => en(80, 24, re(-17, -17, 34, 34, W, 7, INK) + tx(5, 0, 8, 24)) + [[30, 5, '+3', G], [80, 4, '+1', Y], [130, 2, '0', H]].map(([x, n, q, c], i) => en(x, 74, cabeza() + ve(en(0, -24, tx(q, 0, 5, 17, K)), '0;0;1;1', `0;${0.2 + i * 0.15};${0.24 + i * 0.15};1`) + en(17, 8, ci(0, 0, 9, c, INK) + tx(n, 0, 4.500, 12)))).join('')), 'Clavarlo vale 3 puntos; fallar por uno, 1'],
  ],
  farol: [
    [D3(3, () => en(80, 50, re(-28, -44, 56, 88, K, 10) + re(-23, -38, 46, 76, '#4a3f8c', 6)) + en(80, 50, ve(re(-15, -21, 30, 42, B, 6, INK) + tx('?', 0, 7, 20, W), '1;1;0;0', '0;.3;.31;1') + ve(es(carta(2), '.1 1;.1 1;1 1;1 1', '0;.31;.45;1'), '0;0;1;1', '0;.3;.31;1')) + en(126, 50, ve(cabeza(), '1;1'))), 'Mira tu carta en el móvil: 1, 2 o 3 cocos'],
    [D3(3, () => suelo(92) + en(40, 91, bicho()) + en(72, 66, carta(1)) + en(56, 26, es(dice(3), '0;0;1;1', '0;.36;.46;1')) + [1, 2, 3].map((n, i) => en(94 + i * 21, 30, (i === 2 ? (s) => es(s, '1;1;.82;.82;1;1', '0;.2;.28;.38;.44;1') : (s) => s)(re(-9, -11, 18, 22, i === 2 ? Y : W, 5, INK) + tx(n)))).join('') + mv(en(0, 0, dedo, 0.8), '144 56;144 56;138 38;138 38;144 56;144 56', '0;.2;.28;.38;.44;1')), 'Di cuántos tienes: la verdad… o miente'],
    [D3(3, () => suelo(92) + en(20, 91, bicho(B)) + en(22, 36, dice(3)) + pulsa(98, 28, 'ME LO CREO', G, '0;.1;.18;.3;.36;1', 108) + pulsa(98, 64, '¡ES UN FAROL!', R, '0;.56;.64;.76;.82;1', 108)), 'El resto decide si te cree'],
    [D3(3.4, () => suelo(92) + en(30, 91, bicho()) + en(130, 91, bicho(B)) + ve(en(80, 22, si(1.1)), '1;1;0;0', '0;.48;.5;1') + ve(en(80, 22, no(1.1)), '0;0;1;1', '0;.48;.5;1') + [0, 1, 2].map((i) => mv(coco(7, '#7a4a26'), `${68 + i * 12} 52;${68 + i * 12} 52;${22 + i * 8} 46;${22 + i * 8} 46;${68 + i * 12} 52;${68 + i * 12} 52;${122 + i * 8} 46;${122 + i * 8} 46`, '0;.12;.3;.48;.5;.62;.8;1')).join('')), 'Si te creen, cobras; si te pillan, cobra quien te pilla'],
  ],
  futbolin: [
    [D3(2.4, () => re(18, 14, 124, 72, '#3fae6a', 9, INK) + li('M80 14V86', W, 2.500) + re(11, 38, 8, 24, W, 2, INK) + re(141, 38, 8, 24, W, 2, INK) + [[34, B, 1, '0 0;0 10;0 0'], [54, B, 2, '0 0;0 10;0 0'], [92, Y, 3, '0 0;0 -9;0 0'], [118, Y, 2, '0 0;0 -9;0 0']].map(([x, c, n, v]) => li(`M${x} 8V92`, K, 3) + mv(Array.from({ length: n }, (_, i) => re(x - 5, 50 + (i - (n - 1) / 2) * 21 - 8, 10, 16, c, 4, INK)).join(''), v)).join('') + mv(coco(5.500, '#7a4a26'), '72 40;72 62;72 40')), 'Una persona lleva la defensa y la otra, el ataque'],
    [D3(2.4, () => en(38, 50, re(-13, -38, 26, 76, W, 13, INK) + mv(ci(0, 0, 11, Y, INK), '0 -18;0 18;0 -18') + mv(en(0, 0, dedo, 0.8), '6 -14;6 22;6 -14')) + re(78, 12, 70, 76, '#3fae6a', 9, INK) + li('M112 5V95', K, 3.500) + mv([-20, 0, 20].map((y) => re(106, 42 + y, 12, 16, B, 4, INK)).join(''), '0 -9;0 9;0 -9')), 'Desliza el dedo para mover tus barras'],
    [D3(2.4, () => re(14, 40, 132, 48, '#3fae6a', 9, INK) + re(138, 50, 10, 28, W, 2, INK) + li('M52 34V94', K, 3.500) + en(52, 64, gi(re(-5, -9, 22, 18, B, 5, INK), '0;0;-40;40;0;0', '0;.34;.4;.46;.56;1')) + mv(coco(6.500, '#7a4a26'), '76 64;76 64;143 64;143 64', '0;.42;.6;1') + pulsa(54, 18, 'CHUTA', Y, '0;.3;.38;.5;.56;1') + ve(en(126, 24, tx('¡GOL!', 0, 5, 17, '#0f7d42')), '0;0;1;1;0', '0;.6;.62;.95;1')), 'CHUTA con el coco a tus pies: a 5 goles'],
  ],
  caja: [
    [D3(3, () => suelo(92) + en(28, 91, bicho()) + en(58, 50, aba('#4a3f8c', [[-10, Y], [4, W], [18, W]].map(([y, c]) => re(-9, y - 6, 18, 12, c, 3)).join('') + en(0, -10, estre(4.500, K)) + en(0, 4, en(0, 0, cora(K), 0.4)) + en(0, 18, ci(0, 0, 3.500)))) + [0, 1, 2].map((i) => ve(en(110, 34, re(-22, -20, 44, 36, W, 11, INK) + p('M-14 14l-12 12 20-10z', W, INK) + re(-13, 9, 12, 7, W) + en(0, -2, [estre(10, K), cora(K), ci(0, 0, 8)][i])), ['1;1;0;0', '0;0;1;1;0;0', '0;0;1;1'][i], ['0;.32;.33;1', '0;.32;.33;.66;.67;1', '0;.66;.67;1'][i])).join('')), 'Una persona ve la clave y la cuenta en voz alta'],
    [D3(3, () => en(80, 54, re(-46, -38, 92, 78, '#4a3f68', 9, INK)) + [estre(8, K), cora(K), ci(0, 0, 6.500), p('M-6 6L2-9v6h6L-1 9V3z'), p('M0-9l8 8H3v9h-6V-1h-5z'), re(-6, -6, 12, 12)].map((s, i) => en(53 + (i % 3) * 27, 42 + Math.floor(i / 3) * 28, (i < 2 ? (q) => es(q, '1;1;.82;.82;1;1', i ? '0;.6;.66;.76;.8;1' : '0;.16;.22;.32;.36;1') : (q) => q)(re(-11, -11, 22, 22, W, 5, INK) + s))).join('') + [0, 1, 2].map((i) => en(66 + i * 14, 12, ci(0, 0, 5, '#5a4f8a', INK) + (i < 2 ? ve(ci(0, 0, 4, G), '0;0;1;1', i ? '0;.7;.71;1' : '0;.26;.27;1') : ''))).join('') + mv(en(0, 0, dedo, 0.8), '80 74;60 52;56 48;60 52;88 52;84 48;88 52;80 74', '0;.16;.24;.34;.58;.68;.78;1')), 'La otra persona pulsa los símbolos en orden'],
    [D3(2.8, () => en(80, 54, mv(caja(), '0 0;0 0;-4 0;4 0;-4 0;0 0;0 0', '0;.5;.54;.6;.66;.7;1')) + [0, 1, 2, 3].map((i) => en(52 + i * 19, 14, ci(0, 0, 6, '#5a4f8a', INK) + (i < 2 ? ve(ci(0, 0, 5, G), '1;1;0;0', '0;.5;.51;1') : '') + ve(ci(0, 0, 5, R), '0;0;1;1;0;0', '0;.5;.51;.78;.79;1'))).join('') + ve(en(126, 50, no(1.1)), '0;0;1;1', '0;.5;.51;1')), 'Si falláis, la clave empieza otra vez'],
    [D3(3, () => en(60, 52, ci(0, 0, 30, '#5a3a1a', INK) + [[-10, 8], [2, 12], [12, 6], [-4, 0], [8, -4]].map(([x, y]) => ci(x, y, 7, Y, INK)).join('') + mv(es(caja('#ffcf4a'), '1 1;1 1;.16 1;.16 1', '0;.4;.6;1'), '0 0;0 0;-25 0;-25 0', '0;.4;.6;1')) + [0, 1, 2].map((i) => en(116, 26 + i * 24, ci(0, 0, 8.500, i < 2 ? G : W, INK) + (i === 2 ? ve(ci(0, 0, 7, G), '0;0;1;1', '0;.6;.61;1') : ''))).join('')), 'En cada caja os cambiáis: gana quien abra tres'],
  ],
  carro: [
    [D3(2.8, () => suelo(80, 4, 156) + [64, 92, 118].map((x, i) => ve(en(x, 71, coco(8, '#7a4a26')), '1;1;0;0', `0;${fx(0.13 + i * 0.2)};${fx(0.14 + i * 0.2)};1`)).join('') + mv(carro() + en(4, -12, cabeza(), 0.8) + [0, 1, 2].map((i) => ve(en(-17 + i * 9, -17, coco(5, '#7a4a26')), '0;0;1;1', `0;${fx(0.15 + i * 0.2)};${fx(0.16 + i * 0.2)};1`)).join(''), '26 66;126 66;126 66', '0;.75;1') + palanca(28, 24, '0 0;8 0;8 0;0 0', '0;.1;.7;.8', 14)), 'Una persona conduce y recoge cocos'],
    [D3(2.8, () => suelo(84, 4, 156) + en(34, 70, carro() + en(-8, -12, cabeza(), 0.8) + en(6, -18, gi(canon, '-34;-34;0;0', '0;.1;.34;1'))) + ve(mv(coco(6, '#7a4a26'), '70 52;70 52;120 56;120 56', '0;.52;.68;1'), '0;0;1;1;0;0', '0;.5;.51;.68;.69;1') + en(126, 70, gi(carro(R) + en(0, -12, cabeza('#7a4a26'), 0.8), '0;0;-16;14;0;0', '0;.68;.74;.82;.9;1')) + ve(en(126, 22, tx('+2', 0, 6, 20, '#0f7d42')), '0;0;1;1', '0;.68;.7;1') + pulsa(72, 20, 'FUEGO', '#ff7a5a', '0;.42;.5;.6;.66;1')), 'La otra apunta y dispara: darle al otro carro vale 2'],
    [D3(2.6, () => suelo(88, 4, 156) + en(30, 76, carro() + en(-8, -12, cabeza(), 0.8) + en(6, -18, en(0, 0, canon, 1, -20))) + ve(mv(coco(6, '#7a4a26'), '64 48;64 48;112 38;112 38', '0;.3;.5;1'), '0;0;1;1;0;0', '0;.29;.3;.5;.51;1') + en(120, 40, ve(gi(pinata, '-8;8;-8;8;-8'), '1;1;0;0', '0;.5;.52;1') + ve(es([[-16, -8, R], [12, -14, Y], [16, 8, B], [-10, 14, G], [0, -2, N]].map(([x, y, c]) => ci(x, y, 4.500, c, INK)).join(''), '.4;.4;1.400;1.600', '0;.5;.7;1'), '0;0;1;0', '0;.5;.52;1')) + ve(en(120, 80, tx('+1', 0, 6, 20, '#0f7d42')), '0;0;1;1', '0;.5;.52;1')), 'Reventar una piñata vale 1'],
    [D3(2.8, () => en(80, 80, es(carro(), '1.500;1.500')) + mv(en(0, 0, cabeza(), 1.1), '58 50;58 50;102 50;102 50', '0;.35;.6;1') + mv(en(0, 0, cabeza(B), 1.1), '102 50;102 50;58 50;58 50', '0;.35;.6;1') + li('M56 22q24-16 46 0M94 14l9 9-12 3', K, 4) + li('M104 30q-24 12-46 0', K, 4)), 'A mitad de la partida os cambiáis el sitio'],
  ],
};

// ---------- Pintarla ----------
const CSS = `
.gmg{display:grid;gap:clamp(8px,1.4vmin,16px);width:100%;grid-template-columns:repeat(3,minmax(0,1fr))}
.gmg.c4{grid-template-columns:repeat(4,minmax(0,1fr))}
.gmc{position:relative;display:flex;flex-direction:column;border:3px solid #1d1b3a;border-radius:18px;background:#fff;box-shadow:0 4px 0 #1d1b3a;overflow:hidden;color:#1d1b3a;text-align:center;animation:gmin .42s cubic-bezier(.3,1.4,.5,1) both}
.gmc:nth-child(2){animation-delay:.14s}.gmc:nth-child(3){animation-delay:.28s}.gmc:nth-child(4){animation-delay:.42s}
@keyframes gmin{0%{opacity:0;transform:translateY(24px) scale(.9)}100%{opacity:1;transform:none}}
.gmc svg{display:block;width:100%;height:auto;background:#fff6df;border-bottom:3px solid #1d1b3a}
.gmc svg text{font-family:"Lilita One",sans-serif;letter-spacing:.2px}
.gmc p{flex:1;display:flex;align-items:center;justify-content:center;margin:0;padding:.5em .55em .6em;font:800 clamp(12px,2.4vmin - 2px,38px)/1.22 Nunito,sans-serif}
.gmc em{display:block;font:400 clamp(11px,2vmin - 2px,32px)/1 "Lilita One",sans-serif;font-style:normal;background:#2f9bff;color:#fff;border-bottom:3px solid #1d1b3a;padding:.34em .6em .4em}
.gmc em.m{background:#ff4d6d}
.gmb{display:flex;align-items:center;gap:12px;width:100%}
.gmb i{flex:1;height:12px;border:3px solid #1d1b3a;border-radius:8px;background:#fff;overflow:hidden}
.gmb u{display:block;height:100%;background:#ffd23f;transform-origin:0 50%;animation:gmb linear both}
@keyframes gmb{0%{transform:scaleX(1)}100%{transform:scaleX(0)}}
.gmb button{flex:none;font:400 clamp(13px,2.3vmin - 2px,36px)/1 "Lilita One",sans-serif;border:3px solid #1d1b3a;border-radius:13px;background:#fff;color:#1d1b3a;padding:.42em 1em .5em;box-shadow:0 3px 0 #1d1b3a;cursor:pointer;min-width:6.500em}
.gmb button.ok{background:#2fcf76;color:#fff}
.pausado .gmb u{animation-play-state:paused}`;
export function guiaCss() { if (document.getElementById('gmcss')) return; const s = document.createElement('style'); s.id = 'gmcss'; s.textContent = (self.PAz || String)(CSS); document.head.appendChild(s); }
export const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// Las tarjetas de un minijuego (g = su ficha de rules.js). rol: 0 el malo, 1 los demás; sin rol salen las de los dos bandos
// vr: es la versión sorpresa; si se juega de otra manera, tiene su propia guía («id*»)
export function guiaCartas(g, rol, vr) {
  guiaCss(); const l = ((vr && GUIA[g.id + '*']) || GUIA[g.id] || []).filter((c) => c[2] === undefined || rol === undefined || c[2] === rol), ro = g.ro || ['el malo', 'los demás'];
  return `<div class="gmg c${l.length}">${l.map(([f, t, r]) => `<div class="gmc">${r !== undefined && rol === undefined ? `<em class="${r ? '' : 'm'}">${mayus(ro[r])}</em>` : ''}<svg viewBox="0 0 160 100" aria-hidden="true">${f()}</svg><p>${t}</p></div>`).join('')}</div>`;
}
/** Los pasos de un minijuego para la explicación con partida (demo.js): el dibujo y la frase de cada uno. */
export function guiaPasos(g, rol, vr) { guiaCss(); return ((vr && GUIA[g.id + '*']) || GUIA[g.id] || []).filter((c) => c[2] === undefined || rol === undefined || c[2] === rol).map(([f, t]) => ({ dib: f(), txt: t })); }
export const DEDO = `<svg viewBox="-16 -4 52 52" aria-hidden="true">${dedo}</svg>`;
// La barra del tiempo que queda, con el botón de saltar. ms = lo que dura entera; ya = lo que ha pasado
export const guiaBarra = (ms, ya = 0, txt = 'Saltar') => `<div class="gmb"><i><u style="animation-duration:${ms}ms;animation-delay:${-Math.max(0, ya)}ms"></u></i><button type="button">${txt}</button></div>`;
