// Prepara una versión nueva del juego: apunta la huella de cada archivo de docs/ en docs/version.json.
//   node herramientas/version.mjs 1.1 "Qué cambia" "Otra cosa que cambia"
// Con --comprueba solo mira que version.json esté al día. Con --app N dice qué app de Android hace falta como mínimo.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
const D = new URL('../docs/', import.meta.url).pathname, F = join(D, 'version.json'), args = process.argv.slice(2);
const FUERA = (p) => p === 'version.json' || p === 'sw.js' || p === '.nojekyll' || p.endsWith('.apk');
const lista = (d) => readdirSync(d).sort().flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? lista(f) : [relative(D, f)]; }).filter((p) => !FUERA(p));
const archivos = Object.fromEntries(lista(D).map((p) => [p, createHash('sha256').update(readFileSync(join(D, p))).digest('hex')]));
for (const p of Object.keys(archivos)) if (!/^[\w./-]+$/.test(p) || p.includes('..')) throw new Error('Nombre de archivo no válido: ' + p);
const antes = existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : { v: 0, nombre: '0', app: 1 };
if (args[0] === '--comprueba') {
  const mal = [...new Set([...Object.keys(archivos), ...Object.keys(antes.archivos || {})])].filter((p) => archivos[p] !== (antes.archivos || {})[p]);
  console.log(mal.length ? 'SIN APUNTAR: ' + mal.join(', ') : `Versión ${antes.nombre} (${antes.v}) al día: ${Object.keys(archivos).length} archivos`);
  process.exit(mal.length ? 1 : 0);
}
let app = antes.app || 1; const k = args.indexOf('--app'); if (k >= 0) app = +args.splice(k, 2)[1];
const [nombre, ...notas] = args;
if (!/^\d+(\.\d+){1,2}$/.test(nombre || '')) throw new Error('Falta el nombre de la versión, por ejemplo 1.1');
writeFileSync(F, JSON.stringify({ v: antes.v + 1, nombre, fecha: new Date().toISOString().slice(0, 10), app, notas, archivos }, null, 1) + '\n');
console.log(`Versión ${nombre} (${antes.v + 1}): ${Object.keys(archivos).length} archivos`);
