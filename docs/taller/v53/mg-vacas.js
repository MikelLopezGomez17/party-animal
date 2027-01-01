// Paso de vacas (todos contra todos o 1 contra 1): una cañada que no se acaba nunca, llena de caminos que hay que cruzar a saltos, casilla a casilla.
// Por los caminos pasan vacas (despacio), toros (deprisa) y avestruces (como un rayo; una luz avisa de que viene uno). Cada persona juega en su trozo de
// pantalla y en su propia carretera, que es igual para todas: los mismos caminos y los mismos animales. Hay tres vidas: quien se lleva un golpe pierde una
// y sigue desde la última hierba que pisó. Cuanto más lejos, más caminos seguidos y más deprisa van. Gana quien llega más lejos; las banderitas del borde
// señalan hasta dónde ha llegado el resto. Versión sorpresa «Estampida» (mg.vr = 1): cada poco, los animales de un camino se asustan y salen corriendo.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, tube, rng, D, LD } from './mg-mates.js';
import { animateAnimal, mesh } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { esc, rand, clamp, lerp, ease, vibrate, holdBtn } from './mgkit.js';
import { css, splats, estado, giro, partida } from './mgequipo.js';
import { SOL, lisa, disco, figuras, nivel, partido, letreros, suelta, parpadea } from './mgisla.js';
import { decorado, mezcla, PAL } from './decor.js';
import { performance } from './reloj.js';

// Columnas a cada lado del centro, lo que mide la vuelta de un camino, lo que dura un salto, vidas, segundos como mucho y [filas, columnas] de cada flecha
const MC = 3, LAR = 40, SAL = 0.17, VID = 3, TOPE = 80, DIR = [[1, 0], [0, -1], [-1, 0], [0, 1]], LETRA = ['u', 'l', 'd', 'r'];
// v: casillas por segundo · h: medio largo · sep: cada cuánto va uno · mas: lo que corre de más en cada tramo, y como mucho · col: la tierra de su camino
const TIPO = {
  v: { v: [1.25, 1.75], h: 0.84, sep: [4.6, 6.4], mas: [0.05, 1.2], col: '#cf9f68' },
  t: { v: [3, 3.8], h: 0.86, sep: [7.6, 10.4], mas: [0.035, 0.75], col: '#d58d5e' },
  a: { v: [6, 7], h: 0.55, sep: [12, 16], mas: [0.02, 0.35], col: '#efd596' },
};
// Los caminos que hay entre una hierba y la siguiente: cada grupo sale a partir del tramo que dice DESDE, y cada vez van más seguidos
const TRAMOS = [['v', 'vv', 't', 'vt'], ['tv', 'vvt', 'a', 'vv', 'tt'], ['vtt', 'ta', 'vav', 'tvt', 'av'], ['tta', 'aa', 'vtav', 'tvtv', 'att'], ['taat', 'vttav', 'atvat', 'ttatt', 'avtva'], ['tavtat', 'vtatav', 'attvat', 'tatvta']], DESDE = [0, 2, 5, 9, 13, 18];
const MUESTRA = ['v', 't', 'a', 'vt', 'a', 'vv', 'ta'];   // en la explicación, los tres animales desde el principio
const mod = (a, n) => ((a % n) + n) % n, baraja = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// ---------- Los animales, mirando hacia +x: cuerpo, dos juegos de patas y, los que corren, su polvo ----------
const HECHOS = [], fija = (g) => { g.userData.keep = true; return g; }, FINURA = [D, ...[[11, 8, 6, 14], [8, 6, 4, 9]].map(([a, b, c, d]) => ({ ...D, ball: fija(new THREE.SphereGeometry(1, a, b)), ring: fija(new THREE.TorusGeometry(1, 0.15, c, d)), dot: LD.dot, cyl: LD.cyl, pole: LD.pole, cone: LD.cone }))];
/** fin: 0 con todo detalle (la pantalla entera), 1 con dos trozos y 2 con más (se ven pequeños y se pintan una vez por trozo). */
function bichos(fin) {
  if (HECHOS[fin]) return HECHOS[fin];
  const Z = FINURA[fin], L = { ...SOL, k: 0.8 }, ojo = (B, x, y, z, s = 0.085) => { for (const q of [-1, 1]) B.add(Z.dot, '#ffffff', [x, y, q * z], s, null, { glow: 0.98 }).add(Z.dot, '#1d1b3a', [x + s * 0.62, y + 0.01, q * z * 1.03], s * 0.62, null, { glow: 0.98 }); };
  const patas = (l, col, casco, r = 0.11, h = 0.5) => { const B = bag(L); for (const [x, z] of l) B.add(Z.pole, col, [x, h / 2 + 0.07, z], [r, h, r]).add(Z.pole, casco, [x, 0.07, z], [r * 1.12, 0.14, r * 1.12]); return suelta(B.mesh({ ink: 0.003 })); };
  const vaca = (man, bajo) => {
    const B = bag(L);
    B.add(Z.ball, '#ffffff', [-0.15, 0.86, 0], [0.8, 0.46, 0.47], null, { low: bajo }).add(Z.ball, man, [-0.55, 1.04, 0.16], [0.32, 0.27, 0.3]).add(Z.ball, man, [0.12, 1.12, -0.17], [0.31, 0.21, 0.27]).add(Z.ball, man, [-0.12, 0.86, 0.36], [0.24, 0.24, 0.14]).add(Z.ball, man, [-0.58, 0.84, -0.3], [0.24, 0.24, 0.2]);
    B.add(Z.ball, '#ffffff', [0.5, 1.04, 0], [0.32, 0.33, 0.3], null, { low: bajo }).add(Z.ball, '#ffffff', [0.78, 1.26, 0], [0.32, 0.31, 0.31]).add(Z.ball, man, [0.78, 1.4, 0.15], [0.2, 0.17, 0.17]).add(Z.ball, '#ff9fb4', [1.02, 1.12, 0], [0.18, 0.17, 0.23], null, { low: '#ef7f9c' });
    for (const q of [-1, 1]) B.add(Z.dot, '#a8455f', [1.18, 1.16, q * 0.09], 0.032).add(Z.ball, q > 0 ? man : '#ffffff', [0.68, 1.4, q * 0.36], [0.08, 0.1, 0.2], [q * 0.35, 0, 0]).add(Z.cone, '#fff1c9', [0.7, 1.62, q * 0.15], [0.055, 0.2, 0.055], [q * 0.3, 0, 0]);
    ojo(B, 0.98, 1.36, 0.17); B.add(Z.ring, '#d9443f', [0.6, 0.98, 0], [0.3, 0.3, 0.4], [0, Math.PI / 2, 0]).add(Z.cyl, '#ffd23f', [0.76, 0.72, 0], [0.1, 0.15, 0.1]).add(Z.dot, '#b98a10', [0.76, 0.63, 0], 0.05);
    B.add(Z.ball, '#ff9fb4', [-0.5, 0.5, 0], [0.24, 0.16, 0.22]).add(tube([[-0.92, 1.06, 0], [-1.08, 0.82, 0.05], [-1.05, 0.5, 0.08]], 0.035, 6, 5), '#ffffff').add(Z.ball, man, [-1.05, 0.44, 0.08], [0.07, 0.13, 0.07]);
    return { cu: suelta(B.mesh({ ink: 0.0034 })), pa: [patas([[0.32, 0.25], [-0.6, -0.25]], '#ffffff', man), patas([[0.32, -0.25], [-0.6, 0.25]], '#ffffff', man)] };
  };
  const toro = () => {
    const B = bag(L), a = '#7a4630', b = '#4d2b20';
    B.add(Z.ball, a, [-0.3, 0.92, 0], [0.76, 0.46, 0.45], null, { low: '#4a281c' }).add(Z.ball, b, [0.24, 1.1, 0], [0.52, 0.52, 0.52], null, { low: '#2f1912' }).add(Z.ball, b, [0.78, 1.02, 0], [0.33, 0.32, 0.32]).add(Z.ball, '#d9a892', [1.03, 0.88, 0], [0.18, 0.16, 0.22], null, { low: '#b57f6b' }).add(Z.ring, '#ffd23f', [1.2, 0.76, 0], [0.1, 0.11, 0.1], [0, Math.PI / 2, 0]);
    for (const q of [-1, 1]) B.add(Z.dot, '#5c2c22', [1.19, 0.92, q * 0.09], 0.035).add(tube([[0.72, 1.26, q * 0.2], [0.78, 1.36, q * 0.52], [0.98, 1.66, q * 0.6]], 0.075, 7, 6), '#fff1cf').add(Z.cone, '#fff1cf', [1.04, 1.75, q * 0.6], [0.075, 0.22, 0.075], [0, 0, -0.5]).add(Z.ball, a, [0.62, 1.16, q * 0.42], [0.08, 0.09, 0.18], [q * 0.5, 0, 0]).add(Z.box, '#1d1016', [1.0, 1.25, q * 0.15], [0.06, 0.06, 0.2], [q * 0.55, 0, 0]);
    ojo(B, 0.99, 1.14, 0.16, 0.075); B.add(tube([[-1.02, 1.1, 0], [-1.24, 1.42, 0.03], [-1.42, 1.3, 0.05]], 0.035, 6, 5), a).add(Z.ball, '#2f1912', [-1.46, 1.24, 0.05], [0.09, 0.13, 0.08]);
    return { cu: suelta(B.mesh({ ink: 0.0034 })), pa: [patas([[0.3, 0.27], [0.36, -0.27]], b, '#1d1016', 0.13), patas([[-0.72, 0.25], [-0.66, -0.25]], a, '#1d1016', 0.13)], po: 1 };
  };
  const avestruz = () => {
    const B = bag(L), n = '#35324a', p = '#ffb0a0';
    B.add(Z.ball, n, [-0.05, 1.22, 0], [0.5, 0.36, 0.37], null, { low: '#1f1d30' }).add(Z.ball, '#ffffff', [-0.52, 1.4, 0], [0.24, 0.24, 0.26], [0, 0, 0.6], { low: '#cfd4ee' }).add(Z.ball, '#ffffff', [-0.6, 1.24, 0.12], [0.18, 0.15, 0.15], null, { low: '#cfd4ee' });
    for (const q of [-1, 1]) B.add(Z.ball, '#4a4668', [-0.08, 1.27, q * 0.33], [0.36, 0.23, 0.12], [0, 0, -0.2]).add(Z.ball, '#ffffff', [-0.4, 1.2, q * 0.35], [0.13, 0.13, 0.09]);
    B.add(tube([[0.32, 1.34, 0], [0.56, 1.62, 0], [0.56, 2, 0], [0.66, 2.26, 0]], 0.08, 10, 7), p).add(Z.ball, p, [0.72, 2.34, 0], [0.19, 0.16, 0.16]).add(Z.cone, '#ff8a2b', [0.98, 2.3, 0], [0.09, 0.26, 0.11], [0, 0, -Math.PI / 2]); ojo(B, 0.8, 2.4, 0.13, 0.085); for (const q of [-0.08, 0, 0.08]) B.add(Z.cone, n, [0.64, 2.56, q], [0.03, 0.2, 0.03], [q * 4, 0, 0.35]);
    const pata = (q) => { const P = bag(L); P.add(Z.ball, p, [0, -0.06, q], [0.13, 0.2, 0.12], null, { low: '#ef8f80' }).add(Z.pole, p, [0, -0.52, q], [0.05, 0.86, 0.05]).add(Z.box, '#e8806f', [0.08, -0.96, q], [0.28, 0.08, 0.15]); return suelta(P.mesh({ ink: 0.003 })); };
    return { cu: suelta(B.mesh({ ink: 0.0032 })), pa: [pata(0.16), pata(-0.16)], po: 1, alto: 1 };
  };
  const P = bag({ ...L, k: 0.3, sky: '#ffffff', gnd: '#e8d8c0' }); for (const [x, y, z, s] of [[-1.1, 0.16, 0.12, 0.2], [-1.42, 0.24, -0.1, 0.26], [-1.78, 0.18, 0.08, 0.17]]) P.add(LD.dot, '#fff3dc', [x, y, z], s);
  return (HECHOS[fin] = { v: [vaca('#33313f', '#d5d9ec'), vaca('#a0633c', '#eadccf')], t: [toro()], a: [avestruz()], polvo: suelta(P.mesh()) });
}
const BI = 0.84, SOMBRA = lisa('#3a2a20', 0.26), FOV = 40, TAN = Math.tan((FOV * Math.PI) / 360), ANCHO = 8.7;   // ANCHO: lo que tiene que caber a lo ancho en cada trozo de pantalla, con sus luces
/** En cuántas columnas se parte la pantalla para que las casillas salgan lo más grandes que se pueda. */
const reparto = (n, W, H) => { let m = 1, v = 0; for (let c = 1; c <= n; c++) { if (n % c) continue; const u = Math.min(W / c / ANCHO, (H / (n / c)) / 9.5) * (1 + c * 0.02); if (u > v) { v = u; m = c; } } return m; };

export async function play(stage, info) {
  css(); marco();
  const { mg } = info, S = stage.scene, EST = mg.vr === 1, lv = nivel(info), world = new THREE.Group(), clock = { value: 0 }, splat = splats(stage), let3 = letreros(stage, world);
  S.background = new THREE.Color('#69b954'); S.add(world);
  // ---------- La cañada: filas de hierba (h) y de camino (k), que se van poniendo según avanza la gente. La fila 0 es la salida ----------
  const campo = piezas(world, clock), F = [], sacos = TRAMOS.map(() => []); let nt = 0, sen = Math.random() < 0.5 ? 1 : -1;
  function hierba(libre) {
    const i = F.length, an = F[i - 1], l = campo.H.filter((q) => q.p === i % 2 && (libre ? !q.tapa.size : q.tapa.size) && q !== F[i - 2]?.m && q !== campo.ult);
    // Desde cualquier hueco de una hierba se tiene que poder seguir a la de encima
    const sigue = (q) => { if (!an?.h) return true; for (let c = -MC; c <= MC; c++) { if (an.tapa.has(c)) continue; let ok = false; for (; c <= MC && !an.tapa.has(c); c++) ok ||= !q.tapa.has(c); if (!ok) return false; } return true; };
    const m = baraja(l).find(sigue) || campo.H.find((q) => q.p === i % 2 && !q.tapa.size); campo.ult = m; F.push({ h: 1, m, tapa: m.tapa });
  }
  function camino(k) {
    if (Math.random() < 0.75) sen = -sen; const T = TIPO[k], n = Math.round(LAR / (rand(...T.sep) * (1 - Math.min(0.18, nt * 0.01)))), paso = LAR / n, an = [];
    for (let q = 0; q < n; q++) { const o = (q + rand(-0.13, 0.13)) * paso; an.push(o); if (k === 'v' && paso > 5.5 && Math.random() < 0.3) an.push(o + 2); if (k === 'a' && Math.random() < 0.35) an.push(o + 1.7); }
    F.push({ k, d: sen, v: rand(...T.v) * (1 + Math.min(T.mas[1], nt * T.mas[0])), off: rand(0, LAR), mul: 1, av: 0, sus: 0, tapa: NADA, an: an.map((o, q) => ({ o, q })) });
  }
  function tramo() { const n = nt++, q = DESDE.reduce((a, d, i) => (n >= d ? i : a), 0), s = info.dedo && n < MUESTRA.length ? MUESTRA[n] : (sacos[q].length ? sacos[q] : (sacos[q] = baraja([...TRAMOS[q]]))).pop(); for (const k of s) camino(k); hierba(); if (n % 4 === 3) hierba(); }
  const asegura = (f) => { while (F.length <= f) tramo(); }; hierba(1); hierba(1); asegura(60);
  const tapada = (f, c) => Math.abs(c) > MC || f < 0 || F[f].tapa.has(c);
  // Lo que se ve de cada fila: se pone al acercarse alguien y se quita cuando queda lejos de todo el mundo
  const filas = new Map(), luzM = [lisa('#7d3440'), lisa('#ff3d5a')];
  function ponFila(i) { const f = F[i], g = new THREE.Group(); g.add(f.h ? f.m.g.clone() : campo.camino(f.k, F[i - 1], F[i + 1], i)); if (f.k === 'a') { g.add(campo.senal(f.d)); f.luz = mesh(D.ball, luzM[0], [-f.d * LX, 1.18, 0.46], 0.17); g.add(f.luz); } g.position.z = -i; g.matrixAutoUpdate = false; g.updateMatrix(); g.lados = f.h ? g.children[0].children[f.m.l] : null; world.add(g); filas.set(i, g); }
  // ---------- Los jugadores, con la banderita de cada cual en el borde ----------
  const rig = figuras(stage, info, world, 0.6), byPid = new Map(rig.map((r) => [r.p.id, r])), N = rig.length, CO = [0, -1, 1, -2], quien = (r) => (info.dedo ? r.p.hum : !r.p.bot), gente = rig.filter(quien);
  for (const r of rig) { r.tag.visible = false; r.aro = new THREE.Mesh(ARO, lisa(r.p.co, 0.95)); r.ban = bandera(r.p.co); r.ban.position.x = MC + 0.82 + r.i * 0.09; r.ban.scale.setScalar(1.3); world.add(r.aro, r.ban); }
  // ---------- Un trozo de pantalla para cada persona (los bots, sin él, salvo que no juegue nadie más) ----------
  const vistas = (gente.length ? gente : rig).map((r) => { const e = document.createElement('div'); e.className = 'vcv'; e.style.setProperty('--c', r.p.co); e.innerHTML = `<b>${esc(r.p.nm)}</b><u><i></i><em></em></u><span></span>`; stage.canvas.after(e); return { el: e, cam: new THREE.PerspectiveCamera(FOV, 1, 2, 160), du: r, r, f: 20, k: '', im: manada(world, Math.min(2, (gente.length || N) - 1)) }; });
  if (vistas.length < 2) vistas[0].el.classList.add('uno');
  let lets = [], cual = null; const mio = (r, m) => { lets.push({ r, m }); };
  const pon = (r, txt, col, s) => mio(r, let3.pon(txt, r.x, 2, r.z, col, s)), salpica = (r, x, y, z, c, n, k) => { const q = stage.fx.length; splat(x, y, z, c, n, k); for (let i = q; i < stage.fx.length; i++) stage.fx[i].m.userData.de = r; };
  const undo = partida(stage, S, vistas, (b) => {
    campo.base.position.z = -b.f; campo.granja.visible = b.lo < 1; for (const [i, g] of filas) { g.visible = i >= b.lo && i <= b.hi; if (g.lados) g.lados.visible = b.an > 6.4; } for (const q of vistas) for (const m of q.im.l) m.visible = q === b && m.count > 0;
    for (const r of rig) { const si = r === b.r; r.a.visible = r.sh.visible = si && !r.ido && !stage.palco?.esta(r.p.id); r.aro.visible = si && r.alive && r.ko <= 0; r.ban.visible = !si && r.max > 1; }
    for (const q of stage.fx) if (q.m.userData.de) q.m.visible = q.m.userData.de === b.r; for (const q of lets) q.m.visible = q.r === b.r;
  }, reparto);
  // La cámara de cada trozo: inclinada, con las siete columnas siempre dentro y su animal cerca del borde de abajo. Si el trozo es estrecho, se aleja y mira más desde arriba
  function ajusta(b) { const a = b.as = b.cam.aspect || 1, p = b.p = clamp(lerp(1.14, 0.98, (a - 0.5) / 0.75), 0.76, 1.16), d = b.d = Math.max(15, ANCHO / (2 * TAN * a)), h = Math.sin(p) * d, m = h / Math.tan(p), q = (FOV * Math.PI) / 360; b.cam.fov = FOV; b.cam.updateProjectionMatrix(); b.nb = m - h / Math.tan(p + q); b.nf = h / Math.tan(Math.max(0.25, p - q)) - m; b.ay = h; b.az = m; b.det = b.nb - 3; b.an = TAN * a * (d + b.nf * Math.cos(p)); }
  const vivos = () => rig.filter((r) => r.alive), humanos = gente.length;
  info.palco = vistas.length > 1 ? () => cual?.rect || [-9000, 0, 100, 100] : 'a'; stage.solar = false;   // el palco, en el trozo de la primera persona que se queda fuera
  let finT = 0, prisa = 0, muge = 1; info.sigue = true;
  const J = {
    id: 'vacas', trozos: () => vistas.map((b) => ({ r: b.rect, pl: [b.du.p], c: b.du.p.co })), world, rig, F, T: TOPE, clock, ms: 80, titulo: EST ? '¡Estampida!' : 'Paso de vacas', sub: EST ? 'Si los animales de un camino patean el suelo, ¡sal de ahí!' : 'La cañada no se acaba: llega lo más lejos que puedas', ayuda: 'Un toque, un salto · Tienes tres vidas · Las banderitas señalan hasta dónde ha llegado el resto', ya: '¡A cruzar!',
    prepara() { finT = prisa = 0; cual = null; J.T = TOPE; for (const f of F) if (!f.h) { f.mul = 1; f.av = f.sus = 0; } rig.forEach((r, i) => { Object.assign(r, { f: 0, c: CO[i], x: CO[i], y: 0, z: 0, seg: 0, segC: CO[i], max: 0, vid: VID, alive: true, ido: false, sal: null, cola: [], man: -1, manT: 0, ko: 0, inv: 0, jn: null, ult: 0, rot: Math.PI, fin: 0, muere: false, ta: 0, obj: null, pf: 0, golpes: 0, es: rand(3, 4.5) }); r.a.scale.setScalar(0.6); r.a.rotation.set(0, Math.PI, 0); }); for (const b of vistas) { b.r = b.du; b.f = J.E?.ph === 'intro' || !J.E ? 17 : b.det || 3; b.k = ''; b.vid = 0; } },
    marca: () => info.teams.map((t) => { const r = byPid.get(t.ids[0]); return `${r.max} m <small class="vcs">${vidas(r.vid)}</small>`; }), lider: () => { const m = Math.max(...rig.map((r) => r.max)); return m > 0 ? info.teams.map((t, i) => (byPid.get(t.ids[0]).max === m ? i : -1)).filter((i) => i >= 0) : []; },
    acaba: () => finT > 0 && J.E.t() > finT, rec: (r) => r.max, valor: (id) => byPid.get(id).max,
    sum: () => rig.map((r) => `${r.max}m${r.alive ? '♥'.repeat(r.vid) : `†${r.fin.toFixed(0)}`}`).join(' ') + ' |',
    vivo: () => ({ ca: rig.map((r) => [r.p.id, r.max, !r.alive || r.muere ? 3 : r.ko > 0 ? 1 : F[r.f].av > 0 || F[r.f].mul > 1.2 ? 4 : 0, r.vid]) }),
    final: (rank) => { const r = byPid.get(info.teams[rank[0]].ids[0]); return rank.pos?.[1] === 1 ? { big: '¡Empate!', sub: 'Habéis llegado igual de lejos' } : { big: `¡${r.p.nm} gana!`, sub: `Ha avanzado ${r.max} metros` }; }, quita: () => undo(), sim, pinta,
  };
  info.input = (pid, mi) => {
    const r = byPid.get(pid); if (!r || r.p.bot || mi?.k !== 'vc') return; const j = Number(mi.j) || 0, d = DIR[mi.d] ? mi.d : -1;
    if (mi.h && r.man !== d) r.manT = performance.now(); r.man = mi.h ? d : -1; if (r.jn === null) { r.jn = j; return; } if (j === r.jn) return; r.jn = j; if (d >= 0 && r.cola.length < 2) r.cola.push(d);
  };
  // ---------- Saltos ----------
  const puede = (r) => r.alive && !r.sal && r.ko <= 0;
  function salta(r, d) {
    const [df, dc] = DIR[d], f = r.f + df, c = r.c + dc; r.rot = Math.atan2(dc, -df);
    if (tapada(f, c)) { r.topa = 0.16; if (!r.p.bot) tone(170, 0.06, 'square', 0.05); return; }
    r.sal = { f0: r.f, c0: r.c, k: 0 }; r.f = f; r.c = c; asegura(f + 40); if (!r.p.bot || Math.random() < 0.4) tone(520 + rand(-30, 60), 0.05, 'sine', 0.07, 0, 760);
  }
  function cae(r, t) { r.sal = null; r.x = r.c; r.z = -r.f; r.ult = t; if (r.f > r.max) r.max = r.f; if (F[r.f].h) { r.seg = r.f; r.segC = r.c; } }
  function golpe(r, k, d, t) {
    r.ko = r.kot = 1.25; r.kk = k; r.kd = d; r.kx = r.x; r.kz = r.z; r.sal = null; r.cola.length = 0; r.golpes++; if (!J.E.prac) r.vid--; if (info.dedo && r.vid < 1) r.vid = VID; if (k === 'v') { sfx.ksplat?.(); muu(1.15); } else if (k === 't') sfx.kbonk?.(); else sfx.spin?.();
    pon(r, { v: '¡MUUU!', t: '¡Cornada!', a: '¡Zas!' }[k], '#ff8fa8', 0.8); salpica(r, r.x, 0.5, r.z, '#fff3dc', 10); if (r.vid > 0) { r.f = r.seg; r.c = r.segC; } else { r.muere = true; r.fin = t; sfx.fall?.(); } J.envia?.(true);
  }
  const muu = (k = 1) => { tone(150 * k, 0.16, 'sawtooth', 0.05, 0, 205 * k); tone(205 * k, 0.5, 'sawtooth', 0.055, 0.14, 128 * k); };
  // Dónde está cada animal: a.x. El camino entero avanza a la vez (f.off), así que se sabe cuándo pasará cada uno por una casilla
  const donde = (f, a) => f.d * (mod(a.o + f.off, LAR) - LAR / 2);
  /** Cuántos segundos quedan hasta que pase alguien por la columna c de la fila i (0 si ya lo hay). */
  function queda(i, c) { const f = F[i]; if (!f || f.h) return 9; const h = TIPO[f.k].h + 0.3, v = f.v * f.mul; let m = 9; for (const a of f.an) { const q = mod(f.d * c - (mod(a.o + f.off, LAR) - LAR / 2) + h, LAR) - h; m = Math.min(m, q < h ? 0 : (q - h) / v); } return m; }
  function sim(dt, t) {
    for (const f of F) { if (f.h) continue; if (f.av > 0 && (f.av -= dt) <= 0) f.sus = 1.7; if (f.sus > 0) f.sus -= dt; f.mul = lerp(f.mul, f.sus > 0 ? { v: 4.6, t: 2.5, a: 1.8 }[f.k] : 1, dt * 5); f.off = mod(f.off + f.v * f.mul * dt, LAR); }
    if (EST) for (const r of rig) if (r.alive && !r.muere && (r.es -= dt) <= 0) estampida(r);
    for (const r of rig) {
      if (r.ko > 0) {
        r.ko -= dt; const k = 1 - Math.max(0, r.ko) / r.kot, fuera = r.muere, q = fuera ? 0 : clamp((k - 0.42) / 0.58, 0, 1), e = ease(q); r.x = r.kk === 'a' && q <= 0 ? r.kx + r.kd * k * 2.2 : lerp(r.kk === 'a' ? r.kx + r.kd * 0.92 : r.kx, r.c, e); r.z = lerp(r.kz, -r.f, e); r.y = r.kk === 't' ? Math.sin(Math.min(1, k * 1.02) * Math.PI) * 2.6 : Math.sin(q * Math.PI) * 1.2;
        if (r.ko <= 0) { r.y = 0; if (fuera) { r.alive = false; r.ido = true; cual ||= vistas.find((b) => b.du === r) || null; salpica(r, r.x, 0.5, r.z, '#ffffff', 16, 1.1); } else { r.x = r.c; r.z = -r.f; r.inv = 0.9; r.ta = t + 0.15; sfx.pop(); } } continue;
      }
      if (!r.alive) continue; r.inv = Math.max(0, r.inv - dt); r.topa = Math.max(0, (r.topa || 0) - dt);
      if (r.sal) { const s = r.sal; s.k += dt / SAL; r.x = lerp(s.c0, r.c, s.k); r.z = -lerp(s.f0, r.f, s.k); if (s.k >= 1) cae(r, t); }
      // Un golpe: el animal pisa la casilla en la que está (o en la que está cayendo)
      const i = Math.round(-r.z), f = F[i]; if (f && !f.h && r.inv <= 0) { const h = TIPO[f.k].h + 0.2; if (f.an.some((a) => Math.abs(donde(f, a) - r.x) < h)) { golpe(r, f.k, f.d, t); continue; } }
      if (puede(r)) { if (r.p.bot) { if (t >= r.ta) piensa(r, t); } else if (r.cola.length) salta(r, r.cola.shift()); else if (r.man >= 0 && performance.now() - r.manT > 280 && t - r.ult > 0.07) salta(r, r.man); }
    }
    // Se acaba cuando no queda nadie, o cuando a quien queda ya no lo puede alcanzar nadie. Si solo siguen bots, 8 segundos más
    if (finT || info.dedo || J.E.ph !== 'go') return; const v = vivos(), u = v[0];
    if (!v.length) finT = t + 0.9; else if (v.length === 1 && N > 1 && (!quien(u) || humanos > 1) && rig.every((r) => r === u || r.max < u.max)) finT = t + 1.2; else if (!prisa && humanos && !v.some(quien)) { prisa = 1; J.T = Math.min(J.T, t + 8); }
  }
  // Estampida: un camino cerca de cada cual avisa 1,2 segundos y sale corriendo (nunca dos a la vez en el mismo sitio)
  function estampida(r) {
    r.es = rand(3.8, 5.6); const l = []; for (let i = Math.max(1, r.f - 3); i < r.f + 7; i++) { const f = F[i]; if (f.h) continue; if (f.av > 0 || f.sus > 0) return; if (i >= r.f && i <= r.f + 4) l.push(f); } if (!l.length) return;
    l[Math.floor(Math.random() * l.length)].av = 1.25; sfx.rumble?.(); for (let k = 0; k < 5; k++) tone(90 + (k % 2) * 30, 0.07, 'square', 0.07, k * 0.2); J.envia?.(true);
  }
  // ---------- Bots: planean los saltos hasta la siguiente hierba sabiendo por dónde irá cada animal. Los fáciles tardan más en decidirse y se la juegan más ----------
  /** ¿Está libre la columna c de la fila i entre los segundos a y b a partir de ahora? */
  function libre(i, c, a, b) {
    const f = F[i]; if (f.h) return true; if (f.av > 0 && b > f.av - 0.05) return false; const h = TIPO[f.k].h + 0.27, v = f.v * f.mul;
    for (const n of f.an) { const q = mod(f.d * c - (mod(n.o + f.off, LAR) - LAR / 2) + h, LAR) - h; if ((q - h) / v < b && (q + h) / v > a) return false; } return true;
  }
  /** El primer salto de un plan para llegar a la hierba siguiente (-1 = esperar); null si no lo hay. */
  function plan(r, H) {
    const visto = new Set(), K = 9, l = r.obj !== null && r.obj !== undefined && r.obj < r.c ? [0, 1, 3, -1] : [0, 3, 1, -1];
    const ve = (f, c, k, pri) => {
      if (k && F[f].h && f > r.f) return pri; if (k >= K) return null; const id = f * 1000 + (c + 9) * 20 + k; if (visto.has(id)) return null; visto.add(id);
      for (const d of l) { const f2 = d < 0 ? f : f + DIR[d][0], c2 = d < 0 ? c : c + DIR[d][1]; if (tapada(f2, c2) || !libre(f2, c2, k * H + (d < 0 ? 0 : SAL * 0.4), (k + 1) * H + SAL * 0.62)) continue; const o = ve(f2, c2, k + 1, k ? pri : d); if (o !== null) return o; }
      return null;
    };
    return ve(r.f, r.c, 0, null);
  }
  function piensa(r, t) {
    const L = lv(r.p), pa = [0.3, 0.24, 0.12][L], H = SAL + pa, h = F[r.f].h; if (h && r.f !== r.pf) { r.pf = r.f; r.ta = t + rand(0, [1.8, 1.5, 0.9][L]); return; }   // al llegar a una hierba, un respiro
    let d = null; r.ta = t + [0.24, 0.15, 0.08][L] * rand(0.7, 1.4); r.obj = r.c > 1 ? -MC : r.c < -1 ? MC : r.obj ?? (Math.random() < 0.5 ? -MC : MC);
    if (Math.random() < [0.16, 0.08, 0.02][L] && !tapada(r.f + 1, r.c) && libre(r.f + 1, r.c, 0, 0.12)) d = 0; else d = plan(r, H);   // a lo loco, o con cabeza
    if (d === null) { if (h || libre(r.f, r.c, 0, H + 0.2)) return; let m = 0; for (const [k, f, c] of [[2, r.f - 1, r.c], [1, r.f, r.c - 1], [3, r.f, r.c + 1], [0, r.f + 1, r.c]]) { if (tapada(f, c) || !libre(f, c, SAL * 0.4, H)) continue; const q = F[f].h ? 5 : queda(f, c) + Math.random() * 0.2; if (q > m) { m = q; d = k; } } }   // sin plan y con uno encima: a la casilla que más aguante
    if (d === null || d < 0) return; salta(r, d); r.ta = t + SAL + pa * rand(0.6, 1.4); info.dedo?.toca(r.p.id, `[data-d="${d}"]`, 90);
  }
  // ---------- Dibujo ----------
  /** Los animales que se ven en un trozo de pantalla: se apuntan de una vez, pieza a pieza (cuerpos, patas, polvo y sombras). */
  function llena(b, t) {
    const im = b.im, cp = Math.cos(b.p); for (const m of im.l) m.count = 0;
    for (let i = Math.max(0, b.lo); i <= b.hi; i++) {
      const f = F[i]; if (f.h) continue; const cor = f.v * f.mul, tem = f.av > 0, an = TAN * b.as * (b.d + (i - b.f) * cp + 0.6) + 1.2, pr = im[f.k], d = f.d;
      for (const a of f.an) {
        const x = donde(f, a); if (Math.abs(x) > an) continue; const m = pr[a.q % pr.length], ph = (a.o * 3 + f.off) * (f.k === 'v' ? 3.4 : f.k === 't' ? 2.5 : 1.75) + (tem ? t * 30 : 0), s = Math.sin(ph), c = Math.cos(ph), y = tem ? Math.abs(Math.sin(t * 22 + a.q)) * 0.12 : 0;
        if (f.k === 'a') { mete(m.pa[0], x, y + 1.02 * BI, -i, d, BI, 0, 0, s * 0.95); mete(m.pa[1], x, y + 1.02 * BI, -i, d, BI, 0, 0, -s * 0.95); mete(m.cu, x, y, -i, d, BI, 0, Math.abs(c) * 0.14 * BI, s * 0.05 - 0.06); }
        else if (f.k === 't' || f.mul > 1.5 || tem) { const k = (f.k === 't' ? 0.2 : 0.16) * BI * s; mete(m.pa[0], x, y, -i, d, BI, k, Math.max(0, c) * 0.16 * BI); mete(m.pa[1], x, y, -i, d, BI, -k, Math.max(0, -c) * 0.16 * BI); mete(m.cu, x, y, -i, d, BI, 0, Math.abs(s) * 0.09 * BI, c * 0.07); }
        else { mete(m.pa[0], x, y, -i, d, BI, s * 0.1 * BI, Math.max(0, c) * 0.07 * BI); mete(m.pa[1], x, y, -i, d, BI, -s * 0.1 * BI, Math.max(0, -c) * 0.07 * BI); mete(m.cu, x, y, -i, d, BI, 0, Math.abs(c) * 0.03 * BI, s * 0.025); }
        if (f.k !== 'v' && cor > 2.4) { const q = mod(ph * 0.5, 1); mete(im.po, x, y, -i, d, BI * (0.55 + q * 0.7), -q * 0.35 * BI); }
        mancha(im.so, x, -i, f.k === 'a' ? 0.42 : 0.82);
      }
    }
    for (const m of im.l) if (m.count) { const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, m.count * 16); a.needsUpdate = true; }
  }
  function pinta(dt, t) {
    let3.pinta(dt); lets = lets.filter((q) => q.m.parent); const E = J.E, fin = E.ph === 'end'; clock.value = t;
    if (E.go && (muge -= dt) < 0) { muge = rand(1.6, 3.4); if (Math.random() < 0.6) muu(rand(0.85, 1.15)); else hiss(0.22, 0.05, 'bandpass', 800, 0, 300); }
    // Cada trozo va con su animal. Con la pantalla entera para una persona, cuando se queda fuera se ve a quien va en cabeza
    const palco = vistas.length > 1 ? cual : null; let lo = 1e9, hi = -1e9;
    for (const b of vistas) {
      if (b.as !== b.cam.aspect) ajusta(b); if (vistas.length < 2 && b.r.ido && !fin) { const v = vivos().sort((x, y) => y.max - x.max)[0]; if (v) b.r = v; }
      const o = b.det + (b.r.muere ? Math.round(-b.r.kz) : b.r.f); b.f = lerp(b.f, o, Math.min(1, dt * (E.ph === 'intro' ? 1.3 : Math.abs(o - b.f) > 9 ? 5 : 3.4)));
      b.cam.position.set(0, b.ay, b.az - b.f); b.cam.lookAt(0, 0, -b.f); b.lo = Math.floor(b.f - b.nb - 1.6); b.hi = Math.ceil(b.f + b.nf + 1); lo = Math.min(lo, b.lo); hi = Math.max(hi, b.hi); asegura(b.hi + 2);
      const d = b.du, k = `${d.max}|${d.vid}|${d.ido ? 1 : 0}|${palco === b ? 1 : 0}|${fin ? 1 : 0}`; if (k !== b.k) { const me = b.vid > d.vid; b.k = k; b.vid = d.vid; b.el.querySelector('i').innerHTML = vidas(d.vid); b.el.querySelector('em').textContent = `${d.max} m`; if (me) { const u = b.el.querySelector('u'); u.classList.remove('me'); void u.offsetWidth; u.classList.add('me'); } b.el.classList.toggle('no', d.ido && !fin); b.el.classList.toggle('pa', palco === b); b.el.querySelector('span').innerHTML = d.ido && !fin ? `<b>¡Fuera!</b><small>${d.max} m</small>` : ''; }
    }
    for (const b of vistas) for (let i = Math.max(0, b.lo); i <= b.hi; i++) if (!filas.has(i)) ponFila(i);
    if (filas.size > (hi - lo + 1) + 12 || vistas.length > 1) for (const [i, g] of filas) if (!vistas.some((b) => i > b.lo - 4 && i < b.hi + 4)) { world.remove(g); filas.delete(i); F[i].luz = null; }
    for (const b of vistas) llena(b, t);
    for (const [i] of filas) {
      const f = F[i]; if (f.h) continue; const tem = f.av > 0; if (tem) for (const b of vistas) if (i >= b.lo && i <= b.hi && Math.random() < dt * 20) salpica(b.r, rand(-MC, MC), 0.1, -i + rand(-0.3, 0.3), '#fff3dc', 2, 0.8);
      if (f.luz) { const cor = f.v * f.mul, on = tem || f.an.some((a) => { const q = -LX + 0.5 - f.d * donde(f, a); return q > -0.6 && q < cor * 0.95; }); f.luz.material = luzM[on && Math.sin(t * 26) > -0.3 ? 1 : 0]; f.luz.scale.setScalar(on ? 0.24 : 0.17); }
    }
    for (const r of rig) {
      r.ban.position.z = -r.max; r.ban.rotation.y = Math.sin(t * 2.4 + r.i) * 0.16; if (!vistas.some((b) => b.r === r)) continue;
      const u = r.u, a = r.a, k = r.sal ? clamp(r.sal.k, 0, 1) : 0; animateAnimal(a, t, k, r.gana ? 2 : 0, 0.75); a.position.set(r.x + (r.topa > 0 ? Math.sin(t * 60) * 0.04 : 0), r.y || 0, r.z);
      a.rotation.x = a.rotation.z = 0; let sy = 1; r.star.visible = r.ko > 0; r.star.rotation.y = t * 8;
      if (r.ko > 0) { const q = 1 - r.ko / r.kot; if (r.kk === 'v') sy = q < 0.42 || !r.alive ? 0.16 : lerp(0.16, 1, (q - 0.42) * 6); else if (r.kk === 't') a.rotation.x = q * 12.566; else a.rotation.y += dt * 24; } else { a.rotation.y = giro(a.rotation.y, fin && r.gana ? 0 : r.rot, dt * 16); if (r.gana) u.arms[0].rotation.x = u.arms[1].rotation.x = -2.6 + Math.sin(t * 12) * 0.3; }
      a.scale.set(0.6 * (sy < 1 ? 1.35 : 1), 0.6 * sy, 0.6 * (sy < 1 ? 1.35 : 1)); parpadea(r, r.inv > 0 && r.ko <= 0, t); r.sh.position.set(r.x, 0.03, r.z); r.aro.position.set(r.x, 0.028, r.z);
    }
  }
  return partido(stage, info, J);
}
const NADA = new Map(), LX = 3.98, ARO = new THREE.RingGeometry(0.4, 0.52, 28).rotateX(-Math.PI / 2); ARO.userData.keep = true;
const vidas = (n) => '♥'.repeat(Math.max(0, n)) + (n < VID ? `<s>${'♥'.repeat(VID - Math.max(0, n))}</s>` : '');

// ---------- Los animales de un trozo de pantalla: cada pieza se dibuja de una sola vez, repetida ----------
const MAXI = 84;
function manada(world, fin) {
  const M = bichos(fin), l = [], nueva = (m) => { const q = new THREE.InstancedMesh(m.geometry, m.material, MAXI); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.layers.mask = m.layers.mask; q.frustumCulled = false; q.visible = false; q.count = 0; world.add(q); l.push(q); return q; }, de = (k) => M[k].map((m) => ({ cu: nueva(m.cu), pa: m.pa.map(nueva) }));
  return { l, v: de('v'), t: de('t'), a: de('a'), po: nueva(M.polvo), so: nueva(new THREE.Mesh(disco, SOMBRA)) };
}
/** Apunta una pieza en (x, y, z), mirando hacia d (1 o -1), de tamaño s, movida (px, py) desde el centro de su animal y girada ang. */
function mete(m, x, y, z, d, s, px = 0, py = 0, ang = 0) {
  const n = m.count; if (n >= MAXI) return; m.count = n + 1; const e = m.instanceMatrix.array, o = n * 16, c = Math.cos(ang) * s, q = Math.sin(ang) * s;
  e[o] = d * c; e[o + 1] = q; e[o + 2] = e[o + 3] = 0; e[o + 4] = -d * q; e[o + 5] = c; e[o + 6] = e[o + 7] = e[o + 8] = e[o + 9] = 0; e[o + 10] = d * s; e[o + 11] = 0; e[o + 12] = x + d * px; e[o + 13] = y + py; e[o + 14] = z; e[o + 15] = 1;
}
function mancha(m, x, z, s) { const n = m.count; if (n >= MAXI) return; m.count = n + 1; const e = m.instanceMatrix.array, o = n * 16; e.fill(0, o, o + 16); e[o] = s; e[o + 5] = 1; e[o + 10] = 0.39; e[o + 12] = x; e[o + 13] = 0.02; e[o + 14] = z; e[o + 15] = 1; }
// La banderita que señala hasta dónde ha llegado alguien
function bandera(co) { const B = bag(SOL); B.add(D.pole, '#ffffff', [0, 0.6, 0], [0.035, 1.2, 0.035]).add(D.dot, '#ffd23f', [0, 1.24, 0], 0.07).add(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 3), co, [-0.24, 0.98, 0], [1, 1, 0.74], [Math.PI / 2, -Math.PI / 2, 0], { glow: 0.96 }); const g = new THREE.Group(); g.add(suelta(B.mesh({ ink: 0.003 }))); return g; }

// ---------- El campo: hierba a cuadros, tierra con rodadas y, a los lados, vallas y árboles. Cada pieza se hace una vez y las filas son copias ----------
const X = 24, HA = ['#92da68', '#86d05e'], osc = (k) => mezcla(k, '#2f6b3f', 0.16);
function piezas(world, clock) {
  const rs = rng((Math.random() * 1e9) | 0), almacen = new THREE.Group(), mat = lisa('#ffffff'), col = new THREE.Color(); mat.vertexColors = true;
  const lienzo = () => {
    const P = [], C = [], tri = (x0, z0, x1, z1, x2, z2, y, c) => { P.push(x0, y, z0, x1, y, z1, x2, y, z2); col.set(c); for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b); }, q = (x0, x1, z0, z1, y, c) => { tri(x0, z1, x1, z1, x1, z0, y, c); tri(x0, z1, x1, z0, x0, z0, y, c); };
    return { tri, q, malla() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; return m; }, dos(z0, z1, y, c) { q(-X, -MC - 0.5, z0, z1, y, osc(c)); q(MC + 0.5, X, z0, z1, y, osc(c)); q(-MC - 0.5, MC + 0.5, z0, z1, y, c); } };
  };
  const guarda = (o) => { almacen.add(o); return o; }; almacen.visible = false; world.add(almacen);   // escondidos en la escena: así se sueltan con ella
  // Lo que corta el paso en la hierba: setos, pacas, piedras y tocones
  const ob = [(d, x, z) => { for (let k = 0; k < 3; k++) d.B.add(D.rock, PAL.mata[k % 2], [x + [-0.2, 0.2, 0][k], 0.26 + (k === 2 ? 0.14 : 0), z + [0.06, 0.02, -0.1][k]], [0.3, 0.3, 0.27], [k, x, 0], { low: PAL.copaBaja, jit: 0.08 }); for (let k = 0; k < 4; k++) d.Q.add(D.dot, PAL.flor[(k + Math.abs(x)) % 4], [x + Math.cos(k * 1.6) * 0.3, 0.44 + (k % 2) * 0.12, z + 0.12 + Math.sin(k * 1.6) * 0.14], 0.055, null, { glow: 0.95 }); d.sombra(x, z, 0.6); },
    (d, x, z) => { d.B.add(cbox(0.86, 0.62, 0.62, 0.12), '#f2cf5b', [x, 0.32, z], 1, [0, 0.12, 0], { low: '#cf9f35', jit: 0.05 }); for (const s of [-0.2, 0.2]) d.B.add(D.box, '#d9584a', [x + s, 0.33, z - s * 0.12], [0.07, 0.65, 0.65], [0, 0.12, 0]); d.sombra(x, z, 0.6); }, (d, x, z) => d.roca(x - 0.08, z, 0.56),
    (d, x, z) => { d.B.add(D.cyl, PAL.corteza, [x, 0.2, z], [0.34, 0.42, 0.34], null, { low: PAL.cortezaBaja }).add(D.cyl, '#eac48c', [x, 0.42, z], [0.29, 0.04, 0.29]).add(D.ring, '#c99a5e', [x, 0.44, z], [0.16, 0.16, 0.05], [Math.PI / 2, 0, 0]).add(D.cone, '#ff5a5f', [x + 0.36, 0.2, z + 0.16], [0.13, 0.14, 0.13]).add(D.pole, '#fff4e0', [x + 0.36, 0.08, z + 0.16], [0.05, 0.16, 0.05]); d.sombra(x, z, 0.55); }];
  // ----- Hierba: seis filas distintas de cada verde, la primera sin nada que estorbe. lados: los árboles del fondo, que solo se ven en los trozos anchos -----
  const suelos = [0, 1].map((p) => { const L = lienzo(); L.q(-X, -MC - 0.5, -0.5, 0.5, 0, osc(HA[p])); L.q(MC + 0.5, X, -0.5, 0.5, 0, osc(HA[p])); for (let k = -MC; k <= MC; k++) L.q(k - 0.5, k + 0.5, -0.5, 0.5, 0, mod(k + p, 2) ? mezcla(HA[p], '#ffffff', 0.09) : HA[p]); return L.malla(); });
  const H = []; for (let i = 0; i < 12; i++) {
    const p = i % 2, n = i < 2 ? 0 : i < 6 ? 1 : 2, tapa = new Map(), d = decorado(SOL, 11 + i * 7), e = decorado(SOL, 13 + i * 7), g = new THREE.Group(), l = new THREE.Group(); g.add(suelos[p].clone());
    for (let q = 0; q < 30 && tapa.size < n; q++) { const c = Math.round(rand(-MC, MC)); if (!tapa.has(c) && !tapa.has(c - 1) && !tapa.has(c + 1) && !tapa.has(c - 2) && !tapa.has(c + 2)) tapa.set(c, Math.floor(Math.random() * 4)); } tapa.forEach((k, x) => ob[k](d, x, 0));
    for (const s of [-1, 1]) {
      const w = rs(), k = (i * 2 + (s > 0 ? 3 : 0)) % 7, x = s * (5 + rs() * 0.5); d.valla(s * 4.05, 0.08, s * 6.1, 0.08); e.valla(s * 6.1, 0.08, s * (w < 0.5 ? 8 : 12), 0.08);
      if (k < 2) d.arbol(x + s * 0.5, -0.02, 0.6 + rs() * 0.14, 0, k ? 2 : 0); else if (k === 2) d.pino(x + s * 0.4, 0, 0.62 + rs() * 0.18); else if (k === 3) d.palmera(x + s * 0.6, 0, 3, 0.6 * s, s > 0 ? 0 : 3, 0.74); else if (k === 4) { ob[1](d, x - s * 0.2, -0.05); ob[1](d, x + s * 0.9, -0.05); } else if (k === 5) d.mata(x, -0.05, 0.56, 0, 1).flores(x + s * 1.1, 0, 0.6, 4); else d.flores(x, 0, 0.7, 5).roca(x + s * 0.9, 0, 0.5);
      if (rs() < 0.75) e.arbol(s * (8.4 + rs() * 1.6), 0, 0.78 + rs() * 0.22, 0, rs() < 0.3 ? 2 : 0); if (rs() < 0.6) e.pino(s * (12 + rs() * 3), 0, 0.85 + rs() * 0.3); if (rs() < 0.5) e.arbol(s * (16.5 + rs() * 4), 0, 0.9 + rs() * 0.3);
    }
    d.mete(g, clock); e.mete(l, clock); g.add(l); g.lados = g.children.indexOf(l); H.push({ p, tapa, g: guarda(g), l: g.children.indexOf(l) });
  }
  // ----- Caminos: la tierra de cada animal, con sus rodadas y su borde según lo que tenga encima y debajo -----
  const hechos = new Map();
  function camino(k, aba, arr, i) {
    const a = aba?.h ? 1 : 0, b = arr?.h ? 1 : 0, p = mod(i + 1, 2), id = `${k}${a}${b}${p}`; let m = hechos.get(id); if (m) return m.clone();
    const L = lienzo(), t = TIPO[k].col, r = mezcla(t, '#7a4a2a', 0.2), g = HA[p]; L.dos(-0.5, -0.41, -0.02, mezcla(t, '#5a3420', b ? 0.34 : 0.1)); for (const [z0, z1, c] of [[-0.41, -0.25, t], [-0.25, -0.15, r], [-0.15, 0.19, t], [0.19, 0.29, r], [0.29, 0.5, t]]) L.dos(z0, z1, -0.02, c);
    for (let q = 0; q < 24; q++) { const x = (rs() - 0.5) * 2 * (q < 14 ? 7 : X), z = -0.36 + rs() * 0.72, s = 0.04 + rs() * 0.06; L.q(x - s, x + s, z - s * 0.6, z + s * 0.6, -0.008, q % 3 ? r : mezcla(t, '#ffffff', 0.4)); }
    const diente = (x, z, s, w, l, c) => { if (s < 0) L.tri(x, z, x + w * 2, z, x + w, z - l, 0.004, c); else L.tri(x + w * 2, z, x, z, x + w, z + l, 0.004, c); }, lado = (x, c) => (Math.abs(x) > MC + 0.5 ? osc(c) : c);
    for (let x = -X; x < X; x += 0.42) { if (a) diente(x, 0.5, -1, 0.21, 0.08 + rs() * 0.09, lado(x + 0.21, g)); if (b) diente(x, -0.5, 1, 0.21, 0.08 + rs() * 0.09, lado(x + 0.21, g)); } if (!b) for (let x = -X + rs(); x < X; x += 1.3) L.q(x, x + 0.26, -0.55, -0.45, 0.004, lado(x, mezcla(HA[1], t, 0.25)));
    m = guarda(L.malla()); hechos.set(id, m); return m.clone();
  }
  // El rombo que avisa de los avestruces, a cada lado
  const senales = [-1, 1].map((s) => { const B = bag(SOL); B.add(D.pole, '#ffffff', [-s * LX, 0.5, 0.46], [0.05, 1.05, 0.05]).add(cbox(0.5, 0.5, 0.08, 0.05), '#ffd23f', [-s * LX, 1.18, 0.4], 1, [0, 0, Math.PI / 4]); return guarda(B.mesh({ ink: 0.0028 })); });
  // ----- El fondo, que va con la cámara, y la granja de la salida -----
  const base = new THREE.Mesh(new THREE.PlaneGeometry(150, 120).rotateX(-Math.PI / 2), lisa('#6cbb55')); base.position.y = -0.3; world.add(base);
  const gr = new THREE.Group(), L = lienzo(), d = decorado(SOL, 11); for (let k = 0; k < 24; k++) { L.q(-X, X, 0.5 + k, 1.5 + k, 0, osc(HA[(k + 1) % 2])); } gr.add(L.malla());
  granero(d, -6.9, 5.4, 0.35); for (const [x, z] of [[-4.6, 2.2], [-5.7, 2.5], [-5.1, 1.75], [4.7, 1.9], [5.8, 2.2]]) ob[1](d, x, z); d.arbol(7.6, 5.4, 1.1, 0, 2).arbol(10.2, 3.4, 1).pino(-12, 3, 1.1).pino(12.4, 6.4, 1.2).palmera(4.4, 6.2, 4, 0.8, 1, 0.95).tronco(1.9, 3.6, 0.3, 1.6).flores(0.2, 4.6, 1.6, 9).flores(3.2, 2.5, 1, 6).barril(-3.6, 2.5, 0.7).valla(-14, 1.15, -4.05, 1.15).valla(-4.05, 1.15, 4.05, 1.15).valla(4.05, 1.15, 14, 1.15);
  for (let k = 0; k < 5; k++) d.publico(-2.6 + k * 1.3, 1.8 + (k % 2) * 0.5, Math.PI, 0.8); d.arbol(-14, 9, 1.3).pino(-4, 10, 1.3).arbol(2.5, 11, 1.2, 0, 2).pino(9, 11, 1.3).arbol(-9, 13, 1.3); d.mete(gr, clock); world.add(gr);
  return { H, camino, senal: (s) => senales[s > 0 ? 1 : 0].clone(), base, granja: gr };
}
export function granero(d, x, z, ry) {
  const { B } = d, ca = Math.cos(ry), sa = Math.sin(ry), at = (a, b, c) => [x + a * ca + c * sa, b, z + c * ca - a * sa], r = [0, ry, 0]; d.sombra(x, z, 3, 0, 0.35);
  B.add(cbox(4, 2.4, 3, 0.05), '#d9483b', at(0, 1.2, 0), 1, r, { low: '#a82e2c' }); for (const s of [-1, 1]) B.add(cbox(4.3, 0.18, 2.2, 0.05), '#7d8396', at(0, 3.02, s * 0.86), 1, [s * 0.68, ry, 0], { low: '#5c6278' }); for (const s of [-1, 1]) B.add(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 3), '#d9483b', at(s * 1.96, 2.86, 0), [0.84, 1, 1.02], [0, ry + Math.PI / 2, Math.PI / 2]);
  B.add(D.box, '#fff3dc', at(0, 0.85, 1.52), [1.5, 1.7, 0.06], r).add(D.box, '#b8372f', at(0, 0.82, 1.55), [1.26, 1.5, 0.06], r); for (const s of [-1, 1]) B.add(D.box, '#fff3dc', at(0, 0.82, 1.59), [0.13, 1.9, 0.04], [0, ry, s * 0.7]); B.add(D.box, '#fff3dc', at(-1.3, 1.6, 1.52), [0.6, 0.6, 0.06], r).add(D.box, '#4a3550', at(-1.3, 1.6, 1.55), [0.42, 0.42, 0.06], r).add(D.box, '#fff3dc', at(1.3, 1.6, 1.52), [0.6, 0.6, 0.06], r).add(D.box, '#4a3550', at(1.3, 1.6, 1.55), [0.42, 0.42, 0.06], r);
}

// El marco de cada trozo de pantalla: el nombre abajo a la izquierda y, a la derecha, las vidas y los metros
function marco() {
  if (document.getElementById('vcvcss')) return; const e = document.createElement('style'); e.id = 'vcvcss'; e.textContent = (self.PAz || String)(`.mgx .vcv{position:absolute;box-sizing:border-box;border:2px solid #1d1b3a;pointer-events:none;overflow:hidden}.mgx .vcv::after{content:"";position:absolute;inset:0;border:clamp(3px,.42vmin,6px) solid var(--c)}.mgx .vcv.uno{border:0}.mgx .vcv.uno::after,.mgx .vcv.uno>b{display:none}
.mgx .vcv>b,.mgx .vcv>u{position:absolute;bottom:clamp(8px,1vw,18px);font:400 clamp(15px,2.3vmin,34px)/1 "Lilita One",sans-serif;color:#fff;background:var(--c);border:3px solid #1d1b3a;border-radius:99px;padding:.3em .7em;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;white-space:nowrap;box-sizing:border-box}.mgx .vcv>b{left:clamp(8px,1vw,18px);max-width:42%;overflow:hidden;text-overflow:ellipsis}
.mgx .vcv>u{right:clamp(8px,1vw,18px);display:flex;align-items:center;gap:.5em;background:#1d1b3a;text-decoration:none;-webkit-text-stroke:0}.mgx .vcv i{font-style:normal;color:#ff5a78;letter-spacing:.04em}.mgx .vcv s,.mgx .sc s{text-decoration:none;opacity:.28}.mgx .vcv em{font-style:normal;color:#ffd23f}.mgx .sc .vcs{color:#ff3d5f;font-size:.8em;letter-spacing:.02em}
.mgx .vcv>u.me{animation:vcme .5s}@keyframes vcme{20%{transform:scale(1.35) rotate(-4deg)}50%{transform:scale(.94) rotate(3deg)}}
.mgx .vcv span{position:absolute;left:0;right:0;top:30%;display:grid;gap:.18em;justify-items:center;text-align:center;font:400 clamp(24px,6.4vmin,76px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:7px #1d1b3a;paint-order:stroke fill;opacity:0;transform:scale(.5);transition:transform .3s cubic-bezier(.3,1.7,.5,1),opacity .2s}.mgx .vcv span b{font-weight:400}.mgx .vcv span small{font-size:.7em;color:#ffd23f}.mgx .vcv.no span{opacity:1;transform:none}.mgx .vcv.pa span{top:18%}.mgx .vcv.pa>b,.mgx .vcv.pa>u{opacity:0}`); document.head.append(e);
}

// ---------- Mando: cuatro flechas grandes. Un toque, un salto; si se deja pulsada, sigue saltando ----------
const FLE = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5.500L35.500 27.500q1.600 3.500-2.300 4H6.800q-3.900-.5-2.300-4z" fill="#fff" stroke="#1d1b3a" stroke-width="3.500" stroke-linejoin="round"/></svg>', NOM = ['Adelante', 'Izquierda', 'Atrás', 'Derecha'];
function estilo() {
  if (document.getElementById('vccss')) return; const e = document.createElement('style'); e.id = 'vccss'; e.textContent = (self.PAz || String)(`#cmg .vcp{flex:1;min-height:0;width:100%;display:grid;gap:clamp(8px,2.4cqmin,16px);grid-template:"u u u" minmax(0,1.35fr) "l d r" minmax(0,1fr) / 1fr 1fr 1fr}
#cmg .vcp button{display:grid;place-items:center;min-width:0;min-height:0;border:5px solid #fff;border-radius:26px;background:radial-gradient(circle at 50% 28%,#6cb0ff,#2f6fe0 72%);box-shadow:0 8px 0 #0e0c24;touch-action:none;transition:transform .04s,box-shadow .04s}#cmg .vcp button.dn{transform:translateY(6px);box-shadow:0 2px 0 #0e0c24;filter:brightness(1.15)}
#cmg .vcp .u{grid-area:u;background:radial-gradient(circle at 50% 28%,#8af0ae,#22b765 72%)}#cmg .vcp .l{grid-area:l}#cmg .vcp .d{grid-area:d;background:radial-gradient(circle at 50% 28%,#a9a3cf,#5a5290 72%)}#cmg .vcp .r{grid-area:r}#cmg .vcp svg{width:min(62%,20cqmin,110px);height:auto;pointer-events:none}#cmg .vcp .u svg{width:min(40%,26cqmin,140px)}#cmg .vcp .l svg{transform:rotate(-90deg)}#cmg .vcp .r svg{transform:rotate(90deg)}#cmg .vcp .d svg{transform:rotate(180deg)}
#cmg .vcp.no{filter:saturate(.35) brightness(.7)}#cmg .vcm{flex:none;display:flex;align-items:center;justify-content:center;gap:.7em;font:400 clamp(20px,6.4cqmin,34px)/1 "Lilita One",sans-serif;color:#ffd23f}#cmg .vcm i{font-style:normal;color:#ff5a78;letter-spacing:.06em}#cmg .vcm s{text-decoration:none;color:#fff;opacity:.28}#cmg .vcm.me{animation:vcme .5s}@keyframes vcme{20%{transform:scale(1.35) rotate(-4deg)}50%{transform:scale(.94) rotate(3deg)}}
@container cmg (min-aspect-ratio:1/1){#cmg .vcp{grid-template:"l r u" minmax(0,1.7fr) "l r d" minmax(0,1fr) / 1fr 1fr 1.7fr}#cmg .vcp .u svg{width:min(36%,24cqmin,140px)}#cmg .vcp .d svg{width:min(26%,15cqmin,90px)}}`); document.head.append(e);
}
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c; css(); estilo();
  if (c.first) {
    el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div><div class="vcm"><i>${vidas(VID)}</i><em style="font-style:normal">0 m</em></div><div class="vcp">${LETRA.map((q, i) => `<button class="${q}" data-d="${i}" aria-label="${NOM[i]}">${FLE}</button>`).join('')}</div>`; g.j = Date.now() % 1e9; g.pu = [];
    const di = (d, h) => send({ g: mg.n, k: 'vc', d, j: g.j, h }, true);
    el.querySelectorAll('.vcp button').forEach((b) => { const d = +b.dataset.d; holdBtn(b, () => { g.pu = g.pu.filter((q) => q !== d).concat(d); g.j++; di(d, 1); vibrate(10); }, () => { g.pu = g.pu.filter((q) => q !== d); const q = g.pu[g.pu.length - 1]; di(q ?? d, q === undefined ? 0 : 1); }); });
    di(-1, 0);
  }
  if (!lv) return; const y = (lv.ca || []).find((x) => x[0] === mine.id); if (!y) return; const [, f, q, v] = y, m = el.querySelector('.vcm');
  if (g.f !== f) { g.f = f; m.querySelector('em').textContent = `${f} m`; }
  if (g.v !== v) { if (v < g.v) { m.classList.remove('me'); void m.offsetWidth; m.classList.add('me'); } g.v = v; m.querySelector('i').innerHTML = vidas(v); }
  if (g.q !== q) { if (q === 1) vibrate([140, 60, 140]); else if (q === 3) vibrate([220, 70, 220]); else if (q === 4) vibrate([50, 40, 50]); g.q = q; el.querySelector('.vcp').classList.toggle('no', q === 1 || q === 3); }
  const jug = lv.ph === 'go' || lv.ph === 'prac';
  estado(el, lv.ph === 'end' ? 'Mira la pantalla' : q === 3 ? 'Al palco. ¡Anima a los demás!' : q === 1 ? '¡Ay! Una vida menos' : q === 4 && jug ? '¡Estampida! ¡Sal de ahí!' : jug ? '¡Llega lo más lejos que puedas!' : 'Un toque, un salto', q === 1 || q === 3 || (q === 4 && jug) ? 'mal' : jug ? 's' : '');
}
