// El laberinto (todos contra todos o 1 contra 1): la pantalla se parte y cada uno recorre su propio laberinto de setos, pero el dibujo es el mismo para todos.
// Hay 90 segundos para encontrar la salida. Se gana por orden de llegada; quienes no salen empatan y se reparten los premios que quedan.
// Las huellas de cada uno se quedan marcadas y en su móvil se dibuja el mapa de lo que ya ha recorrido. A los 60 segundos sale una flecha que señala la salida.
// Versión sorpresa «Madrigueras» (mg.vr = 1): los callejones tienen madrigueras y se sale por la otra del mismo color.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, motes, paint, skin, D, LD } from './mg-mates.js';
import { animateAnimal } from './scene.js';
import { sfx, tone } from './sfx.js';
import { rand, clamp, lerp, vibrate, esc, confetti } from './mgkit.js';
import { css, splats, trot, giro, mandoCorre, estado, aviso, partida } from './mgequipo.js';
import { SOL, lisa, isla, pintaArena, figuras, nivel, partido } from './mgisla.js';
import { decorado, cieloCoco, LUZ } from './decor.js';

const NX = 11, NZ = 9, C = 2.3, GR = 0.36, ALTO = 1, R = 0.36, VEL = 3.3, TOPE = 90, PISTA = 60;   // casillas, lo que mide cada una, medio grueso y alto del seto, radio del personaje, velocidad, segundos y cuándo sale la flecha
const IDEAL = 58, COLM = ['#ff5fa2', '#3fb4ff', '#ffd23f'], ZONA = ['#ff7fb0', '#ffe066', '#ffffff', '#8fd0ff'];   // casillas que anda de media quien no conoce el camino; colores de las madrigueras y de las flores de cada esquina
const id = (i, j) => j * NX + i, CX = (c) => ((c % NX) - (NX - 1) / 2) * C, CZ = (c) => (Math.floor(c / NX) - (NZ - 1) / 2) * C, LADO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const junto = (c, k) => { const i = (c % NX) + LADO[k][0], j = Math.floor(c / NX) + LADO[k][1]; return i >= 0 && i < NX && j >= 0 && j < NZ ? id(i, j) : -1; }, alguna = (l) => l[Math.floor(Math.random() * l.length)];

// ---------- El dibujo del laberinto: siempre distinto, con salida segura y ni muy fácil ni muy difícil ----------
function pasos(L, de) { const d = new Array(NX * NZ).fill(999), q = [de]; d[de] = 0; for (let h = 0; h < q.length; h++) { const c = q[h], l = [...L.ab[c]]; if (L.tun.has(c)) l.push(L.tun.get(c)); for (const v of l) if (d[v] > d[c] + 1) { d[v] = d[c] + 1; q.push(v); } } return d; }
function traza(vr) {
  const L = { ab: Array.from({ length: NX * NZ }, () => new Set()), ini: id((NX - 1) / 2, (NZ - 1) / 2), tun: new Map(), sal: -1, k: 0 }, vis = new Set([L.ini]), pila = [L.ini], abre = (a, b) => { L.ab[a].add(b); L.ab[b].add(a); };
  while (pila.length) { const c = pila[pila.length - 1], l = [0, 1, 2, 3].map((k) => junto(c, k)).filter((v) => v >= 0 && !vis.has(v)); if (!l.length) { pila.pop(); continue; } const v = alguna(l); abre(c, v); vis.add(v); pila.push(v); }
  for (let c = 0; c < L.ab.length; c++) if (L.ab[c].size === 1 && c !== L.ini && Math.random() < 0.35) { const l = [0, 1, 2, 3].map((k) => junto(c, k)).filter((v) => v >= 0 && !L.ab[c].has(v)); if (l.length) abre(c, alguna(l)); }   // un tercio de los callejones se abre a otra calle
  const d = pasos(L, L.ini), orilla = []; for (let c = 0; c < L.ab.length; c++) for (let k = 0; k < 4; k++) if (junto(c, k) < 0 && d[c] >= 17 && d[c] <= 27) orilla.push([c, k]); if (!orilla.length) return null; [L.sal, L.k] = alguna(orilla);
  if (vr) { const l = L.ab.map((s, c) => c).filter((c) => L.ab[c].size === 1 && c !== L.sal && c !== L.ini).sort(() => Math.random() - 0.5); for (let q = 0; q < 3 && l.length > 1; q++) { const a = l.shift(), b = l.shift(); L.tun.set(a, b); L.tun.set(b, a); } if (!L.tun.size) return null; }
  L.d = pasos(L, L.sal); return L;
}
// Cuánto anda alguien que no se lo sabe: prueba calles y no se mete en los callejones que ya se ven
function pasea(L) {
  const vis = new Set([L.ini]), cam = [L.ini], corta = (v, c) => { for (let p = c, q = v, n = 0; n < 2; n++) { if (q === L.sal || L.tun.has(q)) return false; const l = [...L.ab[q]].filter((x) => x !== p); if (!l.length) return true; if (l.length > 1) return false; p = q; q = l[0]; } return false; }; let c = L.ini, n = 0;
  while (c !== L.sal && n < 300) { n++; if (L.tun.has(c) && !vis.has(L.tun.get(c))) { c = L.tun.get(c); vis.add(c); cam.push(c); continue; } const l = [...L.ab[c]].filter((v) => !vis.has(v) && !corta(v, c)); if (l.length) { c = alguna(l); vis.add(c); cam.push(c); } else { cam.pop(); if (!cam.length) return 300; c = cam[cam.length - 1]; } }
  return n;
}
export function trazado(vr) { let me = null, dif = 1e9; for (let i = 0; i < 26; i++) { const L = traza(vr); if (!L) continue; let s = 0; for (let k = 0; k < 9; k++) s += pasea(L); L.media = s / 9; const e = Math.abs(L.media - IDEAL); if (e < dif) { dif = e; me = L; } } return me || trazado(vr); }

export async function play(stage, info) {
  css(); estilo();
  const { mg } = info, S = stage.scene, MAD = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), warn = aviso(stage), L = trazado(MAD), HX = (NX * C) / 2, HZ = (NZ * C) / 2, [SDX, SDZ] = LADO[L.k], SX = CX(L.sal) + (SDX * C) / 2, SZ = CZ(L.sal) + (SDZ * C) / 2;   // SX, SZ: en medio del hueco de la salida
  S.background = new THREE.Color('#9fe3ff'); S.add(world); isla(world, clock, HX + 7, HZ + 7, 6); cieloCoco(world, 'dia', { y: 11 });
  // ---------- Setos: de cada pared, un tramo seguido; para chocar, trozo a trozo ----------
  const pared = [], tramo = [], cerca = Array.from({ length: NX * NZ }, () => []), hay = (a, b, c, k) => (b < 0 ? !(c === L.sal && k === L.k) : !L.ab[a].has(b));
  for (let i = 0; i <= NX; i++) { let n = 0; for (let j = 0; j <= NZ; j++) { const c = i < NX ? id(i, j) : id(NX - 1, j), si = j < NZ && (i === 0 ? hay(c, -1, c, 1) : i === NX ? hay(c, -1, c, 0) : hay(id(i - 1, j), c)); if (si) { n++; pared.push({ x0: (i - NX / 2) * C - GR, x1: (i - NX / 2) * C + GR, z0: (j - NZ / 2) * C - GR, z1: (j + 1 - NZ / 2) * C + GR }); } else if (n) { tramo.push([(i - NX / 2) * C, (j - n / 2 - NZ / 2) * C, n, 1]); n = 0; } } }
  for (let j = 0; j <= NZ; j++) { let n = 0; for (let i = 0; i <= NX; i++) { const c = j < NZ ? id(i, j) : id(i, NZ - 1), si = i < NX && (j === 0 ? hay(c, -1, c, 3) : j === NZ ? hay(c, -1, c, 2) : hay(id(i, j - 1), c)); if (si) { n++; pared.push({ x0: (i - NX / 2) * C - GR, x1: (i + 1 - NX / 2) * C + GR, z0: (j - NZ / 2) * C - GR, z1: (j - NZ / 2) * C + GR }); } else if (n) { tramo.push([(i - n / 2 - NX / 2) * C, (j - NZ / 2) * C, n, 0]); n = 0; } } }
  for (let c = 0; c < NX * NZ; c++) { const x = CX(c), z = CZ(c); cerca[c] = pared.filter((p) => p.x1 > x - C && p.x0 < x + C && p.z1 > z - C && p.z0 < z + C); }
  { const B = bag(SOL), V = ['#54bd5c', '#48ae52', '#63cb68', '#3f9f4b']; let s = 7; const az = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const [x, z, n, v] of tramo) { const l = n * C + GR * 2 - 0.02, h = ALTO - (v ? 0 : 0.03); B.add(cbox(v ? GR * 2 : l, h, v ? l : GR * 2, 0.13), '#41a34d', [x, h / 2, z], 1, null, { low: '#1f6b3c' }); for (let u = -l / 2 + 0.24; u < l / 2 - 0.1; u += 0.5) { const o = (az() - 0.5) * 0.24, X = x + (v ? o : u), Z = z + (v ? u : o), k = 0.3 + az() * 0.13; B.add(LD.dot, V[Math.floor(az() * 4)], [X, h - 0.03, Z], [k, k * 0.62, k], [0, az() * 6, 0], { low: '#2f8543' }); if (az() < 0.4) { const f = ZONA[(X > 0 ? 1 : 0) + (Z > 0 ? 2 : 0)], e = az() < 0.5 ? -1 : 1; B.add(LD.dot, f, [X + (v ? e * GR * 0.8 : 0.1), h - 0.02 + (az() - 0.3) * 0.2, Z + (v ? 0.1 : e * GR * 0.8)], 0.095); } } }
    world.add(B.mesh({ ink: 0.0028 })); }
  // Suelo de tierra clara con losas y la sombra de los setos pintada
  { const W = HX * 2 + 3, H = HZ * 2 + 3, K = 44, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin(paint(Math.round(W * K), Math.round(H * K), (c, w, h) => { pintaArena(c, w, h, '#f1d9a2', 21); const px = (x) => (x + W / 2) * K, pz = (z) => (z + H / 2) * K; for (let q = 0; q < NX * NZ; q++) for (let e = 0; e < 3; e++) { const a = q * 2.4 + e * 2.1, x = px(CX(q) + Math.cos(a) * 0.5), z = pz(CZ(q) + Math.sin(a * 1.3) * 0.5), r = 13 + ((q * 7 + e * 5) % 9); c.fillStyle = (q + e) % 2 ? 'rgba(214,178,120,.55)' : 'rgba(255,238,196,.6)'; c.beginPath(); c.ellipse(x, z, r * 1.25, r, a, 0, 7); c.fill(); } c.fillStyle = 'rgba(92,72,60,.3)'; for (const p of pared) c.fillRect(px(p.x0) + 3, pz(p.z0) + 5, (p.x1 - p.x0) * K + 11, (p.z1 - p.z0) * K + 9); const g = c.createRadialGradient(px(SX), pz(SZ), 6, px(SX), pz(SZ), K * 2.6); g.addColorStop(0, 'rgba(255,214,70,.95)'); g.addColorStop(1, 'rgba(255,214,70,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }))); m.position.y = 0.012; world.add(m); }
  // Alrededor: prado, palmeras y flores (al sur, solo cosas bajas para no tapar la vista)
  { const d = decorado(LUZ.dia, 63); for (const [x, z, a, b] of [[0, -HZ - 3.6, HX + 3, 3], [0, HZ + 3.4, HX + 3, 2.6], [-HX - 3.6, 0, 3, HZ + 2], [HX + 3.6, 0, 3, HZ + 2]]) d.prado(x, z, a, b);
    const lejos = (x, z) => Math.hypot(x - SX - SDX * 2, z - SZ - SDZ * 2) > 3.4; for (let i = 0; i < 9; i++) { const x = -HX - 1 + i * ((HX * 2 + 2) / 8), s = 0.9 + ((i * 7) % 5) * 0.08; if (lejos(x, -HZ - 3)) { if (i % 2) d.palmera(x, -HZ - 3.4, 4.6, 0.8, i, 1.2); else d.arbol(x, -HZ - 3, s, 0, i % 3); } if (lejos(x, HZ + 2)) { if (i % 2) d.mata(x, HZ + 2, 0.8, 0, i % 3); else d.flores(x, HZ + 2, 1, 7); } }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -HZ + 1 + i * ((HZ * 2 - 2) / 5), x = s * (HX + 2.6); if (!lejos(x, z)) continue; if (i % 3 === 0) d.palmera(x + s * 0.7, z, 4.4, 1, s > 0 ? 0.2 : 2.9, 1.1); else if (i % 3 === 1) d.mata(x, z, 0.9, 0, i % 3); else d.roca(x, z, 0.8); }
    d.mete(world, clock); }
  // ---------- La salida: arco con un coco dorado, luz y camino con antorchas ----------
  const luz = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.86, 3.4, 20, 1, true), lisa('#ffe27a', 0.3)); luz.position.set(SX + SDX * 0.5, 1.7, SZ + SDZ * 0.5); world.add(luz);
  { const B = bag(SOL), px = SDZ, pz = SDX, q = C / 2 - 0.12; for (const s of [-1, 1]) { const x = SX + px * s * q, z = SZ + pz * s * q; B.add(D.cyl, '#c98a4e', [x, 1.15, z], [0.17, 2.3, 0.17], null, { low: '#7a4a2a' }).add(D.ball, '#ffd23f', [x, 2.38, z], 0.23); } B.add(cbox(px ? q * 2 + 0.5 : 0.3, 0.42, pz ? q * 2 + 0.5 : 0.3, 0.08), '#e8483a', [SX, 2.02, SZ]).add(D.ball, '#ffcf33', [SX, 2.62, SZ], 0.42, null, { low: '#e08a12' }); for (const [a, b] of [[-0.13, 0.08], [0.13, 0.08], [0, -0.1]]) B.add(D.ball, '#8a4a10', [SX + a, 2.62 + b, SZ + 0.38], [0.055, 0.065, 0.03]);
    for (let i = 0; i < 6; i++) B.add(D.cone, i % 2 ? '#ffd23f' : '#fff1d2', [SX + px * (i - 2.5) * 0.36, 1.72, SZ + pz * (i - 2.5) * 0.36], [0.15, 0.26, 0.15], [Math.PI, 0, 0]); world.add(B.mesh({ ink: 0.003 }));
    const d = decorado(LUZ.dia, 5), m = new THREE.Mesh(new THREE.CircleGeometry(1.7, 26).rotateX(-Math.PI / 2), lisa('#ffd95e')); m.position.set(SX + SDX * 2.2, 0.03, SZ + SDZ * 2.2); world.add(m); for (const s of [-1, 1]) d.antorcha(SX + SDX * 1.5 + px * s * 1.75, SZ + SDZ * 1.5 + pz * s * 1.75, 1.5); d.mete(world, clock);
    world.add(motes(clock, { n: 16, box: [SX - 1.4, SX + 1.4, 0.2, 3, SZ - 1.4, SZ + 1.4], vel: [0, 0.5, 0], cols: ['#ffe9a0', '#ffd23f', '#ffffff'], alpha: 0.9 })); }
  // ---------- Madrigueras ----------
  const bocas = []; { let q = 0; const ya = new Set(); for (const [a, b] of L.tun) { if (ya.has(a)) continue; ya.add(b); for (const c of [a, b]) { const B = bag(SOL), x = CX(c), z = CZ(c); B.add(turned([[0.72, 0.02], [0.66, 0.2], [0.5, 0.24], [0.44, 0.1]], 20), COLM[q], [x, 0, z], 1, null, { low: COLM[q] }).add(D.cyl, '#2a1a3a', [x, 0.05, z], [0.47, 0.06, 0.47]); for (let i = 0; i < 7; i++) { const g = i * 0.9; B.add(LD.dot, i % 2 ? '#b7a890' : '#9c8c78', [x + Math.cos(g) * 0.74, 0.07, z + Math.sin(g) * 0.74], [0.17, 0.12, 0.17], [0, g, 0]); } world.add(B.mesh({ ink: 0.003 })); bocas.push({ c, x, z, q }); } q++; } }
  // El camino bueno, que se enseña al acabar
  const pista = new THREE.InstancedMesh(new THREE.CircleGeometry(0.3, 16).rotateX(-Math.PI / 2), lisa('#ffffff'), 90); { const M = new THREE.Matrix4(); let c = L.ini, n = 0; while (c !== L.sal && n < 88) { const l = [...L.ab[c]]; if (L.tun.has(c)) l.push(L.tun.get(c)); const v = l.sort((a, b) => L.d[a] - L.d[b])[0], sal = L.tun.get(c) === v; for (let u = 0; u < 2; u++) { if (sal && u) continue; M.makeTranslation(lerp(CX(c), CX(v), u / 2), 0.05, lerp(CZ(c), CZ(v), u / 2)); pista.setMatrixAt(n++, M); } c = v; } pista.count = n; pista.visible = false; pista.frustumCulled = false; world.add(pista); }
  // ---------- Cada jugador: su figura, sus huellas, su flecha y su trozo de pantalla ----------
  const rig = figuras(stage, info, world, 0.66), byPid = new Map(rig.map((r) => [r.p.id, r])), hG = new THREE.CircleGeometry(0.1, 9).rotateX(-Math.PI / 2).scale(0.8, 1, 1.35), fS = new THREE.Shape([[0, 0.4], [0.36, -0.2], [0, -0.05], [-0.36, -0.2]].map(([x, y]) => new THREE.Vector2(x, y))), fG = new THREE.ExtrudeGeometry(fS, { depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).rotateX(Math.PI / 2), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(1, 1, 1), EJE = new THREE.Vector3(0, 1, 0), HUE = 620;
  for (const r of rig) {
    r.hu = new THREE.InstancedMesh(hG, lisa(r.p.co, 0.72), HUE); r.hu.frustumCulled = false; world.add(r.hu); const m = lisa('#ffd23f'); m.userData.outlineParameters = { thickness: 0.004, color: [0.11, 0.1, 0.23], alpha: 1, visible: true }; r.fl = new THREE.Mesh(fG, m); r.fl.visible = false; world.add(r.fl);
    const e = document.createElement('div'), de = rig.length !== 3 && r.i % 2; e.className = 'lbv'; e.style.setProperty('--c', info.teams[r.ti]?.col || r.p.co); e.innerHTML = `<i></i><b>${esc(r.p.nm)}</b><span></span>`; stage.canvas.after(e); if (de) e.dataset.de = 1; r.v = { el: e, cam: new THREE.PerspectiveCamera(44, 1, 0.1, 120), r, x: 0, z: 0, k: 1 };
  }
  const vistas = rig.map((r) => r.v), undo = partida(stage, S, vistas, (b) => { for (const r of rig) { const si = r === b.r; r.a.visible = r.sh.visible = si && !stage.palco?.esta(r.p.id); r.hu.visible = si; r.fl.visible = si && r.pis; } });
  // Quienes salen bailan juntos en el trozo de pantalla del primero que salió
  info.palco = () => { const r = rig.find((q) => q.sa === 1); return r?.v.rect || null; };
  // ---------- Estado ----------
  const E = { n: 0, pis: false }, dentro = () => rig.filter((r) => !r.sa);
  const J = {
    id: 'laberinto', world, rig, L, T: TOPE, clock, titulo: MAD ? '¡Madrigueras!' : 'El laberinto', sub: MAD ? 'Entras por una y sales por la otra del mismo color' : 'Encuentra la salida antes que nadie', ayuda: 'Cada uno, en su trozo de pantalla · El laberinto es el mismo para todos · Tus huellas te dicen por dónde has pasado', ya: '¡A buscar!',
    prepara() { E.n = 0; E.pis = false; warn(''); pista.visible = false; rig.forEach((r) => { Object.assign(r, { x: CX(L.ini), z: CZ(L.ini), vx: 0, vz: 0, y: 0, g: Math.PI, c: L.ini, rec: [L.ini], sa: 0, te: 0, alive: true, tu: null, mad: -1, pis: false, nh: 0, hx: CX(L.ini), hz: CZ(L.ini), ob: L.ini, pr: -1, mal: 0, pi: rand(0.1, 0.7), es: 1, vis: new Set([L.ini]) }); r.hu.count = 0; r.v.x = r.x; r.v.z = r.z; r.v.k = 1.12; r.v.el.className = 'lbv'; r.v.el.querySelector('span').textContent = ''; }); },
    marca: () => rig.map((r) => (r.sa ? `${r.sa}.º` : '–')), lider: () => rig.map((r, i) => (r.sa === 1 ? i : -1)).filter((i) => i >= 0), acaba: () => dentro().length <= (rig.length > 1 ? 1 : 0), valor: (p) => { const r = byPid.get(p); return r.sa ? 100 - r.sa : 0; },
    vivo: () => ({ el: rig.map((r) => [r.p.id, r.sa, Math.round(r.te)]), ma: rig.filter((r) => !r.p.bot).map((r) => [r.p.id, r.rec.slice(-3).map((c) => [c, abierto(c)])]), pi: E.pis ? 1 : 0 }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return r.sa ? { big: `¡Gana ${r.p.nm}!`, sub: `Ha salido en ${Math.round(r.te)} segundos` } : { big: '¡Nadie ha salido!', sub: 'Esta vez gana el laberinto' }; },
    async cierre() { warn(''); const l = dentro(); if (!l.length) return; pista.visible = true; for (const r of l) { r.ix = r.iz = 0; r.v.el.classList.add('no'); r.v.el.querySelector('span').textContent = 'Sin salida'; } await new Promise((q) => setTimeout(q, 2300)); }, quita: () => undo(), sim, pinta,
  };
  // Por dónde se puede ir desde una casilla: 1 este, 2 oeste, 4 sur, 8 norte; 16 es la salida y de 32 en adelante, el color de su madriguera
  function abierto(c) { let b = 0; for (let k = 0; k < 4; k++) { const v = junto(c, k); if (v >= 0 ? L.ab[c].has(v) : c === L.sal && k === L.k) b |= 1 << k; } if (c === L.sal) b |= 16; const h = bocas.find((q) => q.c === c); return b + (h ? 32 * (h.q + 1) : 0); }
  info.input = (pid, mi) => { const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'lb') return; r.ix = clamp(Number(mi.x) || 0, -1, 1); r.iz = clamp(Number(mi.y) || 0, -1, 1); };
  info.onSeat = () => {};
  // ---------- Bots: en cada cruce suelen acertar más o menos según su nivel ----------
  function piensa(r, dt) {
    if ((r.pi -= dt) > 0) { r.ix = r.iz = 0; return; } const N = lv(r.p), fu = r.ob === -1, tx = fu ? SX + SDX * 1.2 : CX(r.ob), tz = fu ? SZ + SDZ * 1.2 : CZ(r.ob), dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz);
    if (d > 0.16) { const v = [0.82, 0.9, 0.97][N]; r.ix = (dx / d) * v; r.iz = (dz / d) * v; return; }
    const c = r.ob; if (c === L.sal) { r.ob = -1; return; } r.vis.add(c); const op = [...L.ab[c]].filter((v) => v !== r.pr); let v;
    if (!op.length || r.mal > [7, 5, 3][N]) { v = r.pr >= 0 ? r.pr : op[0]; r.mal = 0; r.pi = rand(0, 0.35); } else if (op.length === 1) v = op[0]; else { const bue = op.reduce((a, b) => (L.d[b] < L.d[a] ? b : a)), ot = op.filter((q) => q !== bue); v = Math.random() < [0.5, 0.66, 0.84][N] ? bue : alguna(ot.filter((q) => !r.vis.has(q)).length ? ot.filter((q) => !r.vis.has(q)) : ot); r.pi = rand(0, [0.75, 0.45, 0.2][N]); }
    r.mal = L.d[v] > L.d[c] ? r.mal + 1 : 0; r.pr = c; r.ob = v;
  }
  function choca(r) { for (let n = 0; n < 2; n++) for (const p of cerca[r.c]) { const qx = clamp(r.x, p.x0, p.x1), qz = clamp(r.z, p.z0, p.z1), dx = r.x - qx, dz = r.z - qz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-5) { r.x = qx + (dx / d) * R; r.z = qz + (dz / d) * R; } else { const l = [[r.x - p.x0, -1, 0], [p.x1 - r.x, 1, 0], [r.z - p.z0, 0, -1], [p.z1 - r.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; r.x += l[1] * (l[0] + R); r.z += l[2] * (l[0] + R); } } }
  function huella(r) { const d = Math.hypot(r.x - r.hx, r.z - r.hz); if (d < 0.46) return; const a = Math.atan2(r.x - r.hx, r.z - r.hz), s = r.nh % 2 ? 0.12 : -0.12; r.hx = r.x; r.hz = r.z; M4.compose(V1.set(r.x + Math.cos(a) * s, 0.035, r.z - Math.sin(a) * s), Q4.setFromAxisAngle(EJE, a), V2.set(1, 1, 1)); r.hu.setMatrixAt(r.nh % HUE, M4); r.nh++; r.hu.count = Math.min(HUE, r.nh); r.hu.instanceMatrix.needsUpdate = true; }
  function sim(dt, t) {
    if (!E.pis && t > PISTA && J.E.ph === 'go' && dentro().length) { E.pis = true; dentro().forEach((r) => { r.pis = true; }); warn('¡Pista! La flecha señala la salida'); sfx.alert(); setTimeout(() => { if (stage.alive) warn(''); }, 3200); J.envia?.(true); }
    for (const r of rig) {
      if (r.sa) { const w = Math.min(1, (r.fu += dt) / 0.7); r.x = lerp(r.fx, SX + SDX * 2.2, w); r.z = lerp(r.fz, SZ + SDZ * 2.2, w); continue; }
      if (r.tu) { r.tu.t += dt; if (r.tu.t > 0.34 && !r.tu.ya) { r.tu.ya = 1; r.x = CX(r.tu.a); r.z = CZ(r.tu.a); r.c = r.tu.a; r.rec.push(r.c); r.v.x = r.x; r.v.z = r.z; r.hx = r.x; r.hz = r.z; r.mad = r.c; if (r.p.bot) { r.pr = -1; r.ob = r.c; r.mal = 0; } splat(r.x, 0.3, r.z, COLM[r.tu.q], 12, 0.8); } if (r.tu.t > 0.75) r.tu = null; continue; }
      if (r.p.bot) piensa(r, dt); const m = Math.hypot(r.ix, r.iz), k = VEL / Math.max(1, m), s = 1 - Math.exp(-dt * 14); r.vx += (r.ix * k - r.vx) * s; r.vz += (r.iz * k - r.vz) * s; const ax = r.x, az = r.z; r.x += r.vx * dt; r.z += r.vz * dt; choca(r); r.vr = Math.hypot(r.x - ax, r.z - az) / dt; if (m > 0.15) r.g = Math.atan2(r.ix, r.iz);
      const c = id(clamp(Math.round(r.x / C + (NX - 1) / 2), 0, NX - 1), clamp(Math.round(r.z / C + (NZ - 1) / 2), 0, NZ - 1)); if (c !== r.c) { r.c = c; r.rec.push(c); if (r.rec.length > 12) r.rec.shift(); } huella(r);
      const b = bocas.find((q) => q.c === r.c); if (b) { const d = Math.hypot(r.x - b.x, r.z - b.z); if (r.mad === b.c) { if (d > 0.95) r.mad = -1; } else if (d < 0.42) { r.tu = { t: 0, a: L.tun.get(b.c), q: b.q, x: b.x, z: b.z }; r.vx = r.vz = 0; r.mad = -1; sfx.whoosh(); r.v.el.classList.remove('ne'); void r.v.el.offsetWidth; r.v.el.classList.add('ne'); J.envia?.(true); continue; } } else r.mad = -1;
      if (r.c === L.sal && (r.x - SX) * SDX + (r.z - SZ) * SDZ > 0.2) sale(r, t);
    }
  }
  function sale(r, t) {
    if (J.E.prac) { Object.assign(r, { x: CX(L.ini), z: CZ(L.ini), c: L.ini, rec: [L.ini], pr: -1, ob: L.ini, nh: 0 }); r.hu.count = 0; r.hx = r.x; r.hz = r.z; sfx.good(); return; }
    r.sa = ++E.n; r.te = t; r.fu = 0; r.fx = r.x; r.fz = r.z; r.pis = false; r.alive = false; r.ix = r.iz = 0; const e = r.v.el; e.classList.add('si'); e.querySelector('span').textContent = `${r.sa}.º · ${Math.round(t)} s`; confetti(stage, new THREE.Vector3(SX + SDX, 1.6, SZ + SDZ), 34, 0.8); sfx.good(); tone(520, 0.3, 'triangle', 0.16, 0, 1040); J.envia?.(true);
  }
  // ---------- Dibujo ----------
  function pinta(dt, t) {
    luz.scale.set(1 + Math.sin(t * 3) * 0.06, 1, 1 + Math.sin(t * 3) * 0.06); luz.material.opacity = 0.24 + Math.sin(t * 3) * 0.08; const fin = J.E.ph === 'end';
    for (const r of rig) {
      const u = r.u; animateAnimal(r.a, t + r.i, 0, r.gana || r.sa ? 2 : 0, 0); r.star.visible = false; let y = 0, k = 1;
      if (r.tu) { const w = r.tu.t; if (w < 0.34) { const q = w / 0.34; r.a.position.set(lerp(r.x, r.tu.x, q), Math.sin(q * Math.PI) * 0.9 - q * q * 0.8, lerp(r.z, r.tu.z, q)); k = 1 - q * 0.55; } else { const q = Math.min(1, (w - 0.34) / 0.41); y = Math.sin(q * Math.PI) * 1.1 - (1 - q) * 0.7; k = 0.45 + q * 0.55; r.a.position.set(r.x, y, r.z); } r.a.rotation.set(0, r.a.rotation.y + dt * 14, 0); } else { r.a.position.set(r.x, 0, r.z); r.a.rotation.set(0, giro(r.a.rotation.y, r.sa || r.gana ? 0 : r.g, dt * 11), 0); if (!r.sa && !fin) trot(r, u, dt, r.vr || 0, 0); }
      r.a.scale.setScalar(0.66 * k); r.sh.position.set(r.x, 0.03, r.z); if (r.pis) { const a = Math.atan2(SX - r.x, SZ - r.z), d = 1 + Math.sin(t * 6) * 0.1; r.fl.position.set(r.x + Math.sin(a) * d, 1.5, r.z + Math.cos(a) * d); r.fl.rotation.y = a; r.fl.scale.setScalar(1.35); }
      if (r.sa === 1) r.v.el.classList.toggle('pa', !!stage.palco?.ids.length);
      // La cámara sigue a cada uno desde arriba; al acabar sube y enseña el laberinto a quien no salió
      const b = r.v, asp = b.cam.aspect || 1, su = fin && !r.sa, kk = (asp < 1 ? clamp(0.86 / asp, 1, 1.6) : 1) * (su ? 2.5 : J.E.ph === 'intro' ? 1.12 : 1), q = 1 - Math.exp(-dt * 8); b.x += ((su ? 0 : r.x) - b.x) * (su ? 1 - Math.exp(-dt * 3) : q); b.z += ((su ? 0 : r.z) - b.z) * (su ? 1 - Math.exp(-dt * 3) : q); b.k += (kk - b.k) * (1 - Math.exp(-dt * 3.2)); b.cam.position.set(b.x, 8 * b.k, b.z + 4.6 * b.k); b.cam.lookAt(b.x, 0.3, b.z - 0.15);
    }
  }
  return partido(stage, info, J);
}
function estilo() {
  if (document.getElementById('lbcss')) return; const e = document.createElement('style'); e.id = 'lbcss';
  e.textContent = (self.PAz || String)(`.mgx .lbv{position:absolute;box-sizing:border-box;border:2px solid #1d1b3a;pointer-events:none;overflow:hidden}.mgx .lbv::after{content:"";position:absolute;inset:0;border:clamp(3px,.42vmin,6px) solid var(--c)}
.mgx .lbv b{position:absolute;left:clamp(8px,1vw,18px);bottom:clamp(8px,1vw,18px);font:400 clamp(13px,1.7vmin,26px)/1 "Lilita One",sans-serif;color:#fff;background:var(--c);border:3px solid #1d1b3a;border-radius:99px;padding:.34em .8em;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mgx .lbv[data-de] b{left:auto;right:clamp(8px,1vw,18px)}.mgx .lbv span{position:absolute;left:0;right:0;top:30%;text-align:center;font:400 clamp(24px,6.4vmin,76px)/1 "Lilita One",sans-serif;color:#ffd23f;-webkit-text-stroke:7px #1d1b3a;paint-order:stroke fill;opacity:0;transform:scale(.5);transition:transform .3s cubic-bezier(.3,1.7,.5,1),opacity .2s}.mgx .lbv.si span,.mgx .lbv.no span{opacity:1;transform:none}.mgx .lbv.pa b{opacity:0}.mgx .lbv.pa span{top:20%}.mgx .lbv.no span{color:#fff;font-size:clamp(18px,4.4vmin,52px)}
.mgx .lbv i{position:absolute;inset:0;background:#1d1b3a;opacity:0}.mgx .lbv.ne i{animation:lbn .74s ease-in-out}@keyframes lbn{0%{opacity:0}38%,54%{opacity:.94}100%{opacity:0}}
#cmg .lbm{flex:1.3;min-width:0;min-height:0;position:relative}#cmg .lbm canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:clamp(12px,3cqmin,22px);background:rgba(14,12,40,.42);box-shadow:inset 0 0 0 3px rgba(255,255,255,.18)}@container (orientation:portrait){body #cmg .lbz.pqrow{flex-direction:column-reverse}#cmg .lbz .dpz{flex:1.1}#cmg .lbm{flex:1}}`); document.head.appendChild(e);
}

// ---------- Mando: palanca y el mapa de lo que ya has recorrido ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv } = c; css(); estilo();
  if (c.first) { mandoCorre(c, 'lb', null); const m = document.createElement('div'); m.className = 'lbm'; m.innerHTML = '<canvas></canvas>'; const f = el.querySelector('.pqrow'); f.classList.add('lbz'); f.append(m); g.ma = new Map(); g.yo = -1; g.dk = ''; }
  const y = lv && (lv.el || []).find((x) => x[0] === mine.id), w = lv && (lv.ma || []).find((x) => x[0] === mine.id); if (lv) { if (lv.ph !== g.ph) { if (lv.ph === 'count' || lv.ph === 'prac') g.ma.clear(); if (lv.ph === 'go') vibrate(30); g.ph = lv.ph; } if (w) for (const [q, b] of w[1]) { g.ma.set(q, b); g.yo = q; } if (y && y[1] && !g.sa) vibrate([40, 40, 90]); g.sa = y?.[1] || 0; if (lv.pi && !g.pi) vibrate([30, 40, 30]); g.pi = lv.pi; }
  const cv = el.querySelector('.lbm canvas'), W = cv.clientWidth, H = cv.clientHeight, k = `${W},${H},${g.ma.size},${g.yo}`; if (W && k !== g.dk) { g.dk = k; mapa(cv, W, H, g, mine.co); }
  if (!lv) return; const jug = lv.ph === 'go' || lv.ph === 'prac'; estado(el, lv.ph === 'end' ? 'Mira la tablet' : !jug ? '¡Preparados!' : g.sa ? `¡Has salido! ${g.sa}.º` : lv.pi ? '¡Pista! Sigue la flecha' : 'Busca la salida', g.sa || lv.pi ? 's' : '');
}
function mapa(cv, W, H, g, col) {
  const D2 = Math.min(devicePixelRatio || 1, 2), x = cv.getContext('2d'), s = Math.min((W - 20) / NX, (H - 20) / NZ), ox = (W - s * NX) / 2, oy = (H - s * NZ) / 2; cv.width = W * D2; cv.height = H * D2; x.setTransform(D2, 0, 0, D2, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = 'round';
  for (const [c, b] of g.ma) { const i = c % NX, j = Math.floor(c / NX); x.fillStyle = b & 16 ? '#ffd23f' : '#f1d9a2'; x.fillRect(ox + i * s - 0.5, oy + j * s - 0.5, s + 1, s + 1); }
  x.strokeStyle = '#48ae52'; x.lineWidth = Math.max(3, s * 0.17); for (const [c, b] of g.ma) { const X = ox + (c % NX) * s, Y = oy + Math.floor(c / NX) * s; for (const [k, a] of [[1, [s, 0, s, s]], [2, [0, 0, 0, s]], [4, [0, s, s, s]], [8, [0, 0, s, 0]]]) if (!(b & k)) { x.beginPath(); x.moveTo(X + a[0], Y + a[1]); x.lineTo(X + a[2], Y + a[3]); x.stroke(); } const h = Math.floor(b / 32); if (h) { x.fillStyle = COLM[h - 1]; x.beginPath(); x.arc(X + s / 2, Y + s / 2, s * 0.3, 0, 7); x.fill(); } }
  if (g.yo >= 0) { x.beginPath(); x.arc(ox + ((g.yo % NX) + 0.5) * s, oy + (Math.floor(g.yo / NX) + 0.5) * s, Math.max(5, s * 0.3), 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 3; x.strokeStyle = '#1d1b3a'; x.stroke(); }
}
