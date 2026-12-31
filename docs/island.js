// La isla de CoCo Party en 3D: terreno, agua, casillas por bioma y decorado.
// Todo lo que no se mueve se fusiona por material y zona para que rinda bien en tablets y móviles.
import { CAL, cabe } from './calidad.js';
import * as THREE from './vendor/three.module.min.js';
import {
  smooth, RX, RZ, VOL, LAKES, RIVERS, islandD, volcanoBase, lakeE, riverD, groundBase, ground, pathD,
  TILES, EDGES, MAIN_N, BRANCHES, SUMMIT, blocksView, biomeW, subD, SUB_BOX, flooded, tideL } from './board.js';
import { buildTiles, buildTide, LavaPools } from './casillas.js';
import { buildDeep, plankway, seaMap, subAt } from './fondo.js';
import { enciende, planta, luce, LZ, RAMPA, valorRuido, leeRuido, ruido, suave, TINTA } from './luz.js';
import { suelda, versionLejos } from './ligero.js';
import { aguaGL } from './agua.js';
import { bolaHojas, flecoPino, palma, hojasTex, arbolFractal } from './plantas.js';
import { ponFaroles, buildAmbiente } from './ambiente.js';
import { buildRincones } from './rincones.js';
import { fiesta } from './fechas.js';
import { buildFiesta } from './fiestas.js';

const C = VOL, VR = VOL.R, CR = VOL.CR;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const FONT = '"Lilita One", "Arial Black", Arial, sans-serif';

export const TILE_R = 1.18;
export const TYPE = {
  // l: el trébol de noche · h: lo que tapa la niebla · cg: por donde pasan los cangrejos (los tres salen según el momento de la partida)
  l: { c: '#c9ff5a', g: 'trebol', de: 1 }, h: { c: '#9db0cf', g: 'nube' }, cg: { c: '#ffb38a', g: 'cangrejo' },
  c: { c: '#3b2a63', g: 'jefe' },   // la que despierta al cangrejo gigante
  S: { c: '#ffffff', g: 'SALIDA' }, L: { c: '#a6dc3c', g: 'trebol' }, G: { c: '#ffc531', g: 'bag' }, N: { c: '#c3c8d6', g: 'dot' },
  P: { c: '#f4b183', g: 'cactus' }, C: { c: '#9b5cff', g: '?' }, R: { c: '#ff8a1f', g: 'VS' }, A: { c: '#2fcf76', g: '»' }, B: { c: '#d6457a', g: '«' },
  T: { c: '#ffd84a', g: 'shop' }, W: { c: '#22c2e0', g: 'wave' }, K: { c: '#b8652a', g: 'acorn' }, Y: { c: '#8fe6ff', g: 'geyser' },
  V: { c: '#ff5a1f', g: 'flame' }, D: { c: '#8a7dff', g: 'slide' }, X: { c: '#ffffff', g: 'fork' }, Z: { c: '#ffffff', g: 'zip' },
  H: { c: '#ff9ad0', g: 'duelo' }, F: { c: '#11a28f', g: 'catapulta' }, I: { c: '#7af0c2', g: 'loro' }, O: { c: '#ffe14d', g: 'pile' }, J: { c: '#3d5a80', g: 'fin' }, Q: { c: '#c99a4b', g: 'swirl' }, E: { c: '#8d6e63', g: 'rocks' }, M: { c: '#2f8fe0', g: 'wave' }, U: { c: '#1c6fd0', g: 'whirl' },
};

// Dibujo del icono de un tipo de casilla en un lienzo de 256 px. bare: solo el dibujo, sin el hexágono de fondo.
export function drawIcon(x, t, bare = false) {
  x.clearRect(0, 0, 256, 256);
  if (!bare) {
    // Hexágono de color con un filo por dentro, como la casilla del tablero
    const hex = (r) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k + 0.5) * Math.PI / 3; x[k ? 'lineTo' : 'moveTo'](128 + Math.sin(a) * r, 128 + Math.cos(a) * r); } x.closePath(); };
    x.lineJoin = 'round'; hex(118); x.fillStyle = TYPE[t].c; x.lineWidth = 14; x.strokeStyle = '#1d1b3a'; x.stroke(); x.fill();
    hex(102); x.lineWidth = 7; x.strokeStyle = 'rgba(29,27,58,.28)'; x.stroke();
    x.save(); x.translate(128, 128); x.scale(0.84, 0.84); x.translate(-128, -128);
  }
  glyph(x, t);
  if (!bare) x.restore();
}
function glyph(x, t) {
  x.lineJoin = 'round'; x.lineCap = 'round';
  const ink = '#1d1b3a', white = '#ffffff';
  const fillStroke = (w = 12, f = white) => { x.lineWidth = w; x.strokeStyle = ink; x.stroke(); x.fillStyle = f; x.fill(); };
  const text = (s, size, y = 128, f = white, lw = 14) => { x.font = `${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = lw; x.strokeStyle = ink; x.strokeText(s, 128, y); x.fillStyle = f; x.fillText(s, 128, y); };
  const g = TYPE[t].g;
  if (g === 'trebol') {
    // Trébol de cuatro hojas (cada hoja, un corazón) con lo que da
    x.beginPath(); x.moveTo(134, 140); x.quadraticCurveTo(150, 190, 184, 216); x.lineWidth = 30; x.strokeStyle = ink; x.stroke(); x.lineWidth = 13; x.strokeStyle = '#1f8f46'; x.stroke();
    for (const pase of [0, 1]) for (let k = 0; k < 4; k++) {
      x.save(); x.translate(128, 122); x.rotate(k * Math.PI / 2 + Math.PI / 4);
      x.beginPath(); x.moveTo(0, -4); x.bezierCurveTo(-34, -26, -56, -58, -38, -80); x.bezierCurveTo(-24, -96, -6, -90, 0, -76); x.bezierCurveTo(6, -90, 24, -96, 38, -80); x.bezierCurveTo(56, -58, 34, -26, 0, -4); x.closePath();
      if (!pase) { x.lineWidth = 22; x.strokeStyle = ink; x.stroke(); } else { x.fillStyle = TYPE[t].de ? '#22c95d' : '#2bb35a'; x.fill(); x.beginPath(); x.moveTo(0, -18); x.lineTo(0, -58); x.lineWidth = 6; x.strokeStyle = '#8be0a2'; x.stroke(); }
      x.restore();
    }
    text(TYPE[t].de ? '+6' : '+4', 84, 128, TYPE[t].de ? '#ffe14d' : white, 16);
  } else if (g === 'cactus') {
    // Cactus con dos brazos, pinchos y una flor
    const cu = () => { x.beginPath(); x.moveTo(128, 206); x.lineTo(128, 82); x.moveTo(128, 158); x.lineTo(80, 158); x.lineTo(80, 116); x.moveTo(128, 140); x.lineTo(176, 140); x.lineTo(176, 100); };
    cu(); x.lineWidth = 62; x.strokeStyle = ink; x.stroke(); cu(); x.lineWidth = 40; x.strokeStyle = '#2f9e57'; x.stroke();
    x.lineWidth = 6; x.strokeStyle = '#d8ffcf'; x.beginPath(); for (const [a, b] of [[116, 104], [140, 118], [116, 178], [140, 190], [80, 122], [176, 108]]) { x.moveTo(a, b - 7); x.lineTo(a, b + 7); } x.stroke();
    x.fillStyle = '#ff5fa2'; x.strokeStyle = ink; x.lineWidth = 7; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(128 + Math.cos(k * 1.257 - 1.57) * 15, 52 + Math.sin(k * 1.257 - 1.57) * 15, 12, 0, 7); x.stroke(); x.fill(); } x.beginPath(); x.arc(128, 52, 10, 0, 7); x.fillStyle = '#ffe14d'; x.fill();
    text('−4', 84, 176, white, 16);
  } else if (g === 'bag') {
    x.beginPath(); x.moveTo(98, 78); x.bezierCurveTo(30, 130, 44, 214, 128, 214); x.bezierCurveTo(212, 214, 226, 130, 158, 78); x.closePath(); fillStroke(12, '#b9793a');
    x.beginPath(); x.moveTo(92, 52); x.lineTo(164, 52); x.lineTo(150, 82); x.lineTo(106, 82); x.closePath(); fillStroke(10, '#d79a55');
    x.beginPath(); x.moveTo(98, 80); x.lineTo(158, 80); x.lineWidth = 12; x.strokeStyle = ink; x.stroke();
    text('+6', 70, 154, '#ffd84a', 12);
  } else if (g === 'shop') {
    x.beginPath(); x.rect(64, 116, 128, 86); fillStroke(12, white);
    x.beginPath(); x.moveTo(48, 118); x.lineTo(72, 62); x.lineTo(184, 62); x.lineTo(208, 118); x.closePath(); fillStroke(12, '#ff3d7f');
    x.beginPath(); x.rect(110, 146, 36, 56); fillStroke(9, '#8a5a32');
  } else if (g === 'nube') {
    // Una nube y dos bancos de niebla por debajo
    const nu = () => { x.beginPath(); x.moveTo(74, 152); x.bezierCurveTo(30, 152, 30, 98, 72, 98); x.bezierCurveTo(74, 52, 138, 42, 154, 82); x.bezierCurveTo(196, 70, 222, 110, 198, 138); x.bezierCurveTo(192, 148, 184, 152, 174, 152); x.closePath(); };
    nu(); fillStroke(20); nu(); x.fillStyle = '#eef4ff'; x.fill();
    for (const [a, b, y] of [[58, 176, 182], [92, 206, 212]]) { x.beginPath(); x.moveTo(a, y); x.lineTo(b, y); x.lineWidth = 28; x.strokeStyle = ink; x.stroke(); x.lineWidth = 13; x.strokeStyle = '#eef4ff'; x.stroke(); }
  } else if (g === 'cangrejo' || g === 'jefe') {
    // Un cangrejo de frente, con las pinzas en alto; el gigante lleva corona y mala cara
    for (const s of [-1, 1]) {
      for (const [a, b] of [[62, 178], [74, 196], [52, 158]]) { x.beginPath(); x.moveTo(128 + s * 44, 156); x.lineTo(128 + s * (a + 24), b + 6); x.lineWidth = 20; x.strokeStyle = ink; x.stroke(); x.lineWidth = 8; x.strokeStyle = '#ff6242'; x.stroke(); }
      x.beginPath(); x.moveTo(128 + s * 52, 138); x.lineTo(128 + s * 82, 104); x.lineWidth = 26; x.strokeStyle = ink; x.stroke(); x.lineWidth = 12; x.strokeStyle = '#ff6242'; x.stroke();
      x.beginPath(); x.arc(128 + s * 84, 78, 33, -1.57 + s * 0.42, -1.57 + s * 0.42 + Math.PI * 2 * 0.86 * s, s < 0); x.lineTo(128 + s * 84, 78); x.closePath(); fillStroke(11, '#ff6242');
      x.beginPath(); x.moveTo(128 + s * 20, 122); x.lineTo(128 + s * 22, 88); x.lineWidth = 18; x.strokeStyle = ink; x.stroke(); x.lineWidth = 7; x.strokeStyle = '#ff6242'; x.stroke();
    }
    x.beginPath(); x.ellipse(128, 154, 66, 46, 0, 0, 7); fillStroke(12, '#ff6242');
    for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 22, 86, 17, 0, 7); fillStroke(9); x.beginPath(); x.arc(128 + s * 20, 88, 7, 0, 7); x.fillStyle = ink; x.fill(); }
    x.beginPath(); x.arc(128, 152, 22, 0.35, 2.8); x.lineWidth = 9; x.strokeStyle = ink; x.stroke();
    if (g === 'jefe') { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128 + s * 44, 66); x.lineTo(128 + s * 8, 82); x.lineWidth = 11; x.strokeStyle = ink; x.stroke(); } x.beginPath(); x.moveTo(98, 60); x.lineTo(92, 24); x.lineTo(113, 41); x.lineTo(128, 15); x.lineTo(143, 41); x.lineTo(164, 24); x.lineTo(158, 60); x.closePath(); fillStroke(11, '#ffd23f'); }
  } else if (g === 'dot') { x.beginPath(); x.arc(128, 128, 22, 0, 7); fillStroke(10); }
  else if (g === 'SALIDA') text('SALIDA', 62, 132, '#ff3d7f', 12);
  else if (g === 'fork') {
    x.beginPath(); x.moveTo(128, 210); x.lineTo(128, 130); x.lineTo(80, 70); x.moveTo(128, 130); x.lineTo(176, 70);
    x.lineWidth = 40; x.strokeStyle = ink; x.stroke(); x.lineWidth = 24; x.strokeStyle = '#2fcf76'; x.stroke();
    for (const [ax, dir] of [[80, -1], [176, 1]]) { x.beginPath(); x.moveTo(ax - 18 * dir, 62); x.lineTo(ax + 14 * dir, 44); x.lineTo(ax + 10 * dir, 90); x.closePath(); fillStroke(8, '#2fcf76'); }
  } else if (g === 'zip') {
    x.beginPath(); x.moveTo(40, 84); x.lineTo(216, 150); x.lineWidth = 16; x.strokeStyle = ink; x.stroke();
    x.beginPath(); x.moveTo(128, 117); x.lineTo(128, 160); x.lineWidth = 10; x.stroke();
    x.beginPath(); x.rect(96, 158, 64, 22); fillStroke(10, '#ffd23f');
    x.beginPath(); x.arc(128, 112, 14, 0, 7); fillStroke(8, '#ff3d7f');
  } else if (g === 'wave') {
    for (const dy of [-34, 30]) { x.beginPath(); x.moveTo(44, 128 + dy); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(44 + i * 21 - 10, 128 + dy + (i % 2 ? -26 : 26), 44 + i * 21, 128 + dy); x.lineWidth = 30; x.strokeStyle = ink; x.stroke(); x.lineWidth = 16; x.strokeStyle = white; x.stroke(); }
  } else if (g === 'acorn') {
    x.beginPath(); x.ellipse(128, 150, 50, 58, 0, 0, 7); fillStroke();
    x.beginPath(); x.ellipse(128, 100, 66, 30, 0, Math.PI, 0); x.closePath(); x.lineWidth = 12; x.strokeStyle = ink; x.stroke(); x.fillStyle = '#6b3a17'; x.fill();
    x.beginPath(); x.moveTo(128, 72); x.lineTo(138, 50); x.lineWidth = 14; x.strokeStyle = ink; x.stroke();
  } else if (g === 'geyser') {
    x.beginPath(); x.moveTo(128, 34); x.lineTo(186, 112); x.lineTo(150, 112); x.lineTo(150, 196); x.lineTo(106, 196); x.lineTo(106, 112); x.lineTo(70, 112); x.closePath(); fillStroke();
  } else if (g === 'flame') {
    x.beginPath(); x.moveTo(128, 30); x.bezierCurveTo(200, 100, 196, 210, 128, 214); x.bezierCurveTo(60, 210, 56, 120, 104, 84); x.bezierCurveTo(104, 120, 120, 128, 128, 30); x.closePath(); fillStroke();
    x.beginPath(); x.moveTo(128, 120); x.bezierCurveTo(166, 150, 160, 200, 128, 200); x.bezierCurveTo(98, 200, 96, 160, 128, 120); x.fillStyle = '#ffd23f'; x.fill();
  } else if (g === 'slide') {
    x.beginPath(); x.moveTo(52, 70); x.bezierCurveTo(150, 70, 90, 180, 186, 184); x.lineWidth = 40; x.strokeStyle = ink; x.stroke(); x.lineWidth = 24; x.strokeStyle = white; x.stroke();
    x.beginPath(); x.moveTo(206, 186); x.lineTo(166, 156); x.lineTo(164, 212); x.closePath(); fillStroke(10);
  } else if (g === 'duelo') {
    // Dos dados, uno de cada color, que se dan de lado
    for (const [cx, cy, a, c, pts] of [[170, 152, 0.32, '#ffd23f', [[0, 0], [-1, -1], [1, 1]]], [90, 104, -0.24, white, [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]]]]) {
      x.save(); x.translate(cx, cy); x.rotate(a);
      const r = 47, q = 15; x.beginPath(); x.moveTo(-r + q, -r); x.arcTo(r, -r, r, r, q); x.arcTo(r, r, -r, r, q); x.arcTo(-r, r, -r, -r, q); x.arcTo(-r, -r, r, -r, q); x.closePath(); fillStroke(13, c);
      x.fillStyle = ink; for (const [px, py] of pts) { x.beginPath(); x.arc(px * 23, py * 23, 9.5, 0, 7); x.fill(); }
      x.restore();
    }
  } else if (g === 'catapulta') {
    // Catapulta cargada y, en el aire, por dónde va a salir lo que lleva
    x.beginPath(); x.moveTo(98, 74); x.quadraticCurveTo(150, 14, 196, 84); x.lineWidth = 26; x.strokeStyle = ink; x.stroke(); x.lineWidth = 12; x.strokeStyle = '#ffd23f'; x.stroke();
    x.beginPath(); x.moveTo(210, 116); x.lineTo(172, 90); x.lineTo(216, 70); x.closePath(); fillStroke(9, '#ffd23f');
    x.beginPath(); x.moveTo(136, 118); x.lineTo(176, 194); x.lineTo(96, 194); x.closePath(); fillStroke(12, '#8a5a32');
    x.beginPath(); x.moveTo(186, 168); x.lineTo(76, 112); x.lineWidth = 34; x.strokeStyle = ink; x.stroke(); x.lineWidth = 17; x.strokeStyle = '#d79a55'; x.stroke();
    x.beginPath(); x.arc(68, 86, 25, 0, 7); fillStroke(11, '#ff5a6e');
    x.beginPath(); x.moveTo(30, 98); x.bezierCurveTo(34, 142, 92, 148, 104, 112); x.closePath(); fillStroke(11, '#b9793a');
    x.beginPath(); x.rect(56, 190, 148, 18); fillStroke(11, '#b9793a');
    for (const cx of [84, 176]) { x.beginPath(); x.arc(cx, 210, 19, 0, 7); fillStroke(11, '#ffd23f'); x.beginPath(); x.arc(cx, 210, 4, 0, 7); x.fillStyle = ink; x.fill(); }
  } else if (g === 'loro') {
    // Un loro de perfil: cresta, cara blanca y pico curvo
    for (const [a, c] of [[-0.95, '#3f8cff'], [-0.5, '#ffd23f'], [-0.05, '#ff5a6e']]) { x.save(); x.translate(108, 82); x.rotate(a); x.beginPath(); x.moveTo(-13, 0); x.bezierCurveTo(-22, -30, -12, -52, 0, -60); x.bezierCurveTo(12, -52, 22, -30, 13, 0); x.closePath(); fillStroke(11, c); x.restore(); }
    x.beginPath(); x.moveTo(58, 220); x.bezierCurveTo(44, 168, 44, 74, 112, 66); x.bezierCurveTo(176, 62, 184, 132, 158, 168); x.bezierCurveTo(148, 184, 152, 204, 160, 220); x.closePath(); fillStroke(13, '#ff4d5e');
    x.beginPath(); x.moveTo(58, 214); x.bezierCurveTo(52, 188, 52, 168, 56, 148); x.bezierCurveTo(82, 158, 98, 186, 98, 214); x.closePath(); x.fillStyle = '#3f8cff'; x.fill();
    x.beginPath(); x.moveTo(152, 148); x.bezierCurveTo(176, 150, 186, 158, 178, 176); x.bezierCurveTo(166, 178, 154, 172, 148, 160); x.closePath(); fillStroke(10, '#5a4a62');
    x.beginPath(); x.moveTo(150, 82); x.bezierCurveTo(204, 72, 232, 112, 210, 164); x.bezierCurveTo(202, 146, 184, 140, 150, 142); x.closePath(); fillStroke(12, '#ffc21f');
    x.beginPath(); x.ellipse(126, 114, 27, 31, 0.1, 0, 7); x.fillStyle = white; x.fill();
    x.beginPath(); x.arc(130, 108, 11, 0, 7); x.fillStyle = ink; x.fill(); x.beginPath(); x.arc(134, 104, 4, 0, 7); x.fillStyle = white; x.fill();
  } else if (g === 'pile') {
    // Montón de monedas
    for (const [cx, cy] of [[86, 176], [128, 176], [170, 176], [107, 136], [149, 136], [128, 96]]) {
      x.beginPath(); x.ellipse(cx, cy, 30, 30, 0, 0, 7); fillStroke(10, '#ffc21f');
      x.beginPath(); x.ellipse(cx, cy, 18, 18, 0, 0, 7); x.lineWidth = 6; x.strokeStyle = '#e39a12'; x.stroke();
    }
  } else if (g === 'fin') {
    // Aleta de tiburón sobre el agua
    x.beginPath(); x.moveTo(84, 170); x.bezierCurveTo(110, 120, 120, 70, 108, 44); x.bezierCurveTo(160, 70, 190, 120, 196, 170); x.closePath(); fillStroke(12, '#9fb3c8');
    x.beginPath(); x.moveTo(40, 186); for (let i = 0; i <= 6; i++) x.quadraticCurveTo(40 + i * 29 - 14, 186 + (i % 2 ? -18 : 18), 40 + i * 29, 186); x.lineWidth = 24; x.strokeStyle = ink; x.stroke(); x.lineWidth = 12; x.strokeStyle = white; x.stroke();
  } else if (g === 'swirl') {
    // Remolino de arena
    x.beginPath();
    for (let i = 0; i <= 80; i++) { const a = i * 0.24, r = 8 + i * 1.08; const px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r * 0.8; if (i) x.lineTo(px, py); else x.moveTo(px, py); }
    x.lineWidth = 30; x.strokeStyle = ink; x.stroke(); x.lineWidth = 16; x.strokeStyle = '#f3d9a4'; x.stroke();
  } else if (g === 'whirl') {
    // Remolino de agua
    for (const s of [0, 2.09, 4.19]) { x.beginPath(); for (let i = 0; i <= 26; i++) { const a = s + i * 0.13, r = 14 + i * 2.9; const px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.lineWidth = 30; x.strokeStyle = ink; x.stroke(); }
    for (const s of [0, 2.09, 4.19]) { x.beginPath(); for (let i = 0; i <= 26; i++) { const a = s + i * 0.13, r = 14 + i * 2.9; const px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.lineWidth = 15; x.strokeStyle = white; x.stroke(); }
  } else if (g === 'rocks') {
    // Piedras cayendo
    for (const [cx, cy, r, c] of [[92, 170, 40, '#b0a49c'], [166, 176, 34, '#9b8f87'], [130, 84, 32, '#c8bdb5']]) {
      x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.3, rr = r * (0.82 + (k % 3) * 0.1); if (k) x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.closePath(); fillStroke(10, c);
    }
    for (const dx of [-26, 0, 26]) { x.beginPath(); x.moveTo(130 + dx, 34); x.lineTo(130 + dx, 50); x.lineWidth = 9; x.strokeStyle = ink; x.stroke(); }
  } else text(g, g.length > 1 ? 104 : 150, 136);
}

const WATER_VS = 'varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
// modo: mar · tunel (el trozo de mar que hay encima del túnel submarino) · lago · rio. Cada uno lleva solo lo suyo
const WATER_FS = (q, modo) => `
uniform float time; uniform sampler2D smap; uniform vec4 sbox; uniform sampler2D uRefl; uniform mat4 uRM; uniform float uRK; varying vec3 vW; varying vec2 vUv;
${aguaGL(q)}
void main(){
  float s=${modo === 'lago' ? 'clamp((1.-length(vUv-0.5)*2.)/0.75,0.,1.)' : modo === 'rio' ? 'clamp((1.-abs(vUv.y-0.5)*2.)/0.9,0.,1.)' : 'clamp((vUv.x-0.925)/0.32,0.,1.)'};
  vec3 V=cameraPosition-vW; float lejos=length(V); V/=lejos;
  vec3 col=aguaBase(${modo === 'rio' ? 'vW.xz-vec2(vUv.x*26.-time*1.1,0.)*0.35' : 'vW.xz'},s,time,1.,1.-smoothstep(45.,150.,lejos),V);
  ${modo === 'lago' && q > 1 ? 'if(uRK>0.01){ vec4 q=uRM*vec4(vW,1.); vec4 rr=texture2D(uRefl,q.xy/q.w+dAgua*vec2(.03,.05)); float fr=1.-max(V.y,0.); col=mix(col,rr.rgb*rr.rgb,clamp(.30+fr*fr*fr*.7,0.,.8)*uRK*rr.a*smoothstep(.02,.25,s)); }' : ''}
  float fo=espuma(vW.xz,s*${modo === 'rio' ? '7.' : '9.9'},time); ${modo === 'rio' ? 'float n=texture2D(uN,vec2(vUv.x*9.-time*.12,vUv.y*.7)).r; fo=max(fo*.7,smoothstep(.62,.72,n)*.55*smoothstep(.1,.5,s));' : ''}
  col=mix(col,colEspuma(),fo);
  ${modo === 'mar' || modo === 'tunel' ? 'col=mix(col,uHor,smoothstep(150.,420.,lejos)*.75); float a=max(mix(.62,.97,smoothstep(0.,.35,s)),fo);' : 'float a=max(.96,fo);'}
  ${modo === 'tunel' ? `// Laguna transparente encima del túnel submarino y hueco donde asoma la bóveda
  vec2 q=(vW.xz-sbox.xy)*sbox.zw;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec4 t=texture2D(smap,q); if(t.g>0.5) discard; float k=t.r*smoothstep(0.02,0.2,s), net=${q ? 'smoothstep(.22,.05,rB.b)' : '0.'};
    col=mix(col,uShal+net*0.2,k*0.8); a=mix(a,0.34+net*0.16,k);
    float rim=smoothstep(0.2,0.42,t.g+dAgua.x*.1); col=mix(col,colEspuma(),rim*0.9); a=max(a,rim*0.85);
  }` : ''}
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
// El mar es una rueda alrededor de la isla: en cada punto va apuntado lo lejos que está de la costa (islandD), que así no hay que calcular en cada píxel.
// Devuelve dos trozos: el mar y el que queda encima del túnel, que lleva más dibujo.
function marGeo(caja) {
  const N = 168, A = [0.73, 0.83, 0.9, 0.96, 1.02, 1.1, 1.2, 1.36, 1.75, 2.8, 5, 9.5], P = [], U = [], X = [[], []];
  for (let i = 0; i <= N; i++) { const w = i / N * Math.PI * 2, x = Math.cos(w), z = Math.sin(w), l = Math.hypot(x / RX, z / RZ), f = islandD(x * 50, z * 50) - l * 50; for (const a of A) { const r = (a - f) / l; P.push(x * r, 0, z * r); U.push(a, 0); } }
  const m = A.length; for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, q = [a, a + 1, a + m, a + m + 1], xs = q.map((k) => P[k * 3]), zs = q.map((k) => P[k * 3 + 2]), t = Math.max(...xs) > caja.x0 && Math.min(...xs) < caja.x1 && Math.max(...zs) > caja.z0 && Math.min(...zs) < caja.z1; X[t ? 1 : 0].push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
  const pos = new THREE.Float32BufferAttribute(P, 3), uv = new THREE.Float32BufferAttribute(U, 2); return X.map((x) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('uv', uv); g.setIndex(x); return g; });
}
// Lo que se le pinta al suelo encima del color de cada sitio: el borde entre hierba y tierra, matas, vetas y grietas en la roca, piedrecitas y ondas en la arena.
// Lo que cambia despacio (cuánta hierba, dónde hay roca, las manchas grandes) ya viene en cada punto (aS, y en el color): aquí solo se hace lo fino, con dos lecturas.
const SUELO_FS = (q) => `#include <color_fragment>
{ vec2 p = vPW.xz; vec4 d1 = texture2D(dt, p*.115); float g = vS.x, y = vPW.y, kd = ${q > 1 ? 'mix(d1.g*.6, d1.r*.65, g) + dot(texture2D(dt, p.yx*.043+.37).rg, vec2(.35*g, .4*(1.-g)))' : 'mix(d1.g, d1.r, g)'} - .5;
  diffuseColor.rgb *= 1. + kd * mix(mix(.8, .3, smoothstep(.35, .75, vColor.g)), .5, g);
  if (y < -.6) { float dp = smoothstep(-.6, -3.5, y), ca = texture2D(dt, p*.075 + vec2(time*.012, time*.008)).b * texture2D(dt, p.yx*.06 - vec2(time*.01, -time*.011)).b; diffuseColor.rgb += vec3(.75, 1., .95) * ca * .55 * dp; }
  ${q ? `else if (uFin > .5) { vec4 b = texture2D(uN, p*.09); float e = g + (b.r-.5)*.75 + (d1.a-.5)*.55, m = smoothstep(.44,.53,e), k = 4.*g*(1.-g), roca = vS.y, ar = (1.-g)*(1.-roca);
    vec3 H = mix(vec3(.25,.66,.09), vec3(.06,.37,.08), smoothstep(.5,.25,vColor.g));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb*vec3(1.12,.86,.62), H, m), k*.8); diffuseColor.rgb *= 1. - .3*k*smoothstep(.12,.0,abs(e-.44));
    diffuseColor.rgb *= mix(1., .82+.36*smoothstep(.42,.5,b.g), m*g*.55);
    float es = fract(y*.42 + b.r*.9 + vS.w*.8); diffuseColor.rgb *= mix(1., (mix(.74,1.2,smoothstep(.0,.62,es)-smoothstep(.86,1.,es))) * (1.-.26*smoothstep(.6,.9,d1.b)), roca);
    diffuseColor.rgb *= 1. + ar*(.4*smoothstep(.72,.8,d1.g)*step(.5,b.g) - .05*smoothstep(.12,.0,abs(fract(p.y*.42+b.r*1.1+vS.z*1.6)-.5)-.03));
    if (uMoj > .02) { float ch = smoothstep(.52,.6,vS.w*.6+b.r*.4)*smoothstep(.4,.9,y); chG = b.g; diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.84,.86,.9), vec3(.64,.72,.86), ch), uMoj); } }` : ''} }`;
// Material del suelo: color por vértice más un dibujo fino (briznas en la hierba, granos en la arena y la roca) y, bajo el agua, luz que baila.
function groundMat(grad, time) {
  const N = 256, layer = (draw) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); draw(x); return x.getImageData(0, 0, N, N).data; };
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const wrap = (x, f) => { const u = r() * N, v = r() * N; for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { if (u + a < -20 || u + a > N + 20 || v + b < -20 || v + b > N + 20) continue; x.save(); x.translate(u + a, v + b); f(x); x.restore(); } };
  const grass = layer((x) => { for (let i = 0; i < 520; i++) { const h = 5 + r() * 9, b = (r() - 0.5) * 6, g = r() < 0.5 ? 40 + r() * 50 : 170 + r() * 80, w = 1 + r() * 1.6; wrap(x, (c) => { c.strokeStyle = `rgb(${g},${g},${g})`; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0, -h * 0.6, b, -h); c.stroke(); }); } });
  const grain = layer((x) => { for (let i = 0; i < 620; i++) { const g = r() < 0.5 ? 50 + r() * 50 : 160 + r() * 80, w = 0.6 + r() * r() * 3.4, e = 0.5 + r() * 0.5, a = r() * 3; wrap(x, (c) => { c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(0, 0, w, w * e, a, 0, 7); c.fill(); }); } });
  const M = 64, P = Array.from({ length: 26 }, () => [r() * M, r() * M]), cell = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { let a = 1e9, b = 1e9; for (const [u, v] of P) { let dx = Math.abs(u - i), dy = Math.abs(v - j); dx = Math.min(dx, M - dx); dy = Math.min(dy, M - dy); const q = Math.hypot(dx, dy); if (q < a) { b = a; a = q; } else if (q < b) b = q; } cell[j * M + i] = Math.max(0, 1 - (b - a) / 3.4); }
  const d = new Uint8Array(N * N * 4), fino = ruido().image.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = (j * N + i) * 4, u = i / 4, v = j / 4, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = (x, y) => cell[(y % M) * M + (x % M)];
    d[o] = grass[o]; d[o + 1] = grain[o]; d[o + 2] = 255 * ((q(a, b) * (1 - f) + q(a + 1, b) * f) * (1 - g) + (q(a, b + 1) * (1 - f) + q(a + 1, b + 1) * f) * g); d[o + 3] = fino[(((j * 3) & 255) * 256 + ((i * 3) & 255)) * 4 + 1];
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapNearestFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true;
  const m = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: grad });
  m.userData.outlineParameters = { visible: false };
  m.onBeforeCompile = (h) => {
    enciende(h, { suelo: true, vd: 'attribute vec4 aS; varying vec4 vS;\n', v: (v) => v.replace('#include <begin_vertex>', '#include <begin_vertex>\n vS = aS;'), fd: 'uniform sampler2D dt; uniform float time; varying vec4 vS; float chG = 0.0;\n', f: (f) => f.replace('#include <color_fragment>', SUELO_FS(CAL.agua)),
      luz: CAL.agua ? 'if (uMoj > 0.02 && vPW.y > -0.6) { float r_ = clamp(2.0 * ln_.z * (ln_.y * 2.0 - 1.0) - normalize(cameraPosition - vPW).y, 0.0, 1.0); outgoingLight += uMoj * vec3(0.55, 0.65, 0.8) * (r_ * r_ * r_) * 0.16 * smoothstep(0.35, 0.7, chG); }' : '' });
    h.uniforms.dt = { value: t }; h.uniforms.time = time;
  };
  return m;
}

// Fusiona todas las mallas de root por tipo de material y zona. Las piezas que solo cambian de color comparten
// material (vcOf da el material común y el color pasa a los vértices): cada zona se dibuja con muy pocas llamadas.
// rec (opcional): apunta qué trozo de cada pieza fusionada es de cada adorno, para poder esconderlo (ver out.props).
// lejosDe (opcional): cada zona se hace dos veces, con todo su detalle y con piezas sencillas para cuando queda lejos (ver out.enfoca). Las sencillas son también las que dan sombra (capa 3).
function bake(root, scene, vcOf, rec, lejosDe) {
  root.updateMatrixWorld(true);
  const topOf = new Map();
  if (rec) for (const ch of root.children) ch.traverse((o) => topOf.set(o, ch));
  const v = V3(0, 0, 0), nm = new THREE.Matrix3(), out = [], Z = new Map(), poco = new Map(); if (lejosDe) root.traverse((o) => { if (o.isMesh) { const m = vcOf(o.material) || o.material; poco.set(m, (poco.get(m) || 0) + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count)); } });
  let verts = 0;
  for (const nivel of lejosDe ? [0, 1] : [0]) {
    const B = new Map();
    root.traverse((o) => {
      if (!o.isMesh) return;
      v.setFromMatrixPosition(o.matrixWorld);
      const vm = vcOf(o.material), mat = vm || o.material, g = nivel ? lejosDe(o.geometry, o.matrixWorld, !!vm && !!vm.map) : o.geometry; if (!g) return;
      const za = poco.get(mat) < 2400 ? 'todas' : `${Math.floor((v.x + 81) / 54)}|${Math.floor((v.z + 60) / 40)}`, k = `${mat.uuid}|${za}`;
      let b = B.get(k);
      if (!b) B.set(k, (b = { mat, vc: !!vm, za, nv: 0, ni: 0, list: [], geo: [] }));
      b.nv += g.attributes.position.count;
      b.ni += g.index ? g.index.count : g.attributes.position.count;
      b.list.push(o); b.geo.push(g);
    });
    for (const b of B.values()) {
      const pos = new Float32Array(b.nv * 3), nor = new Float32Array(b.nv * 3), col = b.vc ? new Float32Array(b.nv * 3) : null, uvs = b.vc && b.mat.map ? new Float32Array(b.nv * 2) : null;
      const idx = b.nv > 65535 ? new Uint32Array(b.ni) : new Uint16Array(b.ni);
      let vo = 0, io = 0;
      const seg = [];
      b.list.forEach((o, w) => {
        const i0 = io, g = b.geo[w], P = g.attributes.position, N = g.attributes.normal, e = o.matrixWorld.elements, c = o.material.color, pa = P.array, na = N?.array, n = nm.getNormalMatrix(o.matrixWorld).elements;
        for (let i = 0, a = 0, q = vo * 3; i < P.count; i++, a += 3, q += 3) {
          let x = pa[a], y = pa[a + 1], z = pa[a + 2]; pos[q] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[q + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[q + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          if (na) { x = na[a]; y = na[a + 1]; z = na[a + 2]; const nx = n[0] * x + n[3] * y + n[6] * z, ny = n[1] * x + n[4] * y + n[7] * z, nz = n[2] * x + n[5] * y + n[8] * z, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nor[q] = nx / l; nor[q + 1] = ny / l; nor[q + 2] = nz / l; }
          if (col) { col[q] = c.r; col[q + 1] = c.g; col[q + 2] = c.b; }
        }
        if (uvs && g.attributes.uv) uvs.set(g.attributes.uv.array, vo * 2);
        if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) idx[io++] = I[i] + vo; } else for (let i = 0; i < P.count; i++) idx[io++] = vo + i;
        vo += P.count;
        if (rec) seg.push([topOf.get(o), i0, io - i0]);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (uvs) geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const mesh = new THREE.Mesh(geo, b.mat);
      mesh.matrixAutoUpdate = false;
      if (lejosDe) { let z = Z.get(b.za); if (!z) Z.set(b.za, (z = { caja: new THREE.Box3(), m: [[], []], ve: 0 })); z.m[nivel].push(mesh); geo.computeBoundingBox(); z.caja.union(geo.boundingBox); if (nivel) { mesh.layers.disable(0); if (b.mat.isMeshToonMaterial && !b.mat.transparent) mesh.layers.enable(3); } }
      scene.add(mesh);
      for (const [ch, s, n] of seg) { if (!rec.has(ch)) rec.set(ch, []); const l = rec.get(ch), q = l[l.length - 1]; if (q && q.m === mesh && q.s + q.n === s) q.n += n; else l.push({ m: mesh, s, n }); }
      out.push(mesh);
      if (!nivel) verts += b.nv;
    }
  }
  return { meshes: out, verts, zonas: [...Z.values()] };
}

// Parte una malla en rejilla (la de PlaneGeometry) en nx × nz trozos, para no dibujar lo que queda fuera de la pantalla.
// skip(y0, y1, y2, y3) permite descartar celdas (el fondo plano de mar adentro, que el agua tapa).
function splitGrid(geo, gx, gz, nx, nz, skip) {
  const P = geo.attributes.position, N = geo.attributes.normal, K = geo.attributes.color, A = geo.attributes.aS.array, W = gx + 1, out = [];
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const x0 = Math.round(a * gx / nx), x1 = Math.round((a + 1) * gx / nx), z0 = Math.round(b * gz / nz), z1 = Math.round((b + 1) * gz / nz);
    const w = x1 - x0 + 1, h = z1 - z0 + 1, n = w * h;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), as = new Uint8Array(n * 4), idx = new Uint16Array((w - 1) * (h - 1) * 6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const src = (z0 + j) * W + x0 + i, d = (j * w + i) * 3;
      pos[d] = P.getX(src); pos[d + 1] = P.getY(src); pos[d + 2] = P.getZ(src);
      nor[d] = N.getX(src); nor[d + 1] = N.getY(src); nor[d + 2] = N.getZ(src);
      col[d] = K.getX(src); col[d + 1] = K.getY(src); col[d + 2] = K.getZ(src);
      for (let q = 0; q < 4; q++) as[(j * w + i) * 4 + q] = A[src * 4 + q];
    }
    let k = 0;
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const Aq = j * w + i, Bq = (j + 1) * w + i, Cq = Bq + 1, D = Aq + 1;
      if (skip && skip(pos[Aq * 3 + 1], pos[Bq * 3 + 1], pos[Cq * 3 + 1], pos[D * 3 + 1])) continue;
      idx[k++] = Aq; idx[k++] = Bq; idx[k++] = D; idx[k++] = Bq; idx[k++] = Cq; idx[k++] = D;
    }
    if (!k) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aS', new THREE.BufferAttribute(as, 4, true));
    g.setIndex(new THREE.BufferAttribute(idx.subarray(0, k), 1));
    out.push(g);
  }
  return out;
}

// La isla se construye por trozos: cada yield es un respiro en el que la página puede atender un toque o dibujar (ver obraIsla en scene.js).
export function* islaPasos(scene) {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a);
  const pickR = (a) => a[Math.floor(rnd() * a.length)];

  const grad = RAMPA();
  const mats = new Map();
  function toon(color, o = {}) {
    const k = color + JSON.stringify(o);
    if (!mats.has(k)) {
      // flatShading no existe en el material toon (solo daba avisos en la consola): se descarta
      const { outline = true, thick = 0.0032, flatShading, ...rest } = o;
      const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...rest });
      m.userData.outlineParameters = { thickness: thick, color: TINTA, alpha: 1, visible: outline };
      m.userData.wantOutline = outline;
      mats.set(k, m);
    }
    return mats.get(k);
  }
  const glows = new Map();
  function glow(color) {
    if (!glows.has(color)) { const m = luce(new THREE.MeshBasicMaterial({ color }), 0.7); m.userData.outlineParameters = { visible: false }; glows.set(color, m); }
    return glows.get(color);
  }
  const frondGeo = () => palma(2.7, 0.62, 1.15, 9);
  // Hojas recortadas: cada color es un material de paso; al fundir la isla van todas en uno solo (HOJA) con el color en los vértices
  // Las hojas de palmera miran un poco más hacia el cielo de lo que les toca: así les da la luz a todas y no salen unas claras y otras oscuras
  const alza = (g) => { const n = g.attributes.normal, v = V3(0, 0, 0); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.y += 0.9; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
  const HOJA = planta(new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, map: hojasTex(), alphaTest: 0.5, side: THREE.DoubleSide }), { clave: 'hoja', sale: 1.2, v: (v) => v.replace('#include <begin_vertex>', `#include <begin_vertex>
 { float w = sin(uT * 1.4 + position.x * 0.7 + position.y * 0.9 + position.z * 0.5) + 0.4 * sin(uT * 3.3 + position.x * 1.9 + position.z * 1.3); transformed.xyz += vec3(w * 0.05, w * 0.03, w * 0.03) * uVi; }`) }); HOJA.userData.outlineParameters = { visible: false };
  const hojaMats = new Map(), hojaM = (col) => { if (!hojaMats.has(col)) { const m = new THREE.MeshToonMaterial({ color: col, side: THREE.DoubleSide, gradientMap: grad }); m.userData.hoja = true; hojaMats.set(col, m); } return hojaMats.get(col); };
  const _hc = new THREE.Color(), tono = (col, k, d = 0) => '#' + _hc.set(col).offsetHSL(d, 0, 0).multiplyScalar(k).getHexString();
  const G = {
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cylT: new THREE.CylinderGeometry(1, 1, 1, 24), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
    taper: new THREE.CylinderGeometry(0.85, 1, 1, 7), sph: new THREE.SphereGeometry(1, 9, 6), half: new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    cone: new THREE.ConeGeometry(1, 1, 9), cone7: new THREE.ConeGeometry(1, 1, 7), cone4: new THREE.ConeGeometry(1, 1, 4), box: new THREE.BoxGeometry(1, 1, 1),
    rock: new THREE.DodecahedronGeometry(1, 0), disc: new THREE.CircleGeometry(1, 28), ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1),
    pad: new THREE.CircleGeometry(1, 12, 0.4, Math.PI * 2 - 0.5), frond: alza(suelda(frondGeo(), true)), bead: new THREE.SphereGeometry(1, 6, 4),
  };
  for (const k of ['cyl', 'cylT', 'cyl6', 'cyl8', 'taper', 'sph', 'half', 'cone', 'cone7', 'cone4', 'rock', 'ico', 'ico1', 'bead']) G[k] = suelda(G[k]);   // (las que no llevan dibujo)
  const root = new THREE.Group();
  function mesh(geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...p); m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); m.rotation.set(...r);
    return m;
  }
  function limb(a, b, r0, mat) {
    const d = b.clone().sub(a), m = new THREE.Mesh(G.taper, mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.scale.set(r0, d.length() * 1.06, r0);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // Los adornos se guardan aparte para quitar los que se metan en la zona de juego.
  let guard = null;
  let veg = -1; const VEG = new Map();   // las plantas y piedras de adorno, para poner más o menos según los gráficos
  const add = (o) => { root.add(o); if (guard) guard.push(o); if (veg >= 0) VEG.set(o, veg); return o; };
  let smokeM = null; const HUMO = new THREE.Color('#54343f');
  const out = { tops: [], labels: new THREE.Group(), smoke: [], shops: [], sea: null, moving: [] };
  out.bakeOne = (r) => { const ms = []; bake(r, { add: (m) => ms.push(m) }, (m) => vcOf(m)); return ms; };
  out.bakeWith = (r, to, f) => bake(r, to, f);
  const glowVC = luce(new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true }), 0.7);
  glowVC.userData.outlineParameters = { visible: false };
  const iconPos = [], iconType = [];
  // Zona de juego de cada casilla: la columna por donde sube el dado (hasta ~7 de alto, 2 de radio)
  // y el hueco de los animales (1 de radio). Nada del decorado puede entrar ahí.
  const TGRID = new Map(), tkey = (x, z) => Math.floor(x / 8) * 1000 + Math.floor(z / 8);
  TILES.forEach((t, i) => { const k = tkey(t.x, t.z); if (!TGRID.has(k)) TGRID.set(k, []); TGRID.get(k).push(i); });
  const _box = new THREE.Box3();
  function playHit(box, pad = 0) {
    for (let gx = Math.floor((box.min.x - 3) / 8); gx <= Math.floor((box.max.x + 3) / 8); gx++) for (let gz = Math.floor((box.min.z - 3) / 8); gz <= Math.floor((box.max.z + 3) / 8); gz++) {
      for (const i of TGRID.get(gx * 1000 + gz) || []) {
        const t = TILES[i], top = out.tops[i];
        const d = Math.hypot(Math.max(box.min.x - t.x, 0, t.x - box.max.x), Math.max(box.min.z - t.z, 0, t.z - box.max.z));
        if (d < 2.15 + pad && box.max.y > top + 2.1 && box.min.y < top + 7) return true;
        if (d < 1.1 + pad && box.max.y > top + 0.2 && box.min.y < top + 3.1) return true;
      }
    }
    return false;
  }
  // La caja de un adorno, sin contar las hojas sueltas de las copas, que apenas sobresalen
  const _b1 = new THREE.Box3(), cajaDe = (o, b) => { o.updateMatrixWorld(true); b.makeEmpty(); o.traverse((q) => { if (!q.isMesh || q.material.userData.hoja) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.union(_b1.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld)); }); return b; };
  const hitsPlay = (o, pad) => playHit(cajaDe(o, _box), pad);
  const guarded = (fn) => { guard = []; fn(); for (const o of guard) if (hitsPlay(o)) root.remove(o); guard = null; };
  scene.add(out.labels);

  // ---------- agua ----------
  const time = { value: 0 }, sea = seaMap(), aguas = out.aguas = [], lagos = out.lagos = [], uRM = out.uRM = { value: new THREE.Matrix4() }, uRefl = out.uRefl = { value: null };
  function waterMat(modo) {
    const m = new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS(CAL.agua, modo), uniforms: { ...LZ, time, smap: { value: sea.tex }, sbox: { value: sea.box }, uRM, uRefl, uRK: { value: 0 } }, transparent: true }); m.userData.modo = modo; aguas.push(m);   // el agua también tapa los contornos de lo que hay debajo
    m.userData.outlineParameters = { visible: false };
    return m;
  }
  const wLake = waterMat('lago'), wRiver = waterMat('rio');
  {
    const [gm, gt] = marGeo({ x0: sea.box.x, z0: sea.box.y, x1: sea.box.x + 1 / sea.box.z, z1: sea.box.y + 1 / sea.box.w }), top = new THREE.Mesh(gm, waterMat('mar')), tun = new THREE.Mesh(gt, waterMat('tunel'));
    top.renderOrder = tun.renderOrder = 1; top.add(tun);
    scene.add(top);
    out.sea = top;
    for (const l of LAKES) {
      const w = new THREE.Mesh(G.disc, wLake);
      w.rotation.x = -Math.PI / 2; w.scale.set(l.rx * 1.12, l.rz * 1.12, 1); w.position.set(l.x, 0.5, l.z);
      scene.add(w); lagos.push(w);
    }
    for (const all of RIVERS) {
      const pts = all.filter((p) => islandD(p.x, p.z) < 0.935);
      const pos = [], uv = [], idx = [];
      const lev = pts.map((p) => p.l);
      if (volcanoBase(pts[0].x, pts[0].z) > 0.03) {
        // Nacimiento del río: manantial entre rocas
        const p = pts[0], q = pts[4], a0 = Math.atan2(q.z - p.z, q.x - p.x);
        for (let k = 0; k < 7; k++) { const a = a0 + Math.PI + (k - 3) * 0.42, r = 1.7 + (k % 2) * 0.3; add(mesh(G.rock, toon(k % 2 ? '#8d8792' : '#7a7480'), [p.x + Math.cos(a) * r, lev[0] + 0.15, p.z + Math.sin(a) * r], [0.75, 0.7 + (k % 3) * 0.2, 0.7], [k, k * 2, 0])); }
        const w = new THREE.Mesh(G.disc, wLake); w.rotation.x = -Math.PI / 2; w.scale.setScalar(1.75); w.position.set(p.x, lev[0] + 0.02, p.z); scene.add(w);
        // Espuma al pie de la cascada
        const f = pts.findIndex((o) => !o.f), e = pts[f + 1];
        for (let k = 0; k < 9; k++) add(mesh(G.ico1, toon(k % 3 ? '#ffffff' : '#d8f6ff', { outline: false }), [e.x + Math.cos(k * 0.7) * 0.95, lev[f + 1] + 0.05, e.z + Math.sin(k * 0.7) * 0.95], [0.42, 0.24, 0.42]));
        for (const sd of [-1, 1]) { const m = pts[Math.max(0, f - 5)]; add(mesh(G.rock, toon('#7a7480'), [m.x + sd * 0.7, m.l - 1.4, m.z + sd * 1.9], [0.9, 1.5, 0.8], [sd, 1, 0])); }
      }
      pts.forEach((p, i) => {
        const n = pts[Math.min(i + 1, pts.length - 1)], q = pts[Math.max(i - 1, 0)];
        const tx = n.x - q.x, tz = n.z - q.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, w = 1.35;
        for (const s of [-1, 1]) { pos.push(p.x + nx * w * s, lev[i], p.z + nz * w * s); uv.push(i / pts.length, s < 0 ? 0 : 1); }
        if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const r = new THREE.Mesh(geo, wRiver); r.renderOrder = 2;
      scene.add(r);
    }
  }

  // ---------- terreno con colores ----------
  yield;
  {
    const geo = new THREE.PlaneGeometry(200, 150, 272, 204);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), aS = new Uint8Array(pos.count * 4), g0 = new Float32Array(pos.count);
    const c = new THREE.Color(), _k = new THREE.Color(), K = (h) => new THREE.Color(h);
    const cs = {
      sea: K('#86dccf'), deep: K('#3fa4c8'), sand: K('#f6dc9c'), wet: K('#e3c27f'), grass: K('#93dd62'), forest: K('#55b450'), valley: K('#86d65a'), desc: K('#7ccc5e'),
      rock: K('#a07f6a'), rock2: K('#8a6b5c'), dark: K('#4a3a44'), dark2: K('#3c2f39'), crater: K('#2a1e22'), bed: K('#c8b88a'),
      trail: [K('#e8c98a'), K('#a77b4f'), K('#85707a'), K('#b39470'), K('#c9a46e')],
      reef: K('#e6dba6'), reef2: K('#bfd6a0'), cliff: K('#6d95a0'), cliff2: K('#587f90'), dry: K('#c5d96a'), lush: K('#3fa64a'), moss: K('#3f9a48'), edge: K('#8a6a44'),
    };
    const ns = (x, z) => 0.5 + 0.28 * Math.sin(x * 0.23 + Math.sin(z * 0.19) * 1.7) + 0.22 * Math.sin(z * 0.31 - Math.sin(x * 0.27) * 1.3);   // manchas grandes
    const inSub = (x, z) => x > SUB_BOX.x0 && x < SUB_BOX.x1 && z > SUB_BOX.z0 && z < SUB_BOX.z1;
    for (let i = 0; i < pos.count; i++) {
      if (i % 9000 === 8999) yield;
      const x = pos.getX(i), z = pos.getZ(i);
      const m = 1 - islandD(x, z);
      if (m < -0.25 && !inSub(x, z)) { pos.setY(i, -3); col.set([cs.deep.r, cs.deep.g, cs.deep.b], i * 3); aS[i * 4] = 255; continue; }
      let y = ground(x, z);
      if (y < -2.9 && y > -3.04 && inSub(x, z) && subD(x, z)[0] < 22) y = -3.05 - 0.2 * ns(x, z);   // fondo a la vista junto al túnel: no se recorta
      pos.setY(i, y);
      const vh = volcanoBase(x, z);
      const [pd, pb] = m > 0 ? pathD(x, z) : [99, 0];
      if (y < -0.1) {
        c.copy(cs.sea).lerp(cs.deep, smooth(-0.1, -2.6, y));
        // Arrecife: arena clara con praderas de algas, y roca en las paredes
        if (y < -3.05 || (m < 0.05 && inSub(x, z) && subD(x, z)[0] < 20)) {
          const sl = Math.hypot(ground(x + 0.6, z) - y, ground(x, z + 0.6) - y) / 0.6, k = smooth(20, 12, subD(x, z)[0]);
          c.lerp(cs.reef, k * 0.9).lerp(cs.reef2, k * smooth(0.55, 0.8, ns(x * 1.6, z * 1.6)) * 0.7);
          c.lerp(Math.sin(y * 2.2 + x * 0.3) > 0 ? cs.cliff : cs.cliff2, smooth(0.45, 0.95, sl) * 0.85);
        }
      }
      else if (m < 0.1) c.copy(m < 0.085 ? cs.wet : cs.sand);
      else {
        // Mezcla suave entre zonas, con manchas de hierba seca y frondosa y el borde de la playa irregular
        const w = biomeW(x, z), nz = ns(x, z), sandy = smooth(0.27, 0.2, m + (nz - 0.5) * 0.09);
        const base = [cs.grass, cs.forest, cs.grass, cs.desc, cs.valley];
        c.setRGB(0, 0, 0);
        for (let b = 0; b < 5; b++) { _k.copy(base[b]); if (b === 0) _k.lerp(cs.sand, sandy); c.r += _k.r * w[b]; c.g += _k.g * w[b]; c.b += _k.b * w[b]; }
        const green = 1 - sandy * w[0];
        c.lerp(cs.dry, 0.34 * green * (1 - w[1]) * smooth(0.6, 0.85, nz)).lerp(cs.lush, 0.4 * green * smooth(0.42, 0.18, nz));
        if (m < 0.13) c.lerp(cs.sand, smooth(0.13, 0.1, m + (nz - 0.5) * 0.02));
        if (vh > 0.2) {
          // Estratos de roca: cada terraza alterna dos tonos
          const band = Math.floor((y + 0.6) / 1.3) % 2 === 0;
          c.lerp(band ? cs.rock : cs.rock2, smooth(0.2, 1.4, vh)).lerp(band ? cs.dark : cs.dark2, smooth(4, 12, vh));
        }
        if (Math.hypot(x - C.x, z - C.z) < CR + 0.4) c.copy(cs.crater);
        c.multiplyScalar(0.95 + 0.05 * Math.sin(x * 1.3 + z * 0.7) * Math.sin(z * 1.1 - x * 0.4));
        const pe = pd + 0.35 * Math.sin(x * 1.9 + z * 1.3) * Math.sin(z * 2.3 - x * 0.8);
        if (pe < 2.7) c.lerp(cs.edge, 0.3 * smooth(2.7, 2.1, pe) * (pb === 0 ? 0.4 : 1));
        if (pe < 2.2) c.lerp(cs.trail[pb], 0.9 * smooth(2.2, 1.5, pe));
      }
      if (riverD(x, z) < 1.9 || LAKES.some((l) => lakeE(l, x, z) < 1.1)) c.copy(cs.bed);
      // Lo que cambia despacio ya va puesto en cada punto: cuánta hierba y cuánta roca hay, las manchas grandes de la hierba y la arena mojada de la orilla
      const verde = suave(0.02, 0.2, (g0[i] = c.g - c.r)), n1 = leeRuido(x, z, 0.017), n2 = leeRuido(x, z, 0.017, 1), ma = suave(0.3, 0.7, n1) * 1, moja = y > -0.6 ? (1 - suave(0.25, 0.85, y)) * (1 - verde) : 0;
      aS[i * 4] = verde * 255; aS[i * 4 + 1] = 255 * (1 - suave(0, 0.05, c.g - c.r)) * suave(1.5, 3.5, y) * (1 - suave(0.2, 0.42, c.g)); aS[i * 4 + 2] = n1 * 255; aS[i * 4 + 3] = n2 * 255;
      if (y > -0.6) { c.r *= (1 + verde * (0.8 + 0.36 * ma - 1)) * (1 - 0.3 * moja); c.g *= (1 + verde * (0.95 + 0.13 * ma - 1)) * (1 - 0.34 * moja); c.b *= (1 + verde * (0.92 - 0.06 * ma - 1)) * (1 - 0.34 * moja); }
      col.set([c.r, c.g, c.b], i * 3);
    }
    out.colorEn = (x, z) => { const i = Math.round((x + 100) / 200 * 272), j = Math.round((z + 75) / 150 * 204); if (i < 0 || j < 0 || i > 272 || j > 204) return null; const o = (j * 273 + i) * 3; return [col[o], col[o + 1], col[o + 2], g0[j * 273 + i]]; };   // (el cuarto: lo verde que es)
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aS', new THREE.BufferAttribute(aS, 4, true));
    geo.computeVertexNormals();
    const tm = groundMat(grad, time);
    out.tris = 0;
    for (const g of splitGrid(geo, 272, 204, 4, 3, (a, b, c2, d) => a === -3 && b === -3 && c2 === -3 && d === -3)) {
      const t = new THREE.Mesh(g, tm);
      t.matrixAutoUpdate = false; t.layers.enable(3); g.computeBoundingBox(); if (LAKES.some((l) => g.boundingBox.distanceToPoint(V3(l.x, 0.5, l.z)) < 24)) t.layers.enable(5);   // capa 3: da sombra · capa 5: se refleja en los lagos
      scene.add(t);
      out.tris += g.index.count / 3;
    }
    geo.dispose();
  }

  // ---------- casillas ----------
  yield;
  const R = TILE_R;
  // Los dibujos de las casillas van todos en una lámina (LC columnas de cuadros de 256) y se dibujan de una vez: aI dice qué cuadro le toca a cada casilla. Miran siempre a la cámara (uAz)
  const uAz = { value: 0 }, LC = 5, laminaT = [], lamina = document.createElement('canvas'), laminaX = new THREE.CanvasTexture(lamina); laminaX.colorSpace = THREE.SRGBColorSpace; laminaX.anisotropy = 4;
  const cuadro = (t) => { let k = laminaT.indexOf(t); if (k < 0) { k = laminaT.push(t) - 1; pintaCuadro(k); } return k; };
  function pintaCuadro(k) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; drawIcon(cv.getContext('2d'), laminaT[k], true); const x = lamina.getContext('2d'), a = (k % LC) * 256, b = Math.floor(k / LC) * 256; x.clearRect(a, b, 256, 256); x.drawImage(cv, a, b); laminaX.needsUpdate = true; }
  const playa = new THREE.Group(), suelo = new THREE.Group(); scene.add(playa);   // playa: lo que se esconde con la marea alta; suelo: sus piezas sueltas hasta que se funden en una
  const addP = (o) => { suelo.add(o); if (guard) guard.push(o); return o; };
  yield;
  const plates = buildTiles({ scene, add, addP, playa, mesh, toon, G, R, grad, out });
  TILES.forEach((t, i) => { iconPos.push([t.x, out.tops[i] + 0.066, t.z, t.tide !== undefined]); iconType.push(t.t); plates.color(i, TYPE[t.t].c); });
  { const tipos = [...new Set([...Object.keys(TYPE), ...iconType])]; lamina.width = LC * 256; lamina.height = Math.ceil(tipos.length / LC) * 256; laminaT.push(...tipos); tipos.forEach((_, k) => pintaCuadro(k)); }
  const iconM = new THREE.MeshToonMaterial({ map: laminaX, gradientMap: grad, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); iconM.userData.outlineParameters = { visible: false };
  const lamF = Math.ceil(laminaT.length / LC); iconM.onBeforeCompile = (h) => { enciende(h, { vd: 'uniform float uAz; attribute float aI;\n', v: (v) => v.replace('#include <begin_vertex>', '#include <begin_vertex>\n { float c = cos(uAz), s = sin(uAz); transformed.xy = vec2(c * transformed.x - s * transformed.y, s * transformed.x + c * transformed.y); }').replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = vec2((mod(aI, ${LC}.0) + uv.x) / ${LC}.0, 1.0 - (floor(aI / ${LC}.0) + 1.0 - uv.y) / ${lamF}.0);`) }); h.uniforms.uAz = uAz; };
  const iconG = G.disc.clone(), iconI = new THREE.InstancedBufferAttribute(new Float32Array(iconType.map((t) => cuadro(t))), 1), iconos = new THREE.InstancedMesh(iconG, iconM, iconType.length); iconG.setAttribute('aI', iconI); iconos.frustumCulled = false; iconos.renderOrder = 1; scene.add(iconos);
  const _im = new THREE.Matrix4(), _iq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), _ip = V3(0, 0, 0), _is = V3(R * 0.64, R * 0.64, R * 0.64), _iv = V3(0, 0, 0);
  const ponIcono = (i) => { const q = iconPos[i], w = q[3] ? !(out.tide && out.tide.on) : q[5]; iconos.setMatrixAt(i, _im.compose(_ip.set(q[0], q[1] + (q[3] ? (out.tide && out.tide.dy) || 0 : q[4] || 0), q[2]), _iq, _iv.copy(_is).multiplyScalar(w ? 0 : (q[6] ?? 1) * (q[7] ?? 1)))); iconos.instanceMatrix.needsUpdate = true; };
  iconType.forEach((_, i) => ponIcono(i));
  // Cambia el dibujo de una casilla (el Botín se coloca en una casilla distinta en cada partida)
  out.setIcon = (i, t) => { if (iconType[i] === undefined || iconType[i] === t) return; iconType[i] = t; iconI.setX(i, cuadro(t)); iconI.needsUpdate = true; plates.color(i, TYPE[t].c); };
  // Qué dibujo tiene ahora una casilla o, con s, a qué tamaño se ve (el terremoto las hace saltar)
  out.icono = (i, s) => { if (s === undefined) return iconType[i]; iconPos[i][7] = s; ponIcono(i); };
  // Camino flotante de la marea alta y charcos de lava que hay siempre en el volcán
  yield;
  out.tide = buildTide({ scene, mesh, toon, glow, G, R, out, time, bakeOne: (r) => { const ms = []; bake(r, { add: (m) => ms.push(m) }, (m) => vcOf(m)); return ms; }, plates });
  out.setTide = (k) => {
    if (k === out.tide.k) return; out.tide.set(k);
    // El dibujo de una casilla de la playa solo se ve cuando ella ya está fuera del agua: así no asoma suelto entre las olas
    for (const i of hondas) iconPos[i][6] = k > 0 ? Math.max(0, Math.min(1, (iconPos[i][1] + (iconPos[i][4] || 0) - nivel[i] - out.tide.dy - 0.1) / 0.2)) : 1;
    TILES.forEach((t, i) => { if (t.tide !== undefined || flooded(i)) ponIcono(i); });
  };
  // Casillas de la playa y el muelle: con la marea alta se hunden en la arena para no mezclarse con las tablas (k: 1 a la vista, 0 escondidas)
  const hondas = TILES.map((_, i) => i).filter((i) => flooded(i)), nivel = TILES.map((t) => tideL(t.x, t.z)); let playaK = 1;   // nivel: hasta dónde llega el agua en cada una
  out.setBeach = (k) => {
    if (k === playaK) return; playaK = k;
    const dy = -0.7 * (1 - k), on = k > 0.01;
    playa.position.y = dy; playa.visible = on;
    for (const i of hondas) { iconPos[i][4] = dy; iconPos[i][5] = !on; plates.place(i, dy, on); }
    plates.flush();
    for (const i of hondas) ponIcono(i);
  };
  const fixedLava = new LavaPools(scene, TILES.filter((t) => t.t === 'V').map((t) => ({ x: t.x, y: out.tops[t.id], z: t.z })), time, grad);
  fixedLava.list.forEach((_, i) => fixedLava.show(i, 1));
  out.lavaPools = (ids) => new LavaPools(scene, ids.map((i) => ({ x: TILES[i].x, y: out.tops[i], z: TILES[i].z })), time, grad);
  // Puntos entre casillas (o tablones en el muelle)
  const chevGeo = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.24); sh.lineTo(0.27, -0.05); sh.lineTo(0.27, -0.22); sh.lineTo(0, 0.07); sh.lineTo(-0.27, -0.22); sh.lineTo(-0.27, -0.05); sh.closePath();
    return new THREE.ShapeGeometry(sh);
  })();
  for (const [i, j] of EDGES) {
    const a = TILES[i], b = TILES[j], d = Math.hypot(b.x - a.x, b.z - a.z);
    if (a.pier || b.pier) continue;   // el muelle es un tablado de una pieza (más abajo)
    // Flechas en el suelo que marcan el sentido de la marcha
    const fs = d > 4.2 ? [0.36, 0.64] : [0.5], ry = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI;
    for (const f of fs) {
      const px = a.x + (b.x - a.x) * f, pz = a.z + (b.z - a.z) * f, ux = (b.x - a.x) / d * 0.3, uz = (b.z - a.z) / d * 0.3;
      const deck = a.sub !== undefined || b.sub !== undefined;
      const gh = deck ? (u) => { const q = f + u * 0.3 / d; return a.y + (b.y - a.y) * Math.max(0, Math.min(1, (q - 0.36) / 0.28)) + 0.04; } : (u) => Math.max(ground(px + ux * u, pz + uz * u), 0.3);
      const y0 = gh(-1), y1 = gh(1), y = gh(0);
      const g = new THREE.Group(); g.position.set(px, Math.max(y, (y0 + y1) / 2) + (deck ? (Math.abs(b.y - a.y) > 0.2 ? 0.3 : 0.07) : 0.11), pz); g.rotation.order = 'YXZ'; g.rotation.y = ry; g.rotation.x = -Math.atan2(y1 - y0, 0.6);
      g.add(mesh(chevGeo, toon('#1d1b3a', { outline: false }), [0, 0, 0], 1.28, [-Math.PI / 2, 0, 0]));
      g.add(mesh(chevGeo, toon('#ffffff', { outline: false }), [0, 0.02, 0], 1, [-Math.PI / 2, 0, 0]));
      (flooded(i) || flooded(j) ? addP : add)(g);
    }
  }

  // ---------- decorado ----------
  yield;
  function grp(x, z, ry = rr(0, 6.28), s = 1) { const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = ry; g.scale.setScalar(s); return add(g); }
  const frondMats = ['#3fbf5a', '#35ad50', '#4ccc63'].map((c) => toon(c, { side: THREE.DoubleSide }));
  function palm(x, z, s = rr(0.85, 1.2)) {
    const g = grp(x, z, rr(0, 6.28), s), bend = rr(0.5, 1.6), H = rr(3.6, 4.6);
    const curve = new THREE.QuadraticBezierCurve3(V3(0, 0, 0), V3(bend * 0.15, H * 0.55, 0), V3(bend, H, 0));
    const N = 6;
    for (let i = 0; i < N; i++) g.add(limb(curve.getPoint(i / N), curve.getPoint((i + 1) / N), 0.27 - i * 0.016, toon(i % 2 ? '#b38150' : '#9c6a3a')));
    const tp = curve.getPoint(1);
    for (let k = 0; k < 8; k++) { const f = new THREE.Mesh(G.frond, frondMats[k % 3]); f.position.copy(tp); f.rotation.set(0, k / 8 * Math.PI * 2 + rr(-0.2, 0.2), rr(-0.15, 0.3)); g.add(f); }
    for (let k = 0; k < 3; k++) g.add(mesh(G.sph, toon('#7a4a24'), [tp.x + Math.cos(k * 2.1) * 0.28, tp.y - 0.25, Math.sin(k * 2.1) * 0.28], 0.19));
  }
  // Una copa: la masa de siempre, algo más pequeña y oscura, con sus hojas recortadas por encima
  function copa(g, col, p, r, dib = 0, sem = 1) { g.add(mesh(G.ico1, toon(tono(col, 0.9)), p, r * 0.93, [rr(0, 3), rr(0, 3), 0])); g.add(mesh(bolaHojas(r > 0.85 ? 34 : r > 0.6 ? 24 : 15, dib, r > 0.6 ? 0.66 : 0.8, sem), hojaM(col), p, r * 0.97, [0, rr(0, 6.28), 0])); }
  function pine(x, z, s = rr(0.8, 1.35)) {
    const g = grp(x, z, rr(0, 6), s), v = rr(0.92, 1.1);
    g.add(mesh(G.cyl6, toon('#6e4226'), [0, 0.45, 0], [0.2, 0.9, 0.2]));
    const greens = ['#24804a', '#2d9454', '#36a85e', '#41b968'];
    for (let k = 0; k < 4; k++) { const e = [1.3 - k * 0.27, 1.35, 1.3 - k * 0.27]; g.add(mesh(G.cone7, toon(greens[k]), [0, 1.2 + k * 0.72, 0], e, [0, k * 0.4, 0])); g.add(mesh(flecoPino(k > 2 ? 7 : 9, k + 1), hojaM(tono(greens[k], v * 1.06)), [0, 1.2 + k * 0.72, 0], e, [0, k, 0])); }
  }
  function roundTree(x, z, s = rr(0.85, 1.3), cols = ['#4fc760', '#3fae55']) {
    const g = grp(x, z, rr(0, 6), s), v = rr(0.93, 1.08), d = rr(-0.02, 0.02), f = cols.map((q) => tono(q, v, d)), dib = pickR([0, 0, 1, 2]);
    g.add(limb(V3(0, 0, 0), V3(0.1, 1.5, 0), 0.24, toon('#8a5a32')));
    g.add(limb(V3(0.05, 1.0, 0), V3(0.6, 1.7, 0.2), 0.1, toon('#8a5a32')));
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; g.add(limb(V3(Math.cos(a) * 0.42, -0.08, Math.sin(a) * 0.42), V3(Math.cos(a) * 0.08, 0.42, Math.sin(a) * 0.08), 0.1, toon('#7d5230'))); }   // raíces
    const blobs = [[0, 2.2, 0, 1.05], [0.7, 1.9, 0.3, 0.7], [-0.6, 1.85, -0.2, 0.75], [0.1, 2.75, 0.1, 0.65]];
    blobs.forEach(([bx, by, bz, bs], i) => copa(g, f[i % 2], [bx, by, bz], bs, dib, i + 1));
    if (rnd() < 0.25) for (let k = 0; k < 4; k++) g.add(mesh(G.sph, toon('#ff5a5f'), [Math.cos(k * 1.6) * 1.08, 2.0 + (k % 2) * 0.4, Math.sin(k * 1.6) * 1.08], 0.13));
  }
  // Árbol grande que se ramifica de verdad: hay pocos y cada uno es distinto
  function granArbol(x, z, sem, s = 1.5, cols = ['#46b858', '#37a04e'], dib = 0, tronco = '#7d5230') {
    const g = grp(x, z, rr(0, 6), s), { ramas, copas } = arbolFractal(sem, { alto: 1.7, grosor: 0.34, niveles: 3, copa: 0.92 });
    for (const [a, b, r] of ramas) g.add(limb(a, b, r, toon(tronco)));
    for (let k = 0; k < 5; k++) { const a = k * 1.26 + sem; g.add(limb(V3(Math.cos(a) * 0.72, -0.12, Math.sin(a) * 0.72), V3(Math.cos(a) * 0.12, 0.55, Math.sin(a) * 0.12), 0.13, toon(tronco))); }
    copas.forEach(([u, v, w, r], i) => copa(g, tono(cols[i % 2], 0.94 + (i % 4) * 0.045), [u, v, w], r, dib, 1 + i % 4)); return g;
  }
  function bush(x, z, cols = ['#4cc35b', '#3eae50'], flowers = rnd() < 0.35) {
    const g = grp(x, z, rr(0, 6), rr(0.55, 1)), v = rr(0.92, 1.1), dib = pickR([0, 1, 2]);
    for (let k = 0; k < 3; k++) copa(g, tono(cols[k % 2], v), [Math.cos(k * 2.1) * 0.4, 0.38 + (k === 1 ? 0.12 : 0), Math.sin(k * 2.1) * 0.4], 0.55, dib, k + 1);
    if (flowers) for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.4, r = 0.55 + (k % 3) * 0.12; g.add(mesh(G.sph, toon(pickR(['#ff6fa3', '#ffd23f', '#ffffff']), { outline: false }), [Math.cos(a) * r, 0.72 + (k % 2) * 0.2, Math.sin(a) * r], 0.11)); }
  }
  function flowerPatch(x, z) { const l = pickR([['#ff6fa3', '#ffb3d0'], ['#ffd23f', '#ffffff'], ['#ffffff', '#b07cff'], ['#ff8a3d', '#ffd23f'], ['#7fb4ff', '#ffffff']]); for (let k = 0; k < 9; k++) (out.flores ||= []).push([x + rr(-1.1, 1.1), z + rr(-1.1, 1.1), l[k % 3 ? 0 : 1]]); }
  function fern(x, z) {
    const g = grp(x, z, rr(0, 6), rr(0.35, 0.55));
    for (let k = 0; k < 6; k++) { const f = new THREE.Mesh(G.frond, frondMats[1]); f.position.y = 0.6; f.rotation.set(0, k / 6 * Math.PI * 2, 0.5); g.add(f); }
  }
  function rock(x, z, s = rr(0.4, 1.1), col = '#9aa0aa', moss = false) {
    const g = grp(x, z, rr(0, 6), s);
    g.add(mesh(G.rock, toon(col, { flatShading: true }), [0, 0.3, 0], [1, rr(0.55, 0.9), 1]));
    if (moss) g.add(mesh(G.half, toon('#5fb84a'), [0, 0.68, 0], [0.75, 0.22, 0.7]));
  }
  function spire(x, z, s = rr(1.4, 2.8)) {
    const g = grp(x, z, rr(0, 6), 1), col = pickR(['#4f424b', '#5d4d52', '#3e343b']);
    g.add(mesh(G.cone4, toon(col, { flatShading: true }), [0, s * 0.45, 0], [s * 0.42, s * 1.2, s * 0.42], [rr(-0.12, 0.12), rr(0, 3), rr(-0.12, 0.12)]));
    g.add(mesh(G.cone4, toon(col, { flatShading: true }), [s * 0.4, s * 0.22, 0.1], [s * 0.26, s * 0.6, s * 0.26], [0.1, rr(0, 3), -0.2]));
    g.add(mesh(G.rock, toon('#6a5a5e', { flatShading: true }), [-s * 0.3, 0.1, -0.2], s * 0.3));
  }
  function mushroom(x, z, s = rr(0.6, 1.3)) {
    const g = grp(x, z, 0, s);
    g.add(mesh(G.cyl6, toon('#fff4e0'), [0, 0.3, 0], [0.13, 0.6, 0.13]));
    g.add(mesh(G.half, toon('#ff4d5e'), [0, 0.55, 0], [0.45, 0.35, 0.45]));
    for (let k = 0; k < 4; k++) { const a = k * 1.7; g.add(mesh(G.ico, toon('#ffffff', { outline: false }), [Math.cos(a) * 0.28, 0.8, Math.sin(a) * 0.28], 0.07)); }
  }
  function log(x, z) { const g = grp(x, z); g.add(mesh(G.cyl8, toon('#8a5a32'), [0, 0.28, 0], [0.28, 1.8, 0.28], [0, 0, Math.PI / 2])); g.add(mesh(G.half, toon('#5fb84a'), [-0.2, 0.5, 0], [0.5, 0.15, 0.3])); }
  function umbrella(x, z) {
    const g = grp(x, z), col = pickR(['#ff3d7f', '#ffd23f', '#3f8cff', '#ff8a1f']);
    g.add(mesh(G.cyl6, toon('#ffffff'), [0, 1.1, 0], [0.05, 2.2, 0.05], [0, 0, 0.15]));
    g.add(mesh(G.cone, toon(col), [0.17, 2.25, 0], [1.3, 0.5, 1.3], [0, 0, 0.15]));
    g.add(mesh(G.box, toon(pickR(['#ffffff', '#9b5cff', '#2fcf76', '#ff6fa3'])), [0.9, 0.04, 0.6], [0.8, 0.05, 1.6]));
  }
  function beachStuff(x, z) {
    const g = grp(x, z), p = rnd();
    if (p < 0.3) g.add(mesh(G.cone, toon('#ffb3c7'), [0, 0.12, 0], [0.22, 0.3, 0.22], [Math.PI / 2, 0, 0]));
    else if (p < 0.6) for (let k = 0; k < 5; k++) g.add(mesh(G.box, toon('#ff8a3d'), [Math.cos(k * 1.256) * 0.17, 0.05, Math.sin(k * 1.256) * 0.17], [0.34, 0.08, 0.12], [0, -k * 1.256, 0]));
    else if (p < 0.8) { g.add(mesh(G.sph, toon('#ffffff'), [0, 0.35, 0], 0.35)); g.add(mesh(G.sph, toon('#ff3d7f'), [0, 0.35, 0], [0.36, 0.36, 0.12])); }
    else { g.add(mesh(G.cyl, toon('#f2d08a'), [0, 0.3, 0], [0.7, 0.6, 0.7])); g.add(mesh(G.cyl, toon('#f2d08a'), [0, 0.8, 0], [0.4, 0.5, 0.4])); g.add(mesh(G.cone4, toon('#f2d08a'), [0, 1.25, 0], [0.3, 0.45, 0.3])); g.add(mesh(G.box, toon('#ff3d7f'), [0.12, 1.65, 0], [0.25, 0.15, 0.02])); }
  }
  function driftwood(x, z) { const g = grp(x, z); g.add(mesh(G.cyl6, toon('#c9a77f'), [0, 0.15, 0], [0.15, 2, 0.15], [0, 0, Math.PI / 2])); }
  function deadTree(x, z) {
    const g = grp(x, z, rr(0, 6), rr(0.8, 1.3)), c = toon('#3a2e2e');
    g.add(limb(V3(0, 0, 0), V3(0.1, 1.8, 0), 0.15, c));
    g.add(limb(V3(0.05, 1.1, 0), V3(0.55, 1.7, 0.1), 0.07, c));
    g.add(limb(V3(0.08, 1.4, 0), V3(-0.4, 2.0, -0.1), 0.06, c));
  }
  const steamM = toon('#efeaf2', { transparent: true, opacity: 0.85 });
  function steam(x, z) { const g = grp(x, z); g.add(mesh(G.rock, toon('#4a3e44', { flatShading: true }), [0, 0.15, 0], [0.55, 0.3, 0.55])); for (let k = 0; k < 3; k++) g.add(mesh(G.ico1, steamM, [rr(-0.2, 0.2), 0.8 + k * 0.7, rr(-0.2, 0.2)], 0.32 + k * 0.14)); }
  function crystals(x, z, s = 1) {
    const g = grp(x, z, rr(0, 6), s);
    for (let k = 0; k < 6; k++) g.add(mesh(G.cone4, toon(k % 2 ? '#c38cff' : '#8fe6ff', { emissive: k % 2 ? '#4a2288' : '#185f7a' }), [rr(-0.6, 0.6), 0.5, rr(-0.6, 0.6)], [0.24, rr(0.9, 1.8), 0.24], [rr(-0.3, 0.3), 0, rr(-0.3, 0.3)]));
  }
  function lavaPool(x, z) { const y = ground(x, z); add(mesh(G.disc, glow('#ff7a1f'), [x, y + 0.08, z], [rr(0.6, 1.2), rr(0.5, 0.9), 1], [-Math.PI / 2, 0, rr(0, 3)])); rock(x + 1, z + 0.3, 0.4, '#2e262c'); }
  function reeds(x, z) { const y = ground(x, z); for (let k = 0; k < 5; k++) { const px = x + rr(-0.5, 0.5), pz = z + rr(-0.5, 0.5), h = rr(0.8, 1.4); add(mesh(G.cone4, toon('#4f9a3f', { outline: false }), [px, y + h / 2, pz], [0.05, h, 0.05])); if (k % 2) add(mesh(G.cyl6, toon('#7a4a24', { outline: false }), [px, y + h * 0.9, pz], [0.07, 0.25, 0.07])); } }
  function fence(x, z, ry) { const g = grp(x, z, ry); for (const sx of [-1, 0, 1]) g.add(mesh(G.box, toon('#c08a52'), [sx, 0.4, 0], [0.12, 0.8, 0.12])); for (const sy of [0.3, 0.6]) g.add(mesh(G.box, toon('#d59d62'), [0, sy, 0], [2.2, 0.1, 0.06])); }
  function signpost(t, a, b, prev) {
    // Busca la dirección más alejada de los tres caminos que salen del cruce
    const dirs = [a, b, prev].map((q) => Math.atan2(q.x - t.x, q.z - t.z));
    let best = 0, bestD = -1;
    for (let k = 0; k < 72; k++) {
      const ang = k / 72 * Math.PI * 2, d = Math.min(...dirs.map((q) => Math.abs(Math.atan2(Math.sin(ang - q), Math.cos(ang - q)))));
      if (d > bestD) { bestD = d; best = ang; }
    }
    const g = grp(t.x + Math.sin(best) * 2.4, t.z + Math.cos(best) * 2.4, 0); (out.postes ||= []).push(g.position);
    g.add(mesh(G.cyl6, toon('#8a5a32'), [0, 1.0, 0], [0.09, 2, 0.09]));
    for (const [tt, y] of [[a, 1.65], [b, 1.15]]) {
      const ang = Math.atan2(tt.x - t.x, tt.z - t.z), h = new THREE.Group(); h.position.y = y; h.rotation.y = ang - Math.PI / 2;
      h.add(mesh(G.box, toon('#e3b77c'), [0.4, 0, 0], [0.8, 0.3, 0.08]));
      h.add(mesh(G.cone4, toon('#e3b77c'), [0.92, 0, 0], [0.2, 0.26, 0.06], [0, 0, -Math.PI / 2]));
      g.add(h);
    }
  }
  const signs = [];
  function sign(text, bg, w, x, y, z) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const draw = () => {
      const c = cv.getContext('2d');
      c.clearRect(0, 0, 512, 128);
      c.fillStyle = bg; c.strokeStyle = '#1d1b3a'; c.lineWidth = 10;
      c.beginPath(); c.roundRect(6, 6, 500, 116, 30); c.fill(); c.stroke();
      c.font = `${text.length > 13 ? 56 : 72}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1d1b3a'; c.fillText(text, 256, 70);
    };
    draw();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(w, w / 4, 1); sp.position.set(x, y, z);
    out.labels.add(sp);
    signs.push({ draw, tex });
  }

  // Tiendas
  const SHOP = ['Chiringuito', 'Cabaña', 'Ermitaño', 'Puesto'];
  yield;
  for (const t of TILES.filter((q) => q.t === 'T' && q.sub === undefined)) {
    const len = Math.hypot(t.x, t.z) || 1;
    let x = t.x - (t.x / len) * 4.4, z = t.z - (t.z / len) * 4.4;
    const g = grp(x, z, Math.atan2(t.x - x, t.z - z));
    let hy = 3.9;
    if (t.b === 0) {
      // Chiringuito de cañas: barra, techo de palma en capas, bombillas, tabla de surf y cocos
      for (let k = 0; k < 9; k++) g.add(mesh(G.cyl8, toon(k % 2 ? '#c98b4f' : '#dba163'), [-1.2 + k * 0.3, 0.58, 0.82], [0.16, 1.16, 0.16]));
      g.add(mesh(G.box, toon('#b87a43'), [0, 0.6, -0.1], [2.5, 1.15, 1.5])); g.add(mesh(G.box, toon('#fff4dc'), [0, 1.24, 0.9], [2.9, 0.13, 0.6]));
      for (const sx of [-1.25, 1.25]) for (const sz of [-0.8, 0.8]) g.add(mesh(G.cyl6, toon('#8a5a32'), [sx, 1.35, sz], [0.09, 2.7, 0.09]));
      for (let k = 0; k < 3; k++) g.add(mesh(G.cone, toon(['#d9a441', '#ecc05a', '#f7d77c'][k]), [0, 2.65 + k * 0.42, 0], [2.35 - k * 0.55, 0.85, 1.95 - k * 0.45]));
      for (let k = 0; k < 7; k++) g.add(mesh(G.bead, glow(['#ff6fa3', '#ffe14d', '#8fe6ff'][k % 3]), [-1.35 + k * 0.45, 2.2 - Math.sin(k / 6 * Math.PI) * 0.18, 1.02], 0.09));
      for (const sx of [-0.8, 0.8]) { g.add(mesh(G.cyl, toon('#ffffff'), [sx, 0.38, 1.65], [0.1, 0.76, 0.1])); g.add(mesh(G.cyl, toon('#ff7f6e'), [sx, 0.76, 1.65], [0.3, 0.12, 0.3])); }
      g.add(mesh(G.sph, toon('#ff5a8a'), [1.75, 1.15, 0.2], [0.34, 1.25, 0.1], [-0.12, 0.2, -0.12])); g.add(mesh(G.sph, toon('#ffffff'), [1.76, 1.15, 0.24], [0.1, 1.15, 0.1], [-0.12, 0.2, -0.12]));
      for (const [sx, c] of [[-0.7, '#7a4a24'], [-0.45, '#7a4a24'], [0.4, '#ff8a1f'], [0.65, '#ffd23f']]) g.add(mesh(G.sph, toon(c), [sx, 1.42, 0.95], 0.14));
      hy = 4.5;
    } else if (t.b === 1) {
      // Cabaña de troncos: tejado a dos aguas con tejas, porche, ventanas con luz, chimenea y leña
      for (let k = 0; k < 6; k++) { for (const sz of [-1, 1]) g.add(mesh(G.cyl8, toon(k % 2 ? '#a8743f' : '#94622f'), [0, 0.18 + k * 0.29, sz], [0.16, 2.9, 0.16], [0, 0, Math.PI / 2])); for (const sx of [-1.25, 1.25]) g.add(mesh(G.cyl8, toon(k % 2 ? '#94622f' : '#a8743f'), [sx, 0.32 + k * 0.28, 0], [0.15, 2.3, 0.15], [Math.PI / 2, 0, 0])); }
      g.add(mesh(G.box, toon('#6e4226'), [0, 0.9, 0], [2.4, 1.7, 1.9]));
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) g.add(mesh(G.box, toon(k % 2 ? '#d2453a' : '#b8352c'), [0, 1.95 + k * 0.31, s * (1.36 - k * 0.38)], [3.3, 0.12, 0.62], [s * 0.72, 0, 0]));
      g.add(mesh(G.box, toon('#8f2a24'), [0, 3.2, 0], [3.4, 0.16, 0.26])); for (const sx of [-1.2, 1.2]) g.add(mesh(new THREE.CylinderGeometry(0.02, 1.2, 1.15, 3, 1), toon('#a8743f'), [sx, 2.32, 0], [0.12, 1, 1], [0, Math.PI / 2, 0]));
      g.add(mesh(G.box, toon('#4a2d18'), [0, 0.68, 1.12], [0.75, 1.3, 0.1])); g.add(mesh(G.bead, toon('#ffd23f'), [0.24, 0.66, 1.2], 0.06));
      for (const sx of [-0.85, 0.85]) { g.add(mesh(G.box, toon('#f7f0e0'), [sx, 1.02, 1.12], [0.6, 0.6, 0.1])); g.add(mesh(G.box, glow('#ffe08a'), [sx, 1.02, 1.17], [0.46, 0.46, 0.04])); g.add(mesh(G.box, toon('#f7f0e0'), [sx, 1.02, 1.2], [0.06, 0.5, 0.04])); g.add(mesh(G.box, toon('#5fb84a'), [sx, 0.66, 1.24], [0.62, 0.16, 0.2])); g.add(mesh(G.bead, toon('#ff6fa3'), [sx - 0.15, 0.78, 1.26], 0.09)); g.add(mesh(G.bead, toon('#ffd23f'), [sx + 0.14, 0.78, 1.26], 0.09)); }
      g.add(mesh(G.box, toon('#9aa0aa'), [0.95, 3.0, -0.6], [0.5, 1.5, 0.5])); g.add(mesh(G.box, toon('#7f858f'), [0.95, 3.75, -0.6], [0.62, 0.16, 0.62]));
      for (let k = 0; k < 5; k++) g.add(mesh(G.cyl8, toon(k % 2 ? '#c08a52' : '#a8743f'), [-1.75, 0.16 + (k > 2 ? 0.28 : 0), -0.5 + (k % 3) * 0.32 + (k > 2 ? 0.16 : 0)], [0.15, 0.8, 0.15], [0, 0, Math.PI / 2]));
      hy = 4.3;
    } else if (t.b === 2) {
      // Tienda del ermitaño: tela a gajos, borde con flecos, faroles y pociones
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(1.7, 2.5, 3, 1, false, a, Math.PI / 5), toon(k % 2 ? '#c76bdb' : '#ffd9f4', { side: THREE.DoubleSide }), [0, 1.25, 0])); g.add(mesh(G.bead, toon('#ffd23f'), [Math.sin(a) * 1.7, 0.1, Math.cos(a) * 1.7], 0.12)); }
      g.add(mesh(G.cone, toon('#2a1e22', { outline: false }), [0, 0.62, 1.02], [0.5, 1.25, 0.2], [-0.5, 0, 0])); g.add(mesh(G.sph, toon('#ffd23f'), [0, 2.6, 0], 0.2));
      for (const sx of [-1.5, 1.5]) { g.add(mesh(G.cyl6, toon('#6e4226'), [sx, 0.8, 1.2], [0.06, 1.6, 0.06])); g.add(mesh(G.ico, glow('#ffb13d'), [sx, 1.65, 1.2], 0.2)); }
      for (const [sx, c] of [[-0.35, '#2fcf76'], [0, '#ff4d5e'], [0.35, '#3f8cff']]) { g.add(mesh(G.sph, toon(c), [sx + 1.5, 0.2, 0.7], 0.17)); g.add(mesh(G.cyl6, toon('#f7f0e0'), [sx + 1.5, 0.42, 0.7], [0.06, 0.18, 0.06])); }
      hy = 3.7;
    } else {
      // Puesto de mercado: toldo a rayas con ondas, cajas de fruta y ruedas
      g.add(mesh(G.box, toon('#e2b777'), [0, 0.72, 0], [2.4, 0.75, 1.3])); g.add(mesh(G.box, toon('#c98b4f'), [0, 1.12, 0.05], [2.6, 0.12, 1.5]));
      for (const sx of [-1.15, 1.15]) for (const sz of [-0.6, 0.65]) g.add(mesh(G.cyl6, toon('#8a5a32'), [sx, 1.5, sz], [0.07, 1.9, 0.07]));
      for (let k = 0; k < 7; k++) { const c = k % 2 ? '#ffffff' : '#2fcf76', x0 = -1.2 + k * 0.4; g.add(mesh(G.box, toon(c), [x0, 2.45, 0.12], [0.4, 0.1, 2], [0.24, 0, 0])); g.add(mesh(G.cyl8, toon(c), [x0, 2.2, 1.08], [0.2, 0.1, 0.2], [Math.PI / 2, 0, 0])); }
      for (const [sx, c] of [[-0.8, '#ff5a5f'], [0, '#ffb13d'], [0.8, '#8fd94a']]) { g.add(mesh(G.box, toon('#a8743f'), [sx, 1.28, 0.35], [0.66, 0.2, 0.6])); for (let k = 0; k < 4; k++) g.add(mesh(G.bead, toon(c), [sx - 0.16 + (k % 2) * 0.32, 1.43, 0.22 + (k >> 1) * 0.26], 0.15)); }
      for (const sx of [-0.8, 0.8]) g.add(mesh(G.cylT, toon('#7b4b2a'), [sx, 0.38, 0.72], [0.38, 0.12, 0.38], [Math.PI / 2, 0, 0]));
      hy = 3.5;
    }
    // Se aleja de la casilla hasta que ni la tienda ni su cartel estorben a ningún dado.
    const a0 = Math.atan2(-t.z, -t.x);
    find: for (let d = 4.4; d < 9; d += 0.5) for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) {
      x = t.x + Math.cos(a0 + da) * d; z = t.z + Math.sin(a0 + da) * d;
      if (islandD(x, z) > 0.9 || riverD(x, z) < 3 || LAKES.some((l) => lakeE(l, x, z) < 1.8)) continue;
      g.position.set(x, ground(x, z), z); g.rotation.y = Math.atan2(t.x - x, t.z - z);
      const gy = ground(x, z) + hy;
      if (!hitsPlay(g) && !playHit(new THREE.Box3(V3(x - 1.6, gy - 0.5, z - 1.6), V3(x + 1.6, gy + 0.5, z + 1.6)))) break find;
    }
    sign(SHOP[Math.min(t.b, 3)], '#ffd84a', 3.8, x, ground(x, z) + hy, z);
    out.shops.push(Object.assign(V3(x, ground(x, z) + hy, z), { g, b: Math.min(t.b, 3) }));
  }
  // Salida: posición, dirección del camino y normal hacia el interior (lejos de la cámara).
  function startFrame() {
    const t = TILES[0], p = TILES[MAIN_N - 1], q = TILES[1];
    let dx = q.x - p.x, dz = q.z - p.z; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    let nx = dz, nz = -dx; if (nz > 0) { nx = -nx; nz = -nz; }
    return { x: t.x, z: t.z, dx, dz, nx, nz };
  }
  for (const br of BRANCHES) signpost(TILES[br.ia], TILES[(br.ia + 1) % MAIN_N], TILES[br.first], TILES[(br.ia - 1 + MAIN_N) % MAIN_N]);
  // Arco de salida: detrás de la casilla (visto de frente por la cámara), lejos del dado
  {
    const { x, z, dx, dz, nx, nz } = startFrame();
    const ax = x + nx * 3.1, az = z + nz * 3.1;
    const g = out.arco = grp(ax, az, Math.atan2(dx, dz) + Math.PI / 2);
    for (const sx of [-2.3, 2.3]) g.add(mesh(G.cyl, toon('#ffffff'), [sx, 1.85, 0], [0.2, 3.7, 0.2]));
    g.add(mesh(G.box, toon('#ff3d7f'), [0, 3.8, 0], [5.2, 0.7, 0.35]));
    for (const sx of [-2.3, 2.3]) g.add(mesh(G.sph, toon('#ffd23f'), [sx, 3.8, 0], 0.34));
    for (const sx of [-1.4, 0, 1.4]) g.add(mesh(G.cone4, toon(['#ffd23f', '#2fcf76', '#3f8cff'][(sx + 1.4) / 1.4 | 0]), [sx, 3.2, 0.02], [0.4, 0.55, 0.06], [Math.PI, 0, 0]));
    sign('SALIDA', '#ffffff', 3.4, ax, ground(ax, az) + 4.85, az);
  }
  // Volcán
  {
    const cy = groundBase(C.x, C.z);
    const lava = new THREE.Mesh(G.disc, glow('#ff7a1f')); lava.rotation.x = -Math.PI / 2; lava.scale.setScalar(CR - 0.2); lava.position.set(C.x, cy + 1.4, C.z); add(lava);
    const pl = new THREE.PointLight('#ff7a20', 120, 40, 1.6); pl.position.set(C.x, cy + 4, C.z); scene.add(pl);
    smokeM = toon('#efeaf2', { transparent: true, opacity: 0.9 });
    for (let k = 0; k < 7; k++) {
      const m = mesh(G.ico1, smokeM, [C.x, cy + 5, C.z], 1, [rr(0, 3), rr(0, 3), 0]);
      scene.add(m);
      out.smoke.push({ m, k, x: rr(-1.2, 1.2), z: rr(-1, 1), y0: cy + 3 });
    }
    guarded(() => {
    // Rocas dentadas en el borde del cráter
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + rr(-0.1, 0.1), r = CR + rr(0.5, 1.6); spire(C.x + Math.cos(a) * r, C.z + Math.sin(a) * r, rr(0.8, 1.7)); }
    for (const deg of [62, 40, 15]) {
      const a = deg * Math.PI / 180, pts = [];
      for (let k = 0; k <= 34; k++) { const r = CR + 0.3 + k * ((17 - CR) / 34), w = Math.sin(k * 0.45 + deg) * 0.7; const x = C.x + r * Math.cos(a) + w * -Math.sin(a), z = C.z + r * Math.sin(a) + w * Math.cos(a); pts.push(V3(x, ground(x, z) + 0.1, z)); }
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.5, 5), glow('#ff6a1f')));
      const end = pts[pts.length - 1]; lavaPool(end.x, end.z);
    }
    const gt = TILES.find((t) => t.b === 2 && t.t === 'G');
    const dx = gt.x - C.x, dz = gt.z - C.z, dl = Math.hypot(dx, dz);
    const cx = gt.x + dx / dl * 3.4, cz = gt.z + dz / dl * 3.4;
    const cave = grp(cx, cz, Math.atan2(dx, dz));
    cave.add(mesh(G.half, toon('#2a1e22'), [0, 0, 0], [1.5, 1.7, 0.7], [-0.3, 0, 0]));
    crystals(cx + 1.7, cz, 1.2); crystals(cx - 1.7, cz + 0.4, 1);
    });
    const jetM = toon('#d8f6ff', { transparent: true, opacity: 0.8 }), puffM = toon('#ffffff', { transparent: true, opacity: 0.92 });
    for (const t of TILES.filter((q) => q.t === 'Y')) {
      // Al lado de su casilla, hacia fuera del volcán, donde no estorbe a ningún dado
      const ox = t.x - C.x, oz = t.z - C.z, ol = Math.hypot(ox, oz) || 1;
      let x = 0, z = 0, ok = false;
      for (let k = 0; k < 60 && !ok; k++) {
        const r = 3.3 + (k % 4) * 0.6, a = Math.atan2(oz, ox) + (k >> 2) * ((k >> 2) % 2 ? 1 : -1) * 0.13;
        x = t.x + Math.cos(a) * r; z = t.z + Math.sin(a) * r;
        ok = !playHit(new THREE.Box3(V3(x - 1, 0, z - 1), V3(x + 1, 99, z + 1)));
      }
      if (!ok) continue;
      const g = grp(x, z, 0);
      g.add(mesh(G.rock, toon('#7f7480', { flatShading: true }), [0, 0.1, 0], [0.8, 0.25, 0.8]));
      g.add(mesh(G.cyl, jetM, [0, 2.6, 0], [0.34, 5.2, 0.34]));
      for (let k = 0; k < 5; k++) g.add(mesh(G.ico1, puffM, [rr(-0.5, 0.5), 5.2 + rr(0, 0.6), rr(-0.5, 0.5)], 0.45));
    }
  }
  // Puentes donde el camino cruza un río: uno solo por cruce, que sigue la curva del camino y pasa por debajo de sus casillas
  yield;
  {
    const wood = toon('#ffffff', { vertexColors: true, thick: 0.0026 });
    const lay = (pts, o) => { const m = new THREE.Mesh(plankway(pts, o), wood); m.layers.enable(3); m.matrixAutoUpdate = false; scene.add(m); out.tris += m.geometry.attributes.position.count / 3; };
    const line = (ids, y) => { const c = new THREE.CatmullRomCurve3(ids.map((i) => V3(TILES[i].x, y ? y(TILES[i]) : TILES[i].y, TILES[i].z)), false, 'centripetal'); return c.getSpacedPoints(ids.length * 10); };
    const wetAt = (p) => riverD(p.x, p.z) < 2.5;
    let run = [];
    const close = () => {
      if (run.length > 4) {
        const y = Math.max(...run.map((p) => p.y)) + 0.16;
        lay(run.map((p) => ({ x: p.x, z: p.z, y })), { w: 1.62, arch: 0, stone: true, leg: (x, z) => ground(x, z), seed: run.length });
      }
      run = [];
    };
    const ids = []; for (let i = 0; i <= MAIN_N; i++) ids.push(i % MAIN_N);
    for (const p of line(ids)) { if (wetAt(p)) run.push(p); else close(); }
    close();
    // Muelle: tablado continuo desde la arena hasta la arena
    const br = BRANCHES.find((b) => b.pier), pi = [br.ia]; for (let i = br.first; i <= br.last; i++) pi.push(i); pi.push(br.iz);
    const all = line(pi, () => 0.8), k0 = Math.round(all.length * 0.62 / pi.length), pts = all.slice(k0, all.length - k0);
    lay(pts, { w: 1.5, leg: () => -1.6, seed: 5 });
  }
  // Tirolina de la cima a la salida
  {
    const a = TILES[SUMMIT], b = TILES[0];
    const f = startFrame();
    const pb = V3(f.x + f.nx * 5.6 - f.dx * 3.6, out.tops[0] + 3.6, f.z + f.nz * 5.6 - f.dz * 3.6);
    // Poste de la cima: hacia la salida si se puede, sin meterse en la zona de juego (ni el cable al arrancar)
    let pa = V3(a.x - 2, out.tops[SUMMIT] + 3.4, a.z + 1.2);
    const a0 = Math.atan2(pb.z - a.z, pb.x - a.x);
    for (let k = 0; k < 40; k++) {
      const ang = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16, x = a.x + Math.cos(ang) * 3.4, z = a.z + Math.sin(ang) * 3.4;
      const p = V3(x, out.tops[SUMMIT] + 3.4, z), u = pb.clone().sub(p).normalize();
      let ok = !playHit(new THREE.Box3(V3(x - 0.7, 0, z - 0.7), V3(x + 0.7, 99, z + 0.7)));
      for (let d = 1; ok && d < 14; d += 1) { const q = p.clone().addScaledVector(u, d); ok = !playHit(new THREE.Box3(q.clone().subScalar(0.3), q.clone().addScalar(0.3))); }
      if (ok) { pa = p; break; }
    }
    const zr = Math.atan2(pb.x - pa.x, pb.z - pa.z);
    for (const p of [pa, pb]) { const gy = ground(p.x, p.z); add(mesh(G.cyl6, toon('#7b4b2a'), [p.x, (p.y + gy) / 2, p.z], [0.16, p.y - gy, 0.16])); add(mesh(G.box, toon('#7b4b2a'), [p.x, p.y, p.z], [1.2, 0.18, 0.18], [0, zr, 0])); }
    add(mesh(new THREE.TubeGeometry(new THREE.LineCurve3(pa, pb), 4, 0.06, 5), toon('#1d1b3a', { outline: false })));
    out.zip = [pa, pb];
  }
  // Tobogán junto a la bajada
  {
    const ds = TILES.filter((t) => t.b === 3 && t.route === 'main').slice(1, 11);
    const pts = ds.map((t, i, arr) => {
      const n = arr[Math.min(i + 1, arr.length - 1)], p = arr[Math.max(i - 1, 0)];
      const tx = n.x - p.x, tz = n.z - p.z, l = Math.hypot(tx, tz) || 1;
      const x = t.x + (tz / l) * 3.2, z = t.z - (tx / l) * 3.2;
      return V3(x, Math.max(ground(x, z), 0.3) + 0.4, z);
    });
    const curve = new THREE.CatmullRomCurve3(pts);
    add(mesh(new THREE.TubeGeometry(curve, 110, 0.42, 7), toon('#c9ccd6')));
    const w = new THREE.Mesh(new THREE.TubeGeometry(curve, 110, 0.26, 6), wLake); w.position.y = 0.12; scene.add(w);
  }
  // Barcos y boyas
  {
    const boat = (x, z, ry, sail) => { const b = new THREE.Group(); b.position.set(x, 0.15, z); b.rotation.y = ry; b.add(mesh(G.box, toon('#ffffff'), [0, 0.15, 0], [1.2, 0.45, 2.8])); b.add(mesh(G.box, toon('#3f8cff'), [0, 0.4, 0], [1.25, 0.08, 2.85])); b.add(mesh(G.cyl6, toon('#7b4b2a'), [0, 1.3, 0], [0.05, 2, 0.05])); b.add(mesh(G.cone, toon(sail), [0.3, 1.5, 0], [0.55, 1.6, 0.1], [0, Math.PI / 2, -Math.PI / 2 + 0.1])); add(b); };
    boat(2, 63, -0.4, '#ff3d7f'); boat(62, 40, 0.8, '#ffd23f'); boat(-76, 14, -1.2, '#2fcf76');
    for (const [x, z] of [[20, 60], [-68, 55], [74, 12], [-20, 62]]) { add(mesh(G.sph, toon('#ff4d5e'), [x, 0.2, z], 0.4)); add(mesh(G.cyl6, toon('#ffffff'), [x, 0.5, z], [0.12, 0.5, 0.12])); }
  }
  // Lugares que se reconocen de lejos: molino en el prado, faro en la costa, globos y gaviotas
  yield;
  {
    const mv = (f) => out.moving.push(f), S = (g, x, z) => { g.position.set(x, ground(x, z), z); return g; };
    const mill = S(new THREE.Group(), -40, 27); mill.rotation.y = 0.15;
    mill.add(mesh(new THREE.CylinderGeometry(1.25, 1.75, 5, 10), toon('#fff4e0'), [0, 2.4, 0])); mill.add(mesh(G.cylT, toon('#c9a46e'), [0, 0.2, 0], [2, 0.6, 2])); mill.add(mesh(G.cone, toon('#ff7f6e'), [0, 5.7, 0], [1.65, 1.7, 1.65])); mill.add(mesh(G.cylT, toon('#c0554a'), [0, 4.9, 0], [1.6, 0.18, 1.6]));
    mill.add(mesh(G.box, toon('#7b4b2a'), [0, 1.1, 1.58], [0.9, 1.5, 0.2])); for (const [x, y] of [[0, 3.2], [0.75, 2.2], [-0.75, 2.2]]) { mill.add(mesh(G.box, toon('#7b4b2a'), [x, y, 1.42 - Math.abs(x) * 0.18 + (y < 3 ? 0.06 : -0.08)], [0.5, 0.6, 0.14])); mill.add(mesh(G.box, glow('#ffe08a'), [x, y, 1.5 - Math.abs(x) * 0.18 + (y < 3 ? 0.06 : -0.08)], [0.34, 0.44, 0.1])); }
    add(mill);
    const bl = new THREE.Group(), bw = new THREE.Group(); bl.position.set(-40 + Math.sin(0.15) * 1.75, mill.position.y + 4.9, 27 + Math.cos(0.15) * 1.75); bl.rotation.y = 0.15; bl.add(bw);
    bw.add(mesh(G.cylT, toon('#7b4b2a'), [0, 0, 0], [0.3, 0.4, 0.3], [Math.PI / 2, 0, 0]));
    for (let k = 0; k < 4; k++) { const h = new THREE.Group(); h.rotation.z = k * Math.PI / 2; h.add(mesh(G.box, toon('#7b4b2a'), [0, 1.55, 0.1], [0.12, 3, 0.1])); h.add(mesh(G.box, toon(k % 2 ? '#ffffff' : '#ffd84a'), [0.4, 1.8, 0.08], [0.72, 2.2, 0.06])); for (let j = 0; j < 3; j++) h.add(mesh(G.box, toon('#7b4b2a', { outline: false }), [0.4, 1.1 + j * 0.7, 0.13], [0.72, 0.06, 0.04])); bw.add(h); }
    scene.add(bl); mv((t) => { bw.rotation.z = -t * 0.7; });
    // Faro
    const fx = 62, fz = -20, far = S(new THREE.Group(), fx, fz);
    for (let k = 0; k < 6; k++) far.add(mesh(new THREE.CylinderGeometry(1.32 - k * 0.12, 1.44 - k * 0.12, 1.25, 12), toon(k % 2 ? '#ff4d5e' : '#ffffff'), [0, 0.9 + k * 1.25, 0]));
    far.add(mesh(G.rock, toon('#9aa0aa'), [0, 0, 0], [2.5, 0.8, 2.3])); far.add(mesh(G.cylT, toon('#3b3556'), [0, 8.1, 0], [1.15, 0.2, 1.15])); far.add(mesh(G.cylT, glow('#fff2a8'), [0, 8.7, 0], [0.55, 1, 0.55])); far.add(mesh(G.cone, toon('#3b3556'), [0, 9.6, 0], [0.95, 0.9, 0.95])); for (let k = 0; k < 6; k++) far.add(mesh(G.cyl6, toon('#3b3556'), [Math.cos(k * 1.05) * 0.8, 8.7, Math.sin(k * 1.05) * 0.8], [0.05, 1, 0.05]));
    far.add(mesh(G.box, toon('#7b4b2a'), [0, 0.95, 1.42], [0.6, 1.1, 0.16])); add(far); out.faro = [fx, far.position.y + 8.7, fz];
    // Globos
    for (const [x, y, z, c1, c2, p] of [[24, 23, -40, '#ff6fa3', '#ffffff', 0], [-66, 21, -28, '#ffb13d', '#fff4d6', 2.4], [54, 25, 28, '#3fa9ff', '#ffe14d', 4.1]]) {
      const b = new THREE.Group();
      for (let k = 0; k < 10; k++) b.add(mesh(new THREE.SphereGeometry(2.6, 2, 9, k * Math.PI / 5, Math.PI / 5), toon(k % 2 ? c1 : c2, { side: THREE.DoubleSide }), [0, 0, 0], [1, 1.12, 1]));
      b.add(mesh(G.cylT, toon(c1), [0, -2.75, 0], [0.75, 0.4, 0.75])); b.add(mesh(G.box, toon('#c98b4f'), [0, -4.3, 0], [1.05, 0.8, 1.05])); b.add(mesh(G.box, toon('#8a5a32'), [0, -3.9, 0], [1.2, 0.14, 1.2])); for (const sx of [-0.48, 0.48]) for (const sz of [-0.48, 0.48]) b.add(mesh(G.cyl6, toon('#7b4b2a', { outline: false }), [sx, -3.35, sz], [0.03, 1.1, 0.03]));
      const one = new THREE.Group(); one.add(b); const mm = out.bakeOne(one); mm.forEach((m) => { m.matrixAutoUpdate = true; });
      const hold = new THREE.Group(); hold.add(...mm); scene.add(hold); mv((t) => { hold.position.set(x + Math.sin(t * 0.06 + p) * 7, y + Math.sin(t * 0.4 + p) * 0.8, z + Math.cos(t * 0.05 + p) * 4); hold.rotation.y = t * 0.08 + p; });
    }
    // Gaviotas: dos alas que baten, todas en una sola pieza
    {
      const g = new THREE.BufferGeometry(), v = [], c = [], w = [], tri = (a, col) => { for (const q of a) { v.push(...q); c.push(...new THREE.Color(col).toArray()); w.push(Math.abs(q[0])); } };
      for (const s of [-1, 1]) { tri([[0, 0, 0.28], [s * 0.7, 0.05, 0.1], [0, 0, -0.25]], '#ffffff'); tri([[0, 0, -0.25], [s * 0.7, 0.05, 0.1], [s * 0.62, 0.05, -0.18]], '#ffffff'); tri([[s * 0.7, 0.05, 0.1], [s * 1.35, 0.02, -0.22], [s * 0.62, 0.05, -0.18]], '#8a93a6'); }
      tri([[-0.12, 0.02, 0.3], [0, 0.04, 0.62], [0.12, 0.02, 0.3]], '#ffb13d'); tri([[-0.16, 0, -0.25], [0.16, 0, -0.25], [0, 0, -0.62]], '#ffffff');
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 1));
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.userData.outlineParameters = { visible: false };
      m.onBeforeCompile = (h) => { h.uniforms.time = time; h.vertexShader = 'attribute float w; uniform float time;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(time * 5.5 + instanceMatrix[3].x * 0.02) * w * 0.42;'); };
      const N = 14, im = new THREE.InstancedMesh(g, m, N), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P0 = V3(0, 0, 0), O1 = V3(1.15, 1.15, 1.15);
      const bs = Array.from({ length: N }, (_, i) => ({ cx: [30, -30, 58][i % 3], cz: [50, 52, -8][i % 3], r: rr(7, 17), y: rr(9, 15), v: rr(0.13, 0.22), p: rr(0, 6.28) }));
      im.frustumCulled = false; scene.add(im); out.aves = im;
      mv((t) => { bs.forEach((b, i) => { const a = t * b.v + b.p; im.setMatrixAt(i, M.compose(P0.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(t * 0.5 + b.p), b.cz + Math.sin(a) * b.r), Q.setFromEuler(E.set(0, -a, 0.3)), O1)); }); im.instanceMatrix.needsUpdate = true; });
    }
  }
  // Sitio del podio final: en la arena, entre la salida y el mar
  {
    const f = startFrame();
    out.podium = { x: f.x - f.nx * 5.2 + f.dx * 1.5, z: f.z - f.nz * 5.2 + f.dz * 1.5, ry: Math.atan2(-f.nx, -f.nz) };
  }
  // Primero lo que va en un sitio fijo (farolas y rincones) y después las plantas, que lo rodean
  const faroles = ponFaroles({ grp, mesh, toon, G, limb, playHit }); out.farolas = faroles;
  yield;
  const antes = root.children.length; buildRincones({ scene, grp, add, mesh, toon, glow, G, limb, rr, pickR, palm, granArbol, bush, crystals, mushroom, fern, reeds, fence, cajaDe, playHit, root, out, V3 });
  const sitioDe = (l) => l.map((o) => { const b = cajaDe(o, new THREE.Box3()); return [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.min(2.6, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2)]; }), ocup = sitioDe(root.children.slice(antes)), ocupado = (x, z, m) => ocup.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + m) || faroles.some((f) => Math.hypot(f.x - x, f.z - z) < 1.1);
  // En Navidad, Carnaval, verano y Halloween, los adornos de la fecha (fechas.js y fiestas.js). Van en los huecos que dejan los rincones
  const fies = fiesta(); if (fies) {
    yield; const n = root.children.length, cuerdas = [], libre = (x, z, m) => !ocup.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + m) && Math.hypot(x - C.x, z - C.z) > CR + 2.2 + m && Math.hypot(x - out.podium.x, z - out.podium.z) > 5 + m && !out.postes.some((p) => Math.hypot(p.x - x, p.z - z) < m + 0.9);
    buildFiesta({ scene, grp, add, mesh, toon, glow, G, limb, cajaDe, playHit, root, out, V3, libre, cuerdas }, fies); ocup.push(...cuerdas, ...sitioDe(root.children.slice(n).filter((o) => !o.userData.suelo)));
  }
  // Reparto de vegetación por zona. Va por manchas (n): donde hay mucho se juntan los árboles y donde hay poco quedan claros con flores
  guard = [];
  yield;
  for (let gx = -76; gx <= 76; gx += 2.4) for (let gz = -55; gz <= 55; gz += 2.4) {
    const x = gx + rr(-1, 1), z = gz + rr(-1, 1);
    const m = 1 - islandD(x, z);
    if (m < 0.06) continue;
    const [pd, b] = pathD(x, z);
    if (pd < 2.5 || subD(x, z)[0] < 5.4) continue;
    const rd = riverD(x, z), le = Math.min(...LAKES.map((l) => lakeE(l, x, z)));
    if (rd < 1.6 || le < 1.05) continue;
    if (Math.hypot(x - C.x, z - C.z) < CR + 2.2) continue;
    if (Math.hypot(x - out.podium.x, z - out.podium.z) < 5.5) continue;
    veg++;
    const p = rnd(), vh = volcanoBase(x, z), tall = pd > 3.7 && !blocksView(x, z), n = valorRuido(x + 40, z - 20, 0.021), tipo = valorRuido(x - 9, z + 33, 0.014);
    if (ocupado(x, z, 0.7)) continue;
    if ((rd < 3.4 || le < 1.6) && p < 0.5) { reeds(x, z); if (p < 0.15) rock(x, z, rr(0.3, 0.6), '#9aa0aa', true); continue; }
    if (vh > 1.4) {
      if (p < 0.13) rock(x, z, rr(0.5, 1.5), pickR(['#5a4d55', '#7a6a66', '#3e343b']));
      else if (p < 0.13 + 0.13 * n && tall) spire(x, z);
      else if (p < 0.27) { if (p > 0.255) steam(x, z); else if (tall && n < 0.5) deadTree(x, z); }
      else if (p < 0.29) crystals(x, z, 0.6);
      continue;
    }
    if (b === 0) {
      if (m < 0.13) { if (p < 0.07) beachStuff(x, z); else if (p < 0.1) driftwood(x, z); else if (p < 0.16 && n > 0.5 && tall) palm(x, z); else if (p < 0.2) rock(x, z, rr(0.25, 0.55), pickR(['#d9c7a0', '#c4b08a'])); }
      else if (n > 0.56) { if (p < 0.2) { if (tall) (tipo > 0.5 ? palm : roundTree)(x, z); } else if (p < 0.46) bush(x, z); else if (p < 0.54) flowerPatch(x, z); }
      else if (p < 0.06) bush(x, z); else if (p < 0.15) flowerPatch(x, z); else if (p < 0.17) rock(x, z, rr(0.3, 0.6), '#a7a99f', true);
    } else if (b === 1) {
      if (n > 0.38) { if (p < 0.58) { if (tall) { if (tipo > 0.5) pine(x, z, rr(0.85, 1.5)); else roundTree(x, z, rr(0.9, 1.45), pickR([['#4fc760', '#3fae55'], ['#3fae55', '#2f9a4a']])); } else (p < 0.3 ? fern : bush)(x, z); } else if (p < 0.72) fern(x, z); else if (p < 0.77) mushroom(x, z); else if (p < 0.8) rock(x, z, rr(0.4, 0.9), '#9aa0aa', true); }
      else if (p < 0.14) fern(x, z); else if (p < 0.24) flowerPatch(x, z); else if (p < 0.3) mushroom(x, z); else if (p < 0.33) log(x, z); else if (p < 0.4) bush(x, z);
    } else if (b === 3) {
      if (n > 0.55) { if (p < 0.24) { if (tall) (tipo > 0.55 ? pine : roundTree)(x, z, rr(0.85, 1.2)); } else if (p < 0.4) bush(x, z); else if (p < 0.5) rock(x, z, rr(0.4, 1.1), '#9aa0aa', true); }
      else if (p < 0.08) bush(x, z); else if (p < 0.17) rock(x, z, rr(0.4, 1)); else if (p < 0.29) flowerPatch(x, z);
    } else if (b === 4) {
      if (n > 0.6) { if (p < 0.26) { if (tall) roundTree(x, z, rr(0.9, 1.35), tipo > 0.62 ? ['#ffb3c7', '#ff8fb0'] : ['#7fd860', '#66c552']); } else if (p < 0.42) bush(x, z, ['#5ccf5a', '#4cbd4e'], true); }
      else if (p < 0.05) bush(x, z, ['#5ccf5a', '#4cbd4e'], true); else if (p < 0.15) flowerPatch(x, z); else if (p < 0.165) fence(x, z, rr(0, 3)); else if (p < 0.18) rock(x, z, rr(0.3, 0.6), '#a7a99f', true);
    } else if (p < 0.08) rock(x, z, rr(0.4, 1)); else if (p < 0.2) bush(x, z, ['#5aa85a', '#4c964c']); else if (p < 0.3) flowerPatch(x, z);
  }
  yield;
  for (const o of guard) if (hitsPlay(o)) root.remove(o);
  guard = null; veg = -1;
  // Nenúfares y muelle pequeño del lago central
  for (const l of LAKES) for (let k = 0; k < 9; k++) {
    const a = rr(0, 6.28), r = rr(0.3, 0.85), x = l.x + Math.cos(a) * l.rx * r, z = l.z + Math.sin(a) * l.rz * r;
    add(mesh(G.pad, toon('#4fbf4f', { outline: false }), [x, 0.53, z], rr(0.35, 0.6), [-Math.PI / 2, 0, rr(0, 6)]));
    if (k % 3 === 0) add(mesh(G.cone7, toon('#ff9cc0'), [x, 0.65, z], [0.16, 0.22, 0.16]));
  }
  { const l = LAKES[1]; for (let k = 0; k < 6; k++) add(mesh(G.box, toon(k % 2 ? '#a8743f' : '#9c6a3a'), [l.x - l.rx * 0.7 - k * 0.5, 0.65, l.z + 0.5], [0.45, 0.1, 1.3])); }

  yield;
  buildDeep({ scene, add, mesh, toon, glow, G, rr, rnd, pickR, time, sign, out });

  // Material común de las piezas que solo cambian de color (el color va en los vértices)
  function vcOf(m) {
    if (m.userData.hoja) return HOJA;
    if (m.map || m.vertexColors || m.transparent) return null;
    if (m.isMeshBasicMaterial) return glowVC;
    if (!m.isMeshToonMaterial) return null;
    const o = { vertexColors: true }; if (m.emissive.getHex()) o.emissive = '#2f4283';   // (los cristales, que lucen un poco)
    if (!m.userData.wantOutline) o.outline = false;
    if (m.userData.outlineParameters.thickness !== 0.0032) o.thick = m.userData.outlineParameters.thickness;
    if (m.side !== THREE.FrontSide) o.side = m.side;
    return toon('#ffffff', o);
  }
  const rec = new Map();
  yield;
  const baked = bake(root, scene, vcOf, rec, versionLejos(G, alza(suelda(palma(2.7, 0.7, 1.15, 4), true)))), zonasI = baked.zonas;
  out.hojas = baked.meshes.filter((m) => m.material === HOJA);
  // En el reflejo de los lagos solo sale lo que tienen alrededor, y con las piezas sencillas
  for (const z of zonasI) if (LAKES.some((l) => z.caja.distanceToPoint(V3(l.x, 0.5, l.z)) < 16)) for (const m of z.m[1]) if (m.material !== HOJA) m.layers.enable(5);
  // Cada zona se dibuja con todo su detalle si la cámara está cerca (d metros) y con las piezas sencillas si no. Al alejarse aguanta un poco más, para que no vaya y venga
  out.enfoca = (p, d) => { for (const z of zonasI) { const c = z.caja.distanceToPoint(p) < d + (z.ve === 1 ? 5 : 0) ? 1 : 2; if (c === z.ve) continue; z.ve = c; for (const m of z.m[0]) if (c === 1) m.layers.enable(0); else m.layers.disable(0); for (const m of z.m[1]) if (c === 2) m.layers.enable(0); else m.layers.disable(0); } };
  for (const m of out.bakeOne(suelo)) playa.add(m);
  // Adornos altos (árboles, tiendas, postes…): se esconden si la cámara de los turnos tiene que pasar por ahí
  yield;
  out.props = []; out.veg = [];
  for (const [ch, parts] of rec) {
    const box = cajaDe(ch, new THREE.Box3()), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, alto = box.max.y - Math.max(ground(cx, cz), -9), o = { box, parts, off: false, no: false, ya: false, i: VEG.get(ch), alto };
    if (o.i !== undefined) out.veg.push(o);
    o.farol = ch.userData.farol;
    if (box.max.x - box.min.x > 9 || box.max.z - box.min.z > 9 || alto < 1.05) continue;
    out.props.push(o);
  }
  if (out.arcs) out.props.push(...out.arcs);
  yield;
  const amb = out.amb = buildAmbiente({ scene, out, faroles });
  // Para la foto de las sombras vuelven un momento los adornos escondidos porque la cámara pasa por ellos
  yield;
  const vueltos = []; out.posa = (on) => { if (on) for (const p of out.props) { if (p.off) { p.off = false; quita(p); vueltos.push(p); } } else { for (const p of vueltos) { p.off = true; quita(p); } vueltos.length = 0; } };
  out.hideProp = (p, off) => { if (p.off !== off) { p.off = off; quita(p); } };
  // Con menos gráficos se quitan plantas y piedras repartidas por toda la isla (los árboles, menos que la hierba) y se paran las gaviotas
  let quieto = false; aguas.q = CAL.agua;
  out.setDetail = () => {
    quieto = !CAL.viento; if (aguas.q !== CAL.agua) { aguas.q = CAL.agua; for (const m of aguas) { m.fragmentShader = WATER_FS(CAL.agua, m.userData.modo); m.needsUpdate = true; } } amb.nivel();
    if (out.aves) out.aves.visible = CAL.mod > 0.5;
    const tocan = new Set();
    for (const p of out.veg) { p.no = !cabe(p.i, p.alto > 1.4 ? Math.min(1, CAL.mod + 0.15) : CAL.mod); if (p.no !== p.ya || p.off) { quita(p); for (const q of p.parts) tocan.add(q.m.geometry.index); } }
    for (const ix of tocan) ix.clearUpdateRanges();   // son muchas de golpe: se manda la lista entera una vez
  };
  function quita(p) {
    const off = p.off || p.no;
    if (p.ya === off) return;
    p.ya = off; if (p.farol !== undefined) amb.apaga(p.farol, off);
    for (const q of p.parts) {
      const ix = q.m.geometry.index;
      if (off) { q.keep = q.keep || ix.array.slice(q.s, q.s + q.n); ix.array.fill(ix.array[q.s], q.s, q.s + q.n); } else ix.array.set(q.keep, q.s);
      ix.addUpdateRange(q.s, q.n); ix.needsUpdate = true;
    }
  }
  out.verts = baked.verts;
  out.draws = baked.meshes.length;

  // Cuando carga la tipografía se vuelven a dibujar iconos y carteles.
  document.fonts?.load?.('40px "Lilita One"').then(() => {
    laminaT.forEach((_, k) => pintaCuadro(k));
    for (const s of signs) { s.draw(); s.tex.needsUpdate = true; }
  }).catch(() => {});

  out.setOutline = (on) => { for (const m of mats.values()) m.userData.outlineParameters.visible = on && m.userData.wantOutline; };
  // t: tiempo en segundos; az: ángulo de la cámara alrededor del objetivo (para orientar los iconos).
  // cam: la cámara, si se quiere que se mueva la vida del mar. Devuelve true si la cámara está bajo el agua.
  out.update = (t, az, cam) => {
    time.value = t;
    const under = out.deep(t, cam);
    out.tide.update(t);
    fixedLava.update(t);
    if (!quieto) for (const f of out.moving) f(t);
    uAz.value = az;
    const rf = out.amb ? out.amb.T.rf : 0; if (rf > 0 || smokeM.rf) { smokeM.rf = rf; smokeM.color.set('#efeaf2').lerp(HUMO, rf * 0.85); }
    for (const s of out.smoke) {
      const u = (t * 0.12 + s.k / 7) % 1;
      s.m.position.set(C.x + s.x - u * 5, s.y0 + u * 16, C.z + s.z - u * 3);
      s.m.scale.setScalar((0.9 + u * 2.6) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 4) * (1 + rf * 1.15));
      s.m.rotation.y = t * 0.3 + s.k;
    }
    return under;
  };
  return out;
}
/** La isla entera de una vez. */
export function buildIsland(scene) { const g = islaPasos(scene); let r; do r = g.next(); while (!r.done); return r.value; }
