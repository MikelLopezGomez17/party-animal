// La isla de CoCo Party en 3D: terreno, agua, casillas por bioma y decorado.
// Todo lo que no se mueve se fusiona por material y zona para que rinda bien en tablets y móviles.
import { CAL, cabe } from './calidad.js';
import * as THREE from './vendor/three.module.min.js';
import {
  smooth, RX, RZ, VOL, LAKES, RIVERS, islandD, volcanoBase, lakeE, riverD, groundBase, ground, pathD,
  TILES, EDGES, MAIN_N, BRANCHES, SUMMIT, blocksView, biomeW, subD, SUB_BOX, flooded, tideL } from './board.js';
import { buildTiles, buildTide, LavaPools } from './casillas.js';
import { buildDeep, plankway, seaMap, subAt } from './fondo.js';

const C = VOL, VR = VOL.R, CR = VOL.CR;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const FONT = '"Lilita One", "Arial Black", Arial, sans-serif';

export const TILE_R = 1.18;
export const TYPE = {
  S: { c: '#ffffff', g: 'SALIDA' }, L: { c: '#a6dc3c', g: 'trebol' }, G: { c: '#ffc531', g: 'bag' }, N: { c: '#c3c8d6', g: 'dot' },
  P: { c: '#f4b183', g: 'cactus' }, C: { c: '#9b5cff', g: '?' }, R: { c: '#ff8a1f', g: 'VS' }, A: { c: '#2fcf76', g: '»' }, B: { c: '#d6457a', g: '«' },
  T: { c: '#ffd84a', g: 'shop' }, W: { c: '#22c2e0', g: 'wave' }, K: { c: '#b8652a', g: 'acorn' }, Y: { c: '#8fe6ff', g: 'geyser' },
  V: { c: '#ff5a1f', g: 'flame' }, D: { c: '#8a7dff', g: 'slide' }, X: { c: '#ffffff', g: 'fork' }, Z: { c: '#ffffff', g: 'zip' },
  F: { c: '#ff5fd2', g: 'party' }, O: { c: '#ffe14d', g: 'pile' }, J: { c: '#3d5a80', g: 'fin' }, Q: { c: '#c99a4b', g: 'swirl' }, E: { c: '#8d6e63', g: 'rocks' }, M: { c: '#2f8fe0', g: 'wave' }, U: { c: '#1c6fd0', g: 'whirl' },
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
      if (!pase) { x.lineWidth = 22; x.strokeStyle = ink; x.stroke(); } else { x.fillStyle = '#2bb35a'; x.fill(); x.beginPath(); x.moveTo(0, -18); x.lineTo(0, -58); x.lineWidth = 6; x.strokeStyle = '#8be0a2'; x.stroke(); }
      x.restore();
    }
    text('+4', 84, 128, white, 16);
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
  } else if (g === 'party') {
    // Gorro de fiesta con confeti
    x.beginPath(); x.moveTo(128, 40); x.lineTo(184, 196); x.lineTo(72, 196); x.closePath(); fillStroke(12, '#ffd23f');
    for (const [a1, a2, c] of [[0.3, 0.42, '#3f8cff'], [0.6, 0.72, '#2fcf76']]) {
      x.beginPath(); x.moveTo(128 - 56 * a1, 40 + 156 * a1); x.lineTo(128 + 56 * a1, 40 + 156 * a1); x.lineTo(128 + 56 * a2, 40 + 156 * a2); x.lineTo(128 - 56 * a2, 40 + 156 * a2); x.closePath(); x.fillStyle = c; x.fill();
    }
    x.beginPath(); x.moveTo(128, 40); x.lineTo(184, 196); x.lineTo(72, 196); x.closePath(); x.lineWidth = 12; x.strokeStyle = ink; x.stroke();
    x.beginPath(); x.arc(128, 40, 18, 0, 7); fillStroke(9, white);
    for (const [cx, cy, c] of [[52, 92, '#3f8cff'], [204, 96, '#2fcf76'], [60, 170, white], [200, 168, '#ffd23f']]) { x.beginPath(); x.rect(cx - 9, cy - 9, 18, 18); fillStroke(6, c); }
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
const WATER_FS = `
uniform int mode; uniform int cal; uniform float time; uniform sampler2D smap; uniform vec4 sbox; varying vec3 vW; varying vec2 vUv;
float islandD(vec2 p){ float a=atan(p.y,-p.x); return length(vec2(p.x/${RX}.,p.y/${RZ}.))+0.035*sin(3.*a+0.5)+0.025*sin(5.*a+1.3)+0.012*sin(11.*a+2.); }
void main(){
  vec3 deep=vec3(0.05,0.36,0.72), mid=vec3(0.13,0.62,0.86), shallow=vec3(0.36,0.86,0.86);
  float s;
  if(mode==0){ float m=1.-islandD(vW.xz); if(m>0.26) discard; s=clamp((0.075-m)/0.32,0.,1.); }
  else if(mode==1){ float r=length(vUv-0.5)*2.; s=clamp((1.-r)/0.75,0.,1.); }
  else { float r=abs(vUv.y-0.5)*2.; s=clamp((1.-r)/0.9,0.,1.); }
  vec3 col = s<0.35 ? mix(shallow,mid,s/0.35) : mix(mid,deep,(s-0.35)/0.65);
  float wob = 0.025*sin(vW.x*0.8+vW.z*0.55+time*1.3); if(cal>0) wob += 0.02*sin(vW.z*1.6-vW.x*0.35-time*0.9);
  float foam = 1.-smoothstep(0.035, 0.06, s+wob);
  float line2 = 0., spark = 0.;
  if(cal>0) line2 = (1.-smoothstep(0.0,0.018,abs(s-0.14-wob*1.6-0.012*sin(time*0.7)))) * step(0.35, fract(vW.x*0.09+vW.z*0.05+sin(vW.z*0.2)+time*0.03));
  if(cal>1) spark = smoothstep(0.92,1.,sin(vW.x*0.55+sin(vW.z*0.33+time*0.4)*2.4)*sin(vW.z*0.7+sin(vW.x*0.21-time*0.3)*1.7)) * smoothstep(0.2,0.6,s);
  if(mode==2&&cal>0){ line2 = (1.-smoothstep(0.,0.06,abs(fract(vUv.x*14.+vUv.y*0.6-time*0.5)-0.5)-0.38))*0.5*smoothstep(0.3,0.9,s); }
  col = mix(col, vec3(1.), max(foam*0.95, line2*0.7));
  col += spark*0.18;
  float a = mode==0 ? mix(0.72,0.97,smoothstep(0.,0.4,s)) : 0.95;
  if(mode==0){
    // Laguna transparente encima del túnel submarino y hueco donde asoma la bóveda
    vec2 q=(vW.xz-sbox.xy)*sbox.zw;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
      vec4 t=texture2D(smap,q);
      if(t.g>0.5) discard;
      float net=0.;
      if(cal>0){ vec2 r=abs(fract(vec2(vW.x*0.32+sin(vW.z*0.5+time*0.5)*0.45,vW.z*0.32+sin(vW.x*0.45-time*0.4)*0.45))-0.5); net=smoothstep(0.42,0.5,max(r.x,r.y)); }
      col=mix(col,vec3(0.40,0.90,0.90)+net*0.22,t.r*0.8*smoothstep(0.02,0.2,s));
      a=mix(a,0.34+net*0.16,t.r*smoothstep(0.02,0.2,s));
      float rim=smoothstep(0.2,0.42,t.g+wob); col=mix(col,vec3(1.),rim*0.9); a=max(a,rim*0.85);
    }
  }
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

// Material del suelo: color por vértice más un dibujo fino (briznas en la hierba, granos en la arena y la roca) y, bajo el agua, luz que baila.
function groundMat(grad, time) {
  const N = 256, layer = (draw) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); draw(x); return x.getImageData(0, 0, N, N).data; };
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const wrap = (x, f) => { const u = r() * N, v = r() * N; for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) { if (u + a < -20 || u + a > N + 20 || v + b < -20 || v + b > N + 20) continue; x.save(); x.translate(u + a, v + b); f(x); x.restore(); } };
  const grass = layer((x) => { for (let i = 0; i < 520; i++) { const h = 5 + r() * 9, b = (r() - 0.5) * 6, g = r() < 0.5 ? 40 + r() * 50 : 170 + r() * 80, w = 1 + r() * 1.6; wrap(x, (c) => { c.strokeStyle = `rgb(${g},${g},${g})`; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0, -h * 0.6, b, -h); c.stroke(); }); } });
  const grain = layer((x) => { for (let i = 0; i < 620; i++) { const g = r() < 0.5 ? 50 + r() * 50 : 160 + r() * 80, w = 0.6 + r() * r() * 3.4, e = 0.5 + r() * 0.5, a = r() * 3; wrap(x, (c) => { c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.ellipse(0, 0, w, w * e, a, 0, 7); c.fill(); }); } });
  const M = 64, P = Array.from({ length: 26 }, () => [r() * M, r() * M]), cell = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { let a = 1e9, b = 1e9; for (const [u, v] of P) { let dx = Math.abs(u - i), dy = Math.abs(v - j); dx = Math.min(dx, M - dx); dy = Math.min(dy, M - dy); const q = Math.hypot(dx, dy); if (q < a) { b = a; a = q; } else if (q < b) b = q; } cell[j * M + i] = Math.max(0, 1 - (b - a) / 3.4); }
  const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = (j * N + i) * 4, u = i / 4, v = j / 4, a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = (x, y) => cell[(y % M) * M + (x % M)];
    d[o] = grass[o]; d[o + 1] = grain[o]; d[o + 2] = 255 * ((q(a, b) * (1 - f) + q(a + 1, b) * f) * (1 - g) + (q(a, b + 1) * (1 - f) + q(a + 1, b + 1) * f) * g); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapNearestFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true;
  const m = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: grad });
  m.userData.outlineParameters = { visible: false };
  m.onBeforeCompile = (h) => {
    h.uniforms.dt = { value: t }; h.uniforms.time = time;
    h.vertexShader = 'varying vec3 vGW;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGW = (modelMatrix * vec4(position, 1.0)).xyz;');
    h.fragmentShader = 'uniform sampler2D dt; uniform float time; varying vec3 vGW;\n' + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec4 d1 = texture2D(dt, vGW.xz * 0.115), d2 = texture2D(dt, vGW.zx * 0.043 + 0.37);
    float green = smoothstep(0.02, 0.16, vColor.g - vColor.r);
    float k = mix(d1.g * 0.6 + d2.g * 0.4, d1.r * 0.65 + d2.r * 0.35, green) - 0.5;
    diffuseColor.rgb *= 1.0 + k * mix(mix(0.8, 0.3, smoothstep(0.35, 0.75, vColor.g)), 0.5, green);
    float dp = smoothstep(-0.6, -3.5, vGW.y);
    if (dp > 0.0) { float ca = texture2D(dt, vGW.xz * 0.075 + vec2(time * 0.012, time * 0.008)).b * texture2D(dt, vGW.zx * 0.06 - vec2(time * 0.01, -time * 0.011)).b; diffuseColor.rgb += vec3(0.75, 1.0, 0.95) * ca * 0.55 * dp; }
  }`);
  };
  return m;
}

// Fusiona todas las mallas de root por tipo de material y zona. Las piezas que solo cambian de color comparten
// material (vcOf da el material común y el color pasa a los vértices): cada zona se dibuja con muy pocas llamadas.
// rec (opcional): apunta qué trozo de cada pieza fusionada es de cada adorno, para poder esconderlo (ver out.props).
function bake(root, scene, vcOf, rec) {
  root.updateMatrixWorld(true);
  const topOf = new Map();
  if (rec) for (const ch of root.children) ch.traverse((o) => topOf.set(o, ch));
  const B = new Map(), v = V3(0, 0, 0), nm = new THREE.Matrix3();
  let verts = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    v.setFromMatrixPosition(o.matrixWorld);
    const vm = vcOf(o.material), mat = vm || o.material;
    const k = `${mat.uuid}|${Math.floor((v.x + 81) / 54)}|${Math.floor((v.z + 60) / 40)}`;
    let b = B.get(k);
    if (!b) B.set(k, (b = { mat, vc: !!vm, nv: 0, ni: 0, list: [] }));
    const g = o.geometry;
    b.nv += g.attributes.position.count;
    b.ni += g.index ? g.index.count : g.attributes.position.count;
    b.list.push(o);
  });
  const out = [];
  for (const b of B.values()) {
    const pos = new Float32Array(b.nv * 3), nor = new Float32Array(b.nv * 3), col = b.vc ? new Float32Array(b.nv * 3) : null;
    const idx = b.nv > 65535 ? new Uint32Array(b.ni) : new Uint16Array(b.ni);
    let vo = 0, io = 0;
    const seg = [];
    for (const o of b.list) {
      const i0 = io;
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, m = o.matrixWorld, c = o.material.color;
      nm.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        const q = (vo + i) * 3;
        v.fromBufferAttribute(P, i).applyMatrix4(m);
        pos[q] = v.x; pos[q + 1] = v.y; pos[q + 2] = v.z;
        if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[q] = v.x; nor[q + 1] = v.y; nor[q + 2] = v.z; }
        if (col) { col[q] = c.r; col[q + 1] = c.g; col[q + 2] = c.b; }
      }
      if (g.index) { const I = g.index; for (let i = 0; i < I.count; i++) idx[io++] = I.getX(i) + vo; } else for (let i = 0; i < P.count; i++) idx[io++] = vo + i;
      vo += P.count;
      if (rec) seg.push([topOf.get(o), i0, io - i0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(geo, b.mat);
    mesh.castShadow = !b.mat.transparent; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    for (const [ch, s, n] of seg) { if (!rec.has(ch)) rec.set(ch, []); const l = rec.get(ch), q = l[l.length - 1]; if (q && q.m === mesh && q.s + q.n === s) q.n += n; else l.push({ m: mesh, s, n }); }
    out.push(mesh);
    verts += b.nv;
  }
  return { meshes: out, verts };
}

// Parte una malla en rejilla (la de PlaneGeometry) en nx × nz trozos, para no dibujar lo que queda fuera de la pantalla.
// skip(y0, y1, y2, y3) permite descartar celdas (el fondo plano de mar adentro, que el agua tapa).
function splitGrid(geo, gx, gz, nx, nz, skip) {
  const P = geo.attributes.position, N = geo.attributes.normal, K = geo.attributes.color, W = gx + 1, out = [];
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const x0 = Math.round(a * gx / nx), x1 = Math.round((a + 1) * gx / nx), z0 = Math.round(b * gz / nz), z1 = Math.round((b + 1) * gz / nz);
    const w = x1 - x0 + 1, h = z1 - z0 + 1, n = w * h;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint16Array((w - 1) * (h - 1) * 6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const src = (z0 + j) * W + x0 + i, d = (j * w + i) * 3;
      pos[d] = P.getX(src); pos[d + 1] = P.getY(src); pos[d + 2] = P.getZ(src);
      nor[d] = N.getX(src); nor[d + 1] = N.getY(src); nor[d + 2] = N.getZ(src);
      col[d] = K.getX(src); col[d + 1] = K.getY(src); col[d + 2] = K.getZ(src);
    }
    let k = 0;
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const A = j * w + i, Bq = (j + 1) * w + i, Cq = Bq + 1, D = A + 1;
      if (skip && skip(pos[A * 3 + 1], pos[Bq * 3 + 1], pos[Cq * 3 + 1], pos[D * 3 + 1])) continue;
      idx[k++] = A; idx[k++] = Bq; idx[k++] = D; idx[k++] = Bq; idx[k++] = Cq; idx[k++] = D;
    }
    if (!k) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(idx.subarray(0, k), 1));
    out.push(g);
  }
  return out;
}

export function buildIsland(scene) {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a);
  const pickR = (a) => a[Math.floor(rnd() * a.length)];

  const grad = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const mats = new Map();
  function toon(color, o = {}) {
    const k = color + JSON.stringify(o);
    if (!mats.has(k)) {
      // flatShading no existe en el material toon (solo daba avisos en la consola): se descarta
      const { outline = true, thick = 0.0032, flatShading, ...rest } = o;
      const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...rest });
      m.userData.outlineParameters = { thickness: thick, color: [0.11, 0.1, 0.23], alpha: 1, visible: outline };
      m.userData.wantOutline = outline;
      mats.set(k, m);
    }
    return mats.get(k);
  }
  const glows = new Map();
  function glow(color) {
    if (!glows.has(color)) { const m = new THREE.MeshBasicMaterial({ color }); m.userData.outlineParameters = { visible: false }; glows.set(color, m); }
    return glows.get(color);
  }
  function frondGeo() {
    const g = new THREE.PlaneGeometry(1, 1, 6, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, w = p.getY(i);
      const Z = w * 0.85 * (1 - u * 0.85) * (0.55 + Math.sin(u * Math.PI) * 0.6);
      p.setXYZ(i, u * 2.7, -1.15 * u * u + 0.45 * u - Math.abs(Z) * 0.35, Z);
    }
    g.computeVertexNormals();
    return g;
  }
  const G = {
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cylT: new THREE.CylinderGeometry(1, 1, 1, 24), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
    taper: new THREE.CylinderGeometry(0.85, 1, 1, 7), sph: new THREE.SphereGeometry(1, 9, 6), half: new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    cone: new THREE.ConeGeometry(1, 1, 9), cone7: new THREE.ConeGeometry(1, 1, 7), cone4: new THREE.ConeGeometry(1, 1, 4), box: new THREE.BoxGeometry(1, 1, 1),
    rock: new THREE.DodecahedronGeometry(1, 0), disc: new THREE.CircleGeometry(1, 28), ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1),
    pad: new THREE.CircleGeometry(1, 12, 0.4, Math.PI * 2 - 0.5), frond: frondGeo(), bead: new THREE.SphereGeometry(1, 6, 4),
  };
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
  const out = { tops: [], labels: new THREE.Group(), smoke: [], shops: [], sea: null, moving: [] };
  out.bakeOne = (r) => { const ms = []; bake(r, { add: (m) => ms.push(m) }, (m) => vcOf(m)); return ms; };
  out.bakeWith = (r, to, f) => bake(r, to, f);
  const glowVC = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true });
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
  const hitsPlay = (o, pad) => { o.updateMatrixWorld(true); return playHit(_box.setFromObject(o), pad); };
  const guarded = (fn) => { guard = []; fn(); for (const o of guard) if (hitsPlay(o)) root.remove(o); guard = null; };
  scene.add(out.labels);

  // ---------- agua ----------
  const time = { value: 0 }, cal = { value: CAL.agua }, sea = seaMap();
  function waterMat(mode) {
    const m = new THREE.ShaderMaterial({ vertexShader: WATER_VS, fragmentShader: WATER_FS, uniforms: { mode: { value: mode }, cal, time, smap: { value: sea.tex }, sbox: { value: sea.box } }, transparent: true });   // el agua también tapa los contornos de lo que hay debajo
    m.userData.outlineParameters = { visible: false };
    return m;
  }
  const wLake = waterMat(1), wRiver = waterMat(2);
  {
    const top = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), waterMat(0));
    top.rotation.x = -Math.PI / 2; top.renderOrder = 1;
    scene.add(top);
    out.sea = top;
    for (const l of LAKES) {
      const w = new THREE.Mesh(G.disc, wLake);
      w.rotation.x = -Math.PI / 2; w.scale.set(l.rx * 1.12, l.rz * 1.12, 1); w.position.set(l.x, 0.5, l.z);
      scene.add(w);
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
  {
    const geo = new THREE.PlaneGeometry(200, 150, 272, 204);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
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
      const x = pos.getX(i), z = pos.getZ(i);
      const m = 1 - islandD(x, z);
      if (m < -0.25 && !inSub(x, z)) { pos.setY(i, -3); col.set([cs.deep.r, cs.deep.g, cs.deep.b], i * 3); continue; }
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
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const tm = groundMat(grad, time);
    out.tris = 0;
    for (const g of splitGrid(geo, 272, 204, 4, 3, (a, b, c2, d) => a === -3 && b === -3 && c2 === -3 && d === -3)) {
      const t = new THREE.Mesh(g, tm);
      t.receiveShadow = true; t.castShadow = true; t.matrixAutoUpdate = false;
      scene.add(t);
      out.tris += g.index.count / 3;
    }
    geo.dispose();
  }

  // ---------- casillas ----------
  const R = TILE_R;
  const iconCanvas = {}, iconMat = {};
  function iconMaterial(t) {
    if (iconMat[t]) return iconMat[t];
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    drawIcon(cv.getContext('2d'), t, true);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    iconCanvas[t] = { cv, tex };
    const m = new THREE.MeshToonMaterial({ map: tex, gradientMap: grad, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    m.userData.outlineParameters = { visible: false };
    return (iconMat[t] = m);
  }
  const playa = new THREE.Group(), suelo = new THREE.Group(); scene.add(playa);   // playa: lo que se esconde con la marea alta; suelo: sus piezas sueltas hasta que se funden en una
  const addP = (o) => { suelo.add(o); if (guard) guard.push(o); return o; };
  const plates = buildTiles({ scene, add, addP, playa, mesh, toon, G, R, grad, out });
  TILES.forEach((t, i) => { iconPos.push([t.x, out.tops[i] + 0.066, t.z, t.tide !== undefined]); iconType.push(t.t); plates.color(i, TYPE[t.t].c); });
  // Iconos de las casillas: una sola pieza por tipo de dibujo (antes eran 177 piezas sueltas, cada una con su llamada de dibujo).
  const iconSets = new Map();
  const _im = new THREE.Matrix4(), _iq = new THREE.Quaternion(), _ie = new THREE.Euler(0, 0, 0, 'YXZ'), _ip = V3(0, 0, 0), _is = V3(R * 0.64, R * 0.64, R * 0.64), _iv = V3(0, 0, 0);
  let iconAz = 0;
  function iconLayout(set) {
    _iq.setFromEuler(_ie.set(-Math.PI / 2, iconAz, 0, 'YXZ'));
    set.ids.forEach((i, k) => { const q = iconPos[i], w = q[3] ? !(out.tide && out.tide.on) : q[5]; set.im.setMatrixAt(k, _im.compose(_ip.set(q[0], q[1] + (q[3] ? (out.tide && out.tide.dy) || 0 : q[4] || 0), q[2]), _iq, _iv.copy(_is).multiplyScalar(w ? 0 : q[6] ?? 1))); });
    set.im.count = set.ids.length;
    set.im.instanceMatrix.needsUpdate = true;
  }
  function iconSet(t, room = 0) {
    let set = iconSets.get(t);
    if (set && set.ids.length + room <= set.cap) return set;
    const cap = (set ? set.ids.length : 0) + room + 6;
    const im = new THREE.InstancedMesh(G.disc, iconMaterial(t), cap);
    im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.renderOrder = 1;
    scene.add(im);
    if (set) { scene.remove(set.im); set.im.dispose(); set.im = im; set.cap = cap; } else iconSets.set(t, (set = { im, cap, ids: [] }));
    return set;
  }
  {
    const per = {};
    iconType.forEach((t) => { per[t] = (per[t] || 0) + 1; });
    for (const [t, n] of Object.entries(per)) iconSet(t, n);
    iconType.forEach((t, i) => iconSets.get(t).ids.push(i));
    for (const set of iconSets.values()) iconLayout(set);
  }
  // Cambia el dibujo de una casilla (el Botín se coloca en una casilla distinta en cada partida)
  out.setIcon = (i, t) => {
    const old = iconType[i];
    if (old === undefined || old === t) return;
    const a = iconSets.get(old);
    a.ids.splice(a.ids.indexOf(i), 1);
    iconLayout(a);
    const b = iconSet(t, 1);
    b.ids.push(i);
    iconType[i] = t;
    iconLayout(b);
    plates.color(i, TYPE[t].c);
  };
  // Camino flotante de la marea alta y charcos de lava que hay siempre en el volcán
  out.tide = buildTide({ scene, mesh, toon, glow, G, R, out, time, bakeOne: (r) => { const ms = []; bake(r, { add: (m) => ms.push(m) }, (m) => vcOf(m)); return ms; }, plates });
  out.setTide = (k) => {
    if (k === out.tide.k) return; out.tide.set(k);
    // El dibujo de una casilla de la playa solo se ve cuando ella ya está fuera del agua: así no asoma suelto entre las olas
    for (const i of hondas) iconPos[i][6] = k > 0 ? Math.max(0, Math.min(1, (iconPos[i][1] + (iconPos[i][4] || 0) - nivel[i] - out.tide.dy - 0.1) / 0.2)) : 1;
    for (const set of iconSets.values()) if (set.ids.some((i) => TILES[i].tide !== undefined || flooded(i))) iconLayout(set);
  };
  // Casillas de la playa y el muelle: con la marea alta se hunden en la arena para no mezclarse con las tablas (k: 1 a la vista, 0 escondidas)
  const hondas = TILES.map((_, i) => i).filter((i) => flooded(i)), nivel = TILES.map((t) => tideL(t.x, t.z)); let playaK = 1;   // nivel: hasta dónde llega el agua en cada una
  out.setBeach = (k) => {
    if (k === playaK) return; playaK = k;
    const dy = -0.7 * (1 - k), on = k > 0.01;
    playa.position.y = dy; playa.visible = on;
    for (const i of hondas) { iconPos[i][4] = dy; iconPos[i][5] = !on; plates.place(i, dy, on); }
    plates.flush();
    for (const set of iconSets.values()) if (set.ids.some((i) => flooded(i))) iconLayout(set);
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
  function pine(x, z, s = rr(0.8, 1.35)) {
    const g = grp(x, z, rr(0, 6), s);
    g.add(mesh(G.cyl6, toon('#6e4226'), [0, 0.45, 0], [0.2, 0.9, 0.2]));
    const greens = ['#24804a', '#2d9454', '#36a85e', '#41b968'];
    for (let k = 0; k < 4; k++) g.add(mesh(G.cone7, toon(greens[k]), [0, 1.2 + k * 0.72, 0], [1.3 - k * 0.27, 1.35, 1.3 - k * 0.27], [0, k * 0.4, 0]));
  }
  function roundTree(x, z, s = rr(0.85, 1.3), cols = ['#4fc760', '#3fae55']) {
    const g = grp(x, z, rr(0, 6), s);
    g.add(limb(V3(0, 0, 0), V3(0.1, 1.5, 0), 0.24, toon('#8a5a32')));
    g.add(limb(V3(0.05, 1.0, 0), V3(0.6, 1.7, 0.2), 0.1, toon('#8a5a32')));
    const blobs = [[0, 2.2, 0, 1.05], [0.7, 1.9, 0.3, 0.7], [-0.6, 1.85, -0.2, 0.75], [0.1, 2.75, 0.1, 0.65]];
    blobs.forEach(([bx, by, bz, bs], i) => g.add(mesh(G.ico1, toon(cols[i % 2], { flatShading: true }), [bx, by, bz], bs, [rr(0, 3), rr(0, 3), 0])));
    if (rnd() < 0.25) for (let k = 0; k < 4; k++) g.add(mesh(G.sph, toon('#ff5a5f'), [Math.cos(k * 1.6) * 0.95, 2.0 + (k % 2) * 0.4, Math.sin(k * 1.6) * 0.95], 0.11));
  }
  function bush(x, z, cols = ['#4cc35b', '#3eae50'], flowers = rnd() < 0.35) {
    const g = grp(x, z, rr(0, 6), rr(0.55, 1));
    for (let k = 0; k < 3; k++) g.add(mesh(G.ico1, toon(cols[k % 2], { flatShading: true }), [Math.cos(k * 2.1) * 0.4, 0.38, Math.sin(k * 2.1) * 0.4], 0.55));
    if (flowers) for (let k = 0; k < 5; k++) g.add(mesh(G.sph, toon(pickR(['#ff6fa3', '#ffd23f', '#ffffff']), { outline: false }), [rr(-0.7, 0.7), rr(0.6, 0.9), rr(-0.7, 0.7)], 0.1));
  }
  function tuft(x, z, col = '#5ec95a') { const y = ground(x, z); for (let k = 0; k < 3; k++) add(mesh(G.cone4, toon(col, { outline: false }), [x + rr(-0.25, 0.25), y + 0.2, z + rr(-0.25, 0.25)], [rr(0.07, 0.11), rr(0.35, 0.55), rr(0.07, 0.11)], [0, rr(0, 6), 0])); }
  function flowerPatch(x, z) {
    const y = ground(x, z);
    for (let k = 0; k < 7; k++) {
      const px = x + rr(-1, 1), pz = z + rr(-1, 1);
      add(mesh(G.cone4, toon('#3f9a45', { outline: false }), [px, y + 0.15, pz], [0.03, 0.3, 0.03]));
      add(mesh(G.ico, toon(['#ff6fa3', '#ffd23f', '#ffffff', '#b07cff'][k % 4], { outline: false }), [px, y + 0.33, pz], 0.11));
    }
  }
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
    const g = grp(t.x + Math.sin(best) * 2.4, t.z + Math.cos(best) * 2.4, 0);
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
    out.shops.push(V3(x, ground(x, z) + hy, z));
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
    const g = grp(ax, az, Math.atan2(dx, dz) + Math.PI / 2);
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
    const smokeM = toon('#efeaf2', { transparent: true, opacity: 0.9 });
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
  {
    const wood = toon('#ffffff', { vertexColors: true, thick: 0.0026 });
    const lay = (pts, o) => { const m = new THREE.Mesh(plankway(pts, o), wood); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); out.tris += m.geometry.attributes.position.count / 3; };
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
    far.add(mesh(G.box, toon('#7b4b2a'), [0, 0.95, 1.42], [0.6, 1.1, 0.16])); add(far);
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
  // Reparto de vegetación por zona
  guard = [];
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
    const p = rnd(), vh = volcanoBase(x, z), tall = pd > 3.7 && !blocksView(x, z);
    if ((rd < 3.4 || le < 1.6) && p < 0.5) { reeds(x, z); if (p < 0.15) rock(x, z, rr(0.3, 0.6), '#9aa0aa', true); continue; }
    if (vh > 1.4) {
      if (p < 0.14) rock(x, z, rr(0.5, 1.5), pickR(['#5a4d55', '#7a6a66', '#3e343b']));
      else if (p < 0.19 && tall) spire(x, z);
      else if (p < 0.2) steam(x, z);
      else if (p < 0.26) { if (tall) deadTree(x, z); }
      else if (p < 0.28) crystals(x, z, 0.6);
      continue;
    }
    if (b === 0) {
      if (m < 0.13) { if (p < 0.08) beachStuff(x, z); else if (p < 0.12) { if (tall) umbrella(x, z); } else if (p < 0.2 && tall) palm(x, z); else if (p < 0.23) driftwood(x, z); }
      else if (p < 0.22) { if (tall) palm(x, z); } else if (p < 0.34) bush(x, z); else if (p < 0.42) flowerPatch(x, z); else if (p < 0.7) tuft(x, z, '#6fd060');
    } else if (b === 1) {
      if (p < 0.3) { if (tall) pine(x, z); else fern(x, z); } else if (p < 0.5) { if (tall) roundTree(x, z, rr(0.85, 1.35), pickR([['#4fc760', '#3fae55'], ['#3fae55', '#2f9a4a']])); else bush(x, z); }
      else if (p < 0.56) mushroom(x, z); else if (p < 0.59) log(x, z); else if (p < 0.64) rock(x, z, rr(0.4, 0.9), '#9aa0aa', true); else if (p < 0.74) fern(x, z); else tuft(x, z, '#3f9a45');
    } else if (b === 3) {
      if (p < 0.1) bush(x, z); else if (p < 0.18) { if (tall) roundTree(x, z, rr(0.8, 1.15), ['#6fd05a', '#58bd4e']); } else if (p < 0.28) rock(x, z, rr(0.4, 1.1)); else if (p < 0.38) flowerPatch(x, z); else if (p < 0.65) tuft(x, z, '#6fcf5a');
    } else if (b === 4) {
      if (p < 0.12) { if (tall) roundTree(x, z, rr(0.9, 1.3), pickR([['#7fd860', '#66c552'], ['#ffb3c7', '#ff8fb0']])); } else if (p < 0.2) bush(x, z, ['#5ccf5a', '#4cbd4e'], true); else if (p < 0.38) flowerPatch(x, z); else if (p < 0.41) fence(x, z, rr(0, 3)); else if (p < 0.7) tuft(x, z, '#78d860');
    } else if (p < 0.08) rock(x, z, rr(0.4, 1)); else if (p < 0.16) bush(x, z, ['#5aa85a', '#4c964c']); else if (p < 0.4) tuft(x, z, '#5bb05a');
  }
  for (const o of guard) if (hitsPlay(o)) root.remove(o);
  guard = null; veg = -1;
  // Nenúfares y muelle pequeño del lago central
  for (const l of LAKES) for (let k = 0; k < 9; k++) {
    const a = rr(0, 6.28), r = rr(0.3, 0.85), x = l.x + Math.cos(a) * l.rx * r, z = l.z + Math.sin(a) * l.rz * r;
    add(mesh(G.pad, toon('#4fbf4f', { outline: false }), [x, 0.53, z], rr(0.35, 0.6), [-Math.PI / 2, 0, rr(0, 6)]));
    if (k % 3 === 0) add(mesh(G.cone7, toon('#ff9cc0'), [x, 0.65, z], [0.16, 0.22, 0.16]));
  }
  { const l = LAKES[1]; for (let k = 0; k < 6; k++) add(mesh(G.box, toon(k % 2 ? '#a8743f' : '#9c6a3a'), [l.x - l.rx * 0.7 - k * 0.5, 0.65, l.z + 0.5], [0.45, 0.1, 1.3])); }

  buildDeep({ scene, add, mesh, toon, glow, G, rr, rnd, pickR, time, sign, out });

  // Material común de las piezas que solo cambian de color (el color va en los vértices)
  function vcOf(m) {
    if (m.map || m.vertexColors || m.transparent) return null;
    if (m.isMeshBasicMaterial) return glowVC;
    if (!m.isMeshToonMaterial || m.emissive.getHex()) return null;
    const o = { vertexColors: true };
    if (!m.userData.wantOutline) o.outline = false;
    if (m.userData.outlineParameters.thickness !== 0.0032) o.thick = m.userData.outlineParameters.thickness;
    if (m.side !== THREE.FrontSide) o.side = m.side;
    return toon('#ffffff', o);
  }
  const rec = new Map();
  const baked = bake(root, scene, vcOf, rec);
  for (const m of out.bakeOne(suelo)) playa.add(m);
  // Adornos altos (árboles, tiendas, postes…): se esconden si la cámara de los turnos tiene que pasar por ahí
  out.props = []; out.veg = [];
  for (const [ch, parts] of rec) {
    const box = new THREE.Box3().setFromObject(ch), cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, alto = box.max.y - Math.max(ground(cx, cz), -9), o = { box, parts, off: false, no: false, ya: false, i: VEG.get(ch), alto };
    if (o.i !== undefined) out.veg.push(o);
    if (box.max.x - box.min.x > 9 || box.max.z - box.min.z > 9 || alto < 1.05) continue;
    out.props.push(o);
  }
  if (out.arcs) out.props.push(...out.arcs);
  out.hideProp = (p, off) => { if (p.off !== off) { p.off = off; quita(p); } };
  // Con menos gráficos se quitan plantas y piedras repartidas por toda la isla (los árboles, menos que la hierba) y se paran las gaviotas
  let quieto = false;
  out.setDetail = () => {
    cal.value = CAL.agua; quieto = !CAL.viento;
    if (out.aves) out.aves.visible = CAL.mod > 0.5;
    const tocan = new Set();
    for (const p of out.veg) { p.no = !cabe(p.i, p.alto > 1.4 ? Math.min(1, CAL.mod + 0.15) : CAL.mod); if (p.no !== p.ya || p.off) { quita(p); for (const q of p.parts) tocan.add(q.m.geometry.index); } }
    for (const ix of tocan) ix.clearUpdateRanges();   // son muchas de golpe: se manda la lista entera una vez
  };
  function quita(p) {
    const off = p.off || p.no;
    if (p.ya === off) return;
    p.ya = off;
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
    for (const [t, { cv, tex }] of Object.entries(iconCanvas)) { drawIcon(cv.getContext('2d'), t, true); tex.needsUpdate = true; }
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
    if (Math.abs(az - iconAz) > 1e-4) { iconAz = az; for (const set of iconSets.values()) iconLayout(set); }
    for (const s of out.smoke) {
      const u = (t * 0.12 + s.k / 7) % 1;
      s.m.position.set(C.x + s.x - u * 5, s.y0 + u * 16, C.z + s.z - u * 3);
      s.m.scale.setScalar((0.9 + u * 2.6) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 4));
      s.m.rotation.y = t * 0.3 + s.k;
    }
    return under;
  };
  return out;
}
