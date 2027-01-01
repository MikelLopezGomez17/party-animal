// Escribe los dos avisos con los que Android y el iPhone comprueban que cocopartygame.com es de esta app (los enlaces de las salas la abren
// directamente, sin pasar por el navegador). Sale de apps/ajustes.properties: node herramientas/enlaces.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const R = new URL('../', import.meta.url), D = new URL('docs/.well-known/', R);
const A = Object.fromEntries(readFileSync(new URL('apps/ajustes.properties', R), 'utf8').split('\n').filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const huellas = A.androidHuellas.split(',').map((h) => h.replace(/[^0-9a-f]/gi, '').toUpperCase()).filter(Boolean);
if (!huellas.length || huellas.some((h) => h.length !== 64)) throw new Error('Las huellas de Android tienen que tener 64 letras y números');
if (A.appleEquipo && !/^[A-Z0-9]{10}$/.test(A.appleEquipo)) throw new Error('El Team ID de Apple tiene 10 letras y números');
mkdirSync(D, { recursive: true });
writeFileSync(new URL('assetlinks.json', D), JSON.stringify([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.cocoparty.juego', sha256_cert_fingerprints: huellas.map((h) => h.match(/../g).join(':')) } }], null, 1) + '\n');
const ios = new URL('apple-app-site-association', D);
if (A.appleEquipo) writeFileSync(ios, JSON.stringify({ applinks: { details: [{ appIDs: [A.appleEquipo + '.com.cocoparty.juego'], components: [{ '/': '/index.html', '?': { sala: '?????' } }, { '/': '/', '?': { sala: '?????' } }] }] } }, null, 1) + '\n');
else rmSync(ios, { force: true });
console.log(`Enlaces: Android con ${huellas.length} huella(s), iPhone ${A.appleEquipo ? 'listo' : 'pendiente del Team ID'}`);
