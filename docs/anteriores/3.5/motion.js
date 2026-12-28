// Movimiento del móvil (acelerómetro y giroscopio) para bolos, golf y comba.
// En el navegador del móvil hace falta permiso; en las apps de Claude no hay movimiento,
// así que cada juego tiene también su versión tocando la pantalla.
const M = {
  state: 'unknown', // unknown | asking | on | off
  touch: false,      // el jugador prefiere tocar la pantalla
  beta: 0, gamma: 0, hasOri: false,
  subs: new Set(), listening: false, lastEv: 0, why: '',
};
export const Motion = M;
// De primeras se juega con movimiento; los controles en pantalla se eligen en cada minijuego.

function onMotionEv(e) {
  const a = e.acceleration, g = e.accelerationIncludingGravity, r = e.rotationRate;
  if (!g || g.x === null || g.x === undefined) return;
  M.lastEv = performance.now();
  if (M.state !== 'on') { M.state = 'on'; notify(); }
  const ev = {
    a: a && a.x !== null && a.x !== undefined ? [a.x, a.y, a.z] : null,
    g: [g.x, g.y, g.z],
    r: r && r.alpha !== null && r.alpha !== undefined ? [r.alpha, r.beta, r.gamma] : null,
    dt: (e.interval || 16) / (e.interval > 1 ? 1000 : 1),
  };
  for (const cb of M.subs) { try { cb(ev); } catch (err) { console.warn(err); } }
}
function onOriEv(e) {
  if (e.beta === null || e.beta === undefined) return;
  M.beta = e.beta; M.gamma = e.gamma || 0; M.hasOri = true;
}
function listen() {
  if (M.listening || typeof window === 'undefined') return;
  M.listening = true;
  addEventListener('devicemotion', onMotionEv);
  addEventListener('deviceorientation', onOriEv);
}
const watchers = new Set();
function notify() { for (const w of watchers) { try { w(M.state); } catch { /* */ } } }
export function onMotionState(cb) { watchers.add(cb); return () => watchers.delete(cb); }

// Escucha sin pedir nada: en Android, si ya hay permiso, empiezan a llegar datos.
export function probeMotion() {
  listen();
  if (M.state === 'unknown') setTimeout(() => { if (M.state === 'unknown' && !M.lastEv) { /* sigue sin datos: se queda en unknown */ } }, 1500);
}

function usePerm() {
  const use = window.claude?.use;
  if (!use) return Promise.resolve(null);
  return Promise.race([Promise.resolve(use.call(window.claude, 'permissions')).catch(() => null), new Promise((r) => setTimeout(() => r(null), 4000))]);
}

// Llamar desde un toque del jugador.
export async function enableMotion() {
  if (M.state === 'on') return true;
  M.state = 'asking'; notify();
  // En iPhone el permiso del navegador tiene que pedirse en el mismo toque.
  const DME = typeof DeviceMotionEvent !== 'undefined' ? DeviceMotionEvent : null;
  const iosP = DME && typeof DME.requestPermission === 'function' ? DME.requestPermission().catch(() => 'denied') : null;
  const DOE = typeof DeviceOrientationEvent !== 'undefined' ? DeviceOrientationEvent : null;
  const iosO = DOE && typeof DOE.requestPermission === 'function' ? DOE.requestPermission().catch(() => 'denied') : null;
  try {
    const perm = await usePerm();
    if (perm) {
      const st = typeof perm.state === 'function' ? await perm.state('motion') : null;
      if (st === 'unavailable') { M.why = 'Aquí no se puede usar el movimiento (ábrelo en el navegador del móvil, no en la app).'; }
      else if (st !== 'granted' && typeof perm.request === 'function') await perm.request(['motion']); // si acepta, la página se recarga
    }
  } catch (e) { console.warn('motion perm', e); }
  if (iosP) { const r = await iosP; if (r !== 'granted') M.why = M.why || 'El móvil no ha dado permiso para el movimiento.'; }
  if (iosO) await iosO;
  listen();
  const t0 = performance.now();
  while (performance.now() - t0 < 1400 && M.state !== 'on') await new Promise((r) => setTimeout(r, 100));
  if (M.state !== 'on') { M.state = 'off'; M.why = M.why || 'Este móvil o navegador no manda el movimiento.'; notify(); }
  return M.state === 'on';
}
export function setTouch(v) { M.touch = !!v; notify(); }
// Al empezar cada minijuego de movimiento se vuelve al movimiento
export function resetTouch() { if (M.touch) { M.touch = false; notify(); } }
export const useMotion = () => M.state === 'on' && !M.touch;
export function onMotion(cb) { listen(); M.subs.add(cb); return () => M.subs.delete(cb); }

// Recuadro para el móvil: estado del movimiento y botón para cambiar a controles en pantalla (y volver).
export function motionBox(el, onChange) {
  const draw = () => {
    if (!el.isConnected) { off(); return; }
    const st = M.state;
    el.className = 'mbox';
    if (M.touch) {
      el.innerHTML = `<b>Controles en pantalla</b><button type="button" data-back>Volver al movimiento</button>`;
    } else if (st === 'on') {
      el.innerHTML = `<b>✓ Movimiento activado</b><button type="button" data-t class="alt">Cambiar a controles en pantalla</button>`;
    } else if (st === 'asking') {
      el.innerHTML = '<b>Pidiendo permiso para el movimiento…</b>';
    } else if (st === 'off') {
      el.innerHTML = `<b>No llega el movimiento: juegas con la pantalla</b>${M.why ? `<small>${M.why}</small>` : ''}<button type="button" data-m>Probar otra vez</button>`;
    } else {
      el.innerHTML = `<b>Este juego se juega moviendo el móvil</b><button type="button" data-m>Activar movimiento</button><button type="button" data-t class="alt">Prefiero los controles en pantalla</button>`;
    }
    el.querySelector('[data-m]')?.addEventListener('click', () => { enableMotion(); });
    el.querySelector('[data-t]')?.addEventListener('click', () => setTouch(true));
    el.querySelector('[data-back]')?.addEventListener('click', () => { setTouch(false); if (M.state !== 'on') enableMotion(); });
    onChange?.();
  };
  const off = onMotionState(draw);
  probeMotion();
  draw();
  return off;
}

// Dibujo de cómo coger el móvil en cada juego
const PH_V = (x, y) => `<rect x="${x}" y="${y}" width="22" height="40" rx="4" fill="#fff" stroke="#1d1b3a" stroke-width="3"/><rect x="${x + 4}" y="${y + 5}" width="14" height="27" rx="1" fill="#bfe6ff"/>`;
const PH_H = (x, y) => `<rect x="${x}" y="${y}" width="44" height="22" rx="4" fill="#fff" stroke="#1d1b3a" stroke-width="3"/><rect x="${x + 5}" y="${y + 4}" width="30" height="14" rx="1" fill="#bfe6ff"/>`;
const ARR = 'fill="none" stroke="#ff3d7f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const POSE_SVG = {
  bolos: `${PH_V(49, 22)}<path d="M28 58 Q18 30 40 14" ${ARR} stroke-dasharray="5 6"/><path d="M78 14 Q102 30 92 58" ${ARR}/><path d="M86 50 l6 9 l6 -9" ${ARR}/><circle cx="60" cy="48" r="5" fill="#ffd23f" stroke="#1d1b3a" stroke-width="2"/>`,
  golf: `<g transform="rotate(-14 60 42)">${PH_V(49, 22)}</g><path d="M22 30 q-8 12 0 24" ${ARR}/><path d="M98 30 q8 12 0 24" ${ARR}/><path d="M30 72 Q60 84 90 72" ${ARR}/><path d="M84 66 l7 6 l-8 4" ${ARR}/>`,
  comba: `${PH_H(38, 46)}<path d="M60 38 V10" ${ARR}/><path d="M51 19 l9 -10 l9 10" ${ARR}/><path d="M24 74 Q60 90 96 74" fill="none" stroke="#ff7a1a" stroke-width="4" stroke-linecap="round"/>`,
};
export function poseHtml(g) {
  if (!g || !g.mot) return '';
  const svg = POSE_SVG[g.id] || '';
  return `<div class="pose">${svg ? `<svg viewBox="0 0 120 86" aria-hidden="true">${svg}</svg>` : ''}<div><b>Cómo cogerlo</b><span>${g.hold || ''}</span><b>Movimiento</b><span>${g.move || ''}</span></div></div>`;
}

// Lectura útil: aceleración lineal (sin gravedad) y la gravedad estimada.
export function makeFilter() {
  const gEst = [0, 0, 9.8];
  let init = false;
  return (ev) => {
    if (!init) { gEst[0] = ev.g[0]; gEst[1] = ev.g[1]; gEst[2] = ev.g[2]; init = true; }
    const k = 0.08;
    for (let i = 0; i < 3; i++) gEst[i] += (ev.g[i] - gEst[i]) * k;
    const lin = ev.a || [ev.g[0] - gEst[0], ev.g[1] - gEst[1], ev.g[2] - gEst[2]];
    const gl = Math.hypot(gEst[0], gEst[1], gEst[2]) || 9.8;
    const up = (lin[0] * gEst[0] + lin[1] * gEst[1] + lin[2] * gEst[2]) / gl; // hacia arriba +
    return { lin, mag: Math.hypot(lin[0], lin[1], lin[2]), up, g: gEst };
  };
}
