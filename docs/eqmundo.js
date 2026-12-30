// Mundo de Equilibrio Mortal: un desfiladero de pilares de roca sobre un mar de nubes, con cascadas, casitas,
// arcos de piedra por los que pasa la cuerda, montañas lejanas, globos y pájaros. Todo va fundido en pocas mallas.
import * as THREE from './vendor/three.module.min.js';
import { toon, mesh, G, fuse } from './scene.js';
import { LZ, domo } from './luz.js';
import { bag as saco, LUZ, PAL } from './mg-mates.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const noOut = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
const LEAF = new THREE.IcosahedronGeometry(1, 1), STONE = new THREE.DodecahedronGeometry(1, 0), CONE8 = new THREE.ConeGeometry(1, 1, 8), CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8), TAPER = new THREE.CylinderGeometry(0.72, 1, 1, 8), PUFF = new THREE.SphereGeometry(1, 13, 8), PUFFN = new THREE.SphereGeometry(1, 22, 12);
for (const g of [LEAF, STONE, CONE8, CYL8, TAPER, PUFF, PUFFN]) g.userData.keep = true;

const NOISE = `
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }`;

export function buildMundo(S, { W, SNOW, seed = 7 }) {
  let sd = (seed % 2147483646) + 1;
  const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, rr = (a, b) => a + rnd() * (b - a), pick = (l) => l[Math.floor(rnd() * l.length)];
  const time = { value: 0 }, run = { value: 0 };
  const C = SNOW
    ? { top: '#7f98bd', mid: '#aebfd8', low: '#d5dfec', m1: '#8fa3c0', m2: '#a3b4cd', grass: '#f4f8ff', grass2: '#e3ecf8', rock: ['#8d8f9d', '#7c7e8e', '#9b9dab'], leaf: ['#dfeaf5', '#cfe0ee', '#f4f9ff'], pine: ['#5f9a86', '#e9f2fa'] }
    : { top: '#3f9df0', mid: '#8fd6ff', low: '#e6f8ff', m1: '#6fb0dc', m2: '#93cbea', grass: '#58c86a', grass2: '#7ddc6e', rock: ['#b98f6c', '#a37a5a', '#cba27c'], leaf: ['#3fae5a', '#58c46a', '#2f9a52'], pine: ['#2f8f5a', '#3fa66a'] };

  // ---------- cielo de la hora que sea (luz.js) y, delante, dos filas de montañas entre bruma ----------
  {
    const m = noOut(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, transparent: true, uniforms: { uHor: LZ.uHor, uTin: LZ.uTin, c: { value: new THREE.Color(C.low) }, m1: { value: new THREE.Color(C.m1) }, m2: { value: new THREE.Color(C.m2) } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 uHor,uTin,c,m1,m2; varying vec3 vD;${NOISE}
float ridge(float x,float s){ return abs(fract(x*0.5)-0.5)*1.3+abs(fract(x*1.13+s)-0.5)*0.6+vn(vec2(x*5.,s))*0.16; }
void main(){ vec3 d=normalize(vD); float e=d.y, az=atan(d.x,-d.z);
  vec3 br=mix(uHor,c*uTin,0.35),col=br; float al=0.75*(1.-smoothstep(-0.05,0.16,e));
  float r2=0.015+ridge(az*3.1+0.4,0.3)*0.135, r1=-0.03+ridge(az*4.3+1.7,0.71)*0.12;
  if(e<r2){ col=mix(m2,vec3(1.),smoothstep(r2-0.035,r2-0.02,e+0.012*sin(az*90.))*0.85)*uTin; col=mix(br,mix(col,uHor,0.12),smoothstep(-0.05,0.09,e)); al=1.; }
  if(e<r1){ col=mix(br,m1*uTin,smoothstep(-0.07,0.06,e)); al=1.; }
  gl_FragColor=vec4(col,al);
  #include <colorspace_fragment>
}` }));
    const o = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), m); o.renderOrder = -5; o.frustumCulled = false; S.add(domo(), o);
  }

  // ---------- mar de nubes ----------
  {
    const m = noOut(new THREE.ShaderMaterial({ transparent: true, uniforms: { time, run, uHor: LZ.uHor, uTin: LZ.uTin, uMid: LZ.uMid, hi: { value: new THREE.Color(SNOW ? '#e9f0fa' : '#ffffff') }, lo: { value: new THREE.Color(SNOW ? '#aebfd8' : '#a9d8f5') }, far: { value: new THREE.Color(C.low) } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform float time,run; uniform vec3 hi,lo,far,uHor,uTin,uMid; varying vec3 vW;${NOISE}
void main(){ vec2 p=vec2(vW.x,vW.z-run)*0.085; float n=vn(p+time*0.02)*0.58+vn(p*2.3-time*0.03)*0.28+vn(p*5.1)*0.14;
  vec3 col=mix(mix(lo*uTin,uHor,0.25),mix(hi*uTin,uHor,0.12),smoothstep(0.34,0.44,n)*0.55+smoothstep(0.52,0.6,n)*0.45);
  float d=length(vW.xz); col=mix(col,mix(uHor,far*uTin,0.35),smoothstep(50.,150.,d)); gl_FragColor=vec4(col,1.-smoothstep(170.,205.,d));
  #include <colorspace_fragment>
}` }));
    const o = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), m); o.rotation.x = -Math.PI / 2; o.position.set(0, -19, -40); o.renderOrder = -4; S.add(o);
  }

  // Cosas que se alejan según avanzan los animales y vuelven a salir por delante
  const scroll = [];
  const add = (o, min, span) => { S.add(o); scroll.push({ o, z0: o.position.z, min, span, lod: o.userData.lod }); return o; };

  // ---------- nubes sueltas ----------
  const cm = toon('#ffffff', { outline: false }), cs = toon(SNOW ? '#c5d2e6' : '#d2ebfb', { outline: false });
  const clouds = Array.from({ length: 4 }, () => {
    const s = rr(3.4, 5.6), L = [[0, 0, 0, s * 1.4, s * 0.55, s], [s * 0.95, s * 0.1, rr(-1, 1), s * 0.85, s * 0.42, s * 0.8], [-s * 0.9, s * 0.05, rr(-1, 1), s * 0.8, s * 0.38, s * 0.7], [s * 0.2, s * 0.42, -0.4, s * 0.75, s * 0.42, s * 0.7]];
    return [PUFFN, PUFF].map((g) => { const o = new THREE.Group(); for (const [x, y, z, a, b, c] of L) { o.add(mesh(g, cm, [x, y, z], [a, b, c])); o.add(mesh(g, cs, [x, y - b * 0.28, z], [a * 0.97, b * 0.82, c * 0.97])); } fuse(o); return o; });
  });
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group(), [near, far] = clouds[i % 4].map((o) => o.clone());
    g.add(near, far); g.userData.lod = [near, far]; g.position.set(rr(-46, 46), rr(-17, -11), -130 + (i / 16) * 150); g.rotation.y = rr(0, 6.3);
    add(g, -130, 150);
  }

  // ---------- pilares de roca ----------
  const water = noOut(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time, uTin: LZ.uTin }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float time; uniform vec3 uTin; varying vec2 vUv;${NOISE}
void main(){ float n=vn(vec2(vUv.x*7.,vUv.y*5.+time*2.6)), s=smoothstep(0.52,0.62,n); vec3 col=mix(vec3(0.38,0.78,0.96),vec3(1.),s*0.85); float e=smoothstep(0.,0.16,vUv.x)*smoothstep(1.,0.84,vUv.x); col=mix(vec3(1.),col,smoothstep(0.1,0.32,min(vUv.x,1.-vUv.x))); gl_FragColor=vec4(col*mix(uTin,vec3(1.),0.12),e*smoothstep(0.,0.3,vUv.y)*0.95);
  #include <colorspace_fragment>
}` }));
  const T = (c, o) => toon(c, o);
  // Columna de estratos: cada capa con su radio y su tono, bordes irregulares y musgo en los salientes
  const strata = (g, r, h, y1, sx = 1, sz = 1) => {
    let y = y1, k = 0, f = 1;
    while (y > y1 - h) {
      const t = rr(1.1, 2.6), geo = new THREE.CylinderGeometry(r * f, r * (f + rr(-0.05, 0.09)), t, 10, 1), P = geo.attributes.position, off = rr(0, 9);
      for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), w = 1 + 0.085 * Math.sin(a * 3 + off) + 0.06 * Math.sin(a * 5 + off * 2); P.setX(i, P.getX(i) * w * sx); P.setZ(i, P.getZ(i) * w * sz); }
      geo.computeVertexNormals();
      g.add(mesh(geo, T(C.rock[k % 3]), [0, y - t / 2, 0]));
      if (k && rnd() < 0.55) { const a = rr(0, 6.28); g.add(mesh(LEAF, T(pick([C.grass, C.grass2])), [Math.cos(a) * r * f * sx * 0.96, y + 0.05, Math.sin(a) * r * f * sz * 0.96], [r * 0.3, 0.22, r * 0.24])); }
      y -= t; k++; f = Math.max(0.66, 0.9 + 0.13 * Math.sin(k * 1.9 + off));
    }
  };
  const cap = (g, r, y, sx = 1, sz = 1) => {
    g.add(mesh(G.cyl, T(C.grass), [0, y + 0.12, 0], [r * 1.1 * sx, 0.55, r * 1.1 * sz])); g.add(mesh(G.half, T(C.grass2), [0, y + 0.32, 0], [r * 1.02 * sx, r * 0.16, r * 1.02 * sz]));
    const n = Math.round(r * 5); for (let i = 0; i < n; i++) { const a = i / n * 6.283, l = rr(0.4, 1.2); g.add(mesh(CONE8, T(C.grass), [Math.cos(a) * r * 1.02 * sx, y - l * 0.38, Math.sin(a) * r * 1.02 * sz], [r * 0.2, l, r * 0.2], [Math.PI, 0, 0])); }
  };
  const tree = (g, x, y, z, s) => {
    if (SNOW || rnd() < 0.45) { g.add(mesh(CYL8, T('#7b4f30'), [x, y + s * 0.35, z], [s * 0.13, s * 0.8, s * 0.13])); for (let k = 0; k < 3; k++) { g.add(mesh(CONE8, T(C.pine[0]), [x, y + s * (0.95 + k * 0.5), z], [s * (0.72 - k * 0.17), s * 0.85, s * (0.72 - k * 0.17)], [0, k, 0])); if (SNOW) g.add(mesh(CONE8, T(C.pine[1]), [x, y + s * (1.12 + k * 0.5), z], [s * (0.5 - k * 0.12), s * 0.55, s * (0.5 - k * 0.12)], [0, k, 0])); } return; }
    const c = rnd() < 0.3 ? ['#ff9cc0', '#ffb7d2', '#ff86ae'] : C.leaf;
    g.add(mesh(TAPER, T('#8a5a38'), [x, y + s * 0.5, z], [s * 0.15, s * 1.1, s * 0.15], [0, 0, rr(-0.12, 0.12)]));
    for (const [a, b, d, q] of [[0, 1.35, 0, 0.72], [0.48, 1.1, 0.15, 0.5], [-0.45, 1.15, -0.1, 0.52], [0.05, 1.05, 0.45, 0.48]]) { const k = pick(c), P = [x + a * s, y + b * s, z + d * s], Z = [q * s, q * s * 0.86, q * s], G0 = [rr(0, 3), rr(0, 3), 0]; g.add(mesh(LEAF, T(k), P, Z, G0)); (g.H ||= saco(LUZ.dia)).add(LEAF, k, P, Z, [0, G0[1], 0], { low: c === C.leaf ? PAL.copaBaja : PAL.rosaBaja, hoja: 0, solo: true }); }
  };
  const hojas = (g) => { const h = g.H?.copas(); if (h) { h.name = 'hojas'; g.add(h); } };
  const house = (g, x, y, z, s, ry) => {
    const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = ry; h.scale.setScalar(s);
    h.add(mesh(G.box, T('#fff1d8'), [0, 0.6, 0], [1.5, 1.2, 1.2])); h.add(mesh(G.box, T('#a8734a'), [0, 0.06, 0], [1.66, 0.2, 1.36]));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) h.add(mesh(G.box, T('#8a5a38'), [sx * 0.72, 0.62, sz * 0.58], [0.14, 1.2, 0.14]));
    const c = pick(['#ff6b5a', '#4f8cff', '#ff9b3d']);
    for (let k = 0; k < 3; k++) h.add(mesh(new THREE.ConeGeometry(1, 1, 4), T(SNOW && k === 2 ? '#ffffff' : c), [0, 1.4 + k * 0.32, 0], [1.5 - k * 0.4, 0.55, 1.3 - k * 0.34], [0, Math.PI / 4, 0]));
    h.add(mesh(G.box, T('#7b4b2a'), [0, 0.42, 0.61], [0.4, 0.75, 0.06])); for (const sx of [-0.48, 0.48]) { h.add(mesh(G.box, T('#8a5a38'), [sx, 0.75, 0.61], [0.36, 0.36, 0.05])); h.add(mesh(G.box, T('#ffe08a', { outline: false }), [sx, 0.75, 0.64], [0.25, 0.25, 0.04])); }
    g.add(h);
  };
  const pillar = (kind) => {
    const g = new THREE.Group(), r = rr(2.9, 4.4), h = 26, y = 0, sx = rr(0.9, 1.25), sz = rr(0.85, 1.15);
    strata(g, r, h, y, sx, sz); cap(g, r, y, sx, sz);
    const top = y + 0.42;
    if (kind === 1) house(g, -r * 0.1, top, r * 0.1, r * 0.42, rr(-0.5, 0.5));
    if (kind === 2) {   // columna partida: un segundo pico más alto detrás
      const q = new THREE.Group(); strata(q, r * 0.5, 7, y + 5.4); cap(q, r * 0.5, y + 5.4); tree(q, 0, y + 5.7, 0, r * 0.3); hojas(q); q.position.set(r * 0.35, 0, -r * 0.35); g.add(q);
    }
    const n = kind === 1 ? 3 : 4; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rr(-0.4, 0.4), d = r * rr(0.5, 0.78); if (kind === 2 && a > 4 && a < 6) continue; tree(g, Math.cos(a) * d * sx, top - 0.1, Math.sin(a) * d * sz, r * rr(0.24, 0.4)); }
    for (let i = 0; i < 7; i++) { const a = rr(0, 6.28), d = r * rr(0.3, 0.95), x = Math.cos(a) * d * sx, z = Math.sin(a) * d * sz; if (i < 3) g.add(mesh(STONE, T(C.rock[i]), [x, top + 0.05, z], rr(0.2, 0.42), [rr(0, 3), rr(0, 3), 0])); else g.add(mesh(LEAF, T(SNOW ? '#ffffff' : pick(['#ff6fa3', '#ffd23f', '#ffffff', C.leaf[1]]), { outline: false }), [x, top + 0.12, z], rr(0.1, 0.24))); }
    if (!SNOW) for (let i = 0; i < 9; i++) { const a = rr(-0.4, 3.5), l = rr(1.6, 5); g.add(mesh(G.box, T(pick(C.leaf), { outline: false }), [Math.cos(a) * r * 1.09 * sx, y - l / 2, Math.sin(a) * r * 1.09 * sz], [0.13, l, 0.1], [0, -a, 0])); }
    fuse(g); hojas(g);
    if (kind === 0 && !SNOW) { const w = r * 0.62, f = new THREE.Mesh(new THREE.PlaneGeometry(w, 21, 1, 1), water); f.position.set(0, y - 10.2, r * 1.16 * sz); g.add(f); const f2 = new THREE.Mesh(new THREE.PlaneGeometry(w, r * 0.7), water); f2.rotation.x = -Math.PI / 2; f2.position.set(0, top + 0.12, r * 0.82 * sz); g.add(f2); }
    if (kind === 0 && SNOW) for (let i = 0; i < 5; i++) g.add(mesh(CONE8, T('#d8f0ff', { outline: false }), [-r * 0.5 + i * r * 0.25, y - 1.4 - (i % 2), r * 1.05 * sz], [0.24, 3 + (i % 3), 0.24], [Math.PI, 0, 0]));
    return g;
  };
  const kinds = [0, 1, 2, 3, 0, 2].map((k) => pillar(k));
  for (let i = 0; i < 12; i++) {
    const g = kinds[i % 6].clone(), side = i % 2 ? 1 : -1;
    g.position.set(side * (W / 2 + rr(10, i % 4 < 2 ? 15 : 30)), rr(-5, 2.5), -134 + (i / 12) * 152); if (i % 6 !== 0 && i % 6 !== 4) g.rotation.y = rr(-0.6, 0.6); else g.rotation.y = side * -0.55;
    add(g, -134, 152);
  }

  // ---------- arco de piedra con banderines por el que pasa la cuerda ----------
  {
    const g = new THREE.Group(), R = W / 2 + 5.4, H = 9.4;
    for (const s of [-1, 1]) { const q = new THREE.Group(); strata(q, 2.1, 25, H - 4.4, 1, 1.1); q.position.x = s * R; g.add(q); }
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, x = Math.cos(a) * R, y = H - 4.6 + Math.sin(a) * 4.6; g.add(mesh(STONE, T(C.rock[i % 3]), [x, y, rr(-0.3, 0.3)], [1.75, 1.5, 1.7], [rr(0, 3), rr(0, 3), a])); if (i > 1 && i < 11) g.add(mesh(LEAF, T(i % 2 ? C.grass : C.grass2), [x, y + 1.15, 0], [1.35, 0.55, 1.45])); }
    for (const s of [-0.62, 0.55]) tree(g, s * R, H - 4.6 + Math.sqrt(1 - s * s) * 4.6 + 1.3, 0, 1.1);
    const col = ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76'], N = 15; let p = null;
    for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = u * (R - 1.5), y = H - 4.3 + (u * u - 1) * -0.2 - (1 - u * u) * 0.9 + 1.1; if (p) { const d = V(x - p.x, y - p.y, 0), l = d.length(); g.add(mesh(G.box, T('#fff4dc', { outline: false }), [(x + p.x) / 2, (y + p.y) / 2, 1.4], [l, 0.06, 0.06], [0, 0, Math.atan2(d.y, d.x)])); g.add(mesh(CONE8, T(col[i % 4], { outline: false }), [(x + p.x) / 2, (y + p.y) / 2 - 0.36, 1.4], [0.26, 0.66, 0.05], [Math.PI, 0, 0])); } p = { x, y }; }
    if (!SNOW) for (let i = 0; i < 12; i++) { const a = rr(0.5, 2.6), l = rr(0.8, 2.2); g.add(mesh(G.box, T(pick(C.leaf), { outline: false }), [Math.cos(a) * R * 0.95, H - 4.6 + Math.sin(a) * 4 - l / 2, rr(-1, 1)], [0.14, l, 0.1])); }
    fuse(g); hojas(g); g.position.z = -58; add(g, -140, 156);
  }

  // ---------- globos aerostáticos y pájaros ----------
  const balloons = [];
  if (!SNOW) for (const [x, y, z, a, b, k] of [[-19, 11, -72, '#ff5a8a', '#fff4dc', 0], [23, 15, -92, '#3f8cff', '#ffe14d', 2], [9, 21, -118, '#ff9b3d', '#ffffff', 4]]) {
    const g = new THREE.Group();
    for (let i = 0; i < 10; i++) g.add(mesh(new THREE.SphereGeometry(3, 2, 10, i * Math.PI / 5, Math.PI / 5), T(i % 2 ? a : b), [0, 0, 0], [1, 1.12, 1]));
    g.add(mesh(CYL8, T(a), [0, -3.15, 0], [0.85, 0.45, 0.85])); g.add(mesh(G.box, T('#b9824a'), [0, -4.9, 0], [1.2, 0.9, 1.2])); g.add(mesh(G.box, T('#8a5a38'), [0, -4.45, 0], [1.36, 0.16, 1.36])); for (const sx of [-0.52, 0.52]) for (const sz of [-0.52, 0.52]) g.add(mesh(G.box, T('#8a5a38', { outline: false }), [sx, -3.9, sz], [0.05, 1.3, 0.05]));
    fuse(g); g.position.set(x, y, z); S.add(g); balloons.push({ g, x, y, k });
  }
  const birds = (() => {
    const v = [], w = [], tri = (...q) => { for (const a of q) { v.push(...a); w.push(Math.abs(a[0])); } };
    for (const s of [-1, 1]) { tri([0, 0, 0.3], [s * 0.75, 0.05, 0.08], [0, 0, -0.2]); tri([s * 0.75, 0.05, 0.08], [s * 1.5, 0, -0.3], [s * 0.6, 0.05, -0.2]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(w, 1));
    const m = noOut(new THREE.MeshBasicMaterial({ color: SNOW ? '#4d5a78' : '#ffffff', side: THREE.DoubleSide }));
    m.onBeforeCompile = (h) => { h.uniforms.time = time; h.vertexShader = 'attribute float w; uniform float time;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += sin(time * 7. + instanceMatrix[3].x * 1.7) * w * 0.4;'); };
    const im = new THREE.InstancedMesh(g, m, 11), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    for (let i = 0; i < 11; i++) { const r = Math.ceil(i / 2), s = i % 2 ? 1 : -1; im.setMatrixAt(i, M.compose(V(s * r * 1.5, rr(-0.3, 0.3), r * 1.3), Q, V(1, 1, 1))); }
    im.frustumCulled = false; S.add(im); return im;
  })();

  // ---------- plataforma de salida ----------
  const deck = new THREE.Group();
  {
    const D = W + 3.6, wood = ['#c58d57', '#b87f4a', '#d19a63', '#ad7543'];
    for (let x = -D / 2 + 0.3, k = 0; x < D / 2; x += 0.6, k++) deck.add(mesh(G.box, T(wood[(k * 3) % 4]), [x, -0.2 - (k % 3) * 0.012, 2.6 + (k % 2) * 0.09], [0.56, 0.22, 5.5]));
    deck.add(mesh(G.box, T('#7a4f30', { outline: false }), [0, -0.31, 2.6], [D - 0.2, 0.06, 5.3]));
    for (const z of [0.4, 2.6, 4.8]) deck.add(mesh(G.box, T('#8a5a38'), [0, -0.42, z], [D, 0.24, 0.3]));
    for (const sx of [-1, 1]) {
      const x = sx * (D / 2 - 0.1);
      for (const z of [0.15, 1.9, 3.65, 5.3]) { deck.add(mesh(CYL8, T('#8a5a38'), [x, 0.35, z], [0.1, 1.3, 0.1])); deck.add(mesh(G.sphere, T('#ffd23f'), [x, 1.05, z], 0.13)); }
      for (const z of [1.02, 2.78, 4.48]) for (const y of [0.42, 0.82]) deck.add(mesh(CYL8, T('#f3e3bf'), [x, y - 0.06, z], [0.045, 1.75, 0.045], [Math.PI / 2, 0, 0]));
      // Poste alto con farol y gallardete
      deck.add(mesh(CYL8, T('#ff3d7f'), [sx * (W / 2 + 1.2), 1.3, 0.1], [0.12, 3, 0.12])); for (let k = 0; k < 4; k++) deck.add(mesh(CYL8, T('#ffffff'), [sx * (W / 2 + 1.2), 0.3 + k * 0.72, 0.1], [0.126, 0.24, 0.126]));
      deck.add(mesh(G.sphere, T('#ffd23f'), [sx * (W / 2 + 1.2), 2.95, 0.1], 0.22)); deck.add(mesh(G.box, T('#8a5a38'), [sx * (W / 2 + 0.92), 2.4, 0.1], [0.56, 0.08, 0.08])); deck.add(mesh(G.box, T('#ffe08a', { outline: false }), [sx * (W / 2 + 0.68), 2.12, 0.1], [0.24, 0.32, 0.24])); deck.add(mesh(CONE8, T('#e0483f'), [sx * (W / 2 + 0.68), 2.36, 0.1], [0.24, 0.2, 0.24]));
      deck.add(mesh(G.box, T('#b9824a'), [sx * (W / 2 + 1.05), 0.27, 4.4], [0.72, 0.72, 0.72], [0, 0.3, 0])); deck.add(mesh(CYL8, T('#a8643a'), [sx * (W / 2 + 0.95), 0.3, 3.4], [0.34, 0.8, 0.34])); for (const y of [0.1, 0.52]) deck.add(mesh(CYL8, T('#5a5470'), [sx * (W / 2 + 0.95), y, 3.4], [0.36, 0.08, 0.36]));
    }
    const q = new THREE.Group(); strata(q, W / 2 + 2.6, 26, -0.75, 1, 4.4 / (W / 2 + 2.6)); q.position.z = 6.2; deck.add(q);
    for (let i = 0; i < 9; i++) deck.add(mesh(LEAF, T(i % 2 ? C.grass : C.grass2), [-D / 2 + i * D / 8, -0.72, 1.6 + (i % 3) * 0.25], [1, 0.34, 0.6]));
    deck.add(mesh(G.half, T(C.grass), [0, -0.7, 8.2], [W / 2 + 3, 0.5, 3.2]));
    fuse(deck); S.add(deck);
  }

  return (dist, t) => {
    time.value = t; run.value = dist;
    for (const s of scroll) {
      const z = s.min + (((s.z0 + dist - s.min) % s.span) + s.span) % s.span;
      s.o.position.z = z;
      if (s.lod) { const near = z > -45; s.lod[0].visible = near; s.lod[1].visible = !near; }
    }
    deck.position.z = dist; deck.visible = dist < 26;
    for (const b of balloons) { b.g.position.x = b.x + Math.sin(t * 0.1 + b.k) * 5; b.g.position.y = b.y + Math.sin(t * 0.5 + b.k) * 0.8; b.g.rotation.y = t * 0.06; }
    const u = (t * 0.035) % 1; birds.position.set(-60 + u * 120, 9 + Math.sin(t * 0.4) * 1.5, -46); birds.rotation.y = Math.PI / 2;
  };
}
