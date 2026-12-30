// Guarda en docs/anteriores/ una copia jugable de una versión ya publicada, para poder volver a ella o compararla.
//   node herramientas/guarda.mjs 2.4 0e47629        (nombre de la versión y su commit)
//   node herramientas/guarda.mjs --prueba 2.13 abc1234   copia de lo que aún no ha salido, en docs/taller/prueba/ (se quita al sacar la versión)
// Se quedan las dos más nuevas; las demás se quitan (siguen en el historial de git). No entran en version.json: nadie se las descarga.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, rmSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
const RAIZ = new URL('../', import.meta.url).pathname, A = join(RAIZ, 'docs/anteriores'), args = process.argv.slice(2), PR = args[0] === '--prueba' && !!args.shift(), [nombre, commit] = args;
if (!/^\d+\.\d+(\.\d+)?$/.test(nombre || '') || !/^[0-9a-f]{7,40}$/.test(commit || '')) throw new Error('Uso: node herramientas/guarda.mjs 2.4 0e47629');
const git = (...a) => execFileSync('git', ['-C', RAIZ, ...a], { maxBuffer: 1 << 28 });
const v = JSON.parse(git('show', `${commit}:docs/version.json`));
if (!PR && v.nombre !== nombre) throw new Error(`Ese commit es la versión ${v.nombre}, no la ${nombre}`);
const D = PR ? join(RAIZ, 'docs/taller/prueba') : join(A, nombre); rmSync(D, { recursive: true, force: true }); mkdirSync(D, { recursive: true });
// Sin la app, sin lo que actualiza y sin las propias copias: una versión guardada no se instala ni se actualiza
execFileSync('tar', ['-x', '-C', D, '--strip-components=1'], { input: git('archive', commit, 'docs') });
for (const f of ['PartyAnimal.apk', 'CoCoParty.apk', 'app.js', 'sw.js', 'version.json', 'manifest.json', 'google.html', 'google.js', 'anteriores', 'taller', 'reels', 'web', 'canciones']) rmSync(join(D, f), { recursive: true, force: true });
const cambia = (f, de, a) => { const p = join(D, f), t = readFileSync(p, 'utf8'); if (!t.includes(de)) throw new Error(`No encuentro «${de}» en ${f}`); writeFileSync(p, t.replace(de, a)); };
cambia('index.html', '<script type="module" src="./app.js"></script>', '<script type="module" src="./copia.js"></script>');
writeFileSync(join(D, 'copia.js'), `const p = document.getElementById('pver'); p.hidden = false; p.textContent = '${PR ? `Versión ${nombre} en pruebas` : `Copia de la versión ${nombre}`}'; p.style.cssText = 'margin:0;font-size:13px;font-weight:800;opacity:.75';\n`);
cambia('index.html', /<link rel="manifest"[^>]*>/.exec(readFileSync(join(D, 'index.html'), 'utf8'))[0], '<meta name="robots" content="noindex">');
writeFileSync(join(D, 'cuenta.js'), readFileSync(join(D, 'cuenta.js'), 'utf8').replace(/^  google: true,/m, '  google: false,'));   // Google solo sabe volver al juego actual; con correo sí se entra
// Al abrir el QR de una copia no se ofrece la app instalada: lleva la versión actual y se mezclarían las dos
writeFileSync(join(D, 'main.js'), readFileSync(join(D, 'main.js'), 'utf8').replace(/^const enNavegador = \(\) => ownNet\(\)/m, 'const enNavegador = () => false && ownNet()'));
if (PR) { console.log('Copia de prueba en docs/taller/prueba/'); process.exit(0); }
const num = (n) => n.split('.').reduce((s, x) => s * 1000 + Number(x), 0) * (n.split('.').length === 2 ? 1000 : 1);
const L = readdirSync(A).filter((n) => /^\d+\.\d+(\.\d+)?$/.test(n) && statSync(join(A, n)).isDirectory()).sort((a, b) => num(b) - num(a));
for (const n of L.splice(2)) rmSync(join(A, n), { recursive: true });
// Desde la 2.9.2 las salas y las cuentas funcionan de otra manera y las de antes ya no valen: a las copias más viejas se les pone la conexión nueva
for (const n of L.filter((n) => num(n) < num('2.9.2'))) for (const f of ['net.js', 'cuenta.js', 'cartera.js']) writeFileSync(join(A, n, f), readFileSync(join(RAIZ, 'docs', f), 'utf8').replace(/^  google: true,/m, '  google: false,'));
writeFileSync(join(A, 'index.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Versiones anteriores · CoCo Party</title>
<style>body{margin:0;min-height:100dvh;display:grid;place-content:center;gap:14px;padding:24px;box-sizing:border-box;background:#59bdfb;color:#1d1b3a;font:700 18px/1.4 system-ui,sans-serif;text-align:center}a{display:block;padding:14px 22px;background:#fff;border:3px solid #1d1b3a;border-radius:16px;box-shadow:0 4px 0 #1d1b3a;color:inherit;text-decoration:none;font-size:20px}a.s{background:#ffd23f}p{margin:0;max-width:34ch}</style>
<h1 style="margin:0">CoCo Party</h1><p>Copias para comparar o volver atrás. Para jugar juntos, todos tenéis que abrir la misma.</p><a class="s" href="../index.html">Versión actual</a>${L.map((n) => `<a href="./${n}/">Versión ${n}</a>`).join('')}</html>
`);
console.log('Guardadas:', L.join(', '), '· sitio:', existsSync(A) && execFileSync('du', ['-sh', A]).toString().split('\t')[0]);
