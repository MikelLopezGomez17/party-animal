// El agua del juego, la misma en el tablero y en los minijuegos: corriente que deforma el color, red de luz en lo poco hondo, espuma a
// trozos en la orilla, el cielo reflejado y los brillos del sol. Los colores los pone la hora (luz.js).
import { CAL } from './calidad.js';

/** Uniformes que hay que declarar (y pasar, con ...LZ) en cualquier dibujo que lleve agua. */
export const AGUA_U = 'uniform sampler2D uN; uniform vec3 uCen; uniform vec3 uHor; uniform vec3 uDeep; uniform vec3 uMid; uniform vec3 uShal; uniform vec3 uSolD; uniform vec3 uSolC; uniform float uEst; uniform float uMasc; uniform float uLlu;\nfloat briAgua = 0.0;\n';
// p: sitio · s: lo hondo que es (0 en la orilla, 1 lejos) · t: reloj · e: tamaño del dibujo · cer: 1 cerca de la cámara, 0 lejos · V: hacia la cámara
// Devuelve el color; en briAgua queda lo que brilla, para el acabado
const lisa = `vec3 aguaBase(vec2 p, float s, float t, float e, float cer, vec3 V) { return s < 0.4 ? mix(uShal, uMid, s / 0.4) : mix(uMid, uDeep, (s - 0.4) / 0.6); }
vec2 rizo(vec2 p, float t) { return vec2(sin(p.x * 0.8 + p.y * 0.55 + t * 1.3), 0.0) * 0.12; }
`;
const viva = `vec2 rizo(vec2 p, float t) { vec2 a = texture2D(uN, p * 0.03 + vec2(t * 0.010, t * 0.006)).rg - 0.5; return a * 0.8 + texture2D(uN, p * 0.085 + a * 0.22 - vec2(t * 0.012, -t * 0.009)).gr - 0.5; }
vec3 aguaBase(vec2 p, float s, float t, float e, float cer, vec3 V) { vec2 d = rizo(p * e, t); float s2 = clamp(s + d.x * 0.10 * smoothstep(0.0, 0.3, s), 0.0, 1.0);
  vec3 c = s2 < 0.4 ? mix(uShal, uMid, smoothstep(0.0, 1.0, s2 / 0.4)) : mix(uMid, uDeep, smoothstep(0.0, 1.0, (s2 - 0.4) / 0.6));
  c += smoothstep(0.24, 0.05, texture2D(uN, p * e * 0.075 + d * 0.10 + vec2(t * 0.006, 0.0)).b) * uShal * 0.5 * (1.0 - smoothstep(0.12, 0.8, s)) * cer;
  float fr = pow(1.0 - max(V.y, 0.0), 3.0); vec3 rf = reflect(-V, normalize(vec3(d.x * 0.10, 1.0, d.y * 0.10))); c = mix(c, mix(uHor, uCen, smoothstep(0.0, 0.6, rf.y)), clamp(0.05 + fr * 0.75, 0.0, 0.62) * smoothstep(0.02, 0.25, s));
  float gl = pow(max(dot(reflect(-V, normalize(vec3(d.x * 0.42, 1.0, d.y * 0.42))), uSolD), 0.0), 140.0), ch = smoothstep(0.80, 0.9, texture2D(uN, p * e * 0.21 + d * 0.3).r) * smoothstep(0.62, 0.7, texture2D(uN, p * e * 0.05 - t * 0.01).g) * cer * smoothstep(0.15, 0.4, s);
  c += uSolC * (gl * 1.2 + ch * 0.24); briAgua = min(1.0, gl * 0.8 + ch * 0.3 * uEst); if (uLlu > 0.05) { vec2 g = p * e * 1.3, k = floor(g); float h = fract(sin(dot(k, vec2(41.3, 289.1))) * 43758.5), f = fract(t * 1.4 + h), r = length(fract(g) - 0.5); c += vec3(0.75) * smoothstep(0.05, 0.0, abs(r - f * 0.45)) * (1.0 - f) * uLlu * cer; } return c; }
`;
// Espuma de la orilla. d: metros hasta la orilla. Devuelve cuánta hay
const espuma = (q) => (q ? `float espuma(vec2 p, float d, float t) { float n = texture2D(uN, p * 0.14 + vec2(t * 0.015, 0.0)).r - 0.5, c = texture2D(uN, p * 0.3).g, a = 1.0 - smoothstep(0.36, 0.60, d + n * 0.62 + 0.10 * sin(t * 1.3 + p.x * 0.3)), b = (1.0 - smoothstep(0.02, 0.17, abs(d - 1.35 - n * 0.95 - 0.18 * sin(t * 0.7)))) * step(0.46, c), e = (1.0 - smoothstep(0.0, 0.12, abs(d - 2.3 - n * 1.25))) * step(0.6, c); return max(a * 0.95, max(b * 0.75, e * 0.4)); }
` : `float espuma(vec2 p, float d, float t) { return 0.95 * (1.0 - smoothstep(0.42, 0.62, d + 0.26 * sin(p.x * 0.8 + p.y * 0.55 + t * 1.3))); }
`);
/** Las funciones del agua para el nivel de gráficos de ahora. */
export const aguaGL = (q = CAL.agua) => AGUA_U + (q ? viva : lisa) + espuma(q) + `vec3 colEspuma() { return mix(vec3(1.0), uHor, 0.25) * (1.0 - uEst * 0.5); }
// La de siempre de los minijuegos: p = sitio, d = lo lejos que está de la orilla, L = a qué distancia ya es azul hondo, cer = 1 cerca de la cámara y 0 lejos
vec3 aguaCoco(vec2 p, float d, float t, float L, float cer) { vec3 V = normalize(cameraPosition - vec3(p.x, 0.0, p.y)); vec3 c = aguaBase(p, clamp(d / L, 0.0, 1.0), t, 1.7, cer, V); return mix(c, colEspuma(), espuma(p, d, t)); }
`;
