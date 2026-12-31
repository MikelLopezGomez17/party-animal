// Canoas Perdidas: bajamos todos el río en canoa y el río se parte en tres caminos.
// La cámara va detrás de las canoas, mirando río abajo, pero un banco de niebla tapa lo que viene. Mientras tanto,
// cada uno elige en secreto en su móvil: izquierda, medio o derecha. Al acabarse el tiempo la niebla se deshace
// y se ve lo que hay: un tronco cruzado o una catarata mandan al agua a quien entre ahí.
// Las primeras rondas hay dos caminos buenos y uno malo; después, solo uno bueno. Gana la última canoa a flote.
// Si caen a la vez todos los que quedan, esa ronda no cuenta. Los que caen juntos se reparten el premio de sus puestos.
// Versión sorpresa «¡Rápidos!» (mg.vr = 1): sin niebla, sin secretos y sin rondas. Río abajo cada vez más deprisa, esquivando lo que viene:
// tocar un cartel del móvil cambia de camino al momento. Las reglas están en cnsim.js (pasoRap); aquí solo se dibujan.
import { PAL, LUZ, frond, bag as saco, AGUA, HORA } from './mg-mates.js';
import { domo } from './luz.js';
import { CAL } from './calidad.js';
import { luciernagas } from './decor.js';
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, hiss } from './sfx.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, liveSender, vibrate, practice, MGDBG, seeded } from './mgkit.js';
import { SAFE2, OK, LOG, FALL, RAMA, COCO, layout, newRace, afloat, resolve, standing, nuevoRap, pasoRap, acomoda, filaR, finRap, clasRap } from './cnsim.js';
import { performance, setTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame } from './reloj.js';

const CH = 5.6, CW = 4.4, ISL = 1.2;   // separación entre caminos, ancho de cada uno y ancho de las isletas
const RW = 8.6;                        // media anchura del río
const SEG = 90, OPEN = 54, FORK = 36;  // cada tramo: 54 de río abierto y 36 partido en tres caminos
const T0 = 70;                         // dónde está la primera bifurcación
const OBST = 22;                       // el tronco, contado desde la punta de las isletas
const PIT0 = 20, PIT1 = 30;            // la catarata: del borde al muro de roca
const DEEP = 8;                        // lo que cae la catarata
const PICK = 8;                        // segundos para elegir
const FOG_CLEAR = [46, 100];           // niebla normal del río (desde dónde empieza y dónde ya no se ve nada)
const FOG_IN = 1.0, FOG_OUT = 1.15;    // segundos que tarda el banco de niebla en llegar y en deshacerse
const REVEAL = 17;                     // a cuántos metros de las isletas están las canoas cuando se deshace la niebla
const V_SLOW = 1.6, RUN_S = 4;         // remando tranquilos; y segundos desde que se lanzan hasta el obstáculo
const PRAC = 10;
const ARROW = ['◀', '▲', '▶'];
const SIDE = ['IZQUIERDA', 'MEDIO', 'DERECHA'];
const tipOf = (s) => T0 + SEG * s;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`);

const ICON = [
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 4 3 12l10 8v-5h8V9h-8z" fill="#fff" stroke="#1d1b3a" stroke-width="2" stroke-linejoin="round"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 13h5v8h6v-8h5z" fill="#fff" stroke="#1d1b3a" stroke-width="2" stroke-linejoin="round"/></svg>',
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4l10 8-10 8v-5H3V9h8z" fill="#fff" stroke="#1d1b3a" stroke-width="2" stroke-linejoin="round"/></svg>',
];
const board = (k, tag = 'button') => `<${tag} class="cnbd ${'lmr'[k]}" data-c="${k}"${tag === 'button' ? ` aria-label="${SIDE[k]}"` : ''}><span>${k === 2 ? `<b>${SIDE[k]}</b>${ICON[k]}` : `${ICON[k]}<b>${SIDE[k]}</b>`}</span></${tag}>`;

function css() {
  if (document.getElementById('cncss')) return;
  const s = document.createElement('style');
  s.id = 'cncss';
  s.textContent = (self.PAz || String)(`
.cnbd{position:relative;appearance:none;border:0;padding:0;margin:0;background:#1d1b3a;clip-path:var(--sh);color:#fff;font:400 clamp(17px,7cqmin - 2px,34px)/1 "Lilita One",sans-serif;display:grid;place-items:center;touch-action:none;transition:transform .06s,filter .2s;-webkit-tap-highlight-color:transparent;min-width:0;min-height:0}
.cnbd::before{content:"";position:absolute;inset:5px;clip-path:var(--sh);background:repeating-linear-gradient(90deg,rgba(29,27,58,.1) 0 2px,transparent 2px 27px),linear-gradient(var(--c1),var(--c2))}
.cnbd>span{position:relative;display:flex;align-items:center;justify-content:center;gap:.35em;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill;pointer-events:none}
.cnbd b{font-weight:400}
.cnbd svg{width:1.3em;height:1.3em;flex:none}
.cnbd.l{--sh:polygon(0 50%,19% 0,100% 0,100% 100%,19% 100%);--c1:#ffb878;--c2:#ee7526}
.cnbd.m{--sh:polygon(50% 0,100% 30%,100% 100%,0 100%,0 30%);--c1:#ffe680;--c2:#efb01f}
.cnbd.r{--sh:polygon(0 0,81% 0,100% 50%,81% 100%,0 100%);--c1:#8eecd0;--c2:#23a886}
.cnbd.l>span{padding-left:15%}.cnbd.r>span{padding-right:15%}.cnbd.m>span{padding-top:9%}
.cnbd.sel{transform:scale(1.035);filter:brightness(1.1) saturate(1.25)}
.cnbd.dim{filter:grayscale(.9) brightness(.6)}
.cnbd.off{filter:grayscale(.5) brightness(.82)}
.cnbd.bad::before,.cnbd.bad>span{filter:grayscale(1) brightness(.5)}
.cnbd.bad.sel::before,.cnbd.bad.sel>span{filter:grayscale(.75) brightness(.62) sepia(.5) hue-rotate(-40deg) saturate(3)}
.cnbd .cntg{position:absolute;left:50%;bottom:11%;transform:translateX(-50%) scale(0);font:400 clamp(11px,3.9cqmin - 2px,18px)/1.55 "Lilita One",sans-serif;font-style:normal;letter-spacing:.04em;color:#fff;background:#1d1b3a;border:3px solid #1d1b3a;border-radius:99px;padding:0 .85em;white-space:nowrap;transition:transform .2s cubic-bezier(.2,1.6,.4,1);pointer-events:none}
.cnbd .cntg.on{transform:translateX(-50%) scale(1)}
.cnbd .cntg.ok{background:#17a35a}
.cnbd .cntg.ko{background:#e23b4e}
.cnbd.l .cntg{left:59%}.cnbd.r .cntg{left:41%}
.mgx.cnup .big{top:19%;font-size:clamp(32px,6.4vw - 2px,90px)}
.mgx.cnup .sub{top:calc(19% + clamp(26px,4.4vw,62px));font-size:clamp(16px,2.8vw - 2px,34px)}
.mgx .cnsg{position:absolute;left:50%;top:clamp(58px,9.5vh,104px);transform:translate(-50%,-14px);display:grid;justify-items:center;gap:clamp(6px,1vh,10px);opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;width:max-content;max-width:96vw}
.mgx .cnsg.on{opacity:1;transform:translate(-50%,0)}
.mgx .cnsg p{margin:0;font:400 clamp(15px,2.5vw - 2px,28px)/1.15 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-align:center}
.mgx .cnsg p.hard{color:#ffd23f}
.mgx .cnsg .row{display:flex;gap:clamp(8px,1.3vw,16px);filter:drop-shadow(0 6px 0 rgba(14,12,36,.5))}
.mgx .cnsg .cnbd{width:clamp(104px,16vw,196px);height:clamp(46px,6.4vw,78px);font-size:clamp(11px,2vw - 2px,22px)}
.mgx .cnsg .cntm{display:block;box-sizing:border-box;width:100%;height:clamp(12px,1.8vh,18px);border-radius:99px;border:3px solid #1d1b3a;background:#fff;overflow:hidden}
.mgx .cnsg .cntm u{display:block;height:100%;width:100%;background:#ff3d7f;transform-origin:0 50%}
.mgx .cnlab{position:absolute;left:0;top:0;display:grid;justify-items:center;pointer-events:none;will-change:transform;transition:opacity .25s}
.mgx .cnlab.hid{opacity:0}
.mgx .cnlab b{font:400 clamp(20px,3.3vw - 2px,42px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-shadow:0 3px 0 #1d1b3a;min-height:1em}
.mgx .cnlab.ok b{color:#7dff9a}.mgx .cnlab.bad b{color:#ff5a5a}
.mgx .cnlab.c0 b{color:#ffa45c}.mgx .cnlab.c1 b{color:#ffd23f}.mgx .cnlab.c2 b{color:#6fe6c4}
.mgx .cnlab span{display:flex;align-items:center;gap:6px;font:400 clamp(11px,1.7vw - 2px,18px)/1.25 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;background:var(--c);border:3px solid #1d1b3a;border-radius:10px;padding:0 9px;margin-top:3px;white-space:nowrap}
.cnby[hidden]{display:none!important}
.cnby{display:inline-block;box-sizing:border-box;width:1em;height:1em;border-radius:50%;border:.27em solid;border-color:#ff4d4d #fff #ff4d4d #fff;outline:2px solid #1d1b3a;vertical-align:-.12em}
#cmg .cnw{display:flex;flex-direction:column;gap:1.6cqh;flex:1;min-height:0;width:100%}
#cmg .cntop{display:grid;justify-items:center;gap:1cqh;flex:none}
#cmg .cntop .st{text-align:center}
#cmg .cnbar{width:min(92%,460px);height:clamp(12px,3cqmin,18px);border-radius:99px;border:3px solid #1d1b3a;background:rgba(255,255,255,.22);overflow:hidden;opacity:0;transition:opacity .2s}
#cmg .cnbar.on{opacity:1}
#cmg .cnbar u{display:block;height:100%;width:100%;background:#ffd23f;transform-origin:0 50%;will-change:transform}
#cmg .cnsgn{position:relative;flex:1;min-height:0;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:2cqh;padding:0 1cqw 1.6cqh;filter:drop-shadow(0 8px 0 #0e0c24)}
#cmg .cnpost{position:absolute;left:50%;top:4%;bottom:0;width:clamp(18px,7cqw,34px);transform:translateX(-50%);background:linear-gradient(90deg,#6b4423,#a8733f 45%,#6b4423);border:4px solid #1d1b3a;border-radius:10px}
#cmg .cnbd.l{margin-right:9%}#cmg .cnbd.r{margin-left:9%}#cmg .cnbd.m{margin:0 4.5%}
#cmg .cnbd.dn{transform:translateY(4px) scale(.98)}
@container cmg (min-aspect-ratio:1/1){
  #cmg .cnsgn{grid-template-rows:minmax(0,1fr);grid-template-columns:repeat(3,minmax(0,1fr));gap:2.6cqw;padding:0 1cqw 2cqh}
  #cmg .cnbd.l,#cmg .cnbd.r,#cmg .cnbd.m{margin:0}
  #cmg .cnbd{font-size:clamp(11px,min(7cqmin,4.3cqw) - 2px,34px)}
  #cmg .cnbd>span{flex-direction:column}
  #cmg .cnbd.r>span{flex-direction:column-reverse}
  #cmg .cnbd.l>span{padding-left:13%}#cmg .cnbd.r>span{padding-right:13%}#cmg .cnbd.m>span{padding-top:16%}
  #cmg .cnpost{top:30%}
}
`);
  document.head.appendChild(s);
}

// ---------- Forma del río ----------
// El río ya no es recto: todo el cauce serpentea (meandro) y, dentro de la bifurcación, cada camino hace sus propias curvas.
// Las reglas siguen contando en «coordenadas de río» (u: de lado a lado; s: metros río abajo) y riverX() dice dónde cae
// cada punto en el mundo: cambian el dibujo y la trayectoria que se ve, no cuándo ni dónde pasa cada cosa.
const LOOP = SEG * 3;                  // el río se repite cada tres tramos (los tres que se van turnando)
const WE = CH + CW / 2;                // del centro del río a la orilla
const TAU = Math.PI * 2;
const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const segIx = (s) => Math.floor((s - (T0 - OPEN)) / SEG);
const meander = (s) => { const a = (TAU * s) / LOOP; return 3.1 * Math.sin(2 * a + 0.6) + 1.9 * Math.sin(3 * a + 2.1) + 0.8 * Math.sin(5 * a + 4); };
const BEND = [[0.4, 2.2, 4.1], [3.3, 0.9, 5.2], [1.7, 4.6, 2.8]];   // las curvas de cada camino en cada uno de los tres tramos
// Cuánto se aparta de su sitio el camino k (0, 1, 2) a `sl` metros de la punta de las isletas
const chanOff = (k, sl, m) => {
  if (sl <= 0 || sl >= FORK) return 0;
  const env = sstep(0, 10, sl) * (1 - sstep(FORK - 8, FORK, sl)), p = BEND[m][k];
  return env * (k === 1 ? 0.85 * Math.sin(sl * 0.17 + p) : (k - 1) * (1.25 + 0.75 * Math.sin(sl * 0.21 + p)));
};
function riverX(u, s) {
  const i = segIx(s), sl = s - tipOf(i);
  let x = u + meander(s);
  if (sl > 0) {
    // Cada camino se mueve entero; las isletas, entre medias, se estiran o se encogen
    const m = ((i % 3) + 3) % 3, o1 = chanOff(1, sl, m), a = CH - CW / 2, b = CW / 2;
    if (u <= -b) { const o0 = chanOff(0, sl, m); x += u <= -a ? o0 : o0 + (o1 - o0) * ((u + a) / (a - b)); }
    else if (u >= b) { const o2 = chanOff(2, sl, m); x += u >= a ? o2 : o1 + (o2 - o1) * ((u - b) / (a - b)); }
    else x += o1;
  }
  return x;
}
// Hacia dónde tuerce el río en ese punto (para orientar canoas, troncos y cataratas)
const riverYaw = (u, s) => -Math.atan((riverX(u, s + 0.8) - riverX(u, s - 0.8)) / 1.6);
// Las orillas no van a cordel: entrantes y calas que ensanchan el río. Cerca de la bifurcación se cierran: ahí manda el ancho de los caminos.
const coveW = (sl) => sstep(-OPEN, -OPEN + 9, sl) * (1 - sstep(-13, -3, sl));
const bankE = (side, s) => {
  const a = (TAU * s) / LOOP, sl = s - tipOf(segIx(s));
  return coveW(sl) * Math.max(0, 0.9 + 1.15 * Math.sin(7 * a + (side > 0 ? 1.3 : 4.4)) + 0.75 * Math.sin(13 * a + (side > 0 ? 5.1 : 0.7)) + 0.22 * Math.sin(31 * a + side));
};

// ---------- Saco de piezas ----------
// La selva son miles de piezas pequeñas; dibujadas una a una no habría tablet que lo aguantase.
// bag() las junta en una sola malla con el color en los vértices: una llamada de dibujo (dos si lleva contorno).
function bag() {
  const P = [], N = [], C = [], U = [], I = [];
  const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3(), c1 = new THREE.Color(), c2 = new THREE.Color();
  const B = {
    // Una pieza: forma base, posición, escala, giro [inclinación, rumbo, ladeo] y color. `low` oscurece (número) o cambia (color) la parte de abajo.
    add(geo, p, s = 1, r = null, col = '#ffffff', low = null) {
      e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0, 'YXZ');
      m4.compose(ps.set(p[0], p[1], p[2]), q.setFromEuler(e), typeof s === 'number' ? sc.set(s, s, s) : sc.set(s[0], s[1], s[2]));
      n3.getNormalMatrix(m4);
      const gp = geo.attributes.position, gn = geo.attributes.normal, gi = geo.index, base = P.length / 3;
      c1.set(col);
      if (low !== null) { if (typeof low === 'number') c2.copy(c1).multiplyScalar(low); else c2.set(low); }
      const y0 = geo.boundingBox.min.y, yh = (geo.boundingBox.max.y - y0) || 1;
      for (let i = 0; i < gp.count; i++) {
        const k = low === null ? 1 : Math.min(1, ((gp.getY(i) - y0) / yh) * 1.5);
        v.fromBufferAttribute(gp, i).applyMatrix4(m4); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(gn, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z);
        if (k < 1) C.push(c2.r + (c1.r - c2.r) * k, c2.g + (c1.g - c2.g) * k, c2.b + (c1.b - c2.b) * k); else C.push(c1.r, c1.g, c1.b);
      }
      if (gi) for (let i = 0; i < gi.count; i++) I.push(base + gi.getX(i)); else for (let i = 0; i < gp.count; i++) I.push(base + i);
      return B;
    },
    // Vértice suelto (tiras de suelo, agua y espuma); devuelve su número para montar los cuadros
    vert(x, y, z, col, tu = 0, tv = 0, nx = 0, ny = 1, nz = 0) { P.push(x, y, z); N.push(nx, ny, nz); c1.set(col); C.push(c1.r, c1.g, c1.b); U.push(tu, tv); return P.length / 3 - 1; },
    quad(a, b, c, d, flip) { if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); },
    get tris() { return I.length / 3; },
    geo(normals) {
      const g = new THREE.BufferGeometry(), n = P.length / 3;
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      if (U.length === n * 2) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      if (normals) g.computeVertexNormals();
      return g;
    },
  };
  return B;
}

// ---------- Texturas dibujadas aquí mismo (sin archivos) ----------
// Agua: en el rojo, vetas oscuras; en el verde, hilos claros de corriente; en el azul, motas para los destellos. Se repite sin costuras.
function flowTexture(rnd) {
  const n = 256, cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  const pill = (col, x, y, len, w, bend) => {
    g.strokeStyle = col; g.lineWidth = w;
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + bend, y + oy + len / 2, x + ox, y + oy + len); g.stroke(); }
  };
  for (let i = 0; i < 18; i++) pill('#ff0000', rnd() * n, rnd() * n, 50 + rnd() * 90, 6 + rnd() * 10, (rnd() - 0.5) * 18);
  for (let i = 0; i < 24; i++) pill('#00ff00', rnd() * n, rnd() * n, 24 + rnd() * 64, 2.4 + rnd() * 2.8, (rnd() - 0.5) * 12);
  g.fillStyle = '#0000ff';
  for (let i = 0; i < 44; i++) { const x = rnd() * n, y = rnd() * n, r = 3 + rnd() * 6; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.beginPath(); g.ellipse(x + ox, y + oy, r * 0.6, r, 0, 0, TAU); g.fill(); } }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// Espuma de orilla: llena junto a la tierra y deshecha en lóbulos hacia el agua. El corte sube y baja con el tiempo: parece que respira.
function foamTexture(rnd) {
  const w = 128, h = 32, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  const blob = (x, y, r) => { for (const ox of [-w, 0, w]) { const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#000000'); g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y, r, 0, TAU); g.fill(); } };
  for (let i = 0; i < 20; i++) blob(rnd() * w, 1 + rnd() * 8, 7 + rnd() * 8);
  for (let i = 0; i < 7; i++) blob(rnd() * w, 15 + rnd() * 9, 4 + rnd() * 5);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ---------- Piezas del escenario ----------
// La canoa se ve pequeña: casco y remo con formas propias de pocos triángulos
const HULL = new THREE.SphereGeometry(1, 18, 12), POLE = new THREE.CylinderGeometry(1, 1, 1, 8);
HULL.userData.keep = POLE.userData.keep = true;
function buildCanoe(col) {
  const g = new THREE.Group();
  g.add(mesh(HULL, toon(col), [0, 0.1, 0], [0.64, 0.42, 1.8]));
  g.add(mesh(HULL, toon('#4a3020', { outline: false }), [0, 0.36, 0], [0.43, 0.15, 1.42]));
  g.add(mesh(G.box, toon('#f6e7c8', { outline: false }), [0, 0.4, -1.05], [0.5, 0.16, 0.09]));   // banco de proa
  // Remo
  const pad = new THREE.Group();
  pad.add(mesh(POLE, toon('#c98f55'), [0, -0.42, 0], [0.045, 1.0, 0.045]));   // el origen es el puño de arriba
  pad.add(mesh(G.box, toon('#ffd23f'), [0, -1.02, 0], [0.26, 0.42, 0.06]));
  g.add(pad);
  return { g, pad };
}

export async function play(stage, info) {
  css();
  const { pl, team, teams, mg } = info;
  const S = stage.scene;
  const ids = pl.map((p) => p.id), n = pl.length;
  const teamed = teams.some((t) => t.ids.length > 1);
  const race = newRace(mg.tm, mg.mode);
  const shown = { lives: { ...race.lives }, out: {} };   // lo que ya se ha visto en pantalla (las reglas van un paso por delante)

  // ---------- Selva amazónica ----------
  // Todo el decorado cuelga de `world`: para el podio se esconde entero.
  const world = new THREE.Group();
  S.add(world);
  const rnd = seeded(20270), rr = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];
  // Versión sorpresa «¡Rápidos!»: car lleva la carrera (reglas en cnsim.js)
  const RAP = info.mg.vr === 1, hard = (k) => k > SAFE2;
  const car = RAP ? nuevoRap(ids, { tip: tipOf, fork: FORK, tronco: OBST - 0.6, pozo: PIT0 + 0.8, ch: CH }) : null;
  if (RAP) for (const r of car.can) race.lives[r.id] = shown.lives[r.id] = r.vi;   // cada canoa lleva un flotador
  const lvOf = (p) => (p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);   // dificultad: 0 fácil, 1 normal, 2 difícil
  // Los bots eligen al azar; en fácil se equivocan más a menudo y en difícil tienen más ojo
  const botPick = (p) => {
    const lv = lvOf(p), all = [0, 1, 2], good = all.filter((k) => lay[k] === OK), bad = all.filter((k) => lay[k] !== OK), any = (a) => a[Math.floor(Math.random() * a.length)];
    const k = any(all);
    if (lv === 0 && lay[k] === OK && bad.length && Math.random() < 0.6) return any(bad);
    if (lv === 2 && lay[k] !== OK && good.length && Math.random() < 0.35) return any(good);
    return k;
  };
  const HAZE = '#e3f1cf';   // bruma cálida y húmeda del fondo (la niebla de la elección es otra cosa: un banco de nubes blancas)
  S.background = new THREE.Color(HAZE);
  S.fog = new THREE.Fog(HAZE, FOG_CLEAR[0], FOG_CLEAR[1]);
  // Luz de selva: el sol más cálido y, desde abajo, el verde que rebota en las hojas (son las luces del escenario, no se añade ninguna)
  const lights = [];   // para el podio se devuelven a su color
  for (const l of S.children) {
    if (l.isDirectionalLight) { lights.push([l.color, l.color.clone()]); l.color.set('#ffe9bd'); }
    else if (l.isHemisphereLight) { lights.push([l.groundColor, l.groundColor.clone()]); l.groundColor.set('#7f9f86'); }
  }
  const noLine = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
  const vegM = toon('#ffffff', { vc: true });                                              // con contorno: lo que se ve de cerca
  const farM = toon('#ffffff', { vc: true, outline: false });                              // sin contorno: la selva del fondo
  const groundM = toon('#ffffff', { vc: true, outline: false, side: THREE.DoubleSide });   // orillas e isletas
  const flatVC = noLine(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const foamM = flat('#ffffff'), deepM = flat('#0f5c6b');
  const mistM = flat('#ffffff', { transparent: true, opacity: 0.78, depthWrite: false });
  // Agua: el color va en los vértices (más turbia o más limpia según la zona) y encima corren dos capas de vetas a distinta velocidad
  const flowT = flowTexture(rnd), flowU = { value: 0 };
  const waterM = noLine(new THREE.MeshBasicMaterial({ vertexColors: true, map: flowT, side: THREE.DoubleSide }));
  waterM.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, HORA); sh.uniforms.uFlow = flowU;
    sh.vertexShader = 'varying vec3 vPW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uFlow; uniform float uT; varying vec3 vPW;\n' + AGUA + sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
	vec4 w1 = texture2D( map, vMapUv );
	vec4 w2 = texture2D( map, vMapUv * vec2( 0.57, 0.61 ) + vec2( 0.37, uFlow ) );
	diffuseColor.rgb = aguaBase( vMapUv * vec2( 9.0, 18.0 ), vColor.r, uT, 1.6, 1.0 - smoothstep( 16.0, 46.0, distance( cameraPosition, vPW ) ), normalize( cameraPosition - vPW ) );
	diffuseColor.rgb *= 1.0 - 0.13 * max( w1.r, w2.r * 0.8 );
	diffuseColor.rgb = mix( diffuseColor.rgb, colEspuma(), 0.13 * max( w1.g, w2.g * 0.7 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, colEspuma(), smoothstep( 0.35, 0.8, w1.b * w2.b ) * 0.8 );`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = mix( 1.0, 1.0 - briAgua, uMasc );');
  };
  // Espuma de las orillas: una tira blanca recortada por una textura; el corte sube y baja y la espuma parece ir y venir
  const foamT = foamTexture(rnd);
  const edgeM = noLine(new THREE.MeshBasicMaterial({ color: '#ffffff', alphaMap: foamT, alphaTest: 0.5, side: THREE.DoubleSide }));
  // El cielo y sus nubes no se velan por distancia: se funden con la bruma cuando se cierra la niebla de la elección
  const skyU = { value: 0 };
  const skyFog = (m) => {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSkyFog = skyU;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uSkyFog;\nvoid main() {').replace('#include <fog_fragment>', '#ifdef USE_FOG\n\tgl_FragColor = vec4( fogColor, max( uSkyFog, vColor.r ) );\n#endif');
    };
    return noLine(m);
  };

  const facetas = (g) => { g.computeVertexNormals(); return g; };
  const T = {   // formas base, de muy pocos triángulos
    sph: facetas(new THREE.IcosahedronGeometry(1, 1)), sph6: facetas(new THREE.DodecahedronGeometry(1, 0)), hoja: frond(1, 0.26, 0.42, 4).rotateY(-Math.PI / 2), leaf: new THREE.SphereGeometry(1, 4, 2), puff: new THREE.SphereGeometry(1, 8, 5),
    tube: new THREE.CylinderGeometry(0.72, 1, 1, 7, 1, true), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cone: new THREE.ConeGeometry(1, 1, 6), blade: new THREE.ConeGeometry(1, 1, 4, 1, true),
    pad: new THREE.CylinderGeometry(1, 0.9, 1, 8), box: new THREE.BoxGeometry(1, 1, 1),
  };
  for (const g of Object.values(T)) g.computeBoundingBox();
  const GREEN = [...PAL.copa, ...PAL.mata, ...PAL.lima, PAL.hoja[0], PAL.hoja[1]];
  const DEEPG = ['#24804a', '#2d9454', '#2c8a4a', '#2f8f5c', '#36a85e'];
  const BARK = [PAL.corteza, '#94643a', '#7d5230', PAL.tronco[1]];
  const BLOOM = ['#ff5fa2', '#ff7a3d', '#ffd23f', '#f2f2ff', '#c86bff'];
  const PROF = [[0, -0.45], [0.45, 0.14], [1.3, 0.42], [3.2, 0.62], [9, 0.9]];   // perfil de la orilla: distancia a la línea del agua → altura
  const gy = (d) => { if (d <= 0.45) return 0.14; for (let k = 2; k < PROF.length; k++) if (d <= PROF[k][0]) { const a = PROF[k - 1], b = PROF[k]; return a[1] + (b[1] - a[1]) * ((d - a[0]) / (b[0] - a[0])); } return 0.9 + (d - 9) * 0.03; };

  // --- Plantas ---
  const blob = (B, x, y, z, r, col, sq = 0.75, low = 0.62, geo = T.sph) => { const a = rnd() * 3; if (geo === T.sph && r > 0.3) (B.H ||= saco(LUZ.dia)).add(geo, col, [x, y, z], [r, r * sq, r], [0, a, 0], { low: PAL.copaBaja, hoja: 0, solo: true }); return B.add(geo, [x, y, z], [r, r * sq, r], [0, a, 0], col, low); };
  const conHojas = (m, B) => { const h = B.H?.copas(); if (h) m.add(h); return m; };
  // Árbol: tronco algo torcido y copa de varias bolas
  const tree = (B, x, y, z, h, far) => {
    const r = h * rr(0.3, 0.4), tr = h * 0.04 + 0.08, la = rnd() * TAU, lt = rr(0, 0.12), col = far ? pick(DEEPG) : pick(GREEN), geo = far ? T.sph6 : T.sph, ox = Math.sin(la) * Math.sin(lt), oz = Math.cos(la) * Math.sin(lt);
    B.add(T.tube, [x + ox * h * 0.42, y + h * 0.42 - 0.15, z + oz * h * 0.42], [tr, h * 0.86, tr], [lt, la, 0], pick(BARK), 0.75);
    const tx = x + ox * h * 0.85, tz = z + oz * h * 0.85, n = far ? 2 : 3 + (rnd() < 0.45 ? 1 : 0);
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = i ? r * rr(0.45, 0.8) : 0; blob(B, tx + Math.cos(a) * d, y + h * (i ? rr(0.74, 1) : 0.9), tz + Math.sin(a) * d, r * (i ? rr(0.55, 0.8) : 1), i === 1 && !far ? pick(GREEN) : col, rr(0.62, 0.8), 0.6, geo); }
    if (!far && rnd() < 0.3) { const a = rnd() * TAU; blob(B, tx + Math.cos(a) * r * 0.8, y + h * 0.92, tz + Math.sin(a) * r * 0.8, 0.17, pick(BLOOM), 1, null, T.leaf); }
  };
  // Ceiba gigante: tronco ancho con raíces de contrafuerte y copa en parasol, muy por encima de todo lo demás
  const ceiba = (B, x, y, z, h) => {
    const bark = pick(['#8d7c66', '#978571', '#84735f']), r0 = h * 0.05 + 0.4, a0 = rnd() * TAU, col = pick(['#1f8a45', '#2a9d4f', '#168a5c']), R = h * rr(0.3, 0.36);
    B.add(T.tube, [x, y + h * 0.37, z], [r0, h * 0.78, r0], null, bark, 0.7);
    for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * TAU + rr(-0.2, 0.2), L = r0 * rr(2.2, 3.1), hh = h * rr(0.2, 0.3); B.add(T.cone, [x + Math.cos(a) * L * 0.4, y + hh * 0.5 - 0.2, z + Math.sin(a) * L * 0.4], [L * 0.62, hh, r0 * 0.22], [0, -a, 0], bark, 0.7); }
    for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1 + 0.6, L = R * 0.9; B.add(T.tube, [x + Math.cos(a) * L * 0.42, y + h * 0.7, z + Math.sin(a) * L * 0.42], [r0 * 0.3, L, r0 * 0.3], [1.05, Math.PI / 2 - a, 0], bark, 0.75); }
    blob(B, x, y + h * 0.84, z, R, col, 0.42, 0.55);
    for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * TAU, d = R * rr(0.6, 0.85); blob(B, x + Math.cos(a) * d, y + h * rr(0.76, 0.9), z + Math.sin(a) * d, R * rr(0.5, 0.68), i % 2 ? pick(GREEN) : col, rr(0.45, 0.6), 0.55); }
  };
  // Palmera: tronco fino que se va curvando hacia `la` y un penacho de hojas que caen
  const palm = (B, x, y, z, h, la, lean) => {
    const bark = PAL.tronco, col = pick(PAL.hoja), n = 4, seg = h / n, tr = 0.16 + h * 0.018;
    let px = x, py = y - 0.15, pz = z;
    for (let i = 0; i < n; i++) {
      const t = lean * (0.35 + i * 0.55), ax = Math.sin(t) * Math.sin(la), ay = Math.cos(t), az = Math.sin(t) * Math.cos(la), w = tr * (1 - i * 0.16);
      B.add(T.tube, [px + ax * seg * 0.5, py + ay * seg * 0.5, pz + az * seg * 0.5], [w, seg * 1.06, w], [t, la, 0], bark[i % 2], 0.8);
      px += ax * seg; py += ay * seg; pz += az * seg;
    }
    const nf = 8, a0 = rnd() * TAU, L = h * 0.3 + 0.9;
    for (let i = 0; i < nf; i++) {
      const a = a0 + (i / nf) * TAU + rr(-0.2, 0.2), dr = i % 2 ? rr(0.5, 0.85) : rr(0.1, 0.4), c = Math.cos(dr);
      void c; B.add(T.hoja, [px, py + 0.06, pz], [L * 1.05, L, L * 1.05], [dr * 0.45, a, 0], i % 3 ? col : pick(PAL.hoja), 0.72);
    }
    B.add(T.leaf, [px, py + 0.1, pz], 0.3, null, '#8a6a3f', 0.7);
  };
  // Helecho: roseta de hojas arqueadas. Mata de hojas grandes: pocas, anchas y más tiesas, a veces con su flor
  const fern = (B, x, y, z, k, col) => { const n = 5 + Math.floor(rnd() * 2), a0 = rnd() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU + rr(-0.25, 0.25), up = rr(0.25, 0.7), L = k * rr(0.8, 1.15), c = Math.cos(up); B.add(T.leaf, [x + Math.sin(a) * c * L * 0.45, y + Math.sin(up) * L * 0.45 + 0.04, z + Math.cos(a) * c * L * 0.45], [L * 0.2, 0.05, L * 0.5], [-up, a, 0], col, 0.65); } };
  const bigLeaf = (B, x, y, z, k) => {
    const n = 3 + Math.floor(rnd() * 2), a0 = rnd() * TAU, col = pick(['#2f9f55', '#3bb05a', '#249060', '#4ab84f']);
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU + rr(-0.3, 0.3), up = rr(0.75, 1.15), L = k * rr(0.85, 1.2), c = Math.cos(up); B.add(T.leaf, [x + Math.sin(a) * c * L * 0.5, y + Math.sin(up) * L * 0.5, z + Math.cos(a) * c * L * 0.5], [L * 0.34, 0.05, L * 0.52], [-up, a, 0], col, 0.7); }
    if (rnd() < 0.5) B.add(T.leaf, [x, y + k * 0.95, z], [0.12 * k, 0.32 * k, 0.12 * k], [rr(-0.2, 0.2), 0, rr(-0.2, 0.2)], pick(['#ff5a36', '#ff8a2a', '#ff4f8f']), 0.8);
  };
  const bush = (B, x, y, z, r, far) => {
    const col = far ? pick(DEEPG) : pick(GREEN), geo = far ? T.sph6 : T.sph;
    blob(B, x, y + r * 0.45, z, r, col, 0.72, 0.6, geo);
    if (rnd() < 0.7) { const a = rnd() * TAU; blob(B, x + Math.cos(a) * r * 0.7, y + r * 0.4, z + Math.sin(a) * r * 0.7, r * rr(0.55, 0.75), far ? col : pick(GREEN), 0.75, 0.6, geo); }
    if (!far && rnd() < 0.3) { const a = rnd() * TAU; blob(B, x + Math.cos(a) * r * 0.6, y + r * 0.85, z + Math.sin(a) * r * 0.6, 0.13, pick(BLOOM), 1, null, T.leaf); }
  };
  const reeds = (B, x, y, z, h) => {
    const n = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const hh = h * rr(0.6, 1.1), a = rnd() * TAU, d = rr(0, 0.32), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      B.add(T.blade, [px, y + hh * 0.5 - 0.1, pz], [0.05, hh, 0.05], [rr(-0.14, 0.14), 0, rr(-0.14, 0.14)], pick(['#8fc24f', '#6fae46', '#a5cf5c']));
      if (i < 2) B.add(T.leaf, [px, y + hh * 0.84, pz], [0.075, 0.2, 0.075], null, '#7a4f2c');
    }
  };
  const rock = (B, x, y, z, r) => {
    B.add(T.sph, [x, y + r * 0.25, z], [r * rr(0.9, 1.25), r * rr(0.6, 0.85), r * rr(0.85, 1.15)], [0, rnd() * 3, 0], pick(['#8d8fa3', '#7f8296', '#9a9aa8']), 0.7);
    if (rnd() < 0.75) B.add(T.sph6, [x + rr(-0.1, 0.1) * r, y + r * 0.62, z + rr(-0.1, 0.1) * r], [r * 0.7, r * 0.32, r * 0.66], null, pick(['#4fae4a', '#3f9c44', '#62b84f']));
  };
  const deadLog = (B, x, y, z, L, a) => {
    const r = rr(0.24, 0.36);
    B.add(T.cyl, [x, y + r * 0.7, z], [r, L, r], [Math.PI / 2, a, 0], '#7b5a3c', 0.75);
    for (let i = 0; i < 3; i++) { const t = rr(-0.4, 0.4) * L; B.add(T.sph6, [x + Math.sin(a) * t, y + r * 1.5, z + Math.cos(a) * t], [r * rr(0.8, 1.3), r * 0.4, r * rr(0.8, 1.3)], null, pick(['#4fae4a', '#62b84f'])); }
  };
  const lily = (B, x, z, r) => {
    B.add(T.pad, [x, 0.01, z], [r, 0.07, r], [0, rnd() * 3, 0], pick(['#3fa860', '#4db86a', '#35995a']), 0.7);
    if (rnd() < 0.3) { B.add(T.leaf, [x + r * 0.2, 0.12, z], [0.17, 0.1, 0.17], null, pick(['#ff8fc0', '#ffffff', '#ffc4de'])); B.add(T.leaf, [x + r * 0.2, 0.2, z], 0.06, null, '#ffd23f'); }
  };
  // Liana: un tubo que cuelga de (0,0,0) a (L,0,0) con una flecha D; la malla se cuelga de la primera copa y se orienta hacia la otra
  const vine = (B, L, D, r, col) => {
    const n = 14, k = 5;
    let prev = -1;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = t * L, y = -D * 4 * t * (1 - t), dy = (-D * 4 * (1 - 2 * t)) / L, il = 1 / Math.hypot(1, dy), tx = il, ty = dy * il;
      let first = -1;
      for (let j = 0; j < k; j++) { const a = (j / k) * TAU, c = Math.cos(a), s = Math.sin(a), nx = -ty * c, ny = tx * c; const id = B.vert(x + nx * r, y + ny * r, s * r, col, 0, 0, nx, ny, s); if (!j) first = id; }
      if (prev >= 0) for (let j = 0; j < k; j++) { const j2 = (j + 1) % k; B.quad(prev + j, prev + j2, first + j2, first + j); }
      prev = first;
    }
  };

  // --- Cielo: el de la hora que sea (luz.js) y, delante, un velo de bruma ---
  const sky = new THREE.Group();
  {
    const geo = new THREE.SphereGeometry(330, 20, 10, 0, TAU, 0, Math.PI * 0.56), p = geo.attributes.position, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const a = 1 - sstep(0.0, 0.3, p.getY(i) / 330);
      col.set([a, a, a], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const dome = new THREE.Mesh(geo, skyFog(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, transparent: true })));
    dome.renderOrder = -5; dome.frustumCulled = false;
    sky.add(dome, domo()); if (CAL.fx > 0.5) sky.add(luciernagas(46, 13, 4.5));
  }
  const cloudG = (() => { const B = bag(); for (const [x, y, z, s] of [[0, 0, 0, 1], [-0.95, -0.14, 0.1, 0.72], [0.98, -0.18, -0.08, 0.76], [-0.42, 0.42, -0.05, 0.62], [0.46, 0.5, 0.1, 0.66], [0.05, -0.12, 0.55, 0.7]]) B.add(T.puff, [x, y, z], [s, s * 0.86, s], null, '#ffffff', '#bfcdf2'); return B.geo(); })();
  const O3 = new THREE.Object3D();
  world.add(sky);

  // --- Lo que no se mueve: el fondo de las cataratas y la selva que sigue más allá de las orillas ---
  world.add(mesh(G.box, deepM, [0, -DEEP - 0.1, 0], [90, 0.2, 500]));
  const backM = toon('#236c3c', { outline: false });
  for (const sx of [-1, 1]) world.add(mesh(G.box, backM, [sx * 101, 1.55 - 4, 0], [120, 8, 500]));

  // Lo hondo que es el agua en cada sitio (va en el rojo del vértice): menos en las orillas y en algún bajío
  const wc = new THREE.Color();
  const waterCol = (u, s) => {
    const a = (TAU * s) / LOOP;
    const n1 = 0.5 + 0.5 * Math.sin(a * 9 + u * 0.42 + 1.3 * Math.sin(a * 4 + u * 0.2)), n2 = 0.5 + 0.5 * Math.sin(a * 6 - u * 0.55 + 2.1);
    return wc.setRGB(clamp((0.5 + sstep(0.45, 0.95, n1) * 0.2 - sstep(0.5, 1, n2) * 0.2) * (1 - sstep(WE - 2.6, WE + 0.6, Math.abs(u)) * 0.86), 0.04, 1), n1, n2);
  };
  // Tira de espuma a lo largo de una línea de orilla: cada punto es [x en tierra, z, x en el agua, z]
  const foamStrip = (B, pts, y = 0.02) => {
    let L = 0, pa = -1, pb = -1;
    pts.forEach((p, i) => {
      if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const a = B.vert(p[0], y, p[1], '#ffffff', L / 2.6, 1), b = B.vert(p[2], y, p[3], '#ffffff', L / 2.6, 0);
      if (i) B.quad(pa, a, b, pb);
      pa = a; pb = b;
    });
  };
  const foamRing = (B, x, z, r) => foamStrip(B, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return [x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(a) * (r + 0.5), z + Math.sin(a) * (r + 0.5)]; }), 0.025);

  // Tronco con musgo, una rama rota y la espuma del agua que choca contra él
  const tronco = (B, F, an) => {
    const L = an + 1.3, bark = '#8a5a33';
    B.add(T.cyl, [0, 0.3, 0], [0.56, L, 0.56], [0, 0, Math.PI / 2], bark, 0.72);
    B.add(T.tube, [0.9, 0.95, 0], [0.15, 0.9, 0.15], [0.3, 0, -0.5], bark);
    B.add(T.sph, [1.25, 1.45, -0.15], 0.42, null, '#2fa85a', 0.65);
    B.add(T.sph6, [-1, 0.8, 0], [0.65, 0.2, 0.5], null, '#58c978');
    B.add(T.sph6, [0.1, 0.82, 0.05], [0.5, 0.14, 0.42], null, '#4fae4a');
    B.add(T.sph6, [-1.9, 0.8, -0.05], [0.4, 0.13, 0.36], null, '#62b84f');
    for (let i = 0; i < 7; i++) F.add(T.sph6, [(i / 6 - 0.5) * (an - 0.5) + rr(-0.2, 0.2), 0.0, 0.62 + rr(-0.08, 0.14)], [rr(0.34, 0.5), 0.09, rr(0.2, 0.3)], null, '#ffffff');
    for (let i = 0; i < 4; i++) F.add(T.sph6, [(i / 3 - 0.5) * (an - 1.4) + rr(-0.3, 0.3), 0.0, -0.7 + rr(-0.1, 0.1)], [rr(0.22, 0.34), 0.07, rr(0.14, 0.2)], null, '#ffffff');
  };

  // Un tramo: río abierto y, después, tres caminos separados por dos isletas. Hay tres tramos que se van turnando.
  // Cada uno lleva cocida su parte de río (curvas incluidas), sus orillas, su selva y sus lianas.
  const CHUNK = [[-OPEN, -36], [-36, -18], [-18, 0], [0, FORK]];
  function buildSeg(m) {
    const g = new THREE.Group(), tip0 = tipOf(m);
    const X = (u, sl) => riverX(u, tip0 + sl), E = (side, sl) => bankE(side, tip0 + sl);
    const edgeX = (side, sl) => X(side * (WE + E(side, sl)), sl);   // la línea del agua de cada orilla
    // --- Agua (los tres trozos que pueden ser catarata van aparte, para poder quitarlos) ---
    const wB = bag(), pitB = [bag(), bag(), bag()];
    const cols = (sl) => [-(WE + E(-1, sl) + 0.9), -WE, -CH, -(CH - CW / 2), -CW / 2, 0, CW / 2, CH - CW / 2, CH, WE, WE + E(1, sl) + 0.9];
    const PITC = [-1, 0, 0, -1, 1, 1, -1, 2, 2, -1];
    const wv = (B, u, sl) => B.vert(X(u, sl), 0, -sl, waterCol(u, tip0 + sl), u / 9, (tip0 + sl) / 18);
    for (let j = 0; j < SEG; j++) {
      const s0 = -OPEN + j, s1 = s0 + 1, a = cols(s0), b = cols(s1);
      for (let k = 0; k < 10; k++) {
        const B = s0 >= PIT0 && s0 < PIT1 && PITC[k] >= 0 ? pitB[PITC[k]] : wB;
        B.quad(wv(B, a[k], s0), wv(B, a[k + 1], s0), wv(B, b[k + 1], s1), wv(B, b[k], s1));
      }
    }
    const base = new THREE.Group();   // agua, orillas y espuma del tramo entero
    base.add(new THREE.Mesh(wB.geo(), waterM));
    // --- Orillas: barro, arena y suelo de selva, con la línea del agua irregular ---
    const gB = bag(), fB = bag();
    const GCOL = ['#9c8a63', '#dccb93', '#a9c078', '#49a659', '#2f8848', '#236c3c'], GCOL2 = ['#9c8a63', '#d3c088', '#93b56c', '#3f9a52', '#2a7d44', '#236c3c'];
    for (const side of [-1, 1]) {
      let prev = null, pw = null;
      const foam = [];
      for (let j = 0; j <= SEG; j++) {
        const sl = -OPEN + j, xe = edgeX(side, sl), cw = coveW(sl), mix = 0.5 + 0.5 * Math.sin(sl * 0.37 + side * 2 + m), cs = mix > 0.5 ? GCOL : GCOL2;
        const row = PROF.map(([d, y], k) => gB.vert(xe + side * (k ? d : -(0.1 + 0.5 * cw)), y, -sl, cs[k]));
        row.push(gB.vert(side * 44, 1.6, -sl, cs[5]));
        if (prev) for (let k = 0; k < row.length - 1; k++) gB.quad(prev[k], prev[k + 1], row[k + 1], row[k], side < 0);
        prev = row;
        // paredes de la orilla, que solo se ven donde el agua cae (catarata)
        if (sl >= PIT0 - 2 && sl <= PIT1 + 2) {
          const x = xe - side * (0.1 + 0.5 * cw), w = [gB.vert(x, -0.45, -sl, '#7d6448'), gB.vert(x, -DEEP, -sl, '#3f3530')];
          if (pw) gB.quad(pw[0], pw[1], w[1], w[0], side > 0);
          pw = w;
        }
        foam.push([xe + side * 0.22, -sl, xe - side * 0.55, -sl]);
      }
      foamStrip(fB, foam);
    }
    base.add(new THREE.Mesh(gB.geo(true), groundM));
    // --- Isletas (con su espuma y sus plantas, en un grupo que se puede esconder) ---
    const isles = new THREE.Group(), iG = bag(), iF = bag(), iV = bag();
    const ISL_S = [0, 0.15, 0.45, 1];
    for (let s = 2; s <= FORK - 2; s++) ISL_S.push(s);
    ISL_S.push(FORK - 1, FORK - 0.45, FORK - 0.15, FORK);
    for (const sx of [-1, 1]) {
      const rowAt = (sl) => {
        const t = Math.min(1, Math.sqrt(Math.max(0, sl) / 1.8), Math.sqrt(Math.max(0, FORK - sl) / 1.8));
        const xi = X((sx * CW) / 2, sl), xo = X(sx * (CH - CW / 2), sl), mid = (xi + xo) / 2;
        const hw = Math.max(0.02, (Math.abs(xo - xi) / 2 - 0.1 - 0.1 * (1 + Math.sin(sl * 1.3 + sx + m))) * t);
        return { mid, hw };
      };
      let prev = null, pw = null;
      const fa = [], fb = [];
      for (const sl of ISL_S) {
        const { mid, hw } = rowAt(sl), sh = Math.min(0.32, hw * 0.5), top = 0.34 + 0.2 * Math.min(1, hw / 0.6) + 0.12 * Math.min(hw, 1.6), dark = Math.sin(sl * 0.6 + sx) > 0;
        const row = [iG.vert(mid - hw, -0.45, -sl, '#9c8a63'), iG.vert(mid - hw + sh, 0.16, -sl, '#cdbf86'), iG.vert(mid, top, -sl, dark ? '#3f9a52' : '#49a659'), iG.vert(mid + hw - sh, 0.16, -sl, '#cdbf86'), iG.vert(mid + hw, -0.45, -sl, '#9c8a63')];
        if (prev) for (let k = 0; k < 4; k++) iG.quad(prev[k], prev[k + 1], row[k + 1], row[k]);
        prev = row;
        if (sl >= PIT0 - 2 && sl <= PIT1 + 2) {
          const w = [iG.vert(mid - hw, -0.45, -sl, '#7d6448'), iG.vert(mid - hw, -DEEP, -sl, '#3f3530'), iG.vert(mid + hw, -0.45, -sl, '#7d6448'), iG.vert(mid + hw, -DEEP, -sl, '#3f3530')];
          if (pw) { iG.quad(pw[0], pw[1], w[1], w[0], true); iG.quad(pw[2], pw[3], w[3], w[2]); }
          pw = w;
        }
        fa.push([mid - hw + 0.12, -sl, mid - hw - 0.45, -sl]); fb.push([mid + hw - 0.12, -sl, mid + hw + 0.45, -sl]);
      }
      foamStrip(iF, fa); foamStrip(iF, fb);
      // Plantas: bajas hasta pasados el tronco y la catarata (que nada los tape); al fondo, alguna palmera
      const { mid: m0 } = rowAt(1.1);
      rock(iV, m0, 0.18, -1.1, 0.5);
      for (let sl = 2.6; sl < FORK - 1.5; sl += rr(1.1, 1.9)) {
        const { mid, hw } = rowAt(sl), room = hw - 0.4;
        if (room < 0.05) continue;
        const x = mid + rr(-room, room), y = 0.34 + 0.12 * Math.min(hw, 1.6), low = sl > OBST - 6 && sl < PIT1 + 1.5, q = rnd();
        if (sl > PIT1 + 1.5 && q < 0.5) { if (q < 0.25) palm(iV, x, y, -sl, rr(3.8, 5.2), rnd() * TAU, rr(0.1, 0.3)); else tree(iV, x, y, -sl, rr(3.2, 4.6)); }
        else if (low) fern(iV, x, y, -sl, rr(0.4, 0.6), pick(GREEN));
        else if (q < 0.4) fern(iV, x, y, -sl, rr(0.55, 0.85), pick(GREEN));
        else if (q < 0.7) bush(iV, x, y - 0.05, -sl, Math.min(rr(0.42, 0.62), room + 0.3));
        else if (q < 0.9) bigLeaf(iV, x, y, -sl, rr(0.7, 1.05));
        else reeds(iV, x, y, -sl, rr(0.7, 1.1));
      }
    }
    isles.add(new THREE.Mesh(iG.geo(true), groundM), new THREE.Mesh(iF.geo(), edgeM), conHojas(new THREE.Mesh(iV.geo(), vegM), iV));
    // --- Selva de las orillas, en cuatro trozos (así solo se dibujan los que caen a la vista) ---
    const chunks = [], lianas = [];
    const LIANA = [rr(-52, -48), rr(-44, -40), rr(31.5, 34)];   // ninguna entre medias: colgarían entre la cámara y los tres caminos
    const PRE = [rr(-9, -6), rr(2, 5)];
    const CEIBA = [[-1, rr(-50, -36)], [-1, rr(-12, 5)], [1, rr(-25, -14)], [1, rr(-5, 9)]];
    for (const [z0, z1] of CHUNK) {
      const nB = bag(), aB = bag(), len = z1 - z0, big = [], inC = (sl) => sl >= z0 && sl < z1;
      const free = (x, z, r) => (big.every((b) => Math.hypot(b[0] - x, b[1] - z) > b[2] + r) ? (big.push([x, z, r]), true) : false);
      const at = (side, sl, d) => [edgeX(side, sl) + side * d, gy(d), -sl];
      for (const [side, sl] of CEIBA) if (inC(sl)) { const d = rr(5.5, 8.5), p = at(side, sl, d); free(p[0], p[2], 2.6); ceiba(nB, p[0], p[1], p[2], rr(15, 19)); }
      // Lianas de orilla a orilla: un árbol alto en cada lado y la liana colgada de copa a copa, con hojas, flores y colgajos
      const liana = (sl, pre) => {
        const ends = [-1, 1].map((side) => { const s2 = sl + rr(-1.3, 1.3), d = rr(2.3, 3.3), p = at(side, s2, d), h = rr(7.6, 9); free(p[0], p[2], 1.6); tree(nB, p[0], p[1], p[2], h / 0.9); return new THREE.Vector3(p[0] - side * 0.5, p[1] + h, p[2]); });
        const L = ends[0].distanceTo(ends[1]), D = Math.max(1.4, (ends[0].y + ends[1].y) / 2 - rr(5.3, 6.3)), B = bag(), col = pick(['#5f8a3c', '#6c9440', '#557d3a']);
        vine(B, L, D, 0.085, col);
        for (let x = rr(0.8, 1.6); x < L - 0.8; x += rr(0.8, 1.5)) {
          const t = x / L, y = -D * 4 * t * (1 - t), q = rnd();
          if (q < 0.62) B.add(T.leaf, [x, y - 0.26, rr(-0.06, 0.06)], [0.14, 0.27, 0.06], [0, rnd() * 3, rr(-0.4, 0.4)], pick(GREEN), 0.7);
          else if (q < 0.76) B.add(T.leaf, [x, y - 0.16, 0], 0.15, null, pick(BLOOM));
          else { const hh = Math.min(rr(0.8, 2.1), (ends[0].y + ends[1].y) / 2 + y - 3.3); if (hh > 0.5) { B.add(T.tube, [x, y - hh / 2, 0], [0.04, hh, 0.04], [Math.PI, 0, 0], col); B.add(T.leaf, [x, y - hh - 0.1, 0], [0.16, 0.3, 0.12], null, pick(GREEN), 0.7); } }
        }
        const lm = new THREE.Mesh(B.geo(), vegM);
        lm.position.copy(ends[0]);
        lm.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), ends[1].clone().sub(ends[0]).normalize());
        lm.frustumCulled = false;
        lianas.push({ o: lm, q: lm.quaternion.clone(), p: rr(0, 6), z: -sl, pre });
        g.add(lm);
      };
      for (const sl of LIANA) if (inC(sl)) liana(sl, false);
      for (const sl of PRE) if (inC(sl)) liana(sl, true);   // estas solo se ven en la presentación: en un tramo normal taparían los caminos
      for (const side of [-1, 1]) {
        const N = (k) => Math.floor(len * k + rnd()), fork = z0 >= 0;
        for (let i = 0; i < N(0.075); i++) { const sl = rr(z0, z1), d = rr(2.2, 7), p = at(side, sl, d); if (free(p[0], p[2], 1.5)) tree(nB, p[0], p[1], p[2], rr(4.5, 8.5)); }
        for (let i = 0; i < N(0.065); i++) { const sl = rr(z0, z1), clean = sl > OBST - 7 && sl < PIT1 + 2, d = clean ? rr(2, 3.8) : rr(0.8, 3.6), p = at(side, sl, d); if (free(p[0], p[2], 0.9)) palm(nB, p[0], p[1], p[2], rr(4.5, 8), -side * Math.PI / 2 + rr(-0.6, 0.6), clean ? rr(0.05, 0.15) : rr(0.15, 0.42)); }
        for (let i = 0; i < N(0.12); i++) { const sl = rr(z0, z1), d = rr(sl > OBST - 7 && sl < PIT1 + 2 ? 1.8 : 0.9, 5.5), p = at(side, sl, d); bush(nB, p[0], p[1] - 0.08, p[2], rr(0.55, 1.1)); }
        for (let i = 0; i < N(0.1); i++) { const sl = rr(z0, z1), p = at(side, sl, rr(0.5, 4)); fern(nB, p[0], p[1], p[2], rr(0.6, 1.1), pick(GREEN)); }
        for (let i = 0; i < N(0.075); i++) { const sl = rr(z0, z1), p = at(side, sl, rr(0.7, 4.2)); bigLeaf(nB, p[0], p[1], p[2], rr(0.9, 1.6)); }
        for (let i = 0; i < N(0.1); i++) { const sl = rr(z0, z1), d = fork ? rr(0.3, 0.65) : rr(-0.12, 0.5), p = at(side, sl, d); reeds(nB, p[0], Math.max(0, p[1] - 0.14), p[2], rr(0.8, 1.5)); }
        for (let i = 0; i < N(0.04); i++) { const sl = rr(z0, z1), d = fork || sl > -5 ? rr(0.35, 0.9) : rr(-0.45, 0.5), r = rr(0.35, 0.7), p = at(side, sl, d); rock(nB, p[0], d < 0.1 ? -0.05 : p[1] - 0.1, p[2], r); if (d < 0.1) foamRing(fB, p[0], p[2], r * 0.95); }
        if (!fork && rnd() < 0.55) { const sl = rr(z0 + 3, z1 - 3), p = at(side, sl, rr(0.9, 2.2)); deadLog(nB, p[0], p[1] - 0.08, p[2], rr(2.6, 4.2), rr(-0.6, 0.6)); }
        // nenúfares en las calas, donde el río se ensancha
        for (let sl = z0 + rr(0, 2); sl < z1; sl += rr(1.6, 2.6)) { const e = E(side, sl); if (e > 1.15) for (let i = 0; i < 2; i++) { const u = WE + rr(0.35, e - 0.45), r = rr(0.28, 0.5); if (rnd() < 0.8) lily(nB, X(side * u, sl + rr(-0.6, 0.6)), -(sl + rr(-0.6, 0.6)), r); } }
        // selva del fondo: árboles apretados y maleza oscura, sin contorno
        for (let i = 0; i < N(0.3); i++) { const sl = rr(z0, z1), d = rr(6.5, 30), p = at(side, sl, d); tree(aB, p[0], p[1], p[2], rr(7, 12.5) + (d > 14 ? rr(0, 3) : 0), true); }
        for (let i = 0; i < N(0.22); i++) { const sl = rr(z0, z1), d = rr(3.5, 22), p = at(side, sl, d); bush(aB, p[0], p[1] - 0.2, p[2], rr(1, 2.2), true); }
      }
      const o = new THREE.Group(), near = conHojas(new THREE.Mesh(nB.geo(), vegM), nB);
      o.add(near, new THREE.Mesh(aB.geo(), farM));
      g.add(o);
      chunks.push({ o, near, z0: -z1 - 7, z1: -z0 + 7 });
    }
    base.add(new THREE.Mesh(fB.geo(), edgeM));
    g.add(base, isles);
    // --- Los tres caminos: el trozo de agua que desaparece si hay catarata, el tronco y la catarata ---
    const ch = [0, 1, 2].map((k) => {
      const uk = (k - 1) * CH;
      const pit = new THREE.Mesh(pitB[k].geo(), waterM);
      g.add(pit);
      // Tronco cruzado
      const log = new THREE.Group();
      {
        const B = bag(), F = bag();
        tronco(B, F, CW);
        log.add(new THREE.Mesh(B.geo(), vegM), new THREE.Mesh(F.geo(), foamM));
        log.position.set(X(uk, OBST), 0, -OBST);
        log.rotation.y = riverYaw(uk, tip0 + OBST) * 0.6;
      }
      // Catarata: el agua se acelera, rompe en un borde de espuma, cae a un pozo y detrás hay un muro de roca
      const fall = new THREE.Group();
      const mist = [];
      {
        const B = bag(), F = bag(), xl = X(uk, PIT0), xw = X(uk, PIT1 - 0.9);
        F.add(T.box, [xl, 0.03, -PIT0 + 0.25], [CW + 0.3, 0.1, 0.55], null, '#ffffff');
        for (let i = 0; i < 7; i++) F.add(T.sph6, [xl + (i / 6 - 0.5) * (CW - 0.3) + rr(-0.15, 0.15), 0.06, -PIT0 + rr(0.1, 0.5)], [rr(0.34, 0.5), 0.15, rr(0.28, 0.4)], null, '#ffffff');
        for (let i = 0; i < 5; i++) { const sl = PIT0 - rr(1.6, 4.6); F.add(T.box, [X(uk + (i / 4 - 0.5) * (CW - 1), sl), 0.012, -sl], [0.09, 0.012, rr(1, 1.9)], null, '#ffffff'); }
        F.add(T.box, [xl, -DEEP / 2, -PIT0 - 0.12], [CW + 0.3, DEEP, 0.25], null, '#c9f0ff');
        B.add(T.box, [xw, 1.3 - (DEEP + 1.3) / 2, -PIT1 + 0.9], [CW + 0.9, DEEP + 1.3, 1.8], null, '#8d8fa3', 0.6);
        B.add(T.sph, [xw - 1.1, 1.3, -PIT1 + 0.9], [1.25, 0.85, 1.05], null, '#8d8fa3', 0.7);
        B.add(T.sph, [xw + 1.05, 1.45, -PIT1 + 1.05], [1.15, 1.05, 0.95], null, '#7f8296', 0.7);
        B.add(T.sph6, [xw - 1.15, 1.95, -PIT1 + 0.9], [0.8, 0.26, 0.7], null, '#4fae4a');
        B.add(T.sph6, [xw + 0.1, 1.38, -PIT1 + 0.7], [0.7, 0.3, 0.6], null, '#7f8296', 0.7);
        for (const sx of [-1, 1]) B.add(T.sph, [X(uk + sx * 1.95, PIT0 - 0.5), 0.1, -PIT0 + 0.5], [0.42, 0.45, 0.5], null, '#8d8fa3', 0.7);
        const im = new THREE.InstancedMesh(T.sph, mistM, 6);
        im.frustumCulled = false;
        for (let i = 0; i < 6; i++) { const sl = PIT0 + 1.4 + i * 1.45; mist.push({ x: X(uk + rand(-1.6, 1.6), sl), z: -sl, y: rand(-1.6, 0.2), p: rand(0, 6), s: rand(0.7, 1.15) }); }
        fall.add(new THREE.Mesh(B.geo(), vegM), new THREE.Mesh(F.geo(), flatVC), im);
        fall.userData.im = im;
      }
      log.visible = fall.visible = false;
      g.add(log, fall);
      return { pit, log, fall, mist };
    });
    world.add(g);
    return { g, base, isles, chunks, lianas, ch, seg: null, lay: [OK, OK, OK] };
  }
  const segs = [buildSeg(0), buildSeg(1), buildSeg(2)];
  // «¡Rápidos!»: lo que hay que esquivar en el río abierto. Son nueve huecos que se van reciclando; cada uno puede ser roca, tronco o cocodrilo.
  const estorbos = [];
  if (RAP) {
    const malla = (B, m) => { const g = B.geo(); return () => new THREE.Mesh(g, m); };
    // Espuma alrededor: más por delante, que es donde rompe la corriente
    const rompe = (F, ax, az, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, d = Math.sin(a) > 0 ? 1.3 : 0.8; F.add(T.sph6, [Math.cos(a) * ax, 0, Math.sin(a) * az], [rr(0.34, 0.48) * d, 0.1, rr(0.22, 0.32) * d], [0, -a, 0], '#ffffff'); } };
    const R = bag(), RF = bag(), L = bag(), LF = bag(), K = bag(), KF = bag(), J = bag();
    R.add(T.sph, [0, 0.35, 0], [1.5, 1.4, 1.15], [0, 0.4, 0], '#8d8fa3', 0.6);
    R.add(T.sph, [1.3, 0.12, 0.25], [0.9, 0.85, 0.8], [0, 1, 0], '#7f8296', 0.62);
    R.add(T.sph, [-1.3, 0.08, 0.15], [0.85, 0.7, 0.75], [0, 2, 0], '#9a9aa8', 0.62);
    R.add(T.sph6, [0.1, 1.42, 0], [1, 0.34, 0.78], null, '#4fae4a'); R.add(T.sph6, [1.3, 0.8, 0.2], [0.55, 0.2, 0.48], null, '#62b84f');
    rompe(RF, 2.2, 1.35, 13);
    tronco(L, LF, 3.7);
    // Cocodrilo de lado: cola, lomo con púas, ojos saltones y dos mandíbulas (la de arriba va aparte y se abre)
    const VER = '#4aa257', OSC = '#2c7a3e';
    K.add(T.sph, [-0.35, 0.22, 0], [1.3, 0.55, 0.74], null, VER, 0.62); K.add(T.cone, [-2, 0.2, 0], [0.44, 1.7, 0.44], [0, 0, Math.PI / 2], VER, 0.7);
    for (let i = 0; i < 6; i++) K.add(T.cone, [-1.9 + i * 0.44, 0.62 + 0.2 * Math.sin((i / 5) * Math.PI), 0], [0.17, 0.36, 0.17], null, OSC);
    K.add(T.sph, [0.95, 0.36, 0], [0.62, 0.48, 0.6], null, VER, 0.65); K.add(T.sph, [1.72, 0.1, 0], [0.95, 0.2, 0.44], null, VER, 0.7); K.add(T.sph, [1.66, 0.21, 0], [0.82, 0.13, 0.35], null, '#ff8fa8');
    for (const z of [-1, 1]) { K.add(T.sph, [0.92, 0.86, z * 0.3], 0.25, null, '#ffffff'); K.add(T.sph, [1.03, 0.93, z * 0.3 + 0.12], 0.12, null, '#1d1b3a'); for (let i = 0; i < 4; i++) { K.add(T.cone, [1.5 + i * 0.28, 0.33, z * 0.29], [0.08, 0.22, 0.08], null, '#ffffff'); J.add(T.cone, [0.6 + i * 0.28, -0.05, z * 0.3], [0.08, 0.22, 0.08], [Math.PI, 0, 0], '#ffffff'); } J.add(T.sph, [1.55, 0.3, z * 0.16], 0.1, null, OSC); }
    J.add(T.sph, [0.82, 0.12, 0], [0.95, 0.22, 0.45], null, VER, 0.75);
    rompe(KF, 2.55, 0.95, 14);
    const nR = malla(R, vegM), nRF = malla(RF, foamM), nL = malla(L, vegM), nLF = malla(LF, foamM), nK = malla(K, vegM), nKF = malla(KF, foamM), nJ = malla(J, vegM);
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group(), v = [0, 1, 2].map(() => new THREE.Group()), boca = nJ();
      boca.position.set(0.95, 0.4, 0); v[0].add(nR(), nRF()); v[1].add(nL(), nLF()); v[2].add(nK(), nKF(), boca); v[2].scale.setScalar(0.9);
      g.add(...v); g.visible = false; world.add(g); estorbos.push({ g, v, boca, n: -1, k: 0, s: 0, u: 0, r: 0, p: rr(0, 6) });
    }
  }
  for (const k of ['sph6', 'leaf', 'puff', 'tube', 'cyl', 'cone', 'blade', 'pad', 'box']) T[k].dispose();   // las formas base ya están cocidas en las mallas
  const setLay = (sg, lay) => {
    sg.lay = lay;
    sg.ch.forEach((c, k) => { c.log.visible = lay[k] === LOG; c.fall.visible = lay[k] === FALL; c.pit.visible = lay[k] !== FALL; });
  };
  let limpio = false;   // «¡Rápidos!» se ha acabado: ya no viene nada más
  let dist = 0, speed = V_SLOW, speedGoal = V_SLOW, speedK = 2.2, camZ = 0, hold = 0;
  const placeSegs = () => {
    const cur = Math.floor((dist - (T0 - OPEN)) / SEG);
    for (let s = cur - 1; s <= cur + 1; s++) {
      const sg = segs[((s % 3) + 3) % 3];
      if (sg.seg !== s) { sg.seg = s; setLay(sg, RAP && s >= 0 && !limpio ? filaR(car, s * 3 + 2).bl : [OK, OK, OK]); }
      sg.g.position.z = dist - tipOf(s);
    }
  };
  const segOf = (s) => segs[((s % 3) + 3) % 3];

  // Banco de niebla: nubes blancas con volumen por delante de las canoas, más la bruma de la escena cerrada justo detrás.
  // fogK va de 0 (despejado) a 1 (no se ve nada de lo que viene). Son 14 copias de la misma nube: una sola llamada de dibujo.
  const NPUFF = 14;
  const fogM = noLine(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  fogM.fog = false;
  const bank = new THREE.InstancedMesh(cloudG, fogM, NPUFF);
  bank.frustumCulled = false; bank.renderOrder = 6; bank.visible = false;
  const puffs = Array.from({ length: NPUFF }, (_, i) => { const row = i % 2; return { x: ((i + 0.5) / NPUFF - 0.5) * 36 + rand(-1.2, 1.2), y: row ? rand(3.6, 6.4) : rand(1, 2.6), z: -(row ? rand(13, 18) : rand(8.5, 12)), s: row ? rand(3.3, 4.2) : rand(2.4, 3), p: rand(0, 6) }; });
  world.add(bank);
  let fogK = 0, fogGoal = 0, fogDur = 1;
  const fogTo = (v, dur) => { fogGoal = v; fogDur = dur; };

  // Salpicaduras: 44 gotas en una sola malla
  const dropIM = new THREE.InstancedMesh(T.sph, foamM, 44);
  dropIM.frustumCulled = false; dropIM.count = 0;
  world.add(dropIM);
  const drops = Array.from({ length: 44 }, () => ({ v: new THREE.Vector3(), t: 0, on: false, x: 0, y: 0, y0: 0, fix: 0, s: 0.15 }));
  let dropI = 0;
  const splash = (x, y, fix, count = 12, pw = 1) => {
    for (let k = 0; k < count; k++) {
      const d = drops[dropI++ % drops.length], a = Math.random() * Math.PI * 2, sp = rand(0.8, 3) * pw;
      Object.assign(d, { on: true, t: 0, x, y, y0: y, fix, s: rand(0.1, 0.22) * pw });
      d.v.set(Math.cos(a) * sp, rand(3.5, 7.5) * pw, Math.sin(a) * sp);
    }
  };

  // Estela: una cinta de espuma que queda detrás de cada canoa y dibuja la curva por la que ha venido
  const WK = 16;
  const wakeM = noLine(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  const mkWake = () => {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(WK * 9), col = new Float32Array(WK * 12), nor = new Float32Array(WK * 9), idx = [];
    for (let i = 0; i < WK; i++) {
      const a = Math.pow(1 - i / (WK - 1), 1.3) * (i ? 1 : 0.4);
      for (let k = 0; k < 3; k++) { col.set([1, 1, 1, (k === 1 ? 0.2 : 1) * a], (i * 3 + k) * 4); nor[(i * 3 + k) * 3 + 1] = 1; }
      if (i) for (let k = 0; k < 2; k++) { const p = (i - 1) * 3 + k, q = i * 3 + k; idx.push(p, p + 1, q + 1, p, q + 1, q); }
    }
    const attr = new THREE.BufferAttribute(pos, 3);
    geo.setAttribute('position', attr); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    geo.setIndex(idx);
    const o = new THREE.Mesh(geo, wakeM);
    o.frustumCulled = false; o.renderOrder = 2;
    world.add(o);
    return { o, pos, attr, x: new Float32Array(WK), s: new Float32Array(WK).fill(-1e6) };
  };
  const wakeStep = (w, sx, ss) => {   // dónde está ahora la popa: x en el mundo y metros de río
    if (Math.abs(ss - w.s[1]) > 5) { w.x.fill(sx); w.s.fill(ss); }                                   // la canoa ha cambiado de sitio de golpe: estela nueva
    else if (ss - w.s[1] > 0.75) { w.x.copyWithin(1, 0, WK - 1); w.s.copyWithin(1, 0, WK - 1); }     // un paso más: los puntos viejos se corren
    w.x[0] = sx; w.s[0] = ss;
    const p = w.pos;
    for (let i = 0; i < WK; i++) { const hw = 0.34 + i * 0.12, z = dist - w.s[i], x = w.x[i], o = i * 9; p[o] = x - hw; p[o + 1] = 0.03; p[o + 2] = z; p[o + 3] = x; p[o + 4] = 0.03; p[o + 5] = z; p[o + 6] = x + hw; p[o + 7] = 0.03; p[o + 8] = z; }
    w.attr.needsUpdate = true;
  };

  // ---------- Canoas ----------
  const slotX = (k, m) => (k - (m - 1) / 2) * 2.7, slotZ = (k, m) => Math.abs(k - (m - 1) / 2) * 0.7;
  const canoes = pl.map((p, i) => {
    const col = (teamed ? teams[team.get(p.id)].col : p.co) || '#ff3d7f';
    const { g, pad } = buildCanoe(col);
    const a = buildAnimal(p, 0.45);   // en el río se ven pequeños: con menos detalle (para el podio se hacen otros, enteros)
    a.position.set(0, -0.3, 0.1); a.rotation.y = Math.PI; a.scale.setScalar(0.82);
    g.add(a);
    S.add(g);
    const lab = document.createElement('div');
    lab.className = 'cnlab';
    lab.style.setProperty('--c', col);
    lab.innerHTML = `<b></b><span>${esc(p.nm)}<i class="cnby" hidden></i></span>`;
    stage.el.insertBefore(lab, stage.hud);
    return {
      p, i, g, pad, wk: mkWake(), wx: 0, ry: 0, a, lab, mark: lab.firstChild, buoy: lab.querySelector('.cnby'), shown: '', cls: '',
      st: 'pad', x: slotX(i, n), z: slotZ(i, n), tx: slotX(i, n), tz: slotZ(i, n), y: 0, rise: 0, yaw: 0, ph: rand(0, 6), kx: 1.6,
      pick: -1, fate: OK, after: 'ok', done: false, cheer: 0, wet: 0, fix: 0, vf: 0, vy: 0, t0: 0, fly: null, botAt: 0, pp: -1,
    };
  });
  const byId = new Map(canoes.map((c) => [c.p.id, c]));
  const regroup = () => { const up = canoes.filter((c) => c.st === 'pad'); up.forEach((c, k) => { c.tx = slotX(k, up.length); c.tz = slotZ(k, up.length); c.kx = 1.6; }); };

  // Carteles de la tablet y marcador
  const sign = document.createElement('div');
  sign.className = 'cnsg';
  sign.innerHTML = `<p></p><div class="row">${board(0, 'div')}${board(1, 'div')}${board(2, 'div')}</div><div class="cntm"><u></u></div>`;
  stage.el.insertBefore(sign, stage.hud);
  const signP = sign.querySelector('p'), signBar = sign.querySelector('u');

  const pickS = PICK;
  let phase = 'intro', rd = 0, lay = [OK, OK, OK], picks = {}, cdEnd = 0, last = null, winners = [], tiedEnd = false, tip = tipOf(0), asp = 1.5;
  const cam = { u: 0, a: 0, b: 0, t: 1, dur: 1 };   // 0: por delante, mirando a las canoas (presentación, ensayo y final); 1: por detrás, mirando río abajo (toda la carrera)
  const camTo = (b, dur = 1.3) => { cam.a = cam.u; cam.b = b; cam.t = 0; cam.dur = dur; };
  // Los carteles van justo debajo del marcador, ocupe una fila o dos (tablet en vertical)
  const placeSign = () => {
    const hb = stage.hud.getBoundingClientRect(), eb = stage.el.getBoundingClientRect();
    if (hb.height) sign.style.top = `${Math.round(hb.bottom - eb.top + 8)}px`;
  };
  stage.onResize = (a) => { asp = a; placeSign(); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  const pracPick = {};
  const live = liveSender(info, 'cn', 150);
  const ix = (id) => ids.indexOf(id);
  const sendLive = (force) => {
    const o = { ph: phase, rd, hard: hard(rd) ? 1 : 0, up: ids.map((id, i) => (shown.lives[id] > 0 ? i : -1)).filter((i) => i >= 0), out: Object.fromEntries(Object.entries(shown.out).map(([id, r]) => [ix(id), r])) };
    if (phase === 'pick') { o.cd = Math.max(0, Math.ceil((cdEnd - performance.now()) / 1000)); o.pk = Object.keys(picks).map(ix); }
    if (RAP) { o.vi = car.can.map((r) => r.vi); o.cr = car.can.map((r) => r.want); o.ag = car.can.filter((r) => r.vi > 0 && r.agua > 0).map((r) => r.i); }
    if (phase === 'run' || phase === 'hit' || phase === 'res') o.ch = Object.fromEntries(Object.entries(picks).map(([id, c]) => [ix(id), c]));
    if ((phase === 'hit' || phase === 'res') && last) { o.lay = lay; o.fe = last.fell.map(ix); o.nu = last.nul ? 1 : 0; o.sv = last.saved.map(ix); }
    if (phase === 'end') { o.win = winners.map(ix); o.tie = tiedEnd ? 1 : 0; }
    live(o, force);
  };
  let hudKey = '';
  const drawHud = () => {
    const clock = `<div class="sc clock">${phase === 'prac' ? 'Ensayo' : RAP && phase !== 'intro' ? `${Math.floor(dist / 10) * 10} m` : rd ? `Ronda ${rd}` : 'Río abajo'}</div>`;
    const vals = teams.map((t) => {
      const up = t.ids.filter((id) => shown.lives[id] > 0);
      if (t.ids.length === 1) return up.length ? `A flote${shown.lives[t.ids[0]] > 1 ? ' <i class="cnby"></i>' : ''}` : RAP ? `${shown.out[t.ids[0]]} m` : `Cayó en la ${shown.out[t.ids[0]] || rd}.ª`;
      return up.length ? `${up.length} a flote` : 'Al agua';
    });
    const lead = teams.map((t, i) => (t.ids.some((id) => shown.lives[id] > 0) ? i : -1));
    const key = vals.join() + clock;
    if (key === hudKey) return;
    hudKey = key;
    scoreHud(stage, info, vals, clock, lead, teams.map((t) => { const v = t.ids.map((id) => Math.max(0, shown.lives[id])), n = v.reduce((a, x) => a + x, 0); return `~${n}/${Math.max(n, t.ids.length * (RAP ? 2 : 1))}`; }));
    placeSign();
  };

  info.fuera = () => ids.filter((id) => shown.lives[id] <= 0);   // al palco
  info.onSeat = (pid, bot) => { const c = canoes.find((q) => q.p.id === pid); if (c) c.botAt = bot && phase === 'pick' ? performance.now() + rand(600, 1800) : 0; };
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'cn') return;
    const c = Number(mi.c);
    if (c !== 0 && c !== 1 && c !== 2) return;
    if (phase === 'prac') { if (mi.r === 0) pracPick[pid] = c; return; }
    if (RAP) { const r = car.can[ids.indexOf(pid)]; if (r && (phase === 'count' || phase === 'rap') && r.vi > 0) r.want = c; return; }
    if (phase !== 'pick' || mi.r !== rd || !(race.lives[pid] > 0) || picks[pid] !== undefined) return;
    picks[pid] = c;
    sfx.tap();
    sendLive(true);
  };

  // ---------- ¡Rápidos! ----------
  // Sube a la canoa a quien vuelve del agua
  const saca = (c, x, z) => {
    c.g.add(c.a); c.a.visible = true; c.a.position.set(0, -0.3, 0.1); c.a.rotation.set(0, Math.PI, 0); c.a.scale.setScalar(0.82);
    c.fly = null; c.st = 'pad'; c.g.visible = true; c.rise = -1.5; c.wet = 2.2; c.yaw = 0; c.z = z; c.x = x;
    c.wk.s.fill(-1e6);
    splash(riverX(c.x, dist - c.z), 0, dist - c.z, 14, 1);
  };
  // Lo que viene por el río abierto: se coloca con tiempo (más lejos de lo que deja ver la bruma) y se quita al pasar
  let filaN = 0, rapK = 0, rapAnt = 0, avisoT = 0;
  const pintaEstorbos = (dt, t) => {
    for (let q = filaR(car, filaN); !limpio && q.s < dist + 106; q = filaR(car, ++filaN)) if (q.i < 0) q.bl.forEach((k, i) => {
      const e = k && estorbos.find((o) => o.n < 0); if (!e) return;
      e.n = q.n; e.k = k; e.s = q.s + 0.9; e.u = (i - 1) * CH; e.y = 0; e.r = k === RAMA ? rand(-0.22, 0.22) : k === COCO ? (Math.random() < 0.5 ? 0 : Math.PI) + rand(-0.2, 0.2) : rand(-0.3, 0.3);
      e.v.forEach((v, j) => { v.visible = j === k - 3; }); e.g.visible = true;
      e.g.position.x = riverX(e.u, e.s); e.g.rotation.y = riverYaw(e.u, e.s) + e.r;
    });
    for (const e of estorbos) {
      if (e.n < 0) continue;
      if (limpio && e.s > dist) e.y -= dt * 5;
      if (e.s < dist - 24 || e.y < -3) { e.n = -1; e.g.visible = false; continue; }
      const vivo = e.k === COCO ? 1 : e.k === RAMA ? 0.6 : 0;
      e.g.position.y = e.y + Math.sin(t * 2.3 + e.p) * 0.1 * vivo; e.g.position.z = dist - e.s; e.g.rotation.z = Math.sin(t * 1.7 + e.p) * 0.05 * vivo;
      if (e.k === COCO) e.boca.rotation.z = 0.12 + (e.s - dist < 30 ? 0.62 * Math.abs(Math.sin(t * 7 + e.p)) : 0.05);
    }
  };
  // Las reglas corren a pasos fijos con el tiempo de verdad, aunque la pantalla vaya a pocos fotogramas
  const rapidos = () => {
    const now = performance.now(); let q = Math.min(0.25, (now - rapAnt) / 1000); rapAnt = now;
    for (const r of car.can) { const p = canoes[r.i].p; r.bot = p.bot ? lvOf(p) : null; }
    for (; q > 1e-6 && !finRap(car, mg.tm); q -= 1 / 60) pasoRap(car, Math.min(q, 1 / 60));
    dist = car.d; speed = car.v;
    for (const e of car.ev) {
      const c = byId.get(e.id), r = car.can[c.i];
      if (e.k === 'cambia') { info.dedo?.toca(e.id, `[data-c="${r.k}"]`); if (!c.p.bot) hiss(0.12, 0.05, 'bandpass', 900, 0, 1500); splash(riverX(r.x, dist - r.z - 1), 0, dist - r.z - 1, 2, 0.7); }
      else if (e.k === 'vuelve') { saca(c, r.x, r.z); sfx.pop(); sendLive(true); }
      else {   // golpe
        race.lives[e.id] = shown.lives[e.id] = r.vi; if (e.fuera) race.out[e.id] = shown.out[e.id] = Math.round(e.s);
        c.g.visible = true; c.fix = e.s; c.t0 = 0; c.cheer = 0;
        if (e.q === FALL) { c.st = 'drop'; c.tip = tipOf(e.i); c.vf = speed; c.vy = 0; c.y = 0; sfx.fall(); }
        else { c.st = 'crash'; S.attach(c.a); c.fly = { fix: e.s, y: c.a.position.y, vy: 9, vf: Math.max(6, speed * 0.85), t: 0 }; sfx.crash(); splash(riverX(c.x, e.s + 1.5), 0, e.s + 1.5, 9, 0.9); }
        stage.shake?.(0.25); const mio = ++avisoT, nm = c.p.nm;
        if (e.fuera) { stage.big(`¡Al agua: ${nm}!`, 'pop'); stage.sub(''); sfx.bad(); } else stage.sub(`¡${nm} tira de flotador!`);
        setTimeout(() => { if (stage.alive && phase === 'rap' && avisoT === mio) { stage.big(''); stage.sub(''); } }, 1300);
        drawHud(); sendLive(true);
      }
    }
    car.ev.length = 0;
  };

  // ---------- Cada fotograma ----------
  const V = new THREE.Vector3(), P0 = new THREE.Vector3(), P1 = new THREE.Vector3(), QS = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0);
  let down = true, ahead = 100, behind = 2;   // hacia dónde mira la cámara, hasta dónde deja ver la bruma y cuánto se ve por detrás (solo mientras gira)
  const seen = (a, b) => (down ? a < behind && b > -ahead : b > -behind && a < ahead);
  const inst = (im, i, x, y, z, sx, sy = sx, sz = sx, ry = 0) => { O3.position.set(x, y, z); O3.rotation.set(0, ry, 0); O3.scale.set(sx, sy, sz); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix); };
  stage.frame = (dt, t) => {
    if (phase === 'rap') rapidos(); else { speed += (speedGoal - speed) * Math.min(1, dt * speedK); dist += speed * dt; }
    if (RAP) { rapK += ((phase === 'rap' || phase === 'count' ? 1 : 0) - rapK) * Math.min(1, dt * 1.6); pintaEstorbos(dt, t); }
    // Mientras dura el choque la cámara no avanza: se queda con el tronco o la catarata en pantalla
    if (hold > 0) { hold -= dt; camZ += speed * dt; } else camZ += (0 - camZ) * Math.min(1, dt * 2.6);
    placeSegs();
    // El agua corre río abajo (dos capas de vetas a distinta velocidad) y la espuma de las orillas va y viene
    const f1 = -t * 0.039, n1 = Math.floor(f1);
    flowT.offset.y = f1 - n1;
    flowU.value = (((0.61 * n1 - t * 0.02) % 1) + 1) % 1;
    edgeM.alphaTest = 0.45 + 0.13 * Math.sin(t * 1.6);
    foamT.offset.x = (t * 0.02) % 1;
    // Cámara: va por el centro del río y mira río abajo siguiendo sus curvas; para cambiar de delante a detrás pasa por encima de las canoas
    if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / cam.dur); const e = cam.t * cam.t * (3 - 2 * cam.t); cam.u = lerp(cam.a, cam.b, e); }
    const k = clamp(1.54 / asp, 1, 2.4), cu = cam.u, ang = Math.PI * (1 - cu);
    const R = lerp(10.5, 15.5 + 3.2 * rapK, cu) * k, H = lerp(3.6 * k + 0.5, 9.6 * k + 2.6 * rapK, cu) + Math.sin(Math.PI * cu) * 3.2;
    const zc = Math.cos(ang) * R + camZ, zl = lerp(0.5, -11 + 1.5 * rapK, cu) + camZ, cx = meander(dist);
    P0.set(meander(dist - zc) + Math.sin(ang) * Math.min(R * 0.3, 4.2), H + camZ * 0.12, zc);
    P1.set(meander(dist - zl), lerp(1.9, 0.2, cu), zl);
    stage.setCam(P0, P1);
    // Niebla: la de la escena se cierra justo por delante de las canoas y las nubes del banco se ven delante
    if (fogK !== fogGoal) fogK = fogGoal > fogK ? Math.min(fogGoal, fogK + dt / fogDur) : Math.max(fogGoal, fogK - dt / fogDur);
    const fe = fogK * fogK * (3 - 2 * fogK);
    V.copy(P1).sub(P0).normalize();
    const d0 = (cx - P0.x) * V.x - P0.y * V.y - P0.z * V.z;   // a qué profundidad quedan las canoas vistas desde la cámara
    S.fog.near = lerp(FOG_CLEAR[0], d0 + 3.5, fe);
    S.fog.far = lerp(FOG_CLEAR[1], d0 + 15, fe);
    skyU.value = fe;
    bank.visible = fe > 0.004;
    if (bank.visible) {
      fogM.opacity = 0.88 * fe;
      fogM.depthWrite = fe > 0.6;   // con la niebla cerrada, las nubes tapan también el contorno de lo que hay detrás
      const open = 1 - fe, hl = Math.hypot(V.x, V.z) || 1, fx = V.x / hl, fz = V.z / hl, ry = Math.atan2(-fx, -fz);
      for (let i = 0; i < NPUFF; i++) {
        const u = puffs[i], px = u.x + Math.sin(t * 0.33 + u.p) * 1.3 + Math.sign(u.x) * open * 7, ah = -(u.z + Math.sin(t * 0.27 + u.p) * 0.6 - open * 5);
        inst(bank, i, cx - fz * px + fx * ah, u.y + Math.sin(t * 0.5 + u.p * 2) * 0.35 + open * 2.6, fx * px + fz * ah, u.s * (0.8 + open * 0.3), u.s * 0.62, u.s * 0.8, ry);
      }
      bank.instanceMatrix.needsUpdate = true;
    }
    // Solo se dibuja la selva que la bruma deja ver; las lianas se mecen colgadas de sus dos árboles
    ahead = S.fog.far / 0.9 + 6; down = V.z < 0; behind = cam.t < 1 ? 14 : 2;
    for (const sg of segs) {
      const gz = sg.g.position.z - P0.z;
      for (const c of sg.chunks) {
        const a = gz + c.z0, b = gz + c.z1;
        c.o.visible = seen(a, b);
        c.near.material = (down ? -b : a) > 56 ? farM : vegM;   // de lejos, sin contorno: no se nota y son la mitad de triángulos
      }
      sg.isles.visible = sg.seg >= 0 && seen(gz - FORK - 3, gz + 3);
      for (const l of sg.lianas) {
        const z = gz + l.z;
        l.o.visible = (!l.pre || sg.seg < 0) && !(RAP && cu > 0.5) && seen(z, z);   // en «¡Rápidos!» no hay lianas: taparían lo que viene
        if (l.o.visible) l.o.quaternion.copy(l.q).multiply(QS.setFromAxisAngle(AX, 0.1 * Math.sin(t * 0.9 + l.p) + 0.04 * Math.sin(t * 2.3 + l.p * 1.7)));
      }
      // la bruma que sube de la catarata
      for (const c of sg.ch) if (c.fall.visible) {
        const im = c.fall.userData.im;
        for (let i = 0; i < c.mist.length; i++) { const m = c.mist[i]; inst(im, i, m.x, m.y + Math.sin(t * 1.4 + m.p) * 0.55, m.z, m.s * (1 + Math.sin(t * 2.1 + m.p) * 0.14)); }
        im.instanceMatrix.needsUpdate = true;
      }
    }
    let nd = 0;
    for (const d of drops) {
      if (!d.on) continue;
      d.t += dt; d.v.y -= 17 * dt; d.x += d.v.x * dt; d.y += d.v.y * dt; d.fix -= d.v.z * dt;
      if (d.y < d.y0 - 0.25 || d.t > 1.7) { d.on = false; continue; }
      inst(dropIM, nd++, d.x, d.y, dist - d.fix, d.s);
    }
    dropIM.count = nd;
    if (nd) dropIM.instanceMatrix.needsUpdate = true;
    wakeM.opacity = 0.8 * clamp((speed - 1.2) / 3.5, 0, 1);
    const racing = phase === 'run' || phase === 'hit';
    for (const c of canoes) {
      if (c.st === 'gone') continue;
      const u = c.a.userData;
      c.wk.o.visible = c.st === 'pad' && wakeM.opacity > 0.03;
      if (c.st === 'pad') {
        if (phase === 'prac') { const pk = pracPick[c.p.id]; const up = canoes.filter((o) => o.st === 'pad'); const k = up.indexOf(c); c.tx = pk === undefined ? slotX(k, up.length) : (pk - 1) * 4.6 + (k - (up.length - 1) / 2) * 1.1; }
        const rp = phase === 'rap' ? car.can[c.i] : null;
        if (rp) { c.x = rp.x; c.z = rp.z; c.tx = rp.tx; c.tz = rp.tz; c.g.visible = rp.inv <= 0 || Math.sin(t * 34) > -0.35; }   // recién vuelto del agua, parpadea: no le pasa nada
        else { c.x += (c.tx - c.x) * Math.min(1, dt * c.kx); c.z += (c.tz - c.z) * Math.min(1, dt * 1.7); }
        c.yaw += (clamp(-(c.tx - c.x) * 0.17, -0.55, 0.55) - c.yaw) * Math.min(1, dt * (rp ? 13 : 6));
        c.rise += (0 - c.rise) * Math.min(1, dt * 4);
        // La canoa sigue el río: de lado a lado cuenta c.x, pero en el mundo va por donde va su camino, y con la proa hacia donde tuerce
        const pos = dist - c.z;
        c.wx = riverX(c.x, pos); c.ry = riverYaw(c.x, pos);
        c.g.position.set(c.wx, Math.sin(t * 2.2 + c.i * 1.7) * 0.05 + c.rise, c.z);
        c.g.rotation.set(Math.sin(t * 1.7 + c.i) * 0.03 - (rp ? 0.05 : 0), c.yaw + c.ry, Math.sin(t * 2 + c.i * 2) * 0.045 + (rp ? c.yaw * 0.55 : 0));
        if (rp && (c.spr = (c.spr || 0) - dt) < 0) { c.spr = 0.15; splash(c.wx + rand(-0.4, 0.4), 0, pos + 1.3, 1, 0.5); }   // lo que salpica la proa
        if (c.wk.o.visible) wakeStep(c.wk, riverX(c.x, pos - 1.6), pos - 1.6);
        c.cheer = Math.max(0, c.cheer - dt); c.wet = Math.max(0, c.wet - dt);
        const happy = c.cheer > 0 || phase === 'end';
        animateAnimal(c.a, t, happy ? (t * 1.7 + c.i * 0.3) % 1 : 0, happy ? 1 : c.wet > 0 ? -1 : 0, 0.35);
        c.ph += dt * (2.6 + speed * 0.42);
        if (happy) {
          // Remo en alto: se coloca en la mano del brazo levantado
          const wv = Math.sin(t * 9 + c.i) * 0.22;
          u.arms[0].rotation.set(0, 0, -2.55 + wv);
          u.arms[1].rotation.x = 0;
          c.g.updateMatrixWorld(true);
          c.g.worldToLocal(u.arms[0].localToWorld(V.set(0, -0.36, 0)));
          c.pad.position.copy(V);
          c.pad.rotation.set(0, 0, 2.75 - wv);
        }
        else {
          // Remar: el remo cambia de lado cada dos paladas
          const sx = Math.sin(c.ph * 0.5), st = Math.sin(c.ph * 2);
          c.pad.position.set(sx * 0.28, 0.62, -0.55);
          c.pad.rotation.set(st * 0.5, 0, sx * 0.85);
          u.arms[0].rotation.x = u.arms[1].rotation.x = -0.95 + st * 0.22;
          u.arms[0].rotation.z = -0.25 + sx * 0.3; u.arms[1].rotation.z = 0.25 + sx * 0.3;
        }
        if (racing && !c.done) {
          if (c.fate === LOG && pos >= tip + OBST - 2.3) {
            // Choca con el tronco: la canoa se queda encallada y el animal sale volando por delante
            c.st = 'crash'; c.done = true; c.fix = pos; c.t0 = 0;
            S.attach(c.a);
            c.fly = { fix: pos, y: c.a.position.y, vy: 7.6, vf: Math.max(5, speed * 0.55), t: 0 };
            sfx.crash();
            splash(riverX(c.x, pos + 1.5), 0, pos + 1.5, 8, 0.8);
          } else if (c.fate === FALL && pos >= tip + PIT0 - 0.9) {
            c.st = 'drop'; c.done = true; c.fix = pos; c.vf = speed; c.vy = 0; c.y = 0; c.t0 = 0;
            sfx.fall();
          } else if (c.fate === OK && pos >= tip + OBST + 1) { c.done = true; c.cheer = 1.6; }
        }
      } else if (c.st === 'crash') {
        c.t0 += dt;
        c.z = dist - c.fix;
        const k = Math.min(1, c.t0 * 6);
        c.g.position.set(c.wx, 0.12 * k + Math.sin(t * 3 + c.i) * 0.03, c.z);
        c.g.rotation.set(0.3 * k, c.ry + c.yaw * (1 - k) + 0.25 * k, 0.22 * k);
        const f = c.fly;
        if (f) {
          f.t += dt; f.fix += f.vf * dt; f.vy -= 19 * dt; f.y += f.vy * dt;
          const fx = riverX(c.x, f.fix);
          c.a.position.set(fx, f.y, dist - f.fix);
          c.a.rotation.x -= dt * 9;
          animateAnimal(c.a, t * 3, 0, 2);
          u.arms[0].rotation.z = -2.5; u.arms[1].rotation.z = 2.5;
          if (f.t > 0.3 && f.y < -0.35) { splash(fx, 0, f.fix, 16, 1.15); sfx.splash(); c.a.visible = false; c.fly = null; }
        }
        if (c.z > 96) c.g.visible = false;
      } else if (c.st === 'drop') {
        c.t0 += dt;
        const over = c.fix - ((c.tip || tip) + PIT0);
        c.vf += ((over > 0.2 ? 4.5 : speed) - c.vf) * Math.min(1, dt * 3);
        c.fix += c.vf * dt;
        c.z = dist - c.fix;
        c.wx = riverX(c.x, c.fix);
        if (over > 0.2) { c.vy -= 22 * dt; c.y += c.vy * dt; }
        c.g.position.set(c.wx, c.y, c.z);
        c.g.rotation.set(-clamp(0.12 + over * 0.5, 0, 1.3), c.ry, Math.sin(t * 14) * 0.06);
        animateAnimal(c.a, t * 3, 0, 2);
        u.arms[0].rotation.z = -2.6 + Math.sin(t * 24) * 0.3; u.arms[1].rotation.z = 2.6 + Math.sin(t * 24 + 2) * 0.3;
        u.arms[0].rotation.x = u.arms[1].rotation.x = 0;
        c.pad.position.set(0.8, 1.4 + c.t0 * 1.5, 0.3); c.pad.rotation.set(t * 7, 0, t * 5);
        if (c.y < -DEEP + 0.8) { splash(c.wx, -DEEP + 0.4, c.fix, 22, 1.5); sfx.splash(); c.g.visible = false; c.st = 'sunk'; }
      }
    }
    // Etiquetas
    for (const c of canoes) {
      const vis = c.st === 'pad' || ((c.st === 'crash' || c.st === 'drop') && c.t0 < 1.1);
      const txt = phase === 'prac' ? (pracPick[c.p.id] === undefined ? '' : ARROW[pracPick[c.p.id]])
        : phase === 'pick' ? (race.lives[c.p.id] > 0 ? (picks[c.p.id] === undefined ? '…' : '✔') : '')
          : racing ? (c.st !== 'pad' ? '✖' : c.done ? '✔' : c.pick >= 0 ? ARROW[c.pick] : '')
            : phase === 'res' && !RAP ? (c.st !== 'pad' ? '✖' : c.done && c.fate === OK ? '✔' : '') : '';
      const cls = 'cnlab' + (vis ? '' : ' hid') + (phase === 'prac' && txt ? ` c${pracPick[c.p.id]}` : txt === '✔' ? ' ok' : txt === '✖' ? ' bad' : racing && c.pick >= 0 ? ` c${c.pick}` : '');
      if (txt !== c.shown) { c.shown = txt; c.mark.textContent = txt; }
      if (cls !== c.cls) { c.cls = cls; c.lab.className = cls; }
      const by = shown.lives[c.p.id] > 1;
      if (c.buoy.hidden === by) c.buoy.hidden = !by;
      if (vis && stage.w) {
        V.set(c.wx, c.g.position.y + 2.5, c.z).project(stage.camera);
        const px = (V.x * 0.5 + 0.5) * stage.w, py = (-V.y * 0.5 + 0.5) * stage.h + (stage.topNow || 0);
        c.lab.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;
      }
    }
    if (phase === 'pick') signBar.style.transform = `scaleX(${clamp((cdEnd - performance.now()) / (pickS * 1000), 0, 1).toFixed(3)})`;
    stepFx(stage, dt);
  };
  const until = async (f) => { while (stage.alive && !f()) await wait(30); };
  if (MGDBG.dbg) MGDBG.dbg.cn = { G: car, race, canoes, phase: () => phase, rd: () => rd, lay: () => lay, picks: () => picks, dist: () => dist, tip: () => tip, force: null, segs, world };

  // ---------- Desarrollo ----------
  placeSegs();
  drawHud();
  const solo = race.ids.find((id) => race.lives[id] > 1);
  stage.big(RAP ? '¡Rápidos!' : 'Canoas Perdidas', 'pop'); stage.sub(RAP ? 'Esquiva todo lo que venga' : 'Elige bien el camino');
  stage.help(RAP ? 'Toca en tu móvil izquierda, medio o derecha para cambiar de camino · el flotador aguanta un golpe' : solo ? `Elige en secreto un camino en tu móvil · ${info.nmOf(solo)} va solo y lleva un flotador: aguanta una caída` : teamed ? 'Elige en secreto un camino en tu móvil · gana el último equipo con alguna canoa a flote' : 'Elige en secreto un camino en tu móvil antes de que se vaya la niebla');
  sendLive(true);
  const hudT = setInterval(() => { if (stage.alive) drawHud(); }, 150);
  await wait(2600);
  if (mg.prac && stage.alive) {
    stage.big(''); stage.sub('');
    phase = 'prac';
    sendLive(true);
    const botT = setInterval(() => { for (const c of canoes) if (c.p.bot && Math.random() < 0.3) pracPick[c.p.id] = Math.floor(Math.random() * 3); }, 700);
    await practice(stage, info, () => sendLive(), PRAC);
    clearInterval(botT);
    for (const id of ids) delete pracPick[id];
    phase = 'intro';
    regroup();
    sendLive(true);
    await wait(700);
  }
  if (RAP && stage.alive) {
    // --- ¡Rápidos!: cuenta atrás y a esquivar hasta que solo quede una canoa ---
    camTo(1, 1.5); speedGoal = V_SLOW * 1.4;
    stage.big(''); stage.sub('');
    phase = 'count'; sendLive(true);
    const forma = setInterval(() => { if (phase !== 'count') return; acomoda(car); for (const r of car.can) Object.assign(canoes[r.i], { tx: r.tx, tz: r.tz, kx: 5 }); }, 60);   // ya se puede elegir por dónde salir
    await wait(900);
    for (const n of ['3', '2', '1']) { if (!stage.alive) break; stage.big(n, 'pop'); sfx.tick(); await wait(750); }
    clearInterval(forma);
    if (!stage.alive) { clearInterval(hudT); return ids.map((_, i) => i); }
    stage.big('¡A remar!', 'pop go'); sfx.go(); vibrate(80);
    car.d = dist; for (const r of car.can) { r.x = canoes[r.i].x; r.z = canoes[r.i].z; }
    while (filaR(car, car.can[0].n).s < dist + 16) for (const r of car.can) r.n++;
    rapAnt = performance.now(); phase = 'rap'; stage.help(''); sendLive(true);
    setTimeout(() => { if (stage.alive && phase === 'rap') { if (!avisoT) stage.big(''); stage.el.classList.add('cnup'); } }, 900);
    let prisa = 0;
    while (stage.alive && !finRap(car, mg.tm)) {
      await wait(60);
      const q = car.t > 42 ? 2 : car.t > 21 ? 1 : 0;
      if (q > prisa) { prisa = q; const mio = ++avisoT; stage.big('¡Más rápido!', 'pop go'); sfx.whoosh(); setTimeout(() => { if (stage.alive && phase === 'rap' && avisoT === mio) stage.big(''); }, 1000); }
      sendLive();
    }
    phase = 'res'; limpio = true; speedGoal = V_SLOW; speedK = 1.4;
    for (const sg of segs) if (sg.seg >= 0 && tipOf(sg.seg) > dist - 1) setLay(sg, [OK, OK, OK]);
    for (const r of car.can) { const c = canoes[r.i]; if (r.vi > 0 && c.st !== 'pad') saca(c, clamp(r.x, -CH, CH), 2.5); if (c.st === 'pad') { c.g.visible = true; c.kx = 1.6; c.fate = OK; c.done = true; } }
    drawHud(); sendLive(true);
    await wait(900);
    stage.big(''); stage.sub(''); stage.el.classList.remove('cnup');
  }
  while (stage.alive && !RAP && !race.over) {
    // --- Elegir: la cámara mira río abajo, pero la niebla tapa lo que viene ---
    rd = race.rd + 1; tip = tipOf(rd - 1);
    const viene = cam.b !== 1; if (viene) camTo(1, 1.5);
    fogTo(1, FOG_IN);
    lay = MGDBG.dbg?.cn?.force || layout(rd);
    picks = {}; last = null;
    const up = afloat(race);
    for (const c of canoes) { c.pick = -1; c.done = false; c.fate = OK; c.botAt = 0; }
    // Dentro de la niebla las canoas se van acercando a la bifurcación: al acabarse el tiempo están casi encima
    const goal = tip - REVEAL;
    speedK = 2.2; speedGoal = clamp((goal - dist) / (pickS - 0.6), V_SLOW, 9);
    stage.big(`Ronda ${rd}`, 'pop'); stage.sub('');
    const now0 = performance.now();
    for (const c of canoes) c.botAt = c.p.bot ? now0 + rand(900, 3600) : 0;
    cdEnd = now0 + pickS * 1000;
    phase = 'pick';
    signP.textContent = !hard(rd) ? `Ronda ${rd} · dos caminos buenos y uno malo` : `Ronda ${rd} · ¡solo un camino es bueno!`;
    signP.className = hard(rd) ? 'hard' : '';
    placeSign();
    sign.classList.add('on');
    sfx.turn();
    sendLive(true);
    setTimeout(() => { if (phase === 'pick') stage.big(''); }, 950);
    let allAt = 0, beep = 4;
    while (stage.alive) {
      await wait(50);
      const now = performance.now(), left = (cdEnd - now) / 1000;
      if (dist >= goal - 0.8) speedGoal = V_SLOW;
      for (const c of canoes) if (c.botAt && now >= c.botAt && race.lives[c.p.id] > 0 && picks[c.p.id] === undefined) { picks[c.p.id] = MGDBG.dbg?.cn?.botPick ?? botPick(c.p); c.botAt = 0; sendLive(true); info.dedo?.toca(c.p.id, `[data-c="${picks[c.p.id]}"]`, 300); }
      if (up.every((id) => picks[id] !== undefined)) { if (!allAt) allAt = now; if (now - allAt > 650) break; }
      if (left <= 0) break;
      if (left < beep - 1 && beep > 1) { beep--; sfx.tick(); }
      sendLive();
    }
    if (!stage.alive) break;
    for (const id of up) if (picks[id] === undefined) picks[id] = Math.floor(Math.random() * 3);   // a quien no elige se lo lleva la corriente
    // --- Lanzarse: la niebla se deshace y se ve lo que hay en cada camino ---
    const res = resolve(race, picks, lay);
    last = res;
    setLay(segOf(rd - 1), lay);
    const lanes = [[], [], []];
    for (const c of canoes) if (c.st === 'pad' && picks[c.p.id] !== undefined) { c.pick = picks[c.p.id]; c.fate = lay[c.pick]; c.after = c.fate === OK ? 'ok' : res.nul ? 'nul' : res.saved.includes(c.p.id) ? 'saved' : 'out'; lanes[c.pick].push(c); }
    lanes.forEach((L, k) => L.forEach((c, j) => { c.tx = (k - 1) * CH + (L.length === 1 ? 0 : j % 2 ? 1.05 : -1.05); c.tz = Math.floor(j / 2) * 3.4 + (j % 2) * 1.2; c.kx = 1.5; }));
    phase = 'run';
    sign.classList.remove('on');
    stage.el.classList.add('cnup');
    sendLive(true);
    // Si han elegido pronto, un acelerón a ciegas hasta llegar a la bifurcación
    if (dist < goal - 2) {
      stage.big('¡A ciegas!', 'pop'); stage.sub('');
      speedGoal = 17; speedK = 3.5;
      await until(() => dist >= goal - 2.5);
      if (!stage.alive) break;
    }
    speedGoal = V_SLOW * 1.6; speedK = 4.5;
    stage.big('¡Se va la niebla!', 'pop'); stage.sub('');
    sfx.whoosh();
    fogTo(0, FOG_OUT);
    // Un momento para ver qué hay en cada camino (y quién va por dónde) antes de lanzarse
    await wait(FOG_OUT * 1000 - 150);
    if (!stage.alive) break;
    stage.big('¡Allá van!', 'pop go');
    sfx.whoosh();
    speedK = 2.2; speedGoal = clamp((tip + OBST - 2.3 - dist) / RUN_S, 10, 21);
    setTimeout(() => { if (phase === 'run') stage.big(''); }, 900);
    // Un poco antes de llegar, la cámara deja de avanzar: el choque se ve entero y en mitad de la pantalla
    await until(() => dist >= tip + OBST - 10.6);
    hold = 9;
    await until(() => dist >= tip + OBST - 2.6);
    if (!stage.alive) break;
    // --- Se ve quién pasa y quién se va al agua ---
    phase = 'hit';
    hold = res.fell.length ? 1.3 : 0.2;
    if (res.fell.length) { speedK = 7; speedGoal = 6.5; }
    for (const id of res.out) { shown.lives[id] = 0; shown.out[id] = res.rd; }
    for (const id of res.saved) shown.lives[id] = race.lives[id];
    const nm = (a) => list(a.map((id) => info.nmOf(id)));
    if (res.nul) { stage.big('¡Todos al agua!', 'pop'); stage.sub('Esta ronda no cuenta'); }
    else if (!res.fell.length) { stage.big('¡Pasan todos!', 'pop go'); stage.sub(''); sfx.good(); }
    else {
      stage.big(res.out.length ? `¡Al agua: ${nm(res.out)}!` : `¡${nm(res.saved)} tira de flotador!`, 'pop');
      stage.sub(res.out.length && res.saved.length ? `${nm(res.saved)} tira de flotador y sigue` : '');
    }
    drawHud(); sendLive(true);
    if (res.fell.length) { await wait(1300); speedK = 2.2; speedGoal = 12; }
    await until(() => dist >= tip + FORK + 3);
    if (!stage.alive) break;
    // --- Reagruparse: fuera los que han caído; a los que salva la ronda nula o el flotador se les repesca ---
    phase = 'res';
    speedGoal = V_SLOW; speedK = 2.2;
    for (const c of canoes) {
      if (c.st === 'gone' || c.fate === OK) continue;
      if (c.after === 'out') continue;   // la canoa encallada se queda atrás, en su tronco
      saca(c, clamp(c.x, -6, 6), 2.5);
    }
    if (res.fell.length && (res.nul || res.saved.length)) sfx.pop();
    regroup();
    stage.sub('');
    sendLive(true);
    await wait(race.over ? 900 : 1100);
    stage.big('');
    stage.el.classList.remove('cnup');
    if (!race.over) await wait(700);
  }
  // --- Final ---
  const { rank, pos } = RAP ? clasRap(car, mg.tm) : standing(race);
  rank.pos = pos;
  winners = rank.filter((_, i) => pos[i] === 1).flatMap((ti) => teams[ti].ids);
  const tied = pos[1] === 1, w = teams[rank[0]];
  tiedEnd = tied;
  phase = 'end';
  sign.classList.remove('on');
  stage.el.classList.remove('cnup');
  fogTo(0, 0.4);
  camTo(0, 0.9);
  stage.big(tied ? '¡Empate!' : w.ids.length === 1 ? `¡${w.nm} llega al final!` : `¡${w.nm === 'Equipo' ? 'El equipo' : w.nm} llega al final!`, 'pop');
  stage.sub(tied ? 'Se acabó el río: os repartís el premio' : '');
  for (const c of canoes) if (c.st === 'pad') confetti(stage, new THREE.Vector3(c.wx, 2.6, c.z), 36, 0.9);
  sfx.good();
  drawHud(); sendLive(true);
  await wait(2700);
  clearInterval(hudT);
  // El podio coloca a los animales: se sacan de las canoas y se deja de animar aquí
  stage.frame = null;
  sign.remove();
  S.fog = null;
  world.visible = false;
  for (const [c, was] of lights) c.copy(was);
  for (const c of canoes) { c.lab.remove(); c.a.visible = false; c.g.visible = false; c.wk.o.visible = false; }
  if (!RAP) for (const p of pl) info.rec[p.id] = race.lives[p.id] > 0 ? race.rd : (race.out[p.id] || 1) - 1;
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando del móvil: un poste con tres carteles ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="cnw"><div class="cntop"><div class="st" id="cnst">Mira la pantalla…</div><div class="cnbar" id="cnbar"><u></u></div></div>
      <div class="cnsgn"><i class="cnpost"></i>${board(0)}${board(1)}${board(2)}</div></div>`;
    const ids = mg.tm.flat();
    Object.assign(g, { rap: mg.vr === 1, vi: 0, ids, me: Math.max(0, ids.indexOf(mine.id)), rd: -1, pick: -1, seq: 0, can: false, prac: false, t0: 0, dur: 0, key: '', hitRd: -1, bad: null, lay: null });
    g.bds = [...el.querySelectorAll('.cnbd')];
    g.tgs = g.bds.map((b) => { const e = document.createElement('em'); e.className = 'cntg'; b.appendChild(e); return e; });
    const bar = el.querySelector('#cnbar'), fill = bar.firstChild;
    g.paint = () => {
      g.bds.forEach((b, k) => {
        b.classList.toggle('sel', g.pick === k);
        b.classList.toggle('dim', !g.rap && !g.bad && g.pick >= 0 && g.pick !== k);
        b.classList.toggle('off', !g.bad && !g.can && (g.rap || g.pick < 0));
        b.classList.toggle('bad', !!g.bad && g.bad[k]);
      });
      g.tgs.forEach((e, k) => {
        const v = g.bad && g.lay ? g.lay[k] : -1;
        e.className = 'cntg' + (v < 0 ? '' : v === 0 ? ' on ok' : ' on ko');
        if (v >= 0) e.textContent = v === 0 ? 'LIBRE' : v === 1 ? 'TRONCO' : 'CATARATA';
      });
      bar.classList.toggle('on', g.can && !g.prac && g.pick < 0);
    };
    const tap = (k) => {
      if (g.rap) { if (!g.can) return; g.pick = k; vibrate(10); sfx.tap(); send({ g: mg.n, k: 'cn', s: ++g.seq, r: 0, c: k }); g.paint(); return; }   // ¡Rápidos!: se cambia de camino las veces que haga falta
      if (!g.can || (!g.prac && g.pick >= 0)) return;
      g.pick = k;
      vibrate(16); sfx.tap();
      send({ g: mg.n, k: 'cn', s: ++g.seq, r: g.prac ? 0 : g.rd, c: k });
      if (!g.prac) el.querySelector('#cnst').textContent = `Vas por ${SIDE[k] === 'MEDIO' ? 'el medio' : SIDE[k] === 'IZQUIERDA' ? 'la izquierda' : 'la derecha'}. A ver qué hay…`;
      g.paint();
    };
    g.bds.forEach((b, k) => {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('dn'); tap(k); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('dn'));
    });
    const tick = () => {
      g.raf = requestAnimationFrame(tick);
      if (g.dur) fill.style.transform = `scaleX(${clamp(1 - (performance.now() - g.t0) / g.dur, 0, 1).toFixed(3)})`;
    };
    g.raf = requestAnimationFrame(tick);
    c.onLeave(() => cancelAnimationFrame(g.raf));
    g.paint();
  }
  if (!lv) return;
  const st = el.querySelector('#cnst');
  const up = Array.isArray(lv.up) ? lv.up : [];
  const alive = up.includes(g.me);
  const key = `${lv.ph}|${lv.rd}`, fresh = key !== g.key;
  g.key = key;
  const nmOf = (i) => c.nmOf(g.ids[i]);
  if (lv.ph === 'prac') {
    if (fresh) { g.prac = true; g.can = true; g.pick = -1; g.bad = null; g.dur = 0; st.textContent = 'Ensayo: toca un cartel'; }
  } else if (g.rap && (lv.ph === 'count' || lv.ph === 'rap')) {
    const vi = Number(lv.vi?.[g.me]) || 0, moja = (lv.ag || []).includes(g.me), cr = lv.cr?.[g.me];
    if (g.pick < 0 && cr >= 0) g.pick = cr;
    if (vi < g.vi) { if (vi) { vibrate([120, 60, 120]); sfx.bad(); } else { vibrate([160, 70, 320]); sfx.lose(); } } else if (fresh && lv.ph === 'rap') vibrate(60);
    g.vi = vi; g.can = alive; g.dur = 0;
    const txt = !alive ? `Estás fuera · quedan ${up.length}` : lv.ph === 'count' ? '¡Preparados!' : moja ? '¡Al agua! Ya vuelves…' : vi > 1 ? '¡Esquiva! El flotador aguanta un golpe' : '¡Sin flotador! Otro golpe y fuera';
    if (st.textContent !== txt) st.textContent = txt;
  } else if (lv.ph === 'pick') {
    if (fresh) {
      Object.assign(g, { prac: false, rd: lv.rd, pick: -1, bad: null, can: alive, t0: performance.now(), dur: (Number(lv.cd) || PICK) * 1000 });
      if (alive) vibrate(35);
      st.textContent = !alive ? '' : lv.hard ? `Ronda ${lv.rd} · ¡solo un camino es bueno!` : `Ronda ${lv.rd} · ¿por dónde vas?`;
    }
    if (!alive) st.textContent = `Estás fuera · quedan ${up.length}`;
  } else if (lv.ph === 'run') {
    g.can = false; g.dur = 0;
    const ch = lv.ch ? lv.ch[g.me] : undefined;
    if (fresh && Number.isInteger(ch)) { st.textContent = g.pick < 0 ? 'No has elegido: te lleva la corriente…' : '¡Allá vas!'; g.pick = ch; }
  } else if (!g.rap && (lv.ph === 'hit' || lv.ph === 'res')) {
    g.can = false; g.dur = 0;
    if (g.hitRd !== lv.rd && Array.isArray(lv.lay)) {
      g.hitRd = lv.rd;
      g.bad = lv.lay.map((x) => x !== 0);
      g.lay = lv.lay.map((x) => (x === 1 || x === 2 ? x : 0));
      const fe = Array.isArray(lv.fe) ? lv.fe : [], sv = Array.isArray(lv.sv) ? lv.sv : [];
      const raced = lv.ch && lv.ch[g.me] !== undefined;
      if (raced && Number.isInteger(lv.ch[g.me])) g.pick = lv.ch[g.me];
      if (fe.includes(g.me)) {
        const what = lv.lay[g.pick] === 2 ? '¡Catarata!' : '¡Tronco!';
        if (lv.nu) { st.textContent = `${what} Todos al agua: la ronda no cuenta`; vibrate([70, 50, 70]); }
        else if (sv.includes(g.me)) { st.textContent = `${what} Te salva el flotador`; vibrate([70, 50, 70]); }
        else { st.textContent = `${what} Estás fuera`; vibrate([160, 70, 320]); sfx.lose(); }
      } else if (raced) { st.textContent = '¡Has pasado!'; vibrate([30, 40, 30]); sfx.good(); } else st.textContent = `Estás fuera · quedan ${up.length}`;
    }
  } else if (lv.ph === 'end') {
    g.can = false; g.dur = 0;
    if (fresh) {
      const win = Array.isArray(lv.win) ? lv.win : [];
      const mineWin = win.includes(g.me);
      st.textContent = lv.tie ? '¡Empate! Os repartís el premio' : mineWin ? '¡Has ganado!' : win.length ? `Gana ${win.length > 2 ? 'el equipo' : win.map(nmOf).join(' y ')}` : 'Mira la pantalla…';
      if (mineWin) vibrate([40, 40, 40, 40, 120]);
      g.bad = null; g.pick = -1;
    }
  } else {
    g.can = false; g.dur = 0;
    if (fresh) { g.bad = null; g.pick = -1; st.textContent = lv.ph === 'intro' ? 'Mira la pantalla…' : st.textContent; }
  }
  g.paint();
}
