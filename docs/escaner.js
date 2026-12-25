// Escáner del código QR de la sala, con la cámara de este aparato. Las imágenes se miran aquí mismo: no se guardan ni salen del móvil.
import { esCod } from './net.js';
let on = null;   // lo que hay en marcha ahora mismo
const MOTIVO = {
  NotAllowedError: 'No hay permiso para usar la cámara. Dáselo al juego en los ajustes del móvil o escribe el código.',
  NotFoundError: 'Este aparato no tiene cámara. Escribe el código.',
  NotReadableError: 'Otra aplicación está usando la cámara. Ciérrala y vuelve a probar.',
};
// Saca el código de la sala de lo que pone en el QR
export const salaDe = (tx) => { const c = (/[?&]sala=([0-9A-Za-z]{5})(?![0-9A-Za-z])/.exec(String(tx)) || ['', ''])[1].toUpperCase(); return esCod(c) ? c : ''; };

export async function abre(video, { sala, otro, listo, fallo }) {
  cierra();
  const yo = on = { st: null, t: 0, video };
  if (!navigator.mediaDevices?.getUserMedia) { fallo('Este navegador no deja usar la cámara. Escribe el código.'); return; }
  let leer;
  try {
    const [st, m] = await Promise.all([
      navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then((s) => { if (on !== yo) s.getTracks().forEach((q) => q.stop()); else yo.st = s; return s; }),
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
  listo?.();
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  let k = 0;
  const mira = () => {
    if (on !== yo) return;
    const W = video.videoWidth, H = video.videoHeight;
    if (W && H) {
      // Una vez el cuadrado del centro y otra la imagen entera, por si el código queda en un lado
      const m = Math.min(W, H), todo = k++ % 2, w = todo ? W : m, h = todo ? H : m, e = Math.min(1, 640 / Math.max(w, h));
      cv.width = Math.round(w * e); cv.height = Math.round(h * e);
      g.drawImage(video, (W - w) / 2, (H - h) / 2, w, h, 0, 0, cv.width, cv.height);
      let r = '';
      try { r = leer(g.getImageData(0, 0, cv.width, cv.height)); } catch { /* en esta imagen no hay ningún QR */ }
      if (r) { const c = salaDe(r); if (c) { cierra(); sala(c); return; } otro?.(); }
    }
    yo.t = setTimeout(mira, 90);
  };
  mira();
}
// ¿Está la cámara en marcha? (mientras se pide el permiso todavía no)
export const enMarcha = () => !!(on && on.st);
export function cierra() {
  const q = on; on = null;
  if (!q) return;
  clearTimeout(q.t);
  q.st?.getTracks().forEach((t) => t.stop());
  q.video.srcObject = null;
}
