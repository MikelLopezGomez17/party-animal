// Remo a dúo: las cuentas del río y de la barca, sin nada de dibujo, para poder probar miles de carreras de golpe.
// Todo va en medidas del canal (s = metros recorridos, x = a un lado u otro del centro); las curvas del río se suman al dibujar.
import { seeded } from './mgkit.js';

export const LEN = 190, CW = 4.9, CX = 7.1;                    // largo de la carrera, media anchura del canal y centro de cada canal
export const BR = 0.95, LIM = CW - BR + 0.1;                    // radio de la barca y hasta dónde llega dentro del canal
export const DRAG = 0.62, STR = 0.5;                            // freno del agua y cuánto se endereza sola la barca
const RB = 0.72, LIBRE = 1.3;                                   // radio de cada punta de la barca y tiempo sin más golpes después de uno (s)
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (v) => { const u = cl(v, 0, 1); return u * u * (3 - 2 * u); };

// Curvas pequeñas del río: cuánto se mueve el centro a cada altura. La salida y la meta van rectas.
export const curva = (s) => suave((s - 8) / 34) * (1 - suave((s - 146) / 34)) * (2.9 * Math.sin(s * 0.062 - 0.6) + 1.3 * Math.sin(s * 0.027 + 1.1));
export const rumbo = (s) => Math.atan((curva(s + 0.5) - curva(s - 0.5)));
// Lo mismo, para el agua (que se pinta en la tarjeta gráfica)
export const CURVA_GL = `float curva(float s){ return smoothstep(8.0, 42.0, s) * (1.0 - smoothstep(146.0, 180.0, s)) * (2.9 * sin(s * 0.062 - 0.6) + 1.3 * sin(s * 0.027 + 1.1)); }`;

// Obstáculos y corrientes: los mismos en los dos canales. Por los dos lados de cada roca cabe la barca, y nunca hay dos a la misma altura.
export function course(seed, war) {
  const R = seeded(seed), rocks = [], boosts = [], cajas = [];
  let last = 0, n = 0;
  for (let s = 24; s < LEN - 12; s += 13.5 + R() * 3.5) {
    let side; do { side = Math.floor(R() * 3) - 1; } while (side === last && R() < 0.75);
    last = side; n++;
    rocks.push({ s, x: side * 1.75, r: 0.85 + R() * 0.25, seed: 1 + Math.floor(R() * 90) });
    if (war) {   // munición: una caja cada dos rocas, y la mitad van de lado a lado
      if (n % 2 === 0) { const mv = cajas.length % 2 === 0; cajas.push({ s: s + 6.8, x: mv ? 0 : (R() < 0.5 ? -1 : 1) * (0.5 + R() * 1.8), amp: mv ? 2.5 : 0, w: 0.9 + R() * 0.35, o: R() * 6 }); }
    } else if (R() < 0.42) boosts.push({ s: s + 6.6, x: (R() < 0.5 ? -1 : 1) * (0.6 + R() * 1.3) });
    else if (s > 90 && R() < 0.4) rocks.push({ s: s + 6.8, x: (side > 0 ? -1 : side < 0 ? 1 : R() < 0.5 ? -1 : 1) * 2.7, r: 0.6, seed: 3 + Math.floor(R() * 90) });
  }
  return { rocks, boosts, cajas };
}
export const cajaX = (o, t) => o.x + (o.amp ? Math.sin(t * o.w + o.o) * o.amp : 0);

// Por qué lado de la roca pasa mejor la barca: por el que está, si cabe; si no, por el otro
const lado = (o, x) => { const nd = o.r + RB + 0.12, izq = o.x - nd >= -LIM, der = o.x + nd <= LIM; return izq && der ? (x >= o.x ? 1 : -1) : der ? 1 : -1; };

// Un paso de la barca. go: en carrera; ev(tipo, roca): 'roca' o 'orilla', para los sonidos y los efectos.
export function paso(b, dt, rocks, go, ayuda, ev) {
  const dth = b.turn * Math.min(1, dt / 0.22); b.turn -= dth; b.th = cl((b.th + dth) * Math.exp(-STR * dt), -0.85, 0.85);
  b.v *= Math.exp(-DRAG * dt); if (b.boost > 0) { b.boost -= dt; b.v += 3.4 * dt; }
  b.hurt = Math.max(0, b.hurt - dt); b.libre = Math.max(0, (b.libre || 0) - dt); b.raspa = Math.max(0, (b.raspa || 0) - dt);
  b.s += b.v * Math.cos(b.th) * dt * ayuda; b.x += (b.v * Math.sin(b.th) + b.slide) * dt; b.slide *= Math.exp(-1.8 * dt);
  if (b.s < -1.5) { b.s = -1.5; b.v = Math.max(0, b.v); }
  // La orilla no para la barca: la pone de frente y la deja seguir
  if (Math.abs(b.x) > LIM) {
    const sg = Math.sign(b.x); b.x = sg * LIM; if (b.slide * sg > 0) b.slide = 0;
    if (b.th * sg > 0) { if (b.raspa <= 0) { if (b.v * Math.abs(Math.sin(b.th)) > 0.9) ev?.('orilla'); b.v *= 0.86; b.raspa = 0.6; } b.th *= -0.3; b.turn *= b.turn * sg > 0 ? 0 : 1; }
  }
  if (!go || b.fin) return;
  for (const o of rocks) {
    if (Math.abs(o.s - b.s) > 4) continue;
    for (const f of [0.95, -0.7]) {
      const dx = b.x + Math.sin(b.th) * f - o.x, ds = b.s + Math.cos(b.th) * f - o.s, d = Math.hypot(dx, ds) || 0.01, m = o.r + RB; if (d >= m) continue;
      const nuevo = b.roca !== o; if (nuevo) { b.roca = o; b.sd = lado(o, b.x); }
      // Se queda fuera de la roca y la corriente la lleva hacia el lado por el que cabe; nunca va hacia atrás ni la cambia de lado
      const hondo = m - d; b.x = cl(b.x + (dx / d) * hondo * 0.6 + b.sd * Math.min(hondo, 0.05), -LIM, LIM); if (ds < 0) b.s -= Math.min(hondo, 0.35) * 0.8;
      b.slide = b.sd * Math.max(2.4, Math.abs(b.slide)); if (b.th * b.sd < 0.1) b.th = b.sd * 0.1; if (b.turn * b.sd < 0) b.turn = 0;
      if (b.libre <= 0) { const fuerte = b.v > 1.2; b.v *= ds < 0 && Math.abs(dx) < m * 0.75 ? 0.3 : 0.6; b.hurt = 0.7; b.libre = LIBRE; b.combo = 0; if (fuerte) ev?.('roca', o); }
      b.v = Math.max(b.v, 0.7); break;
    }
  }
}
