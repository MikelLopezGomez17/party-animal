// Consejos de la primera partida: tarjetas cortas que salen la primera vez que pasa cada cosa, en el móvil y en la pantalla grande.
// Se quitan con «Sin consejos» y se vuelven a pedir desde «Cómo se juega».
import { MAX_CARDS, PARTY_EVERY, esTorneo } from './rules.js';
import { TABLET, PC } from './calidad.js';

const K = 'pa.guia', lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, guarda = (v) => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* sin sitio */ } };
// v: consejos ya vistos; fin: 1 = no salen más. Quien ya había jugado antes de que existieran no los ve, salvo que los pida
let G = lee(K); if (!G || !Array.isArray(G.v)) { G = { v: [], fin: ['pa.prof', 'pa.inv', 'pa.cuenta', 'pa.ctrl', 'pa.save', 'pa.goal', 'fm.prof'].some((k) => lee(k)) ? 1 : 0, sin: 1 }; }
export const guiaInicio = () => { if (G.sin) { delete G.sin; guarda(G); } };   // se decide la primera vez que se abre el juego
export const guiaOn = () => !G.fin;
export function guiaPon(on) { G = { v: [], fin: on ? 0 : 1 }; guarda(G); AC.m = AC.t = null; }
const visto = (k) => G.v.includes(k), apunta = (k) => { if (!visto(k)) { G.v.push(k); guarda(G); } };

const mio = (x, k) => x.s?.ph === 'ask' && x.s.pr?.p === x.yo?.id && (!k || x.s.pr.k === k), turno = (x) => !!x.s && x.s.ord?.[x.s.cur] === x.yo?.id;
// si: cuándo sale · no: cuándo sobra
const MOVIL = [
  { k: 'sala', si: (x) => x.sala, no: (x) => !!x.s, t: 'Ya estás en la sala', b: 'Pulsa «¡Listo!» cuando quieras. La partida se empieza desde la pantalla grande.' },
  { k: 'mando', si: (x) => x.s?.ph === 'msg' && x.s.msg?.k === 'intro' && !esTorneo(x.s), no: (x) => mio(x), t: TABLET ? 'Esta tablet es el mando' : PC ? 'Este ordenador es el mando' : 'Tu móvil es el mando', b: 'El tablero está en la pantalla grande. Gana quien junte más Monedas Doradas.' },
  { k: 'torneo', si: (x) => x.s?.ph === 'msg' && esTorneo(x.s), no: (x) => x.s?.ph === 'over', t: 'Un torneo de minijuegos', b: 'Se juegan en la pantalla grande y aquí te salen los botones de cada uno. Gana quien sume más puntos.' },
  { k: 'tira', si: (x) => mio(x, 'turn'), no: (x) => !mio(x, 'turn'), corto: 1, t: 'Toca los dados', b: 'Con eso tiras y tu animal avanza. Si salen iguales, después tiras un dado más.' },
  { k: 'cruce', si: (x) => mio(x, 'branch'), no: (x) => !mio(x, 'branch'), corto: 1, t: 'Elige camino', b: 'El corto te ahorra casillas, pero tiene más peligros. El largo es más tranquilo.' },
  { k: 'tienda', si: (x) => mio(x, 'shop'), no: (x) => !mio(x, 'shop'), corto: 1, t: 'Una tienda', b: `Compra todo lo que quieras, hasta llevar ${MAX_CARDS} objetos. Se usan al empezar tu turno, antes de tirar.` },
  { k: 'objeto', si: (x) => mio(x, 'turn') && visto('tira') && x.s.pr.o?.length > 1, no: (x) => !mio(x, 'turn'), corto: 1, t: 'Tienes un objeto', b: 'Tócalo para usarlo antes de tirar, o tira y guárdalo para otro turno. Si llevas varios, puedes usarlos todos.' },
  { k: 'espera', si: (x) => x.s && visto('tira') && !turno(x) && ['ask', 'dice', 'move', 'tcin'].includes(x.s.ph), no: (x) => turno(x) || x.s?.ph === 'round', t: 'Les toca a los demás', b: TABLET || PC ? 'Mira la pantalla grande. El mando te avisa cuando te vuelva a tocar.' : 'Mira la pantalla grande. Tu móvil vibra y te avisa cuando te vuelva a tocar.' },
  { k: 'equipo', si: (x) => x.s?.eq && !esTorneo(x.s) && visto('espera') && !mio(x) && ['ask', 'dice', 'move', 'tcin'].includes(x.s.ph), no: (x) => mio(x), t: 'Vais por equipos', b: 'Las monedas son de la pareja: lo que gana cada persona suma para las dos.' },
  { k: 'mision', si: (x) => x.s && visto('espera') && x.mision && !mio(x) && ['ask', 'dice', 'move', 'tcin', 'msg'].includes(x.s.ph), no: (x) => mio(x) && x.s.pr.k !== 'turn', t: 'Tienes una misión secreta', b: 'Es la tarjeta del ojo y solo la ves tú. Si la cumples, cobras. Tócala para taparla.' },
  { k: 'ronda', si: (x) => x.s?.ph === 'round' && !esTorneo(x.s), no: (x) => mio(x), t: 'Fin de la ronda', b: `Así vais. En cada ronda tiráis todos una vez y cada ${PARTY_EVERY} rondas hay Fiesta: un minijuego para todos.` },
  { k: 'fiesta', si: (x) => x.jugado && !esTorneo(x.s), no: (x) => mio(x), t: '¡Tu primer minijuego!', b: 'Es donde más monedas se ganan. Antes de cada uno sale una guía corta con dibujos: si ya lo conocéis, pulsad «Saltar».' },
  { k: 'final', si: (x) => x.s?.ph === 'over' && !esTorneo(x.s), no: (x) => !x.s, fin: 1, t: '¡Primera partida hecha!', b: 'En «Cómo se juega» tienes todas las casillas, los objetos y los minijuegos.' },
];
const MESA = [
  { k: 'T1', si: (x) => x.s.ph === 'ask' && x.s.pr?.k === 'turn', t: 'Cada uno tira desde su móvil', b: 'A la derecha veis a quién le toca y cuántas monedas lleva cada uno.' },
  { k: 'T2', si: (x) => x.s.ph === 'ask' && x.s.pr?.k === 'branch', t: 'Un cruce', b: 'El camino corto ahorra casillas, pero tiene más peligros.' },
  { k: 'T3', si: (x) => x.s.ph === 'ask' && x.s.rd >= 2, t: `Cada ${PARTY_EVERY} rondas hay Fiesta`, b: 'Es un minijuego para todos y reparte muchas monedas.' },
];
export const CONSEJOS = { movil: MOVIL.map(({ k, t, b }) => ({ k, t, b })), mesa: MESA.map(({ k, t, b }) => ({ k, t, b })) };   // (para el Taller)
const AC = { m: null, t: null, t0: 0, mg: 0 };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pinta = (el, c, botones) => { const h = c ? c.k : ''; if (el.dataset.k === h) return; el.dataset.k = h; el.hidden = !c; if (c) { el.innerHTML = `<i aria-hidden="true">!</i><div><b>${esc(c.t)}</b><span>${esc(c.b)}</span>${botones ? '<p><button type="button" data-gu="ok">Vale</button><button type="button" data-gu="no">Sin consejos</button></p>' : ''}</div>`; el.classList.remove('sale'); void el.offsetWidth; el.classList.add('sale'); } };

// Móvil: x = { s, yo, sala, mision, casa (pestaña de inicio), mini (en un minijuego) }
export function guiaMovil(el, x) {
  if (x.mini) AC.mg = 1; x.jugado = AC.mg === 1 && !x.mini && !!x.s && x.s.ph !== 'over';
  if (G.fin && !AC.m?.fin) { AC.m = null; pinta(el, null); return; }
  if (AC.m && AC.m.no(x)) AC.m = null;
  if (!G.fin && x.casa && !x.mini && (!AC.m || performance.now() - AC.t0 > 6000)) { const c = MOVIL.find((q) => !visto(q.k) && q.si(x)); if (c) { AC.m = c; AC.t0 = performance.now(); apunta(c.k); if (c.fin) { G.fin = 1; guarda(G); } } }
  // Lo que hay que hacer ahora manda sobre un consejo que ya se ha podido leer
  pinta(el, x.casa && !x.mini ? AC.m : null, !AC.m?.corto); el.onclick = (e) => { const b = e.target.closest('[data-gu]'); if (!b) return; if (b.dataset.gu === 'no') { G.fin = 1; guarda(G); } AC.m = null; pinta(el, null); x.toca?.(); };
}
// Pantalla grande: cada consejo se va solo
export function guiaMesa(el, s) {
  if (!s || G.fin) { if (AC.t) { AC.t = null; pinta(el, null); } return; }
  if (s.ph === 'over') { if (visto('T1')) { G.fin = 1; guarda(G); } AC.t = null; pinta(el, null); return; }
  if (AC.t) { if (!['ask', 'dice', 'move', 'msg', 'tcin'].includes(s.ph)) { AC.t = null; pinta(el, null); } return; }
  const c = MESA.find((q) => !visto(q.k) && q.si({ s })); if (!c) return; apunta(c.k); AC.t = c; pinta(el, c, false); setTimeout(() => { if (AC.t === c) { AC.t = null; pinta(el, null); } }, 9000);
}
// Botón de «Cómo se juega»
/** En el móvil va arriba del todo de la Ayuda, como un interruptor. */
export const guiaFila = () => `<div class="gpfi"><span><b>¿Juega alguien por primera vez?</b><small>Este aparato puede ir dando consejos durante la partida</small></span><button class="swt" type="button" role="switch" aria-checked="${guiaOn()}" aria-label="Dar consejos" data-gpon="${guiaOn() ? 0 : 1}"></button></div>`;
export const guiaBoton = () => `<div class="gpide"><span>${guiaOn() ? 'Los consejos de la primera partida están encendidos: saldrán mientras jugáis.' : '¿Juega alguien por primera vez? Este aparato puede ir dando consejos durante la partida.'}</span><button class="btn small ${guiaOn() ? '' : 'green'}" data-gpon="${guiaOn() ? 0 : 1}">${guiaOn() ? 'Quitar los consejos' : 'Dar consejos'}</button></div>`;
