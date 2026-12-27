// CoCo Party: comprobaciones de los formularios (correo, usuario, contraseña, fecha y nombre). Solo cuentas, nada de pantalla ni de red:
// las usan igual el juego y el servidor (servidor/), así nadie puede saltárselas.
import { feo } from './nombres.js';

// ======================================================================
// Comprobaciones del formulario. Cada una devuelve '' si está bien o, si no, qué hay que arreglar.
// ======================================================================
export const LIM = { usuMin: 3, usuMax: 14, claMin: 8, claMax: 64, edad: 14 };
export const SIMBOLOS = '!@#$%&*?._-,;:/()[]{}<>|~^\'"`\\';
const INVIS = /[\u0000-\u001f\u007f\u00ad\u200b-\u200f\u2028-\u202f\u2060\ufeff]/g;   // caracteres que no se ven y se cuelan al pegar
/** Quita lo que se cuela al escribir en el móvil: espacios de los lados y caracteres invisibles. El correo, en minúsculas. */
export const limpia = (s) => String(s ?? '').normalize('NFKC').replace(INVIS, '').trim();
export const limpiaCorreo = (s) => limpia(s).toLowerCase();
// La misma contraseña con eñes o tildes puede escribirse de dos formas según el teclado: se deja siempre en una
export const limpiaClave = (s) => String(s ?? '').normalize('NFC');

export function vCorreo(v) {
  const s = limpiaCorreo(v);
  if (!s) return 'Escribe tu correo';
  if (/\s/.test(s)) return 'El correo no puede llevar espacios';
  const p = s.split('@');
  if (p.length === 1) return 'Le falta la @';
  if (p.length > 2) return 'Solo puede llevar una @';
  const [a, d] = p;
  if (!a) return 'Falta lo que va delante de la @';
  if (!d) return 'Falta lo que va detrás de la @';
  if (/[^\x21-\x7e]/.test(s)) return 'El correo no puede llevar eñes ni tildes';
  if (/[^a-z0-9.!#$%&'*+/=?^_`{|}~-]/.test(a)) return 'Lleva un símbolo que no vale en un correo';
  if (/^\.|\.$|\.\./.test(s) || a.endsWith('.')) return 'Hay un punto de más';
  if (!d.includes('.')) return 'Falta el final, como .com o .es';
  if (d.startsWith('.') || /[^a-z0-9.-]/.test(d) || d.split('.').some((x) => !x || x.length > 63 || /^-|-$/.test(x)) || !/\.[a-z][a-z0-9-]*[a-z0-9]$/.test(d)) return 'Revisa lo que va detrás de la @';
  if (a.length > 64 || s.length > 254) return 'Es demasiado largo';
  return '';
}
// «gmial.com» → «gmail.com»: solo se propone, nunca se cambia solo
const DOMS = ['gmail.com', 'hotmail.com', 'hotmail.es', 'outlook.com', 'outlook.es', 'yahoo.com', 'yahoo.es', 'icloud.com', 'live.com', 'telefonica.net', 'protonmail.com'];
const BUENOS = new Set([...DOMS, 'mail.com', 'gmx.com', 'gmx.es', 'me.com', 'ymail.com', 'email.com', 'live.es', 'proton.me']);
function dist(a, b) {   // letras que hay que cambiar, contando como una sola dos que estén cruzadas
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}
export function quisoDecir(v) {
  const s = limpiaCorreo(v), i = s.indexOf('@'), d = s.slice(i + 1);
  if (vCorreo(s) || BUENOS.has(d)) return '';
  const c = DOMS.map((x) => [dist(d, x), x]).sort((a, b) => a[0] - b[0])[0];
  return c[0] === 1 || (c[0] === 2 && d.length > 8) ? s.slice(0, i + 1) + c[1] : '';
}

const RESERVADOS = new Set(['admin', 'administrador', 'moderador', 'soporte', 'sistema', 'partyanimal', 'party_animal', 'cocoparty', 'coco_party', 'coco', 'oficial', 'invitado', 'anonimo', 'null', 'undefined', 'bot']);
export function vUsuario(v) {
  const s = limpia(v);
  if (!s) return 'Elige un usuario';
  if (/\s/.test(s)) return 'Sin espacios. Puedes usar _';
  if (/[^A-Za-z0-9_]/.test(s)) return /\p{L}/u.test(s.replace(/[A-Za-z]/g, '')) ? 'Sin eñes ni tildes' : 'Solo letras, números y _';
  if (/^[^A-Za-z]/.test(s)) return 'Tiene que empezar por una letra';
  if (s.length < LIM.usuMin) return `Mínimo ${LIM.usuMin} letras o números`;
  if (s.length > LIM.usuMax) return `Máximo ${LIM.usuMax} letras o números`;
  if (/__|_$/.test(s)) return 'El _ solo puede ir suelto y en medio';
  if (RESERVADOS.has(s.toLowerCase())) return 'Ese usuario está reservado';
  if (feo(s)) return 'Ese nombre no se puede usar';
  return '';
}

/** Lo que tiene que cumplir la contraseña, una a una: [texto, si lo cumple]. */
export function reglasClave(v, { usuario = '', correo = '' } = {}) {
  const s = limpiaClave(v), l = s.toLowerCase(), u = limpia(usuario).toLowerCase(), c = limpiaCorreo(correo).split('@')[0];
  const r = [
    [`De ${LIM.claMin} a ${LIM.claMax} caracteres`, s.length >= LIM.claMin && s.length <= LIM.claMax],
    ['Una minúscula', /[a-z]/.test(s)],
    ['Una mayúscula', /[A-Z]/.test(s)],
    ['Un número', /[0-9]/.test(s)],
    ['Un símbolo (!?#*)', [...s].some((x) => SIMBOLOS.includes(x))],
    ['Sin espacios', !!s && !/\s/.test(s) && s.replace(INVIS, '') === s],
  ];
  // Solo aparece si pasa: la contraseña no puede llevar dentro el usuario ni el correo
  if ((u.length >= 3 && l.includes(u)) || (c.length >= 3 && l.includes(c))) r.push(['Sin tu usuario ni tu correo dentro', false]);
  return r;
}
export function vClave(v, datos) {
  if (!v) return 'Escribe una contraseña';
  const f = reglasClave(v, datos).filter((x) => !x[1]);
  if (!f.length) return '';
  const una = f[0][0];
  return f.length > 1 ? 'Le faltan cosas de la lista' : una.startsWith('Sin espacios') ? 'No puede llevar espacios' : una.startsWith('Sin tu') ? 'No puede llevar tu usuario ni tu correo' : una.startsWith('De ') ? `Tiene que tener entre ${LIM.claMin} y ${LIM.claMax} caracteres` : 'Le falta: ' + una[0].toLowerCase() + una.slice(1);
}
export const NOM_MAX = 14;
/** El nombre de un invitado: libre, pero corto y sin caracteres raros. */
export const vNombre = (v) => { const s = limpia(v); return !s ? 'Pon tu nombre' : s.length > NOM_MAX ? `Máximo ${NOM_MAX} letras` : feo(s) ? 'Ese nombre no se puede usar' : ''; };
export const vRepite = (a, b) => (!b ? 'Repite la contraseña' : limpiaClave(a) === limpiaClave(b) ? '' : 'Las dos contraseñas no son iguales');

export const diasDe = (m, a) => new Date(Date.UTC(a || 2000, m || 1, 0)).getUTCDate();
export function vFecha(d, m, a, hoy = new Date()) {
  d = Number(d); m = Number(m); a = Number(a);
  if (!d || !m || !a) return !d && !m && !a ? 'Pon tu fecha de nacimiento' : `Falta ${[!d && 'el día', !m && 'el mes', !a && 'el año'].filter(Boolean).join(' y ')}`;
  if (![d, m, a].every(Number.isInteger) || m < 1 || m > 12 || d < 1 || a < 1900 || d > diasDe(m, a)) return 'Ese día no existe';
  const y = hoy.getFullYear(), mm = hoy.getMonth() + 1, dd = hoy.getDate();
  if (a > y || (a === y && (m > mm || (m === mm && d > dd)))) return 'Esa fecha aún no ha llegado';
  const anos = y - a - (mm < m || (mm === m && dd < d) ? 1 : 0);
  if (anos > 120) return 'Revisa el año';
  if (anos < LIM.edad) return `Hay que tener ${LIM.edad} años para crear una cuenta. Puedes jugar sin ella`;
  return '';
}
export const fechaIso = (d, m, a) => `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
