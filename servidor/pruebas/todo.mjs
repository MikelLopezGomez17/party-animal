// Prueba el servidor entero en local, con los emuladores de Firebase en marcha y una Google Play y una Apple de mentira.
//   (los emuladores se arrancan con las mismas dos: APPLE_PRUEBA=<carpeta>/raiz.der PLAY_PRUEBA=http://127.0.0.1:9777)
//   APPLE_PRUEBA=<carpeta de certificados.sh>/raiz.der node servidor/pruebas/todo.mjs
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { sign, createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { diaDe, misDia, limpiaCartera, apunta } from '../comun/misiones.js';
import { deTienda, COSAS } from '../comun/catalogo.js';
import { semDe } from '../comun/misiones.js';
const P = 'demo-pa', A = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:', D = 'http://127.0.0.1:9000/', F = `http://127.0.0.1:5001/${P}/europe-west1/api/`, NS = `ns=${process.env.BASE || P}`;
let bien = 0, mal = 0;
const es = (q, a, b = true) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? bien++ : (mal++, console.log('MAL', q, '→', JSON.stringify(a), 'y se esperaba', JSON.stringify(b))); };
const jp = async (u, b, h = {}, m = 'POST') => { const r = await fetch(u, { method: m, headers: { 'Content-Type': 'application/json', ...h }, body: b === undefined ? undefined : JSON.stringify(b) }); return { st: r.status, h: r.headers, ...(await r.json().catch(() => null) || {}) }; };
const DU = { Authorization: 'Bearer owner' };
const mira = async (ruta) => (await fetch(`${D}${ruta}.json?${NS}`, { headers: DU })).json();
const pon = async (ruta, v) => { await fetch(`${D}${ruta}.json?${NS}`, { method: 'PUT', headers: DU, body: JSON.stringify(v) }); };
const directo = async (ruta, v, idt, m = 'PUT') => (await fetch(`${D}${ruta}.json?${NS}${idt ? '&auth=' + idt : ''}`, { method: m, ...(m === 'GET' ? {} : { body: JSON.stringify(v) }) })).status;
const anonimo = async () => { const r = await jp(A + 'signUp?key=x', { returnSecureToken: true }); return { uid: r.localId, t: r.idToken }; };
const conCorreo = async (c) => { const r = await jp(A + 'signUp?key=x', { email: c, password: 'Coco1234!', returnSecureToken: true }); return { uid: r.localId, t: r.idToken }; };
const llama = (q, u, b = {}, h = {}) => jp(F + q, b, { ...(u ? { Authorization: 'Bearer ' + u.t } : {}), ...h });
const que = async (q, u, b) => { const r = await llama(q, u, b); return r.e || r.st; };
const suf = Date.now().toString(36).slice(-6), PF = { nm: 'x', an: 'cabra', co: '#ff0000', h: 'no', e: 'no', n: 'no' };

// Las reglas de verdad en la base de datos que usa el servidor (según la versión del emulador, solo las pone en otra)
await fetch(`${D}.settings/rules.json?${NS}`, { method: 'PUT', headers: DU, body: readFileSync(new URL('../reglas.json', import.meta.url)) });

// ---------- La Google Play de mentira ----------
const play = {}, visto = [];
const sv = http.createServer((q, r) => {
  const t = /products\/([^/]+)\/tokens\/([^:/]+)(:acknowledge|:consume)?$/.exec(q.url), p = t && play[t[2]]; visto.push(q.method + ' ' + (t?.[3] || ''));
  if (!p || (p.prod || 'juego_completo') !== t[1]) { r.writeHead(p ? 400 : 404); return r.end('{}'); }
  if (t[3]) p[t[3] === ':consume' ? 'consumptionState' : 'acknowledgementState'] = 1;
  r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(t[3] ? {} : p));
}).listen(9777, '127.0.0.1');
// ---------- La Apple de mentira ----------
const C = dirname(process.env.APPLE_PRUEBA), b64 = (x) => Buffer.from(x).toString('base64url');
const firma = (o, cert = 'hoja') => {
  const x = b64(JSON.stringify({ alg: 'ES256', x5c: ['hoja', 'medio', 'raiz'].map((k) => readFileSync(`${C}/${k}.der`).toString('base64')) })) + '.' + b64(JSON.stringify(o));
  return x + '.' + sign('sha256', Buffer.from(x), { key: readFileSync(`${C}/${cert}.key`), dsaEncoding: 'ieee-p1363' }).toString('base64url');
};
const compraA = (id, m = {}) => ({ transactionId: id, originalTransactionId: id, bundleId: 'com.cocoparty.juego', productId: 'juego_completo', purchaseDate: Date.now(), type: 'Non-Consumable', environment: 'Sandbox', signedDate: Date.now(), ...m });

// ---------- La puerta ----------
es('sin pase', await que('cartera', null, { ops: [] }), 'sesion');
es('pase falso', await que('cartera', { t: 'a.b.c' }, { ops: [] }), 'sesion');
const yo = await conCorreo(`uno${suf}@prueba.es`), an = await anonimo();
es('cosa que no existe', await que('constructor', yo), 'nada');
es('GET no', (await jp(F + 'cartera', undefined, {}, 'GET')).e, 'metodo');
es('origen bueno', (await llama('pase', an, { ap: 'aaaaaaaa1' }, { Origin: 'https://cocopartygame.com' })).h.get('access-control-allow-origin'), 'https://cocopartygame.com');
es('origen malo', (await llama('pase', an, { ap: 'aaaaaaaa1' }, { Origin: 'https://otra.com' })).h.get('access-control-allow-origin'), null);

// ---------- Crear la cuenta ----------
const al = (o = {}) => ({ usuario: 'Uno_' + suf, nacimiento: '1990-05-05', perfil: PF, ...o });
es('anónimo no crea ficha', await que('alta', an, al()), 'cuenta');
es('nombre feo', await que('alta', yo, al({ usuario: 'putamadre' })), 'nombre');
es('nombre reservado', await que('alta', yo, al({ usuario: 'Admin' })), 'nombre');
es('menor de edad', await que('alta', yo, al({ nacimiento: `${new Date().getFullYear() - 8}-01-01` })), 'edad');
es('fecha rara', await que('alta', yo, al({ nacimiento: '2001-02-30' })), 'edad');
es('perfil raro', await que('alta', yo, al({ perfil: { ...PF, co: 'red' } })), 'datos');
es('cartera sin ficha', await que('cartera', yo, { ops: [] }), 'cuenta');
const f1 = await llama('alta', yo, al());
es('ficha creada', [f1.st, f1.usuario, f1.correo, f1.perfil.nm], [200, 'Uno_' + suf, `uno${suf}@prueba.es`, 'Uno_' + suf]);
es('repetir no la cambia', (await llama('alta', yo, al({ usuario: 'Otro' + suf }))).usuario, 'Uno_' + suf);
const dos = await conCorreo(`dos${suf}@prueba.es`);
es('usuario cogido', await que('alta', dos, al({ usuario: 'UNO_' + suf })), 'usuario');
es('otro usuario', await que('alta', dos, al({ usuario: 'Dos' + suf })), 200);

// ---------- La base de datos no deja tocar nada a mano ----------
for (const [r, v] of [[`cartera/${yo.uid}`, { m: 9999 }], [`cartera/${yo.uid}/m`, 9999], [`cartera/${yo.uid}/inv/l_x`, true], [`pack/${yo.uid}`, { c: 'g1' }], [`compras/gx`, { u: yo.uid }], [`prestado/${yo.uid}`, { de: 'x', h: 9e15 }], [`aparatos/${yo.uid}`, null], [`nombres/otro`, yo.uid], [`usuarios/${yo.uid}/correo`, 'a@b.c'], [`usuarios/${yo.uid}`, null], [`usuarios/${dos.uid}/perfil`, PF]]) es('no deja escribir ' + r, await directo(r, v, yo.t), 401);
es('deja cambiar mi perfil', await directo(`usuarios/${yo.uid}/perfil`, { ...PF, nm: 'Yo' }, yo.t), 200);
es('no deja leer lo de otro', [await directo(`cartera/${dos.uid}`, 0, yo.t, 'GET'), await directo(`usuarios/${dos.uid}`, 0, yo.t, 'GET'), await directo('compras', 0, yo.t, 'GET'), await directo('pack', 0, yo.t, 'GET')], [401, 401, 401, 401]);

// ---------- Cocotazos ----------
const hoy = diaDe(Date.now());
let k = await llama('cartera', yo, { ops: [{ o: 'lleva', d: hoy, g: 'p1', a: { monmg: 500 } }] });
es('sin haber entrado no cuenta', [k.m, JSON.parse(k.prog).h], [0, {}]);
const TODO = { parti: 1, victo: 1, amigo: 1, gana: 30, mini: 30, monmg: 600, anda: 500, reto: 9, dobles: 9, tesoro: 9, secreta: 9, gequipo: 9, cactus: 9, agua: 9, dist: 99, racha: 99, ...Object.fromEntries(['ya', 'lava', 'comba', 'saco', 'karts', 'chef'].map((x) => ['j_' + x, 1])) };
const deHoy = limpiaCartera(null); apunta(deHoy, { o: 'nada', d: hoy }); for (const m of misDia(deHoy)) TODO[m.k] ??= m.n;   // y las tres de hoy, sean las que sean
const op = [{ o: 'entra', d: hoy, g: 'p2' }, { o: 'lleva', d: hoy, g: 'p2', a: TODO }];
k = await llama('cartera', yo, { ops: op });
const m1 = k.m; es('gana algo, y no una barbaridad', m1 > 0 && m1 <= 600); es('racha no se inventa', JSON.parse(k.prog).h.racha, 1);
k = await llama('cartera', yo, { ops: op }); es('repetir lo mismo no da más', k.m, m1);
k = await llama('cartera', yo, { ops: [{ o: 'entra', d: hoy + 9, g: 'p3' }, { o: 'lleva', d: hoy + 9, g: 'p3', a: TODO }, { o: 'entra', d: hoy - 1, g: 'p4' }, { o: 'lleva', d: hoy - 1, g: 'p4', a: TODO }] });
es('otro día no vuelve a dar las del día', JSON.parse(k.prog).d, hoy);
es('números raros', (await llama('cartera', yo, { ops: [{ o: 'entra', d: hoy, g: 'p5' }, { o: 'lleva', d: hoy, g: 'p5', a: { monmg: 1e12, '../x': 5, anda: -5, reto: 'NaN' } }, null, 7, { o: 'dev', v: 1300 }] })).st, 200);
es('tope por partida', JSON.parse((await mira(`cartera/${yo.uid}`)).prog).h.monmg <= 600 * 3 + 700);
es('sin lista', await que('cartera', yo, { ops: 'x' }), 'datos');
const m2 = (await mira(`cartera/${yo.uid}`)).m;
for (let i = 0; i < 25; i++) if (i % 5 === 0) await llama('cartera', yo, { ops: [0, 1, 2, 3, 4].map((j) => ({ o: 'entra', d: hoy, g: `q${i}${j}` })) });
es('20 partidas al día', (await mira(`cartera/${yo.uid}/n`)).p > 20, true);
k = await llama('cartera', yo, { ops: [{ o: 'entra', d: hoy, g: 'zz' }, { o: 'lleva', d: hoy, g: 'zz', a: TODO }] }); es('de ahí en adelante no cuenta', k.m, m2);

// ---------- La tienda ----------
const venta = deTienda(semDe(hoy)), x = venta[0], fuera = COSAS.find((y) => y.v && !y.fijo && !venta.includes(y));
es('no está en la tienda', await que('compra', yo, { id: fuera.id }), 'retirado');
es('no existe', await que('compra', yo, { id: '../m' }), 'datos');
es('sin confirmar el correo', await que('compra', yo, { id: x.id }), 'correo');
await jp(A.replace('/v1/accounts:', `/v1/projects/${P}/accounts:`) + 'update', { localId: yo.uid, emailVerified: true }, DU);
yo.t = (await jp(A + 'signInWithPassword?key=x', { email: `uno${suf}@prueba.es`, password: 'Coco1234!', returnSecureToken: true })).idToken;
await pon(`cartera/${yo.uid}/m`, x.v - 1); es('le falta 1', await que('compra', yo, { id: x.id }), 'falta');
await pon(`cartera/${yo.uid}/m`, x.v * 2 + 5);
const r2 = await Promise.all([llama('compra', yo, { id: x.id }), llama('compra', yo, { id: x.id })]);   // dos a la vez
es('comprado una sola vez', [r2.map((q) => q.st), (await mira(`cartera/${yo.uid}`)).m, (await mira(`cartera/${yo.uid}/inv`))], [[200, 200], x.v + 5, { [x.c]: true }]);

// ---------- El pack: Google ----------
const tk = (n) => `tok_${suf}_${n}_aaaaaaaaaaaaaaaa`, G = (n, m = {}) => { play[tk(n)] = { purchaseState: 0, acknowledgementState: 0, orderId: 'GPA.' + n, ...m }; return { tienda: 'google', recibo: tk(n) }; };
es('recibo inventado', await que('pack', yo, { tienda: 'google', recibo: tk('nada') }), 'recibo');
es('recibo con trampas', await que('pack', yo, { tienda: 'google', recibo: '../../../otra/cosa/que/no' }), 'recibo');
es('tienda inventada', await que('pack', yo, { tienda: 'x', recibo: tk(1) }), 'datos');
es('sin pagar todavía', (await llama('pack', yo, G('pend', { purchaseState: 2 }))).pendiente, true);
es('y no lo tiene', (await llama('pase', yo, { ap: 'aparato01' })).pack, false);
es('compra buena', (await llama('pack', yo, G('uno'))).pack, true);
es('confirmada en Google', play[tk('uno')].acknowledgementState, 1);
es('lo tiene', (await llama('pase', yo, { ap: 'aparato01', nm: 'Tablet <b>' })).de, 'cuenta');
const cu = 'compras/g' + createHash('sha256').update(tk('uno')).digest('hex').slice(0, 40), DIA = 864e5;
es('la misma compra en otra cuenta, no', await que('pack', dos, { tienda: 'google', recibo: tk('uno') }), 'otra');
await pon(cu + '/t', Date.now() - 8 * DIA);
es('sin pedirlo nadie, no se quita', await que('pack', dos, { tienda: 'google', recibo: tk('uno'), callado: true }), 'otra');
es('a la semana sí se puede cambiar', [await que('pack', dos, { tienda: 'google', recibo: tk('uno') }), !!(await mira(`pack/${yo.uid}`)), !!(await mira(`pack/${dos.uid}`))], [200, false, true]);
es('…pero no volver enseguida', await que('pack', yo, { tienda: 'google', recibo: tk('uno') }), 'otra');

// ---------- Comprar sin cuenta y pasarlo a la cuenta ----------
es('compra sin cuenta', (await llama('pack', an, G('anon'))).pack, true);
es('lo tiene el aparato', (await llama('pase', an, { ap: 'aparato09' })).pack, true);
es('al entrar se pasa a la cuenta', (await llama('pack', yo, { tienda: 'google', recibo: tk('anon') })).pack, true);
es('y ya no lo tiene el anónimo', (await llama('pase', an, { ap: 'aparato09' })).pack, false);

// ---------- Dos aparatos ----------
const ap = (n, o = {}) => llama('pase', yo, { ap: 'aparato0' + n, ...o });
es('segundo aparato', (await ap(2)).pack, true);
es('el tercero no, sin iniciar sesión', (await ap(3)).fuera, true);
es('al iniciar sesión en el tercero, entra', (await ap(3, { entra: true })).pack, true);
es('y sale el más antiguo', [(await ap(1)).fuera, (await ap(2)).pack], [true, true]);
es('al cerrar sesión deja sitio', [(await llama('sale', yo, { ap: 'aparato03' })).ok, (await ap(1)).pack], [true, true]);
es('nombre del aparato limpio', Object.values(await mira(`aparatos/${yo.uid}`)).every((v) => !/[<>]/.test(v.nm)));

// ---------- Prestárselo a la pantalla de la sala ----------
const tv = await anonimo(), tv2 = await anonimo();
es('sin sala no', await que('presta', yo, { a: tv.uid }), 'sala');
await pon(`sala/${tv.uid}/cod`, 'C2D3F'); await pon(`sala/${tv2.uid}/cod`, 'C2D3G');
es('quien no lo tiene no presta', await que('presta', an, { a: tv.uid }), 'sinpack');
es('presta', (await llama('presta', yo, { a: tv.uid })).ok, true); es('la tele lo tiene', (await llama('pase', tv, { ap: 'latele0001' })).de, 'prestado');
await llama('presta', yo, { a: tv2.uid });
es('solo una pantalla a la vez', [(await llama('pase', tv, { ap: 'latele0001' })).pack, (await llama('pase', tv2, { ap: 'latele0002' })).pack], [false, true]);

// ---------- El pack: Apple ----------
const J = 'A' + suf, tres = await conCorreo(`tres${suf}@prueba.es`); await llama('alta', tres, al({ usuario: 'Tres' + suf }));
es('Apple buena', (await llama('pack', tres, { tienda: 'apple', recibo: firma(compraA(J)) })).pack, true);
es('Apple mal firmada', await que('pack', dos, { tienda: 'apple', recibo: firma(compraA(J + 1), 'medio') }), 'recibo');
es('Apple de otra app', await que('pack', dos, { tienda: 'apple', recibo: firma(compraA(J + 2, { bundleId: 'com.otra' })) }), 'recibo');
es('Apple de otro producto', await que('pack', dos, { tienda: 'apple', recibo: firma(compraA(J + 3, { productId: 'monedas' })) }), 'recibo');
es('Apple basura', await que('pack', dos, { tienda: 'apple', recibo: 'hola' }), 'recibo');
const av = (tipo, t) => firma({ notificationType: tipo, notificationUUID: '1', version: '2.0', signedDate: Date.now(), data: { bundleId: 'com.cocoparty.juego', environment: 'Sandbox', signedTransactionInfo: firma(t) } });
es('aviso falso', (await llama('apple', null, { signedPayload: 'x.y.z' })).e, 'recibo'); es('sigue teniéndolo', !!(await mira(`pack/${tres.uid}`)), true);
es('devolución de Apple', [(await llama('apple', null, { signedPayload: av('REFUND', compraA(J, { revocationDate: Date.now() })) })).ok, await mira(`pack/${tres.uid}`)], [true, null]);
es('no se recupera lo devuelto', await que('pack', tres, { tienda: 'apple', recibo: firma(compraA(J, { revocationDate: Date.now() })) }), 'anulada');

// ---------- Los packs de Cocotazos ----------
const Gc = (n, prod, m = {}) => ({ ...G(n, { consumptionState: 0, prod, ...m }), prod }), sal = async (u) => (await mira(`cartera/${u.uid}/m`)) || 0;
const s0 = await sal(yo), d0 = await sal(dos), c3 = Gc('c3', 'cocos_3'), r3 = await llama('cocos', yo, c3);
es('un pack suma lo suyo', [r3.mas, r3.m, await sal(yo)], [2880, s0 + 2880, s0 + 2880]);
es('y se gasta en Google', [play[tk('c3')].consumptionState, play[tk('c3')].acknowledgementState], [1, 0]);
es('el mismo recibo no suma dos veces', [(await llama('cocos', yo, c3)).mas, await sal(yo)], [0, s0 + 2880]);
const rd = await llama('cocos', dos, c3);
es('ni vale en otra cuenta', [rd.mas, rd.otra, await sal(dos)], [0, true, d0]);
es('decir que es el más caro no cuela', await que('cocos', yo, { ...Gc('c1', 'cocos_1'), prod: 'cocos_6' }), 'recibo');
es('un pack inventado, tampoco', await que('cocos', yo, { ...Gc('cx', 'cocos_1'), prod: 'cocos_99' }), 'recibo');
es('el juego completo no da Cocotazos', await que('cocos', yo, { ...G('cj'), prod: 'juego_completo' }), 'datos');
es('ni un pack da el juego completo', await que('pack', dos, { tienda: 'google', recibo: tk('c1') }), 'recibo');
es('pack sin pagar todavía', [(await llama('cocos', yo, Gc('cp', 'cocos_2', { purchaseState: 2 }))).pendiente, await sal(yo)], [true, s0 + 2880]);
es('sin cuenta no hay cartera', await que('cocos', an, Gc('ca', 'cocos_2')), 'cuenta');
await llama('cartera', yo, { ops: [] });
es('jugar no borra los recibos', [(await llama('cocos', yo, c3)).mas, Object.keys(await mira(`cartera/${yo.uid}/pag`)).length], [0, 1]);
const Ac = (id, m = {}) => ({ tienda: 'apple', recibo: firma(compraA(id, { productId: 'cocos_4', type: 'Consumable', ...m })) });
es('pack de Apple, con la cartera sin estrenar', [(await llama('cocos', tres, Ac(J + 5))).m, (await llama('cocos', tres, Ac(J + 5))).mas], [5200, 0]);
es('comprar dos veces el mismo suma dos veces', (await llama('cocos', tres, Ac(J + 6))).m, 10400);
es('Apple devuelve un pack', [(await llama('apple', null, { signedPayload: av('REFUND', compraA(J + 5, { productId: 'cocos_4', revocationDate: Date.now() })) })).ok, await sal(tres)], [true, 5200]);
es('lo devuelto no vuelve', [await que('cocos', tres, Ac(J + 5)), await sal(tres)], ['anulada', 5200]);
play[tk('c3')].purchaseState = 1; await pon(`cartera/${yo.uid}/m`, 1000);
es('Google devuelve un pack ya gastado', [await que('cocos', yo, c3), await sal(yo)], ['anulada', 0]);
const c2 = Gc('c2', 'cocos_2'); es('otro pack', (await llama('cocos', dos, c2)).m, d0 + 1320);

// ---------- Devolución de Google ----------
play[tk('anon')].purchaseState = 1;
es('Google devuelve', await que('pack', yo, { tienda: 'google', recibo: tk('anon') }), 'anulada');
es('se quita, y a la pantalla también', [await mira(`pack/${yo.uid}`), (await llama('pase', tv2, { ap: 'latele0002' })).pack], [null, false]);

// ---------- Borrar la cuenta ----------
es('borrar', (await llama('borra', dos)).ok, true);
es('no queda nada', [await mira(`usuarios/${dos.uid}`), await mira(`nombres/dos${suf}`), await mira(`cartera/${dos.uid}`), await mira(`pack/${dos.uid}`), await mira(`aparatos/${dos.uid}`)], [null, null, null, null, null]);
const rastro = await mira(cu);
es('de la compra solo queda el pedido', [rastro.ped, rastro.u], ['GPA.uno', undefined]);
es('y su pase ya no vale', await que('borra', dos), 'sesion');
es('los packs de una cuenta borrada no valen en otra', [(await llama('cocos', yo, c2)).mas, await sal(yo)], [0, 0]);
es('la compra se puede recuperar en otra cuenta', await que('pack', yo, { tienda: 'google', recibo: tk('uno') }), 200);

// ---------- Deprisa, deprisa ----------
const muchas = []; for (let i = 0; i < 16; i++) muchas.push(await que('pack', tres, { tienda: 'x' })); es('se frena a quien machaca', muchas.includes('muchos'));
sv.close(); console.log(`${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
