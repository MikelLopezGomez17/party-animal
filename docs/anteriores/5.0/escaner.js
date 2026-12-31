// Escáner del código QR de la sala, con la cámara de este aparato. Las imágenes se miran aquí mismo: no se guardan ni salen del móvil.
import { esCod } from './net.js';
import { sitioVale, sitioLargo } from './red.js';
let on = null;   // lo que hay en marcha ahora mismo
const MOTIVO = {
  NotAllowedError: 'No hay permiso para usar la cámara. Dáselo al juego en los ajustes del móvil o escribe el código.',
  NotFoundError: 'Este aparato no tiene cámara. Escribe el código.',
  NotReadableError: 'Otra aplicación está usando la cámara. Ciérrala y vuelve a probar.',
};
// Saca la sala de lo que pone en el QR: { c: su código, d: dónde está la pantalla en la red de casa, si lo dice, solo: si está jugando sin internet }
export const salaDe = (tx) => {
  const t = String(tx), l = /^http:\/\/([\d.]+:\d+)\/([0-9A-Za-z]{5})$/.exec(t), c = ((l && l[2]) || (/[?&]sala=([0-9A-Za-z]{5})(?![0-9A-Za-z])/.exec(t) || ['', ''])[1]).toUpperCase();
  const d = l ? sitioVale(l[1]) : sitioLargo((/[?&]r=([0-9a-f]+)/.exec(t) || ['', ''])[1]);
  return esCod(c) && (d || !l) ? { c, d, solo: !!l } : null;
};

const TOPE = 6;   // hasta cuántas veces se puede acercar
export async function abre(video, { sala, otro, listo, fallo, barra }) {
  cierra();
  const yo = on = { st: null, t: 0, video, d: 1 };
  if (!navigator.mediaDevices?.getUserMedia) { fallo('Este navegador no deja usar la cámara. Escribe el código.'); return; }
  let leer;
  try {
    const [st, m] = await Promise.all([
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then((s) => { if (on !== yo) s.getTracks().forEach((q) => q.stop()); else yo.st = s; return s; }),
      import('./vendor/lectorqr.js'),
    ]);
    if (on !== yo) return;   // se ha cerrado mientras se abría
    leer = m.default;
    video.srcObject = st;
    await video.play();
  } catch (e) {
    if (on !== yo) return;
    console.warn('escáner:', e);
    cierra(); fallo(MOTIVO[e.name] || 'No se ha podido abrir la cámara. Prueba otra vez o escribe el código.');
    return;
  }
  if (on !== yo) return;
  acerca(yo, barra);
  listo?.();
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  let k = 0;
  const mira = () => {
    if (on !== yo) return;
    const W = video.videoWidth, H = video.videoHeight;
    if (W && H) {
      // El cuadrado del centro, la imagen entera (por si el código queda en un lado) y el centro más de cerca (por si está lejos).
      // Lo que se ha acercado sin el zoom de la cámara se recorta aquí igual que en la imagen que se ve
      const m = Math.min(W, H) / yo.d, q = k++ % 3, w = q === 1 ? W / yo.d : q ? m / 2 : m, h = q === 1 ? H / yo.d : w, e = Math.min(2, 640 / Math.max(w, h));
      cv.width = Math.round(w * e); cv.height = Math.round(h * e);
      g.drawImage(video, (W - w) / 2, (H - h) / 2, w, h, 0, 0, cv.width, cv.height);
      let r = '';
      try { r = leer(g.getImageData(0, 0, cv.width, cv.height)); } catch { /* en esta imagen no hay ningún QR */ }
      if (r) { const c = salaDe(r); if (c) { cierra(); sala(c.c, c.d, c.solo); return; } otro?.(); }
    }
    yo.t = setTimeout(mira, 90);
  };
  mira();
}
// Acercar la imagen con dos dedos, con la barra o con sus botones: primero con el zoom de la propia cámara, si lo tiene, y lo que
// falte (o todo, si no lo tiene) agrandando la imagen
function acerca(yo, barra) {
  const tr = yo.st.getVideoTracks()[0], visor = yo.video.parentNode, r = barra.querySelector('input'), n = barra.querySelector('b'); let cap = null, z = 1, puesto = 1, yendo = false, base = 1, propio = 1;
  try { cap = tr.getCapabilities?.().zoom || null; base = Math.max(cap?.min || 1, tr.getSettings?.().zoom || 1); propio = Math.min(TOPE, Math.max(1, (cap?.max || 1) / base)); } catch { cap = null; }
  const pinta = () => { yo.d = Math.max(1, z / puesto); yo.video.style.transform = yo.d > 1.01 ? `scale(${yo.d.toFixed(3)})` : ''; r.value = z; r.style.setProperty('--v', `${((z - 1) / (TOPE - 1)) * 100}%`); n.textContent = `${z.toFixed(1).replace(/\.0$/, '').replace('.', ',')}×`; };
  // La cámara tarda un poco en cambiar: se le pide de una en una, y mientras tanto se agranda la imagen
  const pide = async () => {
    if (yendo || !cap || propio < 1.05) return; yendo = true;
    try { while (on === yo && Math.abs(Math.min(z, propio) - puesto) > 0.04) { const v = Math.min(z, propio); await tr.applyConstraints({ advanced: [{ zoom: base * v }] }); puesto = v; if (on === yo) pinta(); } } catch { cap = null; puesto = 1; if (on === yo) pinta(); }
    yendo = false;
  };
  const pon = (v) => { z = Math.min(TOPE, Math.max(1, Number(v) || 1)); pinta(); pide(); }, dedos = new Map(); let d0 = 0, z0 = 1;
  const lejos = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  r.min = 1; r.max = TOPE; r.step = 0.1; r.oninput = () => pon(r.value); barra.querySelectorAll('button').forEach((b) => { b.onclick = () => pon(Math.round((z + Number(b.dataset.z)) * 2) / 2); });
  visor.onpointerdown = (e) => { dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 2) { d0 = lejos(); z0 = z; } };
  visor.onpointermove = (e) => { if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 2) pon(z0 * lejos() / d0); };
  visor.onpointerup = visor.onpointercancel = visor.onpointerleave = (e) => { dedos.delete(e.pointerId); };
  pon(1);
}
// ¿Está la cámara en marcha? (mientras se pide el permiso todavía no)
export const enMarcha = () => !!(on && on.st);
export function cierra() {
  const q = on; on = null;
  if (!q) return;
  clearTimeout(q.t);
  q.st?.getTracks().forEach((t) => t.stop());
  q.video.srcObject = null; q.video.style.transform = '';
}
