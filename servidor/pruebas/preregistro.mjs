// Prueba las reglas del preregistro en los emuladores de Firebase (cuentas en 9099 y base de datos en 9000, proyecto demo-pa).
//   node servidor/pruebas/preregistro.mjs                              → las de hoy, herramientas/reglas-firebase.json
//   node servidor/pruebas/preregistro.mjs servidor/reglas.json         → las del servidor
import { readFileSync } from 'node:fs';
const A = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:', D = 'http://127.0.0.1:9000/', NS = `ns=${process.env.BASE || 'demo-pa-default-rtdb'}`, DU = { Authorization: 'Bearer owner' };
const REGLAS = new URL('../../' + (process.argv[2] || 'herramientas/reglas-firebase.json'), import.meta.url);
let bien = 0, mal = 0; const es = (q, a, b) => { if (a === b) bien++; else { mal++; console.log('MAL', q, '→', a, 'y se esperaba', b); } };
const anonimo = async () => { const r = await (await fetch(A + 'signUp?key=x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' })).json(); return { uid: r.localId, t: r.idToken }; };
const pide = async (m, ruta, v, u) => (await fetch(`${D}${ruta}.json?${NS}${u ? '&auth=' + u.t : ''}`, { method: m, body: v === undefined ? undefined : JSON.stringify(v) })).status;
const pon = await fetch(`${D}.settings/rules.json?${NS}`, { method: 'PUT', headers: DU, body: readFileSync(REGLAS) }); if (!pon.ok) { console.log('Las reglas no valen:', await pon.text()); process.exit(1); }

const HORA = { '.sv': 'timestamp' }, D0 = { correo: 'ana@correo.com', en: 'android', idioma: 'es', prueba: true, t: HORA }, a = await anonimo(), b = await anonimo(), mia = 'preregistro/' + a.uid, con = (m) => ({ ...D0, ...m }), sin = (k) => { const o = { ...D0 }; delete o[k]; return o; };
es('apuntarse', await pide('PUT', mia, D0, a), 200);
es('cambiarlo', await pide('PUT', mia, con({ en: 'web', prueba: false }), a), 200);
es('leer lo mío', await pide('GET', mia, undefined, a), 200);
es('leer lo de otra persona', await pide('GET', mia, undefined, b), 401);
es('leer sin identidad', await pide('GET', mia), 401);
es('leer la lista entera', await pide('GET', 'preregistro', undefined, a), 401);
es('escribir en lo de otra persona', await pide('PUT', mia, D0, b), 401);
es('borrar lo de otra persona', await pide('DELETE', mia, undefined, b), 401);
es('borrar la lista', await pide('DELETE', 'preregistro', undefined, a), 401);
es('apuntarse sin identidad', await pide('PUT', 'preregistro/inventado', D0), 401);
for (const c of ['', 'ana', 'ana@', '@correo.com', 'ana@correo', 'ana correo@x.com', 'a@b@c.com', 'ana@correo.com,otra@x.com', '<b>@x.com', 'ana@Correo.com', `${'x'.repeat(115)}@correo.com`, 7, null, { x: 1 }]) es('correo ' + JSON.stringify(c), await pide('PUT', mia, con({ correo: c }), a), 401);
for (const c of ['ana.perez+juegos@sub.correo.co.uk', "o'neil_1@x-y.es", 'ñandú@correo.es']) es('correo ' + c, await pide('PUT', mia, con({ correo: c }), a), 200);
for (const m of [{ en: 'tele' }, { en: 1 }, { idioma: 'de' }, { prueba: 'si' }, { prueba: 1 }, { t: 1 }, { t: Date.now() + 9e6 }, { otro: 'x' }, { nombre: 'Ana' }]) es('dato ' + JSON.stringify(m), await pide('PUT', mia, con(m), a), 401);
for (const k of Object.keys(D0)) es('sin ' + k, await pide('PUT', mia, sin(k), a), 401);
es('quitarse', await pide('DELETE', mia, undefined, a), 200);
es('ya no está', await (await fetch(`${D}${mia}.json?${NS}`, { headers: DU })).text(), 'null');
console.log(`${bien} bien, ${mal} mal`); process.exitCode = mal ? 1 : 0;
