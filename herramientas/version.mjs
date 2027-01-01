// Prepara una versión nueva del juego: apunta la huella de cada archivo de docs/ en docs/version.json.
//   node herramientas/version.mjs 1.1 "Qué cambia" "Otra cosa que cambia"
//   Las notas en los demás idiomas: --notas archivo.json  →  { "en": ["…"], "it": […], "fr": […], "pt": […] }
// Con --comprueba solo mira que version.json esté al día.
// --app N --obligatoria hace que las apps de Android más viejas que N dejen de actualizarse solas y pidan descargar la nueva.
// No usarlo si el juego sigue funcionando en ellas: lo que necesite la app nueva se ofrece dentro del juego, sin obligar a nadie.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
const D = new URL('../docs/', import.meta.url).pathname, F = join(D, 'version.json'), args = process.argv.slice(2);
const FUERA = (p) => p.startsWith('anteriores/') || p.startsWith('taller/') || p.startsWith('reels/') || p.startsWith('web/') || p.startsWith('canciones/') || p.startsWith('.well-known/') || p === 'version.json' || p === 'sw.js' || ['.nojekyll', '.assetsignore', '_headers', '404.html', 'robots.txt', 'sitemap.xml'].includes(p) || p.endsWith('.apk');
const lista = (d) => readdirSync(d).sort().flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? lista(f) : [relative(D, f)]; }).filter((p) => !FUERA(p));
const archivos = Object.fromEntries(lista(D).map((p) => [p, createHash('sha256').update(readFileSync(join(D, p))).digest('hex')]));
for (const p of Object.keys(archivos)) if (!/^[\w./-]+$/.test(p) || p.includes('..')) throw new Error('Nombre de archivo no válido: ' + p);
// Con la protección puesta, el código escrito dentro de la página no se ejecuta: todo va en archivos
for (const f of ['index.html', 'google.html', 'privacidad.html']) {
  const x = readFileSync(join(D, f), 'utf8');
  if (!x.includes("script-src 'self';")) throw new Error(f + ': falta la protección (Content-Security-Policy)');
  if (/<script(?![^>]*\ssrc=)|\son[a-z]+=/i.test(x)) throw new Error(f + ': lleva código dentro de la página y no se ejecutaría. Ponlo en un archivo .js');
}
const antes = existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : { v: 0, nombre: '0', app: 1 };
if (args[0] === '--comprueba') {
  const mal = [...new Set([...Object.keys(archivos), ...Object.keys(antes.archivos || {})])].filter((p) => archivos[p] !== (antes.archivos || {})[p]);
  console.log(mal.length ? 'SIN APUNTAR: ' + mal.join(', ') : `Versión ${antes.nombre} (${antes.v}) al día: ${Object.keys(archivos).length} archivos`);
  process.exit(mal.length ? 1 : 0);
}
let app = antes.app || 1; const k = args.indexOf('--app'); if (k >= 0) app = +args.splice(k, 2)[1];
const ob = args.indexOf('--obligatoria'); if (ob >= 0) args.splice(ob, 1);
if (app > (antes.app || 1) && ob < 0) throw new Error('Subir --app obliga a todos a descargar la app otra vez. Si es de verdad lo que se quiere, añade --obligatoria');
let i18n; const ni = args.indexOf('--notas'); if (ni >= 0) i18n = JSON.parse(readFileSync(args.splice(ni, 2)[1], 'utf8'));
const [nombre, ...notas] = args;
if (existsSync(join(D, 'idioma.js'))) for (const l of ['en', 'it', 'fr', 'pt']) if (!i18n || (i18n[l] || []).length !== notas.length) throw new Error('Faltan las notas en ' + l + ' (--notas archivo.json)');
if (existsSync(join(D, 'idioma.js'))) { const r = spawnSync('node', [new URL('./idiomas.mjs', import.meta.url).pathname], { encoding: 'utf8' }); if (r.status) throw new Error('Hay textos sin traducir (herramientas/idiomas.mjs):\n' + r.stdout + r.stderr); }
if (!/^\d+(\.\d+){1,2}$/.test(nombre || '')) throw new Error('Falta el nombre de la versión, por ejemplo 1.1');
writeFileSync(F, JSON.stringify({ v: antes.v + 1, nombre, fecha: new Date().toISOString().slice(0, 10), app, notas, i18n, archivos }, null, 1) + '\n');
console.log(`Versión ${nombre} (${antes.v + 1}): ${Object.keys(archivos).length} archivos`);
