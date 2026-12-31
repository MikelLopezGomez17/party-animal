// Los gráficos de los móviles, las tablets y los ordenadores: bajo, medio o alto (Opciones → Gráficos). Cada nivel lo cambia todo a la vez: resolución, contornos, sombras,
// texturas, cantidad de modelos, agua, partículas y animaciones. En las teles CAL no cambia nada: tienen sus propios gráficos.
export const TABLET = self.PA_AP === 'tablet';
export const PC = self.PA_AP === 'portatil' || self.PA_AP === 'monitor';
export const MANO = TABLET || PC || self.PA_AP === 'movil';   // todos menos las teles: los móviles, las tablets y los ordenadores llevan las mismas pantallas
//  dpr: puntos por punto de pantalla · tinta: contornos · sombra: sombras del sol · tex: tamaño de las texturas · ani: nitidez de las texturas
//  de lado · mod: qué parte del decorado se pone · agua: 0 lisa, 1 con espuma, 2 completa · fx: partículas · viento: se mueven las plantas y el público
//  kt: nivel del Gran Premio (de 0, completo, a 4, mínimo)
const NIV = {
  bajo: { dpr: 0.85, tinta: false, sombra: false, tex: 0.5, ani: 1, mod: 0.35, agua: 0, fx: 0.35, viento: false, kt: 4 },
  medio: { dpr: 1.25, tinta: true, sombra: false, tex: 1, ani: 2, mod: 0.7, agua: 1, fx: 0.7, viento: true, kt: 2 },
  alto: { dpr: 2, tinta: true, sombra: true, tex: 1, ani: 8, mod: 1, agua: 2, fx: 1, viento: true, kt: 0 },
};
// Una tablet o un ordenador tienen muchos más puntos que un móvil: la nitidez de cada nivel se ajusta a su pantalla para que no les cueste el doble dibujar
if (TABLET || PC) for (const [k, m] of PC ? [['bajo', 1], ['medio', 2.1], ['alto', 4.2]] : [['bajo', 0.75], ['medio', 1.6], ['alto', 3.2]]) NIV[k].dpr = Math.min(NIV[k].dpr, Math.sqrt(m * 1e6 / ((self.screen?.width || innerWidth) * (self.screen?.height || innerHeight))));
export const CAL = { ...NIV.alto, ani: 4, dpr: 1.5 };
const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
let n = 'alto', mano = false;   // mano: lo ha elegido quien juega
// ¿Tiene una tarjeta gráfica de las buenas? Por los núcleos y la memoria no se sabe: hay móviles de 8 núcleos con la gráfica más floja. Se mira una vez y se apunta
function potente() {
  const g = lee('pa.gpu'); if (g && g.v === 1) return g.q ?? (g.p ? 2 : 1); let r = '';
  try { const l = document.createElement('canvas').getContext('webgl2'), x = l.getExtension('WEBGL_debug_renderer_info'); r = String(l.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : l.RENDERER)); l.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* sin datos */ }
  const a = /adreno\D*(\d{3})/i.exec(r), m = /mali-g(\d{2,3})/i.exec(r), p = /apple|xclipse|immortalis/i.test(r) || (a ? a[1] >= 720 || (a[1] >= 640 && a[1] < 700) : m ? [76, 77, 78, 610, 615].includes(+m[1]) || m[1] >= 710 : false);
  // En un ordenador: 2, una gráfica de las buenas; 1, la que trae el procesador; 0, ninguna (lo dibuja el procesador, que va muy justo)
  const q = PC ? (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(r) ? 0 : /nvidia|geforce|quadro|radeon\S* (rx|pro)|\barc\b|iris.{0,8}xe|apple/i.test(r) ? 2 : 1) : p ? 2 : 1;
  pon('pa.gpu', { v: 1, p: q > 1, q }); return q;
}
if (MANO) {
  const g = lee('pa.cal'), viejo = lee('pa.gfx');
  mano = !!(g && NIV[g.n] && g.m && g.v);   // (v: elegido con los gráficos de la 4.0, que pesan más. Lo de antes vale para empezar, pero si el aparato va justo se baja solo)
  n = g && NIV[g.n] && (mano || g.v > 4) ? g.n : viejo === 'baja' ? 'bajo' : ['bajo', 'medio', 'alto'][potente()];   // (lo que bajó solo con la 4.0, que pesaba el doble, no cuenta: se vuelve a mirar)
  Object.assign(CAL, NIV[n]); document.documentElement.dataset.cal = n;
}
export const calN = () => n;
export const calMano = () => mano;
function cambia(q, m) {
  if (!MANO || !NIV[q]) return;
  n = q; mano = m; Object.assign(CAL, NIV[q]); document.documentElement.dataset.cal = q; pon('pa.cal', { n: q, m: m ? 1 : 0, v: 5 });
  dispatchEvent(new CustomEvent('pa-gfx', { detail: 'cal' }));
}
/** Lo elige quien juega en Opciones. */
export const calPon = (q) => cambia(q, true);
/** El móvil va justo: baja un nivel, pero solo mientras nadie haya elegido uno. */
export const calBaja = () => { if (MANO && !mano && n !== 'bajo') { cambia(n === 'alto' ? 'medio' : 'bajo', false); return true; } return false; };
export const fpsMax = () => self.PA_FPS || 0;
export function fpsPon(v) { self.PA_FPS = v; self.PA_TOPE = 0; pon('pa.fps', v); }
/** Fotogramas por segundo que hay que pedir para decir que va bien: con el tope en 30, no se le pueden pedir 38. */
export const pide = (f) => (fpsMax() ? Math.min(f, fpsMax() * 0.8) : f);
/** ¿Se pone la pieza i del decorado? Reparte las que se quitan para que no se note un hueco. */
export const cabe = (i, k = CAL.mod) => k >= 1 || (i * 0.618034 + 0.1) % 1 < k;

// ---------- Nitidez que se ajusta sola ----------
// Para ir fluido, lo primero es dibujar con unos pocos puntos menos (casi no se ve); solo si no basta se quitan cosas. Cada aparato recuerda lo que le fue
// bien en el tablero y en cada minijuego, y así la próxima vez ya empieza con eso y no hay que cambiar nada a media partida.
const PISO = { bajo: 0.82, medio: 0.68, alto: 0.6 }, PRUEBA = /[?&]dbg\b/.test(location.search) && !/[?&]autoq\b/.test(location.search);
let TOPE = 0;   // 30: la pantalla de este aparato va ahora a 30 a la fuerza (los iPhone con el ahorro de batería, algunos portátiles con poca)
export class Nitidez {
  // clave: dónde se apunta (t: el tablero; si no, el minijuego) · nivel: con qué gráficos
  constructor(clave, nivel = calN) { this.cl = clave; this.nv = nivel; this.nueva(); }
  /** Empieza de nuevo: con lo que le fue bien la última vez o, si no se sabe, con lo del último minijuego. calma: segundos que no cuentan (aún se está montando todo). */
  nueva(calma = 1.6) {
    const m = (lee('pa.nit') || {})[this.nv()] || {}, g = m[this.cl] || (this.cl === 't' ? null : m._); this.k = g ? Math.min(1, Math.max(0.4, g[0])) : 1; this.tb = g ? g[1] : 0;
    this.calma = calma; this.n = this.acc = this.par = this.mal = this.nada = this.sum = this.cnt = 0; this.men = 1; this.prueba = null; this.harta = this.bajo = this.vista = false; this.son = 0;
  }
  apunta() { const o = lee('pa.nit') || {}, m = (o[this.nv()] ||= {}), k = Math.round(this.k * 1000) / 1000; m[this.cl] = [k, this.tb]; if (this.cl !== 't') m._ = [k, this.tb]; pon('pa.nit', o); }
  para() { this.n = this.acc = 0; }
  /** raw: segundos desde el fotograma anterior · min: por debajo de estos fotogramas por segundo hay que quitar cosas.
   *  Devuelve 0: nada que hacer · 1: ha cambiado k (hay que poner la nitidez nueva) · -1: con la nitidez no basta. */
  mide(raw, min) {
    if (PRUEBA) return 0; if (raw > 0.25) { if (++this.par < 4) { this.n = this.acc = 0; return 0; } } else this.par = 0;   // un parón suelto no cuenta
    if (this.son) { if (raw < this.men) this.men = raw; if (--this.son) return 0; const cap = this.men > 0.029; this.men = 1; if (cap) { TOPE = 30; if (this.prueba) this.k = this.prueba.k; this.prueba = null; this.nada = 0; this.calma = 0.5; this.apunta(); return 1; } return this.nada > 1 ? this.seRinde(30, min, 60) : min > 30 ? -1 : 0; }   // (la sonda de más abajo)
    if (this.calma > 0) { this.calma -= raw; return 0; }
    this.n++; this.acc += raw; if (raw < this.men) this.men = raw; if (this.acc < 1) return 0;
    const fps = this.n / this.acc, rap = this.men, meta = Math.min(fpsMax() || 60, TOPE && rap > 0.025 ? TOPE : rap > 0.0193 && rap < 0.0207 ? 50 : 60), piso = MANO ? (mano ? 0.5 : PISO[n]) : 0.75, p = this.prueba;   // (hay teles de 50)
    if (fpsMax() === 120 && !self.PA_TOPE) { this.salta = this.men < 0.0095 && fps > 62 && fps < 105 ? (this.salta || 0) + 1 : 0; if (this.salta > 2) self.PA_TOPE = 60; }   // si a 120 no llega siempre, unos fotogramas durarían el doble que otros: mejor 60 clavados (escala.js)
    this.n = this.acc = 0; this.men = 1; this.sum += fps; this.cnt++; this.fps = fps;
    if (fps >= meta * 0.9) { this.mal = this.nada = 0; this.vista = false; if (p) { this.prueba = null; this.apunta(); } return 0; }
    if (++this.mal < (fps < meta * 0.6 ? 1 : 2)) return 0; this.mal = 0;
    if (rap < 0.025) TOPE = 0; const a30 = !TOPE && !this.vista && rap > 0.0305 && fps > 27 && fps < 31.5;
    // Si con menos puntos no ha mejorado nada, lo que va justo no es la gráfica: se le devuelve la nitidez y no se toca más. Si iba clavado a 30, antes se mira si es
    // que la pantalla no da más: se dejan de dibujar seis fotogramas (son: el tablero y los minijuegos lo miran) y se ve a qué ritmo llegan
    if (p && fps < p.fps * 1.04) { if (++this.nada >= 2) { if (a30) return this.sonda(); return this.seRinde(fps, min, meta); } } else this.nada = 0;
    if (this.harta || this.k <= piso + 0.005) return a30 ? this.sonda() : fps < Math.min(min, meta * 0.8) ? -1 : 0;
    this.prueba = { fps, k: p && this.nada ? p.k : this.k }; this.k = Math.max(piso, this.k * Math.min(0.93, Math.max(0.76, Math.sqrt(fps / meta) * 0.98))); this.tb = Date.now(); this.bajo = true; this.calma = 0.5; this.apunta(); return 1;
  }
  sonda() { this.vista = true; this.son = 6; return 0; }
  seRinde(fps, min, meta) { this.k = this.prueba.k; this.prueba = null; this.harta = true; this.calma = 0.6; this.men = 1; this.n = this.acc = 0; this.apunta(); return fps < Math.min(min, meta * 0.8) ? -1 : 1; }
  /** Al acabar: si ha ido sobrado todo el rato y hace tiempo que no baja, la próxima vez prueba con algo más de nitidez. */
  fin() { if (this.k < 1 && !this.bajo && this.cnt > 8 && Date.now() - this.tb > 9e5) { this.k = Math.min(1, this.k * 1.08); this.apunta(); } this.bajo = false; this.cnt = this.sum = 0; }
}
