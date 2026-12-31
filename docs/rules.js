// Reglas de CoCo Party. Lógica pura: sin DOM ni Three.js.
// La tablet (anfitriona) es la única que ejecuta estas funciones; los móviles solo reciben el estado.
import { TILES, BRANCHES, MAIN_N, TIDE, flooded } from './board.js';

export const BOARD = TILES;
export const START_COINS = 5;
export const PASS_BONUS = 10;
export const ZIP_COST = 3;
// Los objetos ganan fuerza cada vez que suben los precios (de 0 a 4 subidas). Robo y Trampa: lo que quitan y lo que se lleva quien los usa (el resto, al Botín).
// Dado extra: monedas por cada punto que saca, donde ganan las monedas.
export const ROBO = [[17, 12], [21, 14], [25, 17], [29, 20], [34, 23]];
export const TRAMPA = [[12, 10], [15, 12], [18, 15], [21, 18], [24, 20]];
export const PAGA = [2, 2, 3, 3, 4];
export const BETS = [3, 5, 7, 10];
export const MAX_CARDS = 3, ESC_R = 4, TRUCO = 12;   // objetos que caben, rondas que dura el escudo y hasta dónde llega el Dado trucado
export const DICE = 2, MAX_DICE = MAX_CARDS * 2;   // dados de cada tirada, y los que puede haber con los objetos (cada trucado son uno o dos)
export const POT_MAX = 30;
// Duración de la partida: por meta de monedas (tg), por número de rondas (rd), por vueltas completas a la isla (vu) o un torneo de unos cuantos minijuegos, sin tablero (to).
export const GOALS = [
  { k: 'tg', v: 100, nm: 'Rápida' }, { k: 'tg', v: 150, nm: 'Normal' }, { k: 'tg', v: 200, nm: 'Larga' },
  { k: 'rd', v: 20, nm: '20 rondas' }, { k: 'rd', v: 30, nm: '30 rondas' }, { k: 'rd', v: 40, nm: '40 rondas' },
  { k: 'vu', v: 2, nm: '2 vueltas' }, { k: 'vu', v: 3, nm: '3 vueltas' }, { k: 'vu', v: 4, nm: '4 vueltas' },
  { k: 'to', v: 5, nm: '5 minijuegos' }, { k: 'to', v: 10, nm: '10 minijuegos' }, { k: 'to', v: 15, nm: '15 minijuegos' },
];
// Por equipos, la meta es de la pareja entera: las monedas de las dos personas juntas, o las vueltas que suman entre las dos. Con estos números dura lo mismo que jugando por libre (herramientas/duracion.mjs)
export const META_EQ = { tg100: 160, tg150: 230, tg200: 300, vu2: 3, vu3: 5, vu4: 7 };
export const metaEq = (g) => { const v = !g.b && META_EQ[g.k + g.v]; return v ? { k: g.k, v, b: g.v } : g; };
// Cuánto dura una partida de verdad, en minutos, con 2, 3 y 4 jugadores: sale de jugar cientos de partidas a cámara rápida (herramientas/duracion.mjs)
export const DURA = { tg100: [25, 30, 35], tg150: [35, 55, 60], tg200: [55, 80, 90], rd20: [40, 45, 60], rd30: [55, 70, 85], rd40: [75, 95, 115], vu2: [45, 55, 65], vu3: [65, 80, 105], vu4: [95, 115, 130], to5: [10, 10, 10], to10: [15, 15, 20], to15: [25, 25, 25] };
// Opciones de la partida: dificultad de los bots (0 fácil, 1 normal, 2 difícil), bots rápidos, guía de los minijuegos (pr), sorpresas y minijuegos apagados.
// eq: por equipos, dos contra dos toda la partida. pj: cómo se hacen las parejas en los 2 contra 2 (0 al azar, 1 rotando, 2 siempre las mismas). pa: con quién va la primera persona de la sala (ver parejas).
export const cleanOpts = (o) => {
  const ids = MINIGAMES.filter((m) => !m.wip).map((m) => m.id), off = Array.isArray(o?.off) ? ids.filter((id) => o.off.includes(id)) : [];
  return { bd: [0, 1, 2].includes(o?.bd) ? o.bd : 1, bf: o?.bf === false || o?.bf === 0 ? 0 : 1, pr: o?.pr === false || o?.pr === 0 ? 0 : 1, sp: o?.sp === false || o?.sp === 0 ? 0 : 1, eq: o?.eq ? 1 : 0, pj: [0, 1, 2].includes(o?.pj) ? o.pj : 0, pa: [0, 1, 2].includes(o?.pa) ? o.pa : -1, off: ids.filter((id) => !DEL_JEFE.includes(id) && !off.includes(id)).length >= 3 ? off : [] };
};
// Por defecto, la normal.
export const cleanGoal = (g) => GOALS.find((o) => g && o.k === g.k && o.v === (g.b || g.v)) || GOALS[1];   // b: la de antes de pasarla a equipos

export const T = {
  turn: 1400, turnBot: 800, isle: 4600, jefe: 7000, precios: 4600, recta: 4600, noche: 4800,
  intro: 7400, zip: 3700, dice: 1650, step: 225, msg: 2000, short: 1100, roul: 2500, bot: 600, round: 2700, drum: 1200, award: 3100,
  duelo: 2700, vuelo: 1900,
  // presentación de un minijuego: sin explicación, explicación entera (con uno contra los demás, las dos partes), la corta para quien ya lo conoce y la de un Reto entre dos bots (con gente mirando, da tiempo a decir quién gana)
  mgintro: 5500, guia: 20000, guia1: 30000, corta: 8000, bots: 3200, bots1: 5200,
};
export const TREBOL = [4, 6];   // lo que da un trébol, de día y de noche
export const JEFE = [8, 4];   // si se vence al cangrejo gigante: lo que cobra cada persona y lo que se reparte, de más, quien más ha ayudado
export const DUELO = 5, ACIERTO = 2;   // lo que se lleva quien gana un Duelo de dados y lo que da acertar quién gana un Reto
// Premios finales: se entregan al acabar la partida, antes del podio. En «Por rondas» dan monedas;
// en «Carrera de monedas» y «Por vueltas» son de honor (ya ha ganado quien llegó a la meta).
export const AWARD_COINS = 5;
// Cada cuántas rondas hay Fiesta (minijuego obligatorio para todos, cuando ya han tirado todos)
export const PARTY_EVERY = 2;
export const AWARDS = {
  saco: { nm: 'Rey del saco', txt: 'Más puñetazos en «Dale al saco»', u: ['golpe', 'golpes'], st: 'pu' },
  piso: { nm: 'Pisotón', txt: 'Más pisotones en «Baile volcánico»', u: ['pisotón', 'pisotones'], st: 'st' },
  manos: { nm: 'Manos largas', txt: 'Más monedas quitadas con Robo y Trampa', u: ['moneda', 'monedas'], st: 'rb' },
  trota: { nm: 'Trotamundos', txt: 'Más casillas recorridas', u: ['casilla', 'casillas'], st: 'tl' },
  gafe: { nm: 'Gafe', txt: 'Más monedas perdidas en casillas malas', u: ['moneda', 'monedas'], st: 'bd' },
  reto: { nm: 'Sangre fría', txt: 'Más Retos ganados', u: ['Reto', 'Retos'], st: 're' },
  doble: { nm: 'Dados con suerte', txt: 'Más dobles con los dados', u: ['doble', 'dobles'], st: 'do' },
  mini: { nm: 'Alma de la fiesta', txt: 'Más minijuegos ganados', u: ['minijuego', 'minijuegos'], st: 'mg' },
  gasto: { nm: 'Bolsillo roto', txt: 'Más monedas gastadas en las tiendas', u: ['moneda', 'monedas'], st: 'gs' },
  secreto: { nm: 'Alto secreto', txt: 'Más misiones secretas cumplidas', u: ['misión', 'misiones'], st: 'se' },
  racha: { nm: 'En racha', txt: 'Más minijuegos ganados seguidos', u: ['minijuego', 'minijuegos'], st: 'rm' },
  pina: { nm: 'Buena compañía', txt: 'Más minijuegos ganados en equipo', u: ['minijuego', 'minijuegos'], st: 'ge' },
};

// Precio de salida según lo que decide la partida: mo, las monedas (a una meta o por rondas); vu, las vueltas. Cada objeto vale lo que da en ese modo.
// txt es la explicación general (ayuda y web); con la partida en marcha se usa txObj, con los números de ese momento.
export const CARDS = {
  dado2: { nm: 'Dado extra', mo: 8, vu: 24, txt: 'Este turno tiras un dado más. Si la partida va por monedas o por rondas, además te da monedas según lo que saque.' },
  trucado: { nm: 'Dado trucado', mo: 3, vu: 24, txt: `Eliges cuánto avanzas: de 1 a ${TRUCO} casillas.` },
  escudo: { nm: 'Escudo', mo: 5, vu: 5, txt: `Se pone solo. Durante ${ESC_R} rondas no pierdes ni una moneda en las casillas, las trampas o los robos.` },
  robo: { nm: 'Robo', mo: 20, vu: 12, txt: `Le quitas monedas a un rival: ${ROBO[0][0]} al principio y hasta ${ROBO[4][0]} al final. Una parte va al Botín.` },
  trampa: { nm: 'Trampa', mo: 11, vu: 15, txt: `La dejas en tu casilla: quien pase por encima se para ahí y pierde de ${TRAMPA[0][0]} a ${TRAMPA[4][0]} monedas. Casi todas son para ti.` },
  cambio: { nm: 'Cambiazo', mo: 3, vu: 34, txt: 'Cambias tu sitio con otro jugador.' },
};

// vr: la versión sorpresa de cada juego, que sale de vez en cuando (st.mg.vr = 1).
// md: en qué modos sale: 'todos' (tres o cuatro, cada uno por su cuenta), '1v1' (dos jugadores o un Reto), '2v2' (por parejas) y '1vN' (uno hace de malo).
// pose: cómo conviene coger el móvil en cada juego ('h' tumbado, 'v' de pie, 'any' da igual).
export const MINIGAMES = [
  {
    id: 'ya', nm: '¡YA!', pose: 'any', md: ['todos', '1v1'],
    br: 'Cuenta en tu cabeza y para el reloj justo a tiempo.',
    vr: { nm: 'Apagón', txt: 'La tele enseña el tiempo que corre, pero a mitad de la cuenta se va la luz: sigue contando y páralo a oscuras. El tiempo al que hay que llegar se queda encendido.' },
    txt: 'Sale un tiempo entre medio segundo y 6 segundos, por ejemplo 3,45 s. Cuando aparezca ¡YA! cuenta en tu cabeza y pulsa el botón rojo cuando creas que ha pasado ese tiempo. Gana la ronda quien más se acerque. Al mejor de 5: quien gane 3, gana.',
    ph: 'Cuenta desde que veas ¡YA! en tu móvil y pulsa el botón rojo.',
  },
  {
    id: 'mates', nm: 'Mates Salvajes', pose: 'h', md: ['2v2', '1v1'],
    br: 'Baloncesto callejero: roba, tira y machaca.',
    vr: { nm: 'Fiebre del oro', txt: 'Todo el partido con dos pelotas doradas: cada canasta vale el doble.' },
    txt: 'Partido callejero en tiempo real con una sola canasta para todos, durante 75 segundos. Quita la pelota a los demás, tira o acércate al aro y machaca. Tiro cercano y mate: 2 puntos. Triple desde fuera del arco y mate volador desde un trampolín: 3. No puedes tener la pelota más de 8 segundos. A mitad del partido la canasta empieza a moverse y en los últimos 25 segundos sale una pelota dorada que vale el doble. Gana quien más puntos meta; en equipos cuenta la media.',
    ph: 'Joystick para moverte (aparece donde toques) y un botón. Sin pelota, salta y roba. Con pelota, mantén pulsado y suelta en lo verde; cerca del aro o en el aire desde un trampolín, pulsa para hacer un mate. Por parejas hay otro botón, PASA, para dársela a tu compañero.',
  },
  {
    id: 'lava', nm: 'Baile volcánico', pose: 'h', md: ['todos', '1v1'],
    br: 'Baila y corre a la piedra buena antes de que las demás se rompan.',
    vr: { nm: 'Rocas heladas', txt: 'Las rocas están heladas: patinas y cuesta frenar. ¡Cuidado con los bordes!' },
    txt: 'Estáis en una pista de baile de piedras pintadas sobre la lava del volcán. Mientras suena la música, bailad. Cuando pare, se encienden de 5 a 2 piedras: corre a subirte a una. Las demás se agrietan, tiemblan medio segundo y se rompen todas a la vez: los trozos caen a la lava. Si saltas mientras corres das un salto largo, y si caes encima de otro lo dejas aturdido 2 segundos. En cada piedra cabéis los 4.',
    ph: 'Joystick para moverte y botón para saltar. Toca donde quieras y el joystick aparece ahí. Con «Lado», arriba, eliges a qué mano va.',
  },
  {
    id: 'comba', nm: 'Salto a la comba', pose: 'any', md: ['todos', '1v1'],
    br: 'Salta cuando pase la cuerda. Gana quien aguante más.',
    vr: { nm: 'Dos cuerdas', txt: 'Las cabras dan a dos cuerdas a la vez: hay que saltar el doble de veces.' },
    txt: 'Dos cabras doradas dan a la comba y tu animal salta cuando pulsas SALTA: tiene que estar en el aire cuando la cuerda pase por sus pies, así que pulsa un pelín antes. Hasta que no toques el suelo no puedes volver a saltar. La cuerda va acelerando y desde la ronda 3 hay dobles saltos. Tienes 3 vidas: si te toca, pierdes una y parpadeas 3 segundos como un fantasma, sin que te pueda dar. Gana quien aguante más.',
    ph: 'Pulsa SALTA un pelín antes de que la cuerda llegue a tus pies.',
  },
  {
    id: 'saco', nm: 'Dale al saco', pose: 'h', md: ['todos', '2v2', '1v1'],
    br: '30 segundos pegando al saco lo más rápido que puedas.',
    vr: { nm: 'El saco contraataca', txt: 'A ratos el saco se pone rojo y te pega: deja pulsados los dos botones para cubrirte. Si te cubres, se queda mareado y cada golpe vale doble; si no, te deja noqueado un momento y pierdes 6 puntos.' },
    txt: '30 segundos de boxeo: cada animal tiene delante un saco de su color. En el móvil hay dos botones, uno por guante, y cada pulsación es un puñetazo, da igual con cuántos dedos aprietes: hay que soltar el botón para volver a pegar. Alterna los dos para ir más rápido. Gana quien más golpes dé. Por parejas, los dos sacos de cada equipo son del mismo color y se suman los golpes de los dos.',
    ph: 'Pulsa lo más rápido que puedas los dos botones, izquierdo y derecho.',
  },
  {
    id: 'equilibrio', nm: 'Equilibrio Mortal', pose: 'h', md: ['todos', '1v1'],
    br: 'Cruza la cuerda floja sin caerte, con viento en contra.',
    vr: { nm: 'Ventisca', txt: 'Nieva y el viento sopla mucho más a menudo, por los dos lados. Al menos no hay pájaros.' },
    txt: 'Cruzáis una cuerda finísima con una pesa en cada mano; se os ve de espaldas, así que tu izquierda es la izquierda de la pantalla. Mantén pulsado IZQ o DER para cargar peso hacia ese lado y enderezarte. Recto es el 100 % de equilibrio; si bajas del 50 % (casi 45°), te caes. De vez en cuando sopla una racha de viento que llega de golpe y te empuja: carga peso hacia el lado contrario mientras dure. Ojo, que a veces detrás viene otra del lado contrario. Y de vez en cuando un pájaro se posa en una de tus pesas y te vence hacia ese lado: se le ve venir, así que carga peso hacia el otro lado hasta que se vaya. Cada vez cuesta más. Gana quien más aguante.',
    ph: 'Mantén pulsado el botón del lado hacia el que quieres cargar peso.',
  },
  {
    id: 'canoas', nm: 'Canoas Perdidas', pose: 'any', md: ['todos', '1v1'],
    br: 'Elige camino en el río: uno acaba en catarata.',
    vr: { nm: '¡Rápidos!', br: 'Río abajo a toda velocidad: esquiva todo lo que venga.', txt: 'Sin niebla y sin secretos: río abajo a toda velocidad. Toca izquierda, medio o derecha para cambiar de camino y esquiva las rocas, los troncos, los cocodrilos y las cataratas. Cada vez se va más deprisa. Cada canoa lleva un flotador que aguanta un golpe; al segundo, fuera. Gana la última canoa a flote.' },
    txt: 'Bajáis el río en canoa y el río se parte en tres caminos. Un banco de niebla tapa lo que viene y, mientras tanto, cada uno elige en secreto: izquierda, medio o derecha. Cuando se acaba el tiempo la niebla se deshace… y a ver quién ha acertado: un tronco cruzado o una catarata te mandan al agua y quedas fuera. Las 4 primeras rondas hay dos caminos buenos y uno malo; después, solo uno bueno. Gana la última canoa a flote. Si caéis a la vez todos los que quedáis, esa ronda no cuenta.',
    ph: 'Toca el cartel del camino que eliges antes de que se acabe el tiempo.',
  },
  {
    id: 'karts', nm: 'Gran Premio Animal', pose: 'h', md: ['todos', '2v2', '1v1'],
    br: 'Carrera de 2 vueltas con derrapes, turbos y objetos.',
    vr: { nm: 'Carrera de noche', txt: 'Es de noche: solo se ve lo que alumbran los faros y las luces del circuito.' },
    txt: 'Carrera de 2 vueltas a la isla: playa, lava, palmeral y puente. El kart acelera solo y tú giras con las flechas. Mantén DERRAPE con un lado pulsado: el kart da un saltito, se cruza y se va hacia ese lado, un poco más despacio, y hasta que no sueltes no puedes girar al contrario. Al soltar sales con turbo: con 1 segundo, verde y muy corto; con 2, amarillo y más largo; con 3, blanco y el mejor. Las placas azules con flechas del suelo también dan turbo. Pasa por las cestas de fruta para llevarte un objeto y úsalo con OBJETO: charcos de miel, cocos, escudo, botella de leche, guindillas o cabrita dorada, que te vuelve de oro, invencible y aplasta a quien toques. Cuanto más atrás vas, mejores objetos te tocan. Si te sales de la pista, reapareces parado y pierdes los objetos y lo que llevaras puesto; en el puente y en varias curvas hay quitamiedos y ahí solo rozas y pierdes velocidad. Sale delante quien menos monedas tiene y, cuando llega el primero, los demás tienen 20 segundos. Por parejas, el primero da 3 puntos a su equipo, el segundo 2, el tercero 1 y el último 0: gana el equipo que más sume, y puede haber empate.',
    ph: 'Gira con las flechas, mantén DERRAPE con un lado pulsado y suéltalo para salir con turbo. OBJETO usa lo que lleves.',
  },
  // Con wip: true un minijuego queda «en obras»: no entra en el sorteo ni sale en la ayuda hasta que esté probado.
  {
    id: 'parkour', nm: 'Parkour extremo', pose: 'h', md: ['todos', '1v1'],
    br: 'Sube a saltos a lo alto del volcán antes que la lava.',
    vr: { nm: 'Gravedad lunar', txt: 'Casi no pesáis: los saltos son altísimos y larguísimos.' },
    txt: 'Una escalera de caracol de plataformas alrededor de una torre, dentro del volcán, con la lava subiendo sin parar. Ganan todos los que lleguen a la cima, donde la lava no alcanza; si llegan varios, se reparten el premio. Hay plataformas fijas, otras que se mueven de lado o suben y bajan, trampolines que te lanzan más alto y ventiladores: los de aro rojo te empujan fuera y los de aro verde te ayudan a cruzar. Si caes encima de otro lo dejas aturdido 2 segundos, sin poder moverse. Cada uno tiene dos vidas: la primera vez que tocas la lava vuelves un poco más arriba; la segunda, quedas fuera.',
    ph: 'Joystick para moverte hacia donde lo ves en la pantalla (a la derecha se sube) y botón para saltar. Toca donde quieras y el joystick aparece ahí.',
  },
  {
    id: 'flechas', nm: 'Flechas Temporales', pose: 'any', md: ['todos', '1v1'],
    br: 'Memoriza las flechas y repítelas en orden.',
    vr: { nm: 'Al doble', txt: 'Las mismas 6 rondas, pero la pata señala las flechas el doble de rápido y tenéis 15 segundos para repetirlas en vez de 30.' },
    txt: 'Juego de memoria. En la pantalla una pata de piedra señala hacia arriba, abajo, izquierda o derecha. Cuando termine, pulsa en tu móvil esas flechas en el mismo orden. Son 6 rondas: empieza con 2 flechas y cada ronda repite las de antes, en el mismo orden, y añade 2 nuevas al final. Tienes 30 segundos por ronda como mucho (si acabáis todos antes, se sigue). Cada flecha acertada es un punto; si fallas una, te quedas con los puntos que lleves y esperas a la ronda siguiente. Gana quien acierte más flechas entre todas las rondas; si hay empate, quien haya tardado menos.',
    ph: 'Memoriza las flechas y púlsalas en orden. Cada acierto es un punto; si fallas, esperas a la siguiente ronda.',
  },
  {
    id: 'baile', nm: 'Bailarín profesional', pose: 'v', md: ['todos', '1v1'],
    br: 'Desliza el dedo al ritmo de la música.',
    vr: { nm: 'Ráfagas', txt: 'Cada 5 o 10 segundos viene una ráfaga: de 8 a 12 flechas seguidas, sin descanso y un poco más rápidas. Un aviso sale un segundo antes.' },
    txt: 'Vuestros animales bailan y por la columna de cada uno bajan flechas. Cuando la flecha entre en el margen de abajo, desliza el dedo en tu móvil hacia donde apunta. Si está dentro del todo: GENIAL, 2 puntos. Si toca el borde del margen: BIEN, 1 punto. Si está fuera o te equivocas de dirección: MAL, 0 puntos. Gana quien más puntos sume. Hay 10 canciones y no se repite ninguna hasta que han salido todas: cada una tiene su velocidad y sus flechas.',
    ph: 'Desliza el dedo hacia donde apunta la flecha cuando entre en el margen.',
  },
  {
    id: 'chef', nm: 'La cinta del chef', ro: ['el chef', 'corredor'], pose: 'h', md: ['1vN'],
    br: 'Uno tira comida; los demás, a no caer en la olla.',
    vr: { nm: 'Encima de la olla', txt: 'La cinta cruza por encima de la olla: se puede caer por delante y por detrás. Cada pocos segundos cambia de sentido, y se avisa un segundo antes.' },
    txt: 'Uno es el chef y los demás corren por una cinta que los arrastra hacia una olla gigante, al fondo. El chef está abajo y les tira hacia arriba tomates, sandías y tartas gigantes donde quiera: antes de caer se marca el sitio en la cinta. Cada cosa gasta energía, y las peores se van desbloqueando. Si te dan, te empujan hacia atrás y te quedas aturdido un momento. Ganan los corredores si queda alguno en la cinta a los 45 segundos; si caen todos, gana el chef.',
    ph: 'Si corres: joystick hacia abajo para no caer, y SALTA para pasar por encima de las sandías. Si eres el chef: ves la cinta desde tu sitio; arrastra una comida hasta donde quieras y suéltala. Si la sueltas fuera, no se gasta.',
  },
  {
    id: 'remo', nm: 'Remo a dúo', pose: 'any', md: ['2v2'],
    br: 'Remad los dos a la vez para ganar la carrera.',
    vr: { nm: 'Batalla naval', txt: 'En el agua hay unas pocas cajas de cocos, y algunas van de lado a lado: cada una carga vuestro cañón. Con el botón ¡FUEGO! le tiráis un coco a la otra barca, que se queda dando vueltas si le da. Si veis una diana en el agua, ¡apartaos!' },
    txt: 'Carrera de barcas por parejas. Uno lleva el remo izquierdo y el otro, el derecho. Si remáis a la vez, la barca sale disparada, y cuantas más veces seguidas lo hagáis, más corre. Si rema solo uno, la barca gira: el remo izquierdo la lleva a la derecha y el derecho, a la izquierda. Así se esquivan las rocas. Pasad por las flechas amarillas del agua para coger la corriente. Gana la primera barca que cruce la meta.',
    ph: 'Pulsa REMA a la vez que tu pareja: el aro se cierra con cada golpe de tambor. Para girar, que reme solo uno.',
  },
  {
    id: 'museo', nm: 'Robo en el museo', ro: ['el vigilante', 'ladrón'], pose: 'h', md: ['1vN'],
    br: 'Uno vigila con luces y trampas; los demás roban joyas.',
    vr: { nm: 'Joyas de oro', txt: 'Algunas joyas son de oro: brillan mucho y valen el doble. A cambio, el vigilante tiene un robot que persigue a los ladrones: a quien toca lo deja mareado 2 segundos y sin joya.' },
    txt: 'Es de noche y los ladrones cogen joyas (casi todas al fondo) y las sacan por las alfombras verdes, donde no llega la luz. Con una joya en la mano se va bastante más lento. El vigilante puede encender todas las luces de golpe cada 10 segundos: suena la alarma y, medio segundo después, a quien no esté de ESTATUA lo pillan y vuelve a la entrada sin la joya. De estatua aguantas 5 segundos, y se recarga en 3. También pone trampas invisibles (guarda 2 y cada una tarda 5 segundos en volver): quien pisa una queda eliminado 5 segundos y pierde la joya. Ganan los ladrones si sacan 14 joyas (10 si son dos) en un minuto.',
    ph: 'Si eres ladrón: joystick para moverte y mantén ESTATUA cuando suene la alarma. Si eres el vigilante: ves la sala desde tu balcón; pulsa ¡LUCES! cuando esté lista y arrastra las trampas hasta el suelo.',
  },
  {
    id: 'pulpo', nm: 'El pulpo del muelle', ro: ['el pulpo', 'náufrago'], pose: 'h', md: ['1vN'],
    br: 'Uno maneja el pulpo; los demás aguantan en la balsa.',
    vr: { nm: 'Mala mar', txt: 'La balsa no para de balancearse de lado a lado.' },
    txt: 'Uno maneja un pulpo gigante y los demás aguantan en una balsa. Todos los ataques se avisan antes en la propia balsa. El golpe cae en la diana y rompe las tablas (a la segunda queda un agujero; hay 4 como mucho, y con el siguiente se arregla el primero). El barrido cruza la balsa en la dirección de las flechas y hay que saltarlo, la tinta resbala muchísimo (3 manchas como mucho) y la ola arrastra a quien no corra hacia el lado contrario. Si te caes, al agua. Ganan los náufragos si queda alguno a bordo a los 45 segundos; si caen todos, gana el pulpo.',
    ph: 'Si vas en la balsa: joystick para moverte y SALTA para pasar por encima del barrido y de los agujeros. Si eres el pulpo: ves la balsa desde tus ojos; elige un ataque, arrastra el dedo para apuntar y suelta para lanzarlo. El barrido se desliza hacia donde quieras.',
  },
  {
    id: 'sierra', nm: 'Sierra de dos', pose: 'any', md: ['2v2'],
    br: 'Por turnos, parad la flecha en el centro para cortar el queso.',
    vr: { nm: 'Queso legendario', txt: 'El queso tiene trozos dorados, repartidos al azar e iguales para las dos parejas. Los dorados valen 2 puntos.' },
    txt: 'En la feria del pueblo, cada pareja corta un queso gigante con una sierra larga, por turnos. Encima de quien le toca sale una barra con una flecha que va y viene: púlsalo cuando pase por el centro. En rojo no cortas nada, en amarillo cortas un 10 % y en verde un 20 %; luego le toca a tu pareja. Al llegar al 100 % cae un trozo, que vale un punto. Cuanto mejor lo haces, más rápida va tu flecha (hasta 2,5 veces más); si fallas, se frena un poco. Gana la pareja que más trozos corte en un minuto.',
    ph: 'Mira la barra que sale encima de tu animal y pulsa CORTA cuando la flecha esté en el centro.',
  },
  {
    id: 'tarta', nm: 'La tarta gigante', pose: 'h', md: ['2v2'],
    br: 'Llevad una tarta enorme entre los dos sin que se caiga.',
    vr: { nm: 'Tarta de gelatina', txt: 'La tarta es de gelatina y se tambalea mucho más.' },
    txt: 'Cada pareja lleva una tarta de cinco pisos, uno a cada lado. Hay que ir al mismo paso: si uno corre más que el otro, la tarta se inclina y se cae un piso. Los charcos de chocolate frenan solo a quien los pisa, los regalos y las pelotas se rodean, y los bastones de caramelo se pasan despacio. Gana la pareja que llegue con más pisos; si hay empate, la que llegue antes.',
    ph: 'Mueve el joystick: arriba para avanzar y a los lados para esquivar entre los dos. Mira la barra de nivel: si la bola se va del centro, uno va demasiado rápido.',
  },
  {
    id: 'bomba', nm: 'Coco bomba', pose: 'h', md: ['todos'],
    br: 'Pasa el coco encendido antes de que explote.',
    vr: { nm: 'Dos cocos', txt: 'Hay dos cocos encendidos a la vez, hasta que solo queden dos jugadores.' },
    txt: 'Cae un coco con la mecha encendida encima de alguien. Quien lo lleva corre un poco más y se lo pasa a otro con solo acercarse; a quien se le pega se queda 1 segundo sin moverse y tiene que esperar 3 para poder pasarlo, así que da tiempo a escapar: el aro de sus pies se va llenando y se pone rojo cuando ya puede. La mecha dura 10 segundos y la cuenta atrás se ve encima del coco. A quien se lo pasan le quedan siempre al menos unos segundos, menos cada vez que cambia de manos. A quien le explota, pierde una vida. Tenéis 2, o 3 si solo jugáis dos. Sin vidas, al agua. Gana quien quede en pie.',
    ph: 'Joystick para moverte y CORRE para dar un acelerón. Tu móvil vibra, se pone rojo y te dice los segundos que quedan cuando llevas el coco.',
  },
  {
    id: 'cocotero', nm: 'Sube el cocotero', pose: 'any', md: ['todos'],
    br: 'Elige 1, 2 o 3 pasos… sin coincidir con nadie.',
    vr: { nm: 'El coco mortal', txt: 'Los números son 1, 3 y 5. Si coincidís, os cae un coco dorado y bajáis 2 pasos.' },
    txt: 'Cada uno trepa por su cocotero. En cada ronda elegís en secreto cuántos pasos subir: 1, 2 o 3. Si nadie más ha elegido lo mismo que tú, subes. Si coincidís dos o más, chocáis y no sube ninguno de esos. Gana quien llegue primero al coco dorado, en el paso 15; si llegáis varios en la misma ronda, os repartís el premio. Son 10 rondas como máximo (la última vale doble): si no llega nadie, gana quien esté más arriba.',
    ph: 'Toca un número antes de que se acabe el tiempo. Que nadie vea tu móvil.',
  },
  {
    id: 'pesca', nm: 'Pesca en el muelle', pose: 'any', md: ['todos', '1v1'],
    br: 'Lanza la caña, coge peces y súbelos sin tocar medusas.',
    vr: { nm: 'Tiburón a la vista', txt: 'De vez en cuando cruza un tiburón casi a ras de agua. Si tienes el anzuelo más abajo que él, te rompe la caña y pierdes los peces. Se avisa antes.' },
    txt: 'Pulsa hacia donde quieras lanzar la caña (en un abanico de 45 grados), mantén para bajar el anzuelo y suelta para subirlo. Se engancha todo lo que toque, hasta 3 cosas, y solo cuenta cuando llega arriba. Los peces azules son grandes y lentos y valen 1 punto; los naranjas, medianos, 2; los dorados, pequeños y rápidos, 3. Las botas apestan y te quitan 1 punto. Si tocas una medusa, te da calambre y lo sueltas todo. Dura 50 segundos. Gana quien más puntos pesque.',
    ph: 'Pulsa hacia donde quieras lanzar y mantén para bajar; mueve el dedo para girar y suelta para subir.',
  },
  {
    id: 'balsa', nm: 'Empujones en la balsa', pose: 'h', md: ['todos', '1v1'],
    br: 'Tira a los demás al agua y no te caigas.',
    vr: { nm: 'Balsa enjabonada', txt: 'La balsa está llena de jabón: todo resbala muchísimo.' },
    txt: 'Estáis en una balsa redonda muy inestable: se inclina hacia donde hay más peso y la cuesta os arrastra al agua, así que toca moverse para equilibrarla. Con EMPUJA te lanzas contra otro y lo mandas lejos. Los trozos de fuera tiemblan un poco antes de romperse, así que cada vez hay menos sitio, y cuando solo queda el centro llegan las olas. Quien cae al agua queda fuera. Gana el último que siga a bordo.',
    ph: 'Joystick para moverte y EMPUJA para lanzarte hacia donde vas. Si la balsa se inclina, corre cuesta arriba.',
  },
  {
    id: 'cangrejo', nm: 'El cangrejo manda', pose: 'any', md: ['todos', '1v1'],
    br: 'Pulsa el color de la pinza que levante.',
    vr: { nm: 'Al revés', txt: 'Hay que pulsar el color contrario al que levanta el cangrejo.' },
    txt: 'Un cangrejo capitán levanta la pinza roja o la azul, y tenéis que pulsar ese color. Hay 2 segundos como mucho, y en cuanto contestáis todos saca la siguiente. Cada vez va más rápido y hace amagos: una pinza sube a medias y tiembla, y luego sale la buena del tirón. Si levanta las dos, no hay que tocar nada. Cada fallo quita una vida. Tenéis 3. Sin vidas, al agua. Gana quien quede en pie.',
    ph: 'Dos botones, rojo y azul. Solo vale la primera pulsación de cada orden: si la pinza tiembla, espera.',
  },
  {
    id: 'coquito', nm: 'Coquito inglés', pose: 'any', md: ['todos', '1v1'],
    br: 'Corre cuando no mire y quédate quieto cuando se gire.',
    vr: { nm: 'Dos tortugas', txt: 'Vigilan dos tortugas y cada una se gira cuando quiere.' },
    txt: 'Hay 30 metros hasta el coco dorado y se avanza 1 metro por cada segundo que mantengáis pulsado. Una tortuga lo vigila y nunca se sabe cuándo se va a girar: puede tardar 1 segundo o 6. Cuando empieza a volverse, unas veces acaba de girarse y otras era un amago, y las dos empiezan igual: tú decides si te paras o te la juegas. De vez en cuando se gira de golpe, sin avisar. Mientras os mira, a quien se mueva lo echa 3 metros atrás. Gana quien antes toque su coco dorado; cuando llega el primero, los demás tienen 9 segundos.',
    ph: 'Un solo botón: mantenlo pulsado para avanzar y suéltalo cuando la tortuga empiece a volverse. Tu móvil vibra igual si es un amago.',
  },
  {
    id: 'voley', nm: 'Vóley coco', pose: 'h', md: ['2v2', '1v1'],
    br: 'Vóley playa: recibe, coloca y remata.',
    vr: { nm: 'Coco caliente', txt: 'El coco está ardiendo: si tarda más de 6 segundos en pasar la red, explota y el punto es para el otro equipo.' },
    txt: 'Partido de vóley playa con un coco y dos botones. GOLPE lo manda al otro campo: cuando el coco está cerca sale un círculo que va de rojo a verde y, si pulsas en verde, sale fuerte y justo hacia donde apunta el joystick; en naranja sale más flojo y en rojo a veces no pasa la red. SALTA sirve para rematar desde arriba y, pegado a la red, para bloquear; con la palanca hacia un lado, te tiras a por el coco. Si el coco choca contigo, sube: lo has salvado y puedes pegarle después. Gana quien llegue antes a 5 puntos.',
    ph: 'Joystick para moverte y apuntar, y dos botones: SALTA (con la palanca, te tiras) y GOLPE, que se pone del color del círculo. Tu móvil vibra cuando está en verde.',
  },
  {
    id: 'globos', nm: 'Guerra de globos de agua', pose: 'h', md: ['1v1'],
    br: 'Asoma, lanza y escóndete antes de que te mojen.',
    vr: { nm: 'Globo gigante', txt: 'Uno de cada tres globos es enorme: te moja aunque caiga cerca y tira el castillo de un golpe.' },
    txt: 'Los dos corréis libremente detrás de tres castillos de arena. Si estás detrás de uno y no apuntas, vas agachado y no te pueden dar; mientras apuntas, o en los huecos, sí. El castillo aguanta tres globazos y luego se rompe durante 7 segundos, así que conviene moverse. Con cuatro globazos estás fuera. Gana quien empape al otro o quien esté más seco a los 80 segundos.',
    ph: 'Mueve la palanca para ir arriba y abajo. Arrastra el dedo en la imagen para apuntar y suelta para lanzar: puedes hacer las dos cosas a la vez. En la pantalla grande también se ve dónde va a caer cada globo, el tuyo y el del rival.',
  },
  {
    id: 'mecha', nm: 'Mecha corta', pose: 'h', md: ['todos', '1v1', '2v2'],
    br: 'Deja cocos con mecha y escóndete en la esquina.',
    vr: { nm: 'A tope', txt: 'Todos empezáis con tres cocos, la explosión larga y la patada.' },
    txt: 'Un patio con rocas fijas y cajas que se rompen. Dejas un coco con la mecha encendida y explota en cruz: rompe cajas, hace saltar a otros cocos y tira a quien pille, también a ti y a tu pareja. En las cajas hay mejoras: un coco más, explosión más larga, más velocidad y la patada, para mandar un coco lejos con solo andar contra él. Aguantas un toque; al segundo estás fuera. A los 35 segundos el patio se empieza a cerrar con rocas que caen: no te quedes debajo. Gana quien quede en pie.',
    ph: 'Joystick para moverte y COCO para dejar uno donde estás. Arriba ves los cocos que te quedan y tus mejoras. Si estás donde va a explotar algo, el móvil vibra y te avisa.',
  },
  {
    id: 'trileros', nm: 'Los trileros', pose: 'any', md: ['todos', '1v1'],
    br: 'No pierdas de vista el vaso del coco.',
    vr: { nm: 'Doble coco', txt: 'Hay dos cocos: el dorado vale 2 puntos y el otro, 1.' },
    txt: 'Un zorro esconde un coco debajo de uno de sus tres vasos y los baraja. Cuando para, cada uno elige un vaso en su móvil: acertar vale 1 punto. Son 8 rondas, y en cada una baraja un poco más deprisa. Desde la tercera, además, el coco salta de un vaso a otro mientras baraja. Gana quien más acierte; si hay empate, quien haya elegido antes.',
    ph: 'Mira la pantalla grande mientras baraja. Cuando pare, toca en tu móvil el vaso de la izquierda, el del centro o el de la derecha: solo puedes elegir una vez.',
  },
  {
    id: 'laberinto', nm: 'El laberinto', pose: 'any', md: ['todos', '1v1'],
    br: 'Encuentra la salida antes que nadie.',
    vr: { nm: 'Madrigueras', txt: 'En los callejones hay madrigueras: entras por una y sales por la otra del mismo color.' },
    txt: 'La pantalla se parte y cada uno tiene su propio laberinto, con el mismo dibujo para todos. Cada vez que toca, el laberinto es nuevo. Hay 2 minutos para encontrar la salida, que está en un borde y se reconoce por el arco del coco dorado. Se gana por orden de llegada. Quien no la encuentra pierde y, si son varios, se reparten los premios que quedan. A los 80 segundos sale una flecha que señala la salida.',
    ph: 'Mueve la palanca y mira tu trozo de la pantalla grande. No quedan huellas: fíjate bien por dónde pasas para no dar vueltas.',
  },
  {
    id: 'camuflados', nm: 'Camuflados', ro: ['el buscador', 'capibara'], pose: 'h', md: ['1vN'],
    br: 'Haz lo mismo que la manada o te descubrirán.',
    vr: { nm: 'De noche', txt: 'Se apaga la luz y solo se ve lo que alumbra la linterna de quien busca.' },
    txt: 'Los que se esconden son capibaras en medio de una manada de capibaras iguales. Cada pocos segundos toda la manada hace lo mismo: salta, da una vuelta, se tumba o se va corriendo a una de las dos charcas. Hay que imitarla enseguida, y tu móvil te avisa segundo y medio antes de lo que viene: a quien se equivoca o llega tarde le sale un «¿?» encima. Ese aviso nunca engaña: solo les sale a los jugadores. Quien busca mueve una lupa y tiene redes sin límite, una cada 2 segundos. Gana quien busca si los pilla a todos antes de que se acabe el tiempo; si queda alguno, ganan los escondidos.',
    ph: 'Si te escondes, tu móvil te enseña cuál eres: muévete con el joystick y pulsa SALTA, GIRA o TÚMBATE cuando lo haga la manada. Si buscas, arrastra la lupa por el prado y pulsa ATRAPA.',
  },
  {
    id: 'tesoro', nm: 'El tesoro enterrado', pose: 'h', md: ['todos', '1v1'],
    br: 'Frío, frío… ¡caliente! Cava antes que los demás.',
    vr: { nm: 'Mapa mentiroso', txt: 'Uno de los tres cofres es una trampa: te aturde y te quita un punto. Cerca de ella, la barra parpadea. Y de vez en cuando sale un cangrejo de la arena: si te pellizca, te quedas 2 segundos aturdido.' },
    txt: 'Hay tres cofres enterrados en la playa y nadie los ve. La barra que llevas encima (y en tu móvil) dice si estás helado, frío, templado, caliente o si quema. Cuando queme, cava. Mira también la barra de los demás: si a alguien le quema, corre a quitárselo. Cada cofre vale 1 punto y, cuando alguien lo saca, se entierra otro en un sitio distinto. Los hoyos se tapan solos a los 3 segundos. Cada 15 segundos sale además un cofre dorado que vale 3: si lo tienes cerca, la marca de tu barra se vuelve dorada. Gana quien tenga más puntos en 1 minuto.',
    ph: 'Joystick para caminar y CAVA para sacar el cofre. La barra sale en tu móvil y encima de tu personaje: vigila también la de los demás.',
  },
  {
    id: 'apisona', nm: 'Coco apisonadora', ro: ['el coco', 'corredor'], pose: 'h', md: ['1vN'],
    br: 'Un coco gigante contra todos: aguantad 1 minuto.',
    vr: { nm: 'El coco se parte', txt: 'A los 18 segundos el coco se parte en dos, y la otra mitad rueda al otro lado como en un espejo.' },
    txt: 'Uno va subido a un coco gigante y tiene que aplastar a los demás. Coge mucha velocidad y va hacia donde apunta su flecha, pero choca con las rocas, que salen en sitios distintos cada vez, y con la valla. Los demás solo pueden correr: esquiva el coco y usa las rocas para frenarlo. Cada uno aguanta dos aplastamientos (tres si corren dos y cuatro si corre uno solo). Si queda alguien en pie al cabo de 1 minuto, ganan los que corren.',
    ph: 'Quien rueda: joystick y TURBO para el acelerón. Los demás: el joystick para correr y esquivar.',
  },
  {
    id: 'vacas', nm: 'Paso de vacas', pose: 'any', md: ['todos', '1v1'],
    br: 'Cruza los caminos sin que te lleve por delante una vaca.',
    vr: { nm: 'Estampida', txt: 'Cada poco se asustan los animales de un camino: patean el suelo, levantan polvo y salen corriendo mucho más deprisa.' },
    txt: 'Hay que cruzar toda la cañada, de hierba en hierba, hasta el arco. Por los caminos pasan vacas, que van despacio, toros, que van deprisa, y avestruces, que pasan como un rayo: antes de que llegue uno se enciende una luz roja en el borde de su camino. Si un animal te da, vuelves a la última hierba que pisaste. En la hierba no hay peligro, pero los setos, las pacas de paja y las piedras cortan el paso. La cámara va con los primeros: si te quedas muy atrás, un globo te recoge y te deja más adelante. Gana quien llegue antes, y cuando llega alguien los demás tienen 15 segundos.',
    ph: 'Cuatro flechas grandes: un toque, un salto. Si dejas una pulsada, sigues saltando.',
  },
  {
    id: 'loros', nm: 'El coro de los loros', pose: 'any', md: ['todos', '1v1'],
    br: 'Repite la canción de colores que cantan los loros.',
    vr: { nm: 'Loros inquietos', txt: 'Al acabar de cantar, los loros cambian de sitio y los colores de tu móvil también: fíjate en el color y no en dónde estaba.' },
    txt: 'Cuatro loros, uno de cada color, cantan una canción. Cuando se callan, hay que repetirla en el móvil con los cuatro colores y en el mismo orden. Cada ronda es la canción de antes con una nota más, y cada vez la cantan más deprisa. Si te equivocas o no terminas a tiempo, te cae un coco en la cabeza y pierdes una vida. Tienes dos vidas: gana quien quede en pie. Si os elimináis a la vez, gana quien haya acertado más notas.',
    ph: 'Cuatro botones grandes: rojo, azul, amarillo y verde. Cada color lleva también su dibujo y su nota.',
  },
  {
    id: 'galeon', nm: 'El galeón y la balsa', ro: ['el pirata', 'náufrago'], pose: 'h', md: ['1vN'],
    br: 'Llevad las tablas a la balsa mientras os llueven cocos.',
    vr: { nm: 'Cocos rodantes', txt: 'Al caer, los cocos no se paran: siguen rodando hacia la balsa y tiran a quien pillen.' },
    txt: 'Una persona dispara cocos desde la cubierta de un galeón y el resto quiere escapar de la cala en una balsa. Al pie del barco hay ocho tablas (siete, si corren dos): para coger una basta con pasar por encima, y luego hay que llevarla a la balsa. Con una tabla encima se corre menos. Cada coco avisa con una sombra roja antes de caer: a quien pilla lo deja aturdido un momento, y si llevaba una tabla, sale volando de vuelta al barco. Mientras ruedas no te dan. Si la balsa tiene todas las tablas antes de 1 minuto, escapan y ganan; si no, gana quien dispara.',
    ph: 'Quien dispara: toca la arena donde quieras que caiga el coco y, si dejas el dedo, sigues disparando. En la arena: joystick para correr y RUEDA para esquivarlos.',
  },
  {
    id: 'ovejas', nm: 'El perro y las ovejas', ro: ['el perro', 'oveja'], pose: 'h', md: ['1vN'],
    br: 'Un perro pastor contra unas ovejas que no quieren ir al corral.',
    vr: { nm: 'Barrizal', txt: 'Ha llovido y hay charcos de barro que frenan mucho a quien los pisa. Las ovejas los pueden saltar; el perro, no.' },
    txt: 'Una persona hace de perro pastor y el resto, de ovejas. A la oveja que toca el perro, al corral. Si solo hay dos ovejas, hay que pillar a cada una dos veces: la primera solo pierde lana. El perro corre un poco más, pero las ovejas pueden saltar las filas de pacas de paja, que él tiene que rodear, y meterse en las matas, donde no se las ve, 4 segundos como mucho. Al ladrar, el perro suelta una onda: a quien pille en el suelo lo deja de piedra un momento y a quien esté en una mata lo hace salir. La onda se esquiva saltando. Gana el perro si las mete a todas antes de 1 minuto; si queda alguna suelta, ganan las ovejas.',
    ph: 'El perro: joystick para correr y LADRA para soltar la onda. Las ovejas: joystick para correr y SALTA para saltar las pacas, la onda y hasta al perro. Para esconderte, entra en una mata y suelta la palanca.',
  },
  {
    id: 'manguera', nm: 'La manguera', ro: ['la manguera', 'antorcha'], pose: 'h', md: ['1vN'],
    br: 'Encended todas las hogueras a la vez mientras os las apagan.',
    vr: { nm: 'Noche de viento', txt: 'Hay rachas de viento que tuercen el chorro de la manguera: quien apunta tiene que corregir.' },
    txt: 'De noche, en el campamento, una persona se sube al depósito de agua con una manguera y el resto quiere que ardan a la vez las cuatro hogueras (tres, si son dos). Para encender una, ponte al lado con la antorcha encendida; si además soplas, prende mucho antes, y si ya arde y la están mojando, soplar la aviva. El agua apaga las hogueras y también a quien pilla: lo tira al suelo y le apaga la antorcha, que se vuelve a encender en los braseros de los lados o en una hoguera que arda. El agua del depósito se gasta y, si se acaba, hay que esperar a que se llene un poco. Si arden todas antes de 1 minuto, ganan las antorchas; si no, gana la manguera.',
    ph: 'La manguera: deja el dedo puesto en tu móvil para que salga agua y muévelo para apuntar. Las antorchas: joystick para correr y SOPLA, muchas veces seguidas, para que el fuego prenda.',
  },
  {
    id: 'gancho', nm: 'La máquina del gancho', ro: ['el gancho', 'peluche'], pose: 'h', md: ['1vN'],
    br: 'Haceos pasar por peluches para que no os pesque el gancho.',
    vr: { nm: 'Peluches a pilas', txt: 'Algunos peluches de verdad también se mueven, así que no te fíes de todo lo que corre.' },
    txt: 'Una persona maneja el gancho de una máquina de peluches y el resto está dentro. De cada animal hay varios peluches iguales: sin moverte no hay quien te distinga, pero si el gancho baja encima de ti hay que correr, y entonces se nota quién eres. A quien pesca el gancho lo lleva al agujero de los premios; por el camino, pataleando deprisa, a lo mejor se suelta. Cada poco se va la luz y los peluches cambian de sitio: aprovecha para cambiarte tú también. Gana el gancho si pesca a todo el mundo antes de 1 minuto; si queda alguien dentro, ganan los peluches.',
    ph: 'El gancho: joystick para moverlo y BAJA para soltarlo. Los peluches: joystick para correr (en tu móvil una flecha señala cuál eres) y PATALEA, muchas veces, si te pesca.',
  },
  {
    id: 'topo', nm: 'El topo del barco', ro: ['el topo', 'tripulante'], pose: 'h', md: ['1vN'],
    br: 'Alguien estropea el barco a escondidas. Reparad y descubrid quién es.',
    // sec: el papel es secreto (solo se ve en el móvil de cada cual, dejando pulsado un botón); primero lo que lee el topo y luego los demás
    sec: [['Eres el topo', 'Repara como los demás: tus tablas se rompen solas a los pocos segundos. Hunde el barco o que nadie sepa que eres tú.'], ['Eres de la tripulación', 'Repara las grietas y fíjate en quién pone las tablas que se rompen: al final hay que votar quién es el topo.']],
    vr: { nm: 'Tablas podridas', txt: 'También se rompen muchas tablas bien puestas, así que no te fíes de nadie.' },
    txt: 'La bodega de un barco hace agua y todo el mundo repara con el mismo botón, pero una persona es el topo: sus tablas aguantan unos segundos y se rompen. Nadie sabe quién es: cada cual ve su papel en su móvil, dejando pulsado un botón. Si el agua llena la bodega, gana el topo. Si el barco aguanta 45 segundos, votáis en el móvil quién creéis que es. La tripulación gana si el topo es quien más votos se lleva; si hay empate, o acusáis a otra persona, gana el topo. Ojo: de vez en cuando también se rompe una tabla buena.',
    ph: 'Joystick para correr y REPARA, varias veces, al lado de una grieta. Al final, toca a quien creas que es el topo.',
  },
  {
    id: 'toro', nm: 'El toro mecánico', ro: ['el toro', 'jinete'], pose: 'h', md: ['1vN'],
    br: 'Aguantad encima del toro mientras alguien lo gira, lo frena y lo hace saltar.',
    vr: { nm: 'Toro desbocado', txt: 'De vez en cuando el toro se vuelve loco unos segundos y nadie lo maneja.' },
    txt: 'Una persona maneja el toro mecánico desde la cabina y el resto se sube encima. Cuando el toro gira, te tira hacia fuera: inclínate hacia el lado al que gira para no caerte. Cuando salta, agárrate: dejar pulsado AGARRA te sujeta, pero cansa enseguida. Cada persona tiene 2 vidas (3, si solo montan dos): con cada caída se pierde una y se vuelve a subir. Si al cabo de 1 minuto queda alguien encima, gana quien monta; si no, gana el toro.',
    ph: 'El toro: joystick a los lados para girar, SALTA y FRENA. Quien monta: joystick a los lados para inclinarse y AGARRA, sin soltarlo, cuando vaya a saltar.',
  },
  {
    id: 'via', nm: 'La vía loca', ro: ['las vías', 'casco'], pose: 'h', md: ['1vN'],
    br: 'Coged gemas en la mina sin que os pille ninguna vagoneta.',
    vr: { nm: 'Doble sentido', txt: 'Las vagonetas salen por los dos lados de la mina.' },
    txt: 'En la mina hay cuatro vías con cambios de aguja. Una persona manda las vagonetas y decide por dónde va cada una tocando los cambios, también cuando ya están en marcha. El resto corre por las vías y recoge las gemas que van saliendo: las normales valen 1 y las doradas, 3. Si te pilla una vagoneta, sales volando y se pierden 2 gemas. Si el resto llena la carretilla de gemas antes de 1 minuto, gana; si no, gana quien lleva las vías.',
    ph: 'Las vías: en tu móvil ves la mina; toca un túnel para mandar una vagoneta y un cambio para girarlo. Los cascos: joystick para correr y SALTA para pasar por encima de las vagonetas.',
  },
  {
    id: 'cambio', nm: '¿Qué ha cambiado?', ro: ['el apagón', 'linterna'], pose: 'any', md: ['1vN'],
    br: 'Se va la luz, alguien cambia tres cosas y hay que señalar cuáles.',
    vr: { nm: 'Visto y no visto', txt: 'Hay la mitad de tiempo para mirar la habitación antes del apagón.' },
    txt: 'Mirad bien la habitación, porque a los pocos segundos se va la luz. A oscuras, una persona cambia tres cosas: el color, el tamaño, el sitio… Cuando vuelve la luz, el resto señala en su móvil lo que cree que ha cambiado. Cada persona tiene una marca (dos, si solo buscan dos), así que habladlo y no señaléis lo mismo. Se juega en dos habitaciones, con seis cambios en total. Si el resto encuentra cuatro, gana; si no, gana el apagón.',
    ph: 'El apagón: en tu móvil ves la habitación a oscuras; toca tres cosas para cambiarlas. Las linternas: toca en tu móvil el dibujo de lo que ha cambiado. Puedes corregir hasta que se acabe el tiempo.',
  },
  {
    id: 'orquesta', nm: 'La orquesta de la selva', ro: ['la batuta', 'instrumento'], pose: 'h', md: ['1vN'],
    br: 'Tocad justo cuando baja la batuta, aunque acelere o frene.',
    vr: { nm: 'Golpes mudos', txt: 'Cuando la batuta se pone roja, en ese golpe no hay que tocar.' },
    txt: 'Una persona dirige la orquesta y el resto toca. Cada vez que la batuta llega abajo hay que tocar a la vez. Quien dirige puede acelerar, frenar y hacer un amago, que es parar la batuta a medio camino. Si tocas a destiempo o te saltas un golpe, pierdes una vida; tienes 5 (6 si solo tocan dos). Si al cabo de 1 minuto sigue tocando alguien, gana la orquesta; si no, gana la batuta.',
    ph: 'La batuta: joystick arriba para acelerar, abajo para frenar, y AMAGO para engañar. La orquesta: pulsa TOCA justo cuando la batuta llegue abajo.',
  },
  {
    id: 'muro', nm: 'El muro de la selva', pose: 'h', md: ['todos', '1v1'],
    br: 'Métete en un hueco antes de que el muro te tire al agua.',
    vr: { nm: 'Muros bailones', txt: 'Los muros se mueven de lado a lado mientras se acercan: el hueco nunca está quieto.' },
    txt: 'Por la pasarela vienen muros de troncos y solo se pasa por sus huecos. Los verdes son puertas: basta con estar delante. Los amarillos son tramos bajos: hay que saltarlos. En los huecos estrechos solo cabe un animal, así que habrá empujones. Si te pilla el muro, te va llevando hacia el borde, pero todavía puedes correr de lado hasta el hueco y salvarte. Cada vez vienen más deprisa y con menos sitio. Tienes dos vidas: gana quien aguante más.',
    ph: 'Joystick para correr y SALTA para los huecos amarillos. Tu móvil vibra cuando te empuja el muro.',
  },
  {
    id: 'contar', nm: 'El desfile', pose: 'any', md: ['todos', '1v1'],
    br: 'Pasa un desfile de bichos: ¿cuántos cangrejos había?',
    vr: { nm: 'Pregunta sorpresa', txt: 'No sabes qué bicho tendrás que contar hasta que acaba el desfile: fíjate en todos.' },
    txt: 'Por el paseo pasa un desfile de bichos y hay que contar los cangrejos, también los pequeños y los que van subidos en otros. Cuando acaba, cada persona dice en secreto en su móvil cuántos había, y luego salen los cangrejos y se cuentan de uno en uno. Clavarlo vale 3 puntos y fallar por uno, 1 punto. Son 4 rondas: cada vez pasan más bichos y más deprisa, en la tercera se cuelan langostas, que no cuentan, y en la cuarta el desfile va en los dos sentidos. Si hay empate, gana quien menos se haya equivocado en total.',
    ph: 'Mira la pantalla grande mientras pasa el desfile. Luego sube o baja el número en tu móvil y pulsa LISTO. Si se acaba el tiempo, vale el número que tengas puesto.',
  },
  {
    id: 'farol', nm: 'Farol', pose: 'any', md: ['todos', '1v1'],
    br: 'Di cuántos cocos tienes… o miente sin que te pillen.',
    vr: { nm: 'Coco podrido', txt: 'Hay cartas sin ningún coco, y con ellas toca mentir a la fuerza.' },
    txt: 'Cada persona ve en su móvil una carta secreta con 1, 2 o 3 cocos y dice cuántos tiene: puede decir la verdad o echarse un farol. Luego se juzga a cada una por turnos y el resto decide si se lo cree. Por cada persona que te crea te llevas los cocos que has dicho. Si es un farol, quien te pille se lleva esos cocos. Si era verdad, los cobras igual y quien te haya creído gana 1. Gana quien más cocos tenga al final.',
    ph: 'Mira tu carta en el móvil sin que la vea nadie y toca cuántos cocos dices que tienes. Cuando hable otra persona, pulsa ME LO CREO o ¡ES UN FAROL!',
  },
  {
    id: 'futbolin', nm: 'El futbolín', pose: 'h', md: ['2v2'],
    br: 'Una persona lleva la defensa y la otra el ataque.',
    vr: { nm: 'Dos cocos', txt: 'Hay dos cocos en la mesa a la vez y gana quien llegue antes a 7 goles.' },
    txt: 'Un futbolín por parejas con un coco de pelota. Una persona lleva la defensa, con el portero y los dos defensas, y la otra el ataque, con los medios y los delanteros. Las barras se deslizan arriba y abajo, y al chutar los muñecos dan la vuelta. Si le das con el centro del pie el coco sale recto, y si le das con el borde sale en diagonal. Gana la pareja que llegue antes a 5 goles. Si se acaba el tiempo con empate, hay gol de oro.',
    ph: 'Desliza el dedo arriba y abajo para mover tus dos barras y pulsa CHUTA cuando el coco esté a tus pies.',
  },
  {
    id: 'caja', nm: 'La caja fuerte', pose: 'any', md: ['2v2'],
    br: 'Una persona ve la clave y la otra tiene los botones.',
    vr: { nm: 'Teclado loco', txt: 'Los botones cambian de sitio con cada acierto.' },
    txt: 'Cada pareja tiene una caja fuerte. Una persona ve la clave en su móvil, que es una fila de símbolos, y la otra tiene los botones: hay que contarse los símbolos de viva voz y pulsarlos en orden. Si se falla uno, la clave empieza otra vez. En cada caja se cambian los papeles y los símbolos se parecen más. Gana la pareja que abra antes tres cajas.',
    ph: 'Si ves la clave, cuéntale los símbolos en voz alta a tu pareja. Si tienes los botones, púlsalos en el orden que te diga. No vale enseñarse el móvil.',
  },
  {
    id: 'carro', nm: 'El carro de cocos', pose: 'h', md: ['2v2'],
    br: 'Una persona conduce, la otra dispara y a mitad os cambiáis.',
    vr: { nm: 'Cocos saltarines', txt: 'Los disparos rebotan en el suelo, en las rocas y en la valla.' },
    txt: 'Cada pareja va en un carro con un cañón de bambú. Una persona conduce y la otra apunta y dispara. Los cocos se cargan pasando por encima, y en el carro caben 6. Darle al otro carro vale 2 puntos, lo hace dar vueltas y le tira cocos al suelo; reventar una piñata vale 1. A mitad de la partida os cambiáis el sitio. Gana la pareja que sume más puntos.',
    ph: 'Si conduces, joystick para llevar el carro y TURBO para acelerar. Si disparas, joystick para apuntar y FUEGO. Tus cocos salen arriba.',
  },
  {
    id: 'munecos', nm: 'Muñecos gigantes', pose: 'h', md: ['2v2'],
    br: 'Una persona mueve las piernas y la otra los brazos. ¡Fuera del ring!',
    vr: { nm: 'Ring de gelatina', txt: 'El suelo resbala: cuesta frenar y los empujones llegan más lejos.' },
    txt: 'Cada pareja lleva por dentro un muñeco gigante. Una persona mueve las piernas: anda por el ring y puede plantar los pies para aguantar los empujones. La otra mueve los brazos: apunta y empuja. Echad al otro muñeco del ring para ganar el asalto. Si el asalto se alarga, el borde del ring se hunde. En cada asalto os cambiáis. Gana la pareja que gane antes tres asaltos.',
    ph: 'Las piernas: joystick para andar y PLANTA, sin soltarlo, para aguantar. Los brazos: joystick para apuntar y EMPUJA.',
  },
  {
    id: 'zumos', nm: 'El bar de zumos', pose: 'any', md: ['2v2'],
    br: 'Cada persona tiene dos frutas. Echadlas en el orden de la receta.',
    vr: { nm: 'Receta de memoria', txt: 'La receta se ve unos segundos y desaparece.' },
    txt: 'Cada pareja tiene una batidora y una receta en la pizarra. Tú tienes dos frutas en tu móvil y tu pareja, las otras dos: echadlas una a una en el orden de la receta. Si alguien se equivoca, la batidora salpica y el zumo empieza otra vez. Con cada zumo se cambian las frutas, y las recetas son cada vez más largas. Gana la pareja que sirva más zumos en 1 minuto.',
    ph: 'Tienes dos botones, uno por fruta. Mira la pizarra y pulsa cuando le toque a una de las tuyas.',
  },
  {
    id: 'submarino', nm: 'El submarino a ciegas', pose: 'any', md: ['2v2'],
    br: 'Una persona ve las rocas y la otra lleva el timón sin ver nada.',
    vr: { nm: 'Corrientes', txt: 'Las corrientes empujan el submarino hacia un lado.' },
    txt: 'Cada pareja va en un submarino por una cueva a oscuras. Una persona ve las rocas en el sonar de su móvil y la otra lleva el timón sin ver nada: hay que decirle de viva voz hacia dónde ir. Cada barrera de rocas tiene un hueco. Pasar por él vale 1 punto y coger la perla, 1 más. Si chocáis, no hay puntos y el submarino se tambalea. A mitad de camino os cambiáis. Gana la pareja que sume más puntos.',
    ph: 'Si ves el sonar, dile a tu pareja «izquierda», «derecha» o «recto». Si llevas el timón, joystick a los lados. No vale enseñarse el móvil.',
  },
  {
    id: 'vuelo', nm: 'El globo a medias', pose: 'h', md: ['2v2'],
    br: 'Una persona sube y baja el globo y la otra lo lleva a los lados.',
    vr: { nm: 'Día de viento', txt: 'Las rachas de viento empujan los globos hacia un lado.' },
    txt: 'Cada pareja va en un globo. Una persona maneja el fuego: si lo deja pulsado, el globo sube, y si lo suelta, baja. La otra maneja la hélice, que lo lleva a los lados. Pasad por los aros: los normales valen 1 punto y los dorados, 3. Si chocáis con una gaviota, el globo da vueltas y pierde altura. A mitad os cambiáis. Gana la pareja que sume más puntos.',
    ph: 'Si llevas el fuego, deja pulsado FUEGO para subir y suéltalo para bajar. Si llevas la hélice, joystick a los lados.',
  },
  // ---------- Los del cangrejo gigante: todos juntos contra él. No salen en la ruleta: solo cuando él aparece en la isla ----------
  {
    id: 'boca', nm: 'Cocos a la boca', pose: 'h', md: ['jefe'],
    br: 'Tiradle cocos al cangrejo cuando abra la boca.',
    txt: 'El cangrejo gigante sale del mar delante de la playa. Coged cocos de la arena y tirádselos cuando abra la boca: si la tiene cerrada, rebotan. Si le entran varios casi a la vez se atraganta, y mientras le dura cada coco le hace el doble. Cuidado con sus pinzas, que caen donde está la sombra. Si se queda sin vida antes de que acabe el tiempo, lo habéis vencido.',
    ph: 'Joystick para moverte. Coge un coco pasando por encima, ponte delante de su boca y pulsa TIRA cuando la abra. Huye de las sombras: son sus pinzas.',
  },
  {
    id: 'cuerda', nm: 'Suelta el cofre', pose: 'any', md: ['jefe'],
    br: 'Tirad a la vez de la cuerda para que no se lleve el cofre.',
    txt: 'El cangrejo gigante se quiere llevar el cofre al mar y lo tenéis atado con una cuerda. Hay que pulsar ¡TIRA! al ritmo del tambor, justo cuando se cierra el aro: cuanto más a la vez tiréis, más fuerte es el tirón. Si el aro es rosa, él pega un estirón y hay que dejar el botón pulsado hasta que pase. Si el cofre llega a la arena antes de que acabe el tiempo, lo habéis vencido; si no, se lo lleva.',
    ph: 'Pulsa ¡TIRA! cuando se cierra el aro, al ritmo del tambor. Si el aro es rosa, deja el botón pulsado hasta que pase.',
  },
  {
    id: 'caparazon', nm: 'Sobre el caparazón', pose: 'h', md: ['jefe'],
    br: 'Pisad a la vez los puntos que se encienden en su caparazón.',
    txt: 'Estáis encima del cangrejo gigante. En su caparazón se encienden tantos puntos como personas jugáis, y hay que pisarlos todos a la vez para que le duela. A mitad de la pelea cada punto lleva un nombre, y solo vale si lo pisa esa persona. Sus pinzas barren el caparazón: hay que saltar cuando pasan. Si se queda sin vida antes de que acabe el tiempo, lo habéis vencido.',
    ph: 'Joystick para correr hasta un punto encendido y quedarte encima; si llevan nombre, busca el tuyo. SALTA para que la pinza te pase por debajo.',
  },
];
/** Los minijuegos del cangrejo gigante. */
export const DEL_JEFE = MINIGAMES.filter((m) => m.md.includes('jefe')).map((m) => m.id);
// Premios de los minijuegos para todos (el resto los da la banca; en los retos se pasan monedas entre los dos).
export const FFA_PRIZES = { 4: [10, 6, 3, 0], 3: [10, 5, 0], 2: [10, 2] };
export const TEAM_PRIZE = 8, SOLO_PRIZE = 10, TRIO_PRIZE = 4;
// Cómo se llama cada modo según cuántos juegan: siendo tres, el de «uno contra todos» es un 1 contra 2
export const modoNm = (m, n = 4) => (m === 'todos' ? 'Todos' : m === 'jefe' ? 'Contra el cangrejo' : m === '2v2' ? '2 contra 2' : m === '1vN' ? (n === 3 ? '1 contra 2' : '1 contra 3') : '1 contra 1');
/** ¿Se puede jugar en ese modo siendo n? El 1 contra 1, con tres o cuatro, solo sale en los Retos. */
export const modoCabe = (m, n) => (m === '1v1' || m === 'jefe' ? true : m === '2v2' ? n > 3 : n > 2);
/** ¿Puede tocar este minijuego en la Fiesta siendo n? */
export const cabe = (g, n) => g.md.some((m) => (m === 'jefe' ? false : m === '1v1' ? n < 3 : modoCabe(m, n)));
export const MODE_NM = { todos: 'Todos contra todos', '2v2': '2 contra 2', '1vN': 'Uno contra todos', reto: 'Reto', jefe: 'Todos contra el cangrejo' };
// Lo que hay en cada atajo, para avisar al elegir camino.
const RISK = { muelle: 'hay tiburones', lago: 'hay arenas movedizas', valle: 'hay desprendimientos' };

export const SQ = {
  S: { nm: 'Salida', col: '#ffffff', txt: `Cada vez que pasas por aquí ganas ${PASS_BONUS} monedas.` },
  L: { nm: 'Trébol', col: '#a6dc3c', txt: `Te da suerte: ganas ${TREBOL[0]} monedas. De noche, ${TREBOL[1]}.` },
  G: { nm: 'Bolsa de monedas', col: '#ffc531', txt: 'Ganas 6 monedas.' },
  N: { nm: 'Tranquila', col: '#c3c8d6', txt: 'No pasa nada.' },
  P: { nm: 'Cactus', col: '#f4b183', txt: 'Te pinchas: pierdes 4 monedas. A veces, una gaviota te quita una carta.' },
  J: { nm: 'Tiburón', col: '#3d5a80', txt: 'Un tiburón te muerde: pierdes 8 monedas.' },
  Q: { nm: 'Arenas movedizas', col: '#c99a4b', txt: 'Retrocedes 4 casillas y pierdes 3 monedas.' },
  E: { nm: 'Desprendimiento', col: '#8d6e63', txt: 'Te caen piedras encima: pierdes 10 monedas.' },
  C: { nm: 'Caos', col: '#9b5cff', txt: 'Un evento sorpresa para todos.' },
  R: { nm: 'Reto', col: '#ff8a1f', txt: 'Retas a un rival a un minijuego 1 contra 1 apostando monedas.' },
  H: { nm: 'Duelo de dados', col: '#ff9ad0', txt: `Eliges rival y tiráis un dado: el número más alto se lleva ${DUELO} monedas.` },
  F: { nm: 'Catapulta', col: '#11a28f', txt: 'Te lanza por los aires a otra parte de la isla, casi siempre hacia delante.' },
  I: { nm: 'Loro vendedor', col: '#7af0c2', txt: 'Te vende un objeto sorpresa a mitad de precio.' },
  O: { nm: 'Botín', col: '#ffe14d', txt: `Te llevas todas las monedas del Botín (como mucho ${POT_MAX}). Lo llenan las pérdidas y los robos.` },
  A: { nm: 'Turbo', col: '#2fcf76', txt: 'Avanzas 3 casillas.' },
  B: { nm: 'Resbalón', col: '#d6457a', txt: 'Retrocedes 3 casillas y se te caen 2 monedas.' },
  T: { nm: 'Tienda', col: '#ffd84a', txt: 'Compras objetos con monedas.' },
  W: { nm: 'Ola', col: '#22c2e0', txt: 'Una ola te arrastra 2 casillas hacia delante, o hacia atrás llevándose 2 monedas.' },
  K: { nm: 'Ardilla ladrona', col: '#b8652a', txt: 'Le roba un objeto a quien va primero y te lo da. De noche, le roba dos.' },
  Y: { nm: 'Géiser', col: '#8fe6ff', txt: 'Te lanza 4 casillas hacia delante.' },
  V: { nm: 'Charco de lava', col: '#ff5a1f', txt: 'Te hundes, pierdes 6 monedas y sales de un salto a la casilla de delante, sin hacer lo que diga.' },
  U: { nm: 'Remolino', col: '#1c6fd0', txt: 'Solo con la marea alta: se traga 4 monedas y te escupe 2 casillas más atrás.' },
  M: { nm: 'Marea', col: '#2f8fe0', txt: 'Ha subido la marea y la tapa el agua: pierdes 3 monedas.' },
  D: { nm: 'Tobogán', col: '#8a7dff', txt: 'Bajas 5 casillas de golpe.' },
  X: { nm: 'Cruce', col: '#ffffff', txt: 'Al salir eliges entre dos caminos.' },
  Z: { nm: 'Cima del volcán', col: '#ffffff', txt: `Al salir puedes coger la tirolina hasta la salida por ${ZIP_COST} monedas.` },
  c: { nm: 'Cangrejo gigante', col: '#ff6a4a', txt: 'Quien cae aquí lo despierta y jugáis todos contra él. Sale dos veces por partida como mucho; después, la casilla se apaga.' },
};

// ---------- Utilidades ----------
// Tipo de una casilla en esta partida: el Botín tiene su sitio y los eventos de la isla tapan casillas unas rondas.
const BASE_O = TILES.findIndex((s) => s.t === 'O');
export function tileT(st, i) {
  if (st && st.kr && st.kr.p.includes(i)) return st.kr.n < VECES ? 'c' : 'N';
  const t = BOARD[i] ? sismo(st)?.get(i) || BOARD[i].t : 'N';
  if (st && st.pot && i === st.pot.pos) return 'O';
  if (st && st.ev && st.ev.a && st.ev.a.includes(i)) return st.ev.k === 'volcan' ? 'V' : 'M';
  return t === 'O' ? 'N' : t;
}
// Terremoto: las casillas que no tienen nada construido cambian de sitio, y así se quedan. El reparto sale de un número (st.sm), igual en todas las pantallas:
// cada casilla especial de las elegidas se cambia por un trébol o una tranquila de otro sitio
const MUEVE = 'LNGRCAPBHIKF', SISMO_N = 34;
let SIS = { k: '', m: null };
export function sismo(st) {
  if (!st || !st.sm) return null;
  const k = st.sm + '|' + st.pot?.pos + '|' + st.kr?.p;
  if (SIS.k === k) return SIS.m;
  let s = Math.abs(Number(st.sm) | 0) % 2147483646 + 1;
  const mezcla = (a) => { for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const l = BOARD.filter((q) => q.tide === undefined && q.id !== st.pot?.pos && !st.kr?.p.includes(q.id) && MUEVE.includes(q.t)).map((q) => q.id), llana = (i) => 'LN'.includes(BOARD[i].t), m = new Map();
  const van = mezcla(l.filter((i) => !llana(i))).slice(0, SISMO_N), sitios = mezcla(l.filter(llana));
  van.forEach((i, n) => { const j = sitios[n]; if (j !== undefined) { m.set(i, BOARD[j].t); m.set(j, BOARD[i].t); } });
  SIS = { k, m };
  return m;
}
// Niebla: no se ve qué hay en una casilla hasta que hay alguien encima (lo que tiene algo construido, los cruces, el Botín y la Salida se ven siempre)
const OCULTA = 'LNGRCAPBWKHFIDJQE';
export const tapada = (st, i, t = tileT(st, i)) => !!st && !!st.ev && st.ev.k === 'niebla' && OCULTA.includes(t) && !st.pl.some((p) => p.pos === i);
/** El dibujo que toca en cada casilla: su letra o, según el momento, trébol de noche (l) o tapada por la niebla (h). */
export function dibT(st, i) { const t = tileT(st, i); return tapada(st, i, t) ? 'h' : t === 'L' && st && st.no ? 'l' : t; }
// El Botín va justo a mitad de camino de la vuelta: entre el final de la ruta del lago y el principio del camino del valle,
// donde pasa todo el mundo vaya por donde vaya. Cambia un poco de sitio en cada partida.
export function potSpot() {
  const lago = BRANCHES.find((b) => b.id === 'lago'), valle = BRANCHES.find((b) => b.id === 'valle');
  const ids = TILES.map((_, i) => i).filter((i) => i < MAIN_N && i > lago.iz && i < valle.ia && 'LNG'.includes(TILES[i].t));
  return ids.length ? ids[Math.floor(Math.random() * ids.length)] : Math.max(0, BASE_O);
}
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rnd(arr.length)];
// ---------- El cangrejo gigante ----------
// Tres casillas lo despiertan: pasada la playa, a mitad de camino y en el fondo del mar, siempre por donde pasa todo el mundo. Cambian un poco en cada partida.
// Sale dos veces como mucho (kr.n las cuenta) y, si con la partida al 60 % no ha salido ninguna, aparece él solo
export const VECES = 2, SOLO_SALE = 0.6;
const GUARIDAS = [[26, 28], [56, 65], [112, 133]];
export const guaridas = (pot = -9) => GUARIDAS.map(([a, b]) => pick(BOARD.map((q) => q.id).filter((i) => i >= a && i <= b && 'LN'.includes(BOARD[i].t) && Math.abs(i - pot) > 1)));
/** Cuánto se lleva jugado, de 0 a 1. */
export const jugado = (st) => (st.goal.k === 'rd' ? (st.rd - 1 + st.cur / st.pl.length) / st.goal.v : st.goal.k === 'vu' ? Math.max(...st.pl.map((p) => dupla(st, p).reduce((a, q) => a + (q.vu || 0) + 1 - falta(q.pos) / falta(0), 0))) / st.goal.v : ranking(st)[0].mo / st.goal.v);
// ¿Le toca salir solo? No justo después de otro minijuego (ya), salvo que se esté acabando la partida
function saleSolo(st, ya = false) {
  if (!st.kr || st.kr.n || !st.kr.p.length || st.tr || st.pl.length < 2) return false;
  const k = jugado(st);
  return k >= SOLO_SALE && (ya || k >= 0.75 || (st.tn?.n || 0) > (st.mgT ?? -1));
}
function invoca(st, p = null, src = 'turno') {
  st.kr = { ...st.kr, n: st.kr.n + 1 };
  st.ctx = { ...st.ctx, mode: 'jefe', fs: { solo: null, src } };
  delete st.ctx.rival;
  say(st, '¡El cangrejo gigante!', p ? `${p.nm} lo ha despertado. ¡Todos contra él! Si lo vencéis, ${JEFE[0]} monedas para cada persona y ${JEFE[1]} más para quien más ayude.` : `Sale del mar con ganas de pelea. ¡Todos contra él! Si lo vencéis, ${JEFE[0]} monedas para cada persona y ${JEFE[1]} más para quien más ayude.`, 'mgintro', T.jefe, p?.id || null, 1);
  st.msg.k = 'isle'; st.msg.e = 'kr'; if (p) st.msg.i = p.pos;
  pio(st, 'jefe');
}
export const byId = (st, id) => st.pl.find((p) => p.id === id);
export const curPlayer = (st) => byId(st, st.ord[st.cur]);
const others = (st, id) => st.pl.filter((p) => p.id !== id);
// Las tres maneras de emparejar a cuatro: la primera persona de la lista, con la segunda, con la tercera o con la cuarta
const TRES = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]];
/** Las parejas de una lista de cuatro, o null. k: cuál de las tres; si no se dice, dos personas van juntas contra los dos bots. */
export function parejas(pl, k = -1) {
  if (pl.length !== 4) return null;
  const h = pl.flatMap((p, i) => (p.ty === 'bot' ? [] : [i])), junta = ([a, b, c, d]) => (h[0] === a && h[1] === b) || (h[0] === c && h[1] === d);
  const t = TRES[k] || (h.length === 2 && TRES.find(junta)) || TRES[0];
  return [[pl[t[0]].id, pl[t[1]].id], [pl[t[2]].id, pl[t[3]].id]];
}
/** Jugando por equipos: en cuál va (0 o 1), y quién es su pareja. */
export const equipoDe = (st, id) => (st?.eq ? st.eq.findIndex((t) => t.includes(id)) : -1);
export const pareja = (st, id) => st?.eq?.find((t) => t.includes(id))?.find((x) => x !== id) || null;
const rivales = (st, id) => { const q = pareja(st, id); return st.pl.filter((p) => p.id !== id && p.id !== q); };
const ajena = (st, t, p) => t.by !== p.id && t.by !== pareja(st, p.id);   // una trampa de otro (la de tu pareja no te pilla)
/** Los nombres de quien gana o de quien va delante: el suyo o, por equipos, los de la pareja. */
export const nmEq = (st, p) => { const q = byId(st, pareja(st, p.id)); return q ? `${p.nm} y ${q.nm}` : p.nm; };
/** ¿Ha ganado la partida? Por equipos, ganan los dos. */
export const haGanado = (st, id) => st.win === id || (!!st.win && pareja(st, st.win) === id);
const ranking = (st) => [...st.pl].sort((a, b) => b.mo - a.mo);
// Casillas que faltan hasta la Salida por el camino más corto. En la Salida, la vuelta entera
let FALTA = null;
export function falta(i) {
  if (!FALTA) {
    FALTA = BOARD.map(() => 1e3); const de = BOARD.map(() => []); BOARD.forEach((q, k) => q.nx.forEach((n) => de[n]?.push(k)));
    let c = [0]; for (let d = 1; c.length; d++) { const s = []; for (const n of c) for (const k of de[n]) if (FALTA[k] > d) { FALTA[k] = d; s.push(k); } c = s; }
  }
  return FALTA[i] ?? 1e3;
}
// Lo que cuenta para ir primero: las monedas o, jugando por vueltas, las vueltas hechas y lo que falta para la siguiente
// Por equipos cuentan las dos personas: la bolsa es común (las dos llevan lo mismo) y las vueltas se suman
const dupla = (st, p) => { const q = pareja(st, p.id); return q ? [p, byId(st, q)] : [p]; };
export const valor = (st, p) => (st.goal?.k === 'vu' ? dupla(st, p).reduce((a, q) => a + (Number(q.vu) || 0) * 1000 - falta(Number(q.pos) || 0), 0) : Number(p.mo) || 0);
/** Vueltas hechas: las suyas o, por equipos, las de la pareja. */
export const dadas = (st, p) => dupla(st, p).reduce((a, q) => a + (Number(q.vu) || 0), 0);
export const clasif = (st) => [...st.pl].sort((a, b) => valor(st, b) - valor(st, a) || equipoDe(st, a.id) - equipoDe(st, b.id));
export const puesto = (st, p) => 1 + (st.eq ? st.eq.filter((t) => valor(st, byId(st, t[0])) > valor(st, p)).length : st.pl.filter((q) => q && valor(st, q) > valor(st, p)).length);
const mon = (n) => (n === 1 ? '1 moneda' : `${n} monedas`), pts = (n) => (n === 1 ? '1 punto' : `${n} puntos`);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`);
export const goalText = (g) => (g.k === 'tg' ? `Meta: ${g.v} monedas` : `${g.v} rondas`);
/** ¿Es un torneo de minijuegos, sin tablero? */
export const esTorneo = (st) => st?.goal?.k === 'to';
// Por equipos, cada pareja tiene una sola bolsa. Lo que gana o pierde cualquiera se apunta a quien le pasa y aquí se le iguala a la otra persona (em: lo que había en cada bolsa)
function bolsa(st) {
  if (!st.eq || !st.em) return;
  st.eq.forEach((ids, t) => {
    const l = ids.map((id) => byId(st, id)).filter(Boolean), v = Math.max(0, st.em[t] + l.reduce((a, p) => a + p.mo - st.em[t], 0));
    for (const p of l) p.mo = v;
    st.em[t] = v;
  });
}

function gain(p, n) { p.mo = Math.max(0, p.mo + n); }
// Lo que hace cada persona en la partida, para las misiones de su cuenta (misiones.js). Cada móvil lee lo suyo al acabar la ronda.
// Los bots no cuentan y en el entrenamiento tampoco.
function cu(st, id, k, n = 1) {
  const p = st.tr || !(n > 0) ? null : byId(st, id);
  if (!p || (p.ty === 'bot' && !st.cuBot)) return;
  if (!st.cu || typeof st.cu !== 'object') st.cu = {};
  const c = st.cu[id] || (st.cu[id] = {});
  c[k] = (c[k] || 0) + n;
}
// Datos de cada jugador para los premios finales: pu puñetazos, st pisotones, rb monedas quitadas con Robo y Trampa,
// tl casillas recorridas, bd monedas perdidas en casillas malas, re Retos ganados, do dobles, mg minijuegos ganados, gs monedas gastadas en tiendas y se misiones cumplidas.
function stat(st, id) {
  if (!st.stats || typeof st.stats !== 'object') st.stats = {};
  return st.stats[id] || (st.stats[id] = { pu: 0, st: 0, rb: 0, tl: 0, bd: 0 });
}
const anota = (st, id, k, n = 1) => { const s = stat(st, id); if (n > 0) s[k] = (Number(s[k]) || 0) + n; };
// Escudo: dura ESC_R rondas desde que se compra. es: las que le quedan (se descuenta una al acabar cada turno suyo; la compra no cuenta).
export const escudo = (p) => (p && Array.isArray(p.cd) && p.cd.includes('escudo') ? Math.max(1, Math.min(ESC_R, p.es ?? ESC_R)) : 0);
function gastaEscudo(p) {
  if (!escudo(p)) return;
  p.es = (p.es ?? ESC_R) - 1;
  if (p.es < 1) { p.cd = p.cd.filter((c) => c !== 'escudo'); delete p.es; }
}
// Pérdida con escudo: devuelve cuánto perdió de verdad (-1 si le protegió el escudo).
function lose(st, p, n) {
  if (n > 0 && escudo(p)) { mis(st, p.id, 'escudo'); pio(st, 'escudo', p.id); return -1; }
  const real = Math.min(p.mo, n);
  p.mo -= real;
  lost(st, p, real);
  return real;
}
// Alguien ha perdido monedas: cuenta para las misiones «que tal rival pierda…» y rompe la de no perder nada.
function lost(st, p, n) {
  if (!(n > 0) || !st.ms) return;
  if (p.mo < 1) pio(st, 'pobre', p.id);
  mis(st, p.id, 'pierde', n);
  for (const q of st.pl) if (st.ms[q.id]?.t === p.id) mis(st, q.id, 'ruina', n);
  const m = st.ms[p.id];
  if (m && m.k === 'intacto' && !m.d) m.c = -1;   // este turno ya no cuenta
}
// Lo que se pierde va al Botín (que no pasa de POT_MAX; lo que sobra se pierde).
function toPot(st, n) { if (n > 0) st.pot.v = Math.min(POT_MAX, st.pot.v + n); }
function loseToPot(st, p, n) { const got = lose(st, p, n); if (got > 0) { toPot(st, got); stat(st, p.id).bd += got; } return got; }
// Robo y trampa: una parte (mx) para quien roba y el resto al Botín.
function steal(st, q, to, hit, mx) {
  const got = lose(st, q, hit);
  if (got < 0) return got;
  const mine = Math.min(mx, got);
  if (to) { gain(to, mine); stat(st, to.id).rb += got; cu(st, to.id, 'roba', got); } else toPot(st, mine);
  toPot(st, got - mine);
  return got;
}
// Casilla a la que llegas avanzando n pasos por el camino principal.
function ahead(st, pos, n) { for (let k = 0; k < n; k++) pos = nxOf(st, pos)[0]; return pos; }
// Lo que le espera a quien avance n casillas: la letra de la casilla ('tr' si antes o justo ahí le para una trampa) y, con un cruce por medio, un «+» detrás (es yendo por el camino principal)
function espera(st, p, n) {
  let i = p.pos, x = '';
  for (let k = 0; k < n; k++) {
    if (BOARD[i].nx.length > 1 || BOARD[i].zip !== undefined) x = '+';
    i = nxOf(st, i)[0];
    if (!escudo(p) && st.traps.some((t) => t.pos === i && ajena(st, t, p))) return 'tr' + x;
    if (cangrejos(st, i)) return 'cg' + x;
  }
  return dibT(st, i) + x;
}
const cangrejos = (st, i) => !!st.ev && st.ev.k === 'desfile' && Array.isArray(st.ev.c) && st.ev.c.includes(i);
// Marea alta: de la salida se pasa al camino de tablas que flota sobre la playa y el muelle, y las casillas de abajo quedan bajo el agua.
const high = (st) => !!(st && st.ev && st.ev.k === 'marea' && st.ev.f);
const nxOf = (st, i) => (i === 0 && high(st) ? [TIDE.first] : BOARD[i].nx);
// Casillas por las que se puede pasar ahora mismo
const usable = (st, i) => (BOARD[i].tide !== undefined ? high(st) : !(high(st) && flooded(i)));
const closest = (i, ok) => { let b = -1, d = 1e9; BOARD.forEach((q, k) => { if (!ok(q, k)) return; const e = (q.x - BOARD[i].x) ** 2 + (q.z - BOARD[i].z) ** 2; if (e < d) { d = e; b = k; } }); return b; };

// ---------- Creación ----------
export function newGame(players, goal, opts) {
  const op = cleanOpts(opts), g0 = cleanGoal(goal), to = g0.k === 'to';   // en el torneo, mo son los puntos
  const pl = players.map((p, i) => ({
    id: p.id || 'p' + i, nm: p.nm, an: p.an, co: p.co, h: p.h || 'no', e: p.e || 'no', n: p.n || 'no',
    // cl: color de la ropa cuando no coincide con el color propio (lo eligió igual que otro jugador)
    ...(p.cl && p.cl !== p.co ? { cl: p.cl } : {}),
    ...(p.ro ? { ro: p.ro } : {}), ...(p.au ? { au: p.au } : {}), ...(p.ma ? { ma: p.ma } : {}),   // ropa, aura y marco de la tienda
    ...(p.ba ? { ba: p.ba } : {}), ...(p.po ? { po: p.po } : {}), ...(p.ti ? { ti: p.ti } : {}),   // baile, podio propio y título
    ty: p.ty, cid: p.cid || null, pos: 0, mo: to ? 0 : START_COINS, m0: to ? 0 : START_COINS, cd: [], tr: [], ...(g0.k === 'vu' ? { vu: 0 } : {}),
  }));
  const ord = pl.map((p) => p.id);
  for (let i = ord.length - 1; i > 0; i--) { const j = rnd(i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; }
  // Por equipos: los turnos se alternan, una persona de cada pareja, y la bolsa común empieza con lo de las dos
  const eq = op.eq ? parejas(pl, op.pa) : null;
  if (eq) { const [a, b] = shuffle(eq.map((t) => shuffle([...t]))); ord.splice(0, 4, a[0], b[0], a[1], b[1]); for (const p of pl) p.mo = p.m0 = to ? 0 : START_COINS * 2; }
  const st = {
    v: 3, mp: MAP, gid: Math.random().toString(36).slice(2, 8), ph: 'intro', goal: eq ? metaEq(g0) : g0, op, pl, ord, ...(eq ? { eq, em: eq.map(() => (to ? 0 : START_COINS * 2)) } : {}), cur: 0, rd: 1, pid: 0, mn: 0,
    pot: { v: 0, n: 0, pos: potSpot() }, jg: {},
    pr: null, msg: null, dice: null, roul: null, mg: null, toast: null, chest: null, traps: [], rk: null, fx: null,
    steps: 0, dir: 1, auto: false, ctx: {}, until: 0, after: null, botAt: 0, win: null,
    t0: Date.now() - 45e3,   // el reloj del día y la noche (luz.js): cada partida empieza por la mañana
  };
  st.kr = { p: to || DEL_JEFE.every((id) => st.op.off.includes(id)) ? [] : guaridas(st.pot.pos), n: 0 };
  if (to) {
    say(st, '¡Empieza el torneo!', eq ? `${st.goal.v} minijuegos, sin tablero. Gana la pareja que sume más puntos.` : `${st.goal.v} minijuegos, sin tablero. Gana quien sume más puntos.`, 'torneo', T.intro);
    st.msg.k = 'intro';
    return st;
  }
  spawnChest(st);
  freshMissions(st);
  const first = curPlayer(st);
  const how = eq ? (st.goal.k === 'tg' ? `Gana la pareja que llegue antes a ${st.goal.v} Monedas Doradas.` : st.goal.k === 'vu' ? `Gana la pareja que sume antes ${st.goal.v} vueltas a la isla.` : `Gana la pareja que tenga más Monedas Doradas tras ${st.goal.v} rondas.`) : st.goal.k === 'tg' ? `Gana quien llegue antes a ${st.goal.v} Monedas Doradas.` : st.goal.k === 'vu' ? `Gana quien complete antes ${st.goal.v} vueltas a la isla.` : `Gana quien tenga más Monedas Doradas tras ${st.goal.v} rondas.`;
  say(st, '¡Empieza la fiesta!', `${how} Empieza ${first.nm}.`, 'turn', T.intro);
  st.msg.k = 'intro';   // cinemática de inicio: vuelo sobre la isla y orden de turnos
  return st;
}

function spawnChest(st, avoid = -1) {
  const near = new Set();
  for (const p of st.pl) {
    let f = [p.pos];
    near.add(p.pos);
    for (let k = 0; k < 14; k++) { f = f.flatMap((i) => nxOf(st, i)); f.forEach((i) => near.add(i)); }
  }
  const good = BOARD.filter((s) => 'LNG'.includes(tileT(st, s.id)) && usable(st, s.id));
  const ok = good.filter((s) => !near.has(s.id) && s.id !== avoid);
  st.chest = { n: (st.chest?.n || 0) + 1, pos: pick(ok.length ? ok : good).id, v: 8 };
}

// ---------- Flujo ----------
// Con «bots rápidos», lo que pasa en el turno de un bot va más deprisa.
export const quick = (st) => !!(st.op && st.op.bf && !(st.ctx && st.ctx.fs) && curPlayer(st) && curPlayer(st).ty === 'bot');
// Los avisos normales duran lo que se tarda en leerlos: de 1,4 segundos a T.msg. d: lo que dura, para que la animación de la casilla vaya a la par
const leer = (t, b) => Math.max(1400, Math.min(T.msg, 600 + 22 * (t.length + b.length)));
function say(st, t, b, after, dur = T.msg, who = null, mood = 0) {
  const corre = dur <= T.msg && quick(st);
  if (dur >= T.msg && dur < T.msg + 1000) dur += leer(t, b) - T.msg;
  if (corre) dur = Math.round(dur * 0.7);
  st.msg = { n: ++st.mn, t, b, p: who, m: mood, d: dur };
  st.ph = 'msg';
  st.pr = null;
  st.until = Date.now() + dur;
  st.after = after;
}

function ask(st, pid, k, o, extra = {}) {
  st.pr = { id: ++st.pid, p: pid, k, o, ...extra };
  st.ph = 'ask';
  st.botAt = Date.now() + (quick(st) ? 380 : T.bot);
}

// El loro que comenta la partida (loro.js) solo lo oye la pantalla: k, qué ha pasado; a y b, a quién. Aquí se apunta y allí se decide si dice algo
function pio(st, k, a = null, b = null, n = 0) { if (!st.tr) st.lo = { n: (st.lo?.n || 0) + 1, k, a, b, ...(n ? { v: n } : {}) }; }
function toast(st, txt, k) { st.toast = { n: (st.toast?.n || 0) + 1, txt, ...(k ? { k } : {}) }; }
const suma = (l) => l.reduce((a, b) => a + b, 0);

function winner(st) {
  if (st.goal.k === 'vu') return st.pl.find((p) => dadas(st, p) >= st.goal.v) || null;
  if (st.goal.k !== 'tg') return null;
  const top = ranking(st)[0];
  return top.mo >= st.goal.v ? top : null;
}

// Premios finales: tres al azar entre los que tienen datos (no hay pisotones si no ha salido ese minijuego). Mejor los que no empata todo el mundo
// y, si se puede, no todos para la misma persona. En caso de empate se lo llevan todos los empatados.
function awardList(st) {
  const mk = (k) => {
    const v = st.pl.map((p) => Math.max(0, Math.floor(Number(stat(st, p.id)[AWARDS[k].st]) || 0)));
    const mx = Math.max(...v);
    return mx > 0 ? { k, v: mx, ids: st.pl.filter((_, i) => v[i] === mx).map((p) => p.id) } : null;
  };
  const l = shuffle(Object.keys(AWARDS)).map(mk).filter(Boolean), sale = [], tiene = new Set();
  const nota = (a) => (a.ids.length >= st.pl.length ? 2 : 0) + (a.ids.every((id) => tiene.has(id)) ? 1 : 0);
  while (l.length && sale.length < 3) {
    const a = l.reduce((x, y) => (nota(y) < nota(x) ? y : x));
    sale.push(a); l.splice(l.indexOf(a), 1); a.ids.forEach((id) => tiene.add(id));
  }
  return sale;
}

// La partida termina: primero se reparten los premios finales y después llega el podio.
function finish(st, w) {
  if (st.fin) return;
  st.fin = { w: w.id };
  st.pr = null;
  st.aw = { n: (st.aw?.n || 0) + 1, i: -1, r: 0, c: st.goal.k === 'rd' ? AWARD_COINS : 0, list: awardList(st) };
  if (!st.aw.list.length) return over(st);
  const b = esTorneo(st) ? `Se acabaron los ${st.goal.v} minijuegos.` : st.goal.k === 'rd' ? `Se acabaron las ${st.goal.v} rondas.` : st.eq ? (st.goal.k === 'tg' ? `${nmEq(st, w)} llegan a ${mon(w.mo)}.` : `${nmEq(st, w)} suman las ${st.goal.v} vueltas.`) : st.goal.k === 'tg' ? `${w.nm} llega a ${mon(w.mo)}.` : `${w.nm} completa las ${st.goal.v} vueltas.`;
  const extra = st.aw.c ? `Antes del podio, los premios finales: ${st.aw.c} monedas cada uno.` : 'Antes del podio, los premios de honor.';
  say(st, esTorneo(st) ? '¡Fin del torneo!' : '¡Fin de la partida!', `${b} ${extra}`, 'award', T.msg + 500, st.goal.k === 'rd' || esTorneo(st) ? null : w.id, 1);
}

// Cada premio va en dos pasos: primero se anuncia (redoble) y luego se descubre quién se lo lleva (aw.r = 1).
function nextAward(st, now) {
  const aw = st.aw;
  st.after = 'award';
  if (aw.i >= 0 && aw.i < aw.list.length && !aw.r) {
    aw.r = 1;
    if (aw.c) for (const id of aw.list[aw.i].ids) { const p = byId(st, id); if (p) gain(p, aw.c); }
    st.until = now + T.award;
    return;
  }
  aw.i++; aw.r = 0;
  if (aw.i >= aw.list.length) return over(st);
  st.ph = 'award';
  st.pr = null;
  st.until = now + T.drum;
}

// En «Por rondas» gana quien más monedas tiene después de los premios; en las otras dos, quien llegó antes a la meta.
function over(st) {
  const w = (st.goal.k !== 'rd' && byId(st, st.fin?.w)) || clasif(st)[0];
  st.ph = 'over';
  st.win = w.id;
  const orden = clasif(st), gente = st.pl.filter((p) => p.ty !== 'bot').length;
  for (const p of st.pl) {
    cu(st, p.id, 'parti');
    if (haGanado(st, p.id)) cu(st, p.id, 'victo');
    if (st.pl.length > 2 && orden.findIndex((q) => valor(st, q) === valor(st, p)) < 2) cu(st, p.id, 'podio');
    if (gente > 1) cu(st, p.id, 'amigo');
    if ((st.goal.b || st.goal.v) >= { rd: 30, vu: 3, tg: 150, to: 10 }[st.goal.k]) cu(st, p.id, 'larga');
    cu(st, p.id, 'honor', (st.aw?.list || []).filter((a) => a.ids.includes(p.id)).length);
  }
  st.pr = null;
  const b = st.eq ? (esTorneo(st) ? `Terminan con ${pts(w.mo)} en ${st.goal.v} minijuegos.` : st.goal.k === 'tg' ? `Llegan a ${mon(w.mo)}.` : st.goal.k === 'vu' ? `Son quienes antes suman las ${st.goal.v} vueltas.` : `Terminan con ${mon(w.mo)} tras ${st.goal.v} rondas.`)
    : esTorneo(st) ? `Termina con ${pts(w.mo)} en ${st.goal.v} minijuegos.` : st.goal.k === 'tg' ? `Llega a ${mon(w.mo)}.` : st.goal.k === 'vu' ? `Es quien antes completa las ${st.goal.v} vueltas.` : `Termina con ${mon(w.mo)} tras ${st.goal.v} rondas.`;
  st.msg = { n: ++st.mn, t: st.eq ? `¡Ganan ${nmEq(st, w)}!` : `¡${w.nm} gana!`, b, p: w.id, m: 1 };
}

// Recta final: las tres últimas rondas, alguien con el 80 % de la meta de monedas o alguien en su última vuelta. Se avisa una vez y ya no se quita.
// Solo cambia el ambiente (música, cielo, volcán y antorchas): las monedas son las de siempre
export const RECTA = 0.8, RECTA_RD = 3;
const enRecta = (st) => !st.rf && !st.tr && (st.goal.k === 'rd' ? st.rd > st.goal.v - RECTA_RD : st.goal.k === 'vu' ? st.pl.some((p) => dadas(st, p) >= st.goal.v - 1) : ranking(st)[0].mo >= st.goal.v * RECTA);
function recta(st) {
  const a = clasif(st)[0], q = st.goal.v - st.rd + 1;
  st.rf = 1;
  say(st, '¡Recta final!', st.goal.k === 'rd' ? (q > 1 ? `Quedan ${q} rondas. ¡Todo puede cambiar!` : 'Es la última ronda. ¡Todo puede cambiar!') : st.eq ? (st.goal.k === 'vu' ? `A ${nmEq(st, a)} solo les falta una vuelta a la isla.` : `${nmEq(st, a)} ya tienen ${a.mo} monedas de las ${st.goal.v} que hacen falta.`) : st.goal.k === 'vu' ? `${a.nm} ya va por su última vuelta a la isla.` : `${a.nm} ya tiene ${a.mo} monedas de las ${st.goal.v} que hacen falta.`, 'turn', T.recta, st.goal.k === 'rd' ? null : a.id, 1);
  st.msg.k = 'recta';
}

// De noche los tréboles dan más y la Ardilla ladrona roba el doble. Cambia al empezar un turno, con el mismo reloj que el cielo (luz.js): 10 minutos de día y 5 de noche.
// La primera noche de la partida se explica; las demás se avisan de pasada
const CICLO = 900, NOCHE = [616, 884];
export const esNoche = (st, now = Date.now()) => { const t = Number(st && st.t0); if (!t) return false; const p = ((((now - t) / 1000) % CICLO) + CICLO) % CICLO; return p >= NOCHE[0] && p < NOCHE[1]; };
function cambiaHora(st) {
  const n = !st.tr && esNoche(st);
  if (n === !!st.no) return false;
  if (!n) { delete st.no; toast(st, `Amanece: los tréboles vuelven a dar ${TREBOL[0]} monedas`); return false; }
  st.no = 1;
  if (st.nn) { toast(st, `Es de noche: los tréboles dan ${TREBOL[1]} monedas y la Ardilla ladrona roba dos objetos`); return false; }
  st.nn = 1;
  say(st, '¡Se hace de noche!', `Hasta que amanezca, los tréboles dan ${TREBOL[1]} monedas y la Ardilla ladrona roba dos objetos en vez de uno.`, 'turn', T.noche, null, 1);
  st.msg.k = 'isle'; st.msg.e = 'noche';
  return true;
}

// Cada turno empieza con una cinemática corta: la cámara se acerca girando y el animal salta. Después ya se puede tirar.
function startTurn(st) {
  if (saleSolo(st)) return invoca(st);
  if (enRecta(st)) return recta(st);
  if (cambiaHora(st)) return;
  st.ctx = {};
  delete st.xtra;
  const d = quick(st) ? T.turnBot : T.turn;
  st.tn = { n: (st.tn?.n || 0) + 1, p: curPlayer(st).id, d };
  st.ph = 'tcin';
  st.pr = null;
  st.until = Date.now() + d;
  st.after = 'turn2';
}

function turnPrompt(st, p) {
  // Tirada extra por sacar dobles: un solo dado, después de haber andado y caído en la primera casilla
  if (st.ctx.dbl) return ask(st, p.id, 'turn', [{ v: 'roll', l: 'Tirar el dado extra' }], { x: 1 });
  // Antes de tirar se usan todos los objetos que se quiera. Los dados (extra y trucado) se guardan en ctx y salen en la tirada:
  // dx, cuántos dados de más; tr, las caras de los números elegidos con los trucados, que van en lugar de los dos dados de siempre
  const o = [{ v: 'roll', l: 'Tirar los dados' }], tr = st.ctx.tr || [], q = rivales(st, p.id);
  const pon = (v, l, si = true) => { const n = p.cd.filter((c) => c === v).length; if (n && si) o.push({ v, l, ...(n > 1 ? { n } : {}) }); };
  pon('dado2', 'Usar Dado extra');
  pon('trucado', 'Usar Dado trucado');
  pon('robo', 'Usar Robo', q.some((x) => x.mo > 0));
  pon('trampa', 'Poner Trampa aquí', tileT(st, p.pos) !== 'S' && tileT(st, p.pos) !== 'O' && !st.traps.some((t) => t.pos === p.pos));
  pon('cambio', 'Usar Cambiazo', q.some((x) => x.pos !== p.pos));
  ask(st, p.id, 'turn', o, { n: dados(st), ...(tr.length ? { f: tr } : {}), ...(st.ctx.dx ? { e: st.ctx.dx } : {}) });
}
// Cuántos dados se van a tirar con los objetos usados hasta ahora
const dados = (st) => (st.ctx.tr?.length || DICE) + (st.ctx.dx || 0);
// Del 7 al 12, el Dado trucado se enseña con dos dados: un seis y lo que falte
const caras = (n) => (n > 6 ? [6, n - 6] : [n]);

function roundSummary(st) {
  st.rk = { n: (st.rk?.n || 0) + 1, rd: st.rd - 1, rows: clasif(st).filter((p) => !st.eq || st.eq.some((t) => t[0] === p.id)).map((p) => ({ id: p.id, mo: p.mo, d: p.mo - p.m0, ...(st.goal.k === 'vu' ? { vu: dadas(st, p), a: p.l0 || 0 } : {}) })) };
  clasif(st).forEach((p, i) => { p.m0 = p.mo; if (st.goal.k === 'vu') p.l0 = i; });
  const [a, b] = clasif(st), z = clasif(st).pop();
  if (valor(st, a) > valor(st, b)) { if (st.li && st.li !== a.id) pio(st, 'lider', a.id, st.li); st.li = a.id; }
  if (st.goal.k !== 'vu' && z.id !== b.id && b.mo - z.mo >= 15) pio(st, 'ultimo', z.id);
  st.ph = 'round';
  st.pr = null;
  st.until = Date.now() + T.round;
  st.after = esTorneo(st) ? 'torneo' : subidas(st) > subidas({ rd: st.rd - 1 }) ? 'precios' : isleDue(st) ? 'isle' : 'turn';
}

// ---------- Eventos de la isla ----------
// Cada 3 o 4 rondas pasa algo en toda la isla. No se repite ninguno hasta que han salido todos.
export const ISLE = {
  volcan: { nm: '¡El volcán entra en erupción!', rounds: 3, off: 'La lava se ha enfriado.' },
  marea: { nm: '¡Sube la marea!', rounds: 3, off: 'La marea ha bajado.' },
  lluvia: { nm: '¡Llueven monedas!', rounds: 0 },
  rebajas: { nm: '¡Mercadillo en la isla!', rounds: 3, off: 'Se acabó el mercadillo.' },
  niebla: { nm: '¡Baja la niebla!', rounds: 3, off: 'La niebla se ha levantado.' },
  sismo: { nm: '¡Terremoto!', rounds: 0 },
  desfile: { nm: '¡Desfile de cangrejos!', rounds: 3, off: 'Los cangrejos han terminado su desfile.' },
};
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function isleTick(st) {
  const ev = st.ev;
  if (!ev || !ev.t) { if (ev) st.ev = null; return; }
  if (--ev.t > 0) return;
  if (high(st)) tideMove(st, false);
  st.ev = null;
  toast(st, ISLE[ev.k].off);
}
function isleDue(st) {
  if (st.goal.k === 'rd' && st.rd >= st.goal.v) return false;
  if (st.evAt === undefined) st.evAt = st.rd + 1 + rnd(2);
  return st.rd >= st.evAt && !st.ev;
}
// Casillas normales que un evento puede tapar o llenar de monedas (nunca tiendas, cruces, Botín ni cofre).
const plain = (st, types, f = () => true) => BOARD.map((s) => s.id).filter((i) => BOARD[i].tide === undefined && types.includes(tileT(st, i)) && st.chest?.pos !== i && f(BOARD[i]));
// Al subir la marea (up) todo lo que hay en la playa y el muelle pasa a la tabla más cercana; al bajar, vuelve a la arena.
function tideMove(st, up) {
  const out = (i) => (up ? flooded(i) : BOARD[i].tide !== undefined);
  const to = (i, ok = () => true) => closest(i, (q, k) => (up ? q.tide !== undefined : k > 0 && k < TIDE.to) && ok(q, k));
  for (const p of st.pl) {
    if (out(p.pos)) { p.pos = to(p.pos); p.tr = []; } else p.tr = (p.tr || []).filter((i) => !out(i));
  }
  if (st.chest && out(st.chest.pos)) st.chest.pos = to(st.chest.pos, (q, k) => 'LNG'.includes(q.t) && k !== st.pot?.pos);
  if (!up) st.traps = st.traps.filter((t) => !out(t.pos));
  if (Array.isArray(st.cn)) st.cn = st.cn.filter((c) => !out(c[0]));
}
// Por dónde cruzan los cangrejos: uno delante de cada uno de los dos primeros y los demás repartidos por el camino, lejos unos de otros
const PASOS = 5;
function pasos(st) {
  const vale = new Set(plain(st, 'LNGRCAPBHIKFW', (q) => q.id > 0 && q.id < MAIN_N).filter((i) => !st.pl.some((p) => p.pos === i) && !st.traps.some((t) => t.pos === i))), l = [];
  const lejos = (i) => l.every((j) => Math.min(Math.abs(i - j), MAIN_N - Math.abs(i - j)) >= 9), mete = (i) => { if (l.length < PASOS && vale.has(i) && lejos(i)) { l.push(i); return true; } return false; };
  for (const p of clasif(st).slice(0, 2)) for (const n of shuffle([4, 5, 6, 7, 8, 9])) if (mete(ahead(st, p.pos, n))) break;
  shuffle([...vale]).forEach(mete);
  return l.sort((a, b) => a - b);
}
function isleEvent(st) {
  let bag = Array.isArray(st.evb) ? st.evb : [];
  if (!bag.length) bag = shuffle(Object.keys(ISLE));
  const k = st.evForce || bag.pop();
  st.evb = bag;
  st.evAt = st.rd + 3 + rnd(2);
  const n = (st.evn = (st.evn || 0) + 1), R = ISLE[k].rounds;
  let b = '';
  st.ev = { n, k, t: R };
  if (k === 'volcan') {
    // Bolas de lava: caen por el volcán y por toda la isla, y dejan esas casillas ardiendo
    // Nunca dos charcos seguidos: del charco se sale de un salto a la casilla de delante
    const a = [], lava = new Set(BOARD.filter((q) => q.t === 'V').map((q) => q.id));
    const drop = (list, n) => { for (const i of list) { if (!n) break; const nx = BOARD[i].nx; if (nx.some((j) => lava.has(j)) || BOARD.some((q) => lava.has(q.id) && q.nx.includes(i))) continue; lava.add(i); a.push(i); n--; } };
    drop(shuffle(plain(st, 'LNGRCAPB', (q) => q.b === 2)), 7);
    drop(shuffle(plain(st, 'LNGRCAPB', (q) => q.b !== 2 && q.b !== 5)), 17);
    const hit = st.pl.filter((p) => a.includes(p.pos));
    st.ev.a = a;
    const said = hit.map((p) => { const got = loseToPot(st, p, 5); return got < 0 ? `el escudo salva a ${p.nm}` : `${p.nm} pierde ${mon(got)}`; });
    for (const p of hit) { p.tr = [...(p.tr || []), p.pos].slice(-12); p.pos = BOARD[p.pos].nx[0]; }   // salta para salir del charco
    b = `Llueven bolas de lava: hay ${a.length} charcos por toda la isla durante ${R} rondas.${said.length ? ` ¡Le ha caído encima! ${said.join(' y ')}.` : ''}`;
  } else if (k === 'marea') {
    st.ev.f = 1;
    tideMove(st, true);
    b = `El agua tapa la playa y el muelle durante ${R} rondas. Se cruza por un camino de tablas flotantes, ¡con tiburones y remolinos!`;
  } else if (k === 'lluvia') {
    const busy = new Set(st.pl.map((p) => p.pos));
    st.cn = shuffle(plain(st, 'LNGRCAW').filter((i) => !busy.has(i))).slice(0, 18).map((i) => [i, 2 + rnd(3)]);
    b = 'Hay montones de monedas por toda la isla: se cogen al pasar por encima.';
  } else if (k === 'niebla') b = `Durante ${R} rondas no se ve qué hay en cada casilla hasta que alguien cae en ella.`;
  else if (k === 'sismo') {
    st.sm = 1 + rnd(2e9);
    b = `La isla tiembla y ${sismo(st).size} casillas cambian de sitio. ¡Fíjate bien por dónde vas!`;
  } else if (k === 'desfile') {
    st.ev.c = pasos(st);
    b = `Cruzan el camino por ${st.ev.c.length} sitios durante ${R} rondas. Quien llega hasta ellos se para ahí; en el turno siguiente ya puede pasar.`;
  } else b = `Durante ${R} rondas, las tiendas venden todo a mitad de precio.`;
  say(st, ISLE[k].nm, b, 'turn', T.isle, null, ['volcan', 'marea', 'sismo'].includes(k) ? -1 : k === 'niebla' ? 0 : 1);
  st.msg.k = 'isle'; st.msg.e = k;
}
// Las tiendas suben los precios cada 5 rondas: un 25 % del precio de salida cada vez y cuatro veces como mucho (al acabar las rondas 5, 10, 15 y 20), hasta el doble.
// Además, cada compra encarece ese objeto un 20 % para todos (hasta tres veces) mientras no pasen esas 5 rondas. st.cm: el tramo de rondas y cuántos van de cada uno.
export const SUBE = { cada: 5, por: 0.25, max: 4 }, PIDE = { por: 0.2, max: 3 };
const tramo = (st) => Math.floor(((Number(st?.rd) || 1) - 1) / SUBE.cada);
export const subidas = (st) => Math.max(0, Math.min(SUBE.max, tramo(st)));
export const modoT = (st) => (st?.goal?.k === 'vu' ? 'vu' : 'mo');
export const vendidos = (st, c) => (st?.cm && st.cm.t === tramo(st) ? Math.max(0, Math.min(PIDE.max, Number(st.cm[c]) || 0)) : 0);
export const tarifa = (st, c, n = subidas(st), q = 0) => Math.round(CARDS[c][modoT(st)] * (1 + SUBE.por * n + PIDE.por * q));   // sin contar las compras ni el mercadillo
export const pedido = (st, c) => tarifa(st, c, subidas(st), vendidos(st, c));   // sin contar el mercadillo
export const priceOf = (st, c) => (st && st.ev && st.ev.k === 'rebajas' ? Math.ceil(pedido(st, c) / 2) : pedido(st, c));
function apunta(st, c) { const t = tramo(st); if (st.cm?.t !== t) st.cm = { t }; st.cm[c] = (st.cm[c] || 0) + 1; }
/** Lo que hace un objeto en esta partida y a estas alturas. */
export function txObj(st, c) {
  const n = subidas(st);
  if (c === 'dado2') return modoT(st) === 'vu' ? 'Este turno tiras un dado más.' : `Este turno tiras un dado más y cada punto suyo te da ${PAGA[n]} monedas.`;
  if (c === 'robo') { const [q, m] = ROBO[n]; return `Le quitas ${q} monedas a un rival: ${m} para ti y ${q - m} al Botín.`; }
  if (c === 'trampa') { const [q, m] = TRAMPA[n]; return `La dejas en tu casilla: quien pase por encima se para ahí y pierde ${q} monedas, ${m} para ti y ${q - m} al Botín.`; }
  return CARDS[c]?.txt || '';
}
/** La ronda que, al acabar, trae la siguiente subida (0 si en esta partida ya no suben más). */
export const proxSubida = (st) => { const n = subidas(st), r = (n + 1) * SUBE.cada; return n < SUBE.max && !(st.goal?.k === 'rd' && r >= st.goal.v) ? r : 0; };
/** La ronda que, al acabar, borra lo que se ha encarecido por las compras (0 si la partida acaba antes). */
export const finTramo = (st) => { const r = (tramo(st) + 1) * SUBE.cada; return st.goal?.k === 'rd' && r >= st.goal.v ? 0 : r; };
function subenPrecios(st) {
  const n = subidas(st), r = proxSubida(st), paga = modoT(st) === 'mo' && PAGA[n] > PAGA[n - 1];
  say(st, '¡Suben los precios!', `Las tiendas cobran un poco más. A cambio, ${paga ? 'el Robo y la Trampa quitan más monedas y el Dado extra da más' : 'el Robo y la Trampa quitan más monedas'}. ${r ? `Volverán a subir en la ronda ${r + 1}.` : 'Es la última subida de la partida.'}`, isleDue(st) ? 'isle' : 'turn', T.precios, null, 0);
  st.msg.k = 'precios'; st.msg.v = n;
}
// Montoncitos de monedas de la lluvia
function pickCoins(st, p, pos) {
  const i = Array.isArray(st.cn) ? st.cn.findIndex((c) => c[0] === pos) : -1;
  if (i < 0) return;
  const v = st.cn[i][1];
  st.cn.splice(i, 1);
  gain(p, v);
  st.fx = { n: (st.fx?.n || 0) + 1, k: 'coin', p: p.id, pos };
}

// ---------- Misiones secretas ----------
// Cada jugador tiene una que solo ve en su móvil. Al cumplirla cobra, y al acabar la ronda le salen otras dos para quedarse con una. p: las que piden más de dos jugadores.
export const MISSIONS = {
  tiendas: { n: 2, v: 5, txt: () => 'Cae en 2 tiendas o pasa por delante' },
  compra: { n: 2, v: 8, txt: () => 'Compra 2 objetos en las tiendas' },
  anda: { n: 45, v: 5, txt: () => 'Recorre 45 casillas' },
  brilla: { n: 3, v: 6, txt: () => 'Cae en 3 casillas de monedas' },
  ruina: { n: 10, v: 8, txt: (nm) => `Haz que ${nm} pierda 10 monedas (vale como sea que las pierda)` },
  tesoro: { n: 1, v: 6, txt: () => 'Abre el cofre del tesoro o llévate el Botín' },
  gana: { n: 1, v: 6, txt: () => 'Gana un minijuego' },
  ultimo: { n: 1, v: 7, txt: () => 'Queda en último lugar en un minijuego. ¡Que no se note!' },
  reto: { n: 1, v: 7, txt: () => 'Gana un Reto' },
  atajo: { n: 1, v: 6, txt: () => 'Métete por un atajo' },
  seis: { n: 3, v: 6, txt: () => 'Saca tres veces un 6 con los dados' },
  dobles: { n: 1, v: 6, txt: () => 'Saca dobles: dos dados iguales' },
  junto: { n: 1, v: 8, txt: () => 'Acaba tu turno en la misma casilla que otro animal' },
  usa: { n: 2, v: 8, txt: () => 'Usa 2 objetos de la tienda' },
  intacto: { n: 4, v: 7, txt: () => 'Aguanta 4 turnos tuyos seguidos sin perder monedas' },
  vuela: { n: 1, v: 5, txt: () => 'Que te lance un Turbo, un Géiser, un Tobogán o una Catapulta' },
  tiro: { n: 1, v: 8, txt: () => 'Baja del volcán en tirolina' },
  escudo: { n: 1, v: 9, txt: () => 'Que tu Escudo te salve una vez' },
  dos: { n: 2, v: 8, p: 3, txt: () => 'Queda entre los dos primeros en 2 minijuegos de todos contra todos' },
  malas: { n: 3, v: 8, txt: () => 'Cae en 3 casillas malas. ¡Que no se note!' },
  adelanta: { n: 3, v: 7, txt: () => 'Adelanta 3 veces a otros animales' },
  pierde: { n: 8, v: 11, txt: () => 'Pierde 8 monedas. ¡Que no se note!' },
  acierta: { n: 1, v: 6, p: 3, txt: () => 'Acierta quién gana un Reto que no juegas' },
  alta: { n: 1, v: 6, txt: () => 'Saca 10 o más en una sola tirada' },
  racha: { n: 1, v: 7, txt: () => 'Acaba una ronda con 10 monedas más de las que tenías al empezarla' },
};
export const missionText = (m, nmOf) => (m && MISSIONS[m.k] ? MISSIONS[m.k].txt(m.t ? nmOf(m.t) : '') : '');
// Salen dos que ahora mismo no tenga nadie y cada persona elige la suya en su móvil (ver act). Los bots eligen solos, al azar
function newMission(st, p) {
  const old = st.ms[p.id], tiene = (m) => (m ? (m.o || [m]).map((x) => x.k) : []), used = new Set(st.pl.flatMap((q) => tiene(st.ms[q.id])));
  const all = Object.keys(MISSIONS).filter((k) => st.pl.length >= (MISSIONS[k].p || 2)), libres = all.filter((k) => !used.has(k)), i = (old?.i || 0) + 1;
  const o = shuffle(libres.length > 1 ? libres : all).slice(0, 2).map((k) => ({ k, ...(k === 'ruina' ? { t: pick(rivales(st, p.id)).id } : {}) }));
  st.ms[p.id] = { i, o };
  if (p.ty === 'bot' || st.tr) eligeMision(st, p.id, rnd(o.length));
}
function eligeMision(st, id, v) {
  const m = st.ms?.[id], o = Array.isArray(m?.o) ? m.o[v] : null;
  if (!o) return false;
  st.ms[id] = { i: m.i, ...o, n: MISSIONS[o.k].n, c: 0, v: MISSIONS[o.k].v };
  return true;
}
function freshMissions(st) {
  if (!st.ms) st.ms = {};
  for (const p of st.pl) if (!st.ms[p.id] || st.ms[p.id].d) newMission(st, p);
}
const SOLO_AQUI = new Set(['malas', 'adelanta', 'pierde', 'alta', 'racha', 'acierta']);   // estas no cuentan para nada de la cuenta
function mis(st, id, k, add = 1) {
  if (!SOLO_AQUI.has(k)) cu(st, id, k, add);
  const m = st.ms && st.ms[id];
  if (!m || m.k !== k || m.d || !(add > 0)) return;
  m.c = Math.min(m.n, m.c + add);
  if (m.c < m.n) return;
  m.d = 1;
  const p = byId(st, id);
  gain(p, m.v);
  cu(st, id, 'secreta'); anota(st, id, 'se');
  st.md = { n: (st.md?.n || 0) + 1, p: id, k, v: m.v, ...(m.t ? { t: m.t } : {}) };
}

function endTurn(st) {
  const me = curPlayer(st);
  // Sacó dobles: ya ha andado y ha caído en su casilla; ahora tira un dado más y vuelve a andar
  if (st.xtra) {
    const w = winner(st);
    if (w) return finish(st, w);
    delete st.xtra;
    st.ctx = { dbl: 1 };
    say(st, '¡Dado extra!', `${me.nm} sacó dobles: tira un dado más.`, 'turn2', T.short, me.id, 1);
    st.msg.k = 'dbl';
    return;
  }
  mis(st, me.id, 'intacto');
  if (me.pos !== 0 && others(st, me.id).some((q) => q.pos === me.pos)) mis(st, me.id, 'junto');
  if (st.ms?.[me.id]?.o) eligeMision(st, me.id, 0);   // ha acabado su turno sin elegir misión: se queda con la primera
  const w = winner(st);
  if (w) return finish(st, w);
  gastaEscudo(me);
  st.cur = (st.cur + 1) % st.ord.length;
  if (st.cur === 0) return endRound(st);
  startTurn(st);
}

// Fin de la ronda (ya han tirado todos). Cada dos rondas hay Fiesta: un minijuego obligatorio para todos.
function endRound(st) {
  if (st.rd % PARTY_EVERY === 0 && st.pl.length > 1) return saleSolo(st, true) ? invoca(st, null, 'ronda') : fiesta(st);
  return closeRound(st);
}
function closeRound(st) {
  st.rd++;
  for (const p of st.pl) if (p.mo - p.m0 >= 10) mis(st, p.id, 'racha');
  isleTick(st);
  freshMissions(st);
  if (st.chest) st.chest.v = Math.min(15, st.chest.v + 1);
  if (st.goal.k === 'rd' && st.rd > st.goal.v) return finish(st, ranking(st)[0]);
  return roundSummary(st);
}

// Fiesta de fin de ronda: juegan todos. Si la ruleta saca «uno contra todos», va solo quien lleva más monedas.
function fiesta(st) {
  const lead = clasif(st)[0];
  st.ctx = { fs: { solo: lead.id, src: 'ronda' } };
  const b = st.pl.length > 2 ? 'Toca minijuego para todos. ¡La ruleta decide cómo se juega!' : 'Toca minijuego para los dos.';
  say(st, '¡Fiesta!', `Fin de la ronda ${st.rd}. ${b}`, 'fmode', T.msg, null, 1);
}

// n dados al azar y, delante, los números elegidos con el Dado trucado (que no cuentan para los dobles ni para los seises)
function rollDice(st, n, fijos = []) {
  const azar = Array.from({ length: n }, () => 1 + rnd(6)), v = [...fijos, ...azar];
  const plus = st.ctx.dbl;   // es la tirada extra de unos dobles
  delete st.ctx.dbl;
  st.dice = { n: (st.dice?.n || 0) + 1, v, p: curPlayer(st).id, ...(fijos.length ? { f: fijos.length } : {}), ...(plus ? { x: 1 } : {}) };
  st.ph = 'dice';
  st.pr = null;
  st.until = Date.now() + (quick(st) ? 1450 : T.dice) + (v.length > 1 ? 200 : 0) + (v.length > 3 ? 400 : 0);
  // Los Dados extra son los últimos. Donde ganan las monedas, cada punto suyo da unas cuantas: se cobran al echar a andar, cuando ya se ha visto lo que sale
  const ex = plus ? 0 : st.ctx.dx || 0;
  if (ex) { st.dice.e = ex; if (modoT(st) === 'mo') st.ctx.pg = suma(v.slice(-ex)) * PAGA[subidas(st)]; }
  mis(st, curPlayer(st).id, 'seis', azar.filter((x) => x === 6).length);
  st.after = 'move';
  st.steps = v.reduce((a, b) => a + b, 0);
  if (st.steps >= 10) mis(st, curPlayer(st).id, 'alta');
  // Dobles (dos dados iguales): anda, cae en su casilla y después tira un dado más (ver endTurn)
  if (new Set(azar).size < azar.length) {
    st.dice.d = 1;
    st.xtra = 1;
    mis(st, curPlayer(st).id, 'dobles'); anota(st, curPlayer(st).id, 'do'); pio(st, 'dobles', curPlayer(st).id);
  }
  st.dir = 1;
  st.auto = false;
}

function cobraDado(st) {
  const n = st.ctx?.pg, p = curPlayer(st);
  if (!n) return;
  delete st.ctx.pg;
  gain(p, n);
  toast(st, `El Dado extra le da ${mon(n)} a ${p.nm}`);
}

function branchPrompt(st, p, sq) {
  if (sq.zip !== undefined) {
    return ask(st, p.id, 'branch', [
      { v: sq.nx[0], l: 'Bajar andando', s: 'Sigues por la bajada del volcán.' },
      { v: 'zip', l: `Tirolina · ${ZIP_COST}`, s: `Vuelas a la salida y cobras ${PASS_BONUS} monedas. Ahí termina tu turno.`, ok: p.mo >= ZIP_COST },
    ], { steps: st.steps });
  }
  const br = BRANCHES.find((b) => b.id === sq.br);
  ask(st, p.id, 'branch', [
    { v: sq.nx[0], l: 'Camino principal', s: `${(br.iz - br.ia + MAIN_N) % MAIN_N} casillas hasta donde se juntan.` },
    { v: sq.nx[1], l: br.nm, s: st.ev?.k === 'niebla' ? `${br.n + 1} casillas: ahorras ${br.saves}. Con la niebla no se ve qué hay.` : `${br.n + 1} casillas: ahorras ${br.saves}. ¡Ojo, ${RISK[br.id] || 'es peligroso'}!` },
  ], { steps: st.steps });
}

// Cruza la Salida: cobra y, jugando por vueltas, suma una. Si era la última que le faltaba, la partida acaba ahí mismo
function cruza(st, p) {
  gain(p, PASS_BONUS);
  cu(st, p.id, 'vuelta');
  if (st.goal.k !== 'vu') return false;
  p.vu = (p.vu || 0) + 1;
  if (dadas(st, p) < st.goal.v || st.fin) return false;
  st.steps = 0; st.auto = false;
  finish(st, p);
  return true;
}
// El desfile de cangrejos para a quien llega. La trampa de otro, a quien pasa por encima (una por turno); con el escudo puesto, la rompe y sigue andando
function frena(st, p) {
  if (st.steps < 1) return;
  if (cangrejos(st, p.pos)) { st.steps = 0; toast(st, `Pasan los cangrejos: ${p.nm} se para aquí`); pio(st, 'cangrejos', p.id); return; }
  if (st.ctx.trapDone) return;
  const i = st.traps.findIndex((x) => x.pos === p.pos && ajena(st, x, p));
  if (i < 0) return;
  if (!escudo(p)) { st.steps = 0; return; }
  const o = byId(st, st.traps.splice(i, 1)[0].by);
  toast(st, o ? `El escudo de ${p.nm} rompe la trampa de ${o.nm}` : `El escudo de ${p.nm} rompe una trampa`, 'obj');
}
function stepOnce(st) {
  const p = curPlayer(st);
  if (st.dir < 0) {
    const back = p.tr.pop();
    if (back === undefined) { st.steps = 0; return; }
    if (p.pos === 0 && p.vu) p.vu--;   // vuelve a cruzar la Salida hacia atrás: esa vuelta ya no cuenta
    p.pos = back;
    st.steps--;
    stat(st, p.id).tl++;
    mis(st, p.id, 'anda');
    pickCoins(st, p, back);
    chestAt(st, p, back);
    frena(st, p);
    return;
  }
  const sq = BOARD[p.pos];
  let next = nxOf(st, p.pos)[0];
  if (sq.nx.length > 1 || sq.zip !== undefined) {
    if (st.auto) next = nxOf(st, p.pos)[0];
    else if (st.ctx.br !== undefined) {
      next = st.ctx.br;
      delete st.ctx.br;
      if (next === 'zip') {
        // Baja colgado del cable; al llegar a la salida cobra y termina el turno.
        const fee = Math.min(p.mo, ZIP_COST);
        p.mo -= fee;
        toPot(st, fee);
        p.tr = [];
        p.pos = sq.zip;
        st.steps = 0;
        mis(st, p.id, 'tiro');
        st.zip = { n: (st.zip?.n || 0) + 1, p: p.id };
        st.ph = 'zip';
        st.until = Date.now() + T.zip;
        st.after = 'zipend';
        return 'done';
      }
    } else { branchPrompt(st, p, sq); return 'wait'; }
  }
  p.tr.push(p.pos);
  if (p.tr.length > 12) p.tr.shift();
  p.pos = next;
  st.steps--;
  stat(st, p.id).tl++;
  mis(st, p.id, 'anda');
  if (st.steps > 0 && next !== 0) mis(st, p.id, 'adelanta', others(st, p.id).filter((q) => q.pos === next).length);   // pasa de largo por donde hay otros
  pickCoins(st, p, next);
  if (next === 0) {
    if (cruza(st, p)) return 'done';
    toast(st, st.goal.k === 'vu' ? (dadas(st, p) === st.goal.v - 1 ? `¡Última vuelta de ${nmEq(st, p)}! +${PASS_BONUS} monedas` : `${p.nm} completa la vuelta ${dadas(st, p)}: +${PASS_BONUS} monedas`) : `${p.nm} pasa por la salida: +${PASS_BONUS} monedas`);
  }
  chestAt(st, p, next);
  frena(st, p);
  // Al pasar por una tienda puedes parar a comprar y luego seguir andando.
  if (tileT(st, next) === 'T' && st.steps > 0 && !st.auto) mis(st, p.id, 'tiendas');
  if (tileT(st, next) === 'T' && st.steps > 0 && !st.auto && p.cd.length < MAX_CARDS && Object.keys(CARDS).some((c) => vende(st, p, c))) { delete st.ctx.cesta; shop(st, p, true); return 'wait'; }
}

// El cofre se abre al pasar por su casilla, hacia delante o hacia atrás.
function chestAt(st, p, pos) {
  if (!st.chest || st.chest.pos !== pos) return;
  const v = st.chest.v;
  gain(p, v);
  mis(st, p.id, 'tesoro'); cu(st, p.id, 'cofre');
  toast(st, `¡${p.nm} abre el cofre del tesoro: +${v} monedas!`);
  st.fx = { n: (st.fx?.n || 0) + 1, k: 'chest', p: p.id, pos };
  spawnChest(st, pos);
}

function autoMove(st, n, dir) { st.ctx.am = { n, dir }; return 'auto'; }

// Al caer se apunta en el aviso de qué casilla es (sq), para que el tablero haga su animación; sh: le ha salvado el escudo.
function land(st) {
  const p = curPlayer(st), at = p.pos, n = st.mn, t = st.traps.some((x) => x.pos === at && ajena(st, x, p)) && !st.ctx.trapDone ? 'trampa' : tileT(st, at), auto = st.auto;
  landOn(st);
  if (st.ph === 'msg' && st.msg && st.mn > n && !st.msg.k && (!auto || t === 'trampa')) {
    st.msg.sq = t; st.msg.at = at;
    if (st.msg.t === '¡Escudo!') st.msg.sh = 1;
  }
}
// Casillas que cuentan para las misiones de la cuenta
const CAE = { A: 'vuela', Y: 'vuela', D: 'vuela', F: 'vuela', P: 'cactus', C: 'caos', K: 'ardilla', W: 'agua', U: 'agua', M: 'agua', J: 'peli', E: 'peli', Q: 'peli', V: 'peli', N: 'paz' };
const MALAS = 'PJQEBVUM';   // en las que se pierden monedas
function landOn(st) {
  const p = curPlayer(st);
  const t = tileT(st, p.pos);
  // Trampa de otro jugador
  const ti = st.traps.findIndex((x) => x.pos === p.pos && ajena(st, x, p));
  if (ti >= 0 && !st.ctx.trapDone) {
    st.ctx.trapDone = true;
    const tr = st.traps.splice(ti, 1)[0];
    const owner = byId(st, tr.by);
    const [quita, suyo] = TRAMPA[subidas(st)], got = steal(st, p, owner, quita, suyo);
    if (owner) cu(st, owner.id, 'caza');
    if (got < 0) return say(st, '¡Escudo!', `${p.nm} cae en la trampa de ${owner ? owner.nm : 'alguien'}, pero el escudo le salva.`, 'land', T.msg, p.id, 1);
    stat(st, p.id).bd += got;
    if (owner) pio(st, 'trampa', p.id, owner.id);
    const to = Math.min(suyo, got);
    return say(st, '¡Trampa!', `${p.nm} cae en la trampa${owner ? ` de ${owner.nm}` : ''} y pierde ${mon(got)}${owner && to ? `: ${to} para ${owner.nm}` : ''}${got > to ? ` y ${got - to} al Botín` : ''}.`, 'land', T.msg, p.id, -1);
  }
  if (st.auto) { st.auto = false; return endTurn(st); }
  if (t === 'L' || t === 'G') mis(st, p.id, 'brilla');
  if (t === 'T') mis(st, p.id, 'tiendas');
  if (CAE[t]) (CAE[t] === 'vuela' ? mis : cu)(st, p.id, CAE[t]);
  if (MALAS.includes(t)) { mis(st, p.id, 'malas'); if (!escudo(p) && p.mo > 0) pio(st, 'caida', p.id); }
  switch (t) {
    case 'M': {
      const got = loseToPot(st, p, 3);
      if (got < 0) return say(st, '¡Escudo!', `El escudo salva las monedas de ${p.nm}.`, 'end', T.msg, p.id, 1);
      return say(st, '¡Al agua!', `La casilla está bajo el agua: ${p.nm} pierde ${mon(got)}, que van al Botín.`, 'end', T.msg, p.id, -1);
    }
    case 'S': return say(st, 'Salida', 'Descansas en la salida.', 'end', T.short, p.id);
    case 'N': return say(st, 'Casilla tranquila', 'Aquí no pasa nada. Respira.', 'end', T.short, p.id);
    case 'X': return say(st, 'Cruce de caminos', 'Al salir de aquí eliges por dónde seguir.', 'end', T.short, p.id);
    case 'Z': return say(st, 'Cima del volcán', 'Al salir de aquí puedes bajar andando o en tirolina.', 'end', T.short, p.id);
    case 'L': {
      const n = TREBOL[st.no ? 1 : 0]; gain(p, n);
      return say(st, `+${n} monedas`, st.no ? `De noche los tréboles brillan más: ${n} Monedas Doradas para ${p.nm}.` : `${p.nm} encuentra un trébol de la suerte: ${n} Monedas Doradas.`, 'end', T.short, p.id, 1);
    }
    case 'G': gain(p, 6); return say(st, 'Bolsa de monedas: +6', `¡${p.nm} se lleva la bolsa!`, 'end', T.msg, p.id, 1);
    case 'P': return penalty(st, p);
    case 'C': return chaos(st, p);
    case 'A': return say(st, '¡Turbo!', `${p.nm} avanza 3 casillas.`, autoMove(st, 3, 1), T.short, p.id, 1);
    case 'B': {
      const got = loseToPot(st, p, 2);
      return say(st, '¡Resbalón!', `${p.nm} retrocede 3 casillas${got > 0 ? ` y se le caen ${mon(got)} al Botín` : ''}.`, autoMove(st, 3, -1), T.msg, p.id, -1);
    }
    case 'W': {
      const fw = Math.random() < 0.5 || !p.tr.length;
      if (fw) return say(st, '¡Ola!', `Una ola arrastra a ${p.nm} 2 casillas hacia delante.`, autoMove(st, 2, 1), T.short, p.id, 1);
      const got = loseToPot(st, p, 2);
      return say(st, '¡Ola!', `Una ola arrastra a ${p.nm} 2 casillas hacia atrás${got > 0 ? ` y se lleva ${mon(got)} al Botín` : ''}.`, autoMove(st, 2, -1), T.msg, p.id, -1);
    }
    case 'J': return hazard(st, p, 8, '¡Tiburón!', 'Un tiburón salta del agua y muerde', 'Un tiburón intenta morder a');
    case 'E': return hazard(st, p, 10, '¡Desprendimiento!', 'Le caen piedras encima a', 'Caen piedras sobre');
    case 'Q': {
      const got = loseToPot(st, p, 3);
      return say(st, '¡Arenas movedizas!', `${p.nm} se hunde, retrocede 4 casillas${got > 0 ? ` y pierde ${mon(got)}` : got < 0 ? ' (el escudo salva sus monedas)' : ''}.`, autoMove(st, 4, -1), T.msg, p.id, -1);
    }
    case 'O': return botin(st, p);
    case 'c': return invoca(st, p, 'fiesta');
    case 'Y': return say(st, '¡Géiser!', `${p.nm} sale disparado 4 casillas hacia delante.`, autoMove(st, 4, 1), T.short, p.id, 1);
    case 'D': return say(st, '¡Tobogán!', `${p.nm} baja 5 casillas de golpe.`, autoMove(st, 5, 1), T.short, p.id, 1);
    case 'V': {
      const got = loseToPot(st, p, 6);
      if (got < 0) return say(st, '¡Escudo!', `El escudo protege a ${p.nm} de la lava y sale de un salto.`, autoMove(st, 1, 1), T.msg, p.id, 1);
      return say(st, '¡Charco de lava! −6', `${p.nm} se hunde, suelta ${mon(got)} y sale disparado a la casilla de delante.`, autoMove(st, 1, 1), T.msg, p.id, -1);
    }
    case 'U': {
      const got = loseToPot(st, p, 4);
      if (got < 0) return say(st, '¡Escudo!', `El remolino no puede con el escudo de ${p.nm}.`, 'end', T.msg, p.id, 1);
      return say(st, '¡Remolino! −4', `El agua le da vueltas a ${p.nm}, se traga ${mon(got)} y le escupe 2 casillas más atrás.`, autoMove(st, 2, -1), T.msg, p.id, -1);
    }
    case 'K': return squirrel(st, p);
    case 'T': delete st.ctx.cesta; return shop(st, p);
    case 'R': return challenge(st, p);
    case 'H': return retaDados(st, p);
    case 'F': return catapulta(st, p);
    case 'I': return loro(st, p);
  }
  return endTurn(st);
}

function hazard(st, p, n, title, hit, miss) {
  const got = loseToPot(st, p, n);
  if (got < 0) return say(st, '¡Escudo!', `${miss} ${p.nm}, pero el escudo le protege.`, 'end', T.msg, p.id, 1);
  return say(st, `${title} −${n}`, `${hit} ${p.nm}: pierde ${mon(got)}, que van al Botín.`, 'end', T.msg, p.id, -1);
}

function botin(st, p) {
  const v = st.pot.v;
  if (!v) return say(st, 'Botín vacío', 'Todavía no hay monedas en el Botín. ¡Vuelve cuando la gente pierda unas cuantas!', 'end', T.msg, p.id);
  gain(p, v);
  mis(st, p.id, 'tesoro'); cu(st, p.id, 'botin'); if (v >= 10) pio(st, 'botin', p.id);
  st.pot.v = 0;
  st.pot.n++;
  st.fx = { n: (st.fx?.n || 0) + 1, k: 'chest', p: p.id, pos: p.pos };
  return say(st, `¡Botín: +${v}!`, `${p.nm} se lleva todas las monedas del Botín.`, 'end', T.msg + 300, p.id, 1);
}

function squirrel(st, p) {
  // Por equipos, si va delante la pareja rival, se lo quita a quien más lleve de los dos
  const c0 = clasif(st)[0], lead = st.eq && c0.id !== p.id ? (c0.id === pareja(st, p.id) ? p : dupla(st, c0).sort((a, b) => b.cd.length - a.cd.length)[0]) : c0;
  const cards = shuffle(lead.cd.filter((c) => c !== 'escudo')).slice(0, Math.min(st.no ? 2 : 1, MAX_CARDS - p.cd.length));
  if (lead.id !== p.id && cards.length) {
    for (const c of cards) { lead.cd.splice(lead.cd.indexOf(c), 1); p.cd.push(c); }
    const [a, b] = cards.map((c) => CARDS[c].nm);
    pio(st, 'robo', p.id, lead.id);
    return say(st, 'Ardilla ladrona', b ? `Doble robo nocturno: la ardilla le quita ${a} y ${b} a ${lead.nm} y se los da a ${p.nm}.` : `La ardilla le quita ${a} a ${lead.nm} y se lo da a ${p.nm}.`, 'end', T.msg, p.id, 1);
  }
  gain(p, 2);
  return say(st, 'Ardilla ladrona', `No encuentra nada que robar y le deja 2 monedas a ${p.nm}.`, 'end', T.msg, p.id, 1);
}

function penalty(st, p) {
  const r = Math.random();
  if (r < 0.15 && p.cd.some((c) => c !== 'escudo')) {
    const c = pick(p.cd.filter((x) => x !== 'escudo'));
    p.cd.splice(p.cd.indexOf(c), 1);
    return say(st, '¡Gaviota ladrona!', `Una gaviota le quita a ${p.nm} su carta ${CARDS[c].nm}.`, 'end', T.msg, p.id, -1);
  }
  const n = 4;
  const got = loseToPot(st, p, n);
  if (got < 0) return say(st, '¡Escudo!', `El escudo de ${p.nm} para los pinchos.`, 'end', T.msg, p.id, 1);
  return say(st, `−${n} monedas`, `¡Ay! ${p.nm} se pincha con un cactus y pierde ${got}.`, 'end', T.msg, p.id, -1);
}

function chaos(st, p) {
  const ev = pick(['robin', 'todos', 'lluvia', 'swap']);
  if (ev === 'robin') {
    const s = ranking(st);
    const rich = s[0], poor = s[s.length - 1];
    if (rich.mo === poor.mo) return say(st, 'Caos: Robin Hood', 'Todos vais igual. Robin Hood se aburre y se va.', 'end', T.msg, p.id);
    const got = lose(st, rich, 5);
    if (got < 0) return say(st, 'Caos: Robin Hood', `Robin Hood intenta robar a ${rich.nm}, pero tiene escudo.`, 'end', T.msg, p.id);
    gain(poor, got);
    return say(st, 'Caos: Robin Hood', `${rich.nm} le da ${mon(got)} a ${poor.nm}.`, 'end', T.msg, p.id);
  }
  if (ev === 'todos') {
    st.pl.forEach((q) => loseToPot(st, q, 2));
    return say(st, 'Caos: tormenta tropical', 'Todos perdéis 2 monedas, que van al Botín (los escudos protegen).', 'end', T.msg, p.id, -1);
  }
  if (ev === 'lluvia') {
    st.pl.forEach((q) => gain(q, 3));
    return say(st, 'Caos: lluvia de monedas', '¡Todos ganáis 3 monedas!', 'end', T.msg, p.id, 1);
  }
  const q = pick(others(st, p.id));
  swapPlaces(p, q);
  return say(st, 'Caos: intercambio', `${p.nm} y ${q.nm} cambian de sitio.`, 'end', T.msg, p.id);
}

function swapPlaces(p, q) {
  const tmp = p.pos; p.pos = q.pos; q.pos = tmp;
  p.tr = []; q.tr = [];
}

// Si puede comprarlo: le llega y le cabe. El escudo que ya lleva puesto solo se renueva si está gastado
const vende = (st, p, c) => p.mo >= priceOf(st, c) && (c === 'escudo' && escudo(p) ? (p.es ?? ESC_R) < ESC_R : p.cd.length < MAX_CARDS);
// La tienda sigue abierta hasta que se sale o no se puede comprar nada más; ctx.cesta es lo comprado en esta visita
function shop(st, p, pass = false) {
  const b = st.ctx.cesta || [], o = Object.entries(CARDS).map(([v, c]) => ({ v, l: `${c.nm} · ${priceOf(st, v)}`, ok: vende(st, p, v) }));
  o.push({ v: 'salir', l: b.length ? (pass ? 'Seguir andando' : 'Salir de la tienda') : pass ? 'Seguir sin comprar' : 'Salir sin comprar', ok: true });
  ask(st, p.id, 'shop', o, { pass, steps: st.steps, ...(b.length ? { b } : {}) });
}

function challenge(st, p) {
  const o = rivales(st, p.id).map((q) => ({ v: q.id, l: `${q.nm} (${q.mo})` }));
  if (!o.length) return endTurn(st);
  ask(st, p.id, 'rival', o);
}

// Duelo de dados: un dado por cabeza y el número más alto se lleva unas monedas del otro. Se tiran solos. Con un único rival no hay nada que elegir
function retaDados(st, p) {
  const l = rivales(st, p.id);
  if (!l.length) return endTurn(st);
  if (l.length < 2) return duelo(st, l[0].id);
  ask(st, p.id, 'duelo', l.map((q) => ({ v: q.id, l: `${q.nm} (${q.mo})`, ...(escudo(q) ? { s: 'Lleva escudo: no pierde nada' } : {}) })));
}
function duelo(st, id) {
  const p = curPlayer(st);
  st.du = { n: (st.du?.n || 0) + 1, a: p.id, b: id, v: [1 + rnd(6), 1 + rnd(6)] };
  st.ph = 'duelo'; st.pr = null; st.until = Date.now() + T.duelo; st.after = 'duelo';
}
function finDuelo(st) {
  const p = byId(st, st.du.a), q = byId(st, st.du.b), [x, y] = st.du.v;
  if (x === y) return say(st, '¡Empate!', `Los dos dados sacan un ${x}: nadie paga.`, 'end', T.msg, p.id);
  const [w, l] = x > y ? [p, q] : [q, p], got = lose(st, l, DUELO);
  if (got < 0) return say(st, `¡${w.nm} gana el duelo!`, `Pero el escudo salva las monedas de ${l.nm}.`, 'end', T.msg, w.id, 1);
  gain(w, got);
  return say(st, `¡${w.nm} gana el duelo!`, got ? `Se lleva ${mon(got)} de ${l.nm}.` : `${l.nm} no tiene ni una moneda.`, 'end', T.msg, w.id, 1);
}

// Catapulta: tres de cada cuatro veces lanza hacia delante, a la zona siguiente, y si no hacia atrás. Nunca por encima de la Salida
function catapulta(st, p) {
  const atras = [], de = p.pos;
  for (let n = 6; n <= 10; n++) if (de - n > 0 && de < MAIN_N && usable(st, de - n)) atras.push(de - n);
  let n = 9 + rnd(7), to = ahead(st, de, n);
  while (n > 1 && Array.from({ length: n }, (_, k) => ahead(st, de, k + 1)).includes(0)) to = ahead(st, de, --n);
  const mal = atras.length && Math.random() < 0.25;
  if (mal) { to = pick(atras); n = de - to; }
  st.ctx.cat = [to, mal ? -n : n];
  say(st, '¡Catapulta!', mal ? `La catapulta se tuerce y ${p.nm} sale por los aires hacia atrás.` : `${p.nm} sale por los aires hacia otra parte de la isla.`, 'vuela', T.short, p.id, mal ? -1 : 1);
  st.msg.va = to;
}
function vuela(st, now) {
  const p = curPlayer(st), [to] = st.ctx.cat;
  st.cat = { n: (st.cat?.n || 0) + 1, p: p.id, de: p.pos, a: to };
  p.pos = to; p.tr = [];
  st.ph = 'vuelo'; st.pr = null; st.until = now + T.vuelo; st.after = 'cae';
}
// Al caer coge lo que haya (cofre, monedas) y, si hay una trampa de otro, le pilla; la casilla no hace nada más
function cae(st) {
  const p = curPlayer(st), n = st.ctx.cat[1];
  toast(st, n > 0 ? `${p.nm} aterriza ${n} casillas más adelante` : `${p.nm} aterriza ${-n} casillas más atrás`);
  pickCoins(st, p, p.pos);
  chestAt(st, p, p.pos);
  st.auto = true;
  land(st);
}

// Loro vendedor: un objeto sorpresa por la mitad de lo que valen de media en la tienda (y con mercadillo, la mitad de eso)
export const precioLoro = (st) => { const l = Object.keys(CARDS); return Math.max(1, Math.round(l.reduce((a, c) => a + priceOf(st, c), 0) / l.length / 2)); };
function loro(st, p) {
  const v = precioLoro(st), cabe = p.cd.length < MAX_CARDS;
  if (cabe && p.mo >= v) return ask(st, p.id, 'loro', [{ v: 'si', l: `Comprar · ${v}` }, { v: 'no', l: 'No, gracias' }], { px: v });
  gain(p, 2);
  return say(st, 'Loro vendedor', cabe ? `A ${p.nm} no le llega para comprar nada. El loro le da 2 monedas y se va.` : `A ${p.nm} no le caben más objetos. El loro le da 2 monedas y se va.`, 'end', T.msg, p.id, 1);
}

function spin(st, k, o, i) {
  st.roul = { n: (st.roul?.n || 0) + 1, k, o, i };
  st.ph = 'roul';
  st.pr = null;
  st.until = Date.now() + T.roul;
  st.after = 'mgintro';
}

// Reto 1 contra 1: la ruleta decide la apuesta.
function startRoulette(st) {
  const i = rnd(BETS.length);
  st.ctx.bet = BETS[i];
  spin(st, 'bet', BETS.map(String), i);
}

// Minijuegos que se pueden jugar en un modo, quitando los desactivados en la sala
// Con dos jugadores, y en los Retos, «todos contra todos» es un 1 contra 1.
const poolOf = (st, mode) => (mode === 'todos' && (st.ctx?.rival || st.pl.length < 3 || st.ctx?.de?.length === 2) ? '1v1' : mode);
const gamesFor = (st, m0, mode = poolOf(st, m0)) => MINIGAMES.filter((m) => !m.wip && !st.op.off.includes(m.id) && m.md.includes(mode));

// Fiesta: la ruleta decide el modo entre los que tienen algún minijuego (la mitad de las veces, todos contra todos).
function startModeRoulette(st) {
  const n = st.pl.length;
  // Un modo del que ya han salido todos los juegos descansa mientras a otro le quede alguno sin salir en esta partida
  const ya = st.jg || {}, has = (m) => gamesFor(st, m), all = (st.eq ? ['2v2', 'todos'] : n >= 4 ? ['todos', '2v2', '1vN'] : n === 3 ? ['todos', '1vN'] : ['todos']).filter((m) => has(m).length);
  const fresh = all.filter((m) => has(m).some((g) => !ya[g.id])), av = fresh.length ? fresh : all;
  if (av.length < 2) { st.ctx.mode = av[0] || 'todos'; return startMinigameIntro(st); }
  // Con tres modos, la mitad de la rueda es para el primero; con dos (siendo tres), mitad y mitad
  const [a, b, c] = av, keys = c ? [a, b, a, c] : [a, b, a, b];
  const lab = { todos: 'Todos', '2v2': '2 vs 2', '1vN': `1 vs ${n - 1}` };
  const i = rnd(keys.length);
  st.ctx.mode = keys[i];
  spin(st, 'mode', keys.map((k) => lab[k]), i);
}

// Sale uno de los que menos han salido en la partida (st.jg los cuenta), nunca el último, y mejor uno que haga tiempo que no se juega en este aparato
// (st.hace: los últimos jugados aquí, del más reciente al más antiguo; lo pone la pantalla al empezar)
function nextGame(st, mode) {
  const forced = st.mgForce && MINIGAMES.find((m) => m.id === st.mgForce);
  if (forced) return forced;
  let can = gamesFor(st, mode).map((m) => m.id);
  // Si se han quitado todos los que valen para este modo (un Reto sin ninguno de 1 contra 1, por ejemplo), sale uno de los de siempre
  if (!can.length) can = ['ya', 'comba', 'lava', 'saco'];
  const ya = st.jg || (st.jg = {}), hace = Array.isArray(st.hace) ? st.hace : [], oth = can.filter((x) => x !== st.mgLast);
  if (oth.length) can = oth;
  const min = Math.min(...can.map((x) => ya[x] || 0)), cuando = (x) => { const i = hace.indexOf(x); return i < 0 ? 1e3 : i; };
  // De los que menos han salido, la mitad que hace más que no se juega, y de esa mitad, uno al azar
  const l = shuffle(can.filter((x) => (ya[x] || 0) === min)).sort((x, y) => cuando(y) - cuando(x));
  const id = pick(l.slice(0, Math.max(1, Math.ceil(l.length / 2))));
  ya[id] = (ya[id] || 0) + 1; st.mgLast = id;
  return MINIGAMES.find((m) => m.id === id);
}

// Versión sorpresa: de vez en cuando (y como muy tarde, al quinto minijuego sin ninguna)
function surprise(st, g) {
  if (st.vrForce !== undefined) return st.vrForce ? 1 : 0;
  if (!g.vr || !st.op.sp) return 0;
  st.nv = (st.nv || 0) + 1;
  if (Math.random() > 0.12 + 0.18 * (st.nv - 1)) return 0;
  st.nv = 0;
  return 1;
}

// Las parejas de un 2 contra 2: las de los equipos o, como se haya elegido en la sala, siempre las mismas, rotando o al azar. Dentro de cada una, el sitio de cada persona cambia
function dosYdos(st, ids) {
  const l = st.eq || (st.op.pj === 2 ? parejas(st.pl, st.op.pa) : st.op.pj === 1 ? parejas(st.pl, st.rp = ((st.rp ?? rnd(3)) + 1) % 3) : null), z = shuffle([...ids]);
  return l ? l.map((t) => shuffle([...t])) : [z.slice(0, 2), z.slice(2, 4)];
}

// ---------- Torneo de minijuegos ----------
// Sin tablero ni turnos: la ruleta dice cómo se juega, se juega, se suman los puntos (mo) y sale la clasificación. rd es el número del minijuego
function torneo(st) {
  // En los de uno contra los demás va quien menos veces haya ido y, entre esas personas, quien lleve más puntos
  const so = st.so || (st.so = {}), solo = [...clasif(st)].sort((a, b) => (so[a.id] || 0) - (so[b.id] || 0))[0].id;
  st.ctx = { fs: { solo, src: 'torneo' } };
  if (st.rd === st.goal.v && st.goal.v > 1 && !st.rf) {
    st.rf = 1;
    say(st, '¡Recta final!', 'Es el último minijuego. ¡Todo puede cambiar!', 'fmode', T.recta, null, 1);
    st.msg.k = 'recta';
    return;
  }
  say(st, `Minijuego ${st.rd} de ${st.goal.v}`, st.pl.length > 2 ? '¡La ruleta decide cómo se juega!' : '¡A por los puntos!', 'fmode', T.short + 300, null, 1);
}
// Al acabar cada uno. Después del último, si hay empate en cabeza, otro más solo para quienes empatan (tres como mucho)
function cierraJuego(st) {
  if (st.mg?.src !== 'desempate') st.rd++;
  if (st.rd <= st.goal.v) return roundSummary(st);
  const v = valor(st, clasif(st)[0]), l = clasif(st).filter((p) => valor(st, p) === v);
  if (l.length <= (st.eq ? 2 : 1) || (st.nd || 0) >= 3) return finish(st, clasif(st)[0]);
  st.nd = (st.nd || 0) + 1;
  st.ctx = { de: l.map((p) => p.id), mode: st.eq ? '2v2' : 'todos', fs: { solo: null, src: 'desempate' } };
  say(st, '¡Desempate!', st.eq ? `Las dos parejas empatan a ${pts(v)}. Un minijuego más: quien lo gane se lleva el torneo.` : `${list(l.map((p) => p.nm))} empatan a ${pts(v)}. Un minijuego más: quien lo gane se lleva el torneo.`, 'mgintro', T.msg + 1200, null, 1);
}

function startMinigameIntro(st) {
  const g = nextGame(st, st.ctx.rival ? 'todos' : st.ctx.mode || 'todos');
  let mode, tm, bet = 0, src;
  if (st.ctx.rival) {
    mode = 'reto'; src = 'reto'; bet = st.ctx.bet;
    tm = [[curPlayer(st).id], [st.ctx.rival]];
  } else {
    const fs = st.ctx.fs || { solo: curPlayer(st).id, src: 'fiesta' };
    mode = st.ctx.mode || 'todos'; src = fs.src;
    const ids = st.ctx.de || st.ord.filter((id) => byId(st, id));   // de: quienes desempatan un torneo
    if (mode === '2v2') tm = dosYdos(st, ids); else if (mode === '1vN') { const solo = g.sec ? pick(ids) : fs.solo; tm = [[solo], ids.filter((id) => id !== solo)]; }   // si el papel es secreto, le toca a cualquiera
    else { if (mode !== 'jefe') mode = 'todos'; tm = ids.map((id) => [id]); }
  }
  const ids = tm.flat(), vr = surprise(st, g), bots = ids.every((id) => byId(st, id)?.ty === 'bot');   // entre dos bots no hay nada que explicar
  if (mode === '1vN' && esTorneo(st)) st.so[tm[0][0]] = (st.so[tm[0][0]] || 0) + 1;
  st.mg = { n: (st.mg?.n || 0) + 1, id: g.id, mode, tm, bet, src, res: null, prac: false, gu: st.op.pr && !bots ? 1 : 0, vr, lv: st.op.bd, ...(g.sec && mode === '1vN' ? { sec: 1 } : {}), ...(bots ? { bb: 1 } : {}), ...(sabida(st, ids, g.id, vr) ? { co: 1 } : {}) };
  // En un Reto, quien no juega dice quién va a ganar: los bots, al azar; la gente, desde su móvil (ver act)
  const miran = mode === 'reto' ? st.pl.filter((p) => !ids.includes(p.id)) : [];
  if (miran.length) st.mg.ap = Object.fromEntries(miran.filter((p) => p.ty === 'bot').map((p) => [p.id, pick(ids)]));
  st.ph = 'mgintro';
  st.pr = null;
  st.until = Date.now() + (bots ? (miran.some((p) => p.ty !== 'bot') ? T.bots1 : T.bots) : st.mg.gu ? guiaMs(st.mg) : T.mgintro + (vr ? 2200 : 0));
  st.after = 'mg';
}

// Entrenamiento: un minijuego suelto, sin tablero ni monedas. rol: 'todos', 'par' (los que juegan, juntos), 'riv' (uno en cada pareja), 'uno',
// 'bueno' (el malo es un bot) o el identificador de quien hace de malo.
/** Lo que dura la explicación (demo.js): 20 segundos, y 30 en los de uno contra los demás, que enseñan las dos partes; 8 si ya lo conocen quienes lo van a jugar. «Saltar» la acorta. */
export const guiaMs = (mg) => (mg.co ? T.corta : mg.mode === '1vN' ? T.guia1 : T.guia);
/** Cómo se apunta un minijuego ya jugado: su identificador, y con un asterisco su versión sorpresa. */
export const sabeKey = (id, vr) => (vr ? id + '*' : id);
// ¿Lo conocen ya todas las personas que lo van a jugar? st.sb: lo que ha jugado cada una, según su móvil (lo pone la pantalla)
function sabida(st, ids, id, vr) {
  const g = ids.filter((x) => byId(st, x)?.ty !== 'bot');
  return g.length > 0 && g.every((x) => Array.isArray(st.sb?.[x]) && st.sb[x].includes(sabeKey(id, vr)));
}

export function trainGame(players, o) {
  // 1 contra 1: los dos que juegan, o uno contra un bot
  const duo = String(o.rol).split('|');   // «id|id»: esos dos, y los demás miran
  if (duo.length > 1) players = players.filter((p) => p.ty !== 'bot' || duo.includes(p.id));
  if (o.rol === 'uno') players = [...players].sort((a, b) => (a.ty === 'bot') - (b.ty === 'bot')).slice(0, 2);
  const st = newGame(players, GOALS[1], { bd: o.lv }), hum = players.filter((p) => p.ty !== 'bot').map((p) => p.id), bots = players.filter((p) => p.ty === 'bot').map((p) => p.id);
  let mode = 'todos', tm = players.map((p) => [p.id]);
  if (duo.length > 1) tm = duo.map((id) => [id]);
  else if (o.rol === 'par' || o.rol === 'riv') {
    const l = o.rol === 'par' || hum.length !== 2 ? [...hum, ...bots] : [hum[0], bots[0], hum[1], bots[1]];
    mode = '2v2'; tm = [l.slice(0, 2), l.slice(2, 4)];
  } else if (o.rol === 'jefe') mode = 'jefe'; else if (o.rol !== 'todos' && o.rol !== 'uno') {
    const sec = MINIGAMES.find((m) => m.id === o.id)?.sec, solo = o.rol === 'azar' ? pick([...hum, ...bots]) : o.rol === 'bueno' ? (sec && bots.length ? pick(bots) : bots[0]) || hum[hum.length - 1] : o.rol;
    mode = '1vN'; tm = [[solo], players.map((p) => p.id).filter((id) => id !== solo)];
  }
  st.ph = 'mg'; st.msg = null; st.tr = 1;
  st.mg = { n: o.n, id: o.id, mode, tm, bet: 0, src: 'fiesta', res: null, prac: false, vr: o.vr ? 1 : 0, lv: st.op.bd, ...(mode === '1vN' && MINIGAMES.find((m) => m.id === o.id)?.sec ? { sec: 1 } : {}) };
  return st;
}

function startMinigame(st) {
  const all = st.mg.tm.flat().map((id) => byId(st, id));
  // Si solo juegan bots no hace falta verlo: se decide al azar.
  if (all.every((p) => !p || p.ty === 'bot')) return resolveMinigame(st, st.mg.tm.map((_, i) => i).sort(() => Math.random() - 0.5), null, Math.random() < 0.7);
  st.ph = 'mg';
  st.pr = null;
}

// Monedas que gana cada jugador según la clasificación de equipos (rank: índices de st.mg.tm del mejor al peor).
// pos (opcional) es el puesto de cada entrada de rank, por ejemplo [1, 2, 2, 4]: los empatados comparten puesto
// y se reparten a partes iguales los premios de los puestos que ocupan, redondeando hacia arriba.
export function validPos(rank, pos) {
  return Array.isArray(rank) && Array.isArray(pos) && pos.length === rank.length && pos[0] === 1 && pos.every((p, i) => i === 0 || p === pos[i - 1] || p === i + 1);
}
// Contra el cangrejo gigante, rank va de quien más ha ayudado a quien menos, y ok dice si lo han vencido.
export function mgPrizes(mg, rank, pos = null, ok = rank.ok) {
  const pz = {};
  const tm = mg.tm;
  const ps = validPos(rank, pos) ? pos : rank.map((_, i) => i + 1);
  const tie = ps[1] === 1;   // empate en cabeza
  if (mg.mode === 'jefe') { const mas = Math.ceil(JEFE[1] / ps.filter((x) => x === 1).length); rank.forEach((ti, i) => { pz[tm[ti][0]] = ok ? JEFE[0] + (ps[i] === 1 ? mas : 0) : 0; }); return pz; }
  if (mg.src === 'desempate') { tm.forEach((ids, ti) => ids.forEach((id) => { pz[id] = !tie && ti === rank[0] ? 1 : 0; })); return pz; }   // un punto: el que decide
  if (mg.mode === 'reto') { pz[tm[rank[0]][0]] = tie ? 0 : mg.bet; pz[tm[rank[1]][0]] = tie ? 0 : -mg.bet; return pz; }
  if (mg.mode === 'todos') {
    const t = FFA_PRIZES[tm.length] || FFA_PRIZES[4];
    rank.forEach((ti, i) => {
      let a = i, b = i, sum = 0;
      while (a > 0 && ps[a - 1] === ps[i]) a--;
      while (b < rank.length - 1 && ps[b + 1] === ps[i]) b++;
      for (let k = a; k <= b; k++) sum += t[k] || 0;
      pz[tm[ti][0]] = Math.ceil(sum / (b - a + 1));
    });
    return pz;
  }
  if (mg.mode === '2v2') { tm.forEach((ids, ti) => ids.forEach((id) => { pz[id] = tie ? Math.ceil(TEAM_PRIZE / 2) : ti === rank[0] ? TEAM_PRIZE : 0; })); return pz; }
  const soloWin = rank[0] === 0;
  pz[tm[0][0]] = tie ? Math.ceil(SOLO_PRIZE / 2) : soloWin ? SOLO_PRIZE : 0;
  tm[1].forEach((id) => { pz[id] = tie ? Math.ceil(TRIO_PRIZE / 2) : soloWin ? 0 : TRIO_PRIZE; });
  return pz;
}

const tm4 = (mg) => mg.tm.length > 2;   // quedar segundo solo tiene gracia si hay más de dos
export function validRank(mg, v) {
  const n = mg.tm.length;
  return Array.isArray(v) && v.length === n && v.every((x) => Number.isInteger(x) && x >= 0 && x < n) && new Set(v).size === n;
}

function resolveMinigame(st, rank, pos = null, ok = false) {
  const mg = st.mg;
  if (!validPos(rank, pos)) pos = null;
  st.mgT = st.tn?.n || 0;
  if (mg.mode === 'jefe') return finJefe(st, rank, pos, !!ok);
  const pz = mgPrizes(mg, rank, pos);
  const tie = !!pos && pos[1] === 1;
  const res = pos ? { rank, pz, pos } : { rank, pz };
  const to = esTorneo(st), after = to ? 'tclose' : mg.src === 'ronda' ? 'rclose' : 'end';   // la Fiesta de fin de ronda no pasa el turno: cierra la ronda
  const names = (ids) => list(ids.map((id) => byId(st, id)?.nm || '?'));
  if (!tie) { for (const id of mg.tm[rank[0]]) mis(st, id, mg.mode === 'reto' ? 'reto' : 'gana'); if (mg.mode !== 'reto') for (const id of mg.tm[rank[rank.length - 1]]) mis(st, id, 'ultimo'); }
  const win = mg.tm[rank[0]];
  // Quién lleva una racha de minijuegos ganados
  if (!st.ra) st.ra = {};
  for (const id of mg.tm.flat()) st.ra[id] = !tie && win.includes(id) ? (st.ra[id] || 0) + 1 : 0;
  for (const id of win) if (!tie && st.ra[id] > 1) { const q = stat(st, id); q.rm = Math.max(q.rm || 0, st.ra[id]); }
  const ra = win.find((id) => st.ra[id] > 1); if (ra) pio(st, 'racha', ra, null, st.ra[ra]);
  // Para las misiones de la cuenta: qué minijuegos ha jugado cada uno y cómo le ha ido
  mg.tm.forEach((ids, ti) => ids.forEach((id) => {
    const k = rank.indexOf(ti), gana1 = k === 0 && !tie;
    cu(st, id, 'mini');
    cu(st, id, 'j_' + mg.id);
    if (mg.vr) cu(st, id, 'sorp');
    if (mg.mode === 'reto') cu(st, id, 'reta');
    if (mg.mode === 'todos' && tm4(mg) && (pos ? pos[k] : k + 1) <= 2) mis(st, id, 'dos');
    if (gana1) anota(st, id, mg.mode === 'reto' ? 're' : 'mg');
    if (ids.length > 1) { cu(st, id, 'equipo'); if (gana1) { cu(st, id, 'gequipo'); anota(st, id, 'ge'); } }
    if (mg.mode === '1vN' && ids.length === 1 && gana1) cu(st, id, 'solo');
  }));
  if (mg.mode === 'reto') {
    const w = byId(st, win[0]), l = byId(st, mg.tm[rank[1]][0]);
    if (tie) { mg.res = res; return say(st, '¡Empate en el reto!', 'Nadie paga nada.', after, T.msg + 400, null, 0); }
    const paid = Math.min(mg.bet, l.mo);
    l.mo -= paid;
    lost(st, l, paid);
    gain(w, paid);
    pz[w.id] = paid; pz[l.id] = -paid;
    mg.res = res;
    const extra = paid < mg.bet ? ` (no le llegaba para las ${mg.bet})` : '';
    const ac = Object.keys(mg.ap || {}).filter((id) => mg.ap[id] === w.id && byId(st, id));   // quienes han acertado
    for (const id of ac) { gain(byId(st, id), ACIERTO); mis(st, id, 'acierta'); }
    say(st, `¡${w.nm} gana el reto!`, `${l.nm} le paga ${mon(paid)}${extra}.${ac.length ? ` Por acertar, +${ACIERTO} monedas para ${names(ac)}.` : ''}`, after, T.msg + (ac.length ? 900 : 400), w.id, 1);
    if (ac.length) st.msg.ac = ac;
    return;
  }
  for (const [id, v] of Object.entries(pz)) { const p = byId(st, id); if (p && v > 0) { gain(p, v); if (!to) cu(st, id, 'monmg', v); } }
  mg.res = res;
  if (mg.src === 'desempate') return tie ? say(st, '¡Empate otra vez!', 'Hace falta otro minijuego.', after, T.msg + 400, null, 1) : win.length > 1 ? say(st, `¡${names(win)} ganan el desempate!`, 'El torneo es suyo.', after, T.msg + 400, win[0], 1) : say(st, `¡${names(win)} gana el desempate!`, 'El torneo es suyo.', after, T.msg + 400, win[0], 1);
  if (mg.mode === 'todos') {
    const parts = rank.map((ti) => mg.tm[ti][0]).filter((id) => pz[id] > 0).map((id) => `${byId(st, id).nm} +${pz[id]}`);
    if (to) {
      if (tie) return say(st, '¡Empate!', `${names(rank.filter((_, i) => pos[i] === 1).map((ti) => mg.tm[ti][0]))} se reparten los puntos. ${parts.join(' · ')} puntos.`, after, T.msg + 700, null, 1);
      return say(st, `¡${byId(st, win[0]).nm} gana el minijuego!`, `${parts.join(' · ')} puntos.`, after, T.msg + 400, win[0], 1);
    }
    if (tie) {
      const firsts = rank.filter((_, i) => pos[i] === 1).map((ti) => mg.tm[ti][0]);
      return say(st, '¡Empate!', `${names(firsts)} se reparten el premio. ${parts.join(' · ')} monedas.`, after, T.msg + 900, null, 1);
    }
    return say(st, `¡${byId(st, win[0]).nm} gana la fiesta!`, `${parts.join(' · ')} monedas.`, after, T.msg + 600, win[0], 1);
  }
  // Los puntos del torneo, y por equipos, lo que entra en la bolsa de la pareja
  if (to && tie) return say(st, '¡Empate!', mg.mode === '2v2' ? `Os repartís los puntos: +${pz[win[0]]} para cada persona.` : `Os repartís los puntos: ${byId(st, mg.tm[0][0]).nm} +${pz[mg.tm[0][0]]} y el equipo +${pz[mg.tm[1][0]]} para cada persona.`, after, T.msg + 600, null, 1);
  if (to && mg.mode === '2v2') return say(st, `¡Ganan ${names(win)}!`, st.eq ? `+${TEAM_PRIZE * 2} puntos para la pareja.` : `+${TEAM_PRIZE} puntos para cada persona.`, after, T.msg + 400, win[0], 1);
  if (to) return rank[0] === 0 ? say(st, `¡${byId(st, win[0]).nm} puede con todos!`, `Gana en solitario y se lleva ${SOLO_PRIZE} puntos.`, after, T.msg + 400, win[0], 1) : say(st, '¡Gana el equipo!', `${names(win)}: +${TRIO_PRIZE} puntos para cada persona.`, after, T.msg + 400, win[0], 1);
  if (st.eq && mg.mode === '2v2') return tie ? say(st, '¡Empate!', `Os repartís el premio: +${pz[win[0]] * 2} monedas para cada pareja.`, after, T.msg + 600, null, 1) : say(st, `¡Ganan ${names(win)}!`, `+${TEAM_PRIZE * 2} monedas para la bolsa de la pareja.`, after, T.msg + 600, win[0], 1);
  if (tie && mg.mode === '2v2') return say(st, '¡Empate!', `Os repartís el premio: +${pz[win[0]]} monedas para cada uno.`, after, T.msg + 600, null, 1);
  if (tie) return say(st, '¡Empate!', `Os repartís el premio: ${byId(st, mg.tm[0][0]).nm} +${pz[mg.tm[0][0]]} y el equipo +${pz[mg.tm[1][0]]} cada uno.`, after, T.msg + 900, null, 1);
  if (mg.mode === '2v2') return say(st, `¡Ganan ${names(win)}!`, `+${TEAM_PRIZE} monedas para cada uno.`, after, T.msg + 600, win[0], 1);
  if (rank[0] === 0) return say(st, `¡${byId(st, win[0]).nm} puede con todos!`, `Gana en solitario y se lleva ${SOLO_PRIZE} monedas.`, after, T.msg + 600, win[0], 1);
  return say(st, '¡Gana el equipo!', `${names(win)}: +${TRIO_PRIZE} monedas cada uno.`, after, T.msg + 600, win[0], 1);
}

// Se acabó la pelea con el cangrejo gigante: si lo han vencido cobran todos, y quien más ha ayudado, un poco más
function finJefe(st, rank, pos, ok) {
  const mg = st.mg, pz = mgPrizes(mg, rank, pos, ok), ps = pos || rank.map((_, i) => i + 1), l = rank.filter((_, i) => ps[i] === 1).map((ti) => mg.tm[ti][0]), after = mg.src === 'ronda' ? 'rclose' : mg.src === 'turno' ? 'turn' : 'end';
  for (const id of mg.tm.flat()) { cu(st, id, 'mini'); cu(st, id, 'j_' + mg.id); if (ok) { cu(st, id, 'jefe'); mis(st, id, 'gana'); const p = byId(st, id); if (p) { gain(p, pz[id]); cu(st, id, 'monmg', pz[id]); } } }
  mg.res = { rank, pz, ok: ok ? 1 : 0, ...(pos ? { pos } : {}) };
  if (!ok) { pio(st, 'jefeno'); return say(st, '¡El cangrejo se escapa!', st.kr && st.kr.n < VECES ? 'Se vuelve al mar muerto de risa y esta vez no cobra nadie. ¡Pero aún puede volver!' : 'Se vuelve al mar muerto de risa y esta vez no cobra nadie.', after, T.msg + 1200, null, -1); }
  const mas = pz[l[0]] - JEFE[0], q = list(l.map((id) => byId(st, id)?.nm || '?')); pio(st, 'jefesi', l[0]);
  say(st, '¡Cangrejo vencido!', l.length > 1 ? `+${JEFE[0]} monedas para cada persona y ${mas} más para ${q}, que son quienes más han ayudado.` : `+${JEFE[0]} monedas para cada persona y ${mas} más para ${q}, que es quien más ha ayudado.`, after, T.msg + 1800, null, 1);
}

// Partidas guardadas con el tablero anterior (130 casillas en el camino principal): los atajos han cambiado de número.
const MAP = 2, OLD_N = 130;
function newMap(st) {
  const f = (i) => (typeof i === 'number' ? Math.max(0, Math.min(BOARD.length - 1, i >= OLD_N ? i + MAIN_N - OLD_N : i)) : i);
  st.mp = MAP;
  for (const p of st.pl || []) { p.pos = f(p.pos); if (p.tr) p.tr = p.tr.map(f); }
  for (const t of st.traps || []) t.pos = f(t.pos);
  if (st.chest) st.chest.pos = f(st.chest.pos);
  if (st.pot) st.pot.pos = f(st.pot.pos);
  if (Array.isArray(st.cn)) st.cn = st.cn.map(([i, v]) => [f(i), v]);
  if (st.ev && st.ev.a) st.ev.a = st.ev.a.map(f);
  if (st.ctx && st.ctx.br !== undefined) st.ctx.br = f(st.ctx.br);
  if (st.pr && st.pr.k === 'branch') for (const o of st.pr.o) o.v = f(o.v);
}

// Avanza fases con tiempo. Devuelve true si cambió algo. Por equipos, después de cada cosa se iguala la bolsa de cada pareja.
export function tick(st, now = Date.now()) { const r = avanza(st, now); if (r) bolsa(st); return r; }
function avanza(st, now) {
  if (st && !st.op) st.op = cleanOpts();   // partidas guardadas de antes
  if (st && st.mp !== MAP) newMap(st);
  if (!st || st.ph === 'over' || st.ph === 'ask' || st.ph === 'mg' || st.ph === 'lobby') return false;
  if (now < st.until) return false;
  if (st.ph === 'move') {
    if (st.steps > 0) {
      const r = stepOnce(st);
      if (r === 'wait' || r === 'done') return true;
      const w = st.fin ? null : winner(st);
      if (w) { finish(st, w); return true; }
      st.until = now + (quick(st) ? 200 : T.step);
      return true;
    }
    land(st);
    return true;
  }
  const w = st.fin ? null : winner(st);
  if (w && st.ph === 'msg' && st.after !== 'turn') { finish(st, w); return true; }
  const after = st.after;
  st.after = null;
  switch (after) {
    case 'turn': startTurn(st); break;
    case 'turn2': turnPrompt(st, curPlayer(st)); break;
    case 'end': endTurn(st); break;
    case 'land': land(st); break;
    case 'move': st.ph = 'move'; st.until = now; cobraDado(st); break;
    case 'zipend': {
      const p = curPlayer(st);
      if (cruza(st, p)) break;
      say(st, '¡Tirolina!', st.goal.k === 'vu' ? `${p.nm} llega volando a la salida: vuelta ${dadas(st, p)} completa y ${PASS_BONUS} monedas.` : `${p.nm} llega volando a la salida y cobra ${PASS_BONUS} monedas.`, 'end', T.msg, p.id, 1);
      break;
    }
    case 'auto': st.ph = 'move'; st.steps = st.ctx.am.n; st.dir = st.ctx.am.dir; st.auto = true; st.until = now; break;
    case 'duelo': finDuelo(st); st.msg.lw = 1; break;
    case 'vuela': vuela(st, now); break;
    case 'cae': cae(st); break;
    case 'rclose': closeRound(st); break;
    case 'torneo': torneo(st); break;
    case 'tclose': cierraJuego(st); break;
    case 'mgintro': startMinigameIntro(st); break;
    case 'fmode': startModeRoulette(st); break;
    case 'mg': startMinigame(st); break;
    case 'isle': isleEvent(st); break;
    case 'precios': subenPrecios(st); break;
    case 'award': nextAward(st, now); break;
    default: endTurn(st);
  }
  return true;
}

// Al salir de la tienda se cuenta todo lo comprado y se sigue andando (si solo pasaba por ella) o se acaba el turno
function cierraTienda(st, p, pass) {
  const l = (st.ctx.cesta || []).map((c) => CARDS[c].nm), [a, b, c] = l;   // tres como mucho: lo que cabe
  delete st.ctx.cesta;
  if (b) pio(st, 'compra', p.id);
  if (a) return say(st, 'Tienda', c ? `${p.nm} compra ${a}, ${b} y ${c}.` : b ? `${p.nm} compra ${a} y ${b}.` : `${p.nm} compra ${a}.`, pass ? 'move' : 'end', T.short + (l.length - 1) * 500, p.id, 1);
  if (!pass) return say(st, 'Tienda', `${p.nm} se va sin comprar.`, 'end', T.short, p.id);
  st.ph = 'move'; st.pr = null; st.until = Date.now();
}

// Acción de un jugador (o de la tablet en nombre de alguien). Devuelve true si se aceptó.
export function act(st, pid, a) { const r = actua(st, pid, a); if (r) bolsa(st); return r; }
function actua(st, pid, a) {
  if (!st || !a) return false;
  if (a.k === 'mgres') {
    if (st.ph !== 'mg' || pid !== '#host') return false;
    if (!validRank(st.mg, a.v)) return false;
    // Datos del minijuego para los premios finales (puñetazos y pisotones)
    if (a.s && typeof a.s === 'object') for (const p of st.pl) {
      const d = a.s[p.id];
      if (!d || typeof d !== 'object') continue;
      for (const k of ['pu', 'st']) { const v = Math.floor(Number(d[k])); if (v > 0 && v < 1e5) { stat(st, p.id)[k] += v; cu(st, p.id, k, v); } }
    }
    resolveMinigame(st, a.v, a.p, a.w);
    return true;
  }
  if (a.k === 'mis') return st.ms?.[pid]?.i === a.i && eligeMision(st, pid, a.v);
  // Quien no juega el Reto dice quién va a ganar mientras se presenta. Se puede cambiar de idea hasta que empieza
  if (a.k === 'apu') {
    const mg = st.ph === 'mgintro' && st.mg?.mode === 'reto' ? st.mg : null, ids = mg ? mg.tm.flat() : [];
    if (!mg || mg.n !== a.n || !byId(st, pid) || ids.includes(pid) || !ids.includes(a.v)) return false;
    mg.ap = { ...mg.ap, [pid]: a.v };
    return true;
  }
  const pr = st.pr;
  if (st.ph !== 'ask' || !pr) return false;
  if (pid !== '#host' && pid !== pr.p) return false;
  if (a.pid !== undefined && a.pid !== pr.id) return false;
  const opt = pr.o.find((o) => o.v === a.v);
  if (!opt || opt.ok === false) return false;
  const p = byId(st, pr.p);
  const use = (c) => { p.cd.splice(p.cd.indexOf(c), 1); mis(st, p.id, 'usa'); };
  switch (pr.k) {
    case 'turn':
      if (a.v === 'roll') { const f = st.ctx.dbl ? [] : st.ctx.tr || []; rollDice(st, st.ctx.dbl ? 1 : dados(st) - f.length, f); }
      else if (a.v === 'dado2') {
        use('dado2'); st.ctx.dx = (st.ctx.dx || 0) + 1;
        toast(st, `${p.nm} usa un Dado extra: tira ${dados(st)} dados`, 'obj');
        turnPrompt(st, p);
      } else if (a.v === 'trucado') {
        use('trucado');
        const ya = suma(st.ctx.tr || []);   // con dos trucados se suman los dos números
        ask(st, p.id, 'truc', Array.from({ length: TRUCO }, (_, i) => ({ v: i + 1, ...(st.ctx.dx ? {} : { c: espera(st, p, ya + i + 1) }) })), { n: 1, ...(ya ? { y: ya } : {}) });
      } else if (a.v === 'robo') {
        use('robo');
        ask(st, p.id, 'target', rivales(st, p.id).map((q) => ({ v: q.id, l: `${q.nm} (${q.mo})`, ok: q.mo > 0, ...(escudo(q) ? { s: 'Lleva escudo: el robo falla' } : {}) })));
      } else if (a.v === 'trampa') {
        use('trampa');
        st.traps.push({ pos: p.pos, by: p.id });
        say(st, 'Trampa puesta', `${p.nm} deja una trampa en su casilla.`, 'turn2', T.short, p.id);
      } else if (a.v === 'cambio') {
        use('cambio');
        ask(st, p.id, 'swap', rivales(st, p.id).map((q) => ({ v: q.id, l: q.nm, s: `Está en: ${SQ[tileT(st, q.pos)].nm}`, ok: q.pos !== p.pos })));
      }
      return true;
    case 'truc':
      st.ctx.tr = [...(st.ctx.tr || []), ...caras(a.v)];
      toast(st, `${p.nm} usa un Dado trucado: sacará un ${a.v}`, 'obj');
      turnPrompt(st, p);
      return true;
    case 'target': {
      const q = byId(st, a.v);
      const [quita, suyo] = ROBO[subidas(st)], got = steal(st, q, p, quita, suyo), mine = Math.min(suyo, got);
      if (got < 0) say(st, '¡Escudo!', `${q.nm} lleva escudo. El robo falla.`, 'turn2', T.msg, p.id, -1);
      else pio(st, 'robo', p.id, q.id), say(st, 'Robo', `${p.nm} le roba ${mon(got)} a ${q.nm}: ${mine} para su bolsillo${got > mine ? ` y ${got - mine} al Botín` : ''}.`, 'turn2', T.msg, p.id, 1);
      return true;
    }
    case 'swap': {
      const q = byId(st, a.v);
      swapPlaces(p, q);
      say(st, 'Cambiazo', `${p.nm} y ${q.nm} cambian de sitio.`, 'turn2', T.msg, p.id);
      return true;
    }
    case 'branch':
      st.ctx.br = a.v;
      if (a.v !== 'zip' && a.v !== nxOf(st, p.pos)[0]) mis(st, p.id, 'atajo');
      st.ph = 'move';
      st.pr = null;
      st.until = Date.now();
      return true;
    case 'shop': {
      if (a.v === 'salir') { cierraTienda(st, p, pr.pass); return true; }
      anota(st, p.id, 'gs', priceOf(st, a.v));
      p.mo -= priceOf(st, a.v);
      apunta(st, a.v);
      if (a.v !== 'escudo') p.cd.push(a.v); else { if (!escudo(p)) p.cd.push(a.v); p.es = ESC_R + 1; }   // comprarlo otra vez lo renueva; el turno de la compra no cuenta
      mis(st, p.id, 'compra');
      st.ctx.cesta = [...(st.ctx.cesta || []), a.v];
      if (Object.keys(CARDS).some((c) => vende(st, p, c))) shop(st, p, pr.pass); else cierraTienda(st, p, pr.pass);
      return true;
    }
    case 'rival':
      st.ctx.rival = a.v;
      startRoulette(st);
      return true;
    case 'duelo':
      duelo(st, a.v);
      return true;
    case 'loro': {
      if (a.v !== 'si') { say(st, 'Loro vendedor', `${p.nm} le dice que no y el loro se va volando.`, 'end', T.short, p.id); st.msg.lw = 1; return true; }
      const c = pick(Object.keys(CARDS).filter((x) => x !== 'escudo' || !escudo(p)));
      anota(st, p.id, 'gs', Math.min(p.mo, pr.px));
      p.mo -= Math.min(p.mo, pr.px);
      p.cd.push(c);
      if (c === 'escudo') p.es = ESC_R + 1;
      mis(st, p.id, 'compra');
      say(st, 'Loro vendedor', `El loro le vende a ${p.nm} un objeto sorpresa: ${CARDS[c].nm}.`, 'end', T.msg, p.id, 1);
      st.msg.ob = c; st.msg.lw = 1;
      return true;
    }
  }
  return false;
}

// Lo que más compran los bots en cada modo
const GUSTO = { mo: { dado2: 3, trucado: 2, escudo: 1, robo: 3, trampa: 2, cambio: 0.6 }, vu: { dado2: 3, trucado: 3, escudo: 1, robo: 1, trampa: 1.5, cambio: 2 } };
// El mejor número para un Dado trucado: mira casilla a casilla el camino principal, con lo que se recoge al pasar y las trampas que paran
function mejorTruco(st, p) {
  const V = { G: 6, L: TREBOL[st.no ? 1 : 0], F: 5, Y: 3, D: 3, A: 2, T: 1, I: 1, P: -4, V: -6, U: -6, B: -3, J: -8, E: -10, Q: -5 }, vu = st.goal.k === 'vu';
  let i = ahead(st, p.pos, suma(st.ctx?.tr || [])), va = 0, n = 1, s = -99;
  for (let k = 1; k <= TRUCO; k++) {
    i = nxOf(st, i)[0];
    if (i === 0) va += PASS_BONUS;
    if (st.chest?.pos === i) va += st.chest.v;
    const t = tapada(st, i) ? '' : tileT(st, i), para = !escudo(p) && st.traps.some((x) => x.pos === i && ajena(st, x, p)), v = va + (para ? -TRAMPA[subidas(st)][0] : t === 'O' ? st.pot.v : V[t] || 0) + (vu ? k * 1.5 : 0);
    if (v > s) { s = v; n = k; }
    if (para || cangrejos(st, i)) break;
  }
  return { n, s };
}
// Decisión de un bot para la pregunta actual.
export function botAct(st) {
  const pr = st.pr;
  if (!pr) return null;
  const p = byId(st, pr.p);
  const ok = pr.o.filter((o) => o.ok !== false);
  const has = (v) => ok.some((o) => o.v === v);
  const bd = st.op ? st.op.bd : 1, K = [0.45, 1, 1.35][bd] ?? 1;
  if (bd === 0 && ['target', 'rival', 'duelo'].includes(pr.k)) return { v: pick(ok).v };
  const vu = st.goal.k === 'vu';   // por vueltas: mira más el camino que las monedas
  const richest = () => ok.map((o) => byId(st, o.v)).sort((a, b) => b.mo - a.mo)[0];
  switch (pr.k) {
    case 'turn': {
      if (has('robo') && rivales(st, p.id).some((q) => q.mo > 0 && !escudo(q)) && Math.random() < 0.7 * K) return { v: 'robo' };
      if (has('trampa') && Math.random() < 0.6 * K) return { v: 'trampa' };
      if (has('cambio') && rivales(st, p.id).some((q) => falta(q.pos) < falta(p.pos) - (vu ? 9 : 25)) && Math.random() < (vu ? 0.8 : 0.6) * K) return { v: 'cambio' };
      // El Dado trucado: por vueltas, a correr; con monedas, si hay algo bueno a tiro
      if (has('trucado') && !pr.f && (vu ? Math.random() < 0.8 * K : !pr.e && (mejorTruco(st, p).s >= 5 || Math.random() < 0.15))) return { v: 'trucado' };
      if (has('dado2') && (vu || !pr.f) && Math.random() < (vu ? 0.8 : 0.6) * K) return { v: 'dado2' };
      return { v: 'roll' };
    }
    case 'truc': return { v: mejorTruco(st, p).n };
    case 'target': { const l = ok.map((o) => byId(st, o.v)).filter((q) => !escudo(q)); return { v: (l.length ? l.sort((a, b) => b.mo - a.mo)[0] : richest()).id }; }
    case 'rival': return { v: richest().id };
    case 'duelo': { const l = ok.map((o) => byId(st, o.v)).filter((q) => !escudo(q)); return { v: (l.length ? l.sort((a, b) => b.mo - a.mo)[0] : richest()).id }; }
    case 'loro': return { v: pr.px <= p.mo * (vu ? 0.7 : 0.5) && !(st.goal.k === 'tg' && p.mo > st.goal.v * 0.7) && Math.random() < 0.75 * K ? 'si' : 'no' };
    case 'swap': {
      return { v: ok.map((o) => byId(st, o.v)).sort((a, b) => falta(a.pos) - falta(b.pos))[0].id };
    }
    case 'branch': {
      if (vu) { if (has('zip') && Math.random() < 0.75 * K) return { v: 'zip' }; const l = ok.filter((o) => o.v !== 'zip').sort((a, b) => falta(a.v) - falta(b.v)); return { v: (l[Math.random() < 0.62 * K ? 0 : l.length - 1] || ok[0]).v }; }
      if (pr.o.some((o) => o.v === 'zip')) return { v: has('zip') && p.mo >= 10 && Math.random() < 0.35 ? 'zip' : pr.o[0].v };
      return { v: Math.random() < 0.6 ? pr.o[1].v : pr.o[0].v };
    }
    case 'shop': {
      // Compra con cabeza: nada que se lleve casi todo lo que tiene y, cerca de la meta de monedas, se las guarda. Lo que más le sirve en ese modo, más a menudo
      const cerca = st.goal.k === 'tg' && p.mo > st.goal.v * 0.6, tope = p.mo * (vu ? 0.6 : 0.4), l = ok.filter((o) => CARDS[o.v] && priceOf(st, o.v) <= tope && !(o.v === 'escudo' && escudo(p) > 1));
      if (cerca || !l.length || Math.random() >= 0.55 * K) return { v: 'salir' };
      const g = (o) => GUSTO[vu ? 'vu' : 'mo'][o.v];
      let r = Math.random() * l.reduce((a, o) => a + g(o), 0);
      return { v: (l.find((o) => (r -= g(o)) < 0) || l[0]).v };
    }
  }
  return { v: ok[0].v };
}

// Copia ligera del estado para enviarla a los móviles: sin rastros internos y solo con lo que hace falta
// en la fase actual (la sala admite como mucho 4 KiB por dispositivo).
export function publicState(st) {
  const s = { ...st, pl: st.pl.map(({ tr, m0, l0, ...q }) => q) };
  delete s.ctx; delete s.after; delete s.botAt; delete s.until; delete s.mn; delete s.pid; delete s.mp;
  delete s.bag; delete s.seen; delete s.mgLast; delete s.jg; delete s.hace; delete s.sb; delete s.mgh; delete s.fe; delete s.stats; delete s.fin; delete s.op; delete s.nv; delete s.vrForce; delete s.evb; delete s.evAt; delete s.evn; delete s.evForce; delete s.xtra; delete s.lo; delete s.li; delete s.ra; delete s.nn;
  delete s.cuBot; delete s.mgT; delete s.em; delete s.rp; delete s.so;
  const keep = (k, ...phases) => { if (!phases.includes(st.ph)) delete s[k]; };
  keep('msg', 'msg', 'over');
  keep('dice', 'dice', 'move');
  keep('roul', 'roul'); keep('du', 'duelo'); keep('cat', 'vuelo');
  keep('mg', 'mgintro', 'mg');
  keep('rk', 'round');
  keep('cu', 'round', 'over');   // cada móvil apunta lo suyo en su cuenta (cartera.js)
  keep('aw', 'award', 'over');
  return s;
}
