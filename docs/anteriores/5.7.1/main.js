// CoCo Party: pantallas, partida en la tablet (anfitriona) y mando del móvil.
// La tablet ejecuta las reglas; los móviles solo envían elecciones y reciben el estado por la sala.
import { avisa3d } from './sin3d.js';
import { MANO, TABLET, PC, calN, calPon, fpsMax, fpsPon } from './calidad.js';
import './compat.js';   // el primero: arregla lo que les falta a los navegadores de las teles
import { MISSIONS, AWARDS, TREBOL, DUELO, ACIERTO, RECTA, RECTA_RD, sabeKey, newGame, tick, act, botAct, publicState, byId, curPlayer, CARDS, escudo as conEscudo, MINIGAMES, T, MAX_CARDS, GOALS, cleanGoal, SQ, PASS_BONUS, valor, clasif, puesto, falta, ZIP_COST, POT_MAX, mgPrizes, FFA_PRIZES, TEAM_PRIZE, SOLO_PRIZE, TRIO_PRIZE, AWARD_COINS, PARTY_EVERY, ROBO, TRAMPA, PAGA, cleanOpts, priceOf, pedido, tarifa, vendidos, subidas, proxSubida, finTramo, modoT, txObj, SUBE, DICE, MAX_DICE, missionText, ISLE, modoNm, modoCabe, cabe, guiaMs, DURA, JEFE, metaEq, parejas, pareja, equipoDe, nmEq, haGanado, dadas, esTorneo } from './rules.js';
import { CARA } from './cangrejon.js';
import { BoardView, obraIsla, Preview, LobbyStage, portrait, ROUTE_COL, finalOrder, ANIMALS, COLORS, HATS, EYES, NECKS } from './scene.js';
import { playMinigame, ctrlMinigame, modeLine, carga, precarga, conMarcas } from './minigames.js';
import { REACTS, PHRASES, EMOTES, EMO_IC, gestoOk } from './gestos.js';
import { injectCss as mgCss, poseSvg, LAG, CLOCK, nowReal } from './mgkit.js';
import * as RJ from './reloj.js';
import * as CARRU from './carrusel.js';
import { ponReloj } from './luz.js';
import { loroOye } from './loro.js';
import { sfx, unlockAudio, pausaAudio, setMusic, getAudio, setAudio, haptic, canVibrate, callaAudio } from './sfx.js';
import { TILES } from './board.js';
import { monta as montaEntreno } from './entreno.js';
import { drawIcon } from './island.js';
import { roomNs, ownNet, hasNet, esCod, nuevoCod, limpiaCod, daPase, leePase } from './net.js';
import { abre as abreLegal } from './legal.js';
import { hayCuentas, sesion, alCambiar } from './cuenta.js';
import { SITE, PLAY, abreApp } from './sitio.js';
import * as PACK from './pack.js';
import { monta as montaPerfil, COCO } from './perfil.js';
import { monta as montaEditor } from './editormovil.js';
import { icon } from './iconos.js';
import { caja } from './mandomovil.js';
import { monta as montaTablet } from './tablet.js';
import { Tapete } from './dados.js';
import { juega as cuentaMis, cartera, alMover, alMirar, ojea, tiene, logros, haSalido } from './cartera.js';
import { cocos } from './misiones.js';
import * as MARCAS from './marcas.js';
import { SIM, EQUIPO, ponSimbolos, forma } from './simbolos.js';
import { cosa, deHueco, lleva, LIBRES, DE_PODIO, JUNTAS, partesPo, juntaPo, soloPodio } from './catalogo.js';
import { paleta, esColor, parecido, colorAzar } from './paleta.js';
import { titulo } from './logros.js';
import { marco } from './marcos.js';
import { DE_PANTALLA, sabeRed, misSitios, sitioCorto, sitioLargo, sitioVale, daNota, pideNota } from './red.js';
import { monta as montaTele } from './tele.js';
import { guiaCartas, guiaBarra } from './guiamg.js';
import { explica, paraDemo, pausaDemo } from './demo.js';
import { guiaMovil, guiaMesa, guiaBoton, guiaFila, guiaPon, guiaOn, guiaInicio } from './guia.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const COIN = '<span class="coin" role="img" aria-label="Monedas Doradas"></span>', PUNTOS = '<span class="coin pt" role="img" aria-label="Puntos"></span>';
const MON = (st) => (esTorneo(st) ? PUNTOS : COIN);   // en un torneo no hay monedas: se suman puntos
const EQC = ['#3f8cff', '#ff3d7f'], EQN = ['Equipo azul', 'Equipo rosa'];   // los dos equipos, con los mismos colores que en los minijuegos
const LISTS = { an: ANIMALS, h: HATS, e: EYES, n: NECKS };
const nombreAn = (id) => (ANIMALS.find((a) => a.id === id) || cosa(id))?.nm || '';
const durTxt = (m) => (m < 60 ? `≈ ${m} min` : m % 60 ? `≈ ${Math.floor(m / 60)} h ${m % 60} min` : `≈ ${m / 60} h`);
/** Lo que dura una partida con esa meta y n jugadores, de los que b son bots (van más deprisa: node herramientas/duracion.mjs --bots) */
const durDe = (g, n, b = 0) => durTxt(Math.round((DURA[g.k + g.v] || DURA.tg150)[Math.max(2, Math.min(4, n || 2)) - 2] * (g.k === 'to' ? 1 : [1, 0.91, 0.83, 0.73][b] || 0.73) / 5) * 5);
// Cómo se gana en cada modalidad (g: la meta elegida, que por equipos es la de la pareja; eq: por equipos)
const GOAL_IC = { tg: 'meta', rd: 'rondas', vu: 'bandera', to: 'rk' }, GOAL_NM = { tg: 'Carrera de monedas', rd: 'Por rondas', vu: 'Por vueltas', to: 'Torneo de minijuegos' };
const goalTxt = (g, eq) => (g.k === 'to' ? (eq ? `Gana la pareja que sume más puntos en ${g.v} minijuegos` : `Gana quien sume más puntos en ${g.v} minijuegos`)
  : eq ? (g.k === 'tg' ? `Gana la pareja que llegue antes a <span class="nw">${g.v} ${COIN}</span>` : g.k === 'vu' ? `Gana la pareja que sume antes ${g.v} vueltas a la isla` : `Gana la pareja que tenga más ${COIN} tras ${g.v} rondas`)
  : g.k === 'tg' ? `Gana quien llegue antes a <span class="nw">${g.v} ${COIN}</span>` : g.k === 'vu' ? `Gana quien complete antes ${g.v} vueltas a la isla` : `Gana quien tenga más ${COIN} tras ${g.v} rondas`);
const vueltas = (g, p) => `${Math.min((Number(p.vu) || 0) + 1, Number(g.v) || 1)}/${Number(g.v) || 1}`;   // la que está dando
const BOT_NAMES = ['Bot Pancho', 'Bot Lola', 'Bot Chema', 'Bot Rocío', 'Bot Paquito'];
// Errores de la sala que no tiene sentido reintentar.
const TERMINAL = ['revoked', 'not_granted', 'not_permitted', 'capability_disabled', 'capability_removed', 'transform_error'];

// ---------- Almacenamiento local (puede fallar) ----------
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nada */ } },
};
// Qué estaba haciendo este dispositivo (tablet 'h' o mando 'c'), para volver solo tras una recarga.
// Solo vale para la misma pestaña y si el juego estaba en marcha: al abrirlo de cero se va siempre al menú de inicio
// (la partida no se pierde: en «Jugar» están «Volver a la sala» y «Continuar la partida guardada»).
const live = {
  set(m) { try { sessionStorage.setItem('pa.live', JSON.stringify({ m, t: Date.now() })); } catch { /* nada */ } live.beat(); },
  del() { try { sessionStorage.removeItem('pa.live'); } catch { /* nada */ } },
  beat() { try { sessionStorage.setItem('pa.on', String(Date.now())); } catch { /* nada */ } },
  get() {
    try {
      const v = JSON.parse(sessionStorage.getItem('pa.live')), gap = Date.now() - (Number(sessionStorage.getItem('pa.on')) || 0);
      // Recarga de la página, o el móvil la había descargado de la memoria estando en segundo plano
      const seguia = document.wasDiscarded === true || (performance.getEntriesByType?.('navigation')[0]?.type === 'reload' && gap < 45e3);
      return v && v.m && seguia ? v : null;
    } catch { return null; }
  },
};
guiaInicio();
store.del('pa.live');   // (las versiones anteriores lo guardaban también en el dispositivo)
const validSave = (sv) => !!(sv && sv.v === 2 && sv.st && sv.st.v === 3 && Array.isArray(sv.st.pl) && sv.st.ph !== 'over');

// ---------- Sala: la de la página dentro de Claude, la propia (net.js) en la web, el iPhone y la app de Android ----------
const roomName = (code) => 'pa-' + code.toLowerCase();
const NO_ROOM_H = hasNet() ? 'Los móviles no pueden conectarse ahora. Comprueba la conexión a internet y vuelve a abrir la sala.' : 'Las salas con móviles aún no están listas en esta versión: de momento, solo con bots.';
const NO_ROOM_C = !ownNet() ? 'Este dispositivo no puede conectarse a la sala. Abre el enlace con la cuenta de Claude iniciada.' : hasNet() ? (TABLET ? 'Esta tablet no puede conectarse a la sala. Comprueba la conexión a internet y vuelve a entrar.' : PC ? 'Este ordenador no puede conectarse a la sala. Comprueba la conexión a internet y vuelve a entrar.' : 'Este móvil no puede conectarse a la sala. Comprueba la conexión a internet y vuelve a entrar.') : 'Las salas aún no están listas en esta versión. Llegarán en una próxima actualización.';

// Fuera de Claude, para unirse sin escribir nada: un código QR con la dirección del juego y la sala
// (con «index.html» a propósito: así el QR abre siempre el navegador, que es quien sabe pasarle el código a la app)
const enlace = (code) => `${SITE}index.html?sala=${code}`;
const withQr = () => ownNet() && hasNet();
// Por dónde entran los móviles. En la app la sala se abre siempre en la red de casa y, si hay internet, también ahí (net.js).
//   solo: no hay internet, y el QR lleva a esta misma pantalla, que les da el juego · nada: esta pantalla no está en ninguna red
const VIA = { ip: [], p: 0, solo: false, nada: false, sin: 0, c: false };
const sitio = (code) => `${VIA.ip[0]}:${VIA.p}/${code}`;
// Con internet, el QR lleva además dónde está la pantalla en la wifi: quien tiene la app va por ahí, sin gastar datos
const enlaceQr = (code) => (VIA.solo ? 'http://' + sitio(code) : enlace(code) + (VIA.ip[0] ? '&r=' + sitioCorto(VIA.ip[0], VIA.p) : ''));
function miraVia() {
  const i = hostRoom?.info?.(), huella = () => JSON.stringify([VIA.ip, VIA.p, VIA.solo, VIA.nada]), antes = huella();
  if (i && i.casa) {
    Object.assign(VIA, misSitios());
    VIA.sin = i.net ? 0 : VIA.sin || Date.now();
    VIA.solo = !i.net && (!!i.falla || Date.now() - VIA.sin > 5000); VIA.nada = VIA.solo && !VIA.ip.length;
  } else Object.assign(VIA, { ip: [], p: 0, solo: false, nada: false, sin: 0 });
  if (huella() !== antes) { estadoSala(); pintaUnirse(); pushPresence(); }
}
function estadoSala(c = VIA.c) {
  VIA.c = c;
  if (!c) setHostStatus('', 'Reconectando…'); else if (VIA.nada) setHostStatus('bad', 'Sin red: conecta esta pantalla a una wifi'); else setHostStatus('ok', VIA.solo ? 'Sin internet: todos en la misma wifi' : withQr() ? 'Sala abierta' : 'Sala abierta: los móviles ya pueden unirse');
}
// El QR y cómo se entra, que cambian si se va o vuelve internet
function pintaUnirse() {
  if (!withQr()) return;
  const h = VIA.nada ? 'Conecta esta pantalla a la wifi de casa o a la red que comparta un móvil. No hace falta que tenga internet.'
    : VIA.solo ? `Sin internet también se juega: conecta los móviles a la misma wifi que esta pantalla y apunta con la cámara al código QR. O escribe en el navegador <b translate="no">${esc(sitio(S.code))}</b>`
      : 'En cada móvil: apunta con la <b>cámara</b> al código QR. O abre el juego, toca <b>Jugar</b>, <b>Unirse a una partida</b> y escanéalo desde ahí o escribe el código.';
  $('lobcode').classList.add('qr');
  if ($('lobhow').dataset.h !== h) { $('lobhow').dataset.h = h; $('lobhow').innerHTML = h; }
  drawQr($('lobqr'), S.code);
  if (S.mode === 'train') drawQr($('trqr'), S.code);
  if ($('opts').classList.contains('on')) drawQr($('oqr'), S.code);
}
setInterval(() => { if (hostRoom && !document.hidden && (S.mode === 'setup' || S.mode === 'train' || (S.mode === 'game' && S.st?.ph !== 'mg' && Date.now() % 10e3 < 2500))) miraVia(); }, 2500);
let qrLib = null;
const qrMade = new Map();
async function qrSvg(text) {
  if (qrMade.has(text)) return qrMade.get(text);
  const q = (await (qrLib ||= import('./vendor/qrcode.js'))).default(0, 'M');
  q.addData(text); q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const svg = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Código QR para unirse a la partida"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#1d1b3a"/></svg>`;
  qrMade.set(text, svg);
  return svg;
}
async function drawQr(el, code) {
  if (!withQr() || !esCod(code || '') || VIA.nada) { el.hidden = true; return; }
  const t = enlaceQr(code);
  if (el.dataset.c === t) { el.hidden = false; return; }
  el.dataset.c = t;
  try {
    const svg = await qrSvg(t);
    if (el.dataset.c === t) { el.innerHTML = svg; el.hidden = false; }
  } catch (e) { console.warn(e); qrLib = null; delete el.dataset.c; el.hidden = true; }
}

// ---------- Perfiles ----------
function cleanProfile(p) {
  p = p && typeof p === 'object' ? p : {};
  const deTienda = (k, v) => cosa(v)?.k === k;
  const inList = (k, v, d) => (LISTS[k].some((o) => o.id === v) || deTienda(k, v) ? v : d);
  return {
    nm: String(p.nm || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14) || 'Sin nombre',
    an: inList('an', p.an, 'perro'),
    co: esColor(p.co) ? p.co : COLORS[0],
    h: inList('h', p.h, 'no'), e: inList('e', p.e, 'no'), n: inList('n', p.n, 'no'),
    ...Object.fromEntries(['ro', 'au', 'ma', 'ba'].filter((k) => deTienda(k, p[k])).map((k) => [k, p[k]])),
    ...((po) => (po ? { po } : {}))(juntaPo(partesPo(p.po))), ...(titulo(p.ti) ? { ti: p.ti } : {}),
  };
}
function randomProfile(nm, used = []) {
  return {
    nm, an: pick(ANIMALS).id,
    co: COLORS.find((c) => !used.some((u) => parecido(u, c))) || pick(COLORS),
    h: pick(HATS).id, e: pick(EYES).id, n: pick(NECKS).id,
  };
}

// ---------- Estado de esta pantalla ----------
const S = { mode: 'home', lob: [], goal: GOALS[1], op: cleanOpts({ ...store.get('pa.op'), pa: -1 }), code: '', st: null, pause: 0, pau: null };
const C = { code: '', joined: false, view: false, host: null, live: false, sent: 0, sentAt: 0, err: '', bad: false, jn: 0, lastPr: 0, rdy: false, slow: false, dir: '' };
let board = null;
let hostRoom = null, ctrlRoom = null;
let online = new Set();
// Desde cuándo está desconectado cada móvil: si tarda en volver, un bot juega por él
const offAt = new Map(), byeC = new Set();   // byeC: móviles que se han despedido con «Salir»
let viewAt = Date.now();
const ABSENT_MS = 8000;
function absent(p) {
  if (!p || p.ty === 'bot') return false;
  if (p.ty !== 'remote') return true; // jugadores sin móvil (partidas antiguas)
  if (online.has(p.cid)) return false;
  if (byeC.has(p.cid)) return true;   // ha pulsado «Salir»
  return Date.now() - Math.max(viewAt, offAt.get(p.cid) || 0) > ABSENT_MS;
}
const lastA = new Map();
let loopId = 0, mgRunning = 0, MG = null;
// (las claves fm.* son de la versión anterior del juego: se conservan el identificador y el animal)
let cid = store.get('pa.cid') ?? store.get('fm.cid');
if (typeof cid !== 'string' || !/^[a-z0-9]{8,16}$/.test(cid)) { cid = Math.random().toString(36).slice(2, 12).padEnd(10, '0'); store.set('pa.cid', cid); }
if (store.get('pa.cid') !== cid) store.set('pa.cid', cid);
// Quien no ha entrado con su cuenta juega como invitado: solo pone su nombre, y el animal y la ropa le tocan al azar en cada sala.
// (Dentro de Claude no hay cuentas: cada uno prepara su animal y se guarda en el dispositivo, como siempre.)
const esInvitado = () => hayCuentas() && (!sesion() || sesion().falta);
const viejoProf = () => store.get('pa.prof') || store.get('fm.prof');
const alAzar = (nm) => cleanProfile({ ...randomProfile(nm), co: pick(COLORS) });
// Los invitados llevan un animal de los básicos con ropa sencilla; elegir animal y ropa es cosa de las cuentas.
const deInvitado = (nm) => cleanProfile({ nm, an: pick(['perro', 'gato', 'rana', 'pato']), co: pick(COLORS), h: pick(['no', 'gorra', 'gorro']), e: 'no', n: 'no' });
const cargaProf = () => cleanProfile(esInvitado() ? store.get('pa.inv') || deInvitado(viejoProf()?.nm || 'Invitado') : viejoProf() || alAzar('Yo'));
let myProf = cargaProf(), eraInv = esInvitado();

let obra = null, obrando = false;   // la isla a medio construir (ver renderHome)
function ensureBoard() {
  if (board) return board;
  try { board = new BoardView($('board'), { follow: 'auto', hecha: obra?.fin() }); board.setQuality(store.get('pa.gfx') || 'auto'); } catch (e) { console.error(e); board = null; avisa3d(); }
  obra = null;
  return board;
}

function show(mode) {
  S.mode = mode; if (mode === 'home') cuentaAlDia();
  for (const id of ['home', 'setup', 'game', 'ctrl', 'train']) $(id).classList.toggle('on', id === mode);
  const inGame = mode === 'game';
  $('ginfo').hidden = !inGame;
  $('gcorner').hidden = !inGame;
  $('rside').hidden = !inGame;
  if (!inGame) for (const id of ['roul', 'carr', 'mgi', 'duelo', 'overs', 'quit', 'rnd', 'opts', 'awd', 'gopt', 'mgs', 'qrz', 'echar']) $(id).classList.remove('on');
  if (!inGame) { paraDemo(); if (MG) { MG.stop(); MG = null; } }
  if (!inGame) { $('mpau').hidden = true; document.body.classList.remove('conmg'); }
  if (!inGame) board?.sleep(mode === 'train');
  if ($('escan').classList.contains('on')) closeScan();
  if (mode !== 'setup') dropLobStage();
  if (!inGame) { $('msg').classList.remove('on'); $('dicepop').classList.remove('on'); $('turnfx').classList.remove('on'); cineEnd(); if (mode !== 'setup' && mode !== 'train' && !(MANO && (mode === 'home' || (mode === 'ctrl' && !C.joined)))) setMusic(null); }
  document.body.classList.toggle('ctrlmode', mode === 'ctrl');
  if (mode !== 'ctrl') { C.view = false; document.body.classList.remove('view'); $('cvbar').hidden = true; $('cvhint').hidden = true; }
  $('board').style.display = (mode === 'ctrl' && !C.view) || mode === 'setup' || mode === 'train' ? 'none' : '';
  if (!inGame && S.pause) finPausa(false);
  dirSync();
}

// ======================================================================
// Inicio
// ======================================================================
// Los móviles tienen su propia pantalla de Jugar (dos botones) y, dentro, la de Crear partida ('crear')
function homePage(p) {
  $('hmain').hidden = !!p; $('hplay').hidden = MANO || !p;
  $('mjug').hidden = !MANO || !p || p === 'crear'; $('mcrea').hidden = !MANO || p !== 'crear';
}
function renderHome(play) {
  homePage(play === true || play === 'crear' ? play : false);
  $('bCont').hidden = !validSave(store.get('pa.save'));
  renderHomeProf();
  show('home');
  musicNow();
  renderRejoin();
  if (board) return islaInicio();
  // La isla tarda un rato en construirse: la primera vez sale antes el menú, ya con sus botones, y la isla se va haciendo a ratos y
  // aparece detrás. Quien entra directo a una sala con el QR ni la construye.
  if (obrando) return; obrando = true;
  const sigue = () => {
    if (S.mode !== 'home' || board) { obrando = false; return; }
    if (!obra) obra = obraIsla();
    if (!obra.paso()) { setTimeout(sigue, 0); return; }
    obrando = false;
    const c = $('board'); c.style.opacity = 0; ensureBoard();
    setTimeout(() => { if (board && S.mode === 'home') islaInicio(); c.style.transition = 'opacity .7s'; c.style.opacity = ''; setTimeout(() => { c.style.transition = ''; }, 900); }, 60);
  };
  requestAnimationFrame(() => setTimeout(sigue, 40));
}
const islaInicio = () => ensureBoard()?.setLobby([
  { id: 'd1', nm: '', an: 'cabra', co: '#9b5cff', h: 'atras', e: 'pixel', n: 'cadena' },
  { id: 'd2', nm: '', an: 'capibara', co: '#2fcf76', h: 'corona', e: 'no', n: 'pajarita' },
  { id: 'd3', nm: '', an: 'gato', co: '#ff3d7f', h: 'gorra', e: 'trapero', n: 'no' },
]);

$('bPlay').onclick = () => { unlockAudio(); sfx.open(); homePage(true); };
$('bPlayX').onclick = () => { sfx.close(); homePage(false); };
$('mjX').onclick = () => { sfx.close(); homePage(false); };
$('mcX').onclick = () => { sfx.close(); homePage(true); };
$('mjCrea').onclick = () => { unlockAudio(); sfx.open(); homePage('crear'); };
$('mjUne').onclick = () => $('bJoin').onclick();
$('mcTab').onclick = () => $('bHost').onclick();
$('mcEnt').onclick = () => $('bTrain').onclick();
$('mjVol').onclick = $('mcCont').onclick = (e) => {
  const a = e.currentTarget.dataset;
  if (a.q === 'h') { $('bCont').onclick(); return; }
  C.tr = false; quickJoin(a.c);
};
// Salir: la app de Android se cierra sola; una página web no puede cerrarse a sí misma casi nunca, así que se despide y dice cómo
$('bExit').onclick = () => {
  unlockAudio(); sfx.leave();
  if (typeof window.PAApp?.salir === 'function') { window.PAApp.salir(); return; }
  try { window.close(); } catch { /* */ }
  const inst = !!window.PAApp || navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  $('byetx').textContent = inst ? 'Ya puedes cerrar la app: desliza desde abajo hacia arriba.' : 'Ya puedes cerrar esta pestaña.';
  $('bye').classList.add('on');
};
$('byeX').onclick = () => { sfx.open(); $('bye').classList.remove('on'); };
$('bHost').onclick = () => {
  unlockAudio(); sfx.tap(); keepAwake();
  S.lob = []; S.st = null; S.goal = lastGoal();
  S.code = nuevoCod();
  lastA.clear(); echados.clear();
  sfx.whoosh();
  renderSetup();
};
const lastGoal = () => { const g = store.get('pa.goal'); return GOALS.find((x) => g && x.k === g.k && x.v === g.v) || GOALS[1]; };
function resumeHost() {
  const sv = store.get('pa.save');
  if (!validSave(sv)) return false;
  Object.assign(S, { lob: sv.lob || [], goal: cleanGoal(sv.goal), code: esCod(sv.code) ? sv.code : nuevoCod(), st: sv.st });
  lastA.clear(); echados.clear();
  startGameView();
  openHostRoom();
  return true;
}
$('bCont').onclick = () => { unlockAudio(); sfx.tap(); keepAwake(); if (!resumeHost()) renderHome(); };
// Perfil (nombre y animal): se prepara desde el inicio y queda guardado en el dispositivo.
const hasProf = () => !!(esInvitado() ? store.get('pa.inv') : viejoProf());
function keepProf(p) { myProf = p; store.set('pa.prof', p); renderHomeProf(); }
function saveProf(p) { keepProf(p); CTA?.perfil(p); }
// Cuentas (solo fuera de Claude): el botón de arriba a la derecha y su ventana. Sin cuenta se juega igual.
let CTA = null;
// El Perfil de las cuentas: tu animal, los Cocotazos y las misiones
const PF = montaPerfil({ reto: () => { unlockAudio(); TR.reto(); }, cerrados: () => PACK.cerrados(), esc, sfx, retrato: (p, w) => portrait(p, w), previa: (cv) => new Preview(cv), ponte: (p) => saveProf(cleanProfile(p)), perfil: () => myProf, usuario: () => sesion()?.usuario || '', edita: (v) => openEditor(myProf, 'Mi animal', (p) => { saveProf(p); v(); }, v) });
const ctaP = !hayCuentas() ? Promise.resolve() : import('./cuentaui.js').then((m) => { CTA = m.monta({ esc, sfx, toast, ventana: (q) => ventana(q), retrato: (p) => portrait(p), perfil: () => myProf, adopta: (p) => keepProf(cleanProfile(p)),
  // El primer animal de una cuenta nueva: el que ya tuviera en este móvil o, si no, el que le ha tocado de invitado
  nuevo: (us) => { const v = viejoProf(); return cleanProfile(v ? { ...v, nm: store.get('pa.inv')?.nm || v.nm } : { ...myProf, nm: us }); },
  entra: (sala) => { if (S.mode === 'home' && esCod(sala)) enterCtrl(sala); } }); renderHomeProf(); }).catch((e) => console.warn(e));
// Al entrar o salir de la cuenta cambia el animal. Al salir no se queda aquí el de esa cuenta.
alCambiar(() => {
  if (esInvitado() === eraInv) return;
  eraInv = !eraInv;
  if (eraInv && !sesion()) { store.del('pa.prof'); store.del('fm.prof'); }
  myProf = cargaProf(); renderHomeProf();
});
/** Preparar quién juega: con cuenta, el editor del animal; de invitado, solo el nombre. o = { t, b, solo, sala }. */
function quienSoy(o, ok, no) {
  const conEditor = () => openEditor(myProf, hasProf() ? 'Mi perfil' : 'Crea tu perfil', (p) => { saveProf(p); ok?.(); }, no);
  if (!esInvitado()) return conEditor();
  ctaP.then(() => {
    if (!CTA) return conEditor();
    CTA.invitado({ ...o, nm: hasProf() ? myProf.nm : viejoProf()?.nm || '', no, ok: (nm) => {
      if (nm) { myProf = cleanProfile({ ...myProf, nm }); store.set('pa.inv', { ...store.get('pa.inv'), ...myProf }); renderHomeProf(); }
      ok?.();
    } });
  });
}
// En cada sala nueva, a un invitado le toca otro animal (si solo está volviendo a la misma, sigue con el suyo)
function sorteaInvitado(code) {
  if (!esInvitado()) return;
  const v = store.get('pa.inv');
  if (v?.sala === code) { myProf = cleanProfile(v); return; }
  myProf = deInvitado(myProf.nm);
  store.set('pa.inv', { ...myProf, sala: code });
}
function renderHomeProf() {
  const bm = $('bMis'); if (bm) bm.dataset.n = PF.hoy();
  if (esInvitado()) { $('proftx').innerHTML = `Perfil<span class="sub">${hasProf() ? `Invitado · ${esc(myProf.nm)}` : 'Pon tu nombre'}</span>`; return; }
  $('proftx').innerHTML = hasProf()
    ? `<span class="pl"><span class="pdot" style="background:${esc(myProf.co)}"></span>Perfil</span><span class="sub">${PF.linea() || `${esc(myProf.nm)} · ${esc(nombreAn(myProf.an))}`}</span>`
    : 'Perfil<span class="sub">Pon tu nombre y elige tu animal</span>';
}
function cuentaAlDia() { ojea(500); CTA?.repasa?.(); }
/** Abre las misiones o la tienda. Si no hay cuenta, devuelve false. */
const ventana = (q) => { unlockAudio(); const si = PF.abre(q); if (si) { sfx.open(); CTA?.repasa?.(); } return si; };
$('bProf').onclick = () => { unlockAudio(); if (hasProf() && PF.abre()) { sfx.open(); return; } sfx.tap(); quienSoy({ t: 'Perfil de invitado' }); };
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-mis]')) ventana('mis'); });
alMover(() => { renderHomeProf(); if (S.mode === 'ctrl') renderCtrl(); });
// La misma cuenta en dos aparatos (la tablet y el móvil): al volver al inicio se trae lo que se haya hecho con el otro
alMirar(() => ($('pfl')?.classList.contains('on') ? 2 : S.mode === 'home' || (S.mode === 'game' && S.st?.ph === 'over') ? 1 : 0));
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode === 'home') cuentaAlDia(); });
// Volver a entrar de un toque: la sala abierta que haya ahora mismo o, si no se ve ninguna, la última en la que estuvo este móvil
function lastRoom() {
  const c = store.get('pa.ctrl');
  return c && esCod(c.code || '') && Date.now() - (Number(c.t) || 0) < 8 * 3600e3 ? c.code : '';
}
// En los móviles: la partida en la que se estaba (código | tu personaje). Si lo último fue alojar una en este móvil, es esa (código | Tablero)
function anteriores() {
  const l = [], c = store.get('pa.ctrl'), sv = store.get('pa.save');
  if (lastRoom() && !c.fin) l.push({ q: 'c', c: c.code, t: Number(c.t) || 0, x: c.nm || myProf.nm });
  if (validSave(sv) && esCod(sv.code)) l.push({ q: 'h', c: sv.code, t: Number(sv.t) || 0, x: 'Tablero' });
  return l.sort((a, b) => b.t - a.t);
}
function volverMovil() {
  const l = anteriores(), d = DIR.list[0], una = (b, a, t) => {
    b.hidden = !a; if (!a) return;
    b.dataset.q = a.q; b.dataset.c = a.c;
    const h = `${t}<span class="sub">${a.x === 'Tablero' ? `${esc(a.c)} | Tablero` : `<span translate="no">${esc(a.c)} | ${esc(a.x)}</span>`}</span>`;
    if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
  };
  // (dentro de Claude se ven las salas abiertas: si hay una y no se venía de ninguna, se ofrece esa)
  if (!l.length && d) l.push({ q: 'c', c: d.code, x: d.nm.join(', ') || 'Tablero', ab: 1 });
  una($('mjVol'), l[0], l[0]?.ab ? 'Entrar en la sala abierta' : 'Volver a la partida anterior');
  una($('mcCont'), l.slice(1).find((x) => x.q === 'h'), 'Continuar la partida guardada');
}
function renderRejoin() {
  if (MANO) volverMovil();
  const b = $('bRejoin'), last = lastRoom(), d = DIR.list.find((x) => x.code === last) || DIR.list[0], code = d ? d.code : last;
  b.hidden = !code;
  const ps = $('playsub'); ps.hidden = !d; ps.textContent = d ? `Sala ${d.code} abierta ahora` : '';
  if (!code) return;
  b.dataset.c = code;
  const h = `${code === last ? 'Volver a la sala' : 'Entrar en la sala'} ${esc(code)}<span class="sub">${d ? `Abierta ahora${d.nm.length ? ' · ' + esc(d.nm.join(', ')) : ''}` : 'La última en la que jugaste'}</span>`;
  if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
}
function quickJoin(code, dir) {
  unlockAudio(); sfx.go();
  if (!hasProf()) quienSoy({ t: '¿Cómo quieres jugar?', b: 'Entrar como invitado', sala: code }, () => enterCtrl(code, dir)); else enterCtrl(code, dir);
}
$('bRejoin').onclick = () => { C.tr = false; quickJoin($('bRejoin').dataset.c); };
$('bHomeSet').onclick = () => { unlockAudio(); openOpts(); };
$('bLobSet').onclick = () => openOpts();
// Tocar el QR lo pone en grande, para apuntar desde lejos
const qrGrande = (id) => { sfx.open(); $('qrzq').innerHTML = $(id).innerHTML; $('qrzc').textContent = S.code; $('qrzt').textContent = VIA.solo ? 'Con el móvil en la misma wifi que esta pantalla, apunta con la cámara' : 'Apunta con la cámara del móvil'; $('qrzd').hidden = !VIA.solo; $('qrz').classList.add('on'); };
$('lobqr').onclick = () => qrGrande('lobqr');
$('qrz').onclick = (e) => { if (e.target === $('qrz') || e.target.closest('#qrzX, .qrbox')) { sfx.close(); $('qrz').classList.remove('on'); } };

// Salas abiertas: la tablet apunta su código en una sala común y los móviles la encuentran sin tener que escribirlo.
const DIR = { room: null, role: '', n: 0, list: [], last: '', t: 0 };
// (fuera de Claude no hay lista: la web es pública y enseñaría vuestros nombres; ahí se entra con el QR o el código)
const dirWant = () => (ownNet() ? '' : hostWanted() ? 'h' : S.mode === 'home' || (S.mode === 'ctrl' && !C.joined) ? 'c' : '');
async function dirSync() {
  const role = dirWant();
  if (role === DIR.role) { if (role === 'h') dirSay(); return; }
  clearTimeout(DIR.t);
  const old = DIR.room, my = ++DIR.n;
  DIR.role = role; DIR.room = null; DIR.last = ''; if (role !== 'c') DIR.list = [];
  if (old) old.leave().catch(() => {});
  if (!role) return;
  const ns = await roomNs();
  if (my !== DIR.n || !ns) return;
  const again = () => { if (my !== DIR.n) return; DIR.room = null; DIR.role = ''; DIR.list = []; DIR.t = setTimeout(dirSync, 6000); };
  let rm;
  try { rm = await ns.join('pa-abiertas'); } catch (e) { if (!(e && TERMINAL.includes(e.code))) again(); return; }
  if (my !== DIR.n) { rm.leave().catch(() => {}); return; }
  DIR.room = rm;
  rm.onPeers((ch) => {
    if (DIR.room !== rm || role !== 'c') return;
    const seenC = new Set(), l = [];
    for (const q of ch.peers.filter((x) => !x.sameTab && x.presence && x.presence.r === 'd').sort((a, b) => b.updatedAt - a.updatedAt)) {
      const d = q.presence;
      if (!esCod(d.code || '') || seenC.has(d.code)) continue;
      seenC.add(d.code);
      l.push({ code: d.code, nm: (Array.isArray(d.nm) ? d.nm : []).slice(0, 4).map((x) => String(x).slice(0, 14)), g: d.g ? 1 : 0 });
    }
    DIR.list = l.slice(0, 4);
    if (S.mode === 'home') renderRejoin(); else if (S.mode === 'ctrl' && !C.joined) renderCtrl();
  }, again);
  if (role === 'h') dirSay();
}
function dirSay() {
  if (!DIR.room || DIR.role !== 'h') return;
  const pl = S.st ? S.st.pl : S.lob, d = { r: 'd', code: S.code, nm: pl.filter((q) => q.ty !== 'bot').map((q) => q.nm), g: S.st ? 1 : 0 }, t = JSON.stringify(d);
  if (t === DIR.last) return;
  DIR.last = t;
  DIR.room.presence(d).catch(() => { DIR.last = ''; });
}
// tr = true: se viene de «Entrenamiento», y el código es el que da el otro dispositivo
function goJoin(tr) { C.tr = tr === true; C.code = C.tr ? '' : (store.get('pa.ctrl') || {}).code || ''; C.joined = false; C.err = ''; show('ctrl'); renderCtrl(); }
$('bJoin').onclick = () => {
  unlockAudio(); sfx.tap();
  // La primera vez se pide el perfil; después se entra directamente con el guardado.
  if (!hasProf()) quienSoy({ t: '¿Cómo quieres jugar?', b: 'Entrar como invitado' }, goJoin);
  else goJoin();
};

async function keepAwake() {
  // (una página que no va por https no puede pedirlo: ahí se consigue poniendo un vídeo que no se ve ni se oye)
  if (!navigator.wakeLock) { if (MANO && !window.PAApp && ownNet() && S.mode === 'ctrl') import('./vela.js').then((m) => m.enciende(), () => {}); return; }
  try { await navigator.wakeLock.request('screen'); } catch { /* no permitido */ }
}

// ======================================================================
// Lobby de la tablet
// ======================================================================
function usedColors() { return S.lob.map((p) => p.co); }
function addBot() {
  if (S.lob.length >= 4) return;
  nuevoBot();
  sfx.join();
  renderSetup();
}
function nuevoBot() {
  const names = BOT_NAMES.filter((n) => !S.lob.some((p) => p.nm === n));
  // Los bots van con un baile, un podio y un dado al azar de los que se pueden conseguir
  const de = (k) => pick([...LIBRES[k], ...DE_PODIO.filter((x) => x.k === k)]).id;
  S.lob.push({ ...cleanProfile({ ...randomProfile(names[0] || 'Bot', usedColors()), ba: de('ba'), po: juntaPo({ pb: de('pb'), pa: de('pa'), da: de('da') }) }), id: 'b' + Date.now().toString(36) + S.lob.length, ty: 'bot' });
  return S.lob[S.lob.length - 1];
}
// Por equipos hacen falta cuatro: los sitios libres los ocupan bots al empezar (y se van al volver a la sala)
const sala4 = () => { const l = [...S.lob]; while (l.length < 4) l.push({ id: 'x' + l.length, nm: 'un bot', ty: 'bot' }); return l; };
/** De qué equipo es cada persona de la sala, o null si no se juega por equipos */
const lobEq = () => { const q = S.op.eq ? parejas(sala4(), S.op.pa) : null; return q ? S.lob.map((p) => q.findIndex((t) => t.includes(p.id))) : null; };

// Cortinilla de colores para los cambios grandes de pantalla: lo de dentro cambia cuando está todo tapado.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const POSE_TXT = { h: 'Mejor con el móvil tumbado.', v: 'Mejor con el móvil de pie.', any: 'Con el móvil de pie o tumbado, como prefieras.' };
// La cortina va en dos tiempos: baja, se cambia lo de dentro y no se abre hasta que lo nuevo se ha dibujado de verdad.
// Antes se abría a tiempo fijo: en una tablet lenta dejaba ver un instante la pantalla a medio cambiar (un parpadeo).
let wipeT = 0, wipeT2 = 0, wipeN = 0;
const frames = (n) => new Promise((res) => {
  let k = n;
  const f = () => { if (--k <= 0) res(); else requestAnimationFrame(f); };
  requestAnimationFrame(f);
  setTimeout(res, 1500);   // con la pestaña en segundo plano no hay fotogramas: no se espera para siempre
});
function wipe(cb) {
  const el = $('wipe');
  clearTimeout(wipeT); clearTimeout(wipeT2);
  if (calm()) { el.className = ''; cb?.(); return; }
  const n = ++wipeN;
  el.className = ''; void el.offsetWidth; el.className = 'on in';
  sfx.whoosh();
  wipeT = setTimeout(async () => {
    try { await cb?.(); } catch (e) { console.error(e); }
    await frames(3);
    if (n !== wipeN) return;
    el.className = 'on out';
    wipeT2 = setTimeout(() => { if (n === wipeN) el.className = ''; }, 640);
  }, 570);
}

// Escenario 3D de la sala: los animales aparecen sobre los pedestales y su nombre va encima, en HTML.
let lobStage = null, lobLay = null;
const lobSeen = new Set();
function ensureLobStage() {
  if (lobStage) return lobStage;
  try { lobStage = new LobbyStage($('lobcv'), (lay) => { lobLay = lay; renderLobTags(); }); } catch (e) { console.error(e); lobStage = null; avisa3d(); }
  return lobStage;
}
// Al salir de la sala se suelta su motor gráfico: cada motor abierto de más le quita memoria al tablero.
// (Un lienzo que ha soltado su motor no puede crear otro: se cambia por uno nuevo para la próxima vez.)
function dropLobStage() {
  if (!lobStage) return;
  try { lobStage.dispose(); } catch { /* */ }
  lobStage = null; lobLay = null;
  const old = $('lobcv');
  if (old) old.replaceWith(old.cloneNode(false));
}
function renderLobTags() {
  const box = $('lobtags'), W = box.clientWidth || 600, H = box.clientHeight || 400;
  const eq = lobEq(), lay = lobLay || [0, 1, 2, 3].map((i) => ({ x: W * (i * 2 + 1) / 8, top: H * 0.5, mid: H * 0.6, w: W / 5 }));
  box.innerHTML = lay.map((l, i) => {
    const p = S.lob[i];
    if (!p) return `<button class="ptag free" data-free style="left:${l.x.toFixed(1)}px;top:${l.mid.toFixed(1)}px" aria-label="Sitio libre: toca para poner un bot"><span class="pn">Libre</span></button>`;
    const off = p.ty === 'remote' && !online.has(p.cid), fresh = !lobSeen.has(p.id);
    return `<div class="ptag${fresh ? ' in' : ''}${l.w < 128 ? ' sm' : ''}${eq ? ` eq${eq[i]}` : ''}" style="left:${l.x.toFixed(1)}px;top:${Math.max(62, l.top).toFixed(1)}px;--c:${esc(p.co)};--w:${Math.round(Math.max(72, l.w))}px">
      <span class="pn"><i></i><b>${esc(p.nm)}</b></span>${titulo(p.ti) ? `<span class="ptt">${esc(titulo(p.ti))}</span>` : ''}
      <span class="pa"><small class="${p.rdy && !off ? 'rdy' : ''}">${p.ty === 'bot' ? 'Bot' : off ? 'Reconectando…' : p.rdy ? '¡Listo!' : 'Móvil'}</small>${p.ty !== 'remote' ? `<button data-ed="${i}" aria-label="Cambiar el animal de ${esc(p.nm)}"><span class="ic">${ICONS.edit}</span></button>` : ''}${p.ty === 'remote' ? `<button class="ech" data-rm="${i}" aria-label="Echar a ${esc(p.nm)}"><span class="ic">${ICONS.x}</span><span>Echar</span></button>` : `<button data-rm="${i}" aria-label="Quitar a ${esc(p.nm)}"><span class="ic">${ICONS.x}</span></button>`}</span></div>`;
  }).join('');
  S.lob.forEach((p) => lobSeen.add(p.id));
  for (const id of [...lobSeen]) if (!S.lob.some((p) => p.id === id)) lobSeen.delete(id);
}
addEventListener('resize', () => { if (S.mode === 'setup') renderLobTags(); });

const LEN_NM = ['Rápida', 'Normal', 'Larga'];
// Quién falta por darle a «¡Listo!» en su móvil. Un móvil desconectado también cuenta: o vuelve, o se le quita con la X. Los bots, no.
const noListos = () => S.lob.filter((p) => p.ty === 'remote' && !(p.rdy && online.has(p.cid)));
const nombres = (l) => l.map((p) => esc(p.nm)).join(', ').replace(/, ([^,]*)$/, ' y $1');
function renderSetup() {
  if (S.mode !== 'setup') { show('setup'); openHostRoom(); lobSeen.clear(); }
  setMusic('sala');
  // Las parejas elegidas valen mientras no se mueva nadie de su sitio
  const ids = S.lob.map((p) => p.id).join(); if (S.op.pa >= 0 && !(S.paK && (ids.startsWith(S.paK) || S.paK.startsWith(ids)))) S.op.pa = -1; S.paK = ids;
  const n = S.lob.length, k = S.goal.k, tg = k === 'tg', eq = S.op.eq, sob = eq && n < 4 ? 4 - n : 0, mt = eq ? metaEq(S.goal) : S.goal;
  const hum = S.lob.filter((p) => p.ty === 'remote'), no = noListos(), off = no.filter((p) => !online.has(p.cid)), all = n >= 2 && hum.length > 0 && !no.length;
  const mgT = MINIGAMES.filter((g) => !g.wip).length, mgOn = mgT - PACK.conPack(S.op).off.length;
  $('goptsub').innerHTML = `${tg ? `Carrera a ${mt.v} monedas` : k === 'vu' ? `${mt.v} vueltas` : k === 'to' ? `Torneo de ${mt.v} minijuegos` : `${mt.v} rondas`}<span class="xb">${eq ? ' · por equipos' : ` · bots ${['fáciles', 'normales', 'difíciles'][S.op.bd]}`}</span>`;
  $('mgsub').textContent = mgOn === mgT ? `Entran los ${mgT}` : `Entran ${mgOn} de ${mgT}`;
  $('bStart').classList.toggle('allr', all);
  if (all && !S.allR) { sfx.good(); toast('¡Estáis todos listos! Toca «¡A jugar!»'); }
  S.allR = all;
  const gh = `<h3>Modalidad</h3><div class="modes">
      <button class="mode${tg ? ' on' : ''}" data-m="tg" aria-pressed="${tg}"><span class="ic">${ICONS.meta}</span><b>Carrera de monedas</b><small>Gana quien llegue antes a la meta</small></button>
      <button class="mode${k === 'rd' ? ' on' : ''}" data-m="rd" aria-pressed="${k === 'rd'}"><span class="ic">${ICONS.rondas}</span><b>Por rondas</b><small>Gana quien tenga más al acabar</small></button>
      <button class="mode${k === 'vu' ? ' on' : ''}" data-m="vu" aria-pressed="${k === 'vu'}"><span class="ic">${ICONS.bandera}</span><b>Por vueltas</b><small>Gana quien las complete antes</small></button>
      <button class="mode${k === 'to' ? ' on' : ''}" data-m="to" aria-pressed="${k === 'to'}"><span class="ic">${ICONS.rk}</span><b>Torneo</b><small>Solo minijuegos, sin tablero</small></button>
    </div><h3>Duración</h3><div class="lens">${GOALS.map((g, i) => { if (g.k !== k) return ''; const v = eq ? metaEq(g).v : g.v; return `<button class="len${g.v === S.goal.v ? ' on' : ''}" data-g="${i}" aria-pressed="${g.v === S.goal.v}"><b>${LEN_NM[i % 3]}</b><span${k === 'to' ? ' class="lg"' : ''}>${tg ? `${v} ${COIN}` : k === 'vu' ? `${v} vueltas` : k === 'to' ? `${v} minijuegos` : `${v} rondas`}</span><small>${durDe(g, n + sob, S.lob.filter((p) => p.ty === 'bot').length + sob)}</small></button>`; }).join('')}</div>`;
  const gb = $('goalBox');
  if (gb.dataset.h !== gh) { gb.dataset.h = gh; gb.innerHTML = gh; }
  $('bStart').disabled = n < 2 || no.length > 0;
  $('bStart').innerHTML = n < 2 ? 'Faltan jugadores (mínimo 2)'
    : off.length ? `${off.length === 1 ? `${nombres(off)} no tiene conexión` : `${off.length} móviles sin conexión`}<span class="sub">Espera a que vuelva${off.length === 1 ? '' : 'n'} o toca la X de su ficha</span>`
      : no.length ? (no.length === 1 ? `Falta ${nombres(no)}<span class="sub">Tiene que tocar «¡Listo!» en su móvil</span>` : `Faltan ${no.length} jugadores<span class="sub">${nombres(no)} tienen que tocar «¡Listo!»</span>`)
        : `¡A jugar!<span class="sub">${sob ? (sob === 1 ? 'Se suma un bot para completar los equipos' : `Se suman ${sob} bots para completar los equipos`) : `${n} de 4 jugadores${hum.length ? ' · todos listos' : ''}`}</span>`;
  $('code').textContent = S.code;
  parSync(n, sob);
  pintaUnirse();
  ensureLobStage()?.set(S.lob);
  renderLobTags();
  pushPresence();
}
// Equipos y parejas: quién va con quién. Con dos personas y sin elegir nada, van juntas contra los bots
function parSync(n, sob) {
  const eq = !!S.op.eq, fijas = eq || S.op.pj === 2, l = sala4(), nm = (id) => l.find((p) => p.id === id).nm, box = $('parQ'), vistas = new Set();
  $('parM').hidden = eq; $('parMs').textContent = ['Se sortean en cada minijuego', 'Cada vez con alguien distinto', 'Siempre las mismas'][S.op.pj];
  const ya = JSON.stringify(parejas(l, S.op.pa));
  const bots = fijas && (eq || n > 3) ? [0, 1, 2].map((i) => {
    const q = parejas(l, i), tx = q.map((t) => t.map(nm).sort().join('|')), ky = [...tx].sort().join('/'); if (vistas.has(ky)) return ''; vistas.add(ky);
    const on = ky === parejas(l, S.op.pa).map((t) => t.map(nm).sort().join('|')).sort().join('/');
    return `<button class="par${on ? ' on' : ''}" data-pa="${i}" aria-pressed="${on}">${q.map((t, j) => `<span><i style="--t:${EQC[j]}"></i><b>${nm(t[0]) === 'un bot' && nm(t[1]) === 'un bot' ? 'Dos bots' : `${esc(nm(t[0]))} y ${esc(nm(t[1]))}`}</b></span>`).join('')}</button>`;
  }).join('') : '';
  const h = !fijas || !ya ? '' : `${bots ? `<div class="pars">${bots}</div>` : '<p class="muted">Cuando seáis cuatro, aquí se elige quién va con quién.</p>'}${eq && sob ? `<p class="muted">${sob === 1 ? 'Al empezar se suma un bot.' : `Al empezar se suman ${sob} bots.`}</p>` : ''}`;
  if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
}
$('lobtags').onclick = (e) => {
  if (e.target.closest('[data-free]')) { addBot(); return; }
  const ed = e.target.closest('[data-ed]'), rm = e.target.closest('[data-rm]');
  if (ed) {
    const p = S.lob[+ed.dataset.ed];
    sfx.open();
    openEditor(p, 'Editar jugador', (np) => { Object.assign(p, np); renderSetup(); });
  } else if (rm) {
    const p = S.lob[+rm.dataset.rm];
    if (p?.ty === 'remote') { echar(p); return; }
    S.lob.splice(+rm.dataset.rm, 1); sfx.leave(); renderSetup();
  }
};
// Echar a alguien, en la sala o en el entrenamiento. La primera vez puede volver a entrar con el código (por si ha sido sin querer); la segunda ya no
const echados = new Map();   // móvil → { jn: la vez que entró, n: las veces que se le ha echado de esta sala }
const estaFuera = (c, jn) => { const e = echados.get(c); return !!e && (e.n > 1 || e.jn === (jn || 1)); };
function echar(p) {
  sfx.open(); S.ech = p.cid;
  $('echt').textContent = `¿Echar a ${p.nm}?`;
  $('echx').textContent = echados.has(p.cid) ? 'Esta vez ya no podrá volver a entrar en esta sala.' : 'Si ha sido sin querer, podrá volver a entrar con el código.';
  $('echar').classList.add('on');
}
$('echNo').onclick = () => { sfx.close(); $('echar').classList.remove('on'); };
$('echSi').onclick = () => {
  $('echar').classList.remove('on');
  const i = S.lob.findIndex((p) => p.ty === 'remote' && p.cid === S.ech); if (i < 0) return;
  const p = S.lob.splice(i, 1)[0];
  echados.set(p.cid, { jn: p.jn || 1, n: (echados.get(p.cid)?.n || 0) + 1 });
  sfx.leave(); if (S.mode === 'train') { TR.pinta(); pushPresence(); } else renderSetup();
};
$('goalBox').onclick = (e) => {
  const m = e.target.closest('[data-m]'), b = e.target.closest('[data-g]');
  if (m) { const i = Math.max(0, GOALS.indexOf(S.goal)) % 3; S.goal = GOALS[({ rd: 3, vu: 6, to: 9 }[m.dataset.m] || 0) + i] || GOALS[1]; }
  else if (b) S.goal = GOALS[+b.dataset.g] || GOALS[1];
  else return;
  store.set('pa.goal', S.goal);
  sfx.toggle(true); renderSetup();
};
// Opciones de la partida: dificultad y ritmo de los bots, guía de los minijuegos, sorpresas y qué minijuegos entran. Se recuerdan para la próxima.
function setOp(o) { S.op = cleanOpts({ ...S.op, ...o }); store.set('pa.op', S.op); renderSetup(); goptSync(); }
function goptSync() {
  const n = S.lob.length, bots = S.lob.filter((p) => p.ty === 'bot').length;
  $('gopt').querySelectorAll('[data-op]').forEach((b) => b.setAttribute('aria-checked', String(!!S.op[b.dataset.op])));
  $('gopt').querySelectorAll('[data-bd]').forEach((b) => b.classList.toggle('on', +b.dataset.bd === S.op.bd));
  $('gopt').querySelectorAll('[data-pj]').forEach((b) => b.classList.toggle('on', +b.dataset.pj === S.op.pj));
  $('botn').textContent = bots; $('botm').disabled = !bots; $('botp').disabled = n >= 4;
}
$('bGopt').onclick = () => { sfx.open(); goptSync(); $('gopt').classList.add('on'); };
$('goptX').onclick = () => { sfx.close(); $('gopt').classList.remove('on'); };
$('gopt').onclick = (e) => {
  if (e.target === $('gopt')) { sfx.close(); $('gopt').classList.remove('on'); return; }
  const o = e.target.closest('[data-op]'), d = e.target.closest('[data-bd]'), j = e.target.closest('[data-pj]'), q = e.target.closest('[data-pa]');
  if (o) { const v = S.op[o.dataset.op] ? 0 : 1; sfx.toggle(!!v); setOp({ [o.dataset.op]: v }); }
  else if (d) { sfx.toggle(true); setOp({ bd: +d.dataset.bd }); }
  else if (j) { sfx.toggle(true); setOp({ pj: +j.dataset.pj }); }
  else if (q) { sfx.toggle(true); setOp({ pa: +q.dataset.pa }); }
};
$('botp').onclick = () => { addBot(); goptSync(); };
$('botm').onclick = () => {
  const i = S.lob.map((p) => p.ty).lastIndexOf('bot');
  if (i < 0) return;
  S.lob.splice(i, 1); sfx.leave(); renderSetup(); goptSync();
};
// Minijuegos: una ficha por cada uno, con su imagen y de qué va. Las fichas se crean una vez y luego solo cambian de estado.
const MD_TX = (md) => md.map((m, i) => { const x = { todos: 'Todos contra todos', '1v1': '1 contra 1', '2v2': '2 contra 2', '1vN': 'Uno contra todos', jefe: 'Todos contra el cangrejo' }[m]; return i ? x.toLowerCase() : x; }).join(', ').replace(/, ([^,]*)$/, ' y $1');
function mgsSync() {
  const l = MINIGAMES.filter((g) => !g.wip), cer = PACK.cerrados(), on = l.length - new Set([...S.op.off, ...cer]).size, box = $('goptmg'), eq = S.op.eq, n = eq ? 4 : S.lob.length, va = (m) => modoCabe(m, n) && !(eq && m === '1vN');   // n: cuántos sois ya
  if (!box.childElementCount) box.innerHTML = l.map((g) => `<button class="mgc" data-mgid="${g.id}"><img src="./img/mini/${g.id}.png" alt="" width="320" height="200"><b>${esc(g.nm)}</b><small>${esc(g.br)}</small><span class="mgmd">${g.md.map((m) => `<em class="m${m}" data-m="${m}"></em>`).join('')}</span><i></i></button>`).join('');
  // Los modos cambian con cuántos sois: con tres, 1 contra 2 y nada de parejas; con dos, siempre 1 contra 1
  box.querySelectorAll('[data-m]').forEach((e) => { e.textContent = modoNm(e.dataset.m, n); e.classList.toggle('no', n > 1 && !va(e.dataset.m)); });
  $('mgsN').hidden = !eq && (n < 2 || n > 3); $('mgsN').textContent = eq ? 'Por equipos: la ruleta elige entre 2 contra 2 y todos contra todos.' : n === 2 ? 'Sois 2: siempre es 1 contra 1, sin ruleta.' : 'Sois 3: la ruleta elige entre todos contra todos y 1 contra 2.';
  box.querySelectorAll('[data-mgid]').forEach((b) => { const y = !S.op.off.includes(b.dataset.mgid); b.classList.toggle('on', y); b.classList.toggle('cer', cer.includes(b.dataset.mgid)); b.classList.toggle('nop', n > 1 && !l.find((g) => g.id === b.dataset.mgid).md.some(va)); b.setAttribute('aria-pressed', y); });
  $('goptn').textContent = `${on} de ${l.length} activados`;
  $('mgsAll').disabled = !S.op.off.length; $('mgsP').hidden = !cer.length;
}
$('bMgs').onclick = () => { sfx.open(); mgsSync(); $('mgs').classList.add('on'); };
$('mgsX').onclick = () => { sfx.close(); $('mgs').classList.remove('on'); };
$('mgsAll').onclick = () => { sfx.good(); setOp({ off: [] }); mgsSync(); };
$('mgs').onclick = (e) => {
  if (e.target === $('mgs')) { sfx.close(); $('mgs').classList.remove('on'); return; }
  const g = e.target.closest('[data-mgid]');
  if (!g) return;
  if (g.classList.contains('cer')) { sfx.open(); PACK.abre(); return; }
  const id = g.dataset.mgid, off = S.op.off.includes(id) ? S.op.off.filter((x) => x !== id) : [...S.op.off, id];
  const fuera = new Set([...off, ...PACK.cerrados()]), n = S.lob.length > 1 && !S.op.eq ? S.lob.length : 4;
  if (off.length > S.op.off.length && MINIGAMES.filter((x) => !x.wip && !fuera.has(x.id) && cabe(S.op.eq ? { md: x.md.filter((q) => q !== '1vN') } : x, n)).length < 3) { sfx.error(); toast('Tienen que quedar al menos 3 minijuegos'); return; }
  sfx.toggle(off.length < S.op.off.length); setOp({ off }); mgsSync();
};
$('bBack').onclick = () => { sfx.close(); leaveHostRoom(); S.code = ''; renderHome(true); };
$('bStart').onclick = () => {
  apuntaGente();
  if (S.lob.length < 2 || noListos().length || $('bStart').dataset.go) return;
  $('bStart').dataset.go = 1;
  sfx.start();
  wipe(() => {
    delete $('bStart').dataset.go; $('toast').classList.remove('on');
    if (S.op.eq) while (S.lob.length < 4) nuevoBot().rel = 1;
    S.st = newGame(S.lob.map((p) => ({ ...p })), S.goal, PACK.conPack(S.op, S.lob.length)); S.rel = S.lob.filter((p) => p.rel).map((p) => p.id);
    S.st.hace = jugados(); ponSabidos(S.st);
    lastA.clear();
    startGameView();
  });
};

// Al tener el pack (o dejar de tenerlo) cambia qué minijuegos entran
const prestan = new Set();   // móviles que ya le han prestado el suyo a esta pantalla
PACK.monta({ esc, sfx, toast });
PACK.alMover((si) => { if (S.mode === 'setup') { renderSetup(); if (si) { sfx.good(); toast('Hay pack: entran todos los minijuegos y no hay anuncios'); } } if ($('mgs').classList.contains('on')) mgsSync(); TR.candados(); });
$('bPack').onclick = $('mgsP').onclick = () => { sfx.open(); PACK.abre(); };

// ---------- Sala de la tablet ----------
const hostWanted = () => (S.mode === 'setup' || S.mode === 'game' || S.mode === 'train') && !!S.code;
let hostJoin = 0, hostRetryT = 0, hostTries = 0, hostBusy = 0, hostOcup = 0;   // hostBusy: hay una entrada a la sala en marcha · hostOcup: códigos que ya eran de otra sala
function setHostStatus(kind, txt) {
  for (const el of [$('hstatus'), $('trst')]) { el.className = 'status ' + kind; el.querySelector('span').textContent = txt; }
}
async function openHostRoom() {
  if (hostRoom && hostRoom.name === roomName(S.code)) return;
  leaveHostRoom();
  const code = S.code, my = ++hostJoin;
  const stale = () => my !== hostJoin || S.code !== code || !hostWanted();
  setHostStatus('', 'Conectando la sala…');
  hostBusy = my;
  let r;
  try {
    const ns = await roomNs();
    if (stale()) return;
    if (!ns) { setHostStatus('bad', NO_ROOM_H); return; }
    try { r = await ns.join(roomName(code), 'h'); } catch (e) {
      if (stale()) return;
      // Ese código lo tiene ya otra sala: se coge otro
      if (e && e.code === 'ocupado' && hostOcup++ < 5) { hostBusy = 0; S.code = nuevoCod(); if (S.mode === 'setup') renderSetup(); else if (S.mode === 'train') TR.pinta(); openHostRoom(); return; }
      retryHost(e); return;
    }
  } finally { if (hostBusy === my) hostBusy = 0; }
  if (stale()) { r.leave().catch(() => {}); return; }
  hostRoom = r; hostTries = hostOcup = 0; presLast = {};
  VIA.sin = 0; r.onVias?.(() => { if (hostRoom === r) miraVia(); }); miraVia(); daNota(gente());
  if (S.mode !== 'train') PACK.prepara();
  const lost = (e) => { if (hostRoom !== r) return; hostRoom = null; online = new Set(); retryHost(e); renderHud(); };
  r.onConnection((c) => estadoSala(c), lost);
  r.onPeers((ch) => onHostPeers(ch.peers), lost);
  // Vía rápida: las pulsaciones y el ping llegan además como avisos sueltos, que no esperan al siguiente fotograma.
  if (typeof r.on === 'function') {
    r.on('mi', (m) => {
      const d = m && m.data;
      if (hostRoom !== r || !d || typeof d !== 'object' || typeof d.c !== 'string' || !online.has(d.c) || !esSuyo(m, d.c)) return;
      try {
        if (d.m) hostMi(d.c, d.m);
        if (S.mode === 'setup' && d.re) { lobRe(d.c, d.re); return; }
        if (S.mode !== 'game' || !S.st) return;
        if (d.a && hostAct(d.c, d.a)) onState();
        if (d.re) hostRe(d.c, d.re);
        if (typeof d.sk === 'number') hostSkip(d.c, d.sk);
      } catch (e) { console.warn(e); }
    }, () => {});
    r.on('pg', (m) => {
      const d = m && m.data;
      if (hostRoom !== r || !d || typeof d !== 'object' || typeof d.c !== 'string' || typeof d.n !== 'number' || !/^[a-z0-9]{8,16}$/.test(d.c) || !esSuyo(m, d.c)) return;
      const h = Math.round(nowReal()), was = pgSeen.get(d.c);
      if (!was || was[0] !== d.n) pgSeen.set(d.c, [d.n, h]);
      r.emit('pe', { c: d.c, n: d.n, h }).catch(() => {});
    }, () => {});
  }
  pushPresence();
  renderHud();
}
// Una jugada de minijuego que llega de un móvil, por cualquiera de las dos vías. Cada una trae su número de orden (sq):
// la repetida y la que llega vieja, detrás de otra más nueva, no cuentan. (Repetida, menos aún: si el minijuego contesta
// a la jugada, la respuesta la volvía a traer, y con varios móviles la pantalla se quedaba dando vueltas sin atender a nadie.)
const miSeen = new Map(), miUlt = new Map();
function hostMi(pc, mi) {
  if (!S.st || S.st.ph !== 'mg' || !mi || typeof mi !== 'object' || mi.g !== S.st.mg.n) return;
  if (typeof mi.sq === 'number') {
    if (mi.sq <= (miSeen.get(pc) || 0)) return;
    miSeen.set(pc, mi.sq);
  }
  miUlt.set(pc, { mi, mg: S.st.mg });
  // Mientras un bot ocupa su sitio (hasta que acaba la cuenta atrás de la vuelta), lo que mande su móvil no cuenta
  const p = MG && (mgPl || []).find((q) => q.cid === pc);
  if (p && !p.bot) MG.input(p.id, mi);
}
// Lo último de un móvil que llegó antes de que el minijuego estuviera montado, o cuando aún jugaba el bot: se entrega ahora.
// Sin esto se perdía el primer aviso, el minijuego empezaba a contar en la primera pulsación y esa no hacía nada.
function daUlt(p) {
  const u = p.cid && !p.bot && miUlt.get(p.cid);
  if (u && MG && u.mg === S.st.mg) MG.input(p.id, u.mi);
}
// Lo mismo para una elección del tablero (tirar, camino, tienda…), una reacción y el «Saltar» de la guía
function hostAct(pc, a) {
  if (S.pause || !a || typeof a !== 'object' || typeof a.n !== 'number') return false;
  const last = lastA.get(pc);
  if (last === a.n || (last > a.n && last - a.n < 10000)) return false;   // repetida, o una copia vieja que llega detrás
  lastA.set(pc, a.n);
  const p = S.st.pl.find((q) => q.cid === pc);
  if (!p || (typeof a.v !== 'string' && typeof a.v !== 'number')) return false;
  const ap = /^(ap|mi)(\d+)$/.exec(String(a.pid));   // quien mira un Reto dice quién va a ganar (ap) y cada cual elige su misión (mi)
  if (!act(S.st, p.id, !ap ? { v: a.v, pid: a.pid } : ap[1] === 'ap' ? { k: 'apu', n: Number(ap[2]), v: a.v } : { k: 'mis', i: Number(ap[2]), v: a.v })) return false;
  sfx.tap();
  return true;
}
// Saludos y bailes desde el móvil mientras se espera en la sala: los hace su animal en el pedestal
function lobRe(pc, re) {
  const rn = re && typeof re.n === 'number' ? re.n : 0, rpc = 're:' + pc;
  if (!rn || lastA.get(rpc) >= rn) return;
  const first = !lastA.has(rpc);
  lastA.set(rpc, rn);
  if (first && Date.now() - rn > 5000) return;   // reacción vieja que venía de antes
  const i = S.lob.findIndex((q) => q.cid === pc);
  if (i >= 0 && EMOTES.some((x) => x.k === re.e)) { lobStage?.emote(i, re.e); sfx.react(); }
}
function hostRe(pc, re) {
  // La primera vez que vemos a un móvil solo se apunta, para no repetir una reacción vieja
  const rn = re && typeof re.n === 'number' ? re.n : 0, rpc = 're:' + pc;
  if (!lastA.has(rpc)) { lastA.set(rpc, rn); return; }
  if (!rn || lastA.get(rpc) >= rn) return;
  lastA.set(rpc, rn);
  const p = S.st.pl.find((q) => q.cid === pc);
  if (!p || !gestoOk(re)) return;
  // En un minijuego los gestos son de quien está en el palco (eliminado)
  if (S.st.ph === 'mg') { if (MG?.gesto(p.id, re)) sfx.react(); return; }
  showReact(p.id, re);
}
// «Saltar» en la guía de un minijuego: cuando lo han pulsado todos los que juegan con su móvil, empieza ya
const GM = { n: 0, si: new Set(), t0: 0 };
// En un Reto, quien mira tiene al menos cuatro segundos para decir quién va a ganar, aunque los dos que juegan salten la explicación
const faltaApuesta = (mg) => mg.mode === 'reto' && S.st.pl.some((p) => p.ty === 'remote' && online.has(p.cid) && !mg.tm.flat().includes(p.id) && !mg.ap?.[p.id]);
// ¿Hay alguien con su móvil mirando este Reto? (puede decir quién va a ganar)
const miran = (st) => st.mg?.mode === 'reto' && st.pl.some((p) => p.ty === 'remote' && online.has(p.cid) && !st.mg.tm.flat().includes(p.id));
const conMovil = (mg) => mg.tm.flat().map((id) => byId(S.st, id)).filter((p) => p && p.ty === 'remote' && online.has(p.cid));
function hostSkip(pc, n) {
  const st = S.st;
  if (!st || st.ph !== 'mgintro' || !st.mg?.gu || n !== st.mg.n || S.pause) return;
  if (GM.n !== n) { GM.n = n; GM.si.clear(); }
  const l = conMovil(st.mg), p = l.find((q) => q.cid === pc);
  if (!p || GM.si.has(p.id)) return;
  GM.si.add(p.id); sfx.tick?.();
  const v = l.filter((q) => GM.si.has(q.id)).length;
  st.mg.sk = [v, l.length];
  if (v >= l.length) { st.until = faltaApuesta(st.mg) ? Math.max(Date.now(), Math.min(st.until, GM.t0 + 4000)) : Date.now(); if (st.until > Date.now()) onState(); } else if (st.tr) pushPresence(); else onState();
  guiaCuenta(st.mg);
}
const guiaCuenta = (mg) => { const b = $('mggu').querySelector('.gmb button'); if (b) b.textContent = Array.isArray(mg.sk) ? `Saltar ${mg.sk[0]}/${mg.sk[1]}` : 'Saltar'; };
$('mggu').addEventListener('click', (e) => { if (!e.target.closest('button') || S.pause || S.st?.ph !== 'mgintro') return; sfx.go(); S.st.until = Date.now(); });
function retryHost(e) {
  clearTimeout(hostRetryT);
  if (e && TERMINAL.includes(e.code)) { setHostStatus('bad', NO_ROOM_H); return; }
  if (e && e.code === 'sinapp') { setHostStatus('bad', 'Para alojar una sala sin internet hace falta la app'); return; }
  hostTries++;
  if (e && e.code === 'muchos') setHostStatus('bad', 'Has abierto muchas salas seguidas. Espera un rato y se abrirá sola'); else if (ownNet() && hostTries > 1) setHostStatus('bad', 'Sin conexión: comprueba el internet de esta pantalla'); else setHostStatus('', 'Reconectando la sala…');
  hostRetryT = setTimeout(() => { if (hostWanted()) openHostRoom(); }, Math.min(10000, 2000 * hostTries));
}
function leaveHostRoom() {
  clearTimeout(hostRetryT);
  hostJoin++;
  if (hostRoom) { hostRoom.leave().catch(() => {}); hostRoom = null; }
  online = new Set();
}

// Los minijuegos que ya ha jugado cada móvil (lo cuenta él): si los conocen todos los que van a jugar, la explicación es la corta
const SAB = new Map();
function ponSabidos(st) { if (st) st.sb = Object.fromEntries(st.pl.filter((p) => p.cid && SAB.has(p.cid)).map((p) => [p.id, SAB.get(p.cid)])); }
// Los últimos minijuegos jugados en este aparato, del más reciente al más antiguo: en la partida siguiente salen antes otros
const jugados = () => { const l = store.get('pa.mgr'); return Array.isArray(l) ? l.filter((x) => typeof x === 'string').slice(0, 40) : []; };
const anotaJugado = (id) => store.set('pa.mgr', [id, ...jugados().filter((x) => x !== id)].slice(0, 40));

// Quién ha jugado en esta pantalla: sin internet, en un móvil sin la app no hay cuentas ni nada guardado, y se elige quién es de esta lista
const gente = () => { const l = store.get('pa.gente'); return Array.isArray(l) ? l.filter((x) => x && typeof x === 'object').slice(0, 12) : []; };
function apuntaGente() {
  const l = S.lob.filter((p) => p.ty === 'remote' && p.cid).map((p) => ({ nm: p.nm, ...lleva({ ...p, co: p.cl || p.co }), c: p.cid }));
  if (l.length) store.set('pa.gente', [...l, ...gente().filter((x) => !l.some((y) => y.c === x.c || y.nm === x.nm))].slice(0, 12));
}

const pgSeen = new Map();   // móvil → [su última marca de ping, hora de la tablet al recibirla]
// Qué aparato es cada jugador. Mientras siga conectado, otro aparato no puede decir que es él (fuera de Claude, cada uno
// tiene su identidad y el final de su nombre en la sala es una cifra que cambia al volver a entrar).
const aparatoDe = new Map(), aparato = (peer) => String(peer || '').slice(0, -1);
const esSuyo = (m, c) => !ownNet() || !aparatoDe.has(c) || aparatoDe.get(c) === aparato(m.peer);
function onHostPeers(peers) {
  let all = peers.filter((p) => !p.sameTab && p.presence && p.presence.r === 'c'
    && typeof p.presence.cid === 'string' && /^[a-z0-9]{8,16}$/.test(p.presence.cid));
  if (ownNet()) {
    const hay = new Set(all.map((p) => aparato(p.peer)));
    for (const [c, a] of aparatoDe) if (!hay.has(a)) aparatoDe.delete(c);
    for (const p of all) if (!aparatoDe.has(p.presence.cid)) aparatoDe.set(p.presence.cid, aparato(p.peer));
    all = all.filter((p) => aparatoDe.get(p.presence.cid) === aparato(p.peer));
  }
  const ctrls = all.filter((p) => !p.presence.bye);
  { const v = ctrls.some((c) => c.presence.sy); if (v !== !!S.sy) { S.sy = v; simSala(); } }
  const was = online;
  online = new Set(ctrls.map((p) => p.presence.cid));
  for (const c of was) if (!online.has(c)) offAt.set(c, Date.now());
  for (const c of online) { offAt.delete(c); byeC.delete(c); }
  // Quien pulsa «Salir» en su móvil se despide: no se le espera, un bot sigue por él desde ya (y puede volver con el mismo código)
  for (const p of all) if (p.presence.bye && !online.has(p.presence.cid) && !byeC.has(p.presence.cid)) {
    byeC.add(p.presence.cid);
    const q = S.mode === 'game' && S.st && !S.st.tr && S.st.ph !== 'over' && S.st.pl.find((x) => x.cid === p.presence.cid);
    if (q) { toast(`${q.nm} se ha salido: sigue un bot en su sitio`); sfx.leave(); }
  }
  let sabe = false;
  for (const c of ctrls) { const { cid: id, sab } = c.presence; if (typeof sab !== 'string' || sab.length > 1500 || (SAB.get(id) || []).join() === sab) continue; SAB.set(id, sab.split(',')); sabe = true; }
  if (sabe) ponSabidos(S.st);
  // Eco del ping: cada móvil manda una marca y la tablet se la devuelve; así mide la ida y vuelta.
  // Junto a la marca va la hora de la tablet en ese instante: con las dos, el móvil pone su reloj en hora con el de la tablet.
  const pe = {};
  for (const c of ctrls) if (typeof c.presence.pg === 'number') {
    const id = c.presence.cid, was = pgSeen.get(id);
    if (!was || was[0] !== c.presence.pg) pgSeen.set(id, [c.presence.pg, Math.round(nowReal())]);
    pe[id] = pgSeen.get(id);
  }
  for (const id of pgSeen.keys()) if (!pe[id]) pgSeen.delete(id);
  const peT = JSON.stringify(pe);
  if (peT !== S.peT) { S.peT = peT; S.pe = pe; pushPresence(); }
  if (S.mode === 'setup' || S.mode === 'train') {
    let ch = false;
    // Un móvil que pulsa «Salir» se despide antes de irse; uno que solo pierde la conexión se queda en la lista.
    for (const c of all) if (c.presence.bye) {
      const i = S.lob.findIndex((p) => p.cid === c.presence.cid);
      if (i >= 0) { S.lob.splice(i, 1); ch = true; }
    }
    // La ropa sale tal como la ha editado cada uno (cl), le toque el color que le toque. El color propio (co: nombre,
    // peana y marcadores) no se puede repetir ni parecerse: si el elegido lo lleva un bot, el bot cambia de color; si lo lleva
    // otra persona, quien llega después recibe otro color propio pero conserva su ropa.
    const ownColor = (prof, ex) => {
      const clash = S.lob.find((p) => p !== ex && parecido(p.co, prof.cl));
      if (!clash) return prof.cl;
      const free = (me) => COLORS.find((x) => !parecido(x, prof.cl) && !S.lob.some((p) => p !== me && parecido(p.co, x)));
      if (clash.ty !== 'remote' && free(clash)) { clash.co = free(clash); ch = true; return prof.cl; }
      return ex ? ex.co : free(null) || prof.cl;
    };
    for (const c of ctrls) {
      const pc = c.presence.cid, jn = Number(c.presence.jn) || 0;
      const prof = cleanProfile(c.presence.prof);
      prof.cl = prof.co;
      const ex = S.lob.find((p) => p.cid === pc);
      if (c.presence.re) lobRe(pc, c.presence.re);
      if (c.presence.pk && !prestan.has(pc + c.presence.jn)) { prestan.add(pc + c.presence.jn); if (!PACK.tiene()) PACK.pregunta(); }
      if (ex) {
        ex.jn = jn;
        const rd = !!c.presence.rdy;
        if (!!ex.rdy !== rd) { ex.rdy = rd; ch = true; if (rd) { sfx.kready(); lobStage?.emote(S.lob.indexOf(ex), 'salto'); } }
        prof.co = ownColor(prof, ex);
        if (['nm', 'an', 'co', 'cl', 'h', 'e', 'n', 'ro', 'au', 'ma', 'ba', 'po', 'ti'].some((k) => ex[k] !== prof[k])) { for (const k of ['ro', 'au', 'ma', 'ba', 'po', 'ti']) delete ex[k]; Object.assign(ex, prof); ch = true; }
      } else if (S.lob.length < 4 && c.presence.j === S.code && !estaFuera(pc, jn)) {
        prof.co = ownColor(prof, null);
        S.lob.push({ ...prof, id: 'm' + pc, ty: 'remote', cid: pc, jn });
        if (S.mode !== 'train' || TR.lejos()) toast(`${prof.nm} se ha unido desde su móvil`);   // (en el entrenamiento ya se ve su nombre, si se está arriba)
        sfx.join();
        ch = true;
      }
    }
    if (ch || was.size !== online.size || [...online].some((x) => !was.has(x))) { if (S.mode === 'train') { TR.pinta(); pushPresence(); } else renderSetup(); }
    return;
  }
  if (S.mode === 'game' && S.st) {
    let ch = false;
    for (const c of ctrls) hostRe(c.presence.cid, c.presence.re);
    // Jugadas de los minijuegos (el propio minijuego descarta las repetidas)
    for (const c of ctrls) hostMi(c.presence.cid, c.presence.mi);
    // «Saltar» de la guía: cada móvil avisa con el número del minijuego
    for (const c of ctrls) hostSkip(c.presence.cid, c.presence.sk);
    for (const c of ctrls) if (hostAct(c.presence.cid, c.presence.a)) ch = true;
    if (ch) onState(); else renderHud();
  }
}

let presLast = {};
let reactN = 0, reactAt = 0;
function showReact(pid, re) {
  if (Date.now() - reactAt < 350) return;
  reactAt = Date.now();
  const out = { n: ++reactN, p: pid };
  if (EMOTES.some((x) => x.k === re.e)) { board?.emote(pid, re.e); out.e = re.e; }
  else if (Number.isInteger(re.f) && PHRASES[re.f]) { board?.react(pid, '', PHRASES[re.f]); out.f = re.f; }
  else { board?.react(pid, REACTS[re.i]); out.i = re.i; }
  sfx.react();
  S.re = out;
  pushPresence();
}

// Vía rápida de la tablet a los móviles. La presencia viaja siempre entera (partida incluida) y agrupada, unas 30 veces por
// segundo: mandando por ahí cada cambio de un minijuego, los envíos hacen cola y todo llega tarde. Ahora lo que corre prisa
// (el estado del minijuego y cada cambio de la partida) sale como aviso suelto y pequeño, y la presencia queda de copia segura.
const HF = { ok: true, win: [], q: 0, at: 0, t: 0, ph: '', mk: null, mkAt: 0 };
const stamp = () => (HF.q = Math.max(HF.q + 1, Date.now()));   // número de orden: el móvil se queda siempre con lo más nuevo
// Avisos por segundo: la sala de Claude admite unos 40 entre todo y por la base de datos cuestan; si todos están enlazados en
// directo, no hay por qué apretar (con cuatro móviles pulsando a la vez se llegaba al tope y los mandos respondían tarde).
const cupo = (r) => (r && typeof r.directa === 'function' && r.directa() ? 70 : 24);
function hostEmit(data) {
  if (!HF.ok || !hostRoom || typeof hostRoom.emit !== 'function') return false;
  const now = performance.now();
  HF.win = HF.win.filter((t) => now - t < 1000);
  if (HF.win.length >= cupo(hostRoom)) return false;
  HF.win.push(now);
  hostRoom.emit('pe', data).catch((e) => { if (e && e.code === 'not_permitted') HF.ok = false; });
  return true;
}
function pushLive(l) {
  const bk = backList();
  S.mgl = { ...l, zq: stamp() };
  if (bk) S.mgl.bk = bk; else delete S.mgl.bk;
  const now = performance.now(), { mk, ...sinMk } = S.mgl, igual = mk && HF.mk === mk && now - HF.mkAt < 1000, sent = hostEmit({ l: igual ? sinMk : S.mgl });   // el marcador solo viaja cuando cambia, o cada segundo
  if (sent && !igual) { HF.mk = mk; HF.mkAt = now; }
  clearTimeout(HF.t);
  // La copia segura: al momento si el aviso no ha podido salir o cambia la fase, y si no, unas 3 veces por segundo
  if (!sent || l.ph !== HF.ph || now - HF.at >= 330) { HF.ph = l.ph; HF.at = now; pushPresence(); }
  else HF.t = setTimeout(() => { HF.at = performance.now(); pushPresence(); }, 330 - (now - HF.at));
  TR.live();
}

// Lo de las misiones solo viaja si hay cuentas
function paraMoviles(st) { const s = publicState(st); if (!hayCuentas()) delete s.cu; return s; }
const rd = () => (VIA.ip[0] ? sitioCorto(VIA.ip[0], VIA.p) : null);   // dónde está esta pantalla en la red de casa: si se va internet, los móviles con la app siguen por ahí
// Los símbolos salen si los tiene puestos esta pantalla o cualquier móvil de la sala; en el móvil, si son suyos o lo dice la pantalla
const simSala = () => { ponSimbolos(getAudio().simOn || S.sy); pushPresence(); }, simMovil = () => ponSimbolos(getAudio().simOn || (C.joined && C.host?.sy));
ponSimbolos(getAudio().simOn);
function pushPresence() {
  dirSay();
  if (!hostRoom) return;
  const pres = S.mode === 'game' && S.st
    ? { r: 'h', code: S.code, s: paraMoviles(S.st), lob: null, no: null, re: S.re || null, sy: SIM.on ? 1 : 0, mgl: S.st.ph === 'mg' ? S.mgl || null : null, pe: S.pe || null, pz: S.pause ? 1 : 0, pau: S.pau, tr: S.st.tr ? 1 : 0, rd: rd() }
    : { r: 'h', code: S.code, s: null, lob: S.lob.map((p) => ({ nm: p.nm, ...lleva(p), cid: p.cid || null, b: p.ty === 'bot' ? 1 : 0, rd: p.rdy ? 1 : 0 })), gl: S.goal, eq: lobEq(), sy: SIM.on ? 1 : 0,
      no: [...echados].map(([c, e]) => [c, e.jn, e.n]).slice(-8), re: null, mgl: null, pe: S.pe || null, pau: S.pau, tr: S.mode === 'train' ? 1 : 0, rd: rd() };
  // Se manda al momento (sin esperas) y solo lo que ha cambiado desde el último envío.
  const patch = {};
  let n = 0;
  for (const k in pres) {
    const t = JSON.stringify(pres[k]);
    if (presLast[k] !== t) { presLast[k] = t; patch[k] = pres[k]; n++; }
  }
  if (!n) return;
  if ('s' in patch) {
    patch.zs = stamp();
    if (patch.s && presLast.s.length < 3300) hostEmit({ s: patch.s, zs: patch.zs });
  }
  hostRoom.presence(patch).catch((e) => { presLast = {}; console.warn('presence', e); });
}

// ======================================================================
// Partida en la tablet
// ======================================================================
const seen = { msg: 0, dice: 0, toast: 0, roul: 0, car: 0, pr: 0, mg: 0, rk: 0, pos: -1, cur: '' };

function startGameView() {
  show('game');
  const st = S.st;
  viewAt = Date.now(); PACK.empieza();
  setTimeout(() => { if (S.mode === 'game') CARRU.trae(MINIGAMES.filter((m) => !st.op?.off?.includes(m.id)).map((m) => m.id)); }, 6000);   // las fotos del carrusel, con tiempo
  Object.assign(seen, { tn: 0, du: 0, cat: 0, md: st.md?.n || 0, msg: 0, dice: st.dice?.n || 0, toast: st.toast?.n || 0, roul: st.ph === 'roul' ? 0 : st.roul?.n || 0, car: st.ph === 'carru' ? 0 : st.car?.n || 0, pr: 0, mg: 0, rk: 0, aw: '', pos: -1, cur: '' });
  const b = ensureBoard();
  if (b) { b.st = null; b.prev = null; b.onJump = () => sfx.boing(); b.onFx = (n, k) => (n === 'coin1' ? sfx.coin(1) : sfx[FX_SND[n] || n]?.(k)); }
  clearInterval(loopId);
  loopId = setInterval(hostLoop, 100);
  onState();
}

function hostLoop() {
  const st = S.st;
  loroOye(S.mode === 'game' ? st : null, !!S.pause || document.body.classList.contains('cine') || !!document.querySelector('.over.on'));
  if (!st || S.mode !== 'game' || S.pause) return;
  if (st.ph === 'round' && Date.now() >= st.until && PACK.toca()) return pausaAnuncio();
  let ch = tick(st);
  if (st.ph === 'ask' && st.pr) {
    const p = byId(st, st.pr.p);
    // Los bots, y quien no tiene el móvil conectado, juegan solos
    if (p && (p.ty === 'bot' || absent(p)) && Date.now() >= st.botAt) {
      const a = botAct(st);
      if (a && act(st, p.id, a)) ch = true;
    }
  }
  if (st.ph === 'mg' && mgRunning !== st.mg.n) runMinigame();
  mgSeats();
  if (ch) onState();
}

// Pausa: el juego se queda quieto donde está, también en mitad de un minijuego (ahí se para su reloj: reloj.js). Al reanudar hay una
// cuenta atrás de 3 segundos, a la vez en la tablet y en los móviles. S.pau es lo que se les cuenta a ellos:
// a: a qué hora de la tablet se paró (0: no hay pausa) · r: a qué hora sigue (0: aún no se sabe) · m: en un minijuego · o: lo parado en total
const PAU_MS = 3000;
let pauT = 0;
function dicePausa(p) { S.pau = { z: stamp(), ...p }; hostEmit({ pau: S.pau }); pushPresence(); }
// an: es la pausa de un anuncio, que se quita sola al cerrarlo
function setPause(on, an = 0) {
  const st = S.st;
  if (!st || S.mode !== 'game' || st.ph === 'over' || (st.ph === 'mg' && !MG)) return;
  if (!on) return reanuda();
  if (S.pause) return;
  const m = MG ? 1 : 0, a = Math.round(nowReal());
  S.pause = Date.now();
  if (m) { RJ.para(a - (nowReal() - performance.now())); pausaAudio(true); } else { pausaDemo(true); setMusic(null); }
  sfx.close();
  $('pausa').classList.remove('cta'); $('pausa').classList.add('on'); document.body.classList.add('pausado');
  $('pausm').hidden = false; $('pausn').hidden = true; $('pausa').classList.toggle('anun', !!an);
  $('paut').textContent = an ? 'Pausa para un anuncio' : 'Partida en pausa'; $('paux').textContent = an ? 'Seguimos enseguida, donde lo habíais dejado. Con el pack completo no hay anuncios.' : 'Todo se queda quieto. Al reanudar hay 3 segundos para prepararse.';
  $('pauSal').textContent = st.tr ? 'Salir del entrenamiento' : 'Salir de la partida';
  dicePausa({ a, r: 0, m, o: Math.round(RJ.desfase()), ...(an ? { an: 1 } : {}) });
}
// Un anuncio dentro de la partida (pack.js dice cuándo toca): al acabar una ronda, con todo quieto y avisando antes
function pausaAnuncio() {
  setPause(true, 1);
  const suya = S.pause, sigue = () => S.pause === suya && S.pau.an && !S.pau.r;
  setTimeout(() => { if (sigue()) PACK.pausa(() => { if (sigue()) setPause(false); }); }, 2500);
  setTimeout(() => { if (sigue()) $('pausa').classList.remove('anun'); }, 12e3);   // si la app no avisara de que se ha cerrado, sale «Reanudar»
}
// Reanudar: 3, 2, 1 y sigue
function reanuda() {
  if (!S.pause || !S.pau || S.pau.r) return;
  const r = Math.round(nowReal()) + PAU_MS;
  $('pausa').classList.add('cta'); $('pausm').hidden = true; $('pausn').hidden = false;
  dicePausa({ ...S.pau, z: stamp(), r });
  cuentaPausa($('pausn'), () => r - nowReal(), () => finPausa(true));
}
/** Cuenta atrás en grande dentro de el; falta() dice cuántos ms quedan. */
function cuentaPausa(el, falta, fin) {
  let n = -1;
  clearInterval(pauT);
  const paso = () => {
    const f = falta();
    if (f <= 0) { clearInterval(pauT); pauT = 0; fin(); return; }
    const k = Math.min(3, Math.ceil(f / 1000));
    if (k !== n) { n = k; el.textContent = k; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sfx.count(); haptic(35); }
  };
  pauT = setInterval(paso, 30); paso();
}
// Se acaba la pausa: porque sigue el juego (bien) o porque se sale de él
function finPausa(bien) {
  const st = S.st, d = Date.now() - S.pause, p = S.pau;
  S.pause = 0; clearInterval(pauT); pauT = 0;
  $('pausa').classList.remove('on', 'cta'); document.body.classList.remove('pausado');
  if (p?.m) { RJ.sigue(bien ? p.o + p.r - p.a : undefined); pausaAudio(false); } else pausaDemo(false);
  if (bien && st) {
    if (st.until) st.until += d;
    if (st.botAt) st.botAt += d;
    for (const q of mgPl || []) { if (q.back) q.back += d; if (q.gone) q.gone += d; }
    sfx.go(); if (!MG) music(st);
  }
  if (st && S.mode === 'game') dicePausa({ a: 0, r: 0, m: 0, o: Math.round(RJ.desfase()) }); else S.pau = { z: stamp(), a: 0, r: 0, m: 0, o: Math.round(RJ.desfase()) };
}
$('bPause').onclick = $('mpau').onclick = () => { unlockAudio(); setPause(true); };
// El candado del giro (giro.js), en los móviles y las tablets: en el inicio, en la pantalla de la partida y en la pausa. El mando lleva el suyo arriba
if (self.PAgiro) {
  const b = self.PAgiro.boton;
  $('home').insertAdjacentHTML('beforeend', b('btn small', 'bCand'));
  $('gcorner').insertAdjacentHTML('afterbegin', b('btn', 'bCandG'));
  $('pausm').insertAdjacentHTML('beforeend', b('btn small', 'bCandP'));
  addEventListener('pa-cand', (e) => { unlockAudio(); sfx.tap(); haptic(15); if (S.mode === 'ctrl') renderCtrl(); toast(e.detail.on ? 'Giro bloqueado: la pantalla se queda así' : 'Giro libre: la pantalla vuelve a girar sola'); });
}
$('bResume').onclick = () => setPause(false);
$('pauOp').onclick = () => openOpts();
$('pauSal').onclick = () => { if (S.st?.tr) { finPausa(false); TR.deja(); } else { sfx.open(); $('quit').classList.add('on'); } };

// Los sitios del minijuego en marcha: si un móvil se cae, al poco sigue un bot por él; cuando vuelve, sale una cuenta
// atrás de 3 segundos en su pantalla y, al terminar, recupera el mando (el bot deja de jugar en ese mismo instante).
const AWAY_MS = 2500, BACK_MS = 3000;
let mgPl = null;
function mgSeats() {
  if (!MG || !mgPl || S.pause) return;
  const now = performance.now();
  let ch = false;
  for (const p of mgPl) {
    if (!p.cid) continue;
    if (!online.has(p.cid)) {
      if (p.back) { p.back = 0; ch = true; }
      if (p.bot) continue;
      if (!p.gone) p.gone = now;
      if (byeC.has(p.cid) || now - p.gone > AWAY_MS) { p.gone = 0; p.bot = p.away = true; miUlt.delete(p.cid); MG.seat(p.id, true); }
      continue;
    }
    p.gone = 0;
    if (!p.bot) continue;
    if (!p.back) {
      p.back = now + (S.mgl ? BACK_MS : 0); ch = true;
      if (S.mgl) toast(`${p.nm} ha vuelto: recupera el mando en 3 segundos`);
    }
    if (now >= p.back) { p.back = 0; p.bot = p.away = false; ch = true; MG.seat(p.id, false); daUlt(p); }
  }
  if (ch && S.mgl) pushLive(S.mgl);
}
// Lo que falta para devolver el mando a quien ha vuelto: [[jugador, ms]], o null
function backList() {
  const l = (mgPl || []).filter((p) => p.back).map((p) => [p.id, Math.max(0, Math.round(p.back - performance.now()))]);
  return l.length ? l : null;
}

// Quienes juegan el minijuego, con lo que lleva puesto su animal. Sin móvil (o si se ha ido), empieza un bot en su sitio
const juegan = (st) => st.mg.tm.flat().map((id) => {
  const p = byId(st, id), away = p.ty === 'remote' && !online.has(p.cid);
  return { id: p.id, nm: p.nm, ...lleva(p), mo: p.mo, bot: p.ty === 'bot' || p.ty === 'local' || away, away, cid: p.ty === 'remote' ? p.cid : null, pad: false };
});
async function runMinigame() {
  const st = S.st;
  const mg = st.mg;
  mgRunning = mg.n;
  const pl = juegan(st);
  // En los retos, quien pierde no puede pagar más de lo que tiene.
  const prizes = (rank) => {
    const pz = mgPrizes(mg, rank, rank.pos);
    if (mg.mode === 'reto' && !(Array.isArray(rank.pos) && rank.pos[1] === 1)) {
      const w = mg.tm[rank[0]][0], l = mg.tm[rank[1]][0], paid = Math.min(mg.bet, byId(st, l)?.mo ?? 0);
      pz[w] = paid; pz[l] = -paid;
    }
    return pz;
  };
  S.mgl = null;
  let rank = null, stats = null;
  if (!st.tr || st.mg.gu) await new Promise((r) => wipe(r));   // (en el entrenamiento, sin explicación, la cortina ya está echada)
  paraDemo(); setMusic(null); $('mggu').innerHTML = ''; $('mgi').classList.remove('on');   // la presentación se queda hasta que la cortina lo tapa todo (sin destello del tablero en medio)
  if (S.st !== st || st.ph !== 'mg' || st.mg !== mg) return;
  if (st.tr) TR.reparte();
  // El tablero deja de dibujarse y suelta su lienzo mientras dura el minijuego; vuelve con la cortina de salida echada.
  board?.sleep(true);
  $('mpau').hidden = !!st.tr; document.body.classList.add('conmg');
  try {
    MG = playMinigame({ id: mg.id, mg, pl, prizes, pts: esTorneo(st), marcas: (rec, rank) => MARCAS.deEsta(mg, pl, rec, rank), onLive: pushLive, leave: () => new Promise((r) => wipe(r)) });
    mgPl = pl;
    pl.forEach(daUlt);
    stats = MG.stats;
    rank = await MG.done;
  } catch (e) { console.error(e); }
  MG = null; S.mgl = null; mgPl = null; $('mpau').hidden = true; document.body.classList.remove('conmg');
  if (st.tr) { TR.fin(st, rank); return; }
  board?.sleep(false);
  if (rank && S.st === st && st.ph === 'mg' && st.mg === mg) {
    act(st, '#host', { k: 'mgres', v: rank, p: rank.pos, w: rank.ok, s: stats });   // rank.pos: puestos compartidos, si el minijuego acaba con empates
    onState();
  }
}

function onState() {
  const st = S.st;
  if (!st) return;
  if (st.t0) ponReloj(st.t0);
  const pub = JSON.parse(JSON.stringify(publicState(st)));
  if (board) board.setState(pub);
  renderHud();
  renderPrompt();
  effects(st);
  music(st);
  if (st.mg && S.mgc !== st.mg.id) { S.mgc = st.mg.id; carga(st.mg.id).catch(() => {}); }   // el minijuego que viene se va trayendo desde que se sabe cuál es
  if (st.ph !== 'over') {
    store.set('pa.save', { v: 2, t: Date.now(), code: S.code, goal: S.goal, lob: S.lob, st });
    live.set('h');
  }
  pushPresence();
}

// Música según la zona donde está quien juega (en silencio durante los minijuegos).
const ZONES = ['playa', 'bosque', 'volcan', 'bajada', 'valle', 'fondo'];
function music(st) {
  if (S.mode !== 'game' || !st) return setMusic(null);
  const p = curPlayer(st);
  if (st.ph === 'mg') return; // el minijuego pone su propia música
  setMusic(st.ph === 'mgintro' ? null : st.ph === 'over' ? 'playa' : st.rf ? 'recta' : ZONES[TILES[p?.pos]?.b ?? 0]);   // en la recta final, la misma en toda la isla
}

const EV_TAG = { volcan: 'Erupción', marea: 'Marea alta', rebajas: 'Tiendas a mitad de precio', niebla: 'Niebla', desfile: 'Desfile de cangrejos' };
function renderHud() {
  const st = S.st;
  if (!st || S.mode !== 'game') return;
  guiaMesa($('hguia'), st);
  const cur = curPlayer(st);
  // Clasificación pequeña a la derecha
  // Por equipos, las dos personas de cada pareja van juntas, con su color y con una sola cuenta
  const rk = clasif(st), pos = (p) => puesto(st, p), vu = st.goal.k === 'vu', to = esTorneo(st), M = MON(st), eq = !!st.eq, dos = eq ? ' rowspan="2"' : '';
  const rsH = `<table${eq ? ' class="eqs"' : ''}>${rk.map((p, i) => {
    const off = p.ty !== 'bot' && absent(p), rc = p.ty === 'remote' && !online.has(p.cid), pri = !eq || i % 2 === 0;
    return `<tr data-id="${esc(p.id)}" class="${p === cur && st.ph !== 'over' && !to ? 'cur' : ''}${rc || off ? ' off' : ''}${eq ? ` t${equipoDe(st, p.id)}${pri ? ' pri' : ''}` : ''}">${pri ? `<td class="k"${dos}>${pos(p)}º</td>` : ''}<td class="n"><i style="background:${esc(p.co)}">${face(p)}</i>${esc(p.nm)}${conEscudo(p) ? `<span class="ic esc">${ICONS.escudo}</span>` : ''}${off ? '<small>bot</small>' : rc ? '<small>…</small>' : ''}</td>${vu && pri ? `<td class="v"${dos}><span class="ic">${ICONS.bandera}</span>${vueltas(st.goal, { vu: dadas(st, p) })}</td>` : ''}${pri ? `<td class="m"${dos}>${p.mo} ${M}</td>` : ''}</tr>`;
  }).join('')}</table>`;
  const rs = $('rside');
  if (rs.dataset.h !== rsH) { rs.dataset.h = rsH; rs.innerHTML = rsH; }
  // Cuando alguien gana monedas, vuelan hasta su fila; si las pierde, la fila tiembla en rojo
  if (hudG !== st.gid) { hudG = st.gid; hudMo.clear(); }
  for (const p of st.pl) {
    const old = hudMo.get(p.id);
    hudMo.set(p.id, p.mo);
    if (old === undefined || old === p.mo || (eq && !st.eq.some((t) => t[0] === p.id))) continue;
    const row = eq ? rs.querySelector(`tr.pri.t${equipoDe(st, p.id)}`) : [...rs.querySelectorAll('tr')].find((r) => r.dataset.id === p.id);
    if (!row) continue;
    row.classList.add(p.mo > old ? 'gain' : 'lose');
    if (p.mo > old && st.ph !== 'mg' && !document.body.classList.contains('cine')) {
      const r = row.getBoundingClientRect();
      flyCoins(Math.min(8, p.mo - old), { x: r.right - 30, y: r.top + r.height / 2 - 15 });
    }
  }
  const g = st.goal;
  const cola = st.ph === 'over' ? '' : [st.rf ? '<span class="evt recta">Recta final</span>' : '', st.no && !to ? '<span class="evt noche">De noche</span>' : ''].map((x) => x && ' ' + x).join('');
  const gi = $('ginfo'), giH = to ? (st.nd ? 'Desempate' : `Minijuego ${Math.min(st.rd, g.v)} de ${g.v}`) + cola : (g.k === 'tg' ? `Ronda ${st.rd} · Meta ${g.v} ${COIN}` : g.k === 'vu' ? `Ronda ${st.rd} · Meta ${g.v} vueltas` : `Ronda ${Math.min(st.rd, g.v)} de ${g.v}`) + (st.pl.length > 1 && st.rd % PARTY_EVERY === 0 ? ' · Fiesta al acabar' : '') + (st.ev && EV_TAG[st.ev.k] ? ` <span class="evt ${st.ev.k}">${EV_TAG[st.ev.k]} · ${st.ev.t} ${st.ev.t === 1 ? 'ronda' : 'rondas'}</span>` : '') + cola;
  if (gi.dataset.h !== giH) { gi.dataset.h = giH; gi.innerHTML = giH; }
  const oc = $('ocode'), code = S.code || '····';
  if (oc.textContent !== code) oc.textContent = code;
}

// El cartel de la ronda va centrado. Si así se metiera debajo de los botones (pantalla estrecha, evento, noche y recta final a la vez), se arrima a la izquierda, y si tampoco cabe, baja una fila.
const acomodaCartel = () => {
  const gi = $('ginfo'); gi.classList.remove('izq'); gi.style.top = ''; const a = gi.getBoundingClientRect(), b = $('gcorner').getBoundingClientRect(), choca = () => gi.getBoundingClientRect().right > b.left - 8;
  if (!a.width || !b.width || a.top >= b.bottom || !choca()) return;
  gi.classList.add('izq'); if (choca()) gi.style.top = Math.round(b.bottom + 7) + 'px';
};
if (globalThis.ResizeObserver) { const ro = new ResizeObserver(acomodaCartel); ro.observe($('ginfo')); ro.observe($('gcorner')); addEventListener('resize', acomodaCartel); }

const hudMo = new Map();
let hudG = '';
function flyCoins(n, to) {
  if (calm() || document.hidden) return;
  const box = $('fly'), x0 = innerWidth / 2 - 15, y0 = innerHeight * 0.5;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span');
    c.className = esTorneo(S.st) ? 'coin pt' : 'coin';
    box.appendChild(c);
    const sx = x0 + (Math.random() - 0.5) * 140, sy = y0 + (Math.random() - 0.5) * 80;
    const an = c.animate([
      { transform: `translate(${sx}px,${sy}px) scale(.3)`, opacity: 0 },
      { transform: `translate(${sx}px,${sy - 70}px) scale(1.3)`, opacity: 1, offset: 0.28 },
      { transform: `translate(${to.x}px,${to.y}px) scale(.6)`, opacity: 1 },
    ], { duration: 760, delay: 250 + i * 70, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
    an.onfinish = an.oncancel = () => c.remove();
  }
}

// ---------- Cinemáticas y efectos en pantalla (tablet) ----------
const face = (p) => { const pic = portrait(p), m = marco(p); return pic ? `<img${m.c ? ` class="${m.c}" style="${esc(m.s)}"` : ''} src="${pic}" alt="">` : ''; };
const vcardOf = (p) => (p ? `<span class="vcard" style="--c:${esc(p.co)}">${face(p)}<b>${esc(p.nm)}</b></span>` : '');
const MEDAL = '<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M20 4h11l5 22-11 4zM44 4H33l-5 22 11 4z" fill="#ff3d7f" stroke="#1d1b3a" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="46" r="20" fill="#ffd23f" stroke="#1d1b3a" stroke-width="4"/><path d="M32 34l3.6 7.4 8.1 1.1-5.9 5.7 1.4 8.1L32 52.5l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.1z" fill="#fff" stroke="#1d1b3a" stroke-width="2.5" stroke-linejoin="round"/></svg>';
const CROWN = '<svg class="wcrown" viewBox="0 0 64 44" aria-hidden="true"><path d="M6 38L3 11l16 11L32 4l13 18 16-11-3 27z" fill="#ffd23f" stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="29" r="4.500" fill="#ff3d7f" stroke="#1d1b3a" stroke-width="2.500"/></svg>';
// Número que sube contando hasta su valor
function countUp(el, n, ms) {
  if (calm()) { el.textContent = n; return; }
  const t0 = performance.now() + 450;
  const f = (t) => { const u = Math.max(0, Math.min(1, (t - t0) / ms)); el.textContent = Math.round(n * (1 - (1 - u) ** 3)); if (u < 1 && el.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
const awardUnit = (a, d) => `${Number(a.v) || 0} ${Number(a.v) === 1 ? d.u[0] : d.u[1]}`;
let cineTs = [];
function cineIntro(st) {
  const el = $('cine');
  cineTs.forEach(clearTimeout); cineTs = [];
  $('cinet').textContent = st.msg.t;
  // En un torneo no hay turnos: solo quién juega, y por equipos cada pareja junta
  const to = esTorneo(st), l = to && st.eq ? st.eq.flat() : st.ord;
  $('cinesub').innerHTML = goalTxt(st.goal, st.eq);
  $('cineord').previousElementSibling.textContent = to ? (st.eq ? 'Los equipos' : 'Quién juega') : 'Orden de turnos';
  $('cineord').innerHTML = l.map((id, i) => { const p = byId(st, id); return p ? `<div class="ocard${st.eq ? ` t${equipoDe(st, id)}` : ''}" style="--i:${i};--c:${esc(p.co)}">${to ? '' : `<i>${i + 1}º</i>`}${face(p)}<b>${esc(p.nm)}</b></div>` : ''; }).join('');
  el.classList.remove('on', 'in'); void el.offsetWidth; el.classList.add('on');
  document.body.classList.add('cine');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  cineTs.push(setTimeout(() => sfx.stamp(), 400), setTimeout(() => sfx.swish(), 3350));
  st.ord.forEach((_, i) => cineTs.push(setTimeout(() => sfx.pop(), 4080 + i * 380)));
}
function cineEnd() {
  const el = $('cine');
  if (!el.classList.contains('on')) return;
  cineTs.forEach(clearTimeout); cineTs = [];
  el.classList.remove('in');
  document.body.classList.remove('cine');
  setTimeout(() => { if (!el.classList.contains('in')) el.classList.remove('on'); }, 650);
}
let turnFxT = 0;
function turnBanner(p, ms = 1950) {
  if (!p) return;
  const el = $('turnfx'), pic = portrait(p);
  el.style.setProperty('--c', p.co); el.style.setProperty('--d', ms + 'ms');
  const m = marco(p); $('tfimg').hidden = !pic; $('tfimg').className = m.c.trim(); $('tfimg').style.cssText = m.c ? m.s : ''; if (pic) $('tfimg').src = pic;
  $('tfnm').textContent = p.nm;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(turnFxT); turnFxT = setTimeout(() => el.classList.remove('on'), ms);
  sfx.swish();
}
function flash(k) { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = k; }
// Cada tipo de mensaje suena distinto: tienda, trampa, robo, cambio de sitio, botín, escudo…
const FX_SND = { ksplash: 'splash', kgulp: 'swish', ksizzle: 'gust', kfire: 'whoosh', kturbo: 'kboost', kwhoosh: 'whoosh', ding: 'bell' };   // sonidos de las animaciones de las casillas
function msgSound(m) {
  if (m.k === 'isle') return ({ volcan: sfx.rumble, marea: () => { sfx.splash(); sfx.gust(); }, lluvia: () => sfx.chest(), rebajas: () => { sfx.shop(); sfx.sparkle(); }, noche: sfx.noche, niebla: () => { sfx.gust(); setTimeout(sfx.gust, 1100); }, sismo: () => { sfx.rumble(); sfx.stamp(); }, desfile: sfx.banda, kr: () => { const d = m.i === undefined ? 0 : 1300; sfx.rumble(); setTimeout(() => { sfx.splash(); sfx.crash(); }, d + 850); setTimeout(() => sfx.kruge(1.4), d + 1560); } }[m.e] || sfx.alert)();
  if (m.k === 'precios') { sfx.shop(); return setTimeout(sfx.alert, 380); }
  if (m.k === 'recta') { sfx.drum(0.9); setTimeout(() => { sfx.rumble(); sfx.stamp(); }, 900); return; }
  const t = String(m.t).toLowerCase(), all = t + ' ' + String(m.b).toLowerCase();
  if (/escudo/.test(t)) return sfx.sparkle();
  if (/trampa puesta/.test(t)) return sfx.pop();
  if (/trampa/.test(t)) return sfx.trap();
  if (/tienda/.test(t)) return m.m > 0 ? sfx.shop() : sfx.close();
  if (/botín: \+/.test(t)) return sfx.chest();
  if (/robo|ardilla|gaviota|robin/.test(t)) return sfx.steal();
  if (/cambiazo|intercambio/.test(t)) return sfx.swap();
  if (/gana|puede con todos/.test(t) && m.m > 0) { sfx.good(); return sfx.coin(5); }
  if (m.m > 0) return /moneda|bolsa|\+\d/.test(all) ? sfx.coin(4) : sfx.good();
  if (m.m < 0) return sfx.bad();
  sfx.pop();
}

// Texto y opciones de la pregunta actual (lo usan la tablet y el móvil).
function promptView(st) {
  const pr = st.pr;
  if (!pr || !Array.isArray(pr.o)) return null;
  const p = byId(st, pr.p);
  if (!p) return null;
  const v = { p, k: pr.k, title: '', note: '', opts: pr.o.map((o) => ({ ...o, sub: o.s || '', coin: false })) };
  const steps = pr.steps === 1 ? 'Te queda 1 paso.' : `Te quedan ${Number(pr.steps) || 0} pasos.`;
  switch (pr.k) {
    case 'turn':
      v.title = `Turno de ${p.nm}`;
      v.opts.forEach((o) => { if (CARDS[o.v]) o.sub = txObj(st, o.v); });
      break;
    case 'truc':
      v.title = 'Dado trucado: ¿cuánto avanzas?'; v.ya = Number(pr.y) || 0;
      v.note = pr.o.some((o) => String(o.c).endsWith('+')) ? 'Con borde de puntos: solo si sigues por el camino principal.' : pr.o.some((o) => o.c) ? '' : 'Se le suma lo que saque el Dado extra.';
      break;
    case 'target': v.title = `¿A quién le robas ${ROBO[subidas(st)][0]} monedas?`; break;
    case 'swap': v.title = '¿Con quién cambias el sitio?'; break;
    case 'branch': v.title = '¿Por dónde vas?'; v.note = steps; break;
    case 'shop':
      v.title = pr.pass ? 'Pasas por una tienda' : 'Tienda';
      v.note = `Tienes ${p.mo} monedas y ${p.cd.length} de ${MAX_CARDS} objetos.`;
      if (pr.pass) v.note = [v.note, 'Después sigues andando.', steps].join(' ');
      v.opts.forEach((o) => { if (CARDS[o.v]) { o.sub = txObj(st, o.v); o.coin = true; o.price = priceOf(st, o.v); o.antes = pedido(st, o.v); o.mas = vendidos(st, o.v) > 0; } });
      v.cesta = (Array.isArray(pr.b) ? pr.b : []).filter((c) => CARDS[c]);
      v.px = proxSubida(st) ? `Cada compra encarece ese objeto. Los precios suben en la ronda ${proxSubida(st) + 1}.` : finTramo(st) ? `Cada compra encarece ese objeto hasta la ronda ${finTramo(st) + 1}.` : 'Cada compra encarece ese objeto.';
      if (st.ev && st.ev.k === 'rebajas') v.note = '¡Todo a mitad de precio! ' + v.note;
      break;
    case 'duelo': v.title = 'Duelo de dados: elige rival'; v.note = `Un dado por cabeza: el número más alto se lleva ${DUELO} monedas.`; break;
    case 'loro':
      v.title = 'Loro vendedor'; v.note = 'Vende un objeto sorpresa a mitad de precio. Hasta que no lo compras, no sabes cuál es.';
      v.opts.forEach((o) => { if (o.v === 'si') o.coin = true; });
      break;
    case 'rival': v.title = '¡Reto! Elige rival'; v.note = 'Una ruleta decide la apuesta y un minijuego decide quién gana.'; break;
  }
  v.opts.forEach((o) => { if (o.v === 'zip') o.coin = true; });
  return v;
}
// Dibujo de cada objeto de la tienda (se ve en la tienda, al usarlo en tu turno y en la pestaña Objetos)
const CI = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const CARD_ICON = {
  dado2: CI('<rect x="4" y="17" width="24" height="24" rx="6" fill="#fff" transform="rotate(-10 16 29)"/><rect x="21" y="6" width="23" height="23" rx="6" fill="#ff3d7f" transform="rotate(12 32.5 17.5)"/><g fill="#1d1b3a" stroke="none"><circle cx="10.5" cy="25" r="2.3"/><circle cx="16" cy="29.5" r="2.3"/><circle cx="21.5" cy="34" r="2.3"/></g><g fill="#fff" stroke="none"><circle cx="28.5" cy="13" r="2.2"/><circle cx="37" cy="22" r="2.2"/></g>'),
  trucado: CI('<rect x="6" y="14" width="28" height="28" rx="7" fill="#7b5cff"/><path d="M20 19.500l2.500 5.200 5.700.700-4.200 4 1.100 5.600-5.100-2.800-5.100 2.800 1.100-5.600-4.200-4 5.700-.700z" fill="#ffd23f" stroke-width="2.200"/><path d="M39 3.500l1.600 4.400L45 9.500l-4.400 1.600L39 15.500l-1.600-4.400L33 9.500l4.400-1.600z" fill="#ffd23f" stroke-width="2"/><circle cx="41.500" cy="23" r="2.200" fill="#fff" stroke-width="2"/>'),
  escudo: CI('<path d="M24 4l16 6v12c0 10-6.500 17.500-16 22C14.500 39.500 8 32 8 22V10z" fill="#3fa9ff"/><path d="M24 6.800V40.800c7.600-3.900 13-10.300 13-18.800V12z" fill="#1f6fe0" stroke="none" opacity=".5"/><path d="M16.500 23.500l5.500 5.500 10-11.500" fill="none" stroke="#fff" stroke-width="4.600"/>'),
  robo: CI('<circle cx="24" cy="30" r="14" fill="#ffd23f"/><circle cx="24" cy="30" r="8.500" fill="none" stroke="#d98a00" stroke-width="2.400"/><path d="M4 8.500c6.500-3 13-3 20 .500 7-3.500 13.500-3.500 20-.500v8.500c-6.500 4-13.500 4.200-20 1-6.500 3.200-13.500 3-20-1z" fill="#1d1b3a"/><g fill="#fff" stroke="none"><ellipse cx="14.500" cy="13" rx="4.400" ry="2.900"/><ellipse cx="33.500" cy="13" rx="4.400" ry="2.900"/></g>'),
  trampa: CI('<path d="M6 30a18 18 0 0 1 36 0z" fill="#c3c8d6"/><path d="M8 30l4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8z" fill="#fff" stroke-width="2.200"/><rect x="3.500" y="30" width="41" height="9.500" rx="4.700" fill="#ff4d5e"/><circle cx="24" cy="34.700" r="2.300" fill="#1d1b3a" stroke="none"/><path d="M24 4v7" stroke="#ff4d5e" stroke-width="4"/><circle cx="24" cy="16" r="1.600" fill="#ff4d5e" stroke="#ff4d5e"/>'),
  cambio: CI('<g fill="none"><path d="M8 16h31M30 7.500l9 8.500-9 8.500" stroke-width="9.500"/><path d="M8 16h31M30 7.500l9 8.500-9 8.500" stroke="#3fa9ff" stroke-width="4.600"/><path d="M40 33H9M18 24.500L9 33l9 8.500" stroke-width="9.500"/><path d="M40 33H9M18 24.500L9 33l9 8.500" stroke="#ff3d7f" stroke-width="4.600"/></g>'),
};
const cardIcon = (c, cls = '') => (CARD_ICON[c] ? `<i class="cic ${cls}">${CARD_ICON[c]}</i>` : '');
const ARRIBA = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M5 12l7-7 7 7"/></svg>';
const precioHtml = (v, antes, mas) => `<em class="cpr${mas ? ' mas' : ''}">${mas ? ARRIBA : ''}${v < antes ? `<s>${antes}</s> ` : ''}${v} ${COIN}</em>`;
// Dado trucado: un botón por número, con el dibujo y el nombre de la casilla en la que se cae
const CASI = new Map();
function casillaImg(k) {
  if (!CASI.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.scale(0.5, 0.5); drawIcon(x, k); CASI.set(k, c.toDataURL()); }
  return CASI.get(k);
}
const numsHtml = (v, disabled) => v.opts.map((o, i) => {
  const c = String(o.c || ''), k = c.replace('+', ''), q = SQ[k] || { l: SQ.L, h: { nm: 'Niebla' }, cg: { nm: 'Cangrejos' } }[k];
  const dib = k === 'tr' ? cardIcon('trampa') : q ? `<img src="${casillaImg(k)}" alt="">` : '', nm = k === 'tr' ? 'Trampa' : q ? q.nm : '';
  return `<button class="btn num${c.endsWith('+') ? ' quiza' : ''}" data-i="${i}" ${disabled ? 'disabled' : ''}><span class="nd"><b>${v.ya + (Number(o.v) || 0)}</b>${dib}</span>${nm ? `<span class="sub">${esc(nm)}</span>` : ''}</button>`;
}).join('');
function optsHtml(v, disabled, skipRoll = false) {
  if (v.k === 'truc') return numsHtml(v, disabled);
  const route = v.k === 'branch';
  // Los objetos llevan su dibujo; en la tienda, además, el precio va en una etiqueta aparte
  const shop = v.k === 'shop';
  return v.opts.map((o, i) => {
    if (skipRoll && o.v === 'roll') return '';
    const ic = CARD_ICON[o.v] && o.sub ? cardIcon(o.v) : '', price = shop && ic ? o.price : 0, n = !shop && ic ? Number(o.n) || 0 : 0;
    return `<button class="btn ${i === 0 && !route && !ic ? 'pink' : ''} ${o.sub ? 'card-opt' : ''} ${ic ? 'hasic' : ''} ${route ? 'route' : ''}" data-i="${i}" ${route ? `style="--rc:${ROUTE_COL[i % ROUTE_COL.length]}"` : ''} ${o.ok === false || disabled ? 'disabled' : ''}>
    ${ic}<span>${route ? forma(i % 4) : ''}${esc(price ? CARDS[o.v].nm : o.l)}${o.coin && !price ? ' ' + COIN : ''}</span>${price ? precioHtml(price, o.antes, o.mas) : n > 1 ? `<em class="cpr">×${n}</em>` : ''}${o.sub ? `<span class="sub">${esc(o.sub)}</span>` : ''}</button>`;
  }).join('');
}

// Lo que se lleva comprado en esta visita a la tienda, y los seis objetos con su precio de antes y el de ahora (aviso de la subida)
const cestaHtml = (l, t = 'Ha comprado:') => (l?.length ? `<div class="cesta"><span>${t}</span>${l.map((c) => `<b>${cardIcon(c)}${esc(CARDS[c].nm)}</b>`).join('')}</div>` : '');
// Lo que gana cada objeto con la subida (solo si cambia)
const fuerza = (st, c) => { const n = subidas(st), q = c === 'robo' ? ROBO : c === 'trampa' ? TRAMPA : null; return q ? `Quita ${q[n][0]}` : c === 'dado2' && modoT(st) === 'mo' && PAGA[n] > PAGA[n - 1] ? `${PAGA[n]} por punto` : ''; };
const preciosHtml = (st) => `<div class="mprec">${Object.keys(CARDS).map((c) => { const a = tarifa(st, c, Math.max(0, subidas(st) - 1)), b = tarifa(st, c), f = fuerza(st, c); return `<span>${cardIcon(c)}<small>${esc(CARDS[c].nm)}</small><em>${a !== b ? `<s>${a}</s>` : ''}<b>${b} ${COIN}</b></em>${f ? `<span class="fz">${f}</span>` : ''}</span>`; }).join('')}</div>`;

// La tablet solo informa: cada jugador elige en su móvil.
function renderPrompt() {
  const st = S.st, el = $('prompt');
  const v = st.ph === 'ask' && st.pr ? promptView(st) : null;
  if (!v) { el.classList.remove('on'); el.innerHTML = ''; el.dataset.k = ''; return; }
  const who = v.p.ty === 'bot' ? `${v.p.nm} está pensando…` : absent(v.p) ? `${v.p.nm} no tiene el móvil conectado: juega un bot por él` : `${v.p.nm} elige en su móvil`;
  const key = st.pr.id + '|' + who;
  if (el.dataset.k === key && el.classList.contains('on')) return;
  el.dataset.k = key;
  el.style.borderTop = `8px solid ${v.p.co}`;
  el.innerHTML = `<h2>${esc(v.title)}</h2>${cestaHtml(v.cesta)}<div class="note">${esc(who)}</div>`;
  el.classList.add('on');
}

let toastT = 0, diceT = 0, diceT2 = 0, roulT = 0, roulRot = 0, roulAnim = null;
// En un ordenador, la primera vez que sale el mando de un minijuego se cuentan las teclas (teclas.js)
addEventListener('pa-teclas', () => { if (store.get('pa.tec')) return; store.set('pa.tec', 1); setTimeout(() => toast('Con el teclado: flechas para moverte y espacio para el botón', 6000), 500); });
function toast(txt, ms = 2600) {
  const el = $('toast');
  el.textContent = txt;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), ms);
}

// Clasificación de final de ronda: cada fila sale en su puesto anterior y se recoloca en el nuevo.
const RH = () => Math.round(58 * (self.PAz?.k || 1));   // alto de cada fila (50 px de tarjeta y 8 de hueco), al tamaño de la interfaz
function rankHtml(st, meId) {
  const rows = (st.rk?.rows || []).filter((r) => r && byId(st, r.id)).slice(0, 4);
  const num = (x) => Math.round(Number(x)) || 0;
  const vu = st.goal?.k === 'vu', old = [...rows].sort((a, b) => (vu ? num(a.a) - num(b.a) : (num(b.mo) - num(b.d)) - (num(a.mo) - num(a.d))));
  return `<div class="rk" style="height:${rows.length * RH() - 8}px">${rows.map((r, i) => {
    const p = byId(st, r.id), d = num(r.d), mo = num(r.mo), was = old.indexOf(r), q = byId(st, pareja(st, r.id));
    return `<div class="rrow prow${meId && [r.id, q?.id].includes(meId) ? ' me' : ''}" data-to="${i}" data-mo="${mo}" style="top:${was * RH()}px">
      <span class="pos disp">${was + 1}</span>${q ? forma(EQUIPO[equipoDe(st, r.id)], EQC[equipoDe(st, r.id)]) || `<span class="dot" style="background:${EQC[equipoDe(st, r.id)]}"></span>` : `<span class="dot" style="background:${esc(p.co)}"></span>`}<span class="nm">${esc(nmEq(st, p))}</span>${vu ? `<span class="vlt"><span class="ic">${ICONS.bandera}</span>${vueltas(st.goal, r)}</span>` : ''}
      <span class="dl ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</span>
      <span class="disp tot"><span class="num">${mo - d}</span> ${MON(st)}</span></div>`;
  }).join('')}</div>`;
}
function animateRank(root) {
  setTimeout(() => {
    root.querySelectorAll('.rrow').forEach((el) => {
      el.style.top = el.dataset.to * RH() + 'px';
      el.querySelector('.pos').textContent = +el.dataset.to + 1;
      el.querySelector('.num').textContent = el.dataset.mo;
    });
    sfx.pop();
  }, 650);
}

// Intro del minijuego: nombre, modo, equipos y cómo se juega. La usan las partidas y el entrenamiento
function pintaIntro(st) {
  const mi = $('mgi');
  if (st.ph === 'mgintro' && st.mg) {
    if (st.mg.n !== seen.mg) {
      seen.mg = st.mg.n; GM.t0 = Date.now(); if (!st.tr) anotaJugado(st.mg.id);
      const mg = st.mg, g = MINIGAMES.find((x) => x.id === mg.id) || MINIGAMES[0];
      const vcard = (id) => vcardOf(byId(st, id));
      // Un bando a cada lado del VS (2 y 2, o 1 y 3); en «todos contra todos», los cuatro en fila con un VS entre cada uno
      $('mgvs').className = 'vs n' + (mg.sec ? 4 : mg.mode === 'jefe' ? 2 : mg.tm.length);
      // Si el papel es secreto, todo el mundo junto y en el orden de los turnos
      $('mgvs').innerHTML = mg.sec ? `<span class="vteam">${st.ord.filter((id) => mg.tm.flat().includes(id)).map(vcard).join('')}</span><span class="x">¿Quién es el topo?</span>` : mg.mode === 'jefe' ? `<span class="vteam">${mg.tm.flat().map(vcard).join('')}</span><span class="x">VS</span><span class="vteam vcang">${CARA}</span>` : mg.tm.map((ids) => `<span class="vteam">${ids.map(vcard).join('')}</span>`).join('<span class="x">VS</span>');
      $('mgname').textContent = g.nm;
      $('mgtxt').textContent = mg.bb ? 'Se retan dos bots: lo resuelven en un momento.' : g.txt;
      const vr = mg.vr && g.vr;
      $('mgvr').hidden = !vr;
      if (vr) { $('mgvr').innerHTML = `<b>¡Sorpresa! ${esc(vr.nm)}</b><span>${esc(vr.txt)}</span>`; setTimeout(() => sfx.kgold(), 1700); }
      const pads = mg.tm.flat().map((id) => byId(st, id)).filter((p) => p && (p.ty === 'local' || (p.ty === 'remote' && !online.has(p.cid))));
      const phones = mg.tm.flat().map((id) => byId(st, id)).filter((p) => p && p.ty === 'remote' && online.has(p.cid));
      const how = [
        phones.length ? `${g.ph} ${POSE_TXT[g.pose] || ''}` : '',
        pads.length ? `Sin móvil conectado (juega un bot): ${pads.map((p) => p.nm).join(', ')}.` : '',
        mg.bb && miran(st) ? `Quien mira dice en su móvil quién va a ganar: acertar da ${ACIERTO} monedas.` : '',
      ].filter(Boolean).join(' ');
      mgCss();
      $('mghow').innerHTML = `${phones.length ? poseSvg(g.pose) : ''}<span>${esc(how)}</span>`;
      // Con la guía, en vez del texto salen los dibujos con movimiento, la barra del tiempo y «Saltar»
      mi.classList.toggle('gui', !!mg.gu);
      $('mggu').hidden = !mg.gu;
      // Con la explicación: el minijuego de verdad jugándose, con el mando al lado (demo.js); si no se puede, los dibujos
      const dura = guiaMs(mg), barra = () => guiaBarra(dura, dura - (st.until - Date.now()));
      const cartas = () => { mi.classList.remove('vid'); $('mggu').innerHTML = guiaCartas(g, undefined, mg.vr) + barra(); guiaCuenta(mg); if (S.st === st && st.ph === 'mgintro') board?.sleep(false); };
      paraDemo(); mi.classList.toggle('vid', !!mg.gu && !mg.co);
      if (!mg.gu) $('mggu').innerHTML = ''; else if (mg.co) cartas(); else try { explica({ caja: $('mggu'), barra: barra(), g, mg, pl: juegan(st), dura: st.until - Date.now(), monta: () => board?.sleep(true), roto: cartas }); guiaCuenta(mg); } catch (e) { console.error(e); cartas(); }
      sfx.whoosh(); setTimeout(() => sfx.stamp(), 740); setTimeout(() => sfx.alert(), 1150);
      $('mgapu').hidden = mg.bb || !miran(st);
    }
    pintaApuestas(st);
    mi.classList.add('on');
  } else if (st.ph !== 'mg' || mgRunning !== st.mg?.n) { if (mi.classList.contains('on')) { paraDemo(); $('mggu').innerHTML = ''; if (st.ph !== 'mg') board?.sleep(false); } mi.classList.remove('on'); }   // al empezar el minijuego la quita la cortina
}
function effects(st) {
  // Mensajes
  const m = $('msg');
  // Cinemática de turno: la cinta con el retrato sale mientras la cámara se acerca al animal
  if (st.ph === 'tcin' && st.tn && seen.tn !== st.tn.n) {
    seen.tn = st.tn.n; seen.turn = st.gid + '|' + st.rd + '|' + st.cur;
    turnBanner(byId(st, st.tn.p), Math.min(1950, st.tn.d * 0.96)); sfx.kwhoosh();
  }
  if (st.ph === 'zip' && st.zip && seen.zip !== st.zip.n) { seen.zip = st.zip.n; sfx.zip(); }
  if (st.ph === 'vuelo' && st.cat && seen.cat !== st.cat.n) { seen.cat = st.cat.n; sfx.whoosh(); setTimeout(() => sfx.gust(), 260); }
  const intro = st.ph === 'msg' && st.msg && st.msg.k === 'intro';
  if (intro) {
    if (seen.msg !== st.msg.n) { seen.msg = st.msg.n; cineIntro(st); }
    m.classList.remove('on');
  } else if (st.ph === 'msg' && st.msg) {
    cineEnd();
    if (seen.msg !== st.msg.n) {
      seen.msg = st.msg.n;
      const who = st.msg.p ? byId(st, st.msg.p) : null;
      m.style.setProperty('--c', who ? who.co : 'var(--pink)');
      m.querySelector('h2').textContent = st.msg.t;
      m.querySelector('p').textContent = st.msg.b;
      m.querySelector('.mprec')?.remove(); if (st.msg.k === 'precios') m.insertAdjacentHTML('beforeend', preciosHtml(st));
      m.classList.toggle('isle', ['isle', 'precios', 'recta'].includes(st.msg.k)); m.classList.toggle('recta', st.msg.k === 'recta');
      m.classList.toggle('low', !!st.msg.sq || !!st.msg.lw || st.msg.k === 'dbl' || esTorneo(st));   // abajo, para que se vea lo que pasa en la casilla
      m.classList.remove('on'); void m.offsetWidth; m.classList.add('on');
      msgSound(st.msg);
      if (st.msg.m < 0) flash('bad'); else if (st.msg.m > 0 && /\+\d|moneda|bolsa|gana/i.test(st.msg.t + st.msg.b)) flash('good');
    }
  } else { cineEnd(); m.classList.remove('on'); }
  // Toast
  if (st.toast && st.toast.n !== seen.toast) { seen.toast = st.toast.n; toast(st.toast.txt); if (st.toast.k === 'obj') sfx.sparkle(); else sfx.chest(); }
  // Misión secreta cumplida: ahora sí se entera todo el mundo
  if (st.md && st.md.n !== seen.md) {
    seen.md = st.md.n;
    const who = byId(st, st.md.p), txt = missionText(st.md, (id) => byId(st, id)?.nm || '?');
    if (who) setTimeout(() => { toast(`¡${who.nm} cumple su misión secreta! ${txt.replace(/ \(.*\)/, '').replace(/[.!¡]+/g, ' ').trim()}: +${st.md.v} monedas`, 4200); sfx.sparkle(); }, 700);
  }
  // Dado: el número sale cuando el dado 3D termina de girar
  if (st.dice && st.dice.n !== seen.dice) {
    seen.dice = st.dice.n;
    sfx.dice();
    const v = st.dice.v, el = $('dicepop');
    clearTimeout(diceT); clearTimeout(diceT2);
    diceT = setTimeout(() => {
      el.textContent = diceTxt(st.dice);
      el.classList.add('on');
      sfx.pop();
    }, 1230);
    diceT2 = setTimeout(() => el.classList.remove('on'), T.dice + 700);
  }
  // Pasos
  const cur = curPlayer(st);
  if (st.ph === 'move' && seen.cur === cur.id && seen.pos !== cur.pos) sfx.hop();
  seen.cur = cur.id; seen.pos = cur.pos;
  // Nueva pregunta
  if (st.pr && st.pr.id !== seen.pr) {
    seen.pr = st.pr.id;
    if (st.pr.k === 'turn') {
      // Cinta con el retrato de quien juega, solo al empezar su turno (no al volver de usar un objeto)
      const key = st.gid + '|' + st.rd + '|' + st.cur;
      if (seen.turn !== key) { seen.turn = key; turnBanner(byId(st, st.pr.p)); }
      sfx.turn();
    } else if (st.pr.k === 'shop') sfx.shop();
    else sfx.ask();
  }
  // Si un panel sustituye a otro, el fondo oscuro no vuelve a fundirse desde cero (se veía un destello del tablero)
  const OVS = ['rnd', 'awd', 'roul', 'carr', 'mgi', 'duelo'], ovWas = OVS.filter((id) => $(id).classList.contains('on'));
  // Resumen de la ronda
  const rn = $('rnd');
  if (st.ph === 'round' && st.rk) {
    if (st.rk.n !== seen.rk) {
      seen.rk = st.rk.n;
      const to = esTorneo(st), a = clasif(st)[0];
      $('rtitle').textContent = to ? `Clasificación tras ${st.rk.rd} de ${st.goal.v} minijuegos` : `Fin de la ronda ${st.rk.rd}`;
      $('rrank').innerHTML = rankHtml(st);
      animateRank($('rrank'));
      const left = st.goal.k === 'rd' || to ? st.goal.v - st.rd + 1 : 0, va = st.goal.k === 'vu' ? vueltas(st.goal, { vu: dadas(st, a) }).replace('/', ' de ') : '';
      $('rnote').innerHTML = to ? (left === 1 ? '¡Solo queda uno!' : `Quedan ${left} minijuegos.`) : (left === 1 ? '¡Última ronda! ' : left > 1 ? `Quedan ${left} rondas. ` : va ? (st.eq ? `Van primero ${esc(nmEq(st, a))}: vuelta ${va}. ` : `Va primero ${esc(a.nm)}: vuelta ${va}. `) : '') + (st.rd % PARTY_EVERY === 0 && (st.goal.k !== 'rd' || left >= 1) ? `Al acabar la ronda ${st.rd} hay Fiesta. ` : '')
        + (st.chest ? `El cofre del tesoro ya vale ${st.chest.v} ${COIN}. ` : '') + (st.pot ? `Botín: ${st.pot.v} ${COIN}` : '');
      sfx.round();
    }
    rn.classList.add('on');
  } else rn.classList.remove('on');
  // Premios finales: primero se anuncia el premio con un redoble y luego se descubre quién se lo lleva
  const awd = $('awd');
  const awNow = st.ph === 'award' && st.aw && st.aw.list[st.aw.i];
  if (awNow) {
    const a = awNow, d = AWARDS[a.k] || AWARDS.trota, key = `${st.gid}|${st.aw.n}|${st.aw.i}|${st.aw.r}`;
    if (seen.aw !== key) {
      seen.aw = key;
      $('awk').textContent = `Premios finales · ${st.aw.i + 1} de ${st.aw.list.length}`;
      $('awic').innerHTML = MEDAL;
      $('awnm').textContent = d.nm;
      $('awtx').textContent = d.txt;
      if (!st.aw.r) {
        $('awwho').innerHTML = '<span class="awq">¿Quién se lo lleva?</span>';
        $('awv').textContent = '';
        awd.classList.remove('on'); void awd.offsetWidth;
        sfx.drum(T.drum / 1000 - 0.15);
      } else {
        $('awwho').innerHTML = a.ids.map((id) => vcardOf(byId(st, id))).join('');
        $('awv').innerHTML = `${esc(awardUnit(a, d))} · ${st.aw.c ? `+${st.aw.c} ${MON(st)}${a.ids.length > 1 ? ' para cada uno' : ''}` : 'premio de honor'}`;
        sfx.good(); flash('win');
        if (st.aw.c) setTimeout(() => sfx.coin(3), 350);
      }
      awd.classList.toggle('rev', !!st.aw.r);
    }
    awd.classList.add('on');
  } else awd.classList.remove('on');
  // Duelo de dados: los dos dados ruedan a la vez y, al parar, crece el que gana
  const du = $('duelo');
  if (st.ph === 'duelo' && st.du) {
    if (st.du.n !== seen.du) { seen.du = st.du.n; ruedaDuelo(st.du, (id) => byId(st, id)); }
    du.classList.add('on');
  } else du.classList.remove('on');
  // Ruleta
  const ro = $('roul');
  if (st.ph === 'roul' && st.roul) {
    ro.classList.add('on');   // primero se muestra y luego se lanza: la rueda tiene que estar ya en pantalla para girar
    if (st.roul.n !== seen.roul) { seen.roul = st.roul.n; spinWheel(st.roul); }
  } else ro.classList.remove('on');
  // Carrusel: qué minijuego toca
  const cr = $('carr');
  if (st.ph === 'carru' && st.car) {
    cr.classList.add('on');
    if (st.car.n !== seen.car) { seen.car = st.car.n; carga(st.car.id).catch(() => {}); CARRU.gira(cr, { id: st.car.id, l: st.car.l, tit: CARRU.modoTxt(st.car.m, st.pl.length), dura: st.car.b ? 1500 : 2800, quieto: calm(), espera: () => !!S.pause }); }
  } else if (cr.classList.contains('on')) { cr.classList.remove('on'); CARRU.para(); }
  pintaIntro(st);
  for (const id of OVS) { const el = $(id); if (el.classList.contains('on') && !ovWas.includes(id)) el.classList.toggle('swap', ovWas.length > 0); }
  // Fin
  // Fin: primero suben al podio y luego sale el panel abajo, sin taparlo.
  const ov = $('overs');
  if (st.ph === 'over') {
    if (!ov.classList.contains('on') && !overT) {
      overT = setTimeout(() => {
        overT = 0;
        const s2 = S.st;
        if (!s2 || s2.ph !== 'over') return;
        const w = byId(s2, s2.win), eq = !!s2.eq, g = s2.goal, vu = g.k === 'vu', M = MON(s2);
        $('wtitle').textContent = eq ? `¡Ganan ${nmEq(s2, w)}!` : `¡${w.nm} gana!`;
        const av = (p) => Math.max(0.04, Math.min(1, haGanado(s2, p.id) ? 1 : eq ? dadas(s2, p) / g.v : ((Number(p.vu) || 0) + 1 - falta(p.pos) / falta(0)) / g.v));
        $('wsub').textContent = g.k === 'to' ? `Torneo de ${g.v} minijuegos` : g.k === 'tg' ? `Meta de ${g.v} monedas · ronda ${s2.rd}` : vu ? `Meta de ${g.v} vueltas · ronda ${s2.rd}` : `Tras ${g.v} rondas`;
        const mos = s2.pl.map((p) => p.mo), best = Math.max(1, ...mos), med = (p) => (s2.aw?.list || []).filter((a) => a.ids.includes(p.id));
        // Por equipos, una fila por pareja: las dos caras, y los premios de las dos personas juntos
        $('wrank').innerHTML = finalOrder(s2).filter((p, i) => !eq || i % 2 === 0).map((p, i) => {
          const q = eq ? byId(s2, pareja(s2, p.id)) : null, ks = [...new Set([...med(p), ...(q ? med(q) : [])].map((a) => a.k))];
          const aw = ks.map((k) => `<span class="wmed" title="${esc((AWARDS[k] || AWARDS.trota).nm)}">${MEDAL}${esc((AWARDS[k] || AWARDS.trota).nm)}</span>`).join('');
          return `<div class="wrow w${i + 1}${vu ? ' cv' : ''}${q ? ' wpar' : ''}" style="--c:${q ? EQC[equipoDe(s2, p.id)] : esc(p.co)};--i:${i};--w:${Math.round((vu ? av(p) : p.mo / best) * 100)}%"><span class="wpos">${i + 1}</span><span class="wfs"><span class="wface" style="--c:${esc(p.co)}">${face(p)}${i ? '' : CROWN}</span>${q ? `<span class="wface" style="--c:${esc(q.co)}">${face(q)}${i ? '' : CROWN}</span>` : ''}</span>
          <span class="wmid"><b>${esc(nmEq(s2, p))}${!q && titulo(p.ti) ? `<small>${esc(titulo(p.ti))}</small>` : ''}</b><span class="wbar"><i></i></span>${aw ? `<span class="waws">${aw}</span>` : ''}</span>${vu ? `<span class="vlt"><span class="ic">${ICONS.bandera}</span>${Math.min(dadas(s2, p), g.v)}/${g.v}</span>` : ''}<span class="wmo"><span class="num" data-n="${p.mo}">0</span> ${M}</span></div>`;
        }).join('');
        $('wrank').querySelectorAll('.num').forEach((el) => countUp(el, Number(el.dataset.n) || 0, 1100));
        ov.classList.add('on');
        document.body.classList.add('fin');
      }, 2800);
      setTimeout(() => { sfx.win(); flash('win'); }, 900);
      store.del('pa.save'); live.del('h');
    }
  } else { clearTimeout(overT); overT = 0; ov.classList.remove('on'); document.body.classList.remove('fin'); }
}

let dueT = 0;
function ruedaDuelo(du, de) {
  const pa = de(du.a), pb = de(du.b), v = du.v, g = v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1;
  $('duv').className = 'duv';
  $('duv').innerHTML = [pa, pb].map((p, i) => `<div class="dus">${vcardOf(p)}${dieHtml(false, partesPo(p.po).da)}<b class="dun">${v[i]}</b></div>`).join('<span class="x">VS</span>');
  sfx.dice();
  const l = [...$('duv').querySelectorAll('.d3')];
  void $('duv').offsetWidth;
  l.forEach((d, i) => { const [ax, ay] = FACE_ROT[v[i]], c = d.querySelector('.cube'); d.classList.add('hit'); c.style.transform = `rotateZ(${360 + (i ? 9 : -9)}deg) rotateX(${ax + 720}deg) rotateY(${ay + 1080 + i * 360}deg)`; });
  clearTimeout(dueT);
  dueT = setTimeout(() => { $('duv').classList.add('ya'); sfx.pop(); if (g >= 0) { $('duv').querySelectorAll('.dus')[g].classList.add('gana'); $('duv').querySelectorAll('.dus')[1 - g].classList.add('pierde'); sfx.good(); } else sfx.bad(); }, 1330);
}
// En un Reto, las caras de quienes han dicho que gana cada uno, junto a su tarjeta
function pintaApuestas(st) {
  const mg = st.mg; if (mg.mode !== 'reto') return;
  document.querySelectorAll('#mgvs .vteam').forEach((el, i) => {
    const id = mg.tm[i]?.[0], l = Object.keys(mg.ap || {}).filter((k) => mg.ap[k] === id), k = l.join();
    if ((el.dataset.ap || '') === k) return; el.dataset.ap = k;
    el.querySelector('.apus')?.remove();
    if (l.length) { el.insertAdjacentHTML('beforeend', `<span class="apus">${l.map((x) => `<i style="background:${esc(byId(st, x)?.co)}">${face(byId(st, x) || {})}</i>`).join('')}</span>`); sfx.pop(); }
  });
}

let overT = 0;
const WHEEL_COL = ['#3f8cff', '#2fcf76', '#ffb020', '#ff3d7f'];
function drawWheel(labels) {
  const pt = (deg, r) => { const a = deg * Math.PI / 180; return [(Math.sin(a) * r).toFixed(2), (-Math.cos(a) * r).toFixed(2)]; };
  const k = 360 / labels.length;
  $('wheel').innerHTML = labels.map((b, i) => {
    const [x1, y1] = pt(i * k, 100), [x2, y2] = pt(i * k + k, 100), [tx, ty] = pt(i * k + k / 2, 60);
    const fs = String(b).length > 4 ? 26 : 40;
    return `<path d="M0 0 L${x1} ${y1} A100 100 0 0 1 ${x2} ${y2} Z" fill="${WHEEL_COL[i % 4]}" stroke="#1d1b3a" stroke-width="5"/>
      <text x="${tx}" y="${ty}" transform="rotate(${i * k + k / 2} ${tx} ${ty})" text-anchor="middle" dominant-baseline="central" font-family="Lilita One, sans-serif" font-size="${fs}" fill="#fff" stroke="#1d1b3a" stroke-width="5" paint-order="stroke">${esc(b)}</text>`;
  }).join('') + '<circle r="16" fill="#fff" stroke="#1d1b3a" stroke-width="5"/>';
}
// Ruleta de la apuesta (retos) o del modo (fiestas).
function spinWheel(ro) {
  const w = $('wheel'), out = $('roulv');
  const labels = Array.isArray(ro.o) && ro.o.length ? ro.o : ['?'];
  const i = Math.max(0, Math.min(labels.length - 1, ro.i | 0)), k = 360 / labels.length, c = i * k + k / 2;
  $('roultitle').textContent = ro.k === 'mode' ? (esTorneo(S.st) ? '¿Cómo se juega?' : 'Ruleta de la fiesta') : 'Ruleta de la apuesta';
  drawWheel(labels);
  clearTimeout(roulT);
  out.innerHTML = '&nbsp;';
  const from = roulRot, delta = ((-c - roulRot) % 360 + 360) % 360;
  roulRot += 360 * 5 + delta;
  // El giro se anima de forma explícita (antes dependía de que el navegador hubiese pintado ya la rueda parada,
  // y según el dispositivo saltaba directamente al resultado sin girar).
  try { roulAnim?.cancel(); } catch { /* */ }
  roulAnim = null;
  w.style.transition = 'none';
  w.style.transform = `rotate(${roulRot}deg)`;
  if (!calm() && typeof w.animate === 'function') {
    roulAnim = w.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${roulRot}deg)` }], { duration: 1900, easing: 'cubic-bezier(.15,.8,.2,1)', fill: 'backwards' });
  } else if (!calm()) {
    w.style.transform = `rotate(${from}deg)`;
    void w.getBoundingClientRect();
    w.style.transition = '';
    w.style.transform = `rotate(${roulRot}deg)`;
  }
  sfx.spin();
  const v = labels[i];
  const txt = ro.k === 'mode' ? (v === 'Todos' ? '¡Todos contra todos!' : v === '2 vs 2' ? '¡2 contra 2! Equipos al azar' : v === '1 vs 2' ? '¡1 contra 2!' : '¡1 contra 3!') : `¡Se apuestan ${esc(v)} ${COIN}!`;
  out.classList.remove('res');
  roulT = setTimeout(() => { out.innerHTML = txt; out.classList.add('res'); sfx.good(); sfx.coin(3); }, 1950);
}

// Botones de la partida
// Opciones de la tablet: código grande, sonidos, música, gráficos y ayuda
const gfxSync = () => { const q = store.get('pa.gfx') || 'auto'; document.querySelectorAll('.gfx [data-q]').forEach((b) => b.classList.toggle('on', b.dataset.q === q));
  document.querySelectorAll('[data-cal]').forEach((b) => { const y = b.dataset.cal === calN(); b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); });
  document.querySelectorAll('[data-fps]').forEach((b) => { const y = +b.dataset.fps === fpsMax(); b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); });
};
// Móviles y tablets: bajo, medio o alto (calidad.js) y cuántas veces por segundo se dibuja (escala.js). Lo que esté abierto cambia al momento
if (MANO) {
  document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-cal],[data-fps]'); if (!b) return; sfx.tap(); haptic(20); if (b.dataset.cal) calPon(b.dataset.cal); else fpsPon(+b.dataset.fps); gfxSync(); });
  addEventListener('pa-gfx', () => { board?.setQuality?.(); gfxSync(); });
}
const optSync = () => {
  gfxSync();
  $('ocode').textContent = S.code || '····';
  $('ocode').parentElement.hidden = !S.code;
  drawQr($('oqr'), S.code);
  audioSync();
  diagSync();
};
// Línea de diagnóstico de Opciones: cómo va el dibujo en este dispositivo (sirve para saber qué pasa si algo va mal)
const GLVL = ['completa', 'alta', 'sin sombras', 'ligera', 'mínima'];
let diagT = 0;
function diagSync() {
  const el = $('odiag');
  if (!el) return;
  clearInterval(diagT);
  const draw = () => {
    if (!$('opts').classList.contains('on')) { clearInterval(diagT); return; }
    const d = board?.diag?.();
    el.textContent = d ? `${MANO ? '' : `Calidad ${GLVL[d.lvl] || d.lvl}${d.auto ? ' (automática)' : ''} · `}${d.fps || '–'} imágenes por segundo · ${d.w}×${d.h}${d.losses ? ` · motor reiniciado ${d.losses} ${d.losses === 1 ? 'vez' : 'veces'}` : ''}` : '';
  };
  draw();
  diagT = setInterval(draw, 1000);
}
// Sonido y vibración: interruptores y volúmenes iguales en la tablet (Opciones) y en el móvil (Ajustes)
function audioSync() {
  const a = getAudio();
  document.querySelectorAll('[data-tog]').forEach((b) => b.setAttribute('aria-checked', String(!!a[b.dataset.tog])));
  document.querySelectorAll('[data-vol]').forEach((r) => {
    if (document.activeElement !== r) r.value = Math.round(a[r.dataset.vol] * 100);
    r.disabled = !a[r.dataset.vol.replace('Vol', 'On')];
    r.style.setProperty('--v', r.value + '%');
  });
  document.querySelectorAll('[data-vib]').forEach((b) => { b.classList.toggle('on', +b.dataset.vib === a.vibLvl); b.disabled = !a.vibOn; });
  document.querySelectorAll('.vibno').forEach((no) => { no.hidden = canVibrate(); });
}
const musicNow = () => { if (S.mode === 'game') music(S.st); else if (S.mode === 'setup') setMusic('sala'); else if (MANO && (S.mode === 'home' || (S.mode === 'ctrl' && !C.joined))) setMusic('menu'); };
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tog]'), v = e.target.closest('[data-vib]');
  if (t) {
    unlockAudio();
    const k = t.dataset.tog, on = !getAudio()[k];
    setAudio({ [k]: on });
    if (k === 'vibOn' && on) haptic(70);
    if (k === 'sfxOn' && !on) { /* ya no suena nada */ } else sfx.toggle(on);
    if (k === 'musOn') musicNow();
    if (k === 'simOn') { if (S.mode === 'ctrl') { simMovil(); ctrlRoom?.presence({ sy: on ? 1 : 0 }).catch(() => {}); renderCtrl(); } else simSala(); }
    audioSync();
  } else if (v) { setAudio({ vibLvl: +v.dataset.vib }); haptic([80, 60, 80]); sfx.tap(); audioSync(); }
});
document.addEventListener('input', (e) => {
  const r = e.target.closest?.('[data-vol]');
  if (!r) return;
  unlockAudio(); setAudio({ [r.dataset.vol]: r.value / 100 }); r.style.setProperty('--v', r.value + '%');
});
document.addEventListener('change', (e) => { const r = e.target.closest?.('[data-vol]'); if (r && r.dataset.vol === 'sfxVol') sfx.coin(2); });
// Tamaño de los botones del mando (se guarda en cada móvil)
function sizeSync() {
  const z = store.get('pa.bsz') === 'g' ? 'g' : 'n';
  document.body.classList.toggle('bigb', z === 'g');
  document.querySelectorAll('[data-bsz]').forEach((b) => b.classList.toggle('on', b.dataset.bsz === z));
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-bsz]'); if (b) { store.set('pa.bsz', b.dataset.bsz); sizeSync(); sfx.tap(); haptic(20); } });
// Idioma (se guarda en cada aparato; de cambiar los textos se encarga idioma.js). Los nombres de los jugadores no se traducen
const CCi = window.CCi;
if (CCi) {
  const usuarioDe = () => { try { return JSON.parse(localStorage.getItem('pa.cuenta'))?.usuario; } catch (e) { return ''; } };
  CCi.quien = () => [myProf?.nm, usuarioDe(), ...(S.lob || []).map((p) => p.nm), ...(S.st?.pl || []).map((p) => p.nm), ...(C.host?.s?.pl || []).map((p) => p?.nm), ...(C.host?.lob || []).map((p) => p?.nm)].filter((n) => n !== 'Invitado');
  document.querySelectorAll('[data-idioma]').forEach((d) => { d.innerHTML = CCi.LS.map((l) => `<button class="chip" data-lang="${l}" lang="${l}" translate="no">${CCi.NM[l]}</button>`).join(''); });
  const pinta = () => document.querySelectorAll('[data-lang]').forEach((b) => { const on = b.dataset.lang === CCi.lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); pinta(); addEventListener('cc-idioma', pinta);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b && b.dataset.lang !== CCi.lang) { sfx.tap(); haptic(20); CCi.cambia(b.dataset.lang); } });
}
sizeSync();
// Gráficos: cada aparato tiene los suyos. Se eligen en Opciones y, en el móvil, también en las de la partida; lo que esté abierto cambia al momento
document.querySelectorAll('.gfx').forEach((s) => { s.onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; store.set('pa.gfx', b.dataset.q); for (let i = 1; i <= 4; i++) store.del('pa.ktq' + i); for (const g of MINIGAMES) store.del('pa.mgq.' + g.id); board?.setQuality?.(b.dataset.q, true); dispatchEvent(new CustomEvent('pa-gfx', { detail: b.dataset.q })); sfx.tap(); haptic(20); gfxSync(); diagSync(); }; });
function openOpts() { sfx.open(); $('bPriv').hidden = !PACK.permiso.hay(); $('opts').dataset.w = S.mode; optSync(); sizeSync(); $('opts').classList.add('on'); $('optbody').scrollTop = 0; }
$('bOpts').onclick = openOpts;
$('bUpd').addEventListener('click', () => sfx.tap());   // (lo que hace está en app.js)
$('optX').onclick = () => { sfx.close(); $('opts').classList.remove('on'); };
$('opts').onclick = (e) => { if (e.target === $('opts')) $('opts').classList.remove('on'); };
$('bHelp').onclick = () => { $('opts').classList.remove('on'); openHelp(); };
$('bHelpHome').onclick = () => openHelp();
$('bPriv').onclick = () => { sfx.tap(); PACK.permiso.abre(); };
$('opts').addEventListener('click', (e) => { const b = e.target.closest('[data-legal]'); if (b) abreLegal(b.dataset.legal, sfx); });

// ---------- Ayuda: casillas, objetos y reglas ----------
// Ayuda (la usan la tablet y la pestaña Ayuda del móvil)
const HT = { tab: 'go', cache: {} };
const HTABS = [['go', 'Empezar'], ['reg', 'Reglas'], ['cas', 'Casillas'], ['obj', 'Objetos'], ['min', 'Minijuegos']];
const HQ = [
  ['fx', 'Entra con tu móvil', 'La pantalla grande es el tablero y cada móvil, un mando. Entra en la sala y pulsa «¡Listo!»: hasta que no estéis todos, no se puede empezar.'],
  ['home', 'Tira los dados', 'Cuando te toque, toca los dos dados en tu móvil. Si sacas dobles, andas, caes en tu casilla y luego tiras un dado más. En los cruces eliges camino: el corto tiene más peligros.'],
  ['obj', 'Junta monedas', 'Azules y doradas dan, rojas quitan. Al pasar por la Salida cobras, y en las tiendas compras objetos para fastidiar.'],
  ['baile', 'Gana los minijuegos', `Cada ${PARTY_EVERY} rondas hay Fiesta para todos y reparte muchas monedas. Tu móvil te dice qué botones usar.`],
  ['eye', 'Cumple tu misión', 'Tu móvil te da una misión que solo ves tú. Si la cumples, cobras. ¡No la enseñes!'],
];
const has1 = () => MINIGAMES.some((g) => !g.wip && g.md.includes('1vN'));
function helpPart(t) {
  if (HT.cache[t]) return HT.cache[t];
  let h = '';
  if (t === 'go') h = `<div class="hq">${HQ.map(([ic, a, b], i) => `<div class="hqc"><em>${i + 1}</em><span class="ic">${ICONS[ic]}</span><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join('')}</div>${ownNet() ? `<div class="hqs"><span class="ic">${ICONS.wifi}</span><b>Sin internet también se juega</b><p>Hace falta la app en la pantalla grande. Conecta todos los aparatos a la misma wifi, aunque no tenga internet, o a la red que comparta un móvil, y escanea el código QR.</p><p>Si tu móvil también tiene la app, lo que ganes se guarda y se suma a tu cuenta cuando vuelva internet.</p><p>Si un Android no encuentra la pantalla, apaga sus datos móviles mientras jugáis.</p></div>` : ''}`;
  else if (t === 'reg') h = `
      <h3>La partida</h3>
      <ul class="rules">
        <li>Gana quien llegue antes a la meta de Monedas Doradas ${COIN}, quien tenga más al acabar las rondas o quien complete antes las vueltas a la isla (se elige al crear la partida).</li>
        <li>En cada turno se tiran ${DICE} dados. Si salen iguales (dobles), andas y caes en tu casilla como siempre, y después tiras un dado más para moverte otra vez.</li>
        <li>Cada vez que pasas por la Salida cobras ${PASS_BONUS} ${COIN}. En la cima del volcán puedes bajar en tirolina por ${ZIP_COST} ${COIN} y llegas directo a la Salida.</li>
        <li>Al final de la vuelta el camino se mete bajo el mar por el túnel de cristal: tiene su propia tienda, el submarino, y tiburones sueltos.</li>
        <li>Los atajos ahorran de 5 a 10 casillas, pero tienen tiburones, arenas movedizas y desprendimientos.</li>
        <li>El cofre del tesoro se abre al pasar por su casilla y vale más cada ronda.</li>
        <li>Las monedas que se pierden en casillas malas, la tirolina y parte de los robos y trampas van al Botín (como mucho ${POT_MAX}). Está a mitad de camino, donde pasa todo el mundo: quien cae en su casilla se lo lleva todo.</li>
      </ul>
      <h3>Formas de jugar</h3>
      <ul class="rules">
        <li><b>Torneo de minijuegos:</b> sin tablero. Se juegan 5, 10 o 15 minijuegos seguidos, cada puesto da puntos y al final hay podio. Si hay empate en lo más alto, lo decide un minijuego más.</li>
        <li><b>Por equipos:</b> toda la partida dos contra dos, con las monedas de cada pareja en común. Si sois dos, vais juntos contra dos bots.</li>
        <li><b>Parejas:</b> en los minijuegos de dos contra dos pueden salir al azar, ir rotando o ser siempre las mismas.</li>
        <li>Todo se elige en «Ajustes de la partida», antes de empezar.</li>
      </ul>
      <h3>Récords y reto del día</h3>
      <ul class="rules">
        <li>El juego guarda tu mejor marca en cada minijuego. Si la superas, tu móvil te avisa y sale una cinta en el podio. Las versiones sorpresa no cuentan.</li>
        <li>En los minijuegos de una persona contra el resto, el récord son las veces que ganas seguidas.</li>
        <li>En el entrenamiento hay un reto distinto cada día: un minijuego con una marca que superar.${hayCuentas() ? ` Con una cuenta, la primera vez que lo consigues ganas ${MARCAS.PREMIO} Cocotazos.` : ''}</li>
      </ul>
      <h3>Misiones secretas</h3>
      <ul class="rules">
        <li>Cada jugador tiene una misión que solo aparece en su móvil: salen dos y se queda con la que quiera. Hay ${Object.keys(MISSIONS).length} distintas.</li>
        <li>Al cumplirla cobra de 5 a 11 ${COIN} y se anuncia en la pantalla grande; al acabar la ronda le salen otras dos.</li>
        <li>Si alguien mira tu móvil, toca la misión para taparla.</li>
      </ul>
      ${hayCuentas() ? `<h3>Misiones de tu cuenta</h3>
      <ul class="rules">
        <li>Con una cuenta tienes 3 misiones cada día y 3 cada semana. Están en el botón de arriba del inicio y dan Cocotazos ${COCO}, que se guardan en tu cuenta.</li>
        <li>En la tienda, justo al lado, los cambias por animales, ropa, auras, marcos, bailes, dados y piezas para tu podio. Cada lunes salen ocho cosas, tres de ellas de un mismo tema, y cada mes llegan seis nuevas. Es solo para lucir: no da ventaja en la partida.</li>
        <li>Los logros son retos largos. Cada uno te da un título para poner bajo tu nombre y algunos, además, algo que no se vende.</li>
        <li>Cuentan en las partidas, también con bots. En el entrenamiento, no.</li>
      </ul>` : ''}
      <h3>Eventos de la isla</h3>
      <ul class="rules">
        <li><b>Erupción:</b> caen bolas de lava y esas casillas arden durante ${ISLE.volcan.rounds} rondas.</li>
        <li><b>Marea alta:</b> el agua tapa la playa y el muelle durante ${ISLE.marea.rounds} rondas; quien cae ahí pierde 3 ${COIN}.</li>
        <li><b>Lluvia de monedas:</b> salen montones por toda la isla y se cogen al pasar por encima.</li>
        <li><b>Mercadillo:</b> las tiendas venden a mitad de precio durante ${ISLE.rebajas.rounds} rondas.</li>
        <li><b>Niebla:</b> durante ${ISLE.niebla.rounds} rondas no se ve qué hay en cada casilla hasta que alguien cae en ella. Las tiendas, los cruces y el Botín sí se ven.</li>
        <li><b>Terremoto:</b> un montón de casillas cambian de sitio y así se quedan hasta el final de la partida.</li>
        <li><b>Desfile de cangrejos:</b> cruzan el camino por varios sitios durante ${ISLE.desfile.rounds} rondas. Quien llega hasta ellos se para ahí y sigue en su próximo turno.</li>
      </ul>
      <h3>El cangrejo gigante</h3>
      <ul class="rules">
        <li>Tres casillas de la isla lo despiertan. Sale dos veces como mucho en cada partida, y después esas casillas se apagan.</li>
        <li>Si ya va más de la mitad de la partida y no ha salido, aparece sin que nadie lo llame.</li>
        <li>Se juega contra él todos a la vez, en uno de sus tres minijuegos. Si lo vencéis, cada persona cobra ${JEFE[0]} ${COIN}, y quien más ayuda, ${JEFE[1]} más. Si se escapa, no cobra nadie.</li>
      </ul>
      <h3>De noche</h3>
      <ul class="rules">
        <li>En la isla se hace de noche cada cierto tiempo. Mientras dura, los tréboles dan ${TREBOL[1]} ${COIN} en vez de ${TREBOL[0]} y la Ardilla ladrona roba dos objetos en vez de uno.</li>
      </ul>
      <h3>Recta final</h3>
      <ul class="rules">
        <li>Llega en las ${RECTA_RD} últimas rondas, cuando alguien tiene el ${RECTA * 100} % de la meta de monedas o cuando alguien empieza su última vuelta. Cambian la música y el cielo, el volcán echa humo y se encienden las antorchas. Las monedas valen lo mismo que siempre.</li>
      </ul>
      <h3>Fiestas y retos</h3>
      <ul class="rules">
        <li>Cada ${PARTY_EVERY} rondas hay Fiesta: un minijuego para todos. Una ruleta decide cómo se juega: con 4 jugadores, todos contra todos, 2 contra 2 o 1 contra 3; con 3, todos contra todos o 1 contra 2. Va solo quien lleve más monedas. Con 2 jugadores no hay ruleta: siempre es 1 contra 1.</li>
        <li>Premios: ${FFA_PRIZES[4].join(' / ')} con 4 jugadores, ${FFA_PRIZES[3].join(' / ')} con 3 y ${FFA_PRIZES[2].join(' / ')} con 2. En 2 contra 2, ${TEAM_PRIZE} a cada ganador. ${has1() ? `En uno contra todos, ${SOLO_PRIZE} si gana el que va solo o ${TRIO_PRIZE} a cada uno del equipo.` : ''} Si varios empatan, se reparten los premios de sus puestos.</li>
        <li>Luego pasa un carrusel con los minijuegos y la flecha se para en el que toca.</li>
        <li>En los Retos eliges rival para un 1 contra 1 y la ruleta decide cuántas monedas os jugáis. Quien no juega dice en su móvil quién va a ganar: acertar da ${ACIERTO} ${COIN} y fallar no quita nada.</li>
        <li>Al final hay tres premios, distintos en cada partida: salen de una lista de ${Object.keys(AWARDS).length}, como más minijuegos ganados, más Retos ganados, más dobles o más casillas malas. Jugando por rondas dan ${AWARD_COINS} ${COIN} cada uno.</li>
      </ul>
      <h3>Si no distingues bien los colores</h3>
      <ul class="rules"><li>En Opciones puedes poner «Símbolos además de colores»: sale una forma junto a cada color en los equipos, las pinzas, los loros, las madrigueras y los cruces. Basta con que lo ponga una persona para que lo vea toda la sala.</li></ul>
      <h3>Si un móvil se desconecta</h3>
      <ul class="rules"><li>Un bot juega por él hasta que vuelva. Para volver, abre el juego en ese móvil, toca «Jugar» y «Volver a la partida anterior»: sigue con su animal. En mitad de un minijuego hay una cuenta atrás de 3 segundos antes de devolverle el mando.</li></ul>`;
  else if (t === 'cas') {
    const icon = (k) => { const c = document.createElement('canvas'); c.width = c.height = 256; drawIcon(c.getContext('2d'), k); return c.toDataURL(); };
    const order = ['S', 'L', 'G', 'N', 'R', 'H', 'I', 'F', 'O', 'T', 'C', 'P', 'A', 'B', 'W', 'K', 'Y', 'V', 'D', 'J', 'U', 'Q', 'E', 'X', 'Z', 'c'];
    h = `<div class="hgrid">${order.filter((k) => SQ[k]).map((k) => `<div class="hitem"><img src="${icon(k)}" alt=""><div><b>${esc(SQ[k].nm)}</b><span>${esc(SQ[k].txt)}</span></div></div>`).join('')}</div>`;
  } else if (t === 'obj') h = `<p class="muted" style="margin:0">Al caer o pasar por una tienda compras todo lo que quieras, hasta llevar ${MAX_CARDS}. Se usan al empezar tu turno, antes de tirar, y puedes usar varios. El escudo se pone solo.</p>
      <p class="muted" style="margin:0">El precio depende de cómo se gane la partida. Cada ${SUBE.cada} rondas sube un poco, hasta el doble como mucho, y el Robo, la Trampa y el Dado extra se hacen más fuertes. Además, cada compra encarece ese objeto para todos durante esas rondas: quien llega antes paga menos.</p>
      <div class="hgrid wide">${Object.entries(CARDS).map(([k, c]) => `<div class="hitem">${cardIcon(k)}<div><b>${esc(c.nm)}</b><em class="hpr"><i>${c.mo} ${COIN}</i>${c.vu === c.mo ? '' : `<i>Por vueltas: ${c.vu} ${COIN}</i>`}</em><span>${esc(c.txt)}</span></div></div>`).join('')}</div>`;
  else h = `<p class="muted" style="margin:0">La primera vez que juegas a cada uno se ve una partida de ejemplo de 20 segundos, con el juego y el mando (30 si es uno contra los demás, porque enseña las dos partes). Cuando ya lo conocéis todos, sale una explicación de 8 segundos. De vez en cuando toca la versión sorpresa.</p>
      <div class="hgrid wide">${MINIGAMES.filter((g) => !g.wip).map((g) => `<div class="hitem"><div><b>${esc(g.nm)}</b><span>${esc(g.txt)}<br><i>${MD_TX(g.md)}. ${esc(POSE_TXT[g.pose] || '')}</i>${g.vr ? `<br><strong>Sorpresa · ${esc(g.vr.nm)}:</strong> ${esc(g.vr.txt)}` : ''}</span></div></div>`).join('')}</div>`;
  return (HT.cache[t] = h);
}
const HIC = { go: 'play', reg: 'libro', cas: 'dado', obj: 'bolsa', min: 'mando' };   // en el móvil, primero el interruptor de los consejos y las pestañas con su icono
const helpHtml = () => `${MANO ? guiaFila() : ''}<div class="htabs">${HTABS.map(([k, n]) => `<button data-ht="${k}" class="${HT.tab === k ? 'on' : ''}">${MANO ? icon(HIC[k]) : ''}${n}</button>`).join('')}</div><div class="hpart">${helpPart(HT.tab)}${!MANO && HT.tab === 'go' ? guiaBoton() : ''}</div>`;
document.addEventListener('click', (e) => {
  const q = e.target.closest('[data-gpon]');
  if (q) { guiaPon(q.dataset.gpon === '1'); sfx.toggle(guiaOn()); haptic(20); toast(guiaOn() ? 'Consejos encendidos' : 'Consejos quitados'); if ($('help').classList.contains('on')) $('helpBody').innerHTML = helpHtml(); else renderCtrl(); return; }
  const b = e.target.closest('[data-ht]');
  if (!b || HT.tab === b.dataset.ht) return;
  HT.tab = b.dataset.ht; sfx.tap();
  if ($('help').classList.contains('on')) { $('helpBody').innerHTML = helpHtml(); $('help').querySelector('.helpbox').scrollTop = 0; } else renderCtrl();
});
function openHelp() {
  sfx.open();
  $('helpBody').innerHTML = helpHtml();
  $('help').classList.add('on');
}
$('helpX').onclick = () => { sfx.close(); $('help').classList.remove('on'); };
$('help').onclick = (e) => { if (e.target === $('help')) $('help').classList.remove('on'); };
$('bMenu').onclick = () => { sfx.open(); $('quit').classList.add('on'); };
$('bQuitNo').onclick = () => { sfx.close(); $('quit').classList.remove('on'); };
$('bQuitYes').onclick = () => { $('quit').classList.remove('on'); wipe(() => { exitGame(); }); };
$('bHome').onclick = () => { PACK.anuncio(); store.del('pa.save'); exitGame(); };
$('bAgain').onclick = () => {
  sfx.go(); PACK.anuncio();
  const old = S.st;
  const pl = old.pl.map((p) => ({ id: p.id, nm: p.nm, ...lleva(p), ty: p.ty, cid: p.cid }));
  S.st = newGame(pl, old.goal, PACK.conPack({ ...(old.op || S.op), off: S.op.off }, pl.length));
  S.st.hace = jugados(); ponSabidos(S.st);
  $('overs').classList.remove('on');
  startGameView();
};
// «Volver a la sala»: la misma gente y el mismo código, pero se puede cambiar todo antes de empezar otra partida
$('bLobby').onclick = () => {
  const old = S.st;
  if (!old) return;
  sfx.whoosh(); PACK.anuncio();
  wipe(() => {
    clearInterval(loopId);
    store.del('pa.save'); live.del('h');
    S.lob = old.pl.filter((p) => !S.rel?.includes(p.id)).map((p) => ({ id: p.id, nm: p.nm, ...lleva(p), ty: p.ty, cid: p.cid, rdy: false }));   // sin los bots que se sumaron para completar los equipos
    S.st = null; S.allR = false;
    renderSetup();
  });
};
function exitGame() {
  clearInterval(loopId);
  mgRunning = 0;   // si se sale en mitad de un minijuego, al continuar la partida ese minijuego vuelve a empezar
  S.st = null; guiaMesa($('hguia'), null);
  leaveHostRoom();
  S.code = '';
  live.del('h');
  renderHome();
}

// ======================================================================
// Editor del animal
// ======================================================================
const ED = { p: null, ok: null, no: null, prev: null };
const COLOR_NM = ['Rosa', 'Azul', 'Verde', 'Ámbar', 'Morado', 'Turquesa', 'Naranja', 'Negro'];
const EDT = [['an', 'Animal'], ['co', 'Color'], ['ro', 'Ropa'], ['h', 'Cabeza'], ['e', 'Gafas'], ['n', 'Cuello'], ['au', 'Aura'], ['ma', 'Marco']];
// El baile, el podio, el dado y el título van aparte: arriba se elige qué parte, y el podio tiene sus dos piezas
const EDG = [['est', 'Estilo', EDT], ['ba', 'Baile'], ['po', 'Podio', [['pb', 'Base'], ['pa', 'Adorno']]], ['da', 'Dado'], ['ti', 'Título']];
const edG = (k) => EDG.find(([g, , l]) => g === k || l?.some(([x]) => x === k))[0], DEPO = Object.fromEntries(JUNTAS.map((k) => [k, k]));
const DE_TIENDA = { ro: 'Sudadera', au: 'Sin aura', ma: 'Sin marco' };   // huecos que solo se llenan con la tienda
const edLista = (k) => (k === 'ti' ? [{ id: 'no', nm: 'Sin título' }, ...logros().filter((l) => l.ok).map((l) => ({ id: l.id, nm: l.ti }))] : LIBRES[k] ? [...LIBRES[k], ...deHueco(k).filter((x) => tiene(x.id))] : [...(LISTS[k] || [{ id: 'no', nm: DE_TIENDA[k] }]), ...deHueco(k).filter((x) => tiene(x.id))]);
// Lo que aún no se tiene de cada parte (cómo se consigue lo dice la vitrina del móvil)
const edFaltan = (k) => (k === 'ti' ? logros().filter((l) => !l.ok).map((l) => ({ id: l.id, nm: l.ti, x: l.x })) : deHueco(k).filter((x) => haSalido(x) && !tiene(x.id)));
$('edbox').innerHTML = `<canvas id="edcv" aria-label="Vista previa del animal"></canvas><div class="opts">
  <h2 id="edtitle"></h2>
  <div class="ednr"><label for="ednm">Nombre</label><input type="text" id="ednm" maxlength="14" autocomplete="off" spellcheck="false"></div>
  <div class="edtabs edg">${EDG.map(([k, n]) => `<button data-eg="${k}">${n}</button>`).join('')}</div>
  ${EDG.filter((x) => x[2]).map(([g, , l]) => `<div class="edtabs" data-g="${g}">${l.map(([k, n]) => `<button data-et="${k}">${n}</button>`).join('')}</div>`).join('')}
  <div class="edgrid" id="edgrid"></div>
  <div class="edbtns"><button class="btn pink" id="edok">Guardar</button><button class="btn small" id="edrnd">Al azar</button><button class="btn small" id="edno">Cancelar</button></div></div>`;
// En el móvil hay otro editor: una lista con flechas en vez de pestañas, y el animal se gira con el dedo
const EDM = MANO ? montaEditor({ esc, sfx, toca: () => haptic(10), Preview, retrato: (p, w) => portrait(p, w), mini: (p, k, v) => edMini(k, v, p), limpia: (p) => cleanProfile(p), lista: (k) => edLista(k), faltan: (k) => edFaltan(k), cuenta: () => !!cartera(), colores: COLORS, nombres: COLOR_NM, azar: (l) => pick(l), colorAzar }) : null;
function openEditor(p, title, ok, no) {
  if (EDM) return EDM.abre(p, title, ok, no);
  ED.p = cleanProfile(p); ED.ok = ok; ED.no = no;
  $('edtitle').textContent = title;
  $('ednm').value = ED.p.nm;
  $('edbox').classList.toggle('ticta', !!cartera());
  $('edmodal').classList.add('on');
  ED.tab = 'an';
  if (!ED.prev) { try { ED.prev = new Preview($('edcv')); } catch (e) { console.error(e); } }
  edRender();
}
// Al cerrar el editor se suelta el motor de su vista previa (cada motor abierto de más le quita memoria al tablero).
function closeEditor() {
  $('edmodal').classList.remove('on');
  if (!ED.prev) return;
  try { ED.prev.dispose(); } catch { /* */ }
  ED.prev = null;
  const cv = $('edcv');
  if (cv) cv.replaceWith(cv.cloneNode(false));
}
// Cada opción lleva su dibujo: el animal con esa prenda puesta. Se dibujan de una en una para no parar el móvil.
function edLook(k, v, p) {
  if (DEPO[k]) return { ...p, po: juntaPo({ ...partesPo(p.po), [DEPO[k]]: v }) || 'clasico_x_no' };
  if (k === 'an' || k === 'co' || k === 'ma') return { ...p, [k]: v };
  return { an: p.an, co: p.co, h: 'no', e: 'no', n: 'no', [k]: v };
}
/** El dibujo de una opción: { u: imagen, m: su marco, si es un marco }. */
function edMini(k, v, p) {
  const lk = edLook(k, v, p);
  return { u: portrait(lk, k === 'ba' ? 'ba' : k === 'da' ? 'da' : DEPO[k] ? 'po' : ['ro', 'au', 'n'].includes(k) ? 2 : k !== 'ma'), m: k === 'ma' ? marco(lk) : null };
}
function edRender() {
  const k = ED.tab, g = edG(k), liso = k === 'co', list = liso ? [] : edLista(k), lleva1 = DEPO[k] ? partesPo(ED.p.po)[DEPO[k]] : ED.p[k] || 'no';
  $('edbox').querySelectorAll('[data-et]').forEach((b) => b.classList.toggle('on', b.dataset.et === k));
  $('edbox').querySelectorAll('[data-eg]').forEach((b) => b.classList.toggle('on', b.dataset.eg === g));
  $('edbox').querySelectorAll('[data-g]').forEach((b) => { b.hidden = b.dataset.g !== g; });
  $('edgrid').classList.toggle('txt', k === 'ti'); $('edgrid').classList.toggle('liso', liso);
  $('edgrid').innerHTML = list.map((o) => `<button class="edit${lleva1 === o.id ? ' on' : ''}" data-v="${o.id}" aria-pressed="${lleva1 === o.id}">${k === 'ti' ? '' : `<span class="edim"></span>`}<b>${esc(o.nm)}</b></button>`).join('') + (cartera() && !liso ? `<p class="edmas">${k === 'ti' ? 'Cada logro de tu Perfil da un título' : `Consigue más en la tienda${LIBRES[k] ? ' y con los logros de tu Perfil' : ''}`}</p>` : '');
  if (liso) edPaleta();
  const my = ED.n = (ED.n || 0) + 1, cells = [...$('edgrid').querySelectorAll('.edim')];
  let i = 0;
  const step = () => {
    if (my !== ED.n || !ED.prev || i >= cells.length || liso) return;
    const { u, m } = edMini(k, list[i].id, ED.p);
    if (u) cells[i].innerHTML = `<img${m ? ` class="${m.c}" style="${esc(m.s)}"` : ''} src="${u}" alt="">`;
    i++;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  edPrev();
}
// «Color» es una paleta: se arrastra el dedo y el animal se va pintando. El podio va siempre a juego con él.
function edPaleta() {
  let t = 0, luego = 0;
  paleta($('edgrid'), {
    color: ED.p.co, vivos: COLORS.map((c, i) => [c, COLOR_NM[i]]),
    cambia(c, fin) {
      ED.p.co = c;
      clearTimeout(luego); const falta = 90 - (performance.now() - t), pinta = () => { t = performance.now(); if (ED.p && ED.tab === 'co') edPrev(); };   // el dibujo se rehace como mucho once veces por segundo
      if (fin || falta <= 0) pinta(); else luego = setTimeout(pinta, falta);
      if (fin) sfx.tap();
    },
  });
}
// La vista previa: en «Baile» baila y en «Podio» se aleja para que se vea entero
function edPrev() {
  const da = ED.tab === 'da', pod = !!DEPO[ED.tab] && !da, ba = ED.tab === 'ba';
  ED.prev?.setProfile(pod ? { ...ED.p, po: soloPodio(ED.p.po) } : da ? { ...ED.p, po: '' } : ED.p);
  ED.prev?.modo(ba ? ED.p.ba : '', pod, da ? partesPo(ED.p.po).da : '');
  if (ED.prev) ED.prev.cheer = ba && !cosa(ED.p.ba) ? 1.5 : 0;
}
$('edbox').onclick = (e) => {
  const g = e.target.closest('[data-eg]'), t = e.target.closest('[data-et]'), b = e.target.closest('.edgrid [data-v]');
  if (g) { ED.tab = EDG.find(([k]) => k === g.dataset.eg)[2]?.[0][0] || g.dataset.eg; sfx.tap(); $('edgrid').scrollTop = 0; edRender(); return; }
  if (t) { ED.tab = t.dataset.et; sfx.tap(); $('edgrid').scrollTop = 0; edRender(); return; }
  if (!b) return;
  if (DEPO[ED.tab]) ED.p.po = juntaPo({ ...partesPo(ED.p.po), [DEPO[ED.tab]]: b.dataset.v }); else ED.p[ED.tab] = b.dataset.v;
  sfx.tap();
  $('edgrid').querySelectorAll('[data-v]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  edPrev();
};
$('ednm').oninput = () => { ED.p.nm = $('ednm').value; };
$('edrnd').onclick = () => { const { nm, ti } = ED.p; ED.p = { nm }; for (const k of [...EDT.map((x) => x[0]), 'ba']) ED.p[k] = k === 'co' ? colorAzar() : pick(edLista(k)).id; const po = {}; for (const k in DEPO) po[DEPO[k]] = pick(edLista(k)).id; ED.p.po = juntaPo(po); ED.p.ti = ti; sfx.pop(); edRender(); };
$('edok').onclick = () => {
  const p = cleanProfile({ ...ED.p, nm: $('ednm').value });
  closeEditor();
  sfx.good();
  ED.ok?.(p);
};
$('edno').onclick = () => { closeEditor(); ED.no?.(); };

// ======================================================================
// Mando del móvil
// ======================================================================
// Lo que ha salido: «4 + 4 = 8 · ¡dobles!», «3 + 5 = 8» o «¡5!» (el dado extra de los dobles va aparte)
function diceTxt(d) {
  const v = d.v.map(Number), sum = v.reduce((a, b) => a + b, 0);
  if (v.length > 3) return d.d ? `${sum} · ¡dobles!` : `¡${sum}!`;   // con tantos dados, solo la suma: los números ya se ven
  if (d.d) return `${v.join(' + ')} = ${sum} · ¡dobles!`;
  return v.length > 1 ? `${v.join(' + ')} = ${sum}` : `¡${sum}!`;
}
// Dado 3D (un cubo de CSS): flota mientras espera, y al tirar gira y cae en su número.
const FACE_ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// da: el diseño de la tienda, si lleva
const dieHtml = (tap, da = '') => `<button class="d3${tap ? ' idle" data-roll aria-label="Tirar el dado"' : '" disabled aria-hidden="true"'}${da && da !== 'no' ? ` data-da="${da}"` : ''}><span class="sh"></span><span class="jump"><span class="tilt"><span class="cube">${
  [1, 2, 3, 4, 5, 6].map((n) => `<span class="f f${n}">${Array.from({ length: 9 }, (_, i) => (PIPS[n].includes(i) ? '<i></i>' : '<b></b>')).join('')}</span>`).join('')}</span></span></span></button>`;
const DIE = { key: '', t: 0 };
// Reacciones que se mandan desde el móvil y salen en grande encima del animal.
function diceOff() { clearTimeout(DIE.t); DIE.key = ''; $('cdice').hidden = true; }
// Encima de los dados de CSS se dibujan los de verdad (dados.js). Si el aparato no puede con el 3D, se quedan los sencillos
let tapete = null, sin3d = 0;
function dados3d() {
  if (sin3d > 2) return;
  try { if (!tapete || tapete.fin) { if (tapete) sin3d++; tapete = new Tapete($('cdwrap')); } tapete.mira(); } catch (e) { sin3d = 9; console.warn(e); $('cdwrap').classList.remove('gl'); }
}
function dadosFuera() { tapete?.quita(); tapete = null; sin3d = 0; $('cdwrap').innerHTML = ''; DIE.key = ''; }
function ctrlDice(s, mine) { dadosMando(s, mine); $('cdice').classList.toggle('conres', MANO && !!$('cdres').textContent); }
function dadosMando(s, mine) {
  const box = $('cdice'), wrap = $('cdwrap'), lab = $('cdlabel'), res = $('cdres');
  const myTurn = s.ph === 'ask' && s.pr && s.pr.k === 'turn' && mine && s.pr.p === mine.id;
  const du = s.ph === 'duelo' && s.du && mine ? [s.du.a, s.du.b].indexOf(mine.id) : -1;
  if (du >= 0) s = { ...s, ph: 'dice', dice: { n: 'd' + s.du.n, p: mine.id, v: [s.du.v[du]] } };   // tu dado del duelo rueda también en tu móvil
  const rolled = (s.ph === 'dice' || s.ph === 'move') && s.dice && Array.isArray(s.dice.v);
  box.hidden = false;
  box.classList.toggle('off', !myTurn && !rolled);
  if (!myTurn && !rolled) {
    // No es tu turno: el dado se ve, pero apagado
    if (DIE.key !== 'w' && !(DIE.key.startsWith('r') && s.ph !== 'ask')) {
      clearTimeout(DIE.t); DIE.key = 'w';
      wrap.innerHTML = dieHtml(false, partesPo(mine.po).da).repeat(MANO ? DICE : 1); wrap.dataset.n = MANO ? DICE : 1; res.textContent = '';
    }
    dados3d();
    if (DIE.key === 'w') lab.textContent = s.ph === 'ask' && s.pr?.p === mine.id ? 'Elige abajo' : s.ph === 'tcin' && s.tn?.p === mine.id ? '¡Te toca! Prepárate…' : 'Espera tu turno';
    return;
  }
  if (myTurn) {
    const f = Array.isArray(s.pr.f) ? s.pr.f.map(Number).filter((x) => FACE_ROT[x]) : [], n = s.pr.x ? 1 : Math.max(1, Math.min(MAX_DICE, Number(s.pr.n) || DICE)), key = 'i' + s.pr.id;
    const waiting = (C.sent === s.pr.id && Date.now() - C.sentAt < 4000) || !!C.host?.pz;
    if (DIE.key !== key) {
      clearTimeout(DIE.t); DIE.key = key;
      wrap.innerHTML = dieHtml(true, partesPo(mine.po).da).repeat(n); wrap.dataset.n = n;
      wrap.querySelectorAll('.d3').forEach((d, i) => { if (i >= n - (Number(s.pr.e) || 0)) d.dataset.ex = 1; if (i >= f.length) return; d.dataset.v = f[i]; d.dataset.tr = 1; d.classList.remove('idle'); const [ax, ay] = FACE_ROT[f[i]]; d.querySelector('.cube').style.transform = `rotateX(${ax}deg) rotateY(${ay}deg)`; });
      res.textContent = '';
    }
    lab.textContent = C.host?.pz ? 'Partida en pausa' : waiting ? '¡Allá va!' : s.pr.x ? '¡Dado extra por los dobles! Tócalo' : n > 1 ? '¡Te toca! Toca los dados' : '¡Te toca! Toca el dado';
    wrap.querySelectorAll('.d3').forEach((d) => { d.disabled = waiting || !C.live; });
    dados3d();
    return;
  }
  const v = s.dice.v.map(Number).filter((x) => FACE_ROT[x]).slice(0, MAX_DICE);
  const key = 'r' + s.dice.n;
  if (DIE.key === key || !v.length) { dados3d(); return; }
  const fresh = s.ph === 'dice';      // si llegamos cuando ya se mueve, se enseña el resultado sin animación
  const keepDice = DIE.key.startsWith('i') && wrap.querySelectorAll('.d3').length === v.length;
  clearTimeout(DIE.t); DIE.key = key;
  const who = s.pl.find((q) => q.id === s.dice.p);
  const isMine = !!(mine && who && who.id === mine.id);
  lab.textContent = isMine ? 'Tu tirada' : `Tira ${who ? who.nm : ''}`;
  if (!keepDice) { wrap.innerHTML = dieHtml(false, partesPo((who || mine)?.po).da).repeat(v.length); wrap.dataset.n = v.length; }
  const txt = diceTxt(s.dice);
  wrap.querySelectorAll('.d3').forEach((d, i) => {
    d.dataset.v = v[i]; if (i < (s.dice.f || 0)) d.dataset.tr = 1; else if (i >= v.length - (Number(s.dice.e) || 0)) d.dataset.ex = 1;
    const cube = d.querySelector('.cube'), [ax, ay] = FACE_ROT[v[i]], rz = Math.round((Math.random() - 0.5) * 30);
    d.disabled = true; d.removeAttribute('data-roll');
    d.classList.remove('idle', 'hit', 'pre');
    cube.style.transition = 'none';
    cube.style.transform = fresh ? 'rotateZ(0deg) rotateX(0deg) rotateY(0deg)' : `rotateZ(${rz}deg) rotateX(${ax}deg) rotateY(${ay}deg)`;
    if (!fresh) return;
    void cube.offsetWidth;
    d.classList.add('hit');
    cube.style.transition = '';
    cube.style.transform = `rotateZ(${rz + 360}deg) rotateX(${ax + 720}deg) rotateY(${ay + 1080 + i * 360}deg)`;
  });
  dados3d();
  res.textContent = fresh ? '' : txt;
  if (!fresh) return;
  sfx.dice();
  DIE.t = setTimeout(() => { res.textContent = txt; box.classList.toggle('conres', MANO); sfx.pop(); if (isMine) { haptic(40); } }, 1330);
}

// Sala de espera en el móvil: tu animal, quién más hay, a qué se va a jugar, «¡Listo!» y saludos para la pantalla grande
function lobbyHtml(h, lob) {
  const entr = !!h.tr;   // la pantalla grande está en «Entrenamiento»: aquí solo se espera a que elija minijuego
  const me = lob.find((p) => p && p.cid === cid) || {}, eq = Array.isArray(h.eq) ? h.eq : null, g0 = cleanGoal(h.gl), g = eq ? metaEq(g0) : g0, pic = portrait(cleanLook(me), true);
  // Por equipos: de qué color eres y con quién vas (si aún falta gente, con un bot)
  const yo = lob.indexOf(me), ti = eq ? (eq[yo] ? 1 : 0) : -1, con = eq && lob.find((p, i) => p && i !== yo && eq[i] === eq[yo]), hay = lob.filter(Boolean).length, sob = eq ? 4 - hay : 0;
  const cards = [0, 1, 2, 3].map((i) => {
    const p = lob[i];
    if (!p) return '<div class="lbp free"><span class="lbf">+</span><b>Libre</b><small>Esperando…</small></div>';
    const f = portrait(cleanLook(p)), on = p.rd || p.b;
    return `<div class="lbp${p.cid === cid ? ' mio' : ''}${eq ? ` t${eq[i] ? 1 : 0}` : ''}"><span class="lbf${marco(p).c}" style="${esc(marco(p).s)}">${f ? `<img src="${f}" alt="">` : ''}</span><b>${esc(p.nm)}</b>${titulo(p.ti) ? `<em>${esc(titulo(p.ti))}</em>` : ''}<small class="${on ? 'ok' : ''}">${p.b ? 'Bot' : p.rd ? '¡Listo!' : 'Aún no'}</small></div>`;
  }).join('');
  if (entr) return `<h2>Entrenamiento</h2>
    <div class="lbtop">${pic ? `<img class="lbpic" src="${pic}" alt="">` : ''}<div class="lbgoal"><span class="ic">${ICONS.mando}</span><b>Este dispositivo es el mando</b><small>Elige el minijuego en el otro dispositivo</small></div></div>
    <div class="lbpl">${cards.replace(/>Aún no</g, '>Listo<')}</div>
    <div class="lbbt"><button class="btn small" id="cedit2">${esInvitado() ? 'Cambiar mi nombre' : 'Cambiar mi perfil'}</button><button class="btn small" id="cleave">Salir</button></div>`;
  return `<h2>¡Estás dentro!</h2>
    <div class="lbtop">${pic ? `<img class="lbpic${C.rdy ? ' go' : ''}" src="${pic}" alt="">` : ''}<div class="lbgoal"><span class="ic">${ICONS[GOAL_IC[g.k]]}</span><b>${GOAL_NM[g.k]}</b><small>${goalTxt(g, eq)}<br>${esc(durDe(g0, hay + sob, lob.filter((p) => p?.b).length + sob))}</small>${eq ? `<span class="lbeq t${ti}"><b>${EQN[ti]}</b> <span>${con && !con.b ? `Vas con ${esc(con.nm)}` : 'Vas con un bot'}</span></span>` : ''}</div></div>
    <button class="btn ${C.rdy ? 'green' : 'pink'}" id="crdy">¡Listo!<span class="sub">${!C.rdy ? 'Sin ti no se puede empezar' : lob.every((p) => !p || p.b || p.rd) ? 'Ya podéis empezar en la pantalla grande' : 'Esperando al resto · toca para quitarlo'}</span></button>
    <div class="lbpl">${cards}</div>
    <div class="lbemo">${EMOTES.map((e) => `<button data-emo="${e.k}" data-sitio="gesto"><span class="ic">${ICONS[e.k]}</span><small>${esc(e.nm)}</small></button>`).join('')}</div>
    ${PF.boton()}
    <div class="lbbt"><button class="btn small" id="cedit2">${esInvitado() ? 'Cambiar mi nombre' : 'Cambiar mi perfil'}</button><button class="btn small" id="cleave">Salir</button></div>`;
}
const cleanLook = (p) => ({ ...cleanProfile(p), co: esColor(p.co) ? p.co : COLORS[0], cl: esColor(p.cl) ? p.cl : undefined });
$('cmain').addEventListener('click', (e) => {
  const b = e.target.closest('[data-emo]');
  if (!b || !ctrlRoom || !C.live || Date.now() - (C.reAt || 0) < 1200) return;
  C.reAt = Date.now();
  sfx.react(); haptic(12);
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  const re = { n: Date.now(), e: b.dataset.emo };
  fastEmit('mi', { c: cid, re });
  ctrlRoom.presence({ re }).catch(() => {});
});

// Mientras se avisa de que suben los precios, en el mando solo está el aviso: así cabe entero también tumbado
const subenYa = (s) => !!s && s.ph === 'msg' && !!s.msg && s.msg.k === 'precios';
// Se presenta un Reto de otros dos: en este móvil toca decir quién va a ganar
const apuesta = (s, mine) => !!s && !!mine && s.ph === 'mgintro' && s.mg?.mode === 'reto' && Array.isArray(s.mg.tm) && !s.mg.tm.flat().includes(mine.id);
// Misión secreta: solo se enseña la de este móvil, y se puede tapar por si alguien mira
function missionCard(s, mine, show) {
  const el = $('cmis'), m = mine && s && s.ms && typeof s.ms === 'object' ? s.ms[mine.id] : null;
  const busy = subenYa(s) || apuesta(s, mine) || (s && s.ph === 'ask' && s.pr && mine && s.pr.p === mine.id && s.pr.k !== 'turn');
  const txt = m ? missionText(m, (id) => (s.pl.find((q) => q.id === id) || {}).nm || '?') : '';
  el.hidden = !show || !txt || !!busy;
  eligeMis(s, m, show && !busy);
  if (el.hidden) return;
  const n = Math.max(1, Number(m.n) || 1), c = Math.max(0, Math.min(n, Number(m.c) || 0)), hid = !!C.misHid && !m.d;
  const h = `<span class="ic">${ICONS.eye}</span><span class="mt"><small>${m.d ? '¡Misión cumplida!' : `Misión secreta · premio ${Number(m.v) || 0} ${COIN}`}</small><b>${hid ? 'Tapada. Toca para verla' : m.d ? `+${Number(m.v) || 0} ${COIN} · la próxima, al acabar la ronda` : esc(txt)}</b></span>${m.d || hid ? '' : n > 1 ? `<em>${c}/${n}</em>` : ''}`;
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
  el.classList.toggle('done', !!m.d); el.classList.toggle('hid', hid);
}
// Salen dos misiones y cada persona se queda con una
function eligeMis(s, m, show) {
  const el = $('cmel'), o = m && Array.isArray(m.o) ? m.o.slice(0, 2) : null;
  el.hidden = !show || !o || o.length < 2;
  if (el.hidden) return;
  const ya = C.miN === m.i && Date.now() - C.miT < 5000 ? C.miV : -1;
  const h = `<small>Elige tu misión secreta</small><div>${o.map((x, i) => `<button type="button" data-mi="${i}" class="${ya === i ? 'sel' : ''}" ${ya >= 0 ? 'disabled' : ''}><span>${esc(missionText(x, (id) => (s.pl.find((q) => q.id === id) || {}).nm || '?'))}</span><em>+${MISSIONS[x.k]?.v || 0} ${COIN}</em></button>`).join('')}</div>`;
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
}
$('cmel').onclick = (e) => {
  const b = e.target.closest('[data-mi]'), s = C.host?.s, yo = s?.pl?.find((q) => q.cid === cid), m = yo && s.ms?.[yo.id];
  if (!b || b.disabled || !m?.o || !ctrlRoom || !C.live || C.host.pz) return;
  C.miN = m.i; C.miV = Number(b.dataset.mi); C.miT = Date.now();
  sfx.tap(); haptic(18);
  const a = { n: Date.now(), pid: 'mi' + m.i, v: C.miV };
  fastEmit('mi', { c: cid, a });
  ctrlRoom.presence({ a }).catch(() => { C.miT = 0; renderCtrl(); });
  renderCtrl(); setTimeout(renderCtrl, 5100);
};
$('cmis').onclick = () => { C.misHid = !C.misHid; sfx.tap(); haptic(10); renderCtrl(); };

// Escanear el QR de la pantalla grande con la cámara, sin salir del juego
let escM = null;
async function openScan() {
  unlockAudio(); sfx.open(); $('cerr').textContent = C.err = '';
  const el = $('escan'), say = (t, mal) => { $('escant').textContent = t; el.classList.toggle('mal', !!mal); };
  el.classList.remove('lista'); el.classList.add('on');
  // La primera app de Android no podía usar la cámara: hay que instalar la nueva encima
  if (window.PAApp && window.PAApp.version() < 5) { $('escanb').hidden = false; return say('La app que tienes instalada no puede usar la cámara. Escribe el código o, si quieres escanear desde aquí, instala la app nueva una vez (es opcional).', true); }
  say('Abriendo la cámara…');
  try { escM ||= await import('./escaner.js'); } catch { return say('No se ha podido abrir la cámara. Escribe el código.', true); }
  if (!el.classList.contains('on')) return;
  escM.abre($('escanv'), {
    barra: $('ezoom'),
    listo: () => { el.classList.add('lista'); say('Apunta al código QR de la pantalla grande. Si está lejos, acércalo con dos dedos o con la barra'); },
    otro: () => say('Ese QR no es de una sala de CoCo Party'),
    fallo: (t) => say(t, true),
    // Una pantalla sin internet: la app nueva entra directa; la web pasa a la página que da esa pantalla, llevándose el personaje
    sala: (c, d, solo) => {
      if (solo && !sabeRed() && window.PAApp) { el.classList.remove('lista'); return say('Esa pantalla está jugando sin internet. Escanea el QR con la cámara del móvil, fuera de la app, o instala la app nueva una vez.', true); }
      haptic([40, 40, 90]); closeScan();
      if (solo && !sabeRed() && DE_PANTALLA?.d !== d) { location.href = `http://${d}/${c}${hasProf() ? '#yo=' + encodeURIComponent(JSON.stringify({ nm: myProf.nm, ...lleva(myProf) })) : ''}`; return; }
      quickJoin(c, d);
    },
  });
}
function closeScan() { escM?.cierra(); $('escan').classList.remove('on', 'lista'); }
$('escanX').onclick = () => { sfx.close(); closeScan(); };
// Al irse a otra aplicación se apaga la cámara (el aviso del permiso no cuenta: todavía no está en marcha)
document.addEventListener('visibilitychange', () => { if (document.hidden && escM?.enMarcha()) closeScan(); });

$('cbk').onclick = () => { if (C.joined) leaveCtrl(); else sfx.tap(); C.err = ''; if (C.tr) TR.abre(); else renderHome(true); };

function setMain(html) {
  const main = $('cmain');
  if (main.dataset.h === html) return false;
  main.dataset.h = html;
  main.innerHTML = html;
  return true;
}

function renderCtrl() {
  drawPing(); avisaFuera();
  if (S.mode !== 'ctrl') return;
  if (C.host?.s?.t0) ponReloj(C.host.s.t0 - (CLOCK.off || 0));
  // «Volver» de la esquina: mientras aún no se está en ninguna sala (al escribir el código o buscando la tablet)
  const bk = !C.joined || !C.host; $('cbk').hidden = !bk; $('ctrl').classList.toggle('conbk', bk);
  const jb = $('joinbox'), me = $('cme'), main = $('cmain'), conn = $('cconn');
  if (!C.joined) {
    jb.hidden = false; me.hidden = true; main.hidden = true; conn.hidden = true;
    if (main.firstChild) { main.innerHTML = ''; delete main.dataset.h; }   // lo que quedara de la sala: escondido, seguía ensanchando esta pantalla
    for (const id of ['cturn', 'cview', 'ctab', 'ctabs', 'cmis']) $(id).hidden = true;
    $('ctrl').classList.remove('cgame', 'conver', 'enayuda'); document.body.classList.remove('enpart');
    diceOff(); dadosFuera();
    if (!jb.dataset.built) {
      jb.dataset.built = 1;
      jb.innerHTML = `<h2 id="cjt"></h2>
        <p class="muted" id="cjtr" style="margin:0;font-size:12px">En el otro dispositivo abre el entrenamiento: te dará un código${withQr() ? ' y un QR' : ''}.</p>
        <div id="copen"></div>
        <label class="muted" for="ccode" id="cjl" style="font-size:11px"></label>
        <input type="text" id="ccode" class="codein" maxlength="5" autocapitalize="characters" autocorrect="off" autocomplete="off" spellcheck="false">
        <div class="prow asme" id="cprof"></div>
        <button class="btn pink" id="cgo" data-sitio="sala">Entrar</button>
        ${withQr() ? `<button class="btn yellow" id="cscan"><span class="ic">${ICONS.qr}</span><span>Escanear QR</span></button>` : ''}
        <div class="muted" id="cerr" style="font-size:12px"></div>`;
      // (las mayúsculas las pone el estilo: cambiar el texto mientras se escribe duplica letras en algunos teclados de Android)
      $('ccode').oninput = () => { const v = $('ccode').value, l = v.replace(/[^0-9a-z]/gi, ''); if (l !== v) $('ccode').value = l; };
      $('cgo').onclick = () => {
        unlockAudio();
        const code = limpiaCod($('ccode').value);
        if (!esCod(code)) { $('cerr').textContent = code.length < 5 ? 'El código son 5 letras y números.' : 'Ese código no puede ser. Míralo otra vez en la pantalla grande.'; return; }
        sfx.go();
        enterCtrl(code);
      };
      if ($('cscan')) $('cscan').onclick = openScan;
      $('cprof').onclick = (e) => { if (e.target.closest('#cedit')) { sfx.tap(); quienSoy({ t: 'Tu nombre' }, () => renderCtrl()); } };
      $('copen').onclick = (e) => { const b = e.target.closest('[data-open]'); if (b) quickJoin(b.dataset.open); };
    }
    $('cjt').textContent = C.tr ? 'Conectar este mando' : MANO ? 'Unirse a una partida' : 'Unirme a una partida'; $('cjtr').hidden = !C.tr;
    $('cjl').textContent = C.tr ? 'Escribe el código que sale en el otro dispositivo' : withQr() ? 'Escribe el código que sale en la pantalla grande' : 'O escribe el código que sale en la pantalla grande';
    if (document.activeElement !== $('ccode')) $('ccode').value = C.code;
    const oh = DIR.list.length ? `<div class="muted" style="font-size:11px">Salas abiertas ahora: toca la tuya</div>${DIR.list.map((d) => `<button class="btn green" data-open="${esc(d.code)}">Sala ${esc(d.code)}<span class="sub">${d.g ? 'Partida en marcha' : 'Esperando jugadores'}${d.nm.length ? ' · ' + esc(d.nm.join(', ')) : ''}</span></button>`).join('')}` : ownNet() ? '' : '<div class="muted" style="font-size:11px">Buscando salas abiertas… Si la sala ya está abierta, saldrá aquí.</div>';
    if ($('copen').dataset.h !== oh) { $('copen').dataset.h = oh; $('copen').innerHTML = oh; }
    const pic = !esInvitado() && portrait(myProf), ph = esInvitado() ? `<span class="dot azar">?</span><span class="who"><small>Entras como invitado</small><span class="nm">${esc(myProf.nm)}</span></span><button class="btn small" id="cedit">Cambiar</button>` : `${pic ? `<img class="pic${marco(myProf).c}" src="${pic}" alt="${esc(nombreAn(myProf.an))}" style="${esc(marco(myProf).s)}">` : `<span class="dot" style="background:${esc(myProf.co)}"></span>`}<span class="who"><small>Entras como</small><span class="nm">${esc(myProf.nm)}</span></span><button class="btn small" id="cedit">Editar</button>`;
    if ($('cprof').dataset.h !== ph) { $('cprof').dataset.h = ph; $('cprof').innerHTML = ph; }
    $('cerr').textContent = C.err;
    return;
  }
  jb.hidden = true; me.hidden = false;
  const h = C.host, s = h && h.s && typeof h.s === 'object' && Array.isArray(h.s.pl) && Array.isArray(h.s.ord) ? h.s : null;
  const mine = s ? s.pl.find((q) => q && q.cid === cid) : null;
  const prof = mine || myProf;
  const place = mine ? puesto(s, mine) : 0, vuC = s?.goal?.k === 'vu', toC = !!mine && esTorneo(s), eqC = mine ? equipoDe(s, mine.id) : -1, vC = vuC && mine ? vueltas(s.goal, { vu: dadas(s, mine) }) : '', M = MON(s);
  // Por equipos cuentan las parejas: primera o segunda, y el color del equipo
  const pstC = mine ? `<span class="rkb${eqC >= 0 ? ` t${eqC}` : ''}">${place}.º de ${eqC >= 0 ? 2 : s.pl.length}${!MANO && vuC ? ` · vuelta ${vC}` : ''}</span>` : '';
  $('ctrl').classList.toggle('cgame', !!mine); document.body.classList.toggle('enpart', !!mine);
  // Barra de arriba: tu animal, tu nombre, tus monedas y tu puesto
  const pic = portrait(prof);
  const meH = `${pic ? `<img class="pic${marco(prof).c}" src="${pic}" alt="" style="${esc(marco(prof).s)}">` : `<span class="dot" style="background:${esc(prof.co)}"></span>`}
    ${MANO && mine ? `<span class="nm">${esc(prof.nm)}</span><span class="mfil">${pstC}${vuC ? `<span class="rkb">Vuelta ${vC}</span>` : ''}<span class="mo">${Number(mine.mo) || 0} ${M}</span></span>`
    : `<span class="nmb"><span class="nm">${esc(prof.nm)}</span>${pstC}</span>
    ${mine ? `<span class="mo">${Number(mine.mo) || 0} ${M}</span>` : ''}`}${self.PAgiro?.boton('gearb', 'ccand') || ''}<button class="gearb" id="cgear" aria-label="Ajustes de sonido y vibración"><span class="ic">${ICONS.gear}</span></button><button class="gearb" id="cexit" aria-label="Salir de la partida"><span class="ic">${ICONS.salir}</span></button>`;
  if (me.dataset.h !== meH) { me.dataset.h = meH; me.innerHTML = meH; }
  // Aviso de conexión: el móvil vuelve a entrar solo, sin tocar nada.
  const lostHost = !!h && !C.live;
  const pz = !!(h && h.pz && s);
  $('cpau').style.visibility = C.live ? '' : 'hidden';   // sin la tablet, lo que importa es el aviso de la conexión
  conn.hidden = !(C.bad || (!lostHost && (pz || C.slow))) || !!C.err;   // si quien se ha ido es la pantalla que aloja, lo dice avisaFuera
  conn.className = 'status panel' + (C.bad ? '' : pz ? ' pz' : ' slow');
  conn.querySelector('span').textContent = C.bad ? 'Sin conexión. Reconectando…' : pz ? (h.pau?.an ? 'Pausa para un anuncio. Seguimos enseguida.' : 'Partida en pausa. Se reanuda desde la pantalla grande.') : 'La conexión va mala. Toca aquí para ver cómo mejorarla.';
  // De quién es el turno
  // Entrenamiento con más móviles que sitios: quien no juega este minijuego solo ve que le toca mirar
  const mira = !!(h && h.tr && s && mine && s.mg && Array.isArray(s.mg.tm) && !s.mg.tm.some((t) => t.includes(mine.id)));
  const tu = $('cturn');
  const ending = !!s && (s.ph === 'over' || s.ph === 'award' || subenYa(s));   // premios finales y podio: ya no hay turnos (y al subir los precios, tampoco)
  const curP = s && mine && !ending && !toC ? s.pl.find((q) => q.id === s.ord[s.cur]) : null;
  tu.hidden = !curP && !(toC && !ending);
  if (toC && !ending) { const th = s.nd ? 'Desempate' : `Minijuego ${Math.min(s.rd, s.goal.v)} de ${s.goal.v}`; if (tu.dataset.h !== th) { tu.dataset.h = th; tu.textContent = th; tu.classList.remove('mine'); } }   // en un torneo no hay turnos
  if (curP) {
    const isMe = curP.id === mine.id, th = isMe ? '¡Te toca a ti!' : `Turno de ${esc(curP.nm)}`;
    const key = th + curP.co;
    if (tu.dataset.h !== key) { tu.dataset.h = key; tu.innerHTML = `<i style="background:${esc(curP.co)}"></i>${th}`; tu.classList.toggle('mine', isMe); }
  }
  $('cview').hidden = !s;
  $('cview').textContent = 'Ver tablero';
  if (mine) {
    const g = cuentaMis(s, mine), v = g.reduce((a, x) => a + x.v, 0), n = g.filter((x) => x.q === 'dia' || x.q === 'sem').length;
    for (const l of g.filter((x) => x.q === 'logro')) setTimeout(() => { toast(`¡Logro! ${l.x}. Tienes un título nuevo en tu Perfil`, 5200); sfx.kgold(); haptic([60, 40, 60, 40, 220]); }, n ? 4300 : 300);
    if (n) { toast(`${n > 1 ? `¡${n} misiones hechas!` : '¡Misión hecha!'} +${cocos(v)}`, 4200); setTimeout(() => { sfx.kgold(); haptic([50, 40, 50, 40, 160]); }, 350); }
  }
  let html = '';
  if (C.err) html = `<h2>No se puede conectar</h2><p class="muted" style="margin:0">${esc(C.err)}</p><button class="btn" id="cleave">Volver</button>`;
  else if (!h) html = `<h2>Buscando ${C.tr ? 'el otro dispositivo' : 'la partida'}…</h2><p class="muted" style="margin:0">Código ${esc(C.code)}. ${C.tr ? 'El otro dispositivo tiene que estar enseñando este código.' : 'La partida con este código tiene que estar abierta en la pantalla grande.'}</p><button class="btn small" id="cleave">Cambiar código</button>`;
  else if (!s) {
    const lob = Array.isArray(h.lob) ? h.lob : [];
    const inLob = lob.some((p) => p && p.cid === cid);
    const ech = (Array.isArray(h.no) && h.no.find((k) => Array.isArray(k) && k[0] === cid)) || null, kicked = !!ech && (ech[2] > 1 || ech[1] === C.jn);
    if (inLob && !C.inLob) { sfx.join(); haptic([50, 40, 90]); }
    C.inLob = inLob;
    html = inLob
      ? lobbyHtml(h, lob)
      : kicked ? `<h2>Te han echado de la sala</h2><p class="muted" style="margin:0">${ech[2] > 1 ? 'Ya no puedes volver a entrar en esta sala.' : 'Si ha sido sin querer, puedes volver a entrar.'}</p>${ech[2] > 1 ? '' : '<button class="btn pink" id="cagain">Volver a entrar</button>'}<button class="btn small" id="cleave">Salir</button>`
        : lob.length >= 4 ? '<h2>Sala llena</h2><p class="muted" style="margin:0">Ya hay 4 jugadores.</p><button class="btn small" id="cleave">Salir</button>'
          : '<h2>Uniéndote…</h2><button class="btn small" id="cleave">Salir</button>';
  } else if (!mine) {
    html = '<h2>La partida ya ha empezado</h2><p class="muted" style="margin:0">No estás en esta partida, pero puedes ver el tablero.</p><button class="btn small" id="cleave">Salir</button>';
  } else if (mira) {
    html = `<h2>Te toca mirar</h2><p class="muted" style="margin:0">${esc(modeLine(s.mg, (id) => s.pl.find((p) => p.id === id)?.nm || '?'))}. Al acabar se elige otro minijuego.</p><button class="btn small" id="cleave">Salir</button>`;
  } else {
    html = ctrlGameHtml(s, mine);
  }
  if (s && C.rdy) { C.rdy = false; ctrlRoom?.presence({ rdy: 0 }).catch(() => {}); }   // al empezar la partida, el «¡Listo!» se borra para la próxima
  main.hidden = !html;
  if (setMain(html)) {
    $('crdy') && ($('crdy').onclick = () => { C.rdy = !C.rdy; if (C.rdy) { sfx.kready(); haptic([40, 40, 90]); } else sfx.toggle(false); ctrlRoom?.presence({ rdy: C.rdy ? 1 : 0 }).catch(() => {}); renderCtrl(); });
    $('cleave') && ($('cleave').onclick = leaveCtrl);
    $('cagain') && ($('cagain').onclick = () => { sfx.go(); enterCtrl(C.code); });
    $('cedit2') && ($('cedit2').onclick = () => quienSoy({ t: 'Tu nombre', solo: true }, () => { ctrlRoom?.presence({ prof: myProf }).catch(() => {}); renderCtrl(); }));
    const rk = main.querySelector('.rk');
    if (rk) animateRank(rk);
  }
  // Mientras eliges otra cosa (tienda, camino, rival…) el dado apagado no pinta nada: deja sitio a las opciones
  const choosing = s && mine && s.ph === 'ask' && s.pr && s.pr.p === mine.id && s.pr.k !== 'turn';
  const precios = subenYa(s) || apuesta(s, mine);
  if (s && mine && !ending && !choosing && !mira && !toC && s.ph !== 'round' && !precios) ctrlDice(s, mine); else diceOff();   // (al acabar la ronda, el hueco es para la clasificación; y si suben los precios o hay que decir quién gana un Reto, para eso)
  // Minijuego a pantalla completa en el móvil
  let inMg = false;
  try {
    inMg = ctrlMinigame(s && mine ? s : null, mine, h && h.mgl, sendMi, sendSkip, sendRe);
  } catch (e) { console.warn(e); }
  drawPing();   // el ping pasa a la barra del mando durante el minijuego y vuelve a su esquina al salir
  if (inMg && C.view) { toggleView(false); return; }
  coinNotice(s, mine);
  phoneSignals(s, mine);
  const re = h && h.re;
  if (re && typeof re.n === 'number') {
    if (C.reSeen !== undefined && C.reSeen !== re.n && C.view && board) {
      if (re.e) board.emote(re.p, re.e);
      else if (Number.isInteger(re.f) && PHRASES[re.f]) board.react(re.p, '', PHRASES[re.f]);
      else if (REACTS[re.i]) board.react(re.p, REACTS[re.i]);
    }
    C.reSeen = re.n;
  }
  // Pestañas de abajo: cada una es una pantalla; Inicio es el mando (turno, dado y elecciones)
  $('ctabs').hidden = !mine; $('ctabs').querySelector('[data-tab=obj]').hidden = toC; if (toC && C.tab === 'obj') C.tab = 'home';   // en un torneo no hay objetos
  const home = !mine || C.tab === 'home', va = toC && home && !C.err && ['msg', 'roul', 'carru'].includes(s.ph) && s.msg?.k !== 'intro';   // en un torneo no hay dado: su sitio es para la clasificación
  $('ctab').hidden = home && !va;
  missionCard(s, mine, home && !ending);
  if (!home) { tu.hidden = true; $('cdice').hidden = true; $('cview').hidden = true; main.hidden = true; }
  $('ctabs').querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === (mine ? C.tab : 'home')));
  if (!home || va) renderTab(s, mine, va ? 'rk' : C.tab);
  if (mira) for (const id of ['cturn', 'cview', 'cdice', 'ctab', 'ctabs', 'cmis']) $(id).hidden = true;
  $('ctrl').classList.toggle('conver', MANO && !!mine && !$('cview').hidden);   // «Ver tablero» se queda fijo encima de Inicio
  $('ctrl').classList.toggle('ancha', MANO && !!mine && $('cdice').hidden && (!home || !!choosing || ending || precios || toC));
  $('ctrl').classList.toggle('conobj', !main.hidden && !!main.querySelector('.varios'));   // con varios objetos a la vista, el tapete cede sitio
  $('ctrl').classList.toggle('enayuda', MANO && !!mine && !mira && C.tab === 'help');
  guiaMovil($('cguia'), { s: s && mine ? s : null, yo: mine, sala: !!h && !s && C.inLob, mision: !$('cmis').hidden, casa: home && !lostHost && !pz, mini: inMg, toca: () => { sfx.tap(); haptic(12); } });
  if (C.view) {
    const ct = $('cvturn');
    const tk = viewTapKind(), myAsk = s.ph === 'ask' && s.pr?.p === mine.id;
    ct.textContent = curP ? (curP.id === mine.id ? (tk === 'die' ? (s.pr.x ? '¡Dobles! Toca el dado extra' : s.pr.o.length > 1 ? '¡Te toca! Toca los dados · cartas en el mando' : '¡Te toca! Toca los dados para tirar') : tk === 'route' ? '¡Elige camino! Toca una flecha' : myAsk && C.sent !== s.pr.id ? '¡Te toca! Vuelve al mando' : '¡Es tu turno!') : `Turno de ${curP.nm}`) : '';
    ct.classList.toggle('mine', !!(curP && mine && curP.id === mine.id));
    if (board) { board.tapDie = tk === 'die'; board.tapRoutes = tk === 'route'; }
  }
  if (C.view && board && s) { try { board.setState(JSON.parse(JSON.stringify(s))); } catch (e) { console.warn(e); } }
}

// ---------- Pestañas del mando: objetos, clasificación, fiesta (emojis, frases, bailes) y ayuda ----------
// Iconos sencillos en negro (trazo) para la interfaz del mando
const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  home: SV('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h4.5v-6h4v6h4.5V10"/>'),
  obj: SV('<path d="M7 8V6a5 5 0 0 1 10 0v2"/><rect x="4" y="8" width="16" height="13" rx="3"/><path d="M9 13h6"/>'),
  rk: SV('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z"/>'),
  fx: SV('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/>'),
  help: SV('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01" stroke-width="3"/>'),
  ...EMO_IC,
  x: SV('<path d="M6 6l12 12M18 6 6 18" stroke-width="3"/>'),
  edit: SV('<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/>'),
  meta: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 11.5v1" stroke-width="3.2"/>'),
  escudo: SV('<path d="M12 3l7.500 2.800v5.700c0 4.700-3.100 7.900-7.500 9.500-4.400-1.600-7.500-4.800-7.500-9.500V5.800z"/>'),
  bandera: SV('<path d="M5 21V4"/><path d="M5 4.6c4-2 7 2 14 0v9c-7 2-10-2-14 0"/><path d="M12 5v9.2M5 9.2c4-2 7 2 14 0"/>'),
  rondas: SV('<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5"/><path d="M4 20v-4.5h4.5"/>'),
  gear: SV('<circle cx="12" cy="12" r="3.1"/><path d="M10.3 3h3.4l.5 2.6 1.9.8 2.2-1.500 2.400 2.400-1.500 2.200.800 1.900 2.600.500v3.400l-2.600.500-.800 1.900 1.500 2.200-2.400 2.400-2.200-1.500-1.900.800-.500 2.600h-3.400l-.500-2.600-1.900-.800-2.200 1.500-2.400-2.400 1.500-2.200-.800-1.900-2.600-.500v-3.400l2.600-.500.800-1.900-1.500-2.200 2.400-2.400 2.200 1.500 1.900-.800z" transform="translate(12 12) scale(.93) translate(-12 -12)" stroke-width="2"/>'),
  salir: SV('<path d="M13 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h7M10 12h10M16.500 8l4 4-4 4"/>'),
  pausa: SV('<path d="M8.500 5v14M15.500 5v14" stroke-width="4"/>'),
  vol: SV('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mus: SV('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  wifi: SV('<path d="M2.5 9.6a14 14 0 0 1 19 0M6 13.3a9 9 0 0 1 12 0M9.4 16.9a4 4 0 0 1 5.2 0"/><circle cx="12" cy="20" r=".9"/>'),
  vib: SV('<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3"/>'),
  eye: SV('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  play: SV('<path d="M7 4.500v15l12.500-7.500z"/>'),
  mando: SV('<path d="M7 7h10a5 5 0 0 1 4.900 6l-.700 3.400a2.500 2.500 0 0 1-4.400 1L15 15H9l-1.800 2.400a2.500 2.500 0 0 1-4.400-1L2.100 13A5 5 0 0 1 7 7z"/><path d="M8 9.500v3M6.500 11h3M15.500 10h.01M17.500 12h.01"/>'),
  qr: SV('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.500v2.500M20 14v2M14 20h2.500M20 19.500v.500h-1"/>'),
  exit: SV('<path d="M10 4H5.5v16H10"/><path d="M14 8l4 4-4 4M18 12H9"/>'),
};
document.querySelectorAll('[data-ic]').forEach((e) => { e.innerHTML = ICONS[e.dataset.ic] || ''; });
for (const [b, k] of [['mjCrea', 'mas'], ['mjUne', 'mando'], ['mcTab', 'dado'], ['mcEnt', 'diana']]) $(b).querySelector('.ic').innerHTML = icon(k).replace(/^<span[^>]*>|<\/span>$/g, '');
C.tab = 'home'; C.fxTab = 'anim';
function renderTab(s, mine, tab = C.tab) {
  const el = $('ctab');
  let html = '';
  if (tab === 'obj') {
    const cd = Array.isArray(mine.cd) ? mine.cd.filter((c) => CARDS[c]) : [];
    const pot = s.pot && Number.isFinite(Number(s.pot.v)) ? Number(s.pot.v) : null, chest = s.chest && Number.isFinite(Number(s.chest.v)) ? Number(s.chest.v) : null;
    // Tu mochila: una tarjeta por objeto y los huecos que te quedan; debajo, el catálogo de la tienda
    const slots = Array.from({ length: MAX_CARDS }, (_, i) => (cd[i]
      ? `<div class="icard own">${cardIcon(cd[i], 'big')}<b>${esc(CARDS[cd[i]].nm)}</b><span>${esc(cd[i] === 'escudo' ? (conEscudo(mine) > 1 ? `Puesto: te quedan ${conEscudo(mine)} rondas sin perder ni una moneda.` : 'Puesto: última ronda sin perder ni una moneda.') : txObj(s, cd[i]))}</span></div>`
      : '<div class="icard empty"><i class="cic big">+</i><b>Hueco libre</b><span>Compra en una tienda del camino</span></div>')).join('');
    const cab = `<h2>Objetos</h2><div class="muted" style="font-size:calc(11px + var(--mas,0px))">Tienes ${cd.length} de ${MAX_CARDS}. Se usan en Inicio, al empezar tu turno y antes de tirar: todos los que quieras. El escudo se pone solo.</div>`;
    // En el móvil, solo los tres huecos, uno por fila; en los demás aparatos, también lo que vende la tienda
    html = MANO ? `${cab}<div class="inv filas">${slots}</div>` : `${cab}
      <div class="inv">${slots}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${chest !== null ? `<span class="tag" style="font-size:12px">Cofre del tesoro: ${chest} ${COIN}</span>` : ''}${pot !== null ? `<span class="tag" style="font-size:12px">Botín: ${pot} ${COIN}</span>` : ''}</div>
      <h3>Todos los objetos de la tienda</h3><div class="inv cat">` + Object.entries(CARDS).map(([k, c]) => `<div class="icard">${cardIcon(k)}<b>${esc(c.nm)}</b>${precioHtml(priceOf(s, k), pedido(s, k), vendidos(s, k) > 0)}<span>${esc(txObj(s, k))}</span></div>`).join('') + '</div>';
  } else if (tab === 'rk') {
    const rk = clasif(s), g = s.goal || {};
    html = `<h2>Clasificación</h2><div class="muted" style="font-size:calc(12px + var(--mas,0px))">${g.k === 'to' ? (s.eq ? 'Gana la pareja que sume más puntos' : 'Gana quien sume más puntos') : g.k === 'tg' ? (s.eq ? `Ronda ${Number(s.rd) || 1} · gana la pareja que llegue a ${Number(g.v) || 0} ${COIN}` : `Ronda ${Number(s.rd) || 1} · gana quien llegue a ${Number(g.v) || 0} ${COIN}`) : g.k === 'vu' ? (s.eq ? `Ronda ${Number(s.rd) || 1} · gana la pareja que sume antes ${Number(g.v) || 0} vueltas` : `Ronda ${Number(s.rd) || 1} · gana quien complete antes ${Number(g.v) || 0} vueltas`) : `Ronda ${Math.min(Number(s.rd) || 1, Number(g.v) || 1)} de ${Number(g.v) || 0}`}</div><div class="lrk">${rk.map((p) => {
      const ti = equipoDe(s, p.id), pos = puesto(s, p), nc = Array.isArray(p.cd) ? p.cd.length : 0, pic = portrait(p), lin = esTorneo(s) ? (ti >= 0 ? EQN[ti] : titulo(p.ti) || '') : `${g.k === 'vu' ? `Vuelta ${vueltas(g, { vu: dadas(s, p) })} · ` : ''}${nc} ${nc === 1 ? 'objeto' : 'objetos'}${conEscudo(p) ? ' · con escudo' : ''}`;
      return `<div class="r${p.id === mine.id ? ' me' : ''}${ti >= 0 ? ` t${ti}` : ''}"><span class="p">${pos}º</span>${pic ? `<img class="${marco(p).c}" src="${pic}" alt="" style="${esc(marco(p).s)}">` : `<i style="background:${esc(p.co)}"></i>`}<span class="n">${MANO ? `<b>${esc(p.nm)}</b>` : `${esc(p.nm)}<br>`}<small>${lin}</small></span><span>${Number(p.mo) || 0} ${MON(s)}</span></div>`;
    }).join('')}</div>${PF.boton()}`;
  } else if (tab === 'fx') {
    const sub = C.fxTab, emo = `<div class="emo">${REACTS.map((e, i) => `<button data-re="${i}" aria-label="Reacción ${i + 1}">${e}</button>`).join('')}</div>`;
    const chat = `<div class="phr">${PHRASES.map((t, i) => `<button data-ph="${i}">${esc(t)}</button>`).join('')}</div>`;
    const anim = `<div class="emo">${EMOTES.map((e) => `<button data-emo="${e.k}" data-sitio="gesto"><span class="ic">${ICONS[e.k]}</span><small>${esc(e.nm)}</small></button>`).join('')}</div>`;
    const body = sub === 'emo' ? emo : sub === 'chat' ? chat : anim;
    // En el móvil van las tres cosas seguidas, cada una en su apartado
    html = MANO ? caja('Animaciones', anim) + caja('Emojis', emo) + caja('Chat rápido', chat) : `<h2>Reacciones</h2><div class="sub2"><button data-sub="anim" class="${sub === 'anim' ? 'on' : ''}">Animaciones</button><button data-sub="emo" class="${sub === 'emo' ? 'on' : ''}">Emojis</button><button data-sub="chat" class="${sub === 'chat' ? 'on' : ''}">Chat rápido</button></div>
      ${body}<div class="muted" style="font-size:11px">Tu animal lo hace en la pantalla grande para que lo vean todos.</div>`;
  } else {
    html = `<div class="helpin"><h2>Ayuda</h2>${helpHtml()}</div>`;
  }
  el.classList.toggle('sueltas', MANO && tab === 'fx');
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
}
$('ctabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  if (C.tab === b.dataset.tab) return;
  C.tab = b.dataset.tab;
  sfx.tap(); haptic(12); renderCtrl();
  $('ctrl').scrollTop = 0;
  for (const id of ['ctab', 'cdice', 'cmain', 'cview']) { const el = $(id); el.classList.remove('tin'); void el.offsetWidth; el.classList.add('tin'); }
});
$('ctab').addEventListener('click', (e) => {
  const sb = e.target.closest('[data-sub]');
  if (sb) { C.fxTab = sb.dataset.sub; sfx.tap(); renderCtrl(); return; }
  const b = e.target.closest('[data-re],[data-emo],[data-ph]');
  if (!b || !ctrlRoom || !C.live || Date.now() - (C.reAt || 0) < 1200) return;
  C.reAt = Date.now();
  sfx.react();
  b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  const all = $('ctab').querySelectorAll('[data-re],[data-emo],[data-ph]');
  all.forEach((x) => { x.disabled = true; });
  setTimeout(() => all.forEach((x) => { x.disabled = false; }), 1200);
  const re = { n: Date.now() };
  if (b.dataset.re !== undefined) re.i = +b.dataset.re;
  else if (b.dataset.emo) re.e = b.dataset.emo;
  else re.f = +b.dataset.ph;
  sendRe(re);
});
$('cview').onclick = () => { sfx.tap(); toggleView(); };
// Ajustes del móvil: sonidos, vibración y salir de la partida
$('cme').addEventListener('click', (e) => { if (e.target.closest('#cexit')) { unlockAudio(); pideSalir(); } else if (e.target.closest('#cgear')) { unlockAudio(); sfx.open(); audioSync(); sizeSync(); gfxSync(); $('cset').classList.add('on'); } });
$('csetX').onclick = () => { sfx.close(); $('cset').classList.remove('on'); };
$('cset').onclick = (e) => { if (e.target === $('cset')) $('cset').classList.remove('on'); };
$('ctest').onclick = () => { unlockAudio(); sfx.mine(); haptic([90, 60, 90, 60, 160], true); };
$('cquit').onclick = () => pideSalir();

// Aviso a pantalla completa en el móvil
function youFx(txt) {
  const el = $('cyou');
  el.querySelector('b').textContent = txt;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(C.youT); C.youT = setTimeout(() => el.classList.remove('on'), 1300);
}
// Los minijuegos que ya ha jugado esta persona: los de este móvil y, con cuenta, los de siempre (sus misiones los cuentan). Se le dicen a la pantalla,
// que enseña la explicación entera la primera vez y la corta después. La versión sorpresa se apunta aparte
const sabidos = () => { const l = store.get('pa.sab'), h = cartera()?.p?.h || {}; return [...new Set([...(Array.isArray(l) ? l : []), ...Object.keys(h).filter((k) => k.startsWith('j_')).map((k) => k.slice(2))])].filter((x) => typeof x === 'string' && /^[a-z0-9]{1,14}\*?$/.test(x)).slice(0, 140); };
function aprende(mg) {
  const k = sabeKey(mg.id, mg.vr), l = store.get('pa.sab'), t = Array.isArray(l) ? l : [];
  if (!t.includes(k)) store.set('pa.sab', [...t, ...(mg.vr && !t.includes(mg.id) ? [mg.id] : []), k].slice(-160));
  ctrlRoom?.presence({ sab: sabidos().join() }).catch(() => {});
}
// Señales del móvil según lo que pasa en la partida: empieza, minijuego, fin de ronda y final
function phoneSignals(s, mine) {
  if (!s || !mine) { C.sig = null; return; }
  const g = s.gid || '';
  if (!C.sig || C.sig.g !== g) {
    const fresh = s.ph === 'msg' && s.msg && s.msg.k === 'intro';
    C.sig = { g, mg: s.ph === 'mgintro' ? -1 : s.mg?.n || 0, rk: s.rk?.n || 0, over: s.ph === 'over' };
    if (fresh) { youFx('¡Empieza!'); sfx.start(); haptic([70, 50, 70, 50, 160]); }
  }
  const sig = C.sig;
  // Tu misión secreta: aviso al cumplirla y cuando llega otra
  const m = s.ms && s.ms[mine.id];
  if (m) {
    const k = m.i + '|' + (m.d ? 1 : 0), el = $(m.o ? 'cmel' : 'cmis');
    if (sig.mi !== undefined && sig.mi !== k) {
      if (m.d) { youFx('¡Misión cumplida!'); sfx.kgold(); haptic([60, 40, 60, 40, 200]); } else if (s.ph !== 'over') { sfx.sparkle(); haptic([30, 40, 30]); el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
    }
    sig.mi = k;
  }
  // Empieza tu turno: el aviso sale ya durante la cinemática, para que mires la pantalla grande
  if (s.ph === 'tcin' && s.tn && s.tn.p === mine.id && sig.tn !== s.tn.n) {
    sig.tn = s.tn.n; C.turnKey = (s.gid || '') + '|' + s.rd + '|' + s.cur;
    if (C.tab !== 'home') { C.tab = 'home'; setTimeout(renderCtrl, 0); }
    youFx('¡Te toca!'); sfx.mine(); haptic([90, 60, 150]);
  }
  if (s.ph === 'mg' && s.mg && sig.ap !== s.mg.n && s.mg.tm?.flat().includes(mine.id)) { sig.ap = s.mg.n; aprende(s.mg); }
  if (s.ph === 'msg' && s.msg?.ac?.includes(mine.id) && sig.ac !== s.msg.n) { sig.ac = s.msg.n; youFx('¡Has acertado!'); }
  if (s.ph === 'mgintro' && s.mg && sig.mg !== s.mg.n) { sig.mg = s.mg.n; youFx('¡Minijuego!'); sfx.alert(); haptic([60, 40, 60, 40, 160]); }
  if (s.ph === 'round' && s.rk && sig.rk !== s.rk.n) { sig.rk = s.rk.n; sfx.round(); haptic(45); }
  // Premios finales: aviso cuando se descubre cada uno
  const aw = s.ph === 'award' && s.aw && Array.isArray(s.aw.list) ? s.aw.list[s.aw.i] : null;
  if (aw && s.aw.r && sig.aw !== `${s.aw.n}|${s.aw.i}`) {
    sig.aw = `${s.aw.n}|${s.aw.i}`;
    if (Array.isArray(aw.ids) && aw.ids.includes(mine.id)) { youFx('¡Premio!'); sfx.good(); haptic([80, 50, 80, 50, 200]); } else { sfx.pop(); haptic(30); }
  }
  if (MANO && (s.ph === 'over') !== !!store.get('pa.ctrl')?.fin && store.get('pa.ctrl')) store.set('pa.ctrl', { ...store.get('pa.ctrl'), fin: s.ph === 'over' ? 1 : 0 });   // partida acabada: ya no se ofrece volver
  if (s.ph === 'over' && !sig.over) {
    sig.over = true;
    if (haGanado(s, mine.id)) { youFx(s.eq ? '¡Habéis ganado!' : '¡Has ganado!'); sfx.win(); haptic([120, 70, 120, 70, 320]); } else { sfx.lose(); haptic(220); }
  }
  if (s.ph !== 'over') sig.over = false;
}

// Aviso grande cuando ganas o pierdes monedas (con vibración).
function coinNotice(s, mine) {
  if (!s || !mine) { C.mo = undefined; return; }
  const mo = Number(mine.mo) || 0, gid = s.gid || '';
  if (C.mo !== undefined && C.moG === gid && mo !== C.mo) {
    const d = mo - C.mo, fx = $('cfx');
    const paga = d < 0 && ((s.pr?.k === 'shop' && s.pr.p === mine.id && s.pr.b) || (['Tienda', 'Loro vendedor'].includes(s.msg?.t) && s.msg.p === mine.id));   // comprar no es perder: sale en pequeño, junto a tus monedas, y suena la caja
    const r = paga && document.querySelector('#cme .mo')?.getBoundingClientRect();
    fx.style.left = r ? `${r.left + r.width / 2}px` : ''; fx.style.top = r ? `${r.bottom + 12}px` : '';
    fx.className = d > 0 ? 'up' : r ? 'down paga' : 'down';
    fx.innerHTML = `<b>${d > 0 ? '+' : '−'}${Math.abs(d)}</b>${MON(s)}`;
    void fx.offsetWidth; fx.classList.add('on');
    clearTimeout(C.fxT); C.fxT = setTimeout(() => fx.classList.remove('on'), 1700);
    if (d > 0) sfx.coin(d); else if (paga) sfx.shop(); else sfx.bad();
    haptic(d > 0 || paga ? 35 : [70, 50, 70]);
    const m = document.querySelector('#cme .mo');
    if (m) { m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }
  }
  const es = conEscudo(mine);
  if (C.moG === gid && C.es && !es) toast('Se te ha acabado el escudo');
  C.es = es; C.mo = mo; C.moG = gid;
}

// Tu podio en tu móvil, al acabar: el que has montado tú, quedes como quedes
function finPo(s, mine) { const u = portrait(cleanLook({ ...mine, po: mine.po || 'clasico_x_no_no' }), 'po'), i = s.eq ? (haGanado(s, mine.id) ? 0 : 1) : finalOrder(s).findIndex((p) => p.id === mine.id); return u ? `<div class="finpo"><img src="${u}" alt="Tu podio"><b>${i + 1}.º</b></div>` : ''; }
function ctrlGameHtml(s, mine) {
  const nm = (id) => (s.pl.find((q) => q.id === id) || {}).nm || '?';
  if (s.ph === 'over') {
    const won = (s.aw && Array.isArray(s.aw.list) ? s.aw.list : []).filter((a) => a && Array.isArray(a.ids) && a.ids.includes(mine.id)).map((a) => (AWARDS[a.k] || AWARDS.trota).nm);
    const gan = haGanado(s, mine.id), w = s.pl.find((q) => q.id === s.win), n = Number(mine.mo) || 0;
    return `<h2>${s.eq ? (gan ? '¡Habéis ganado!' : w ? `Ganan ${esc(nmEq(s, w))}` : '') : gan ? '¡Has ganado!' : `Gana ${esc(nm(s.win))}`}</h2><p class="muted" style="margin:0">${s.eq ? `Termináis con ${n} ${MON(s)}.` : `Terminas con ${n} ${MON(s)}.`}${won.length ? ` Te llevas ${won.length > 1 ? 'los premios' : 'el premio'} ${esc(won.join(', ').replace(/, ([^,]*)$/, ' y $1'))}.` : ''} La revancha se elige en la pantalla grande.</p>${finPo(s, mine)}${PF.resumen(s.gid) || (hayCuentas() && esInvitado() ? '<p class="muted" style="margin:0">Con una cuenta gratis, tus partidas cumplen misiones y ganas Cocotazos.</p>' : '')}<button class="btn small" id="cleave">Salir</button>`;
  }
  const aw = s.ph === 'award' && s.aw && Array.isArray(s.aw.list) ? s.aw.list[s.aw.i] : null;
  if (aw && Array.isArray(aw.ids)) {
    const d = AWARDS[aw.k] || AWARDS.trota, c = Number(s.aw.c) || 0, got = aw.ids.includes(mine.id);
    const head = `<p class="muted" style="margin:0">Premios finales · ${(Number(s.aw.i) || 0) + 1} de ${s.aw.list.length}</p><h2>${esc(d.nm)}</h2><p class="muted" style="margin:0">${esc(d.txt)}</p>`;
    if (!s.aw.r) return `${head}<h2 style="color:var(--pink)">¿Quién se lo lleva?</h2>`;
    return `${head}<h2 style="color:var(--pink)">${got ? '¡Es tuyo!' : aw.ids.map((id) => esc(nm(id))).join(' y ')}</h2>
      <p style="margin:0;font-weight:800">${esc(awardUnit(aw, d))} · ${c ? `+${c} ${MON(s)}` : 'premio de honor'}</p>`;
  }
  if (s.ph === 'round' && s.rk && Array.isArray(s.rk.rows)) {
    const to = esTorneo(s), par = pareja(s, mine.id), i = s.rk.rows.findIndex((r) => r && (r.id === mine.id || r.id === par));
    const d = i >= 0 ? Math.round(Number(s.rk.rows[i].d)) || 0 : 0, dd = `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)} ${MON(s)}`;
    return `<h2>${to ? `${Number(s.rk.rd) || 1} de ${s.goal.v} minijuegos` : `Fin de la ronda ${Number(s.rk.rd) || ''}`}</h2>${rankHtml(s, mine.id)}
      <p class="muted" style="margin:0">${s.eq ? (i === 0 ? '¡Vais en cabeza!' : `Vais ${i + 1}.º.`) : i === 0 ? '¡Vas en cabeza!' : `Vas ${i + 1}.º.`} ${to ? `Este minijuego: ${dd}` : `Esta ronda: ${dd}`}</p>`;
  }
  // Un Reto de otros dos: dices quién va a ganar mientras se presenta y, si aciertas, cobras
  if ((s.ph === 'mgintro' || s.ph === 'mg') && s.mg?.mode === 'reto' && Array.isArray(s.mg.tm) && !s.mg.tm.flat().includes(mine.id)) {
    const ap = s.mg.ap?.[mine.id] || (C.apN === s.mg.n ? C.apV : ''), abre = s.ph === 'mgintro';
    if (abre || ap) return `<h2>${abre ? '¿Quién va a ganar el Reto?' : `Has dicho que gana ${esc(nm(ap))}`}</h2><p class="muted" style="margin:0">${abre ? `Si aciertas, ganas ${ACIERTO} monedas. Si fallas, no pierdes nada.` : 'Míralo en la pantalla grande.'}</p>${abre ? `<div class="apq">${s.mg.tm.map(([id]) => { const p = s.pl.find((q) => q.id === id) || {}; return `<button data-apu="${esc(id)}" class="${ap === id ? 'on' : ''}" aria-pressed="${ap === id}" style="--c:${esc(p.co)}" ${C.live && !C.host?.pz ? '' : 'disabled'}>${face(p)}<b>${esc(p.nm)}</b></button>`; }).join('')}</div>` : ''}`;
  }
  if (s.ph === 'ask' && s.pr && s.pr.p === mine.id) {
    const v = promptView(s);
    if (v) {
      const waiting = (C.sent === s.pr.id && Date.now() - C.sentAt < 4000) || !C.live || !!C.host?.pz;
      if (C.lastPr !== s.pr.id) {
        C.lastPr = s.pr.id; C.tab = 'home';
        if (s.pr.k === 'turn') {
          // Aviso grande solo al empezar tu turno (no al volver de usar un objeto)
          const key = (s.gid || '') + '|' + s.rd + '|' + s.cur;
          if (C.turnKey !== key) { C.turnKey = key; youFx('¡Te toca!'); sfx.mine(); haptic([90, 60, 150]); } else { sfx.ask(); haptic(40); }
        } else if (!s.pr.b) { sfx.ask(); haptic(55); }
      }
      if (s.pr.k === 'turn') {
        const extra = v.opts.filter((o) => o.v !== 'roll').length;
        return extra ? `<div class="muted antes">Antes de tirar, usa los objetos que quieras:</div><div class="row${MANO && extra > 1 ? ' varios' : ''}" style="--k:${extra}">${optsHtml(v, waiting, true)}</div>` : '';
      }
      return `<h2>${esc(v.title)}</h2>${v.note ? `<div class="muted">${esc(v.note)}${v.px ? ` <span>${esc(v.px)}</span>` : ''}</div>` : ''}${cestaHtml(v.cesta, 'Has comprado:')}<div class="row${v.k === 'truc' ? ' nums' : ''}">${optsHtml(v, waiting)}</div>`;
    }
  }
  const cur = s.pl.find((q) => q.id === s.ord[s.cur]);
  let t = '', b = '', x = '';
  if (s.ph === 'msg' && s.msg) { t = s.msg.t; b = s.msg.b; if (s.msg.k === 'precios') x = preciosHtml(s); }

  else if (s.ph === 'move') b = cur && cur.id === mine.id ? 'Mira la pantalla: tu animal avanza.' : `${cur?.nm} se mueve…`;
  else if (s.ph === 'carru') b = 'La flecha elige el minijuego…';
  else if (s.ph === 'roul') b = s.roul && s.roul.k === 'mode' ? (esTorneo(s) ? 'La ruleta decide cómo se juega…' : 'La ruleta decide cómo se juega la fiesta…') : 'La ruleta decide la apuesta del reto…';
  else if (s.ph === 'duelo' && s.du) { t = 'Duelo de dados'; b = `${nm(s.du.a)} contra ${nm(s.du.b)}: el número más alto se lleva ${DUELO} monedas.`; }
  else if (s.ph === 'vuelo') b = cur && cur.id === mine.id ? '¡Vas por los aires! Mira la pantalla.' : `${cur?.nm} va por los aires…`;
  else if (s.ph === 'zip') b = cur && cur.id === mine.id ? '¡Bajas en tirolina hasta la salida!' : `${cur?.nm} baja en tirolina…`;
  else if ((s.ph === 'mg' || s.ph === 'mgintro') && s.mg && Array.isArray(s.mg.tm)) b = `Minijuego en la pantalla grande: ${modeLine(s.mg, nm)}.`;
  else if (s.ph === 'ask' && cur && cur.id !== mine.id) b = `${cur.nm} está eligiendo…`;
  if (!t && !b) return '';
  return `${t ? `<h2>${esc(t)}</h2>` : ''}<p class="muted" style="margin:0">${esc(b)}</p>${x}`;
}

function sendChoice(v) {
  const s = C.host?.s;
  if (!s || !s.pr || !ctrlRoom || !C.live || C.host.pz) return;
  C.sent = s.pr.id; C.sentAt = Date.now();
  sfx.tap(); haptic(18);
  const a = { n: Date.now(), pid: s.pr.id, v };
  fastEmit('mi', { c: cid, a });   // directo; la presencia queda de copia segura
  ctrlRoom.presence({ a }).catch(() => { C.sent = 0; renderCtrl(); });
  renderCtrl();
  setTimeout(renderCtrl, 4100);
}
// Quién va a ganar un Reto que juegan otros: se puede cambiar hasta que empieza
function sendApuesta(id) {
  const mg = C.host?.s?.mg;
  if (!mg || !ctrlRoom || !C.live || C.host.pz || (C.apN === mg.n && C.apV === id)) return;
  C.apN = mg.n; C.apV = id;
  sfx.tap(); haptic(18);
  const a = { n: Date.now(), pid: 'ap' + mg.n, v: id };
  fastEmit('mi', { c: cid, a });
  ctrlRoom.presence({ a }).catch(() => {});
  renderCtrl();
}
$('cmain').addEventListener('click', (e) => {
  const ap = e.target.closest('[data-apu]');   // ojo: data-ap lo lleva <html> (escala.js)
  if (ap) return sendApuesta(ap.dataset.apu);
  const b = e.target.closest('[data-i]');
  const o = b && C.host?.s?.pr?.o?.[+b.dataset.i];
  if (o) sendChoice(o.v);
});
// El dado responde al tocarlo, sin esperar a la tablet: salta y empieza a girar ya.
$('cdice').addEventListener('pointerdown', (e) => {
  const d = e.target.closest('[data-roll]');
  if (!d || d.disabled || !C.live) return;
  for (const x of $('cdwrap').querySelectorAll('.d3')) { x.classList.remove('idle'); x.classList.add('pre'); }
  dados3d();
  sendChoice('roll');
});
$('cdice').addEventListener('click', (e) => { const d = e.target.closest('[data-roll]'); if (d && !d.disabled && !d.classList.contains('pre')) sendChoice('roll'); });
// Respuesta al instante en el móvil: una vibración corta al tocar cualquier botón, sin esperar a la tablet
// (los mandos de los minijuegos ya dan la suya).
addEventListener('pointerdown', (e) => {
  if (S.mode !== 'ctrl') return;
  const b = e.target.closest?.('button, .btn, [data-v]');
  if (b && !b.disabled && !b.closest('#cmg') && !b.closest('#cdice')) haptic(8);
}, { passive: true, capture: true });

// ---------- Ping: lo que tarda en ir y volver un aviso entre este móvil y la tablet ----------
const PING = { n: 0, at: 0, got: 0, ms: null, okAt: 0 };
// Qué significa el número: hasta 130 ms va al momento; de 130 a 250 se nota un poco; más de 250, mala.
const PING_OK = 130, PING_BAD = 250, PING_NM = ['', 'Mala', 'Regular', 'Buena'];
const NET_TXT = {
  Buena: 'Todo llega casi al momento. No hay que hacer nada.',
  Regular: 'Se puede jugar bien, pero los botones tardan un poquito. Si notas retraso, prueba lo de abajo.',
  Mala: 'Los botones llegan tarde a la pantalla grande. Prueba esto, de más a menos útil:',
};
// Fuera de Claude: por dónde van los botones, directos por la wifi o dando la vuelta por internet
function viaTxt() {
  const i = ctrlRoom?.info?.(), h = i && (i.casa || i.peers.find((p) => p.dc));
  return !i ? '' : h ? ' Vas <b>directo a la pantalla grande por la wifi</b>, que es lo más rápido.' : ' Ahora mismo vas <b>por internet</b>. Con todos en la misma wifi suele ir más rápido.';
}
function openNet() {
  const ms = PING.ms, nm = ms === null ? '' : PING_NM[ms <= PING_OK ? 3 : ms <= PING_BAD ? 2 : 1];
  $('cnetb').innerHTML = `<div class="netb ${{ Buena: 'g', Regular: 'y', Mala: 'r' }[nm] || ''}"><b>${nm || 'Midiendo…'}</b><span>${ms === null ? '' : `${ms} ms en ir y volver`}</span></div><p>${NET_TXT[nm] || 'Espera un momento.'}${viaTxt()}</p>
    <ol class="rules"><li>Conecta todos los aparatos a la <b>misma wifi</b> (mejor la de 5 GHz), no a los datos del móvil.</li><li>Acercaos al router: una pared de por medio ya se nota.</li><li>Quita el <b>ahorro de batería</b>: duerme la wifi del móvil entre toque y toque.</li><li>Para vídeos, descargas y otras aplicaciones mientras jugáis.</li></ol>`;
  sfx.open(); $('cnet').classList.add('on');
}
$('cping').onclick = openNet;
$('cconn').onclick = () => { if (C.slow) openNet(); };
$('cnetV').onclick = () => { $('cset').classList.remove('on'); openNet(); };   // en el móvil los MS no se tocan (estorbaban): los consejos están en Opciones
$('cnetX').onclick = () => { sfx.close(); $('cnet').classList.remove('on'); };
$('cnet').onclick = (e) => { if (e.target === $('cnet')) $('cnet').classList.remove('on'); };
function drawPing() {
  const el = $('cping');
  const on = S.mode === 'ctrl' && C.joined && !C.err;
  // Durante un minijuego el ping va en la barra del mando (#cmping) y la pastilla fija se esconde
  const mgp = document.getElementById('cmping');
  el.hidden = !on || !!mgp;
  document.body.classList.toggle('hasping', on && !mgp);
  if (!on) return;
  const dead = !ctrlRoom || !C.live || C.bad || (PING.at && performance.now() - Math.max(PING.okAt, PING.t0 || 0) > 3000);
  const ms = PING.ms;
  const lvl = dead ? 0 : ms === null ? 0 : ms <= PING_OK ? 3 : ms <= PING_BAD ? 2 : 1;
  const txt = dead ? 'sin conexión' : ms === null ? '…' : MANO ? `${ms} ms` : `${ms} ms · ${PING_NM[lvl]}`;   // en el móvil, lo justo: el color ya dice si va bien
  const label = dead ? 'Sin conexión con la partida' : ms === null ? 'Midiendo la conexión' : `Conexión con la partida: ${PING_NM[lvl]}, ${ms} milisegundos`;
  const cls = dead ? 'off' : ['', 'r', 'y', 'g'][lvl];
  if ($('cset').classList.contains('on')) $('cnetms').textContent = dead || ms === null ? label : `${ms} ms · ${PING_NM[lvl]}`;
  for (const [e, base] of [[el, ''], [mgp, 'pingv ']]) {
    if (!e) continue;
    e.className = base + cls;
    e.querySelectorAll('rect').forEach((r, i) => r.classList.toggle('on', i < lvl));
    e.querySelector('b').textContent = txt;
    e.setAttribute('aria-label', label);
  }
}
// Vía rápida de las jugadas: todas van en la presencia (lo seguro: si se pierde una, la siguiente la corrige) y las
// pulsaciones sueltas (now) salen además como aviso directo, que llega antes. Cada una lleva su número de orden.
const FAST = { ok: true, q: Date.now(), win: [] };
// Un gesto (baile, emoji o frase): directo a la pantalla, y la presencia queda de copia segura
function sendRe(re) { if (!ctrlRoom) return; fastEmit('mi', { c: cid, re }); ctrlRoom.presence({ re }).catch(() => {}); }
function fastEmit(topic, data) {
  if (!FAST.ok || !ctrlRoom || typeof ctrlRoom.emit !== 'function') return false;
  const now = performance.now();
  FAST.win = FAST.win.filter((t) => now - t < 1000);
  if (FAST.win.length >= cupo(ctrlRoom)) return false;   // la sala admite unos 40 envíos por segundo entre todo: nos quedamos lejos
  FAST.win.push(now);
  ctrlRoom.emit(topic, data).catch((e) => { if (e && e.code === 'not_permitted') FAST.ok = false; });
  return true;
}
function sendMi(mi, now) {
  if (!mi || typeof mi !== 'object') return;
  UP.m = { ...mi, sq: ++FAST.q };   // aunque justo ahora no haya conexión: al volver sale lo último (que ya has soltado el joystick, por ejemplo)
  if (!ctrlRoom || !C.live) return;
  const t = performance.now();
  // Aviso directo: al momento si es una pulsación o si hace un rato del último; si no, sale enseguida con lo último que haya
  clearTimeout(UP.et);
  const cada = cupo(ctrlRoom) > 24 ? 45 : 65;   // con el cupo justo, el joystick deja sitio a los botones
  if (now || t - UP.ea >= cada) upEmit(); else UP.et = setTimeout(upEmit, cada - (t - UP.ea));
  // Copia segura por la presencia: unas 5 por segundo como mucho (antes salían 30, y sumadas a los avisos pasaban del límite de la sala)
  clearTimeout(UP.pt);
  if (!FAST.ok || t - UP.pa >= 200) upSafe(); else UP.pt = setTimeout(upSafe, 200 - (t - UP.pa));
}
const UP = { m: null, ea: 0, et: 0, pa: 0, pt: 0 };
function upEmit() { UP.ea = performance.now(); if (UP.m && !fastEmit('mi', { c: cid, m: UP.m }) && FAST.ok) UP.et = setTimeout(upEmit, 60); }
function upSafe() { UP.pa = performance.now(); if (UP.m && ctrlRoom && C.live) ctrlRoom.presence({ mi: UP.m }).catch(() => {}); }
function sendSkip(n) {
  if (!ctrlRoom || !C.live) return;
  fastEmit('mi', { c: cid, sk: n });
  ctrlRoom.presence({ sk: n }).catch(() => {});
}
// Solo ha cambiado el estado del minijuego: se actualiza el mando sin repintar el resto de la pantalla
function ctrlLive() {
  const h = C.host, s = h && h.s, mine = s && Array.isArray(s.pl) ? s.pl.find((q) => q && q.cid === cid) : null;
  if (!mine) return;
  try { ctrlMinigame(s, mine, h.mgl, sendMi, sendSkip, sendRe); } catch (e) { console.warn(e); }
}
// Pausa vista desde el móvil: el mando se para y sigue a la misma hora que la tablet (ver setPause). Lo que dice la tablet va en C.host.pau
const CP = { z: 0, a: 0, r: 0, t: 0 };
function ctrlPausa() {
  const h = C.host, p = S.mode === 'ctrl' && C.joined && h && h.pau && typeof h.pau === 'object' && typeof h.pau.z === 'number' ? h.pau : null;
  if (!p || p.z === CP.z) return;
  CP.z = p.z;
  const o = Number(p.o) || 0, a = Number(p.a) || 0, r = Number(p.r) || 0, m = p.m === 1;
  // De la hora de la tablet a la de este móvil; si los relojes aún no están en hora, se cuenta desde que llega el aviso
  const ya = () => performance.now(), local = (x, si) => (CLOCK.off === null ? si : x - CLOCK.off - (nowReal() - ya()));
  if (!a) { quitaPausa(o); return; }
  if (a !== CP.a) { CP.a = a; CP.r = 0; if (m) { RJ.pon(o); RJ.para(Math.min(ya(), local(a, ya()))); } haptic(40); }
  const el = $('cpau');
  el.classList.toggle('on', m || !!r); el.classList.toggle('cta', !!r);
  $('cpaut').hidden = !!r; $('cpaun').hidden = !r;
  if (r && r !== CP.r) {
    CP.r = r;
    const fin = local(r, ya() + PAU_MS);
    cuentaPausa($('cpaun'), () => fin - ya(), () => quitaPausa(o + (m ? r - a : 0)));
  }
}
function quitaPausa(o) {
  clearInterval(pauT); pauT = 0; CP.a = CP.r = 0;
  RJ.sigue(o); $('cpau').classList.remove('on', 'cta');
}
// Quien aloja ha cerrado la partida (o se le ha apagado la pantalla): el mando entero a media luz, para esperar o irse. Si vuelve, se quita solo.
// Tarda un pelín en salir, para que no asome en un corte de nada; si quien está sin internet es este móvil, el aviso es otro (cconn).
// Y con la pantalla del móvil recién encendida se le da un momento más, que la conexión tarda en ponerse al día.
let fueT = 0, enciende = 0;
function avisaFuera() {
  const el = $('cfue'), on = el.classList.contains('on');
  if (S.mode === 'ctrl' && C.joined && C.host && !C.live && !C.bad && !C.err) { if (!on && !fueT) fueT = setTimeout(() => { fueT = 0; if (Date.now() - enciende < 4500) return avisaFuera(); el.classList.add('on'); sfx.error(); haptic([40, 50, 40]); if ($('csal').classList.contains('on')) textoSalir(); }, 1200); return; }
  clearTimeout(fueT); fueT = 0;
  if (on) { el.classList.remove('on'); if (C.joined && C.live) { sfx.toggle(true); haptic(20); } if ($('csal').classList.contains('on')) textoSalir(); }
}
$('cfues').onclick = () => pideSalir();
// Salir de la partida solo yo: se pregunta antes, porque el botón está a mano en mitad del juego
function textoSalir() {
  const s = C.host?.s, juego = !!s && s.ph !== 'over' && Array.isArray(s.pl) && s.pl.some((q) => q && q.cid === cid);
  $('csalt').textContent = $('cfue').classList.contains('on') ? `Si la partida vuelve, puedes entrar otra vez con el código ${C.code}.` : juego && !C.host.tr ? `Los demás siguen jugando y un bot ocupa tu sitio. Puedes volver cuando quieras con el código ${C.code}.` : 'Los demás se quedan en la sala.';
}
function pideSalir() { sfx.open(); haptic(15); textoSalir(); $('csal').classList.add('on'); }
$('csalno').onclick = () => { sfx.close(); $('csal').classList.remove('on'); };
$('csal').onclick = (e) => { if (e.target === $('csal')) $('csal').classList.remove('on'); };
$('csalsi').onclick = () => { $('csal').classList.remove('on'); $('cset').classList.remove('on'); leaveCtrl(); };
addEventListener('pa-salir', pideSalir);
// Reloj común: cada eco trae la hora de la tablet. Suponiendo que la ida y la vuelta tardan parecido, la hora de la tablet
// en mitad del viaje es la que trae el eco; el error es como mucho media ida y vuelta, así que manda la muestra más rápida.
const CLK = { s: [] };
function clockSample(off, rtt) {
  const now = performance.now(), best = CLK.s.reduce((a, b) => (!a || b.rtt < a.rtt ? b : a), null);
  // Una muestra que no cuadra con la mejor (más allá de lo que explican sus retrasos) es que algún reloj ha saltado: se empieza de nuevo
  if (best && Math.abs(off - best.off) > (rtt + best.rtt) / 2 + 30) CLK.s = [];
  CLK.s.push({ off, rtt, at: now });
  CLK.s = CLK.s.filter((x) => now - x.at < 180000).slice(-40);
  const b = CLK.s.reduce((a, x) => (!a || x.rtt < a.rtt ? x : a), null);
  CLOCK.off = b.off; CLOCK.rtt = b.rtt; CLOCK.n = CLK.s.length;
}
function clockReset(host) { CLK.s = []; CLOCK.off = host ? 0 : null; CLOCK.rtt = host ? 0 : null; CLOCK.n = 0; }
// El eco puede llegar por la presencia o como aviso directo: vale el primero que llega de cada ping.
function pingEcho() {
  const raw = C.host && C.host.pe && typeof C.host.pe === 'object' ? C.host.pe[cid] : null;
  if (Array.isArray(raw)) pingGot(raw[0], raw[1]); else pingGot(raw, null);
}
function pingGot(e, hostAt) {
  if (!PING.n || e !== PING.n || PING.got === PING.n) return;
  PING.got = PING.n;
  const t4 = nowReal();
  const one = Math.max(1, Math.round(performance.now() - PING.at));
  PING.okAt = performance.now();
  PING.h = [...(PING.h || []), one].slice(-8);
  PING.ms = [...PING.h.slice(-5)].sort((a, b) => a - b)[Math.min(4, PING.h.length - 1) >> 1];   // la mediana de las últimas: un tirón suelto no la dispara
  LAG.rtt = Math.min(...PING.h);   // la mejor de las últimas medidas: lo que tarda la red cuando no se atasca
  if (typeof hostAt === 'number' && isFinite(hostAt)) clockSample(hostAt - (PING.t1 + t4) / 2, t4 - PING.t1);
  drawPing();
}
function pingTick() {
  if (S.mode !== 'ctrl' || !C.joined) {
    if (PING.n || CLOCK.off !== 0) { PING.n = 0; PING.ms = null; PING.at = 0; PING.h = []; LAG.rtt = null; clockReset(true); drawPing(); }
    return;
  }
  if (CLOCK.off === 0 && !CLK.s.length) clockReset(false);   // este dispositivo ya no aloja: su reloj vuelve a medirse contra la tablet
  // Al entrar, varias medidas seguidas para poner el reloj en hora enseguida; después, una cada 2 s
  const every = CLK.s.length < 6 ? 450 : document.body.classList.contains('inmg') ? 900 : 1800;
  if (ctrlRoom && !document.hidden && (!PING.at || performance.now() - PING.at >= every - 40)) {
    if (!PING.at) PING.t0 = performance.now();
    PING.n = Date.now(); PING.at = performance.now(); PING.t1 = nowReal();
    fastEmit('pg', { c: cid, n: PING.n });
    // Por la presencia, solo si la vía rápida no contesta: cada respuesta por ahí obliga a la tablet a reenviar la partida entera
    if (!FAST.ok || performance.now() - (PING.okAt || PING.t0) > 5000) ctrlRoom.presence({ pg: PING.n }).catch(() => {});
  }
  // Conexión mala un buen rato (10 s): se avisa una vez cada varios minutos; al mejorar, el aviso se va
  const t = performance.now(), bad = PING.ms !== null && PING.ms > PING_BAD && C.live;
  PING.badT = bad ? PING.badT || t : 0;
  const slow = bad && t - PING.badT > 10000 && !document.body.classList.contains('inmg');
  if (slow !== C.slow) { C.slow = slow; renderCtrl(); } else drawPing();
}
setInterval(pingTick, 450);
// La wifi de móviles y tablets se duerme en cuanto pasan un par de décimas sin mandar nada, y entonces lo que llega
// espera a que despierte (de 100 a 300 ms). Mientras se juega, cada aparato manda un aviso mínimo si lleva callado 0,12 s.
setInterval(() => {
  if (document.hidden) return;
  const now = performance.now();
  if (S.mode === 'ctrl') {
    if (!C.live || now - (FAST.win[FAST.win.length - 1] || 0) < 115) return;
    const s = C.host && C.host.s;
    if (document.body.classList.contains('inmg') || (s && s.pr && s.ph === 'ask' && (s.pl.find((q) => q && q.cid === cid) || {}).id === s.pr.p)) fastEmit('mi', UP.m && s && s.ph === 'mg' && s.mg && UP.m.g === s.mg.n ? { c: cid, m: UP.m } : { c: cid });   // en un minijuego, con la última jugada: si se perdió, llega ahora
  } else if (S.mode === 'game' && S.st && online.size && (S.st.ph === 'mg' || S.st.ph === 'ask')) {
    if (now - (HF.win[HF.win.length - 1] || 0) >= 115) hostEmit({ k: 1 });
  }
}, 60);
clockReset(true);

// ---------- Sala del móvil, con reconexión automática ----------
let ctrlJoin = 0, ctrlRetryT = 0, ctrlTries = 0, badT = 0, ctrlBusy = 0;   // ctrlBusy: hay una entrada a la sala en marcha
function enterCtrl(code, dir) {
  sorteaInvitado(code);
  const antes = store.get('pa.ctrl'); C.dir = dir || (antes && antes.code === code && sitioVale(antes.dir)) || '';   // dónde está la pantalla en la red de casa, si se sabe
  CP.z = 0; quitaPausa(0);
  C.code = code; C.joined = true; C.rdy = false; C.host = null; C.live = false; C.err = ''; C.bad = false; C.jn = Date.now();
  store.set('pa.ctrl', { code, t: Date.now(), nm: myProf.nm, dir: C.dir });
  live.set('c');
  show('ctrl');
  keepAwake();
  joinCtrlRoom();
  renderCtrl();
  PING.ms = null; PING.at = 0; PING.n = 0;
  clockReset(false);
  setTimeout(pingTick, 400);
}
async function joinCtrlRoom() {
  const code = C.code, my = ++ctrlJoin;
  const stale = () => my !== ctrlJoin || !C.joined || C.code !== code;
  clearTimeout(ctrlRetryT);
  if (ctrlRoom) { ctrlRoom.leave().catch(() => {}); ctrlRoom = null; }
  ctrlBusy = my;
  let r;
  try {
    const ns = await roomNs();
    if (stale()) return;
    if (!ns) { C.err = NO_ROOM_C; return renderCtrl(); }
    try { r = await ns.join(roomName(code), 'c', C.dir); } catch (e) { if (!stale()) retryCtrl(e); return; }
  } finally { if (ctrlBusy === my) ctrlBusy = 0; }
  if (stale()) { r.leave().catch(() => {}); return; }
  ctrlRoom = r; ctrlTries = 0; C.err = '';
  const via = r.info?.();
  if (via && via.casa && sabeRed()) { C.dir = via.dir; store.set('pa.ctrl', { code, t: Date.now(), nm: myProf.nm, dir: C.dir }); otraVersion(via.v); }
  PACK.presta(r.dueno).then((ok) => { if (ok && ctrlRoom === r) r.presence({ pk: 1 }).catch(() => {}); });   // quien tiene el pack se lo deja a la pantalla
  const lost = (e) => { if (ctrlRoom !== r) return; ctrlRoom = null; C.live = false; retryCtrl(e); };
  r.onConnection((c) => {
    clearTimeout(badT);
    if (c) { if (C.bad) { C.bad = false; sfx.toggle(true); renderCtrl(); } } else badT = setTimeout(() => {
      C.bad = true; sfx.error(); haptic([40, 50, 40]); renderCtrl();
      if (sabeRed() && ctrlRoom === r) { C.dir = sitioLargo(C.host?.rd) || C.dir; joinCtrlRoom(); }   // la app busca la pantalla otra vez, por internet y por la red de casa
    }, 2500);
  }, lost);
  r.onPeers((ch) => {
    const hosts = ch.peers.filter((p) => !p.sameTab && p.presence && p.presence.r === 'h' && p.presence.code === code)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    C.live = !!hosts[0];
    if (hosts[0]) {
      const h = hosts[0].presence, was = C.host;
      // Lo que ya llegó por la vía rápida y es más nuevo que esta copia, se queda
      if (was && was.code === h.code) {
        const oldS = was.zs > (h.zs || 0) && was.zs - (h.zs || 0) < 15000, zl = (h.mgl && h.mgl.zq) || 0, oldL = was.mgl && was.mgl.zq > zl && (!zl || was.mgl.zq - zl < 15000);
        const oldP = was.pau && h.pau && was.pau.z > h.pau.z;
        C.host = oldS || oldL || oldP ? { ...h, ...(oldP ? { pau: was.pau, pz: was.pz } : null), ...(oldS ? { s: was.s, zs: was.zs } : null), ...(oldL ? { mgl: was.mgl } : null) } : h;
      } else C.host = h;
      simMovil();
    }
    pingEcho();
    live.set('c');
    ctrlPausa();
    renderCtrl();
  }, lost);
  if (typeof r.on === 'function') r.on('pe', (m) => {
    const d = m && m.data;
    if (ctrlRoom !== r || !d || typeof d !== 'object') return;
    if (d.c === cid) pingGot(d.n, d.h);
    const h = C.host;
    if (!h) return;
    if (d.pau && typeof d.pau === 'object' && d.pau.z > (h.pau?.z || 0)) { C.host = { ...h, pau: d.pau, pz: d.pau.a ? 1 : 0 }; ctrlPausa(); renderCtrl(); }
    if (d.l && typeof d.l === 'object' && typeof d.l.zq === 'number' && !(h.mgl && h.mgl.zq >= d.l.zq && h.mgl.zq - d.l.zq < 15000)) {
      if (!d.l.mk && h.mgl?.mk && h.mgl.n === d.l.n) d.l.mk = h.mgl.mk;   // el marcador no ha cambiado
      C.host = { ...C.host, mgl: d.l };
      if (document.body.classList.contains('inmg')) ctrlLive(); else renderCtrl();
    }
    if (d.s && typeof d.s === 'object' && typeof d.zs === 'number' && !(h.zs >= d.zs && h.zs - d.zs < 15000)) { C.host = { ...C.host, s: d.s, zs: d.zs }; renderCtrl(); }
  }, () => {});
  r.presence({ r: 'c', cid, j: code, jn: C.jn, prof: myProf, a: null, re: null, bye: null, rdy: C.rdy ? 1 : 0, sab: sabidos().join(), sy: getAudio().simOn ? 1 : 0 }).catch((e) => console.warn(e));
  renderCtrl();
}
// Sin internet, el juego de la pantalla y el de este móvil pueden no ser el mismo: se avisa una vez
let avisadaV = 0;
async function otraVersion(v) {
  if (!v || avisadaV === v) return;
  avisadaV = v;
  try { const j = await (await fetch('./version.json')).json(); if (j.v !== v) toast('Este móvil y la pantalla tienen versiones distintas del juego. Si algo falla, conéctalos un momento a internet para que se actualicen.', 7000); } catch { /* da igual */ }
}
function retryCtrl(e) {
  clearTimeout(ctrlRetryT);
  if (!C.joined) return;
  if (e && TERMINAL.includes(e.code)) { C.err = NO_ROOM_C; return renderCtrl(); }
  // Si ya se estaba dentro y la sala no aparece, es que quien aloja la ha cerrado: se sigue mirando por si vuelve (avisaFuera)
  const cerrada = !!(e && e.code === 'noexiste' && C.host);
  // (si la pantalla acaba de poner el código, puede tardar un momento en estar: se mira tres veces)
  if (e && e.code === 'noexiste' && !cerrada && ctrlTries >= 2) { ctrlTries = 0; if (MANO && store.get('pa.ctrl')?.code === C.code) store.del('pa.ctrl'); C.err = `No hay ninguna sala con el código ${C.code}. Mira que sea el que sale en la pantalla grande.`; return renderCtrl(); }
  if (e && e.code === 'nocasa' && !C.host && ctrlTries >= 1) { ctrlTries = 0; C.err = 'No encuentro esa pantalla. Mira que este aparato esté en la misma wifi que ella, aunque no tenga internet, y que el código sea ese.'; return renderCtrl(); }
  if (e && e.code === 'llena') { C.err = 'Esa sala ya está llena.'; return renderCtrl(); }
  if (e && e.code === 'muchos') { C.err = 'Has probado muchos códigos seguidos. Espera un rato y vuelve a entrar.'; return renderCtrl(); }
  C.bad = !cerrada;
  renderCtrl();
  ctrlRetryT = setTimeout(() => { if (C.joined && !ctrlRoom) joinCtrlRoom(); }, Math.min(8000, 1500 * ++ctrlTries));
}
function leaveCtrl() {
  sfx.tap();
  C.joined = false; C.host = null; C.live = false; C.err = ''; C.bad = false; C.rdy = false; C.slow = false; simMovil();
  ctrlJoin++;
  clearTimeout(ctrlRetryT); clearTimeout(badT);
  live.del('c');
  if (C.view) toggleView();
  CP.z = 0; quitaPausa(0); $('csal').classList.remove('on');
  ctrlMinigame(null);   // el mando del minijuego, si estaba puesto
  const r = ctrlRoom;
  ctrlRoom = null;
  // Se despide para que la tablet lo quite de la lista en vez de esperarle.
  if (r) r.presence({ bye: 1 }).catch(() => {}).then(() => setTimeout(() => r.leave().catch(() => {}), 250));
  renderCtrl();
  dirSync();
}
// «Ver tablero» en el móvil: el tablero a pantalla completa con zoom y desplazamiento
const VW = { pts: new Map(), d0: 0, a0: 0, moved: 0, hintT: 0, tap: null };
const TAP_SLOP = 12;   // píxeles que puede moverse el dedo y seguir siendo un toque
// Lo que se puede tocar ahora en la vista del tablero: 'die' (tirar el dado), 'route' (elegir camino) o nada.
function viewTapKind() {
  const s = C.host?.s, mine = s && Array.isArray(s.pl) ? s.pl.find((p) => p && p.cid === cid) : null;
  if (!C.view || !C.live || !s || !mine || s.ph !== 'ask' || !s.pr || s.pr.p !== mine.id || C.sent === s.pr.id) return '';
  return s.pr.k === 'turn' ? 'die' : s.pr.k === 'branch' ? 'route' : '';
}
function viewHint(txt, ms = 2600) {
  const el = $('cvhint');
  el.textContent = txt; el.hidden = false;
  clearTimeout(VW.hintT);
  VW.hintT = setTimeout(() => { el.hidden = true; }, ms);
}
function viewTap(x, y) {
  const kind = viewTapKind();
  if (!kind || !board) return;
  const hit = board.pickAt(x, y);
  if (!hit || hit.k !== kind) return;
  if (kind === 'die') { board.pokeDie(); sfx.dice(); sendChoice('roll'); }
  else if (hit.ok === false) { sfx.error(); haptic(40); viewHint('No te llegan las monedas para ese camino'); }
  else sendChoice(hit.v);
}
function toggleView(force) {
  C.view = typeof force === 'boolean' ? force : !C.view;
  document.body.classList.toggle('view', C.view);
  $('board').style.display = C.view ? '' : 'none';
  $('cvbar').hidden = !C.view;
  $('cvhint').hidden = !C.view;
  clearTimeout(VW.hintT);
  if (C.view) {
    $('cvhint').textContent = 'Arrastra para moverte · pellizca para acercar';
    VW.hintT = setTimeout(() => { $('cvhint').hidden = true; }, 3500);
    const b = ensureBoard();
    if (b) { b.follow = 'follow'; b.st = null; b.freeCam(false); }
    $('cvcen').textContent = 'Mover';
  } else if (board) { board.follow = 'auto'; board.freeCam(false); }
  renderCtrl();
}
function vwFree() {
  if (board && !board.free) { board.freeCam(true); $('cvcen').textContent = 'Seguir'; }
}
const cvs = $('board');
cvs.addEventListener('pointerdown', (e) => {
  if (!C.view) return;
  try { cvs.setPointerCapture(e.pointerId); } catch { /* */ }
  VW.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  // Un solo dedo que casi no se mueve es un toque (dado o flecha); si se mueve, arrastra el tablero.
  VW.tap = VW.pts.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), drag: false } : null;
  if (VW.pts.size === 2) { const [p, q] = [...VW.pts.values()]; VW.d0 = Math.hypot(p.x - q.x, p.y - q.y); VW.a0 = Math.atan2(q.y - p.y, q.x - p.x); }
});
cvs.addEventListener('pointermove', (e) => {
  if (!C.view || !VW.pts.has(e.pointerId)) return;
  const prev = VW.pts.get(e.pointerId);
  const nx = e.clientX, ny = e.clientY;
  if (VW.pts.size === 1) {
    const tp = VW.tap;
    if (tp && tp.id === e.pointerId && !tp.drag) {
      if (Math.hypot(nx - tp.x, ny - tp.y) <= TAP_SLOP) return;   // todavía puede ser un toque: no mueve la cámara
      tp.drag = true;
    }
    if (Math.abs(nx - prev.x) + Math.abs(ny - prev.y) > 0) { vwFree(); board?.panBy(nx - prev.x, ny - prev.y); }
  } else if (VW.pts.size === 2) {
    vwFree();
    VW.pts.set(e.pointerId, { x: nx, y: ny });
    const [p, q] = [...VW.pts.values()];
    const d = Math.hypot(p.x - q.x, p.y - q.y), an = Math.atan2(q.y - p.y, q.x - p.x);
    if (VW.d0 > 10 && d > 10) board?.zoomBy(VW.d0 / d);
    board?.rotateBy(-(an - VW.a0));
    VW.d0 = d; VW.a0 = an;
    return;
  }
  VW.pts.set(e.pointerId, { x: nx, y: ny });
});
const vwUp = (e) => {
  VW.pts.delete(e.pointerId); if (VW.pts.size < 2) VW.d0 = 0;
  const tp = VW.tap;
  if (tp && tp.id === e.pointerId) {
    VW.tap = null;
    if (e.type === 'pointerup' && !tp.drag && performance.now() - tp.t < 700 && Math.hypot(e.clientX - tp.x, e.clientY - tp.y) <= TAP_SLOP) viewTap(e.clientX, e.clientY);
  }
};
cvs.addEventListener('pointerup', vwUp);
cvs.addEventListener('pointercancel', vwUp);
cvs.addEventListener('wheel', (e) => { if (!C.view) return; e.preventDefault(); vwFree(); board?.zoomBy(e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });
$('cvback').onclick = () => { sfx.tap(); toggleView(false); };
$('cvzin').onclick = () => { sfx.tap(); vwFree(); board?.zoomBy(1 / 1.3); };
$('cvzout').onclick = () => { sfx.tap(); vwFree(); board?.zoomBy(1.3); };
$('cvcen').onclick = () => {
  sfx.tap();
  if (!board) return;
  if (board.free) { board.freeCam(false); $('cvcen').textContent = 'Mover'; } else vwFree();
};

// Al volver a la pestaña o recuperar la red, se reabre lo que haga falta.
function wake() {
  if (document.hidden) return;
  enciende = Date.now();
  if (S.mode === 'game' || (S.mode === 'ctrl' && C.joined)) keepAwake();
  // (si ya se está entrando no se pide otra vez: dos entradas a la vez a la misma sala podrían pisarse)
  if (S.mode === 'ctrl' && C.joined && !C.err) { if (!ctrlRoom && !ctrlBusy) joinCtrlRoom(); else renderCtrl(); }
  if (hostWanted() && !hostRoom && !hostBusy) openHostRoom();
}
addEventListener('visibilitychange', wake);
addEventListener('online', wake);
addEventListener('pageshow', wake);

// ======================================================================
// Arranque y recarga en caliente
// ======================================================================
addEventListener('pointerdown', () => { unlockAudio(); if (S.mode === 'game' || S.mode === 'ctrl') keepAwake(); if (MANO) musicNow(); }, { once: true });
if (MANO) document.addEventListener('visibilitychange', () => callaAudio(document.hidden));   // con el móvil en el bolsillo no suena nada

// Al apuntar al QR, el móvil abre siempre el navegador. Si es un móvil o una tablet, se da a elegir: el juego instalado o seguir aquí.
const esIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const VIEJA = !PLAY.en;   // mientras no esté en Google Play, vale la app que se descarga de la web
const enNavegador = () => false && ownNet() && !window.PAApp && (esIphone || /Android/.test(navigator.userAgent))
  && navigator.standalone !== true && !['standalone', 'fullscreen', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches);
function preguntaDonde(sala, noApp, sigue) {
  const el = $('donde');
  store.set('pa.ctrl', { code: sala, t: Date.now() });   // si cierra esto o se actualiza el juego, en «Jugar» le queda el botón de esa sala
  $('dondec').textContent = sala;
  // Si el juego no está instalado, el navegador vuelve aquí con «app=no»
  const falta = () => { $('dondet').textContent = 'No se ha abierto el juego: en este aparato no está instalado o es una versión antigua. Descárgalo e instálalo encima, o sigue en el navegador.'; $('dondeb').hidden = false; if (!VIEJA) $('dondeb').href = PLAY.url; };
  $('dondea').hidden = esIphone; $('dondeb').hidden = true;
  // La página que da una pantalla sin internet: aquí solo se puede pasar a la app nueva
  const casa = DE_PANTALLA && `intent://casa/${DE_PANTALLA.d}/${sala}#Intent;scheme=partyanimal;package=com.partyanimal.juego;S.browser_fallback_url=${encodeURIComponent(`http://${DE_PANTALLA.d}/${sala}?app=no`)};end`;
  if (casa) {
    $('dondet').textContent = noApp ? 'No se ha abierto el juego: en este móvil no está instalado o es una versión antigua. Puedes seguir en el navegador.' : '¿Tienes la app nueva? Entra desde ella y lo que ganes se guarda en tu cuenta. Si no, sigue en el navegador.';
    $('dondea').hidden = noApp;
    $('dondea').onclick = () => { sfx.go(); location.href = casa; };
    $('donden').onclick = () => { unlockAudio(); sfx.tap(); el.classList.remove('on'); sigue(); };
    el.classList.add('on');
    return;
  }
  $('dondet').textContent = esIphone ? 'El iPhone no deja que un QR abra el juego de la pantalla de inicio. Si lo tienes ahí, ábrelo, toca «Jugar», «Unirse a una partida» y «Escanear QR», o escribe este código. También puedes seguir aquí.' : '¿Tienes el juego instalado? Puedes entrar desde él o seguir en el navegador.';
  if (noApp && !esIphone) falta();
  let pase = null, desde = 0;
  const pide = () => { if (!pase || Date.now() - desde > 120e3) { desde = Date.now(); pase = daPase(sala).catch((e) => { console.warn(e); pase = null; return ''; }); } return pase; };
  if (!esIphone && VIEJA) pide();   // se pide ya, para que al tocar el botón no haya que esperar
  $('dondea').onclick = async () => {
    sfx.go();
    setTimeout(() => { if (!document.hidden && el.classList.contains('on')) falta(); }, 6500);
    if (!VIEJA) { location.href = abreApp(sala, enlace(sala) + '&app=no'); return; }
    const n = await Promise.race([pide(), new Promise((r) => setTimeout(r, 5000, ''))]); pase = null;   // cada pase vale una vez
    if (!n) { $('dondet').textContent = 'No se ha podido abrir el juego. Comprueba la conexión, ábrelo tú y escribe este código, o sigue en el navegador.'; return; }
    location.href = `intent://sala/${n}#Intent;scheme=partyanimal;package=com.partyanimal.juego;S.browser_fallback_url=${encodeURIComponent(enlace(sala) + '&app=no')};end`;
  };
  $('donden').onclick = () => { unlockAudio(); sfx.tap(); el.classList.remove('on'); sigue(); };
  el.classList.add('on');
}
// La app de Android recibe del navegador un pase de 5 números y lo cambia por el código de la sala
const esPase = (c) => !!window.PAApp && /^\d{5}$/.test(c || '');
async function dePase(n) {
  toast('Entrando en la sala…');
  try { window.paSala(await leePase(n)); } catch (e) { console.warn(e); toast(e && e.code === 'noexiste' ? 'Ese enlace ha caducado. Escanea otra vez el QR' : 'No se ha podido entrar. Comprueba la conexión y escanea otra vez el QR'); }
}
// La app de Android avisa por aquí cuando se abre desde un QR y ya estaba en marcha
window.paSala = (code, dir) => {
  if (esPase(code)) { dePase(code); return true; }
  if (!esCod(code) || (S.mode === 'ctrl' && C.joined && C.code === code)) return true;
  if (S.mode === 'game') { toast('Este aparato tiene una partida abierta. Sal de ella para entrar en otra'); return true; }
  if (S.mode === 'ctrl' && C.joined) leaveCtrl();
  if (S.mode === 'setup') $('bBack').click();
  if (S.mode === 'train') TR.cierra();
  $('edmodal').classList.remove('on'); $('cta')?.classList.remove('on'); C.tr = false;
  quickJoin(code, sitioVale(dir));
  return true;
};

// En la página que da una pantalla sin internet no están las cuentas ni lo guardado en este móvil: se elige quién es de los que ya han jugado en ella
async function quienEres(sigue) {
  const l = (await pideNota().then((x) => (Array.isArray(x) ? x : []))).slice(0, 12).map(cleanProfile), el = $('quien');
  if (!l.length) return quienSoy({}, sigue);
  $('quienl').innerHTML = l.map((p, i) => { const f = portrait(p); return `<button class="btn" data-q="${i}"><span class="lbf${marco(p).c}" style="${esc(marco(p).s)}">${f ? `<img src="${f}" alt="">` : ''}</span><span translate="no">${esc(p.nm)}</span></button>`; }).join('');
  $('quienl').onclick = (e) => { const b = e.target.closest('[data-q]'); if (!b) return; unlockAudio(); sfx.good(); el.classList.remove('on'); keepProf(l[b.dataset.q]); sigue(); };
  $('quienn').onclick = () => { unlockAudio(); sfx.tap(); el.classList.remove('on'); quienSoy({}, sigue); };
  el.classList.add('on');
}

function start(d) {
  const hs = d && d.S, hc = d && d.C;
  if (hs && hs.mode === 'game' && hs.st && hs.st.v === 3) {
    Object.assign(S, { lob: hs.lob || [], goal: cleanGoal(hs.goal), code: hs.code, st: hs.st });
    startGameView();
    openHostRoom();
    return;
  }
  if (hs && hs.mode === 'setup' && hs.code) {
    Object.assign(S, { lob: hs.lob || [], goal: cleanGoal(hs.goal), code: hs.code, st: null });
    return renderSetup();
  }
  if (hs && hs.mode === 'ctrl' && hc) {
    if (hc.joined && esCod(hc.code || '')) { enterCtrl(hc.code); if (hc.view) toggleView(); return; }
    C.code = hc.code || ''; show('ctrl');
    return renderCtrl();
  }
  // Código QR (…?sala=K7M2P): entra directo a esa partida como mando
  const qs = new URLSearchParams(location.search), sala = DE_PANTALLA ? DE_PANTALLA.c : esPase(qs.get('sala')) ? qs.get('sala') : limpiaCod(qs.get('sala')), noApp = qs.get('app') === 'no', dir = sitioLargo(qs.get('r')) || sitioVale(qs.get('r'));
  if (DE_PANTALLA && location.hash.startsWith('#yo=')) { try { keepProf(cleanProfile(JSON.parse(decodeURIComponent(location.hash.slice(4))))); } catch { /* no era un personaje */ } history.replaceState(null, '', location.pathname + location.search); }
  if (qs.has('sala') || (DE_PANTALLA && noApp)) { qs.delete('sala'); qs.delete('app'); qs.delete('r'); history.replaceState(null, '', location.pathname + (String(qs) ? '?' + qs : '') + location.hash); }
  if (esPase(sala)) { renderHome(); dePase(sala); return; }
  if (esCod(sala)) {
    const entra = () => {
      if (hasProf()) return enterCtrl(sala, dir);
      if (DE_PANTALLA) return quienEres(() => enterCtrl(sala));
      store.set('pa.ctrl', { code: sala, t: Date.now() });   // si cancela el perfil, en el inicio le queda el botón de esa sala
      quienSoy({ t: '¿Cómo quieres jugar?', b: 'Entrar como invitado', sala }, () => enterCtrl(sala, dir));
    };
    const yaEstaba = DE_PANTALLA && (live.get()?.m === 'c' || (esIphone && !noApp));   // (al recargar a mitad de partida no se pregunta; en el iPhone, sin internet, no hay otra)
    if (enNavegador() && !yaEstaba) { renderHome(); preguntaDonde(sala, noApp, entra); return; }
    if (!hasProf()) renderHome();
    return entra();
  }
  // Recarga normal: se vuelve solo a donde se estaba (la tablet a su partida, el móvil a su sala).
  const was = live.get(), age = was && typeof was.t === 'number' ? Date.now() - was.t : Infinity;
  const ctrl = store.get('pa.ctrl');
  if (was && was.m === 'h' && age < 20 * 60e3 && resumeHost()) return;
  if (was && was.m === 'c' && age < 3 * 3600e3 && ctrl && esCod(ctrl.code || '')) return enterCtrl(ctrl.code, sitioVale(ctrl.dir));
  renderHome();
}
setInterval(live.beat, 5000);
addEventListener('pagehide', live.beat);
window.claude?.hot?.snapshot?.(() => ({
  S: { mode: S.st?.tr || S.mode === 'train' ? 'home' : S.mode, lob: S.lob, goal: S.goal, code: S.code, st: S.st },
  C: { code: C.code, joined: C.joined, view: C.view },
}));
// ======================================================================
// Entrenamiento (entreno.js): probar un minijuego suelto con bots
// ======================================================================
montaTele({ sfx });
conMarcas(MARCAS); { const e = document.createElement('style'); e.textContent = (self.PAz || String)(MARCAS.CSSM, 1); document.head.append(e); }
const TR = montaEntreno({
  marcas: MARCAS, cuentas: hayCuentas, conCuenta: () => !!cartera(),
  pack: PACK,
  $, esc, pick, S, store, show, wipe, sfx, unlockAudio, keepAwake, setMusic, renderHome, publicState, portrait, face, ICONS, echar, intro: pintaIntro,
  yo: () => myProf, bot: randomProfile, nombres: BOT_NAMES, online: (c) => online.has(c), mg: () => MG, pausa: () => setPause(true), corre: runMinigame, sitios: mgSeats,
  abreSala: (c) => { S.code = c || nuevoCod(); lastA.clear(); echados.clear(); openHostRoom(); }, cierraSala: () => { leaveHostRoom(); S.code = ''; S.lob = []; }, presencia: pushPresence, qr: () => withQr() && drawQr($('trqr'), S.code), conQr: withQr, qrGrande: () => qrGrande('trqr'),
  mando: () => { unlockAudio(); if (hasProf()) goJoin(true); else quienSoy({ t: '¿Cómo quieres jugar?', b: 'Entrar como invitado' }, () => goJoin(true)); },
  limpia: () => { S.st = null; clearInterval(loopId); }, bucle: () => { clearInterval(loopId); loopId = setInterval(() => { const st = S.st; if (st?.tr && st.ph === 'mgintro') { if (!S.pause && Date.now() >= st.until) TR.arranca(); } else mgSeats(); }, 100); },
});
$('bTrain').onclick = () => { unlockAudio(); sfx.open(); TR.abre(); };
montaTablet();   // lo último: sus medidas van por encima de las del móvil
// Con el menú ya en pantalla van llegando los minijuegos, de uno en uno; mientras se juega a uno, no
setTimeout(() => precarga(() => !document.hidden && !MG && !document.body.classList.contains('inmg')), 3500);
if (new URLSearchParams(location.search).has('dbg')) window.__pa = { S, C, onState, renderCtrl, board: () => board, seats: () => mgPl || [], mg: () => MG };   // solo para pruebas
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
