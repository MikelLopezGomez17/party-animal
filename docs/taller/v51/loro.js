// El loro de la isla comenta la partida en la pantalla grande: frases cortas y con texto, sin voz. Las reglas apuntan lo que va pasando
// (st.lo, solo en la pantalla que aloja) y aquí se decide si dice algo, qué dice y cuándo. Se calla en los minijuegos, en las ceremonias y desde Opciones.
import { getAudio, sfx } from './sfx.js';

// a: de quién se habla · b: la otra persona · n: cuántos
const DICE = {
  empieza: [() => '¡Cruac! Soy el loro de la isla. Lo veo todo y lo cuento todo.', () => '¡Cruac! Otra partida. Hoy me he traído palomitas.'],
  racha: [(a, b, n) => `¡${a} no suelta la corona! Ya van ${n} minijuegos seguidos.`, (a) => `Otra vez ${a}. ¿Nadie le va a parar los pies?`, (a) => `¡Cruac! ${a} tiene un día de los buenos.`, (a, b, n) => `${n} seguidos para ${a}. Ya le estoy haciendo la camiseta.`, (a) => `Si ${a} gana otro, me corto la cresta.`],
  robo: [(a, b) => `${b}, yo que tú me miraba los bolsillos.`, (a) => `¡Al ladrón! Ah, no, que es ${a}.`, (a) => `${a} tiene las manos muy largas. Casi tanto como mi cola.`, () => 'Yo no he visto nada. Bueno, sí: lo he visto todo.', () => 'En mi rama, a eso lo llaman compartir.'],
  trampa: [(a, b) => `${b} se está riendo por dentro. Se le nota.`, (a) => `Olía a trampa desde aquí. ${a}, hay que usar más la nariz.`, (a) => `${a}, eso del suelo no era un adorno.`, (a, b) => `¡Clac! Qué puntería tiene ${b} con las trampas.`],
  caida: [() => 'Eso ha dolido hasta en mis plumas.', (a) => `${a}, la próxima vez mira dónde pisas.`, (a) => `Un minuto de silencio por las monedas de ${a}.`, () => '¡Cruac! Y yo que pensaba que volar era peligroso.', (a) => `${a} ha caído con mucho estilo, eso sí.`, (a) => `De todas las casillas de la isla, ${a} ha ido a esa.`],
  botin: [(a) => `¡${a} se lleva el Botín! Y eso que yo lo vi primero.`, (a) => `Qué ruido hace ${a} al andar. ¿Serán las monedas?`, () => 'Llevaba días vigilando ese Botín. Días.'],
  dobles: [(a) => `Dobles. ${a} sopla los dados, seguro.`, () => '¡Dos iguales! Como mis dos alas.', (a) => `${a} repite. Y yo repito: ¡cruac!`, (a) => `Otra tirada para ${a}. Así gana cualquiera.`],
  lider: [(a) => `Cambio de líder: ${a} va por delante.`, (a, b) => `${b}, mira bien: ${a} te acaba de pasar.`, (a) => `La corona cambia de cabeza. Ahora la lleva ${a}.`, (a) => `Qué bien se ve la isla desde arriba, ¿verdad, ${a}?`],
  pobre: [(a) => `A ${a} le quedan cero monedas. Le presto una pluma.`, (a) => `Cero monedas. ${a}, siempre te quedará el trébol.`, (a) => `Los bolsillos de ${a} hacen eco.`],
  escudo: [() => 'Ese Escudo vale su peso en cocos.', (a) => `${a} ni se ha despeinado.`, (a) => `¡Clonc! Buen Escudo, ${a}.`],
  compra: [(a) => `${a} ha dejado la tienda temblando.`, (a) => `Con tanto objeto, ${a} va a necesitar un carrito.`, (a) => `Alguien trama algo. No miro a nadie, ${a}.`],
  cangrejos: [() => 'Con los cangrejos no se discute. Tienen pinzas.', (a) => `${a}, cede el paso. Son muchos y van de lado.`, (a) => `${a} espera a que pase la orquesta.`],
  ultimo: [(a) => `${a}, tranquilidad: las mejores remontadas empiezan así.`, (a) => `${a} va a por todas. Empezando por abajo.`, (a) => `Ojo con ${a}, que lo bueno viene al final.`],
  espera: [(a) => `¿${a}? ¿Sigues ahí?`, () => 'He visto caracoles tirar los dados más deprisa.', (a) => `Despertadme cuando tire ${a}.`, (a) => `${a}, los dados no muerden. Yo sí.`, (a) => `Mientras ${a} se lo piensa, me voy a peinar.`],
  noche: [() => 'De noche, todos los cangrejos son pardos.', () => 'Qué noche más buena para robar cocos. ¡Digo, para pasear!', () => 'Ojo con la ardilla, que de noche trabaja el doble.'],
  niebla: [() => 'No me veo ni el pico.', () => 'Con esta niebla, yo hoy no vuelo.'],
  sismo: [() => '¿Quién ha movido la isla? ¡Estaba durmiendo!', () => 'Ahora hay que aprenderse el mapa otra vez.'],
  desfile: [() => '¡Que viene la orquesta! Apartad los pies.', () => 'Ocho cangrejos y ninguno lleva el paso.'],
  jefe: [() => '¡Cruac! Eso de ahí no cabe en ninguna paella.', () => 'Yo desde aquí arriba os animo. Muy arriba.'],
  jefesi: [(a) => `¡Lo habéis tumbado! ${a} pega más fuerte de lo que parece.`, () => 'Se ha ido con el caparazón entre las patas.', () => '¡Cruac! Y ni una pluma despeinada. Las mías, digo.'],
  jefeno: [() => 'Se ha reído hasta la marea.', () => 'Os ha ganado un marisco. Lo dejo ahí.'],
  meta: [() => 'Huele a final. Y un poco a coco.', () => 'Último tramo. No pienso ni parpadear.'],
};
export const FRASES = DICE;   // para leerlas todas en el Taller
// Lo que más pesa le quita el sitio a lo que menos; lo que pasa a cada momento no se comenta siempre
const PESO = { empieza: 9, jefe: 8, jefesi: 8, jefeno: 8, meta: 8, racha: 7, lider: 6, botin: 6, robo: 6, trampa: 6, noche: 6, niebla: 6, sismo: 6, desfile: 6, escudo: 4, pobre: 4, cangrejos: 4, compra: 3, ultimo: 3, caida: 2, dobles: 2, espera: 1 };
const VECES = { caida: 0.5, dobles: 0.45, compra: 0.6, ultimo: 0.5, escudo: 0.8, cangrejos: 0.8 };
const CALLA = new Set(['mg', 'mgintro', 'carru', 'spin', 'award', 'over', 'tcin']), HUECO = 17e3, TARDA = 24e3;   // ms entre un comentario y otro · ms sin tirar para meter prisa
const DIBUJO = `<svg viewBox="16 6 224 226" aria-hidden="true" stroke="#1d1b3a" stroke-linejoin="round" stroke-linecap="round">${[[-54.4, '#3f8cff'], [-28.6, '#ffd23f'], [-2.9, '#ff5a6e']].map(([g, c]) => `<path d="M-13 0C-22-30-12-52 0-60C12-52 22-30 13 0Z" transform="translate(108 82) rotate(${g})" fill="${c}" stroke-width="11"/>`).join('')}<path d="M58 220C44 168 44 74 112 66C176 62 184 132 158 168C148 184 152 204 160 220Z" fill="#ff4d5e" stroke-width="13"/><path d="M58 214C52 188 52 168 56 148C82 158 98 186 98 214Z" fill="#3f8cff" stroke="none"/><path class="pab" d="M152 148C176 150 186 158 178 176C166 178 154 172 148 160Z" fill="#5a4a62" stroke-width="10"/><path d="M150 82C204 72 232 112 210 164C202 146 184 140 150 142Z" fill="#ffc21f" stroke-width="12"/><ellipse cx="126" cy="114" rx="27" ry="31" transform="rotate(5.700 126 114)" fill="#fff" stroke="none"/><g class="ojo" stroke="none"><circle cx="130" cy="108" r="11" fill="#1d1b3a"/><circle cx="134" cy="104" r="4" fill="#fff"/></g></svg>`;

let el = null, txt = null, gid = '', ult = 0, oido = 0, isla = 0, pend = null, turno = '', desde = 0, fin = 0, sigue = 0;
const bolsa = {};
// Cada frase sale una vez antes de que se repita ninguna
function frase(k, a, b, n) {
  if (!bolsa[k] || !bolsa[k].length) { const l = DICE[k].map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } if (l.length > 1 && l[l.length - 1] === bolsa[k + '!']) l.unshift(l.pop()); bolsa[k] = l; }
  const i = bolsa[k].pop(); bolsa[k + '!'] = i; return DICE[k][i](a, b, n);
}
function quiere(k, a, b, n, espera, dura) {
  if (Math.random() > (VECES[k] ?? 1) || (pend && PESO[pend.k] > PESO[k])) return;
  pend = { k, a, b, n, t: Date.now() + espera, x: Date.now() + espera + dura };
}
export function callaLoro() { pend = null; if (fin) { fin = 0; el.classList.remove('on'); } }
// Con el cartel de la ronda muy ancho, el loro se pone debajo
let tope = ''; const sitio = () => { const g = document.getElementById('ginfo')?.getBoundingClientRect(), p = g && g.width && el.offsetLeft + el.offsetWidth > g.left - 6 && g.top < 150 && g.top - 12 < el.offsetHeight ? Math.round(g.bottom + 8) + 'px' : ''; if (p !== tope) el.style.top = tope = p; };
/** Se llama a menudo desde la pantalla que aloja: st es la partida y tapado dice si hay algo por encima (una pausa, las opciones…). */
export function loroOye(st, tapado) {
  const t = Date.now(); if (fin && (t > fin || tapado || (st && CALLA.has(st.ph)))) { fin = 0; el.classList.remove('on'); } else if (fin) sitio();
  if (!st || st.tr || getAudio().loroOn === false) { pend = null; return; }
  const nm = (id) => st.pl.find((p) => p.id === id)?.nm || '';
  if (st.gid !== gid) { gid = st.gid; oido = st.lo?.n || 0; isla = st.msg?.n || 0; pend = null; turno = ''; ult = t - HUECO; sigue = t; if (st.rd <= 1) quiere('empieza', '', '', 0, 2500, 40e3); }
  if (st.lo && st.lo.n !== oido) { oido = st.lo.n; const l = st.lo; if (DICE[l.k]) quiere(l.k, nm(l.a), nm(l.b), l.v || 0, 1100, l.k === 'racha' || l.k === 'lider' || l.k === 'ultimo' ? 25e3 : 8e3); }
  if (st.ph === 'msg' && st.msg && st.msg.n !== isla) { isla = st.msg.n; const k = st.msg.k === 'isle' ? st.msg.e : st.msg.k === 'recta' ? 'meta' : ''; if (DICE[k]) quiere(k, '', '', 0, 2600, 14e3); }
  if (st.ph === 'ask' && st.pr) { if (turno !== st.pr.id) { turno = st.pr.id; desde = t; } else if (desde && t - desde > TARDA && !tapado) { desde = 0; if (st.pl.find((p) => p.id === st.pr.p)?.ty !== 'bot') quiere('espera', nm(st.pr.p), '', 0, 0, 5e3); } } else turno = '';
  if (tapado) { if (pend) { pend.t += t - sigue; pend.x += t - sigue; } sigue = t; return; } sigue = t;
  if (!pend || t < pend.t || CALLA.has(st.ph)) return;
  if (t > pend.x) { pend = null; return; }
  if (t - ult < HUECO) return;
  if (!el) { el = document.createElement('div'); el.id = 'loro'; el.setAttribute('role', 'status'); el.innerHTML = DIBUJO + '<p></p>'; txt = el.querySelector('p'); document.body.appendChild(el); void el.offsetWidth; }
  const f = frase(pend.k, pend.a, pend.b, pend.n); pend = null; ult = t; fin = t + 2800 + Math.min(3200, f.length * 48);
  txt.textContent = f; sitio();
  el.classList.add('on'); sfx.loro();
}
