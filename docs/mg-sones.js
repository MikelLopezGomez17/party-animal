// La música de los minijuegos: una canción original para cada uno, tocada con sonidos sintetizados (sin archivos, así que no pesa).
// Suena desde que empieza el juego hasta que acaba, y cuando queda poco tiempo se acelera. El reloj y los sonidos básicos son los de sfx.js.
//
// Cómo se escribe una canción. Cada compás tiene n huecos (16 si no se dice otra cosa; 12 en los valses y en las que van de tres en tres):
//   esc   escala de la melodía (y ea, la de los acordes, si es otra) · root: nota de base (MIDI) · sw: balanceo (0 a 0,33; en corcheas si sw8)
//   ac    acordes, uno por compás: el grado de la escala desde el que se levanta cada uno
//   bajo  r: base del acorde, t: tercera, q: quinta, o: octava, n: base del acorde que viene, c: medio tono por debajo de ella
//   arm   acompañamiento: x, el acorde entero; 0 a 6, sus notas sueltas de abajo arriba
//   mel   frases de un compás (cada letra o número es una nota de la escala; «-» la deja sonar y «.» la corta) y fo, en qué orden van
//   per   percusión: x, golpe normal; X, fuerte; o, flojo (pv: cuánto se oye en total)
const MA = [0, 2, 4, 5, 7, 9, 11], DO = [0, 2, 3, 5, 7, 9, 10], NA = [0, 2, 3, 5, 7, 8, 10], AR = [0, 2, 3, 5, 7, 8, 11], MX = [0, 2, 4, 5, 7, 9, 10], FR = [0, 1, 4, 5, 7, 8, 10], LI = [0, 2, 4, 6, 7, 9, 11], BL = [0, 3, 5, 6, 7, 10], PM = [0, 2, 4, 7, 9], PN = [0, 3, 5, 7, 10];
export const SONES = {
  // ¡YA!: flotando, sin pulso fijo (rub: cada hueco dura algo distinto), para que nadie cuente los segundos con la música
  ya: { bpm: 70, rub: 0.38, root: 62, esc: LI, ac: '04040040', bajo: ['r---------------', 'organo', 0.066], arm: ['0---2---1-3---4-', 'kali', 0.2, 1], mel: ['caja', 0.22, { a: 'e-----b---------', b: '----9-----d-----', c: 'b---c-----g-----', d: '--------b-------' }, 'abcd acbd'], vol: 1.08 },
  // Baloncesto de barrio: ritmo de patio, con bajo gordo y trompeta
  mates: { bpm: 98, sw: 0.22, root: 57, esc: BL, ea: DO, ac: '0020200303020206', bajo: ['r--r--o-r---t-q-', 'bajo', 0.42], arm: ['--x---x---x-----', 'organo', 0.035, 1], mel: ['trompeta,marimba', 0.17, { a: '6-6---5-4-----..', b: '6-7-6-5-4---2---', c: '4---5-4-2-1-0---', d: '--6---7-a-8-7-6-', e: '0--1--2-4-------' }, 'eaeb eacb dbdc eaeb'], per: { k: 'x-----x-x--x----', s: '----x-------x---', m: 'x-x-x-x-x-x-xox-', b: '---------------- --------------o-' }, vol: 0.98 },
  // Comba: canción de patio, con palmas
  comba: { bpm: 116, root: 67, esc: MA, ac: '0045001300540044', bajo: ['r-------q-------', 'bajo', 0.3], arm: ['----x-------x---', 'uke', 0.13, 0], mel: ['marimba,silbido', 0.16, { a: '4-4-2-5-4-4-2---', b: '1-1-3-3-1---4---', c: '4-4-2-5-4---7---', d: '6-5-4-3-2-1-0---', e: '7-7-5-5-4---2---', f: '3-3-1-1-0-------' }, 'aabd aabf eaeb acbd'], per: { c: '----x-------x---', m: '--x---x---x---x-', l: '------------o-o-' }, pv: 1.6, vol: 1.21 },
  // Dale al saco: a tope desde el primer golpe
  saco: { bpm: 160, root: 52, esc: NA, ac: '0065020602006020', bajo: ['r-r-r-r-r-r-r-o-', 'bajo', 0.46], arm: ['x-----x-----x---', 'sierra', 0.05, 1], mel: ['trompeta', 0.15, { a: '7-----9---8---7-', b: 'b-------a---9---', c: '8---9---8-7-6---', d: '7---------------', e: 'b-----c---b---9-', f: 'd-------b-------' }, 'abcd abec efab cbfd'], per: { k: 'x-----x-x-----x-', s: '----x-------x-oo', o: '--x---x---x---x-', m: 'x---x---x---x---' }, vol: 0.93 },
  // Equilibrio Mortal: de puntillas, en tres tiempos, con un silbido que duda
  equilibrio: { n: 12, bpm: 118, root: 57, esc: AR, ac: '0434034404340344', bajo: ['r-----------', 'pizz', 0.52], arm: ['----x---x---', 'pizz', 0.07, 1], mel: ['silbido,clari', 0.125, { a: '7---8---9---', b: '8---6---4---', c: 'b---a---9---', d: '8---6---7---', e: '7-6-7-8-7---', f: '------------', g: 'a---9-8-7---' }, 'abef cgdf abeb cgdf'], per: { w: '----o---o---', q: '----------o- ------------' }, pv: 1.8, vol: 1.2 },
  // Canoas Perdidas: el río, que no para
  canoas: { n: 12, bpm: 152, root: 62, esc: MX, ac: '0303006306030063', bajo: ['r-----q-----', 'bajo', 0.38], arm: ['0-2-1-3-2-1-', 'marimba', 0.06, 1], mel: ['flauta', 0.115, { a: '4-----7---6-', b: '5-----4-----', c: '7---8-9-----', d: '8---7-6---4-', e: '2---4-5-4---', f: '7-----------' }, 'abeb acdf cdab ecdf'], per: { t: 'x-----o-----', h: '----o---x-o-', m: 'x-ox-ox-ox-o' }, vol: 1.03 },
  // Parkour extremo: cuesta arriba; cada vuelta sube medio tono
  parkour: { bpm: 152, sube: 1, root: 57, esc: NA, ac: '0020050402050404', bajo: ['r-r-o-r-r-r-o-r-', 'bajo', 0.42], arm: ['0-1-2-3-2-1-2-3-', 'chip', 0.036, 1], mel: ['trompeta,chip', 0.18, { a: '4---7---8---9---', b: 'b-----9---7-----', c: '9---8---7---6---', d: '8-----6---4-----', e: '7-7-8-9-b---b---', f: 'c---b---9---8---' }, 'abab efcd abef cdeb'], per: { k: 'x---x---x---x---', t: 'x--x--x-x--x--xo', s: '----x-------x---', m: 'xoxoxoxoxoxoxoxo' }, pv: 0.72, vol: 0.8 },
  // Flechas Temporales: un templo en calma, para poder pensar
  flechas: { bpm: 86, root: 60, esc: PN, ea: NA, ac: '05050500', bajo: ['r-----------r---', 'bajo', 0.24], arm: ['0---2---1---3---', 'kali', 0.16, 1], mel: ['flauta', 0.11, { a: '5-------7---6---', b: '5---------------', c: '--------8---7---', d: '6-------5-------', e: '----------------' }, 'abea cdeb'], per: { t: 'x---------------', q: '------o---------', m: '----o-------o---' }, vol: 1.01 },
  // La cinta del chef: tarantela de cocina
  chef: { n: 12, bpm: 170, root: 57, esc: AR, ac: '0034303403030034', bajo: ['r-----q-----', 'tuba', 0.134], arm: ['--x-x---x-x-', 'acordeon', 0.046, 1], mel: ['acordeon,clari', 0.13, { a: '7-8-9-9-8-7-', b: '9---8-7---4-', c: '8-9-a-a-9-8-', d: '6---5-4-----', e: 'a-9-8-7-8-9-', f: '8-6-8-7-----', g: 'b---b-a-9-8-' }, 'abcd abef gegf abef'], per: { k: 'x-----x-----', p: 'x-ox-ox-ox-o', s: '----o-----o-' }, vol: 1.0 },
  // Remo a dúo: tambor de galera; una voz llama y todas contestan
  remo: { bpm: 104, root: 50, esc: DO, ac: '0063003030303006', bajo: ['r-------r---q---', 'tuba', 0.17], arm: ['--------x-------', 'coro', 0.052, 1], mel: ['trompeta', 0.16, { a: '4---4-5-4---2---', b: '0-------0-------', c: '3---3-4-3---1---', d: '7---7-8-7---5---', e: '4-------4-------', f: '3---2---1---0---' }, 'abcb abfb debe deaf'], per: { k: 'x-------x-------', t: 'x-------x---o-o-', s: '--------x-------', m: '----o-------o---' }, pv: 0.78, vol: 1.05 },
  // Robo en el museo: jazz de ladrones, chasqueando los dedos
  museo: { bpm: 114, sw: 0.3, sw8: 1, root: 55, esc: BL, ea: AR, ac: '0040304003004003', bajo: ['r---t---q---c---', 'pizz', 0.66], arm: ['------x-------x-', 'pizz', 0.055, 1], mel: ['clari,vibra', 0.105, { a: '----6-5-4-3-2---', b: '1---0-----------', c: '--0-1-2-4---6---', d: '5-4-2-1-0-------', e: '----------------', f: '6---8-7-6---4---', g: '--a-8-7-6-5-4---' }, 'abec dbef gdab ecgd'], per: { c: '----o-------o---', m: 'x---x-o-x---x-o-', w: '---------------- --------------o-' }, pv: 2.2, vol: 1.27 },
  // El pulpo del muelle: canción de marineros
  pulpo: { n: 12, bpm: 162, root: 57, esc: DO, ac: '0303030300603036', bajo: ['r-----q-----', 'tuba', 0.145], arm: ['----x-----x-', 'acordeon', 0.05, 1], mel: ['acordeon,silbido', 0.135, { a: '0---0-4---4-', b: '5-4-3-4-----', c: '7---7-6-5-4-', d: '3-2-1-0-----', e: '7---8-9---8-', f: '7-6-5-4-----', g: '6---6-8---6-' }, 'abcd abed efgf efcd'], per: { z: 'x-----o-----', p: '---x-----x--', m: 'x-o-o-x-o-o-' }, pv: 1.25, vol: 0.98 },
  // Sierra de dos: polca de pueblo
  sierra: { bpm: 124, root: 60, esc: MA, ac: '0445041301450440', bajo: ['r---q---r---q---', 'tuba', 0.135], arm: ['--x---x---x---x-', 'acordeon', 0.05, 1], mel: ['clari,acordeon', 0.125, { a: '4-7-7-8-9---7---', b: '8-6-6-7-8---6---', c: '8-a-a-9-8---6---', d: '7-9-8-6-7---7---', e: '9-b-b-9-7---9---', f: 'a-c-c-a-8---a---', g: '7-6-7-8-7-------' }, 'abcd abcg efcd abcg'], per: { k: 'x-------x-------', s: '--x---x---x---x-', r: '---------------- ----------x-x-x-' }, vol: 0.99 },
  // La tarta gigante: vals patoso, con miedo a que se caiga
  tarta: { n: 12, bpm: 128, root: 65, esc: MA, ac: '0040504011004040', bajo: ['r-----------', 'tuba', 0.155], arm: ['----x---x---', 'pizz', 0.075, 1], mel: ['clari,marimba', 0.135, { a: '0---2-3-4---', b: '2---4-5-7---', c: '6---5-4-3---', d: '4-------2---', e: '3---5-6-8---', f: '7-------....', g: '8-7-6-5-4-3-', h: '2---1---0---' }, 'abcd abgh eeab gdgf'], per: { k: 'x-----------', w: '----o---o---', b: '------------ ------------ ------------ --------o---' }, pv: 1.1, vol: 1.12 },
  // Coco bomba: quema en las manos
  bomba: { bpm: 140, root: 57, esc: FR, ac: '0303060300610600', bajo: ['r---q---r---q---', 'bajo', 0.42], arm: ['--x---x---x---x-', 'acordeon', 0.05, 1], mel: ['clari,trompeta', 0.135, { a: '0-1-2-1-2---2---', b: '3-2-1-2-0-------', c: '4-5-4-3-2-3-4---', d: '6-5-4-3-6---6---', e: '7-7-6-5-4---2---', f: '3-4-3-2-1---0---' }, 'abab cdeb eecf cdab'], per: { k: 'x---x---x---x---', w: 'xoxoxoxoxoxoxoxo', s: '--o---o---o---o-', h: '-------x------xx' }, vol: 0.93 },
  // Sube el cocotero: ukelele y a pensar
  cocotero: { bpm: 102, root: 67, esc: MA, ac: '0345034400350340', bajo: ['r--r--q-r-----q-', 'bajo', 0.38], arm: ['x--xx-x-x--xx-x-', 'uke', 0.09, 0], mel: ['marimba,pan', 0.17, { a: '2-4---5-4---2---', b: '3-5---7-5---3---', c: '4-6---8-6-4-----', d: '2---1---0-------', e: '7---5-4-2---4---', f: '1-2-3-4-6-------' }, 'abcd abcf eabd ebcd'], per: { k: 'x-------x-------', l: '------x-------x-', h: '---x----x--x---x', m: 'xoxoxoxoxoxoxoxo' }, vol: 1.1 },
  // Pesca en el muelle: una bossa tranquila, con olas
  pesca: { bpm: 78, root: 62, esc: MA, set: 1, olas: 1, ac: '0510305403140414', bajo: ['r-----q-q-----r-', 'bajo', 0.3], arm: ['x--x--x---x--x--', 'nylon', 0.06, 0], mel: ['silbido,vibra', 0.1, { a: '6---5---4---2---', b: '5-----4-2-------', c: '8---7---5---3---', d: '6---5-4---------', e: '----------------', f: '4---5---6---8---', g: '9-----7-5-------' }, 'abcd eabd fgcd efcd'], per: { r: 'o--o--o---o--o--', m: 'xoxoxoxoxoxoxoxo', k: 'o-----o-o-----o-' }, vol: 1.09 },
  // Empujones en la balsa: ska a empellones
  balsa: { bpm: 150, root: 60, esc: MA, ac: '0034003450345034', bajo: ['r---t---q---o---', 'bajo', 0.44], arm: ['--x---x---x---x-', 'organo', 0.043, 1], mel: ['trompeta', 0.165, { a: '4-4---5-4---2---', b: '4-4---5-7-------', c: '5-5---7-5---3---', d: '6-6---8-6---4---', e: '9---8---7---5---', f: '7-5-4-5-7-------', g: '8---7-6-4---6---' }, 'abcd abcg efcd eafg'], per: { k: 'x-------x-------', s: '----x-------x---', m: 'x-x-x-x-x-x-x-x-', b: '---------------- ------------x-x-' }, vol: 0.91 },
  // El cangrejo manda: desfile militar, muy serio él
  cangrejo: { bpm: 116, root: 72, esc: MA, ac: '0045003030440044', bajo: ['r-------q-------', 'tuba', 0.155], arm: ['----x-------x---', 'trompeta', 0.048, 0], mel: ['flauta', 0.12, { a: '4---4-2-4---7---', b: '5-4-3-2-4-------', c: '8---8-7-6---4---', d: '6-5-4-6-7-------', e: '3---3-5-7---5---', f: '6-7-8-6-4-------' }, 'abcd abed eacf abcd'], per: { k: 'x-------x-------', s: 'x--ox-x-x--oxoxo x--ox-x-xoxoxoxo', p: '----x-------x---' }, pv: 1.25, vol: 1.0 },
  // Coquito inglés: cajita de música, de puntillas
  coquito: { bpm: 108, root: 69, esc: AR, ac: '0043004300430434', bajo: ['r-------q-------', 'pizz', 0.52], arm: ['--0---1---2---1-', 'pizz', 0.085, 1], mel: ['caja', 0.19, { a: '7-9-7-4-7-9-7---', b: '8---6---4-------', c: 'a-8-6-8-a---8---', d: '9---8---7-------', e: 'b-9-7-9-b---9---', f: 'a-8-6-4-7-------' }, 'aabd aabf eacd ebcf'], per: { w: '----o-------o---', m: '--o---o---o---o-' }, pv: 1.7, vol: 1.24 },
  // Vóley coco: verano, palmas y playa
  voley: { bpm: 126, root: 62, esc: MA, ac: '0403045304030453', bajo: ['r--r--r-r--r--q-', 'bajo', 0.42], arm: ['x--x--x--x--x-x-', 'nylon', 0.078, 0], mel: ['pan,silbido', 0.21, { a: '4-5-7---7-8-7---', b: '6-4-1---4-------', c: '9---8-7-5---4---', d: '3-4-5---7-------', e: 'b---9-7-9---7---', f: '8---8-6-4-------', g: '5-5-7-7-9---7---' }, 'abcd abgd efcd efgd'], per: { k: 'x---x---x---x---', c: '----x-------x---', m: '--x---x---x---x-', h: '-------o------oo' }, vol: 0.89 },
  // Guerra de globos: duelo del oeste… con globos de agua
  globos: { bpm: 112, root: 64, esc: NA, ac: '0054003603540304', bajo: ['r-----r-q-----q-', 'pizz', 0.56], arm: ['----x-------x-x-', 'nylon', 0.083, 0], mel: ['silbido,trompeta', 0.11, { a: '4-----7---------', b: '9-8-7-------4---', c: '5---7---9-------', d: '8-7-6---4-------', e: 'b-----a-9-8-7---', f: 'a---9-8-7-------', g: '6-7-8-------....' }, 'abcd abfg efcd efab'], per: { r: 'x-xox-xox-xox-xo', k: 'x-------x-------', s: '------------o---', p: '---------------- ------------x---' }, vol: 1.15 },
  // Mecha corta: máquina de marcianitos con ritmo de aquí
  mecha: { bpm: 138, root: 60, esc: NA, ac: '0564056405640564', bajo: ['r-r-o-r-r-o-r-o-', 'chip', 0.1], arm: ['0-2-1-2-3-2-1-2-', 'chip', 0.034, 1], mel: ['chip', 0.1, { a: '7-7-9-7-b---9---', b: '9-7-5---7-------', c: '8-8-a-8-d---b---', d: 'b-8-6---8-------', e: '7-9-b-e-d-b-9---', f: 'c-b-9-7-9-------' }, 'abcd abcd efcd ebcd'], per: { k: 'x--x--x-x--x--x-', s: '----x-------x---', m: 'x-x-x-x-x-x-x-x-', w: '---------------o' }, pv: 0.85, vol: 0.95 },
  // Los trileros: organillo de feria
  trileros: { bpm: 108, sw: 0.14, root: 65, esc: MA, ac: '0014001301450014', bajo: ['r---q---r---q---', 'tuba', 0.135], arm: ['--x---x---x---x-', 'pizz', 0.07, 1], mel: ['organillo', 0.05, { a: '4-7-97-94-7-9---', b: 'b-9-79-74-------', c: '5-8-a8-a5-8-a---', d: 'b-a-86-84-6-8---', e: '9-8-79-b9---7---', f: '8-6-46-87-------', g: 'c-a-8a-c8---5---' }, 'abcd abcf egdf abcf'], per: { k: 'x-------x-------', s: '--o---o---o---o-', b: '---------------- --------------x-' }, vol: 1.03 },
  // El laberinto: noche de desierto
  laberinto: { bpm: 98, root: 62, esc: FR, ac: '0101010101001001', bajo: ['r-----------r-q-', 'bajo', 0.29], arm: ['0---2-0-1---2---', 'nylon', 0.18, 0], mel: ['flauta,clari', 0.13, { a: '4-5-4-3-2-------', b: '3-2-1---2-------', c: '7-8-7-6-5-4-----', d: '5-4-3-4-2---1-0-', e: '----------------', f: '0---1-2-4---....' }, 'fbae cdab fbcd eacd'], per: { l: 'x-----x---x-----', h: '--x-xo-x----x-xo', p: '----o-------o---' }, pv: 1.4, vol: 1.06 },
  // Camuflados: la sabana, y todos a disimular
  camuflados: { bpm: 110, root: 60, esc: PM, ea: MA, ac: '0034050300505030', bajo: ['r-----r---q-----', 'bajo', 0.34], arm: ['0-2-1-2-3-2-1-2-', 'kali', 0.11, 1], mel: ['marimba,flauta', 0.165, { a: '5---7---6-5-----', b: '4---5-----------', c: '8---8-7-8-------', d: '7-6-5-4-5-------', e: '----------------', f: '9---8-7-8---7---' }, 'aebe cdab fcde aebd'], per: { t: 'x-----x---x-----', h: '--xo-xo--x-xo-x-', m: 'x-x-x-x-x-x-x-x-', b: '----------------  ------------o---' }, pv: 1.25, vol: 1.1 },
  // El tesoro enterrado: a la aventura
  tesoro: { bpm: 118, root: 62, esc: DO, ac: '0032030362320306', bajo: ['r--r--q-r--r--q-', 'bajo', 0.4], arm: ['0-1-2-1-0-1-2-1-', 'marimba', 0.066, 1], mel: ['trompeta,flauta', 0.16, { a: '0---4---3-4-5-4-', b: '2---1---0-------', c: '3---7---6-7-8-7-', d: '6---4-----------', e: '7---6-5-6---4---', f: '3-4-3-1-0-------', g: '9---8-7-8-------' }, 'abcd abef gdcd abef'], per: { k: 'x-------x-----x-', l: '---x------x-----', h: '------x-x-----x-', m: 'xoxoxoxoxoxoxoxo' }, vol: 0.92 },
  // Coco apisonadora: que viene, que viene
  apisona: { bpm: 156, sube: 1, root: 50, esc: AR, ac: '0035304435030044', bajo: ['r-rrr-rrr-rrr-rr', 'bajo', 0.52], arm: ['x-------x-------', 'sierra', 0.055, 1], mel: ['trompeta', 0.17, { a: '7---7-8-7-------', b: '9---9-a-9-------', c: '7---7-8-9-a-c---', d: 'c---a---9-------', e: 'a---9---8---6---', f: '8---6---4-------', g: 'b-b-a-9-8-9-a---' }, 'abcd abef cdga bbef'], per: { k: 'x---x---x---x---', t: 'x-xxx-xxx-xxx-xx', s: '----x-------x---', o: '--------------x-' }, pv: 0.66, vol: 0.83 },
  // Paso de vacas: baile de granja
  vacas: { bpm: 150, root: 67, esc: MA, ac: '0034054050305040', bajo: ['r---q---r---q---', 'pizz', 0.56], arm: ['0-2-1-3-0-2-1-3-', 'banjo', 0.2, 0], mel: ['violin', 0.095, { a: '4-5-7-5-4-2-1-2-', b: '4---4---4-------', c: '5-7-8-7-5-3-2-3-', d: '2-1-0-1-2---0---', e: '7-7-5-4-5-5-4-2-', f: '1-2-4-2-1-------', g: '9-9-8-7-8-8-7-5-' }, 'abcb aefd gbcb eefd'], per: { k: 'x-------x-------', s: '--x---x---x---x-', r: '------------x-xx ----------------' }, vol: 0.99 },
  // El galeón y la balsa: giga de piratas, con cañonazos
  galeon: { n: 12, bpm: 174, root: 62, esc: NA, ac: '0256026500560060', bajo: ['r-----q-----', 'bajo', 0.42], arm: ['0-2-1-3-2-1-', 'banjo', 0.17, 0], mel: ['violin,trompeta', 0.1, { a: '7---5-4---2-', b: '4-----6-----', c: '9---8-7-5-7-', d: '8-----6---4-', e: 'b---9-a-9-8-', f: '9---8-7---6-', g: '7-----------', h: '6-5-4-6---8-' }, 'abcd abhg efcd efhg'], per: { k: 'x-----x-----', s: '------x---oo ------x-----', t: 'X----------- ------------ ------------ ------------', p: '----x-----x-' }, vol: 0.94 },
  // El perro y las ovejas: silbidos de pastor y a correr
  ovejas: { bpm: 152, sw: 0.24, sw8: 1, root: 65, esc: LI, ac: '0501001005010051', bajo: ['r---q---r---q---', 'bajo', 0.4], arm: ['--x---x---x---x-', 'uke', 0.1, 0], mel: ['silbido,clari', 0.099, { a: '4---9-------....', b: '8-7-8-9-7-------', c: '4---b-------....', d: 'a-9-8-7-8-------', e: '9-b-9-7-8-a-8-6-', f: '7-9-7-5-4-------', g: '8-6-4-6-7-------' }, 'abcd efeg abcd efbg'], per: { k: 'x-------x-------', w: 'x---x---x---x---', r: '--x---x---x---x-', b: '---------------- ----------------  ----------------  ------------x---' }, pv: 1.3, vol: 1 },
  // La manguera: surf, que para eso hay agua
  manguera: { bpm: 164, root: 52, esc: NA, ac: '0206060200605606', bajo: ['r-r-r-r-q-r-t-r-', 'bajo', 0.46], arm: ['--x---x---x---x-', 'sierra', 0.04, 1], mel: ['nylon,trompeta', 0.16, { a: '4-4-4-4-5-5-4---', b: '7-7-6-6-4-------', c: '9-9-9-9-8-8-7---', d: '8-8-6-6-7-------', e: 'b-b-b-9-a-a-9-8-', f: '9-9-7-7-8---6---', g: '7-6-5-4-2-3-4---' }, 'abad cdce abfg cded'], per: { k: 'x-------x-x-----', s: '----x-x-----x---', m: 'x-x-x-x-x-x-x-x-', o: 'x--------------- ----------------' }, vol: 1.05 },
  // La máquina del gancho: salón recreativo, todo luces y peluches
  gancho: { bpm: 134, root: 60, esc: MA, set: 1, ac: '0405040054050400', bajo: ['r--r--r-r--r--o-', 'bajo', 0.4], arm: ['0-2-1-3-2-1-3-2-', 'caja', 0.06, 1], mel: ['vibra,chip', 0.124, { a: '7-9-b---9-7-8---', b: '6-8-a---8-7-6---', c: '6-8-9---8-6-8---', d: '7-5-4-5-7-------', e: 'b---a-9-b---c---', f: 'a---8-9-8---6---', g: '9-8-7-4-7-------' }, 'abcd abcg efcd abcg'], per: { k: 'x---x---x---x---', c: '----x-------x---', m: '--x---x---x---x-', q: '--------------x- ----------------' }, vol: 1 },
  // El topo del barco: un tango lleno de sospechas
  topo: { bpm: 118, root: 57, esc: AR, ac: '0434040403040404', bajo: ['r---r---r---r-c-', 'pizz', 0.6], arm: ['x---x---x--x--x-', 'acordeon', 0.036, 1], mel: ['violin,clari', 0.08, { a: '4-4-5-4-3-4-----', b: '8---7---6-------', c: 'a-a-b-a-9-a-----', d: '8-7-6-5-4-------', e: 'b-----a-9-8-7---', f: 'a---8---9-------', g: '7-6-5-4-3---2---', h: '4---6---7---....' }, 'abcd abeh cfeb adgh'], per: { r: 'x--x--x-----x---', t: 'x-----------x---', o: '--------------o-' }, pv: 1.15, vol: 1.12 },
  // El muro de la selva: tambores que se acercan; cada vuelta sube medio tono
  muro: { bpm: 146, sube: 1, root: 57, esc: NA, ac: '0504053005040030', bajo: ['r--r--r-r--r--o-', 'bajo', 0.44], arm: ['0-1-2-1-0-1-2-3-', 'marimba', 0.05, 1], mel: ['flauta,marimba', 0.13, { a: '4-----4-7---6---', b: '5-----5-7-------', c: '4-----4-7---9---', d: '8---7---6---4---', e: 'b-----9-a---9---', f: 'a---7---9-------', g: '7-7-6-6-5-5-3---', h: '4---2---0-------' }, 'abcd abgh efcd efgh'], per: { t: 'x--x--x-x--x--xo', h: '--x---x---x-x-ox', k: 'x-------x-------', m: 'x-x-x-x-x-x-x-x-' }, vol: 0.85 },
  // El desfile: la banda que va delante, con su tuba y su caja
  contar: { bpm: 116, root: 65, esc: MA, ac: '0034004005340500', bajo: ['r---q---r---q---', 'tuba', 0.2], arm: ['--x---x---x---x-', 'acordeon', 0.036, 0], mel: ['trompeta,clari', 0.15, { a: '4---4-5-4---2---', b: '0-2-4---2-------', c: '5---5-7-5---3---', d: '4-3-2-1-4-------', e: '7---7-9-7---4---', f: '5-4-5-7-9-------', g: 'b---9-7-8---5---', h: '4-4-5-6-7-------' }, 'abcd abgh efcd efgh'], per: { k: 'x---x---x---x---', s: 'x-ooo-x-x-ooo-xx', o: 'o--------------- ----------------' }, vol: 0.82 },
  // Farol: una partida de cartas de noche, con el contrabajo paseando
  farol: { bpm: 102, sw: 0.27, sw8: 1, root: 55, esc: DO, ac: '0303030206030600', bajo: ['r---q---o---q-c-', 'pizz', 0.58], arm: ['------x-------x-', 'vibra', 0.05, 1], mel: ['clari,vibra', 0.095, { a: '4---2-4-6-4-2---', b: '3---1-3-2-------', c: '4---2-4-7-6-4---', d: '5-4-3-1-0-------', e: '9---7-9-b-9-7---', f: '8---6-8-7-------', g: '7-6-5-4-6-5-4-3-', h: '4---2---0-----..' }, 'abcd abgh efcd efgh'], per: { m: 'x---x-x-x---x-x-', k: 'x-------x-------', r: '----x-------x---' }, vol: 1.15 },
  // El futbolín: samba de chiringuito, con silbido
  futbolin: { bpm: 138, root: 62, esc: MA, ac: '0030305404500454', bajo: ['r-----q-r-----q-', 'bajo', 0.42], arm: ['--x-x--x--x-x---', 'nylon', 0.09, 0], mel: ['silbido,trompeta', 0.108, { a: '7-7---5-4---5---', b: '7---9---8-------', c: '8-8---7-5---7---', d: '9-8-7-5-4-------', e: 'b---b-9-7---9---', f: 'a---8---9-------', g: '9-9-7-7-8-8-5-5-', h: '4---6---8-------' }, 'abcd abgh efcd efgh'], per: { k: 'x--ox--ox--ox--o', t: '----x-------x-x-', m: 'xooxxooxxooxxoox', c: '------------x---' }, vol: 0.92 },
  // La caja fuerte: de puntillas y contra el reloj, con una cajita de música
  caja: { bpm: 122, root: 50, esc: AR, ac: '0404040304040403', bajo: ['r-----r-q-----c-', 'pizz', 0.62], arm: ['0-1-2-3-2-1-0-1-', 'caja', 0.05, 2], mel: ['kali,vibra', 0.172, { a: '7-9-b---a-9-b---', b: '8-a-d---b-------', c: '7-9-b---e---b---', d: 'b-a-9-8-d---b---', e: 'e-g-i---h-g-e---', f: 'f---d---b-------', g: 'e-e-g-e-b-b-e-b-', h: 'a-9-8-6-7-------' }, 'abcd abgh efcd efgh'], per: { w: 'x---o---x---o---', k: 'x-------x-x-----', r: '----x-------x--o' }, vol: 1.16 },
  // Los del cangrejo gigante. Cocos a la boca: batalla en la playa, con tuba y trompetas
  boca: { bpm: 148, root: 50, esc: AR, ac: '0403040404030034', bajo: ['r-r-o-r-r-q-r-o-', 'tuba', 0.17], arm: ['--x---x---x-x---', 'nylon', 0.07, 1], mel: ['trompeta,clari', 0.165, { a: '7---7-8-9---7---', b: '8---7-6-4-------', c: '7---7-8-9---b---', d: 'a---9-8-7-------', e: 'b---b-a-9---e---', f: 'd---b-a-9-------', g: '9-9-8-8-7-7-6-6-', h: '4---6---7-------' }, 'abcd abgh efcd efgh'], per: { k: 'x--x--x-x--x--x-', s: '----x-------x--o', t: 'X-------x--x-x-x', m: 'xoxoxoxoxoxoxoxo' }, vol: 0.69 },
  // Suelta el cofre: canción de marineros para tirar a la vez; los tambores van con los tirones (sigueMusica)
  cuerda: { bpm: 95, root: 57, esc: NA, ac: '0403045006030604', bajo: ['r-------r---q---', 'bajo', 0.46], arm: ['----x-------x-x-', 'acordeon', 0.052, 0], mel: ['acordeon,violin', 0.142, { a: '4---7---7-6-7---', b: '8---6---4-------', c: '4---7---7-8-9---', d: '8-7-6-8-7-------', e: 'b---9-7-9---7---', f: '8---6-4-6-------', g: '9-9-8-7-6-6-5-4-', h: '4---6---7-------' }, 'abcd abgh efcd efgh'], per: { k: 'X-------X-------', c: '----x-------x---', h: '--x---x---x---xo', t: 'x-------x-----x-' }, vol: 0.95 },
  // Sobre el caparazón: a saltos sobre un bicho enfadado, con marimba y clarinete
  caparazon: { bpm: 134, root: 53, esc: MX, ac: '0303030604030046', bajo: ['r-----r-q---c---', 'pizz', 0.6], arm: ['0-2-1-3-0-2-1-3-', 'marimba', 0.052, 1], mel: ['clari,marimba', 0.118, { a: '7-7---9-7---6---', b: '5-5---7-4-------', c: '7-7---9-b---9---', d: '8-7-6-8-7-------', e: 'b-b---d-b---9---', f: 'a-a---b-9-------', g: '6-6-8-8-7-7-9-9-', h: '8---6---7-------' }, 'abcd abgh efcd efgh'], per: { k: 'x---x---x---x-x-', w: '--x---x---x---x-', l: 'x-xx-xx-x-xx-xx-', c: '------------x---' }, vol: 0.92 },
  // El carro de cocos: rodeo a todo galope, con banjo y violín
  carro: { bpm: 164, root: 55, esc: MX, ac: '0403006304030063', bajo: ['r---q---r---q---', 'tuba', 0.17], arm: ['0-2-1-2-0-2-1-2-', 'banjo', 0.16, 1], mel: ['violin,banjo', 0.1, { a: '4-5-7---7-9-7---', b: '5-4-2---4-------', c: '4-5-7---9-b-9---', d: '8-7-6-5-7-------', e: 'b-b-9-7-9-9-7-5-', f: '7-5-4-2-4-------', g: '6-6-8-6-7-7-9-7-', h: '4-2-3-1-0-------' }, 'abcd abgh efcd efgh'], per: { k: 'x---x---x---x---', s: '--x---x---x---xo', r: 'x-xxx-xxx-xxx-xx' }, vol: 0.83 },
};

/** Añade a sfx.js las canciones y la manera de tocarlas. K: sus sonidos básicos. */
export function pon(SONGS, K) {
  const { env, osc, noise, kick, conga, hz, pan, marimba, ola } = K, X = () => K.ctx();
  // ---------- Ayudas ----------
  // Una nota que se sostiene: sube en a segundos, se queda y se apaga en r
  const sost = (t, v, d, a = 0.02, r = 0.06) => { const g = X().createGain(), G = g.gain, fin = t + Math.max(d, a + 0.03); G.setValueAtTime(0.0001, t); G.linearRampToValueAtTime(v, t + a); G.linearRampToValueAtTime(v * 0.72, fin); G.linearRampToValueAtTime(0.0001, fin + r); g.connect(K.out()); return g; };
  const filtro = (tipo, g, t, ...p) => { const f = X().createBiquadFilter(); f.type = tipo; f.frequency.setValueAtTime(Math.min(p[0], 9000), t); for (let i = 1; i < p.length; i += 2) f.frequency.exponentialRampToValueAtTime(Math.min(p[i], 9000), t + p[i + 1]); f.connect(g); return f; };
  const tiembla = (o, t, d, hondo, hzs = 5.4) => { if (d < 0.3) return; const l = X().createOscillator(), g = X().createGain(); l.frequency.value = hzs; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hondo, t + 0.3); l.connect(g).connect(o.frequency); l.start(t); l.stop(t + d + 0.1); };
  // ---------- Instrumentos: (nota en Hz, cuándo, cuánto dura, volumen) ----------
  const I = {
    pan: (f, t, d, v) => pan(f, t, v), marimba: (f, t, d, v) => marimba(f, t, v * 2.2),
    bajo: (f, t, d, v) => { osc('triangle', f, t, d, env(t, v, d + 0.05, 0.01)); osc('sine', f / 2, t, d, env(t, v * 0.55, d + 0.05, 0.01)); },
    tuba: (f, t, d, v) => { const q = Math.min(d, 0.34); osc('sawtooth', f, t, q, filtro('lowpass', sost(t, v * 0.62, q, 0.018, 0.05), t, 260, 520, 0.05, 240, q)); osc('sine', f, t, q, sost(t, v * 0.6, q, 0.015, 0.05)); },
    pizz: (f, t, d, v) => { if (f > 180) v *= 1.9; osc('triangle', f, t, 0.24, env(t, v, 0.24, 0.003)); osc('sine', f * 2, t, 0.1, env(t, v * 0.3, 0.1, 0.002)); },
    nylon: (f, t, d, v) => { osc('triangle', f, t, 0.5, env(t, v, 0.5, 0.004)); osc('sawtooth', f, t, 0.12, filtro('lowpass', env(t, v * 0.5, 0.12, 0.002), t, 2600, 700, 0.1)); },
    uke: (f, t, d, v) => { osc('triangle', f, t, 0.3, env(t, v, 0.3, 0.003)); osc('square', f, t, 0.05, env(t, v * 0.18, 0.05, 0.001)); },
    banjo: (f, t, d, v) => { osc('sawtooth', f, t, 0.2, filtro('bandpass', env(t, v * 1.5, 0.2, 0.002), t, f * 3)); osc('triangle', f, t, 0.12, env(t, v * 0.7, 0.12, 0.002)); },
    kali: (f, t, d, v) => { osc('sine', f, t, 0.8, env(t, v, 0.8, 0.003)); osc('sine', f * 5.42, t, 0.07, env(t, v * 0.22, 0.07, 0.001)); },
    caja: (f, t, d, v) => { osc('sine', f, t, 1.1, env(t, v, 1.1, 0.002)); osc('sine', f * 3, t, 0.4, env(t, v * 0.22, 0.4, 0.002)); osc('sine', f * 6.27, t, 0.09, env(t, v * 0.16, 0.09, 0.001)); },
    vibra: (f, t, d, v) => { osc('sine', f, t, 1, env(t, v, 1, 0.004)); osc('sine', f * 4, t, 0.18, env(t, v * 0.2, 0.18, 0.002)); },
    flauta: (f, t, d, v) => { const o = osc('sine', f, t, d + 0.07, sost(t, v, d, 0.045, 0.07)); osc('triangle', f * 2, t, d + 0.07, sost(t, v * 0.1, d, 0.06, 0.05)); tiembla(o, t, d, f * 0.007); noise(t, v * 0.22, 0.07, 'bandpass', Math.min(8000, f * 3), 1.4); },
    silbido: (f, t, d, v) => { if (f < 720) f *= 2; const o = osc('sine', f, t, d + 0.07, sost(t, v, d, 0.03, 0.08)); o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); tiembla(o, t, d, f * 0.011, 6); },
    clari: (f, t, d, v) => { const o = osc('square', f, t, d + 0.05, filtro('lowpass', sost(t, v * 0.8, d * 0.92, 0.02, 0.05), t, f * 3.4)); tiembla(o, t, d, f * 0.004); },
    trompeta: (f, t, d, v) => { const q = d * 0.9, g = filtro('lowpass', sost(t, v * 0.72, q, 0.016, 0.05), t, f * 1.6, f * 5.5, 0.045, f * 3.2, Math.max(0.09, q)); const o = osc('sawtooth', f, t, q + 0.05, g, 4); osc('sawtooth', f, t, q + 0.05, g, -5); tiembla(o, t, d, f * 0.006); },
    sierra: (f, t, d, v) => { const q = Math.min(d * 0.8, 0.3); osc('sawtooth', f, t, q, filtro('lowpass', sost(t, v, q, 0.008, 0.05), t, 2400, 900, q)); },
    acordeon: (f, t, d, v) => { const g = filtro('lowpass', sost(t, v * 0.55, d * 0.9, 0.028, 0.05), t, 2600); osc('sawtooth', f, t, d, g, 9); osc('square', f, t, d, g, -8); },
    organo: (f, t, d, v) => { const g = sost(t, v, Math.min(d, 2.4) * 0.8, 0.012, 0.05); osc('sine', f, t, Math.min(d, 2.4) + 0.05, g); osc('sine', f * 2, t, Math.min(d, 2.4) + 0.05, sost(t, v * 0.5, Math.min(d, 2.4) * 0.8, 0.012, 0.05)); },
    organillo: (f, t, d, v) => { v *= 1.9; const q = Math.max(0.1, d * 0.8), g = filtro('lowpass', sost(t, v, q, 0.012, 0.03), t, 3800); osc('square', f, t, q + 0.03, g, 3); osc('square', f * 2, t, q + 0.03, sost(t, v * 0.22, q, 0.012, 0.03), -6); },
    coro: (f, t, d, v) => { const g = filtro('lowpass', sost(t, v * 0.8, d * 0.8, 0.09, 0.14), t, 700, 1100, 0.15); osc('sawtooth', f, t, d + 0.1, g, 7); osc('sawtooth', f, t, d + 0.1, g, -9); },
    violin: (f, t, d, v) => { v *= 1.7; const o = osc('sawtooth', f, t, d + 0.05, filtro('lowpass', sost(t, v, d * 0.95, 0.035, 0.05), t, 3400)); tiembla(o, t, d, f * 0.008, 5.8); },
    chip: (f, t, d, v) => { const q = Math.min(d * 0.85, 0.34); osc('square', f, t, q, env(t, v * 3, q + 0.04, 0.004)); },
  };
  // ---------- Percusión: (cuándo, fuerza) ----------
  const P = {
    k: (t, v) => kick(t, 0.52 * v), z: (t, v) => { kick(t, 0.5 * v); noise(t, 0.16 * v, 0.09, 'lowpass', 500, 0.7); },
    s: (t, v) => { noise(t, 0.2 * v, 0.1, 'bandpass', 1900, 0.7); osc('triangle', 190, t, 0.06, env(t, 0.1 * v, 0.06, 0.002)); },
    c: (t, v) => { noise(t, 0.16 * v, 0.03, 'bandpass', 1300, 1.2); noise(t + 0.014, 0.22 * v, 0.1, 'bandpass', 1500, 1); },
    r: (t, v) => osc('triangle', 820, t, 0.045, env(t, 0.13 * v, 0.045, 0.001)), w: (t, v) => osc('sine', 1450, t, 0.05, env(t, 0.11 * v, 0.05, 0.001)), q: (t, v) => osc('sine', 2350, t, 0.07, env(t, 0.1 * v, 0.07, 0.001)),
    b: (t, v) => { const g = filtro('bandpass', env(t, 0.24 * v, 0.2, 0.002), t, 900); osc('square', 562, t, 0.2, g); osc('square', 845, t, 0.2, g); },
    l: (t, v) => conga(t, 185, 0.3 * v), h: (t, v) => conga(t, 295, 0.22 * v), t: (t, v) => conga(t, 98, 0.42 * v),
    m: (t, v) => noise(t, 0.075 * v, 0.035, 'highpass', 7000), o: (t, v) => noise(t, 0.09 * v, 0.17, 'highpass', 6500), p: (t, v) => { noise(t, 0.11 * v, 0.09, 'highpass', 5200); noise(t, 0.05 * v, 0.03, 'bandpass', 3100, 3); },
  };
  const FU = { x: 1, X: 1.35, o: 0.5 };
  const sem = (E, i) => E[((i % E.length) + E.length) % E.length] + 12 * Math.floor(i / E.length);
  const dura = (p, k) => { let q = k + 1; while (q < p.length && p[q] === '-') q++; return q - k; };
  /** Toca el hueco número paso de una canción en el instante t (e: lo que dura un hueco) */
  function toca(S, paso, t0, e) {
    const n = S.n || 16, k = paso % n, bar = Math.floor(paso / n), t = t0 + (S.sw ? (S.sw8 ? (k % 4 === 2 ? 2 * e * S.sw : 0) : k % 2 ? e * S.sw : 0) : 0), E = S.ea || S.esc, R = S.root + (S.sube ? (Math.floor(bar / 16) % 4) * S.sube : 0);
    const gr = +S.ac[bar % S.ac.length], sg = +S.ac[(bar + 1) % S.ac.length], voz = (j) => { const a = sem(E, gr + 2 * (j % 3)) + 12 * Math.floor(j / 3); return a; };
    const [bp, bi, bv] = S.bajo, b = bp[k];
    if (b !== '-') {
      const base = (g) => { const s = sem(E, g) % 12; return s > 6 ? s - 12 : s; }, x = b === 'n' ? base(sg) : b === 'c' ? base(sg) - 1 : base(gr) + (b === 't' ? sem(E, gr + 2) - sem(E, gr) : b === 'q' ? sem(E, gr + 4) - sem(E, gr) - (base(gr) > 2 ? 12 : 0) : b === 'o' ? 12 : 0);
      let bajo = R + x - 12; while (bajo > 50) bajo -= 12; while (bajo < 33) bajo += 12;
      I[bi](hz(bajo), t, dura(bp, k) * e * 0.92, bv);
    }
    const [ap, ai, av, ao] = S.arm, a = ap[k];
    if (a !== '-') {
      const d = dura(ap, k) * e * 0.7, alto = (s) => { let m = R + s + 12 * (ao - 1); while (m < 55) m += 12; while (m > 76) m -= 12; return hz(m); };
      if (a === 'x') for (let j = 0; j < (S.set ? 4 : 3); j++) I[ai](alto(j === 3 ? sem(E, gr + 6) : voz(j)), t + (ai === 'uke' || ai === 'nylon' ? j * 0.012 : 0), d, av);
      else { let m = R + voz(+a) + 12 * (ao - 1); while (m < 52) m += 12; while (m > 86) m -= 12; I[ai](hz(m), t, d, av); }
    }
    const [mi, mv, mc] = S.mel, fr = mc[S.fo_[bar % S.fo_.length]] || '', q = fr[k];
    if (q && q !== '-' && q !== '.') { const l = mi.split(','), i = l[Math.floor(bar / 8) % l.length]; I[i](hz(R + sem(S.esc, parseInt(q, 36)) + (S.root < 56 ? 12 : 0)), t, Math.min(dura(fr, k), 10) * e * 0.94, mv); }
    if (S.per) for (const c in S.per_) { const l = S.per_[c], g = l[bar % l.length][k]; if (FU[g]) P[c](t, FU[g] * (S.pv || 1)); }
    if (S.per && bar % 8 === 7 && k >= n - 4) (S.per.t || S.per.h ? P.h : P.s)(t, 0.35 + 0.15 * (k - n + 4));   // redoble al cerrar cada vuelta
    if (S.olas && k === 0 && bar % 4 === 1) ola(t0, 5.2, 0.5);
  }
  for (const id in SONES) {
    const S = SONES[id]; S.fo_ = S.mel[3].replace(/ /g, ''); S.per_ = {}; for (const c in S.per || {}) S.per_[c] = S.per[c].trim().split(/ +/);
    S.toca = (paso, t, e) => toca(S, paso, t, e); S.ent = 0.12; SONGS['mg-' + id] = S;
  }
}
