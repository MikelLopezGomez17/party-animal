// CoCo Party: símbolos además de colores, para quien no distingue bien los colores. Es un ajuste, apagado de serie.
// Con él puesto en cualquier aparato de la sala, la pantalla grande y todos los mandos enseñan una forma junto al color: en los equipos, las pinzas del
// cangrejo, los loros, las madrigueras y los caminos de los cruces. Siempre la misma: círculo el rojo o rosa, cuadrado el azul, triángulo el amarillo y estrella el verde.
const PUNTOS = [null, [[3, 3], [17, 3], [17, 17], [3, 17]], [[10, 2], [18.6, 17.4], [1.4, 17.4]], Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 4.4 : 9.6, a = -Math.PI / 2 + k * Math.PI / 5; return [10 + r * Math.cos(a), 10.8 + r * Math.sin(a)]; })];
const NOMBRE = ['Círculo', 'Cuadrado', 'Triángulo', 'Estrella'];
export const EQUIPO = [1, 0];   // la forma de cada equipo: el azul, cuadrado; el rosa, círculo
export const SIM = { on: false, eq: new Map() };   // eq: en los minijuegos por parejas, el equipo de cada nombre (lo pone mgkit.js)
/** Enciende o apaga los símbolos en este aparato. */
export function ponSimbolos(v) { v = !!v; if (v === SIM.on) return; SIM.on = v; document.documentElement.classList.toggle('sim', v); dispatchEvent(new Event('pa-sim')); }
const cuerpo = (i) => (PUNTOS[i] ? `<polygon points="${PUNTOS[i].map((p) => p.map((v) => +v.toFixed(1)).join()).join(' ')}"/>` : '<circle cx="10" cy="10" r="7.6"/>');
/** La forma i en SVG para poner junto a un texto, o nada si no están puestos. col: su color (blanco si no se dice). */
export const forma = (i, col = '#fff') => (SIM.on ? `<svg class="simb" viewBox="0 0 20 20" role="img" aria-label="${NOMBRE[i]}" style="fill:${col}">${cuerpo(i)}</svg>` : '');
/** La forma i en un lienzo, con el borde oscuro: x, y es el centro y r el radio. */
export function traza(c, i, x, y, r, col = '#ffffff', borde = 0.3) {
  c.beginPath(); if (PUNTOS[i]) for (const [a, b] of PUNTOS[i]) c.lineTo(x + (a - 10) * r / 9, y + (b - 10) * r / 9); else c.arc(x, y, r * 0.84, 0, 7);
  c.closePath(); c.lineJoin = 'round'; if (borde) { c.lineWidth = r * borde * 2; c.strokeStyle = '#1d1b3a'; c.stroke(); } c.fillStyle = col; c.fill();
}
const uri = (i) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-1 -1 22 22'><g fill='#fff' stroke='#1d1b3a' stroke-width='2.6' stroke-linejoin='round'>${cuerpo(i).replace(/"/g, "'")}</g></svg>`)}")`;
{ const e = document.createElement('style'); e.textContent = `.simb{display:inline-block;width:1.05em;height:1.05em;vertical-align:-.14em;stroke:#1d1b3a;stroke-width:2.6;stroke-linejoin:round;overflow:visible;flex:none;margin-right:.32em}
.t0,.eq0{--sm:${uri(EQUIPO[0])}}.t1,.eq1{--sm:${uri(EQUIPO[1])}}
.sim .lbeq::before,.sim .eqs td.k::before,.sim #ctrl .me .rkb.t0::before,.sim #ctrl .me .rkb.t1::before,.sim .ptag.eq0 .pn::before,.sim .ptag.eq1 .pn::before{content:"";display:inline-block;width:1.1em;height:1.1em;vertical-align:-.2em;margin-right:.3em;background:var(--sm) center/contain no-repeat}
`; document.head.append(e); }
