// Minijuegos de CoCo Party: arranque de cada minijuego en la tablet y armazón del mando del móvil.
// Cada minijuego vive en su mg-*.js y ofrece play(stage, info) para la tablet y ctrl(c) para el móvil.
// La tablet dibuja el minijuego en 3D y manda; los móviles son el mando.
import { PC } from './calidad.js';
import { haptic, sfx, setMusic, masMusica, velMusica, tapaMusica } from './sfx.js';
import { MINIGAMES, T, guiaMs } from './rules.js';
import { palco, mandoPalco } from './mgpalco.js';
import { EQUIPO, forma } from './simbolos.js';
import { esc, modeLine, injectCss, Stage, setup, poseSvg, ctlSide, setCtlSide, LAG, holdBtn, TEAM_COL } from './mgkit.js';
import { performance, setInterval, clearInterval } from './reloj.js';
import { guiaCartas, guiaBarra } from './guiamg.js';
export { fmtS, MGDBG, teamName, modeLine } from './mgkit.js';

// Cada minijuego se descarga solo cuando va a salir, y así el juego abre con la mitad de archivos. MODS: los que ya están aquí; VIENEN: los que
// están de camino. Al presentarse un minijuego se pide el suyo; los demás van llegando de uno en uno con el aparato tranquilo (precarga).
const MODS = {}, VIENEN = {}, dormido = (ms) => new Promise((r) => setTimeout(r, ms));
async function trae(id) {
  for (let i = 0; ; i++) {
    // (si falla la conexión se vuelve a pedir con otra dirección: algunos navegadores recuerdan el fallo de la primera)
    try { return (MODS[id] = await import(`./mg-${id}.js${i ? '?r=' + i : ''}`)); } catch (e) { console.warn('Minijuego sin cargar:', id, e); if (i > 3) throw e; await dormido(300 * (i + 1) ** 2); }
  }
}
/** Trae un minijuego, si no está ya. */
export function carga(id) {
  const q = MINIGAMES.some((m) => m.id === id) ? id : 'ya';
  if (MODS[q]) return Promise.resolve(MODS[q]);
  return VIENEN[q] || (VIENEN[q] = trae(q).finally(() => { delete VIENEN[q]; }));
}
// Los récords (marcas.js) los pone main.js: qué enseñar a quien acaba de hacer una marca, y su mejor marca para la guía
let MAR = null;
export const conMarcas = (o) => { MAR = o; };
let previo = false;
/** Va trayendo los demás poco a poco mientras libre() diga que sí: ninguno hará esperar ni dependerá de la conexión a media partida. */
export function precarga(libre) {
  if (previo) return; previo = true;
  const l = MINIGAMES.map((m) => m.id), ocio = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 4000 }) : (f) => setTimeout(f, 80);
  const uno = () => {
    while (l.length && MODS[l[0]]) l.shift();
    if (!l.length) return;
    if (!libre()) { setTimeout(uno, 1500); return; }
    carga(l.shift()).catch(() => {}).then(() => setTimeout(() => ocio(uno), 200));
  };
  ocio(uno);
}

// La música de los minijuegos (mg-sones.js) se trae una sola vez, la primera que hace falta. Estos cuatro ya llevan la suya dentro.
let SON = null;
const sones = () => (SON ||= import('./mg-sones.js').then((m) => { masMusica(m.pon); return true; }).catch(() => { SON = null; return false; }));
const CON_LA_SUYA = /^(karts|lava|baile|loros)$/;
// Entra cuando el juego empieza de verdad (no en el título ni en la cuenta atrás) y se va al acabar. Con poco tiempo por delante se acelera, menos en
// ¡YA!, donde se cuenta de cabeza. En la explicación no suena.
function banda(opts, info) {
  const viene = !opts.dedo && !CON_LA_SUYA.test(opts.id) && sones(); let suena = false, acabado = false, vel = 1, calla = false;
  return (o) => {
    if (!viene || acabado) return;
    if (!o || o.ph === 'end') { acabado = true; if (suena) { suena = false; setMusic(null); } return; }
    if (!suena && o.ph && !/^(intro|ready|count|prac|rest)$/.test(o.ph)) { suena = true; velMusica(vel = 1); viene.then((ok) => { if (ok && suena) setMusic('mg-' + opts.id); }); }
    const v = suena && opts.id !== 'ya' && (info.mk?.[1] || (o.ph === 'go' && o.left > 0 && o.left <= 8)) ? 1.14 : 1;
    if (v !== vel) velMusica(vel = v);
    if (opts.id === 'coquito' && suena && calla !== (o.mi === 2)) tapaMusica(calla = !calla);   // como en las estatuas: mientras mira, se calla
  };
}

// ---------- Entrada principal (tablet) ----------
// opts: { id, mg, pl: [{id,nm,an,co,h,e,n,bot}], prizes(rank), onLive(obj), leave() }
// Devuelve { input(pid, mi), skip(pid), stats, stop(), done: Promise<rank|null> }.
export function playMinigame(opts) {
  const info = setup(opts);
  const stage = new Stage(opts.id);
  // El palco: los eliminados van en cada aviso a los móviles (fu), para que su mando pase a ser el de los gestos
  let ult = null;
  const pc = stage.palco = palco(stage, info, () => { if (ult && !stopped) opts.onLive({ ...ult, fu: pc.ids }); });
  info.onLive = (o) => { ult = recs ? { ...o, rec: recs } : o; opts.onLive(pc.ids.length ? { ...ult, fu: pc.ids } : ult); };
  const suena = banda(opts, info), manda = info.onLive; info.onLive = (o) => { suena(o); manda(o); };
  let stopped = false, finish, oye = null, recs = null;
  // Al acabar, las marcas de cada persona van en todos los avisos que queden (rec); quien haya batido la suya contesta (rc) y sale una cinta en el podio
  info.nuevos = new Map();
  info.alFin = (rank) => { if (recs || stopped) return; recs = opts.marcas?.(info.rec, rank) || null; if (recs && ult) info.onLive(ult); };
  const done = new Promise((res) => { finish = res; });
  // Lo que manda cada móvil mientras el minijuego aún se está montando espera aquí y se le da en cuanto empieza a escuchar
  const espera = new Map(), montado = new Map();
  Object.defineProperty(info, 'input', { configurable: true, enumerable: true, get: () => oye, set: (f) => { oye = f; const l = [...espera]; espera.clear(); for (const [pid, mi] of l) api.input(pid, mi); } });
  const api = {
    input: (pid, mi) => {
      if (mi && mi.rc) { if (recs && pid in recs && !info.nuevos.has(pid)) { info.nuevos.set(pid, mi.rc === 2 ? 2 : 1); info.pintaRec?.(pid); } return; }
      if (!oye) { espera.set(pid, mi); return; }
      try {
        // Otro montaje del mando en el mismo móvil (ha recargado la página): sus cuentas empiezan de cero, así que se olvidan las de antes
        if (mi && typeof mi.mt === 'number' && mi.mt !== montado.get(pid)) { if (montado.has(pid)) info.onSeat?.(pid, false); montado.set(pid, mi.mt); }
        oye(pid, mi);
      } catch (e) { console.warn(e); }
    },
    // «Saltar» del ensayo: cuando lo pulsan todos los que tienen móvil, el ensayo termina
    skip: (pid) => { try { info.skip?.(pid); } catch (e) { console.warn(e); } },
    // Un bot ocupa el sitio de quien se ha ido (bot = true) o lo deja libre porque ha vuelto (false): p.bot ya está cambiado
    seat: (pid, bot) => { try { info.onSeat?.(pid, bot); } catch (e) { console.warn(e); } },
    // Un baile, un emoji o una frase de alguien que está en el palco. Devuelve true si se ha visto
    gesto: (pid, re) => { try { return pc.gesto(pid, re); } catch (e) { console.warn(e); return false; } },
    stats: info.stats, rec: info.rec,
    figura: (pid) => info.quien?.(pid) || info.figura?.(pid),   // (para la explicación: hacia dónde mueve la palanca)
    stop: () => { if (stopped) return; stopped = true; suena(null); stage.dispose(); finish(null); },
    done,
  };
  (async () => {
    let rank = null;
    try { const m = MODS[opts.id] || await carga(opts.id); if (stopped) return; rank = await m.play(stage, info); } catch (e) { console.error(e); }
    if (stopped) return;
    // Cortinilla de salida: el escenario se quita cuando la pantalla está tapada
    try { await opts.leave?.(); } catch (e) { /* sin cortinilla */ }
    if (stopped) return;
    stopped = true;
    stage.dispose();
    finish(rank || info.mg.tm.map((_, i) => i));
  })();
  return api;
}

// ======================================================================
// Mando del móvil durante el minijuego
// ======================================================================
const CM = { el: null, key: '', g: null, cleanup: null, rot: false, pose: 'any', skipped: 0 };
const ROT_KEY = 'pa.rot';
function rotPref() { try { return JSON.parse(localStorage.getItem(ROT_KEY)) || {}; } catch { return {}; } }
function saveRot(pose, on) { if (pose === 'any') return; try { localStorage.setItem(ROT_KEY, JSON.stringify({ ...rotPref(), [pose]: on })); } catch { /* */ } }
// En el entrenamiento con un solo aparato, el mando ocupa un trozo de la pantalla: su postura es la de ese trozo y no se gira
export function ponAqui(v) { CM.aqui = !!v; }
/** El mando de la explicación (demo.js): el de verdad, dentro del elemento en. Con en = null se quita y todo queda como antes. */
export function mandoDemo(en, s, mine, live) {
  if (en) { if (!CM.en) { ctrlMinigame(null); CM.era = CM.aqui; } CM.en = en; CM.aqui = true; ctrlMinigame(s, mine, live, () => {}, () => {}, null); return; }
  if (!CM.en) return;
  ctrlMinigame(null); CM.en = null; CM.aqui = !!CM.era;
}
const natural = () => (CM.aqui && CM.el ? (CM.el.clientWidth > CM.el.clientHeight ? 'h' : 'v') : innerWidth > innerHeight ? 'h' : 'v');
// Cómo queda el mando ahora mismo: 'h' apaisado o 'v' de pie (contando el giro a mano)
const layoutNow = () => ((natural() === 'h') !== CM.rot ? 'h' : 'v');
// Cuenta atrás de la vuelta: tapa el mando, cuenta 3, 2, 1 y lo devuelve
function backStart(ms) {
  const o = document.createElement('div');
  o.className = 'cmback';
  o.innerHTML = '<span>¡Has vuelto!</span><b></b><p>Un bot está jugando por ti. Recuperas el mando en…</p>';
  CM.el.querySelector('.cmgb').appendChild(o);
  const b = o.querySelector('b'), end = performance.now() + Math.min(3500, ms - Math.min(200, (LAG.rtt || 0) * 0.45)), el = CM.el;
  let last = -1;
  const step = () => {
    const left = end - performance.now();
    if (!CM.back || CM.el !== el) { clearInterval(CM.back); CM.back = 0; o.remove(); return; }
    if (left <= 0) {
      if (!o.classList.contains('go')) {
        o.classList.add('go'); b.textContent = '¡TUYO!'; haptic([40, 40, 120]); sfx.go();
        CM.fresh = true;
        CM.again?.();
      } else if (left < -550) { clearInterval(CM.back); CM.back = 0; o.remove(); }
      return;
    }
    const n = Math.max(1, Math.ceil(left / 1000));
    if (n !== last) { last = n; b.textContent = String(n); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); haptic(35); sfx.count(); }
  };
  CM.back = setInterval(step, 60);
  step();
}
function cmReset() {
  if (CM.cleanup) { try { CM.cleanup(); } catch { /* */ } }
  CM.cleanup = null; CM.g = null;
}
function applyRot() {
  const el = CM.el;
  if (!el) return;
  // Si el móvil ya está en la postura que pide el juego, no hace falta girar nada
  if (CM.rot && CM.pose !== 'any' && natural() === CM.pose) CM.rot = false;
  el.classList.toggle('rot', CM.rot);
  const b = el.firstElementChild;
  if (CM.rot) { b.style.width = `${innerHeight}px`; b.style.height = `${innerWidth}px`; b.style.left = `${innerWidth}px`; } else { b.style.width = b.style.height = b.style.left = ''; }
  updPose();
}
// El botón «Lado» sale en los mandos que tienen las flechas a un lado: cruceta y botón (lava, parkour) y, con el móvil
// tumbado, el volante de los karts (de pie sus flechas ocupan todo el ancho y no hay lado que elegir)
function updSide() {
  const sb = CM.el?.querySelector('#cmside');
  if (sb) sb.hidden = !(CM.el.querySelector('.lvrow,.swaprow') || (CM.el.querySelector('.ktw') && layoutNow() === 'h'));
}
function updPose() {
  updSide();
  const t = CM.el?.querySelector('#cmposet'), b = CM.el?.querySelector('#cmposeb');
  if (!t) return;
  const ok = CM.pose === 'any' || layoutNow() === CM.pose;
  t.textContent = CM.pose === 'any' ? 'Usa «Girar» arriba si tienes el giro del móvil bloqueado.'
    : ok ? 'Así está perfecto.' : 'Gíralo. Si tienes el giro bloqueado, pulsa «Girar mando».';
  if (b) b.hidden = ok && !CM.rot;
  if (b) b.textContent = CM.rot ? 'Quitar el giro' : 'Girar mando';
}
function toggleRot() {
  CM.rot = !CM.rot;
  // Solo se recuerda el giro cuando sirve para ponerse en la postura del juego
  saveRot(CM.pose, CM.rot);
  haptic(15); sfx.tap();
  applyRot();
}
const girado = () => !CM.aqui && CM.pose !== 'any' && !!rotPref()[CM.pose] && natural() !== CM.pose;
addEventListener('resize', () => { if (CM.el) applyRot(); });
// En mitad de un minijuego: al cerrar el candado se queda como se ve en ese momento; al abrirlo, el mando vuelve a colocarse por su cuenta
addEventListener('pa-cand', (e) => { if (CM.el && !CM.aqui && !e.detail.on) { self.PAgiro.pide(null); CM.rot = girado(); applyRot(); } });

const ROT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg>';
const SIDE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h15"/><path d="M14 4l4 4-4 4"/><path d="M21 16H6"/><path d="M10 12l-4 4 4 4"/></svg>';
const EXIT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h7M10 12h10M16.500 8l4 4-4 4"/></svg>';
const PING_SVG = '<svg viewBox="0 0 14 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5.5" y="4" width="3" height="8" rx="1"/><rect x="11" y="0" width="3" height="12" rx="1"/></svg>';
const POSE_TXT = { h: 'Mejor con el móvil tumbado', v: 'Mejor con el móvil de pie', any: 'Como prefieras: de pie o tumbado' };

// El marcador de la pantalla grande, en pequeño: el tiempo (o la ronda) y lo que lleva cada uno. En el entrenamiento con un solo
// aparato no sale, porque el de verdad está en la misma pantalla.
function pintaMarca(el, mk, mg, mine, s, nmOf) {
  const ok = !CM.aqui && Array.isArray(mk) && Array.isArray(mk[2]), k = ok ? JSON.stringify(mk) : '';
  if (el.dataset.k === k) return;
  el.dataset.k = k; el.hidden = !ok; if (!ok) return;
  const lead = Array.isArray(mk[3]) ? mk[3] : [], pl = s.pl.map((p) => ({ ...p })), teams = setup({ mg, pl }).teams;
  // Un valor es texto, puntos de vida (~2/3) o las dos cosas
  const val = (v) => String(v).split(/(~\d+\/\d+)/).map((t) => { const m = /^~(\d+)\/(\d+)$/.exec(t); return m ? `<span class="pt">${Array.from({ length: Math.min(12, +m[2]) }, (_, i) => `<i class="${i < +m[1] ? 'on' : ''}"></i>`).join('')}</span>` : t.trim() ? `<b>${esc(t.trim())}</b>` : ''; }).join('');
  const rj = /^Ronda (\d.*)$/.exec(String(mk[0]));   // «Ronda» se quita si va todo muy justo
  el.innerHTML = (mk[0] ? `<span class="rj${mk[1] ? ' pr' : ''}">${rj ? `<span class="rd">Ronda</span>${esc(rj[1])}` : esc(String(mk[0]))}</span>` : '') + teams.map((t, i) => {
    const v = mk[2][i]; if (v === undefined || v === '') return '';
    const yo = !mg.sec && t.ids.includes(mine.id), nm = yo && t.ids.length === 1 ? 'Tú' : t.hud || t.nm;
    return `<span class="${yo ? 'yo ' : ''}${lead.includes(i) ? 'va' : ''}">${mg.mode === '2v2' && !mg.sec ? forma(EQUIPO[i], TEAM_COL[i]) : ''}<i class="d" data-i="${esc([...String(t.nm)][0] || '?')}" style="background:${/^#[0-9a-f]{3,8}$/i.test(t.col) ? t.col : '#fff'}"></i><em>${esc(nm)}</em>${val(v)}</span>`;
  }).join('');
  // Si no caben los nombres, se queda la inicial dentro del punto de color. Se vuelve a mirar al girar el móvil, al cambiar de juego o si cambian las palabras (los números no cuentan: así no baila)
  const cabe = `${mg.n}|${CM.el.firstElementChild.clientWidth}|${el.textContent.replace(/\d+/g, '#')}`; if (el.dataset.w !== cabe) { el.dataset.w = cabe; el.classList.remove('ini'); }
  if (!el.classList.contains('ini')) { const justo = [...el.querySelectorAll('em')].some((e) => e.scrollWidth > e.clientWidth + 1) || el.scrollWidth > el.clientWidth + 1; el.classList.toggle('ini', justo); }
}

// Papel secreto (g.sec): el mismo botón para todo el mundo, que solo enseña quién eres mientras se mantiene pulsado
const OJO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
function papelSecreto(antes, sobre, g, malo, chico) {
  sobre.querySelectorAll('.cset').forEach((e) => e.remove()); const b = document.createElement('button'), t = document.createElement('div'), [ti, tx] = g.sec[malo ? 0 : 1];
  b.type = 'button'; b.className = 'cse' + (chico ? ' ch' : ''); b.innerHTML = `${OJO}<span>${chico ? 'Tu papel' : 'Mantén pulsado para ver tu papel'}</span>`; t.className = 'cset'; t.hidden = true; t.innerHTML = `<b>${esc(ti)}</b><span>${esc(tx)}</span><small>Suelta para taparlo</small>`;
  holdBtn(b, () => { t.hidden = false; haptic(10); }, () => { t.hidden = true; }); antes(b); sobre.append(t); return () => { b.remove(); t.remove(); };
}

// s: estado público; mine: mi jugador; live: estado en directo del minijuego (viene de la tablet);
// send(mi) manda la jugada, sendSkip(n) avisa de que quiero saltar la guía y sendRe(re) manda un gesto desde el palco.
// Devuelve true si el minijuego ocupa la pantalla del móvil.
const tuRecord = (id) => { const h = MAR.miRecord(id); return h ? `<div class="gmtu"><small>Tu récord</small>${h}</div>` : ''; };
export function ctrlMinigame(s, mine, live, send, sendSkip, sendRe) {
  const mg = s && s.mg;
  const playing = !!(mine && mg && Array.isArray(mg.tm) && (s.ph === 'mgintro' || s.ph === 'mg') && mg.tm.some((t) => Array.isArray(t) && t.includes(mine.id)));
  if (!CM.en) document.body.classList.toggle('inmg', playing);
  if (!playing) { if (CM.el) { cmReset(); CM.el.remove(); CM.el = null; CM.key = ''; CM.rot = false; if (!CM.aqui) self.PAgiro?.pide(null); } return false; }
  injectCss();
  const g = MINIGAMES.find((x) => x.id === mg.id) || MINIGAMES[0];
  if (!CM.el) {
    CM.el = document.createElement('div');
    CM.el.id = 'cmg'; if (PC && !CM.en) dispatchEvent(new Event('pa-teclas'));
    CM.el.innerHTML = `<div class="cmgb"><div class="cmgt"><button class="rotb" id="cmrot" aria-label="Girar el mando 90 grados">${ROT_ICON}<span>Girar</span></button><button class="rotb" id="cmside" hidden aria-label="Cambiar de lado las flechas de movimiento">${SIDE_ICON}<span>Lado</span></button><button class="rotb" id="cmsal" aria-label="Salir de la partida">${EXIT_ICON}<span>Salir</span></button><div class="tt" id="cmtt"></div><div class="cmgh" id="cmgh" hidden></div><span class="pingv" id="cmping">${PING_SVG}<b>…</b></span>${(!CM.en && self.PAgiro?.boton('rotb', 'cmcan')) || ''}</div>
      <div class="cmgc" id="cmgc"></div></div>`;
    (CM.en || document.body).appendChild(CM.el);
    CM.el.querySelector('#cmrot').addEventListener('click', toggleRot);
    CM.el.querySelector('#cmside').addEventListener('click', () => { setCtlSide(ctlSide() === 'r' ? 'l' : 'r'); haptic(15); sfx.tap(); });
    CM.el.querySelector('#cmsal').hidden = !!CM.aqui;   // (en el entrenamiento con un solo aparato se sale desde la pausa)
    CM.el.querySelector('#cmsal').addEventListener('click', () => dispatchEvent(new Event('pa-salir')));
    // Al girar el móvil o el mando, el marcador vuelve a mirar si caben los nombres
    if (typeof ResizeObserver === 'function') new ResizeObserver(() => { const m = CM.el?.querySelector('#cmgh'); if (m) m.dataset.k = ''; }).observe(CM.el.firstElementChild);
    // Postura recomendada del juego: si la última vez hizo falta girar el mando a mano, se vuelve a girar solo
    CM.pose = g.pose || 'any';
    // Con el candado cerrado (giro.js) el mando sale ya en esa postura y no se mueve de ahí aunque el móvil gire
    if (!CM.aqui && self.PAgiro?.cerrado) self.PAgiro.pide(CM.pose);
    CM.rot = girado();
    applyRot();
  }
  CM.mgN = mg.n; CM.sendSkip = sendSkip;
  CM.again = () => ctrlMinigame(s, mine, CM.live, send, sendSkip, sendRe);
  CM.live = live;
  const root = CM.el, el = root.querySelector('#cmgc');
  const nmOf = (id) => (s.pl.find((q) => q.id === id) || {}).nm || '?';
  const ti = mg.tm.findIndex((t) => t.includes(mine.id));
  const mates = mg.tm[ti].filter((id) => id !== mine.id).map(nmOf);
  const teamTxt = mg.sec ? 'Tu papel es secreto' : mg.mode === 'reto' ? `Reto contra ${nmOf(mg.tm[1 - ti][0])} · os jugáis ${Number(mg.bet) || 0} monedas`
    : mates.length ? `Vas en equipo con ${mates.join(' y ')}` : mg.mode === '1vN' ? '¡Eres el malo!' : modeLine(mg, nmOf);
  const lv = s.ph === 'mg' && live && live.n === mg.n ? live : null;
  // «Saltar»: cuántos lo han pulsado ya
  CM.paint = () => {
    const b = root.querySelector('.gmb button'); if (!b) return;
    const y = CM.skipped === mg.n, k = Array.isArray(mg.sk) ? ` ${Number(mg.sk[0]) || 0}/${Number(mg.sk[1]) || 0}` : '';
    b.textContent = y ? `Listo${k}` : 'Saltar' + k; b.classList.toggle('ok', y);
  };
  if (s.ph === 'mgintro') {
    if (!MODS[mg.id]) carga(mg.id).catch(() => {});
    const key = 'i' + mg.n;
    root.querySelector('#cmgh').hidden = true; root.querySelector('#cmgh').dataset.k = '';
    if (CM.key !== key) {
      cmReset();
      CM.key = key;
      root.querySelector('#cmtt').innerHTML = `${esc(g.nm)}<small>${esc(mg.mode === 'reto' ? 'Reto' : mg.mode === 'jefe' ? 'Cangrejo gigante' : 'Fiesta')}</small>`;
      el.className = 'cmgc intro' + (mg.gu ? ' gui' : '');
      if (mg.gu) {   // La guía: solo lo que me toca a mí, y «Saltar» si ya me lo sé
        el.innerHTML = `<div class="tmn">${esc(teamTxt)}</div>${mg.vr && g.vr ? `<div class="vrb"><b>¡Sorpresa! ${esc(g.vr.nm)}</b><span>${esc(g.vr.txt)}</span></div>` : ''}${guiaCartas(g, mg.mode === '1vN' && !mg.sec ? (ti ? 1 : 0) : undefined, mg.vr)}${!CM.en && !mg.vr && MAR ? tuRecord(mg.id) : ''}
          ${g.pose && g.pose !== 'any' ? `<div class="pose">${poseSvg(g.pose)}<div><b>${esc(POSE_TXT[g.pose])}</b><span id="cmposet"></span><button id="cmposeb" hidden>Girar mando</button></div></div>` : ''}${guiaBarra(guiaMs(mg))}`;
        el.querySelector('#cmposeb')?.addEventListener('click', toggleRot);
        if (mg.sec && g.sec) papelSecreto((b) => el.querySelector('.tmn').after(b), root.firstElementChild, g, !ti);
        el.querySelector('.gmb button').addEventListener('click', () => {
          if (CM.skipped === mg.n) return;
          CM.skipped = mg.n; haptic(15); sfx.tap();
          try { CM.sendSkip?.(mg.n); } catch { /* */ }
          CM.paint?.();
        });
        const mide = () => el.classList.toggle('h', el.clientWidth > el.clientHeight * 1.15), ro = typeof ResizeObserver === 'function' ? new ResizeObserver(mide) : null;
        mide(); ro?.observe(el); CM.cleanup = () => { ro?.disconnect(); el.classList.remove('h'); };
        updPose(); haptic([90, 60, 90]); CM.paint(); return true;
      }
      el.innerHTML = `<h2>${esc(g.nm)}</h2><div class="tmn">${esc(teamTxt)}</div>${mg.vr && g.vr ? `<div class="vrb"><b>¡Sorpresa! ${esc(g.vr.nm)}</b><span>${esc(g.vr.txt)}</span></div>` : ''}<p>${esc(g.txt)}</p><p style="color:#ffd23f">${esc(g.ph)}</p>
        <div class="pose">${poseSvg(g.pose)}<div><b>${esc(POSE_TXT[g.pose] || POSE_TXT.any)}</b><span id="cmposet"></span><button id="cmposeb" hidden>Girar mando</button></div></div>
        <div class="st">¡Empieza enseguida!</div>`;
      el.querySelector('#cmposeb').addEventListener('click', toggleRot);
      if (mg.sec && g.sec) papelSecreto((b) => el.querySelector('.tmn').after(b), root.firstElementChild, g, !ti);
      updPose();
      haptic([90, 60, 90]);
    } else CM.paint();
    return true;
  }
  // Se ha acabado y llega mi marca: si es la mejor, se celebra aquí y se avisa a la pantalla grande
  if (lv?.rec && MAR && !CM.en && CM.recN !== (s.gid || '') + mg.n) {
    CM.recN = (s.gid || '') + mg.n; const q = MAR.mira(s, lv.rec[mine.id], lv.rec.g?.includes(mine.id));
    if (q) { const o = document.createElement('div'); o.className = 'cmrec' + (q.si ? ' si' : ''); o.innerHTML = q.h; root.firstElementChild.append(o); if (q.si) { sfx.sparkle(); haptic([40, 40, 40, 40, 120]); send({ rc: q.k || 1, g: mg.n }, true); } }
  }
  // Acabo de volver tras una desconexión: un bot juega por mí y en 3 segundos me devuelve el mando
  const bk = lv && Array.isArray(lv.bk) ? lv.bk.find((x) => Array.isArray(x) && x[0] === mine.id) : null;
  if (bk && !CM.back && bk[1] > 300) backStart(Number(bk[1]) || 3000);
  const mod = MODS[mg.id];
  if (!mod) {   // aún no ha llegado (conexión lenta o recién entrado): se monta en cuanto esté
    if (CM.pide !== mg.n) { CM.pide = mg.n; carga(mg.id).catch(() => {}).then(() => { if (CM.pide === mg.n) CM.pide = 0; if (CM.el && CM.mgN === mg.n) setTimeout(() => CM.again?.(), MODS[mg.id] ? 0 : 1500); }); }
    if (CM.key !== 'c' + mg.n) { cmReset(); CM.key = 'c' + mg.n; el.className = 'cmgc intro'; el.innerHTML = `<h2>${esc(g.nm)}</h2><div class="st">Cargando…</div>`; }
    return true;
  }
  if (CM.fresh) { CM.fresh = false; CM.key = ''; }   // al recuperar el mando, el mando se monta de nuevo con lo que pasa ahora mismo
  const first = CM.key !== mg.id + mg.n;
  if (first) {
    cmReset();
    CM.key = mg.id + mg.n; CM.g = {};
    el.className = 'cmgc'; el.innerHTML = '';
    root.querySelector('#cmtt').innerHTML = `${esc(mg.vr && g.vr ? g.vr.nm : g.nm)}<small>${mg.mode === '2v2' ? forma(EQUIPO[ti], TEAM_COL[ti]) : ''}${esc(teamTxt)}</small>`;
  }
  // Cada montaje del mando firma lo que manda (mt); lo que quedara pendiente de uno anterior ya no sale
  if (first) CM.mt = Math.max((CM.mt || 0) + 1, Date.now() % 1e10);
  const mt = CM.mt, manda = (mi, now) => { if (mt === CM.mt && mi) send({ ...mi, mt }, now); };
  const c = { mg, mine, lv, send: manda, teamTxt, first, el, g: CM.g, s, nmOf, land: () => layoutNow() === 'h', onLeave: (f) => { const prev = CM.cleanup; CM.cleanup = () => { prev?.(); f(); }; } };
  try { mod.ctrl(c); } catch (e) { if (first) CM.key = ''; throw e; }   // si falla al montarse, se vuelve a montar con el siguiente aviso
  if (first && mg.sec && g.sec) {   // en juego, el botón va debajo del aviso, a la izquierda
    let bt = null; const q = papelSecreto((b) => { bt = b; el.after(b); }, root.firstElementChild, g, !ti, true), pon = () => { bt.style.top = `${el.offsetTop + (el.querySelector('.pqst')?.offsetHeight || 0) + 10}px`; }, ro = typeof ResizeObserver === 'function' ? new ResizeObserver(pon) : null, prev = CM.cleanup;
    pon(); ro?.observe(el); CM.cleanup = () => { prev?.(); ro?.disconnect(); q(); };
  }
  pintaMarca(root.querySelector('#cmgh'), lv?.mk, mg, mine, s, nmOf);
  mandoPalco(root.firstElementChild, el, !!sendRe && Array.isArray(lv?.fu) && lv.fu.includes(mine.id), sendRe);
  // El botón «Lado» solo tiene sentido en los mandos con flechas de movimiento
  const sb = root.querySelector('#cmside');
  updSide();
  return true;
}
