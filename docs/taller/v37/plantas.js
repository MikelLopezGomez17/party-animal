// Las plantas del juego, las mismas en el tablero y en los minijuegos: hojas recortadas sobre las copas, matas de hierba, hojas de palma
// con sus puntas y árboles que se ramifican. Aquí solo se hacen las formas; cada sitio las funde con las suyas para dibujarlas de una vez.
import * as THREE from './vendor/three.module.min.js';

const PI2 = Math.PI * 2, azar = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const geo = (P, N, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (I) g.setIndex(I); if (!N) g.computeVertexNormals(); g.userData.keep = true; return g; };

// ---------- El dibujo de las hojas: cuatro ramilletes en una sola imagen ----------
// 0: hojas redondas · 1: hojas de punta · 2: hojitas y brotes · 3: agujas que cuelgan (los pinos)
let tex = null;
export function hojasTex() {
  if (tex) return tex;
  const cv = document.createElement('canvas'), S = 128; cv.width = cv.height = S * 2; const x = cv.getContext('2d'), R = azar(4);
  const hoja = (l, w, c, punta) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); if (punta) { x.quadraticCurveTo(l * 0.35, -w, l, 0); x.quadraticCurveTo(l * 0.35, w, 0, 0); } else { x.bezierCurveTo(l * 0.22, -w * 1.25, l * 0.92, -w * 1.1, l, 0); x.bezierCurveTo(l * 0.92, w * 1.1, l * 0.22, w * 1.25, 0, 0); } x.fill(); x.strokeStyle = 'rgba(150,150,150,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(l * 0.1, 0); x.lineTo(l * 0.85, 0); x.stroke(); };
  const en = (i, f) => { x.save(); x.beginPath(); x.rect((i % 2) * S, (i >> 1) * S, S, S); x.clip(); x.translate((i % 2 + 0.5) * S, ((i >> 1) + 0.5) * S); f(); x.restore(); }, gris = (v) => `rgb(${v},${v},${v})`;
  en(0, () => { for (let i = 0; i < 8; i++) { x.save(); x.rotate(i / 8 * PI2 + R() * 0.3); x.translate(5, 0); hoja(47 + R() * 10, 13 + R() * 3, gris(214 + (i % 3) * 20), 0); x.restore(); } });
  en(1, () => { for (let i = 0; i < 10; i++) { x.save(); x.rotate(i / 10 * PI2 + R() * 0.3); x.translate(3, 0); hoja(50 + R() * 11, 15 + R() * 4, gris(208 + (i % 3) * 22), 1); x.restore(); } });
  en(2, () => { for (let i = 0; i < 26; i++) { const a = R() * PI2, r = Math.sqrt(R()) * 44; x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); x.rotate(a + (R() - 0.5)); hoja(17 + R() * 7, 6.5 + R() * 2, gris(205 + (i % 4) * 16), 0); x.restore(); } });
  en(3, () => { for (let i = 0; i < 17; i++) { const u = (i + 0.5) / 17 * 2 - 1; x.save(); x.translate(u * 56, -58); x.rotate(Math.PI / 2 - u * 0.35 + (R() - 0.5) * 0.15); hoja(82 + (i % 3) * 14 + R() * 12, 7.5, gris(200 + (i % 3) * 24), 1); x.restore(); } });
  tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2; return tex;
}
const UV = (c, m = 0.03) => { const a = (c % 2) * 0.5 + m, b = 1 - (c >> 1) * 0.5 - m; return [a, b - 0.5 + 2 * m, a + 0.5 - 2 * m, b]; };   // [u0, v0, u1, v1]

// ---------- Copas ----------
// n tarjetas con hojas repartidas por una bola de radio 1: sus normales son las de la bola, así la copa se ilumina como una masa blanda
const bolas = new Map();
export function bolaHojas(n = 26, dib = 0, tam = 0.62, sem = 1) {
  const k = `${n}|${dib}|${tam}|${sem}`; if (bolas.has(k)) return bolas.get(k);
  const P = [], N = [], U = [], I = [], R = azar(sem * 91 + n), v = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = new THREE.Vector3(), g = Math.PI * (3 - Math.sqrt(5)), [u0, v0, u1, v1] = UV(dib);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 1.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * g + sem; v.set(Math.cos(a) * r, y, Math.sin(a) * r).normalize();   // (por debajo del todo no se ponen: no se ven)
    d.set(v.x + (R() - 0.5) * 0.9, v.y + (R() - 0.5) * 0.9, v.z + (R() - 0.5) * 0.9).normalize(); q.setFromUnitVectors(z, d).multiply(q2.setFromAxisAngle(z, R() * PI2)); const s = tam * (0.82 + R() * 0.4), o = P.length / 3;
    for (const [a1, b1] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { p.set(a1 * s, b1 * s, 0).applyQuaternion(q).addScaledVector(v, 1.0); P.push(p.x, p.y, p.z); N.push(v.x, v.y * 0.9 + 0.1, v.z); }
    U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const b = geo(P, N, U, I); bolas.set(k, b); return b;
}
// Flecos de agujas alrededor del borde de un cono de radio 1 y alto 1 centrado en el origen (los pisos de un pino)
export function flecoPino(n = 9, sem = 1) {
  const k = `p${n}|${sem}`; if (bolas.has(k)) return bolas.get(k);
  const P = [], N = [], U = [], I = [], R = azar(sem * 7), [u0, v0, u1, v1] = UV(3, 0.015);
  for (const [f, y0, w, l] of [[1, -0.44, 0.42, 0.42], [0.62, -0.04, 0.34, 0.36]]) for (let i = 0; i < (f < 1 ? n - 3 : n); i++) {
    const m = f < 1 ? n - 3 : n, a = (i + R() * 0.3) / m * PI2 + f, c = Math.cos(a), s = Math.sin(a), o = P.length / 3, r0 = f * 0.86, r1 = f * 1.16;
    for (const [e, t] of [[-1, 1], [1, 1], [1, 0], [-1, 0]]) { const r = t ? r1 : r0, y = y0 + (t ? -l * 0.42 : l * 0.4); P.push(c * r - s * w * e, y, s * r + c * w * e); N.push(c * 0.8, 0.6, s * 0.8); }
    U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const b = geo(P, N, U, I); bolas.set(k, b); return b;
}

// ---------- Hierba ----------
// Una mata de briznas curvas (alto 1 más o menos). El atributo h va de 0 en la raíz a 1 en la punta: con él se mueve el viento y se aclara la punta
export function mataGeo(n = 6, ancho = 0.056, alto = 0.37, sem = 1) {
  const P = [], H = [], I = [], R = azar(sem * 13);
  for (let i = 0; i < n; i++) { const a = i / n * PI2 + 0.4 + R() * 0.4, l = alto * (0.72 + (i % 3) * 0.27), dx = Math.cos(a), dz = Math.sin(a), o = P.length / 3, inc = 0.16 + (i % 2) * 0.12, f = (k, s, y) => { P.push(dx * (0.04 + inc * k * k) - dz * ancho * s, y, dz * (0.04 + inc * k * k) + dx * ancho * s); H.push(k); }; f(0, 1, -0.05); f(0, -1, -0.05); f(0.55, 0.8, l * 0.6); f(0.55, -0.8, l * 0.6); f(1, 0, l); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
  const g = geo(P, P.map((_, i) => (i % 3 === 1 ? 1 : 0)), null, I); g.setAttribute('h', new THREE.Float32BufferAttribute(H, 1)); return g;
}
/** Reparte puntos sin amontonarlos (Poisson): vale(x, z) devuelve lo juntos que pueden ir (o 0 si ahí no) y se dejan como mucho max. */
export function reparte(x0, z0, x1, z1, max, vale, R = Math.random, tope = 9) {
  const q = 1.1, rej = new Map(), out = [], cl = (a, b) => a * 4096 + b;
  for (let i = 0; i < max * tope && out.length < max; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), r = vale(x, z); if (!r) continue; const a = Math.floor(x / q) + 2048, b = Math.floor(z / q) + 2048, k = Math.ceil(r / q); let ok = true; for (let u = -k; u <= k && ok; u++) for (let v = -k; v <= k && ok; v++) { const l = rej.get(cl(a + u, b + v)); if (l) for (const m of l) if (Math.hypot(m[0] - x, m[1] - z) < r) { ok = false; break; } } if (!ok) continue; const m = [x, z]; out.push(m); const c = cl(a, b); if (!rej.has(c)) rej.set(c, []); rej.get(c).push(m); }
  return out;
}

// ---------- Hoja de palma ----------
// Sale del origen hacia +x y cae. Los bordes van cortados en puntas, como las de verdad
export function palma(len = 1.9, wid = 0.42, drop = 0.7, n = 9) {
  const P = [], nervio = (u) => [len * u, 0.17 * len * u * (1.25 - u) - drop * u * u, 0], ancho = (u) => wid * (1 - 0.8 * u) * (0.5 + 0.68 * Math.sin(Math.min(1, u * 1.06) * Math.PI)), tri = (a, b, c) => P.push(...a, ...b, ...c);
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, a = nervio(u), b = nervio(v), m = Math.min(1, v + 0.07), p = nervio(m), c = nervio((u + v) / 2), w0 = ancho(u + 0.02) * 0.62, w1 = ancho(v) * 1.06 + 0.02; for (const s of [1, -1]) { const e = [c[0] - len * 0.01, c[1] - w0 * 0.3, s * w0], f = [p[0], p[1] - w1 * 0.46, s * w1]; if (s > 0) { tri(a, e, b); tri(b, e, f); } else { tri(a, b, e); tri(b, f, e); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}

// ---------- Árbol que se ramifica ----------
// Cada rama se parte en otras más cortas y finas. Devuelve las ramas ([de, a, grosor]) y dónde va cada bola de hojas ([x, y, z, radio])
export function arbolFractal(sem = 1, { alto = 2, grosor = 0.34, niveles = 3, abre = 0.62, copa = 0.85 } = {}) {
  const R = azar(sem * 53), ramas = [], copas = [], X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const crece = (p, d, l, g, k) => {
    const b = p.clone().addScaledVector(d, l); ramas.push([p.clone(), b.clone(), g]); if (k <= 0) { copas.push([b.x, b.y + copa * 0.2, b.z, copa * (0.85 + R() * 0.35)]); return; }
    const n = k === niveles ? 3 : 2 + (R() < 0.45 ? 1 : 0), a0 = R() * PI2; for (let i = 0; i < n; i++) { const a = a0 + i / n * PI2 + (R() - 0.5) * 0.5, e = abre * (0.72 + R() * 0.5), q = d.clone().applyAxisAngle(X.clone().applyAxisAngle(Y, a), e); q.y = Math.max(q.y, 0.16); crece(b, q.normalize(), l * (0.62 + R() * 0.16), g * 0.62, k - 1); }
    if (k < niveles) copas.push([b.x, b.y + copa * 0.35, b.z, copa * 0.9]);
  };
  crece(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3((R() - 0.5) * 0.16, 1, (R() - 0.5) * 0.16).normalize(), alto, grosor, niveles - 1);
  return { ramas, copas };
}
