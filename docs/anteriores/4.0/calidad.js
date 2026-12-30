// Los gráficos de los móviles y las tablets: bajo, medio o alto (Opciones → Gráficos). Cada nivel lo cambia todo a la vez: resolución, contornos, sombras,
// texturas, cantidad de modelos, agua, partículas y animaciones. En los demás aparatos CAL no cambia nada: tienen sus propios gráficos.
export const TABLET = self.PA_AP === 'tablet';
export const MANO = TABLET || self.PA_AP === 'movil';   // lo que se maneja con el dedo: los móviles y las tablets llevan las mismas pantallas
//  dpr: puntos por punto de pantalla · tinta: contornos · sombra: sombras del sol · tex: tamaño de las texturas · ani: nitidez de las texturas
//  de lado · mod: qué parte del decorado se pone · agua: 0 lisa, 1 con espuma, 2 completa · fx: partículas · viento: se mueven las plantas y el público
//  kt: nivel del Gran Premio (de 0, completo, a 4, mínimo)
const NIV = {
  bajo: { dpr: 0.85, tinta: false, sombra: false, tex: 0.5, ani: 1, mod: 0.35, agua: 0, fx: 0.35, viento: false, kt: 4 },
  medio: { dpr: 1.25, tinta: true, sombra: false, tex: 1, ani: 2, mod: 0.7, agua: 1, fx: 0.7, viento: true, kt: 2 },
  alto: { dpr: 2, tinta: true, sombra: true, tex: 1, ani: 8, mod: 1, agua: 2, fx: 1, viento: true, kt: 0 },
};
// Una tablet tiene muchos más puntos que un móvil: la nitidez de cada nivel se ajusta a su pantalla para que no le cueste el doble dibujar
if (TABLET) for (const [k, m] of [['bajo', 0.75], ['medio', 1.6], ['alto', 3.2]]) NIV[k].dpr = Math.min(NIV[k].dpr, Math.sqrt(m * 1e6 / ((self.screen?.width || innerWidth) * (self.screen?.height || innerHeight))));
export const CAL = { ...NIV.alto, ani: 4, dpr: 1.5 };
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
let n = 'alto', mano = false;   // mano: lo ha elegido quien juega
if (MANO) {
  const g = lee('pa.cal'), viejo = lee('pa.gfx');
  mano = !!(g && NIV[g.n] && g.m && g.v);   // (v: elegido con los gráficos de la 4.0, que pesan más. Lo de antes vale para empezar, pero si el aparato va justo se baja solo)
  const nucleos = navigator.hardwareConcurrency || 4, memoria = navigator.deviceMemory || (/iPhone|iPod/.test(navigator.userAgent) ? 8 : 4);
  n = g && NIV[g.n] ? g.n : viejo === 'baja' ? 'bajo' : viejo === 'alta' ? 'alto' : nucleos >= 6 && memoria >= 6 ? 'alto' : 'medio';
  Object.assign(CAL, NIV[n]); document.documentElement.dataset.cal = n;
}
export const calN = () => n;
export const calMano = () => mano;
function cambia(q, m) {
  if (!MANO || !NIV[q]) return;
  n = q; mano = m; Object.assign(CAL, NIV[q]); document.documentElement.dataset.cal = q; pon('pa.cal', { n: q, m: m ? 1 : 0, v: 4 });
  dispatchEvent(new CustomEvent('pa-gfx', { detail: 'cal' }));
}
/** Lo elige quien juega en Opciones. */
export const calPon = (q) => cambia(q, true);
/** El móvil va justo: baja un nivel, pero solo mientras nadie haya elegido uno. */
export const calBaja = () => { if (MANO && !mano && n !== 'bajo') { cambia(n === 'alto' ? 'medio' : 'bajo', false); return true; } return false; };
export const fpsMax = () => self.PA_FPS || 0;
export function fpsPon(v) { self.PA_FPS = v; pon('pa.fps', v); }
/** Fotogramas por segundo que hay que pedir para decir que va bien: con el tope en 30, no se le pueden pedir 38. */
export const pide = (f) => (fpsMax() ? Math.min(f, fpsMax() * 0.8) : f);
/** ¿Se pone la pieza i del decorado? Reparte las que se quitan para que no se note un hueco. */
export const cabe = (i, k = CAL.mod) => k >= 1 || (i * 0.618034 + 0.1) % 1 < k;
