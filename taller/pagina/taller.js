// CoCo Taller: todo lo que hay en el juego, a la vista y sin comprar nada, para decidir qué se queda y qué se cambia.
// Los dibujos y los textos son los del propio juego (herramientas/taller.mjs los copia); aquí solo está la forma de enseñarlos.
import * as THREE from 'three';
import { OutlineEffect } from './vendor/OutlineEffect.js';
import { COLORS, G, mesh, toon, buildAnimal, animateAnimal, freeObject, portrait, aspecto, BoardView } from './scene.js';
import { RAREZA, LIBRES, COSAS, TEMAS, temaDe, deHueco, deTienda, juntaPo, soloPodio, conPodio, lleva } from './catalogo.js';
import { dado, tinte, ruedaDado } from './dados.js';
import { FIESTAS, fiesta, fijaFiesta } from './fechas.js';
import { LOGROS, loDa } from './logros.js';
import { pedestal, baila, quieto, esBaile } from './podio.js';
import { marco, pinta } from './marcos.js';
import { paleta, esColor, colorAzar } from './paleta.js';
import * as M from './misiones.js';
import * as R from './rules.js';
import { TILES, BIOMES } from './board.js';
import { sfx, setMusic, unlockAudio } from './sfx.js';
import { playMinigame } from './minigames.js';
import { guiaCartas } from './guiamg.js';
import { MGDBG } from './mgkit.js';
import { drawIcon } from './island.js';
import { fijaHora, RAMPA } from './luz.js';
import { FRASES } from './loro.js';
import { cuerpo } from './legal.js';
import { CONSEJOS } from './guia.js';
import { reels } from './reels.js';
import { VER, ZONAS, esc, LISTS, DE_TIENDA, COLOR_NM, COIN, COCO, POSE_TXT, MD_NM, cardIcon, ICONS, EMOTES, helpPart } from './textos.js';

const $ = (id) => document.getElementById(id), APP = window.TallerApp || null;
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem('taller.' + k)) ?? d; } catch { return d; } };
const guarda = (k, v) => { try { localStorage.setItem('taller.' + k, JSON.stringify(v)); } catch { /* sin sitio */ } };
const pick = (l) => l[Math.floor(Math.random() * l.length)];
let tt = 0; const di = (t) => { $('tos').textContent = t; $('tos').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('tos').classList.remove('on'), 2200); };
pinta();

// ---------- Todo lo que se puede revisar ----------
// Cada cosa: { k: clave fija, sec: apartado, f: [[qué es, lo que pone ahora], …] }. El primer campo es su nombre.
const TODO = new Map(), SEC = [];
const apunta = (sec, k, f) => { if (!SEC.includes(sec)) SEC.push(sec); TODO.set(k, { k, sec, f, nm: f[0][1] }); return k; };
const CAT = [['an', 'Animal', 'Animales'], ['co', 'Color', ''], ['ro', 'Ropa', 'Ropa'], ['h', 'Cabeza', 'Cabeza'], ['e', 'Gafas', 'Gafas'], ['n', 'Cuello', 'Cuello'], ['au', 'Aura', 'Auras'], ['ma', 'Marco', 'Marcos'],
  ['ba', 'Baile', 'Bailes'], ['pb', 'Podio', 'Podios'], ['pa', 'Adorno', 'Adornos del podio'], ['da', 'Dado', 'Dados']];
const PODIO = ['pb', 'pa'], LISO = ['co'];   // el color no es una lista: se elige en la paleta
const lista = (k) => (LISO.includes(k) ? [] : LIBRES[k] ? [...LIBRES[k], ...deHueco(k)] : [...(LISTS[k] || [{ id: 'no', nm: DE_TIENDA[k] }]), ...deHueco(k)]);
const precio = (x) => (x.r === 'g' ? `No se vende: ${loDa(x.id)?.x || 'logro'}` : x.v ? `${RAREZA[x.r].nm} · ${x.v}` : 'Gratis');
const temaCon = (id) => TEMAS.find((t) => t.l.includes(id));
for (const [k, , sec] of CAT) if (sec) for (const x of lista(k)) if (x.id !== 'no' || k === 'ro' || k === 'ba') apunta(sec, `${k}:${x.id}`, [['Nombre', x.nm], ['Precio', precio(x)], ...(x.m ? [['Cuándo sale', `Novedad de ${x.m.toLowerCase()} de ${new Date(x.d * 864e5).getUTCFullYear()}`]] : []), ...(temaCon(x.id) ? [['Tema', temaCon(x.id).nm]] : [])]);
apunta('Colores', 'co:paleta', [['Nombre', 'Paleta de colores'], ['Qué hace', 'Se arrastra el dedo y se elige el color que se quiera, para el animal y para el podio']]);

const V = M.VALE, GRUPOS = [
  ['FACIL', 'Misiones del día · fáciles', V.dia[0]], ['NORMAL', 'Misiones del día · normales', V.dia[1]], ['DIFICIL', 'Misiones del día · difíciles', V.dia[2]],
  ['RECAMBIO', 'Misiones de recambio', 0], ...M.LISTAS.SEMANA.map((_, i) => [i, `Misiones de la semana · ${['fáciles', 'normales', 'difíciles'][i] || i + 1}`, V.sem[i]]),
];
const MIS = GRUPOS.map(([g, sec, v]) => ({ g, sec, v, l: (typeof g === 'number' ? M.LISTAS.SEMANA[g] : M.LISTAS[g]).map(([k, n, x]) => apunta(sec, `mi:${g}:${k}:${n}`, [['Texto', x], ['Premio', v ? M.cocos(v) : 'El de la misión que se cambia']])) }));
const SECRETAS = Object.entries(R.MISSIONS).map(([k, m]) => apunta('Misiones secretas', 'ms:' + k, [['Texto', m.txt('Leo')], ['Premio', `${m.v} Monedas Doradas`]]));
const GANA = [['cofre', 'Hacer las tres del día', V.cofre], ['racha3', 'Tres días seguidos', V.racha3], ['racha7', 'Siete días seguidos', V.racha7]].filter((x) => x[2]).map(([k, n, v]) => apunta('Premios extra', 'va:' + k, [['Qué es', n], ['Premio', M.cocos(v)]]));

const LOGS = LOGROS.map((l) => apunta('Logros y títulos', 'lo:' + l.id, [['Nombre', l.nm], ['Reto', l.x], ['Título que da', l.ti], ...(l.da ? [['Premio', l.da.nm]] : [])]));

const JUEGOS = R.MINIGAMES.filter((g) => !g.wip);
for (const g of JUEGOS) apunta('Minijuegos', 'mg:' + g.id, [['Nombre', g.nm], ['Frase corta', g.br], ['Explicación', g.txt], ['Lo que dice el móvil', g.ph], ...(g.vr ? [['Nombre de la sorpresa', g.vr.nm], ['La sorpresa', g.vr.txt]] : [])]);
const CASILLAS = Object.entries(R.SQ).map(([k, s]) => apunta('Casillas', 'ca:' + k, [['Nombre', s.nm], ['Qué hace', s.txt]]));
const OBJETOS = Object.entries(R.CARDS).map(([k, c]) => apunta('Objetos de la tienda del tablero', 'ob:' + k, [['Nombre', c.nm], ['Precio', c.mo === c.vu ? `${c.mo} Monedas Doradas al empezar` : `${c.mo} Monedas Doradas al empezar; en las partidas por vueltas, ${c.vu}`], ['Qué hace', c.txt]]));
const FIES = { navidad: ['Navidad', 'Del 8 de diciembre al 6 de enero', 'Abetos con luces, regalos, muñecos de nieve, un trineo y nieve que cae. Las tormentas son nevadas.'], carnaval: ['Carnaval', 'Unas dos semanas y media. La fecha se mueve cada año con la de Carnaval; en 2027, del 29 de enero al 14 de febrero', 'Carrozas, máscaras de plumas, globos, tambores, banderines y confeti.'], verano: ['Verano', 'Del 21 de junio al 31 de agosto', 'La hoguera de San Juan, sombrillas, tablas de surf, helados, castillos de arena y flotadores en el agua.'], halloween: ['Halloween', 'Del 24 de octubre al 2 de noviembre', 'Calabazas con luz, fantasmas, murciélagos, telarañas, calderos y farolas naranjas y moradas.'] };
const FIESTA = FIESTAS.map((k) => apunta('Decoración por fechas', 'fi:' + k, [['Nombre', FIES[k][0]], ['Cuándo', FIES[k][1]], ['Qué lleva', FIES[k][2]]]));
const SUCESO = { volcan: 'Caen bolas de lava y esas casillas arden.', marea: 'El agua tapa la playa y el muelle, y se cruza por tablas flotantes con tiburones y remolinos.', lluvia: 'Salen montones de monedas por toda la isla y se cogen al pasar.', rebajas: 'Las tiendas venden a mitad de precio.', niebla: 'No se ve qué hay en cada casilla hasta que alguien cae en ella. Tiendas, cruces y Botín sí se ven.', sismo: 'Un montón de casillas cambian de sitio y así se quedan hasta el final.', desfile: 'Cruzan el camino por cinco sitios y quien llega hasta ellos se para ahí hasta su próximo turno.' };
const SUCESOS = Object.entries(R.ISLE).map(([k, s]) => apunta('Sucesos de la isla', 'su:' + k, [['Nombre', s.nm], ['Qué pasa', `${SUCESO[k] || ''}${s.rounds ? ` Dura ${s.rounds} rondas.` : ''}`], ...(s.off ? [['Al acabar', s.off]] : [])]));
const PREMIOS = Object.entries(R.AWARDS).map(([k, a]) => apunta('Premios del final', 'pr:' + k, [['Nombre', a.nm], ['Por qué se da', a.txt]]));
const CUANDO = { empieza: 'Empieza la partida', racha: 'Varios minijuegos ganados seguidos', robo: 'Un robo', trampa: 'Alguien cae en una trampa', caida: 'Alguien cae en una casilla mala', botin: 'Alguien se lleva el Botín', dobles: 'Salen dobles', lider: 'Cambia quien va por delante', pobre: 'Alguien se queda sin monedas', escudo: 'Un Escudo salva a alguien', compra: 'Una compra grande', cangrejos: 'Los cangrejos paran a alguien', ultimo: 'Alguien va muy por detrás', espera: 'Se tarda en tirar', noche: 'Se hace de noche', niebla: 'Baja la niebla', sismo: 'Un terremoto', desfile: 'Pasan los cangrejos', meta: 'Empieza la recta final' };
const LORO = Object.entries(FRASES).flatMap(([k, l]) => l.map((f, i) => apunta('Frases del loro', `lo:${k}${i}`, [['Cuándo', CUANDO[k] || k], ['Frase', f('Leo', 'Nora', 3)]])));
const DURA = R.GOALS.map((g) => apunta('Duración de la partida', `du:${g.k}${g.v}`, [['Nombre', g.nm], ['Hasta cuándo', g.k === 'tg' ? `Hasta que alguien llegue a ${g.v} monedas` : g.k === 'vu' ? `Hasta que alguien complete ${g.v} vueltas` : `${g.v} rondas`], ['Cuánto dura', R.DURA[g.k + g.v].map((m, i) => `${i + 2} jugadores, ${m} min`).join(' · ')]]));
const CONSEJO = [['movil', 'En el móvil'], ['mesa', 'En la pantalla grande']].flatMap(([d, n]) => CONSEJOS[d].map((c) => apunta('Primera partida', 'gu:' + c.k, [['Título', c.t], ['Texto', c.b], ['Dónde', n]])));
const GESTOS = EMOTES.map((e) => apunta('Gestos', 're:' + e.k, [['Nombre', e.nm]]));
const DIBUJOS = [['logo', 'Logo: la cabrita y el panda con el coco dorado'], ['moneda', 'Moneda Dorada'], ['cabra', 'Cabra'], ['icon-512', 'Icono de la app']].map(([f, n]) => apunta('Logos y monedas', 'im:' + f, [['Qué es', n]]));
const PANT = { priv: 'Privacidad', cond: 'Condiciones', lic: 'Licencias' }, TEXTOS = [['go', 'Cómo se juega'], ['reg', 'Reglas'], ...Object.entries(PANT)];
for (const [k, n] of TEXTOS) apunta('Textos del juego', 'tx:' + k, [['Qué es', n]]);
const ZNM = { sala: 'Sala de espera', playa: 'Playa y final', bosque: 'Bosque', volcan: 'Volcán', bajada: 'Bajada', lava: 'Minijuegos de lava', fiesta: 'Minijuegos', fondo: 'Fondo marino', valle: 'Valle', karts: 'Gran Premio Animal' };
const MUSICA = ZONAS.map((z) => apunta('Música', 'mu:' + z, [['Dónde suena', ZNM[z] || z]]));
const SNM = { tap: 'Tocar un botón', open: 'Abrir ventana', close: 'Cerrar ventana', toggle: 'Interruptor', error: 'No se puede', boing: 'Rebote', rumble: 'Temblor del volcán', pop: 'Burbuja', tick: 'Tic', whoosh: 'Paso rápido', gust: 'Ráfaga de viento', splash: 'Chapuzón', crash: 'Choque', fall: 'Caída', swish: 'Silbido', join: 'Alguien entra en la sala', leave: 'Alguien se va', start: 'Empieza la partida', hop: 'Paso de casilla', dice: 'Dados', good: 'Algo bueno', coin: 'Monedas', bad: 'Algo malo', lose: 'Derrota', turn: 'Cambio de turno', mine: '¡Te toca!', ask: 'Pregunta', go: '¡Ya!', punch: 'Puñetazo', bell: 'Campana', count: 'Cuenta atrás', shop: 'Tienda', chest: 'Cofre del tesoro', trap: 'Trampa', steal: 'Robo', swap: 'Cambiazo', round: 'Ronda nueva', spin: 'Ruleta', zip: 'Tirolina', react: 'Reacción', stamp: 'Golpe fuerte', drum: 'Redoble', alert: 'Aviso', win: 'Victoria', sparkle: 'Brillos', kitem: 'Karts: caja', kready: 'Karts: turbo listo', kthrow: 'Karts: lanzar', kboost: 'Karts: turbo', kmini: 'Karts: turbo corto', kdrift: 'Karts: derrape', kslip: 'Karts: resbalón', kbonk: 'Karts: golpe', kshield: 'Karts: escudo', kblock: 'Karts: bloqueado', kgold: 'Karts: objeto de oro', kmilk: 'Karts: leche', klap: 'Karts: vuelta', kfinal: 'Karts: última vuelta', kpop: 'Karts: globo', kroul: 'Karts: sorteo de objeto', kscrape: 'Karts: roce', ksplat: 'Karts: mancha', kpass: 'Karts: adelantar', kcheer: 'Karts: público', kwhoosh: 'Karts: zumbido' };
const SONIDOS = Object.keys(sfx).filter((k) => typeof sfx[k] === 'function').map((k) => apunta('Sonidos', 'so:' + k, [['Qué es', SNM[k] || k]]));

// ---------- Lo nuevo desde la última vez ----------
let MARCA = lee('marcas', {});
{
  const vi = lee('vistas', null), firma = Object.fromEntries([...TODO].map(([k, c]) => [k, c.f.map((x) => x[1]).join('¦')]));
  if (vi) {
    for (const k in firma) if (!(k in vi.f)) MARCA[k] = 'Nuevo'; else if (vi.f[k] !== firma[k]) MARCA[k] = 'Cambiado';
    if (VER.v > vi.v) for (const k of VER.cambian) if (TODO.has(k) && !MARCA[k]) MARCA[k] = 'Cambiado';
  }
  for (const k in MARCA) if (!TODO.has(k)) delete MARCA[k];
  guarda('vistas', { v: VER.v, f: firma }); guarda('marcas', MARCA);
}
const nv = (k) => (MARCA[k] ? `<span class="nv">${MARCA[k]}</span>` : '');
const visto = (k) => { if (MARCA[k]) { delete MARCA[k]; guarda('marcas', MARCA); } };

// ---------- Tu opinión ----------
// { clave: { e: 'ok' | 'cambio', c: { campo: texto nuevo }, q: qué cambiarías, nm, sec, de: { campo: lo que ponía } } }
let NOTAS = lee('notas', {});
const st = (k) => { const n = NOTAS[k]; return `<span class="st ${n ? n.e[0] : ''}" data-st="${esc(k)}">${n ? (n.e === 'ok' ? '✓' : '✎') : ''}</span>`; };
function cuenta() { $('nCam').textContent = Object.values(NOTAS).filter((n) => n.e === 'cambio').length; }
function anota(k, n) {
  if (n) NOTAS[k] = n; else delete NOTAS[k];
  guarda('notas', NOTAS); cuenta(); visto(k);
  document.querySelectorAll(`[data-st="${CSS.escape(k)}"]`).forEach((e) => { e.outerHTML = st(k); });
}
let alCerrar = null;
function cierraHoja() { $('hoja').hidden = true; $('hoja').innerHTML = ''; const f = alCerrar; alCerrar = null; f?.(); }
function opina(k, luego) {
  const c = TODO.get(k) || { k, sec: 'Otras ideas', nm: 'Otra idea', f: [] }, n = NOTAS[k], libre = !TODO.has(k);
  alCerrar = luego || null; sfx.open();
  const campos = c.f.map(([t, v], i) => { const x = n?.c?.[t] ?? v; return `<label>${esc(t)}${v.length > 42 ? `<textarea data-c="${i}" rows="${Math.min(8, Math.ceil(v.length / 38))}">${esc(x)}</textarea>` : `<input data-c="${i}" value="${esc(x)}">`}</label>`; }).join('');
  $('hoja').innerHTML = `<div class="hj"><div><small>${esc(c.sec)}</small><h2>${esc(c.nm)}</h2></div>
    ${libre ? '' : `<div class="bts"><button class="ok" id="oOk">Me gusta así</button><button id="oCam" aria-expanded="${n?.e === 'cambio'}">Quiero cambiarlo</button></div>`}
    <form class="cj" id="oF" style="display:grid;gap:12px" ${libre || n?.e === 'cambio' ? '' : 'hidden'}><label>${libre ? 'Cuéntame tu idea' : '¿Qué cambiarías?'}<textarea id="oQ" placeholder="${libre ? 'Escribe o dicta lo que quieras' : 'Por ejemplo: más grande, de otro color, quítalo…'}">${esc(n?.q || '')}</textarea></label>
    ${campos ? `<small>Y si quieres, corrige aquí mismo los textos:</small>${campos}` : ''}<button class="p">Guardar</button></form>
    <div class="bts">${n ? '<button type="button" id="oNo">Quitar mi nota</button>' : ''}<button type="button" id="oX">Cerrar</button></div></div>`;
  $('hoja').hidden = false;
  const base = { nm: c.nm, sec: c.sec };
  if (!libre) { $('oOk').onclick = () => { anota(k, { ...base, e: 'ok' }); sfx.good(); cierraHoja(); }; $('oCam').onclick = () => { $('oF').hidden = false; $('oCam').setAttribute('aria-expanded', 'true'); $('oQ').focus(); }; }
  $('oX').onclick = () => { sfx.close(); cierraHoja(); };
  if (n) $('oNo').onclick = () => { anota(k, null); sfx.close(); cierraHoja(); };
  $('oF').onsubmit = (e) => {
    e.preventDefault();
    const ca = {}, de = {}; document.querySelectorAll('#oF [data-c]').forEach((i) => { const [t, v] = c.f[i.dataset.c]; if (i.value.trim() !== v) { ca[t] = i.value.trim(); de[t] = v; } });
    const q = $('oQ').value.trim();
    if (!q && !Object.keys(ca).length) { di('Escribe qué cambiarías'); $('oQ').focus(); return; }
    anota(k, { ...base, e: 'cambio', q, c: ca, de }); sfx.good(); cierraHoja(); di('Guardado en «Mis cambios»');
  };
}

// ---------- Capas a pantalla completa ----------
let sueltaCapa = null;
function capa(titulo, html, suelta) {
  cierraCapa(true);
  $('capa').innerHTML = `<div class="ct"><h2>${esc(titulo)}</h2><button id="cX">Cerrar</button></div>${html}`;
  $('capa').hidden = false; $('cX').onclick = () => { sfx.close(); cierraCapa(); }; sueltaCapa = suelta || null;
}
function cierraCapa(cambia) { const f = sueltaCapa; sueltaCapa = null; try { f?.(cambia); } catch (e) { console.warn(e); } $('capa').hidden = true; $('capa').innerHTML = ''; }
// El botón de atrás del móvil: cierra lo que haya abierto. Devuelve false si no hay nada y toca salir
window.atras = () => { if (paraDemo) paraDemo(); else if (!$('hoja').hidden) cierraHoja(); else if (!$('capa').hidden) cierraCapa(); else if (TAB !== 'probador') ve('probador'); else return false; return true; };

// ---------- Retratos ----------
// Se dibujan de uno en uno, para que la pantalla no se quede parada mientras salen
const cola = []; let andando = false;
function pideFoto(img, p, w) { cola.push([img, p, w]); if (!andando) { andando = true; setTimeout(saca); } }
function saca() { const x = cola.shift(); if (!x) { andando = false; return; } if (x[0].isConnected) x[0].src = portrait(x[1], x[2]); setTimeout(saca); }
const NADA = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

// ---------- Probador ----------
const BASE = { an: 'perro', co: COLORS[0], h: 'no', e: 'no', n: 'no', ro: 'no', au: 'no', ma: 'no', ba: 'no', pb: 'clasico', pa: 'no', da: 'no' };
let P = { ...BASE, ...lee('puesto', {}) }, CATA = 'an', MODO = '3d', SEL = 'an:' + P.an;
for (const [k] of CAT) if (k === 'co' ? !esColor(P.co) : !lista(k).some((x) => x.id === P[k])) P[k] = BASE[k];
const viste = (q) => ({ ...q, cl: q.co, po: juntaPo({ pb: q.pb, pa: q.pa, da: q.da }) });
const vestido = (o = {}) => viste({ ...P, ...o });
class Visor {
  constructor(cv) {
    this.cv = cv; this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.fx = new OutlineEffect(this.r, { defaultThickness: 0.005, defaultColor: [0.11, 0.1, 0.23] }); this.s = new THREE.Scene(); this.c = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    this.s.add(new THREE.HemisphereLight('#ffffff', '#9ab8d0', 1.8)); this.sol = new THREE.DirectionalLight('#fff6e0', 2); this.base = mesh(G.cyl, toon('#ffffff'), [0, -0.1, 0], [1.1, 0.2, 1.1]); this.s.add(this.sol, this.base); this.lej = 0; this.bt = 0;
    this.az = 0.3; this.el = 0.05; this.d = 7.6; this.t = 0; this.salto = 0; this.cara = 0; this.vivo = true; this.dedos = new Map(); this.gira();
    let u = performance.now(); const f = (a) => { if (!this.vivo) return; requestAnimationFrame(f); const dt = Math.min(0.05, (a - u) / 1000); u = a; if (document.hidden || !cv.getClientRects().length) return; this.paso(dt); }; requestAnimationFrame(f);
  }
  gira() {
    const D = this.dedos, cv = this.cv;
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); D.set(e.pointerId, [e.clientX, e.clientY]); };
    cv.onpointerup = cv.onpointercancel = (e) => D.delete(e.pointerId);
    cv.onpointermove = (e) => {
      const a = D.get(e.pointerId); if (!a) return; const b = [e.clientX, e.clientY];
      if (D.size === 1) { this.az -= (b[0] - a[0]) * 0.011; this.el = Math.max(-0.12, Math.min(1.1, this.el + (b[1] - a[1]) * 0.007)); }
      else { const o = [...D].find(([i]) => i !== e.pointerId)[1], l = (x) => Math.hypot(x[0] - o[0], x[1] - o[1]); this.d = Math.max(2.6, Math.min(11, this.d * l(a) / Math.max(20, l(b)))); }
      D.set(e.pointerId, b);
    };
    cv.onwheel = (e) => { e.preventDefault(); this.d = Math.max(2.6, Math.min(11, this.d * (1 + e.deltaY * 0.001))); };
  }
  // El podio propio debajo, el baile si toca y la cámara más lejos cuando se está eligiendo el podio
  modo(p) {
    const pod = PODIO.includes(CATA), po = pod || conPodio(p.po) ? soloPodio(p.po) : '', k = po && po + p.co, da = CATA === 'da' ? p.da || 'no' : ''; this.pod = pod;
    if (da !== this.da) { this.da = da; if (this.dado && !da) { this.s.remove(this.dado); this.dado = null; } if (da && !this.dado) { this.dado = dado(RAMPA()); this.dado.scale.setScalar(0.01); this.dd = { t: -0.001, q: new THREE.Quaternion() }; this.s.add(this.dado); } if (da) { tinte(this.dado, 0, da); this.dd.t = -0.001; } }
    if (k !== this.pk) { this.pk = k; if (this.pe) { this.s.remove(this.pe); freeObject(this.pe); this.pe = null; } if (k) { this.pe = pedestal(po, 1, p.co); this.pe.position.y = -1; this.s.add(this.pe); } this.base.visible = !k; }
    const b = CATA === 'ba' && esBaile(p.ba) ? p.ba : ''; if (b !== this.ba) { if (this.a) quieto(this.a); this.ba = b; this.bt = 0; if (b) this.cara = 0; }
  }
  viste(p) { this.modo(p); const k = aspecto(p); if (k === this.k) return; this.k = k; if (this.a) { this.s.remove(this.a); freeObject(this.a); } this.a = buildAnimal(p); this.s.add(this.a); }
  paso(dt) {
    const b = this.cv.getBoundingClientRect(); if (!b.width) return; if (this.w !== b.width || this.h !== b.height) { this.w = b.width; this.h = b.height; this.r.setSize(b.width, b.height, false); }
    this.t += dt; if (this.salto > 0) this.salto = Math.max(0, this.salto - dt * 1.6);
    if (this.a) animateAnimal(this.a, this.t, this.cara === 1 ? (this.t * 1.8) % 1 : this.salto, this.cara, 0.55); if (this.a && this.ba && !this.cara && !this.salto) { this.bt += dt; baila(this.a, this.ba, this.bt); }
    if (this.dado) ruedaDado(this, dt); this.pe?.userData.tic(this.t); this.lej += ((this.pod || this.dado ? 1 : 0) - this.lej) * Math.min(1, dt * 5);
    const asp = b.width / b.height, y = 1.38 + (7.6 - this.d) * 0.05 + (this.dado ? 0.45 : -0.4) * this.lej, d = this.d + 2.4 * this.lej; this.c.aspect = asp; this.c.fov = asp < 0.85 ? 30 * 0.85 / asp : 30; this.c.updateProjectionMatrix();
    this.c.position.set(Math.sin(this.az) * Math.cos(this.el) * d, y + Math.sin(this.el) * d + 0.1, Math.cos(this.az) * Math.cos(this.el) * d); this.c.lookAt(0, y, 0);
    this.sol.position.set(Math.sin(this.az - 0.5) * 6, 6, Math.cos(this.az - 0.5) * 6); this.fx.render(this.s, this.c);
  }
  fin() { this.vivo = false; try { if (this.a) freeObject(this.a); if (this.pe) freeObject(this.pe); this.r.dispose(); this.r.forceContextLoss(); } catch { /* */ } }
}
let visor = null;
function retratos() {
  const p = vestido(), m = marco(p), f = (t, g) => `<img class="${m.c}" alt="" style="width:${t}px;height:${t}px;--mg:${g}px;${m.s}" src="${portrait(p, false)}">`;
  $('pRet').innerHTML = f(150, 14) + `<span style="display:grid;gap:12px;justify-items:center">${f(74, 8)}${f(44, 5)}</span>`;
}
function escena() {
  const ret = MODO === 'ret'; $('pCv').hidden = ret; $('pRet').hidden = !ret; document.querySelector('.abajo').hidden = ret; $('pMod').textContent = ret ? 'Ver en 3D' : 'Ver retrato';
  if (ret) retratos(); else visor.viste(vestido());
}
const ancho = (k) => (k === 'ba' || k === 'da' ? k : PODIO.includes(k) ? 'po' : ['ro', 'au', 'n', 'an'].includes(k) ? 2 : k !== 'ma');
function rejilla() {
  const k = CATA; cola.length = 0; if (LISO.includes(k)) return colores(k);
  $('pRej').innerHTML = lista(k).map((x) => {
    const id = `${k}:${x.id}`, on = P[k] === x.id, hay = TODO.has(id), p = vestido({ [k]: x.id }), m = marco(p);
    return `<button class="it${on ? ' on' : ''}" data-it="${esc(x.id)}" aria-pressed="${on}"><img alt="" src="${NADA}" class="${k === 'ma' ? m.c : ''}"${k === 'ma' ? ` style="${m.s}"` : ''}><span>${esc(x.nm)}</span><small>${x.v ? x.v : x.r === 'g' ? 'Logro' : hay ? 'Gratis' : ''}</small>${hay ? st(id) + nv(id) : ''}</button>`;
  }).join('');
  [...$('pRej').children].forEach((b) => pideFoto(b.querySelector('img'), ((v) => (ancho(k) === 'po' && !v.po ? { ...v, po: 'clasico_x_no' } : v))(vestido({ [k]: b.dataset.it })), ancho(k)));
}
function colores() {
  const caja = $('pRej'); let t = 0, luego = 0; caja.innerHTML = '';
  const ve = () => { t = performance.now(); guarda('puesto', P); escena(); };
  paleta(caja, { color: P.co, vivos: COLORS.map((c, i) => [c, COLOR_NM[i]]), cambia(c, fin) { P.co = c; clearTimeout(luego); const f = 90 - (performance.now() - t); if (fin || f <= 0) ve(); else luego = setTimeout(ve, f); if (fin) sfx.tap(); } });
}
function detalle() {
  const c = TODO.get(SEL); $('pDt').innerHTML = c ? `<span><b>${esc(c.nm)}</b><small>${esc(c.f[1] ? c.f[1][1] : c.sec)}</small></span>${st(SEL)}<button class="p" data-op="${esc(SEL)}">Opinar</button>` : '<span><b>Sin nada</b><small>Toca algo para ponérselo</small></span>';
}
const pestañas = () => { $('pCat').innerHTML = CAT.map(([k, n]) => `<button data-cat="${k}" class="${k === CATA ? 'on' : ''}">${n}${lista(k).some((x) => MARCA[`${k}:${x.id}`]) ? ' •' : ''}</button>`).join(''); };
function probador() {
  $('pag').innerHTML = `<div class="esc"><canvas id="pCv" aria-label="Tu animal en 3D"></canvas><div class="ret" id="pRet" hidden></div>
    <div class="lado"><button id="pMod">Ver retrato</button><button id="pTodos">En todos</button><button id="pAzar">Al azar</button><button id="pNada">Quitar todo</button></div>
    <div class="abajo"><button data-ani="1">Celebrar</button><button data-ani="s">Saltar</button><button data-ani="-1">Triste</button><button id="pFin">En el final</button></div></div>
    <div class="dt" id="pDt"></div><div class="pbt"><div class="chips" id="pCat"></div></div><div class="rej" id="pRej"></div>`;
  visor = new Visor($('pCv')); pestañas(); escena(); detalle(); rejilla();
  $('pMod').onclick = () => { MODO = MODO === '3d' ? 'ret' : '3d'; sfx.tap(); escena(); };
  $('pTodos').onclick = enTodos; $('pFin').onclick = alFinal;
  $('pAzar').onclick = () => { for (const [k] of CAT) P[k] = k === 'co' ? colorAzar() : pick(lista(k)).id; pon(); };
  $('pNada').onclick = () => { P = { ...BASE, an: P.an, co: P.co }; pon(); };
}
function pon() { guarda('puesto', P); sfx.pop(); if (visor) visor.salto = 1; escena(); const i = $('pRej').scrollTop; SEL = CATA === 'co' ? 'co:paleta' : `${CATA}:${P[CATA]}`; detalle(); rejilla(); $('pRej').scrollTop = i; }
function enTodos() {
  sfx.open(); capa('Así queda en todos', `<div class="cc"><p>Toca un animal para quedarte con él.</p><div class="todos">${lista('an').map((a) => `<button data-an="${a.id}"><img alt="" src="${NADA}"><span>${esc(a.nm)}</span></button>`).join('')}</div></div>`);
  document.querySelectorAll('[data-an]').forEach((b) => { pideFoto(b.querySelector('img'), vestido({ an: b.dataset.an }), 2); b.onclick = () => { P.an = b.dataset.an; cierraCapa(); pon(); }; });
}

// ---------- Listas ----------
const fila = (k, ex = '', pre = '') => { const c = TODO.get(k); return `<button class="fila" data-op="${esc(k)}">${pre}<span>${nv(k)}<b>${esc(c.nm)}</b>${c.f[1] ? `<small>${c.f.slice(1).map((x) => esc(x[1])).join('<br>')}</small>` : ''}</span>${ex}${st(k)}</button>`; };
const corta = (k, v) => { const c = TODO.get(k); return `<button class="fila" data-op="${esc(k)}"><span>${nv(k)}<b>${esc(c.nm)}</b></span><em>${v}</em>${st(k)}</button>`; };
const sec = (t, sub, l) => `<section class="sec"><h2>${esc(t)}</h2>${sub ? `<p>${sub}</p>` : ''}${l}</section>`;
let MT = 'dia';
function misiones() {
  const ex = { RECAMBIO: 'La que sale cuando cambias una del día por otra. Paga lo mismo que la que quitas.' };
  const L = MT === 'dia' ? MIS.filter((g) => typeof g.g === 'string') : MIS.filter((g) => typeof g.g === 'number');
  $('pag').innerHTML = `<div class="chips" style="margin-bottom:16px">${[['dia', 'Del día'], ['sem', 'De la semana'], ['log', 'Logros'], ['sec', 'Secretas'], ['ext', 'Premios extra']].map(([k, n]) => `<button data-mt="${k}" class="${k === MT ? 'on' : ''}">${n}</button>`).join('')}</div>`
    + (MT === 'sec' ? sec('Misiones secretas', 'Salen en el móvil durante la partida. Pagan Monedas Doradas. «Leo» es el rival que toque.', SECRETAS.map((k) => corta(k, `${TODO.get(k).f[1][1].split(' ')[0]} ${COIN}`)).join(''))
      : MT === 'log' ? sec('Logros y títulos', 'Retos largos de cada cuenta. Todos dan un título para poner bajo el nombre y cinco, además, algo que no se vende.', LOGS.map((k) => { const l = LOGROS.find((x) => 'lo:' + x.id === k); return `<button class="fila" data-op="${k}">${l.da ? `<img alt="" src="${NADA}" data-lo="${l.id}">` : ''}<span>${nv(k)}<b>${esc(l.nm)}</b><small>${esc(l.x)}<br>Título: «${esc(l.ti)}»${l.da ? `<br>Premio: ${esc(l.da.nm)}` : ''}</small></span>${st(k)}</button>`; }).join(''))
      : MT === 'ext' ? sec('Premios extra', 'Cocotazos que se ganan además de los de las misiones.', GANA.map((k) => corta(k, `${TODO.get(k).f[1][1].split(' ')[0]} ${COCO}`)).join(''))
        : L.map((g) => sec(g.sec.replace(/^Misiones /, '').replace(/^./, (c) => c.toUpperCase()), ex[g.g] || '', g.l.map((k) => corta(k, g.v ? `${g.v} ${COCO}` : '')).join(''))).join(''));
  cola.length = 0; document.querySelectorAll('[data-lo]').forEach((im) => { const d = LOGROS.find((l) => l.id === im.dataset.lo).da; pideFoto(im, vestido({ [d.k]: d.id }), d.k === 'ba' ? 'ba' : 'po'); });
}
function minijuegos() {
  $('pag').innerHTML = `<div class="juegos">${JUEGOS.map((g) => `<button class="jg" data-mg="${g.id}"><img src="./img/mini/${g.id}.png" alt="" loading="lazy"><b>${esc(g.nm)}</b><small>${esc(g.br)}</small>${st('mg:' + g.id)}${nv('mg:' + g.id)}</button>`).join('')}</div>`;
}
let MD = {};
function ficha(id) {
  const g = JUEGOS.find((x) => x.id === id), k = 'mg:' + id, md = MD[id] || g.md[0]; visto(k);
  capa(g.nm, `<div class="cc"><img class="big" src="./img/mini/${id}.png" alt="">
    <div><h3>Verlo en marcha</h3><p style="margin-bottom:9px">Juegan cuatro bots y el primero lleva lo que tengas puesto en el Probador.</p>
      ${g.md.length > 1 ? `<div class="chips" style="margin-bottom:9px">${g.md.map((m) => `<button data-md="${m}" class="${m === md ? 'on' : ''}">${MD_NM[m]}</button>`).join('')}</div>` : ''}
      <div class="bts"><button class="p" id="fVe">Verlo</button>${g.vr ? '<button id="fVr">Verlo con sorpresa</button>' : ''}</div></div>
    <div class="bts"><button data-op="${k}">Opinar sobre este juego</button>${st(k)}</div>
    <div><h3>La guía de antes de jugar</h3>${guiaCartas(g)}</div>
    <div class="txt"><h3>Frase corta</h3><p>${esc(g.br)}</p></div><div class="txt"><h3>Explicación</h3><p>${esc(g.txt)}</p></div><div class="txt"><h3>Lo que dice el móvil</h3><p>${esc(g.ph)}</p></div>
    ${g.vr ? `<div class="txt"><h3>Sorpresa: ${esc(g.vr.nm)}</h3><p>${esc(g.vr.txt)}</p></div>` : ''}<div class="txt"><h3>Cómo se juega</h3><p>${g.md.map((m) => MD_NM[m]).join(', ')}. ${esc(POSE_TXT[g.pose] || '')}</p></div></div>`);
  document.querySelectorAll('[data-md]').forEach((b) => { b.onclick = () => { MD[id] = b.dataset.md; sfx.tap(); const s = document.querySelector('.cc').scrollTop; ficha(id); document.querySelector('.cc').scrollTop = s; }; });
  $('fVe').onclick = () => marcha(id, md, 0); if (g.vr) $('fVr').onclick = () => marcha(id, md, 1);
}

// ---------- Un minijuego en marcha, solo con bots ----------
let paraDemo = null;
const NOM = ['Tú', 'Ana', 'Leo', 'Eva'];
const gente = () => { const l = [{ ...vestido() }]; const usados = [P.co]; for (let i = 1; i < 4; i++) { const p = {}; for (const [k] of CAT) p[k] = k === 'co' ? '' : pick(lista(k)).id; p.co = pick(COLORS.filter((c) => !usados.includes(c))); usados.push(p.co); l.push(viste(p)); } return l.map((p, i) => ({ id: 'p' + i, nm: NOM[i], ...lleva(p), ty: 'bot', bot: true, pad: false })); };
function marcha(id, mode, vr) {
  if (paraDemo) return; unlockAudio(); sfx.go(); cola.length = 0; visor?.fin(); visor = null; MGDBG.noprac = 1;
  let pl = gente(); if (mode === '1v1') pl = pl.slice(0, 2);
  const ids = pl.map((p) => p.id), tm = mode === '2v2' ? [ids.slice(0, 2), ids.slice(2)] : mode === '1vN' ? [[ids[0]], ids.slice(1)] : ids.map((i) => [i]);
  const x = document.createElement('button'); x.id = 'demoX'; x.textContent = '×'; x.setAttribute('aria-label', 'Cerrar el minijuego');
  APP?.gira?.(true); $('capa').style.visibility = 'hidden';
  const m = playMinigame({ id, mg: { n: Date.now() % 1e6, id, mode: mode === '1v1' ? 'todos' : mode, tm, bet: 0, src: 'fiesta', res: null, prac: false, vr, lv: 1 }, pl, prizes: () => ({}), onLive() {} });
  const fin = () => { if (!paraDemo) return; paraDemo = null; try { m.stop(); } catch (e) { console.warn(e); } setMusic(null); x.remove(); $('capa').style.visibility = ''; APP?.gira?.(false); if (TAB === 'probador') probador(); };
  paraDemo = fin; x.onclick = fin; document.body.append(x); m.done.then(fin);
}

// ---------- Tablero ----------
const icono = (k) => { const c = document.createElement('canvas'); c.width = c.height = 256; drawIcon(c.getContext('2d'), k); return `<img alt="" src="${c.toDataURL()}">`; };
function tablero() {
  $('pag').innerHTML = `<section class="sec"><button class="p" id="tIsla">Ver la isla en 3D</button></section>`
    + sec('Casillas', '', CASILLAS.map((k) => fila(k, '', icono(k.slice(3)))).join(''))
    + sec('Objetos de la tienda del tablero', 'Se compran durante la partida con Monedas Doradas.', OBJETOS.map((k) => fila(k, '', cardIcon(k.slice(3)))).join(''))
    + sec('Decoración por fechas', 'La isla se viste sola en estas fechas. Las reglas no cambian. Toca «Ver» para verla ya.', FIESTA.map((k) => `<div class="fila"><button data-fi="${k.slice(3)}">Ver</button><span>${nv(k)}<b>${esc(TODO.get(k).nm)}</b>${TODO.get(k).f.slice(1).map((x) => `<small>${esc(x[1])}</small>`).join('')}</span><button data-op="${k}">Opinar</button>${st(k)}</div>`).join(''))
    + sec('Sucesos de la isla', 'Cada 3 o 4 rondas pasa uno.', SUCESOS.map((k) => fila(k)).join('')) + sec('Premios del final', '', PREMIOS.map((k) => fila(k)).join('')) + sec('El loro que comenta', 'Frases cortas en la pantalla grande, como mucho tres por minuto. «Leo» y «Nora» son quienes toque. Se apaga en Opciones.', LORO.map((k) => fila(k)).join(''))
    + sec('Consejos de la primera partida', 'Salen una sola vez cada uno, cuando pasa por primera vez lo que cuentan. Se pueden quitar, y volver a pedir desde «Cómo se juega».', CONSEJO.map((k) => fila(k)).join(''))
    + sec('Duración de la partida', '', DURA.map((k) => fila(k)).join('')) + sec('Gestos', 'Lo que puede hacer tu animal desde el móvil.', GESTOS.map((k) => fila(k, '', `<span class="ic" style="flex:none">${ICONS[k.slice(3)] || ''}</span>`)).join(''));
  $('tIsla').onclick = () => isla(); document.querySelectorAll('[data-fi]').forEach((b) => { b.onclick = () => isla(b.dataset.fi); });
}
// El final con cuatro animales: el tuyo y tres al azar, cada uno con su baile y su podio
function alFinal() {
  sfx.win(); visor?.fin(); visor = null; const pl = gente();
  capa('El final', '<div class="isla"><canvas id="iCv"></canvas></div><div class="isb"><div class="chips"><button id="iOtro">Otros tres rivales</button><button id="iPue">Cambiar los puestos</button></div></div>', () => { try { bv.dispose?.(); } catch { /* */ } if (TAB === 'probador') probador(); });
  const bv = new BoardView($('iCv'), {}); bv.solo = true; let l = pl, s = null;
  const pon1 = () => { s = R.newGame(l, R.GOALS[1], {}); s.pl.forEach((q, i) => { q.mo = 90 - i * 20; }); s.ph = 'over'; s.win = s.pl[0].id; s.gid = 'f' + Math.random(); bv.setState(s); };
  $('iOtro').onclick = () => { sfx.pop(); const g = gente(); l = l.map((p) => (p.id === 'p0' ? p : g.find((q) => q.id === p.id))); pon1(); };
  $('iPue').onclick = () => { sfx.tap(); l = [...l.slice(1), l[0]]; pon1(); };
  pon1();
}
function isla(fi = fiesta()) {
  sfx.open(); const pl = gente(); fijaFiesta(fi || 'no');
  capa('La isla', `<div class="isla"><canvas id="iCv"></canvas></div><div class="isb"><div class="chips">${BIOMES.map((b, i) => `<button data-zo="${i}">${esc(b)}</button>`).join('')}</div><div class="chips">${[['no', 'Sin adornos'], ...FIESTAS.map((k) => [k, FIES[k][0]])].map(([k, n]) => `<button data-vf="${k}" class="${k === (fi || 'no') ? 'on' : ''}">${n}</button>`).join('')}</div><div class="chips">${[['', 'Normal'], ['volcan', 'Erupción'], ['marea', 'Marea alta'], ['lluvia', 'Lluvia de monedas'], ['rebajas', 'Mercadillo'], ['niebla', 'Niebla'], ['sismo', 'Terremoto'], ['desfile', 'Cangrejos'], ['noche', 'De noche']].map(([k, n]) => `<button data-ev="${k}" class="${k ? '' : 'on'}">${n}</button>`).join('')}</div></div>`, () => { try { bv.dispose(); } catch { /* */ } fijaHora(null); fijaFiesta(null); setMusic(null); });
  const cv = $('iCv'), bv = new BoardView(cv, {}), s = R.newGame(pl, R.GOALS[1], {}); let ev = 0;
  document.querySelector('[data-vf].on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  document.querySelectorAll('[data-vf]').forEach((b) => { b.onclick = () => { if (b.classList.contains('on')) return; document.querySelectorAll('[data-vf]').forEach((x) => x.classList.toggle('on', x === b)); di('Preparando la isla…'); setTimeout(() => { cierraCapa(); isla(b.dataset.vf); }, 60); }; });
  const pinta1 = () => { bv.setState(s); if (!bv.free) bv.freeCam(true); };
  s.ph = 'turn'; s.msg = null; pinta1();
  const va = (i) => { const l = TILES.filter((q) => q.b === i && q.tide === undefined), q = l[Math.floor(l.length / 2)]; if (!q) return; const v = bv.tilePos(q.id ?? TILES.indexOf(q)); bv.free.target.copy(v); bv.free.dist = i === 5 ? 26 : 44; bv.free.el = i === 5 ? 0.6 : 0.85; setMusic(ZONAS[i + 1] && ['playa', 'bosque', 'volcan', 'bajada', 'valle', 'fondo'][i]); };
  document.querySelectorAll('[data-zo]').forEach((b) => { b.onclick = () => { sfx.tap(); unlockAudio(); va(+b.dataset.zo); }; });
  document.querySelectorAll('[data-ev]').forEach((b) => { b.onclick = () => {
    const k = b.dataset.ev, sitio = R.BOARD.filter((q) => q.tide === undefined && 'LNG'.includes(q.t)).map((q) => q.id); sfx.tap(); document.querySelectorAll('[data-ev]').forEach((x) => x.classList.toggle('on', x === b));
    fijaHora(k === 'noche' ? 'noche' : 'dia'); s.no = k === 'noche' ? 1 : 0; s.sm = 0; s.msg = null;
    if (k === 'sismo') { s.sm = 1 + Math.floor(Math.random() * 1e6); s.msg = { n: ++ev, k: 'isle', e: 'sismo' }; }
    const pasan = sitio.filter((i) => TILES[i].nx.length === 1).filter((_, i, l) => i % Math.ceil(l.length / 7) === 2);
    s.ev = k && k !== 'noche' && k !== 'sismo' ? { n: ++ev, k, t: 3, ...(k === 'marea' ? { f: 1 } : k === 'volcan' ? { a: sitio.filter((_, i) => i % 3 === 0) } : k === 'desfile' ? { c: pasan } : {}) } : null; s.cn = k === 'lluvia' ? sitio.filter((_, i) => i % 3 === 1).map((i) => [i, 3]) : []; pinta1();
  }; });
  const D = new Map(); cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); D.set(e.pointerId, [e.clientX, e.clientY]); }; cv.onpointerup = cv.onpointercancel = (e) => D.delete(e.pointerId);
  cv.onpointermove = (e) => { const a = D.get(e.pointerId); if (!a) return; const b = [e.clientX, e.clientY]; if (D.size === 1) bv.panBy(b[0] - a[0], b[1] - a[1]); else { const o = [...D].find(([i]) => i !== e.pointerId)[1], v = (x) => [x[0] - o[0], x[1] - o[1]], A = v(a), B = v(b); bv.zoomBy(Math.hypot(...A) / Math.max(20, Math.hypot(...B))); bv.rotateBy(Math.atan2(A[1], A[0]) - Math.atan2(B[1], B[0])); } D.set(e.pointerId, b); };
  cv.onwheel = (e) => { e.preventDefault(); bv.zoomBy(1 + e.deltaY * 0.001); };
}

// ---------- Más ----------
const dia = (d) => new Date(d * 864e5).toLocaleDateString('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'short' });
let suena = '';
function mas() {
  const w = M.semDe(M.diaDe(Date.now()));
  $('pag').innerHTML = sec('Lo que venderá la tienda', 'Los ocho objetos de cada semana. Empieza cada lunes. Cuando hay tema, por lo menos tres son del tema.', Array.from({ length: 8 }, (_, i) => { const T = temaDe(w + i), l = deTienda(w + i), n = (q) => q.map((x) => `${esc(x.nm)} (${x.v})`).join(' · '), te = T ? l.filter((x) => T.l.includes(x.id)) : []; return `<div class="fila"><span><b>${i ? `Del ${dia((w + i) * 7 - 3)} al ${dia((w + i) * 7 + 3)}` : 'Esta semana'}${T ? ` · ${esc(T.nm)}` : ''}</b>${T ? `<small><b>Del tema:</b> ${n(te)}</small><small><b>Las otras:</b> ${n(l.filter((x) => !te.includes(x)))}</small>` : `<small>${n(l)}</small>`}</span></div>`; }).join(''))
    + sec('Lo nuevo de cada mes', 'Seis cosas al mes, a la venta todo el mes. Después entran en el reparto de cada semana. Se pueden ver y probar ya en el Probador.', [...new Set(COSAS.filter((x) => x.m).map((x) => x.d))].map((d) => { const l = COSAS.filter((x) => x.m && x.d === d); return `<div class="fila"><span><b>${esc(l[0].m)} de ${new Date(d * 864e5).getUTCFullYear()}</b><small>${l.map((x) => `${esc(x.nm)} (${x.v})`).join(' · ')}</small></span></div>`; }).join(''))
    + sec('Logos y monedas', '', DIBUJOS.map((k) => fila(k, '', `<img alt="" src="./img/${k.slice(3)}.png">`)).join(''))
    + sec('Textos del juego', '', `<div class="bts">${TEXTOS.map(([k, n]) => `<button data-tx="${k}">${n}</button>`).join('')}</div>`)
    + sec('Música', 'Toca para oírla y vuelve a tocar para pararla.', MUSICA.map((k) => `<div class="fila"><button data-mu="${k.slice(3)}">Oír</button><span>${nv(k)}<b>${esc(TODO.get(k).nm)}</b></span><button data-op="${k}">Opinar</button>${st(k)}</div>`).join(''))
    + sec('Sonidos', '', SONIDOS.map((k) => `<div class="fila"><button data-so="${k.slice(3)}">Oír</button><span>${nv(k)}<b>${esc(TODO.get(k).nm)}</b></span><button data-op="${k}">Opinar</button>${st(k)}</div>`).join(''));
}
function textoDe(k, n) { sfx.open(); capa(n, `<div class="cc"><div class="bts"><button data-op="tx:${k}">Opinar sobre este texto</button>${st('tx:' + k)}</div><div class="txt lgt">${PANT[k] ? cuerpo(k) : helpPart(k)}</div></div>`); }

// ---------- Mis cambios ----------
function resumen() {
  const L = Object.entries(NOTAS), ca = L.filter(([, n]) => n.e === 'cambio'), ok = L.filter(([, n]) => n.e === 'ok');
  const t = [`CAMBIOS DEL TALLER (juego ${VER.juego}, taller ${VER.v})`, ''];
  for (const [k, n] of ca) { t.push(`${n.sec} · ${n.nm} [${k}]`); for (const c in n.c || {}) t.push(`  ${c}: «${n.de[c]}» → «${n.c[c]}»`); if (n.q) t.push(`  ${n.q}`); t.push(''); }
  if (!ca.length) t.push('Ningún cambio.', '');
  const por = {}; for (const [, n] of ok) (por[n.sec] ||= []).push(n.nm);
  if (ok.length) { t.push(`ME GUSTAN (${ok.length})`); for (const s in por) { const tot = [...TODO.values()].filter((c) => c.sec === s).length; t.push(`  ${s}: ${por[s].length === tot ? 'todo' : por[s].join(', ')}`); } t.push(''); }
  t.push(...RL.paraClaude());
  const sin = SEC.map((s) => [s, [...TODO.values()].filter((c) => c.sec === s && !NOTAS[c.k]).length]).filter((x) => x[1]); if (sin.length) t.push('SIN MIRAR', '  ' + sin.map(([s, n]) => `${s}: ${n}`).join(', '));
  return t.join('\n');
}
async function copia(t) {
  if (APP?.copia) { APP.copia(t); return true; }
  try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch { /* */ } a.remove(); return r; }
}
function cambios() {
  const ca = Object.entries(NOTAS).filter(([, n]) => n.e === 'cambio'), l = SEC.map((s) => { const t = [...TODO.values()].filter((c) => c.sec === s), ok = t.filter((c) => NOTAS[c.k]?.e === 'ok').length, c = t.filter((x) => NOTAS[x.k]?.e === 'cambio').length; return { s, n: t.length, ok, c, f: t.length - ok - c }; });
  capa('Mis cambios', `<div class="cc"><p>Apunta aquí lo que quieras cambiar. Cuando acabes, cópialo y pégaselo a Claude en el chat.</p>
    <div class="bts"><button class="p" id="mCop">Copiar para Claude</button>${APP?.comparte || navigator.share ? '<button id="mComp">Compartir</button>' : ''}<button id="mIdea">Añadir otra idea</button></div>
    ${ca.length ? ca.map(([k, n]) => `<button class="fila" data-op="${esc(k)}"><span><small>${esc(n.sec)}</small><b>${esc(n.nm)}</b><small>${[...Object.entries(n.c || {}).map(([c, v]) => `${esc(c)}: ${esc(v)}`), esc(n.q || '')].filter(Boolean).join('<br>')}</small></span>${st(k)}</button>`).join('') : '<p><b>Todavía no has apuntado ningún cambio.</b></p>'}
    <h3>Lo que llevas revisado</h3>${l.map((x) => `<div class="fila"><span><b>${esc(x.s)}</b><small>${x.f ? `${x.f} sin mirar de ${x.n}` : 'Todo revisado'}${x.c ? ` · ${x.c} por cambiar` : ''}</small><span class="bar"><i style="width:${x.ok / x.n * 100}%;background:#5fd08d"></i><i style="width:${x.c / x.n * 100}%;background:var(--nar)"></i></span></span>${x.f ? `<button data-resto="${esc(x.s)}">El resto, bien</button>` : ''}</div>`).join('')}
    ${Object.keys(NOTAS).length ? '<div class="bts"><button id="mVac">Vaciar todo</button></div>' : ''}</div>`, (otra) => { if (!otra) ve(TAB); });
  $('mCop').onclick = async () => { if (await copia(resumen())) { sfx.good(); di('Copiado. Pégalo en el chat con Claude'); } else di('No se ha podido copiar'); };
  if ($('mComp')) $('mComp').onclick = () => { if (APP?.comparte) APP.comparte(resumen()); else navigator.share({ text: resumen() }).catch(() => {}); };
  $('mIdea').onclick = () => opina('li:' + Date.now(), cambios);
  document.querySelectorAll('[data-resto]').forEach((b) => { b.onclick = () => { for (const c of TODO.values()) if (c.sec === b.dataset.resto && !NOTAS[c.k]) NOTAS[c.k] = { nm: c.nm, sec: c.sec, e: 'ok' }; guarda('notas', NOTAS); cuenta(); sfx.good(); const y = document.querySelector('.cc').scrollTop; cambios(); document.querySelector('.cc').scrollTop = y; }; });
  if ($('mVac')) $('mVac').onclick = () => { const b = $('mVac'); if (!b.dataset.s) { b.dataset.s = 1; b.textContent = '¿Seguro? Toca otra vez para borrarlo todo'; return; } NOTAS = {}; guarda('notas', NOTAS); cuenta(); sfx.close(); cambios(); };
}

// ---------- Reels ----------
const RL = reels({ $, esc, lee, guarda, sfx, capa, cierraCapa, cierraHoja, copia, anota, apunta, TODO, notas: () => NOTAS, calla: () => { suena = ''; setMusic(null); }, enReels: () => TAB === 'reels' });

// ---------- Pestañas ----------
let TAB = '';
const TABS = { probador: ['Probador', probador, '<path d="M9 4l3 2 3-2 6 4-2.500 4L16 11v9H8v-9l-2.500 1L3 8z"/>'], misiones: ['Misiones', misiones, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12h.01"/>'], juegos: ['Minijuegos', minijuegos, '<rect x="2" y="7" width="20" height="11" rx="5.500"/><path d="M7 10.500v4M5 12.500h4M16 11h.01M18.500 14h.01"/>'], reels: ['Reels', () => RL.pagina(), '<rect x="5" y="2.500" width="14" height="19" rx="3.500"/><path d="M10 8.500l5.500 3.500-5.500 3.500z"/>'], tablero: ['Tablero', tablero, '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'], mas: ['Más', mas, '<path d="M5 12h.01M12 12h.01M19 12h.01"/>'] };
function ve(t) {
  TAB = t; cola.length = 0; visor?.fin(); visor = null; if (suena) { suena = ''; setMusic(null); } document.body.classList.toggle('pb', t === 'probador'); document.body.classList.toggle('rr', t === 'reels');
  $('nav').innerHTML = Object.entries(TABS).map(([k, [n, , d]]) => `<button data-tab="${k}" class="${k === t ? 'on' : ''}"${k === t ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"${k === 'mas' ? ' style="stroke-width:5"' : ''}>${d}</svg>${n}</button>`).join('');
  $('pag').scrollTop = 0; TABS[t][1]();
}
addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s); unlockAudio(); let b;
  if ((b = q('[data-op]'))) return opina(b.dataset.op, !$('capa').hidden && $('mCop') ? cambios : TAB === 'probador' && $('capa').hidden ? () => { detalle(); pestañas(); } : null);
  if ((b = q('[data-tab]'))) { sfx.tap(); return ve(b.dataset.tab); }
  if ((b = q('[data-cat]'))) { CATA = b.dataset.cat; sfx.tap(); if (CATA === 'ma') MODO = 'ret'; else if (MODO === 'ret') MODO = '3d'; SEL = CATA === 'co' ? 'co:paleta' : `${CATA}:${P[CATA]}`; pestañas(); escena(); detalle(); rejilla(); $('pRej').scrollTop = 0; document.querySelector('[data-cat].on').scrollIntoView({ inline: 'center', block: 'nearest' }); return; }
  if ((b = q('[data-it]'))) { P[CATA] = b.dataset.it; visto(`${CATA}:${b.dataset.it}`); return pon(); }
  if ((b = q('[data-ani]')) && visor) { const a = b.dataset.ani; if (a === 's') { visor.cara = 0; visor.salto = 1; sfx.boing(); } else { visor.cara = visor.cara === +a ? 0 : +a; (a === '1' ? sfx.win : sfx.lose)(); } document.querySelectorAll('[data-ani]').forEach((x) => x.classList.toggle('on', visor.cara !== 0 && x.dataset.ani === String(visor.cara))); return; }
  if ((b = q('[data-mt]'))) { MT = b.dataset.mt; sfx.tap(); return misiones(); }
  if ((b = q('[data-mg]'))) { sfx.open(); return ficha(b.dataset.mg); }
  if ((b = q('[data-tx]'))) return textoDe(b.dataset.tx, b.textContent);
  if ((b = q('[data-so]'))) { try { sfx[b.dataset.so](); } catch (er) { console.warn(er); } return; }
  if ((b = q('[data-mu]'))) { suena = suena === b.dataset.mu ? '' : b.dataset.mu; setMusic(suena || null, true); document.querySelectorAll('[data-mu]').forEach((x) => { const s = x.dataset.mu === suena; x.classList.toggle('on', s); x.textContent = s ? 'Parar' : 'Oír'; }); return; }
  if (e.target === $('hoja')) cierraHoja();
});
$('bCam').onclick = () => { sfx.open(); cambios(); };
$('ver').textContent = `Juego ${VER.juego}`; cuenta(); ve('probador');

// ---------- Novedades ----------
if (VER.v !== lee('leida', VER.v) && VER.notas.length) { const a = $('aviso'); a.innerHTML = `<span><b>Taller actualizado.</b> ${VER.notas.map(esc).join('. ')}</span><button>Vale</button>`; a.hidden = false; a.querySelector('button').onclick = () => { a.hidden = true; }; }
guarda('leida', VER.v);
let mirado = Date.now();
async function mira() {
  try {
    const j = await (await fetch('../version.json?t=' + Date.now(), { cache: 'no-store' })).json(), a = $('aviso'); mirado = Date.now();
    if (APP && j.app > APP.version()) { a.innerHTML = '<span><b>Hay una app nueva del Taller.</b> Se instala encima y no pierdes tus notas.</span><a href="https://mikellopezgomez17.github.io/party-animal/taller/CoCoTaller.apk"><button>Descargar</button></a>'; a.hidden = false; }
    else if (j.v > VER.v) { a.innerHTML = '<span><b>Hay cosas nuevas en el Taller.</b></span><button>Cargar</button>'; a.hidden = false; a.querySelector('button').onclick = () => location.replace('../index.html'); }
  } catch { /* sin conexión */ }
}
mira(); document.addEventListener('visibilitychange', () => { if (document.hidden) setMusic(null); else if (Date.now() - mirado > 30e3) mira(); });
if (/[?&]dbg\b/.test(location.search)) window.__t = { TODO, resumen, get visor() { return visor; }, get demo() { return paraDemo; }, MGDBG };
