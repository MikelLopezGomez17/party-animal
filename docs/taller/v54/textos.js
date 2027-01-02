// Hecho por herramientas/taller.mjs con el código de main.js. No se toca a mano.
import { ACIERTO, AWARDS, AWARD_COINS, CARDS, DICE, FFA_PRIZES, ISLE, JEFE, MAX_CARDS, MINIGAMES, MISSIONS, PARTY_EVERY, PASS_BONUS, POT_MAX, RECTA, RECTA_RD, SOLO_PRIZE, SQ, SUBE, T, TEAM_PRIZE, TREBOL, TRIO_PRIZE, ZIP_COST, escudo, falta, pareja, puesto } from './rules.js';
import { ANIMALS, HATS, EYES, NECKS } from './scene.js';
import { drawIcon } from './island.js';
import { VALE } from './misiones.js';
export const VER = {"v":54,"dir":"v54","juego":"5.9","fecha":"2027-01-02","app":1,"notas":["Paso de vacas con meta, sin vidas y con sorpresa nueva: ¡Vacas al agua!","La máquina del gancho nueva: disfraces a oscuras y un intento por ronda","Toro más fácil, vía recta, loros a seis rondas y flechas en el submarino y el globo"],"cambian":[]};
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hayCuentas = () => true, COCO = '<span class="coco" aria-hidden="true"></span>', MARCAS = { PREMIO: VALE.reto };
const EMOTES = [{ k: 'baile', nm: 'Bailar' }, { k: 'saludo', nm: 'Saludar' }, { k: 'salto', nm: 'Saltar' }, { k: 'giro', nm: 'Girar' }];
const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const EMO_IC = {
  baile: SV('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  saludo: SV('<path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11"/><path d="M10 10V4.5a1.5 1.5 0 0 1 3 0V10"/><path d="M13 10V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L4 15.2a1.5 1.5 0 0 1 2.2-2L7 14"/>'),
  salto: SV('<path d="M12 20V6"/><path d="M6 11l6-6 6 6"/><path d="M5 21h14"/>'),
  giro: SV('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>'),
};
const COIN = '<span class="coin" role="img" aria-label="Monedas Doradas"></span>', PUNTOS = '<span class="coin pt" role="img" aria-label="Puntos"></span>';
const LISTS = { an: ANIMALS, h: HATS, e: EYES, n: NECKS };
const POSE_TXT = { h: 'Mejor con el móvil tumbado.', v: 'Mejor con el móvil de pie.', any: 'Con el móvil de pie o tumbado, como prefieras.' };
const MD_TX = (md) => md.map((m, i) => { const x = { todos: 'Todos contra todos', '1v1': '1 contra 1', '2v2': '2 contra 2', '1vN': 'Uno contra todos', jefe: 'Todos contra el cangrejo' }[m]; return i ? x.toLowerCase() : x; }).join(', ').replace(/, ([^,]*)$/, ' y $1');
const CI = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#1d1b3a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const CARD_ICON = {
  dado2: CI('<rect x="4" y="17" width="24" height="24" rx="6" fill="#fff" transform="rotate(-10 16 29)"/><rect x="21" y="6" width="23" height="23" rx="6" fill="#ff3d7f" transform="rotate(12 32.5 17.5)"/><g fill="#1d1b3a" stroke="none"><circle cx="10.5" cy="25" r="2.3"/><circle cx="16" cy="29.5" r="2.3"/><circle cx="21.5" cy="34" r="2.3"/></g><g fill="#fff" stroke="none"><circle cx="28.5" cy="13" r="2.2"/><circle cx="37" cy="22" r="2.2"/></g>'),
  trucado: CI('<rect x="6" y="14" width="28" height="28" rx="7" fill="#7b5cff"/><path d="M20 19.500l2.500 5.200 5.700.700-4.200 4 1.100 5.600-5.100-2.800-5.100 2.800 1.100-5.600-4.200-4 5.700-.700z" fill="#ffd23f" stroke-width="2.200"/><path d="M39 3.500l1.600 4.400L45 9.500l-4.400 1.600L39 15.500l-1.600-4.400L33 9.500l4.400-1.600z" fill="#ffd23f" stroke-width="2"/><circle cx="41.500" cy="23" r="2.200" fill="#fff" stroke-width="2"/>'),
  escudo: CI('<path d="M24 4l16 6v12c0 10-6.500 17.500-16 22C14.500 39.500 8 32 8 22V10z" fill="#3fa9ff"/><path d="M24 6.800V40.800c7.600-3.900 13-10.300 13-18.800V12z" fill="#1f6fe0" stroke="none" opacity=".5"/><path d="M16.500 23.500l5.500 5.500 10-11.500" fill="none" stroke="#fff" stroke-width="4.600"/>'),
  robo: CI('<circle cx="24" cy="30" r="14" fill="#ffd23f"/><circle cx="24" cy="30" r="8.500" fill="none" stroke="#d98a00" stroke-width="2.400"/><path d="M4 8.500c6.500-3 13-3 20 .500 7-3.500 13.500-3.500 20-.500v8.500c-6.500 4-13.500 4.200-20 1-6.500 3.200-13.500 3-20-1z" fill="#1d1b3a"/><g fill="#fff" stroke="none"><ellipse cx="14.500" cy="13" rx="4.400" ry="2.900"/><ellipse cx="33.500" cy="13" rx="4.400" ry="2.900"/></g>'),
  trampa: CI('<path d="M6 30a18 18 0 0 1 36 0z" fill="#c3c8d6"/><path d="M8 30l4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8z" fill="#fff" stroke-width="2.200"/><rect x="3.500" y="30" width="41" height="9.500" rx="4.700" fill="#ff4d5e"/><circle cx="24" cy="34.700" r="2.300" fill="#1d1b3a" stroke="none"/><path d="M24 4v7" stroke="#ff4d5e" stroke-width="4"/><circle cx="24" cy="16" r="1.600" fill="#ff4d5e" stroke="#ff4d5e"/>'),
  cambio: CI('<g fill="none"><path d="M8 16h31M30 7.500l9 8.500-9 8.500" stroke-width="9.500"/><path d="M8 16h31M30 7.500l9 8.500-9 8.500" stroke="#3fa9ff" stroke-width="4.600"/><path d="M40 33H9M18 24.500L9 33l9 8.500" stroke-width="9.500"/><path d="M40 33H9M18 24.500L9 33l9 8.500" stroke="#ff3d7f" stroke-width="4.600"/></g>'),
};
const cardIcon = (c, cls = '') => (CARD_ICON[c] ? `<i class="cic ${cls}">${CARD_ICON[c]}</i>` : '');
const HT = { tab: 'go', cache: {} };
const HQ = [
  ['fx', 'Entra con tu móvil', 'La pantalla grande es el tablero y cada móvil, un mando. Entra en la sala y pulsa «¡Listo!»: hasta que no estéis todos, no se puede empezar.'],
  ['home', 'Tira los dados', 'Cuando te toque, toca los dos dados en tu móvil. Si sacas dobles, andas, caes en tu casilla y luego tiras un dado más. En los cruces eliges camino: el corto tiene más peligros.'],
  ['obj', 'Junta monedas', 'Azules y doradas dan, rojas quitan. Al pasar por la Salida cobras, y en las tiendas compras objetos para fastidiar.'],
  ['baile', 'Gana los minijuegos', `Cada ${PARTY_EVERY} rondas hay Fiesta para todos y reparte muchas monedas. Tu móvil te dice qué botones usar.`],
  ['eye', 'Cumple tu misión', 'Tu móvil te da una misión que solo ves tú. Si la cumples, cobras. ¡No la enseñes!'],
];
const has1 = () => MINIGAMES.some((g) => !g.wip && g.md.includes('1vN'));
function helpPart(t) {
  if (HT.cache[t]) return HT.cache[t];
  let h = '';
  if (t === 'go') h = `<div class="hq">${HQ.map(([ic, a, b], i) => `<div class="hqc"><em>${i + 1}</em><span class="ic">${ICONS[ic]}</span><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join('')}</div>${ownNet() ? `<div class="hqs"><span class="ic">${ICONS.wifi}</span><b>Sin internet también se juega</b><p>Hace falta la app en la pantalla grande. Conecta todos los aparatos a la misma wifi, aunque no tenga internet, o a la red que comparta un móvil, y escanea el código QR.</p><p>Si tu móvil también tiene la app, lo que ganes se guarda y se suma a tu cuenta cuando vuelva internet.</p><p>Si un Android no encuentra la pantalla, apaga sus datos móviles mientras jugáis.</p></div>` : ''}`;
  else if (t === 'reg') h = `
      <h3>La partida</h3>
      <ul class="rules">
        <li>Gana quien llegue antes a la meta de Monedas Doradas ${COIN}, quien tenga más al acabar las rondas o quien complete antes las vueltas a la isla (se elige al crear la partida).</li>
        <li>En cada turno se tiran ${DICE} dados. Si salen iguales (dobles), andas y caes en tu casilla como siempre, y después tiras un dado más para moverte otra vez.</li>
        <li>Cada vez que pasas por la Salida cobras ${PASS_BONUS} ${COIN}. En la cima del volcán puedes bajar en tirolina por ${ZIP_COST} ${COIN} y llegas directo a la Salida.</li>
        <li>Al final de la vuelta el camino se mete bajo el mar por el túnel de cristal: tiene su propia tienda, el submarino, y tiburones sueltos.</li>
        <li>Los atajos ahorran de 5 a 10 casillas, pero tienen tiburones, arenas movedizas y desprendimientos.</li>
        <li>El cofre del tesoro se abre al pasar por su casilla y vale más cada ronda.</li>
        <li>Las monedas que se pierden en casillas malas, la tirolina y parte de los robos y trampas van al Botín (como mucho ${POT_MAX}). Está a mitad de camino, donde pasa todo el mundo: quien cae en su casilla se lo lleva todo.</li>
      </ul>
      <h3>Formas de jugar</h3>
      <ul class="rules">
        <li><b>Torneo de minijuegos:</b> sin tablero. Se juegan 5, 10 o 15 minijuegos seguidos, cada puesto da puntos y al final hay podio. Si hay empate en lo más alto, lo decide un minijuego más.</li>
        <li><b>Por equipos:</b> toda la partida dos contra dos, con las monedas de cada pareja en común. Si sois dos, vais juntos contra dos bots.</li>
        <li><b>Parejas:</b> en los minijuegos de dos contra dos pueden salir al azar, ir rotando o ser siempre las mismas.</li>
        <li>Todo se elige en «Ajustes de la partida», antes de empezar.</li>
      </ul>
      <h3>Récords y reto del día</h3>
      <ul class="rules">
        <li>El juego guarda tu mejor marca en cada minijuego. Si la superas, tu móvil te avisa y sale una cinta en el podio. Las versiones sorpresa no cuentan.</li>
        <li>En los minijuegos de una persona contra el resto, el récord son las veces que ganas seguidas.</li>
        <li>En el entrenamiento hay un reto distinto cada día: un minijuego con una marca que superar.${hayCuentas() ? ` Con una cuenta, la primera vez que lo consigues ganas ${MARCAS.PREMIO} Cocotazos.` : ''}</li>
      </ul>
      <h3>Misiones secretas</h3>
      <ul class="rules">
        <li>Cada jugador tiene una misión que solo aparece en su móvil: salen dos y se queda con la que quiera. Hay ${Object.keys(MISSIONS).length} distintas.</li>
        <li>Al cumplirla cobra de 5 a 11 ${COIN} y se anuncia en la pantalla grande; al acabar la ronda le salen otras dos.</li>
        <li>Si alguien mira tu móvil, toca la misión para taparla.</li>
      </ul>
      ${hayCuentas() ? `<h3>Misiones de tu cuenta</h3>
      <ul class="rules">
        <li>Con una cuenta tienes 3 misiones cada día y 3 cada semana. Están en el botón de arriba del inicio y dan Cocotazos ${COCO}, que se guardan en tu cuenta.</li>
        <li>En la tienda, justo al lado, los cambias por animales, ropa, auras, marcos, bailes, dados y piezas para tu podio. Cada lunes salen ocho cosas, tres de ellas de un mismo tema, y cada mes llegan seis nuevas. Es solo para lucir: no da ventaja en la partida.</li>
        <li>Los logros son retos largos. Cada uno te da un título para poner bajo tu nombre y algunos, además, algo que no se vende.</li>
        <li>Cuentan en las partidas, también con bots. En el entrenamiento, no.</li>
      </ul>` : ''}
      <h3>Eventos de la isla</h3>
      <ul class="rules">
        <li><b>Erupción:</b> caen bolas de lava y esas casillas arden durante ${ISLE.volcan.rounds} rondas.</li>
        <li><b>Marea alta:</b> el agua tapa la playa y el muelle durante ${ISLE.marea.rounds} rondas; quien cae ahí pierde 3 ${COIN}.</li>
        <li><b>Lluvia de monedas:</b> salen montones por toda la isla y se cogen al pasar por encima.</li>
        <li><b>Mercadillo:</b> las tiendas venden a mitad de precio durante ${ISLE.rebajas.rounds} rondas.</li>
        <li><b>Niebla:</b> durante ${ISLE.niebla.rounds} rondas no se ve qué hay en cada casilla hasta que alguien cae en ella. Las tiendas, los cruces y el Botín sí se ven.</li>
        <li><b>Terremoto:</b> un montón de casillas cambian de sitio y así se quedan hasta el final de la partida.</li>
        <li><b>Desfile de cangrejos:</b> cruzan el camino por varios sitios durante ${ISLE.desfile.rounds} rondas. Quien llega hasta ellos se para ahí y sigue en su próximo turno.</li>
      </ul>
      <h3>El cangrejo gigante</h3>
      <ul class="rules">
        <li>Tres casillas de la isla lo despiertan. Sale dos veces como mucho en cada partida, y después esas casillas se apagan.</li>
        <li>Si ya va más de la mitad de la partida y no ha salido, aparece sin que nadie lo llame.</li>
        <li>Se juega contra él todos a la vez, en uno de sus tres minijuegos. Si lo vencéis, cada persona cobra ${JEFE[0]} ${COIN}, y quien más ayuda, ${JEFE[1]} más. Si se escapa, no cobra nadie.</li>
      </ul>
      <h3>De noche</h3>
      <ul class="rules">
        <li>En la isla se hace de noche cada cierto tiempo. Mientras dura, los tréboles dan ${TREBOL[1]} ${COIN} en vez de ${TREBOL[0]} y la Ardilla ladrona roba dos objetos en vez de uno.</li>
      </ul>
      <h3>Recta final</h3>
      <ul class="rules">
        <li>Llega en las ${RECTA_RD} últimas rondas, cuando alguien tiene el ${RECTA * 100} % de la meta de monedas o cuando alguien empieza su última vuelta. Cambian la música y el cielo, el volcán echa humo y se encienden las antorchas. Las monedas valen lo mismo que siempre.</li>
      </ul>
      <h3>Fiestas y retos</h3>
      <ul class="rules">
        <li>Cada ${PARTY_EVERY} rondas hay Fiesta: un minijuego para todos. Una ruleta decide cómo se juega: con 4 jugadores, todos contra todos, 2 contra 2 o 1 contra 3; con 3, todos contra todos o 1 contra 2. Va solo quien lleve más monedas. Con 2 jugadores no hay ruleta: siempre es 1 contra 1.</li>
        <li>Premios: ${FFA_PRIZES[4].join(' / ')} con 4 jugadores, ${FFA_PRIZES[3].join(' / ')} con 3 y ${FFA_PRIZES[2].join(' / ')} con 2. En 2 contra 2, ${TEAM_PRIZE} a cada ganador. ${has1() ? `En uno contra todos, ${SOLO_PRIZE} si gana el que va solo o ${TRIO_PRIZE} a cada uno del equipo.` : ''} Si varios empatan, se reparten los premios de sus puestos.</li>
        <li>Luego pasa un carrusel con los minijuegos y la flecha se para en el que toca.</li>
        <li>En los Retos eliges rival para un 1 contra 1 y la ruleta decide cuántas monedas os jugáis. Quien no juega dice en su móvil quién va a ganar: acertar da ${ACIERTO} ${COIN} y fallar no quita nada.</li>
        <li>Al final hay tres premios, distintos en cada partida: salen de una lista de ${Object.keys(AWARDS).length}, como más minijuegos ganados, más Retos ganados, más dobles o más casillas malas. Jugando por rondas dan ${AWARD_COINS} ${COIN} cada uno.</li>
      </ul>
      <h3>Si no distingues bien los colores</h3>
      <ul class="rules"><li>En Opciones puedes poner «Símbolos además de colores»: sale una forma junto a cada color en los equipos, las pinzas, los loros, las madrigueras y los cruces. Basta con que lo ponga una persona para que lo vea toda la sala.</li></ul>
      <h3>Si un móvil se desconecta</h3>
      <ul class="rules"><li>Un bot juega por él hasta que vuelva. Para volver, abre el juego en ese móvil, toca «Jugar» y «Volver a la partida anterior»: sigue con su animal. En mitad de un minijuego hay una cuenta atrás de 3 segundos antes de devolverle el mando.</li></ul>`;
  else if (t === 'cas') {
    const icon = (k) => { const c = document.createElement('canvas'); c.width = c.height = 256; drawIcon(c.getContext('2d'), k); return c.toDataURL(); };
    const order = ['S', 'L', 'G', 'N', 'R', 'H', 'I', 'F', 'O', 'T', 'C', 'P', 'A', 'B', 'W', 'K', 'Y', 'V', 'D', 'J', 'U', 'Q', 'E', 'X', 'Z', 'c'];
    h = `<div class="hgrid">${order.filter((k) => SQ[k]).map((k) => `<div class="hitem"><img src="${icon(k)}" alt=""><div><b>${esc(SQ[k].nm)}</b><span>${esc(SQ[k].txt)}</span></div></div>`).join('')}</div>`;
  } else if (t === 'obj') h = `<p class="muted" style="margin:0">Al caer o pasar por una tienda compras todo lo que quieras, hasta llevar ${MAX_CARDS}. Se usan al empezar tu turno, antes de tirar, y puedes usar varios. El escudo se pone solo.</p>
      <p class="muted" style="margin:0">El precio depende de cómo se gane la partida. Cada ${SUBE.cada} rondas sube un poco, hasta el doble como mucho, y el Robo, la Trampa y el Dado extra se hacen más fuertes. Además, cada compra encarece ese objeto para todos durante esas rondas: quien llega antes paga menos.</p>
      <div class="hgrid wide">${Object.entries(CARDS).map(([k, c]) => `<div class="hitem">${cardIcon(k)}<div><b>${esc(c.nm)}</b><em class="hpr"><i>${c.mo} ${COIN}</i>${c.vu === c.mo ? '' : `<i>Por vueltas: ${c.vu} ${COIN}</i>`}</em><span>${esc(c.txt)}</span></div></div>`).join('')}</div>`;
  else h = `<p class="muted" style="margin:0">La primera vez que juegas a cada uno se ve una partida de ejemplo de 20 segundos, con el juego y el mando (30 si es uno contra los demás, porque enseña las dos partes). Cuando ya lo conocéis todos, sale una explicación de 8 segundos. De vez en cuando toca la versión sorpresa.</p>
      <div class="hgrid wide">${MINIGAMES.filter((g) => !g.wip).map((g) => `<div class="hitem"><div><b>${esc(g.nm)}</b><span>${esc(g.txt)}<br><i>${MD_TX(g.md)}. ${esc(POSE_TXT[g.pose] || '')}</i>${g.vr ? `<br><strong>Sorpresa · ${esc(g.vr.nm)}:</strong> ${esc(g.vr.txt)}` : ''}</span></div></div>`).join('')}</div>`;
  return (HT.cache[t] = h);
}
const COLOR_NM = ['Rosa', 'Azul', 'Verde', 'Ámbar', 'Morado', 'Turquesa', 'Naranja', 'Negro'];
const DE_TIENDA = { ro: 'Sudadera', au: 'Sin aura', ma: 'Sin marco' };   // huecos que solo se llenan con la tienda
const ICONS = {
  home: SV('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h4.5v-6h4v6h4.5V10"/>'),
  obj: SV('<path d="M7 8V6a5 5 0 0 1 10 0v2"/><rect x="4" y="8" width="16" height="13" rx="3"/><path d="M9 13h6"/>'),
  rk: SV('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20.5h7M10 17h4v3.5h-4z"/>'),
  fx: SV('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="3"/>'),
  help: SV('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01" stroke-width="3"/>'),
  ...EMO_IC,
  x: SV('<path d="M6 6l12 12M18 6 6 18" stroke-width="3"/>'),
  edit: SV('<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/><path d="M13.5 7l3 3"/>'),
  meta: SV('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 11.5v1" stroke-width="3.2"/>'),
  escudo: SV('<path d="M12 3l7.500 2.800v5.700c0 4.700-3.100 7.900-7.500 9.500-4.400-1.600-7.500-4.800-7.500-9.500V5.800z"/>'),
  bandera: SV('<path d="M5 21V4"/><path d="M5 4.6c4-2 7 2 14 0v9c-7 2-10-2-14 0"/><path d="M12 5v9.2M5 9.2c4-2 7 2 14 0"/>'),
  rondas: SV('<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5"/><path d="M4 20v-4.5h4.5"/>'),
  gear: SV('<circle cx="12" cy="12" r="3.1"/><path d="M10.3 3h3.4l.5 2.6 1.9.8 2.2-1.500 2.400 2.400-1.500 2.200.800 1.900 2.600.500v3.400l-2.600.500-.800 1.900 1.500 2.200-2.400 2.400-2.200-1.500-1.900.800-.500 2.600h-3.400l-.500-2.600-1.900-.800-2.200 1.500-2.400-2.400 1.500-2.200-.800-1.900-2.600-.500v-3.400l2.600-.500.800-1.900-1.500-2.200 2.400-2.400 2.200 1.500 1.900-.800z" transform="translate(12 12) scale(.93) translate(-12 -12)" stroke-width="2"/>'),
  salir: SV('<path d="M13 4H6a1.500 1.500 0 0 0-1.500 1.500v13A1.500 1.500 0 0 0 6 20h7M10 12h10M16.500 8l4 4-4 4"/>'),
  pausa: SV('<path d="M8.500 5v14M15.500 5v14" stroke-width="4"/>'),
  vol: SV('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mus: SV('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  wifi: SV('<path d="M2.5 9.6a14 14 0 0 1 19 0M6 13.3a9 9 0 0 1 12 0M9.4 16.9a4 4 0 0 1 5.2 0"/><circle cx="12" cy="20" r=".9"/>'),
  vib: SV('<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3"/>'),
  eye: SV('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  play: SV('<path d="M7 4.500v15l12.500-7.500z"/>'),
  mando: SV('<path d="M7 7h10a5 5 0 0 1 4.900 6l-.700 3.400a2.500 2.500 0 0 1-4.400 1L15 15H9l-1.800 2.400a2.500 2.500 0 0 1-4.400-1L2.100 13A5 5 0 0 1 7 7z"/><path d="M8 9.500v3M6.500 11h3M15.500 10h.01M17.500 12h.01"/>'),
  qr: SV('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.500v2.500M20 14v2M14 20h2.500M20 19.500v.500h-1"/>'),
  exit: SV('<path d="M10 4H5.5v16H10"/><path d="M14 8l4 4-4 4M18 12H9"/>'),
};

const MD_NM = Object.fromEntries(['todos', '1v1', '2v2', '1vN', 'jefe'].map((m) => [m, MD_TX([m])]));
export const ZONAS = ["sala","playa","bosque","volcan","bajada","lava","fiesta","recta","menu","fondo","valle","karts"];
export { LISTS, DE_TIENDA, COLOR_NM, COIN, COCO, POSE_TXT, MD_NM, MD_TX, cardIcon, ICONS, EMOTES, helpPart };
