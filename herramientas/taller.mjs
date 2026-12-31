// CoCo Taller: la app aparte para repasar todo lo que hay en el juego. Se puede quitar entera sin tocar el juego:
// basta con borrar taller/, docs/taller/ y este archivo.
//   node herramientas/taller.mjs "Qué hay de nuevo" "Otra cosa"
//   --cambia ro:chandal,h:mago   dibujos que han cambiado (salen marcados en el Taller)
//   --juego "2.8, en pruebas"    si enseña algo que aún no ha salido en el juego
//   --app N                      si hay que instalar otra APK (N es su versionCode)
//   --prueba                     rehace la que hay sin subir el número
// Copia en docs/taller/vN/ lo que necesita de docs/ tal y como está ahora mismo, así que puede ir por delante del juego publicado.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
const RAIZ = new URL('../', import.meta.url).pathname, JUEGO = join(RAIZ, 'docs'), PAG = join(RAIZ, 'taller/pagina'), SAL = join(JUEGO, 'taller');
const args = process.argv.slice(2), saca = (n, v) => { const i = args.indexOf(n); return i < 0 ? undefined : v ? args.splice(i, 2)[1] : (args.splice(i, 1), true); };
const cambian = (saca('--cambia', 1) || '').split(',').filter(Boolean), nombre = saca('--juego', 1), app = saca('--app', 1), prueba = saca('--prueba');
const lee = (f) => readFileSync(f, 'utf8'), F = join(SAL, 'version.json'), antes = existsSync(F) ? JSON.parse(lee(F)) : { v: 0, app: 1 };
const v = prueba && antes.v ? antes.v : antes.v + 1, dir = 'v' + v, D = join(SAL, dir);
const ver = { v, dir, juego: nombre || JSON.parse(lee(join(JUEGO, 'version.json'))).nombre, fecha: new Date().toISOString().slice(0, 10), app: +(app || antes.app || 1), notas: args.length || !prueba ? args : antes.notas || [], cambian };

// Lo que main.js no comparte (iconos, ayuda, nombres de los colores) se saca de su código: main.js no se puede cargar sin arrancar el juego
const src = (lee(join(JUEGO, 'gestos.js')).replace(/^export const/gm, 'const') + lee(join(JUEGO, 'main.js'))).split('\n');   // los gestos tienen su propio archivo
function trozo(n) {
  const i = src.findIndex((l) => l.startsWith(`const ${n} =`) || l.startsWith(`function ${n}(`));
  if (i < 0) throw new Error(`No encuentro «${n}» en docs/main.js`);
  for (let j = i, t = ''; j < src.length && j < i + 200; j++) { t += src[j] + '\n'; try { new Function(t); return t; } catch { /* aún no está entero */ } }
  throw new Error(`No sé dónde acaba «${n}» en docs/main.js`);
}
// (y lo que esas partes usen a su vez, en el mismo orden que en main.js)
const sitio = (n) => src.findIndex((l) => l.startsWith(`const ${n} =`) || l.startsWith(`function ${n}(`)), DADOS = ['esc', 'hayCuentas', 'COCO'];
const arriba = src.flatMap((l) => /^(?:const|function) (\w+)/.exec(l)?.[1] || []).filter((n) => !DADOS.includes(n));
const quiero = new Map(['LISTS', 'DE_TIENDA', 'COLOR_NM', 'COIN', 'POSE_TXT', 'MD_TX', 'CARD_ICON', 'cardIcon', 'EMO_IC', 'ICONS', 'EMOTES', 'helpPart'].map((n) => [n, trozo(n)]));
// una función solo cuenta si se la llama o se pasa entera: la ayuda dice «juegan» o «vueltas» como palabras
const esFun = new Set(src.flatMap((l) => /^function (\w+)\(|^const (\w+) = (?:async )?(?:\([^)]*\)|\w+) =>/.exec(l)?.slice(1).filter(Boolean) || []));
const usa = (n) => new RegExp(esFun.has(n) ? `(?<![\\w\u00c0-\u024f.'"-])${n}(?=\\()|[(,]\\s*${n}\\s*[),]` : `(?<![\\w\u00c0-\u024f.'"-])${n}(?![\\w\u00c0-\u024f'":-])`);
for (let mas = true; mas;) { mas = false; for (const n of arriba) if (!quiero.has(n) && [...quiero.values()].some((t) => usa(n).test(t))) { quiero.set(n, trozo(n)); mas = true; } }
const partes = [...quiero].sort((a, b) => sitio(a[0]) - sitio(b[0])).map((x) => x[1]).join('');
const reglas = Object.keys(await import(join(JUEGO, 'rules.js'))).filter((n) => new RegExp(`\\b${n}\\b`).test(partes));
const zonas = lee(join(JUEGO, 'sfx.js')).split('const SONGS = {')[1].split('\n};')[0].match(/^ {2}(\w+): \{ bpm/gm).map((x) => x.trim().split(':')[0]);
const textos = `// Hecho por herramientas/taller.mjs con el código de main.js. No se toca a mano.
import { ${reglas.join(', ')} } from './rules.js';
import { ANIMALS, HATS, EYES, NECKS } from './scene.js';
import { drawIcon } from './island.js';
import { VALE } from './misiones.js';
export const VER = ${JSON.stringify(ver)};
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hayCuentas = () => true, COCO = '<span class="coco" aria-hidden="true"></span>', MARCAS = { PREMIO: VALE.reto };
${partes}
const MD_NM = Object.fromEntries(['todos', '1v1', '2v2', '1vN', 'jefe'].map((m) => [m, MD_TX([m])]));
export const ZONAS = ${JSON.stringify(zonas)};
export { LISTS, DE_TIENDA, COLOR_NM, COIN, COCO, POSE_TXT, MD_NM, MD_TX, cardIcon, ICONS, EMOTES, helpPart };
`;

for (const n of existsSync(SAL) ? readdirSync(SAL) : []) if (/^v\d+$/.test(n)) rmSync(join(SAL, n), { recursive: true });
mkdirSync(D, { recursive: true });
const hechos = new Set();
function copia(p) {   // un módulo y todo lo que carga
  if (hechos.has(p)) return; hechos.add(p);
  const t = p === 'textos.js' ? textos : lee(existsSync(join(PAG, p)) ? join(PAG, p) : join(JUEGO, p));
  mkdirSync(dirname(join(D, p)), { recursive: true }); writeFileSync(join(D, p), t);
  for (const [, q] of t.replace(/^\s*\/\/.*$/gm, '').matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+\.js)['"]/g)) copia(join(dirname(p), q));
}
copia('taller.js'); copia('vendor/three.module.min.js');
for (const f of readdirSync(JUEGO)) if (/^mg-\w+\.js$/.test(f)) copia(f);   // los minijuegos se cargan sueltos, cuando van a salir (minigames.js)
for (const f of ['index.html', 'taller.css', 'reels.css']) cpSync(join(PAG, f), join(D, f));
for (const f of ['img', 'fuentes']) cpSync(join(JUEGO, f), join(D, f), { recursive: true });
cpSync(join(PAG, 'portada.html'), join(SAL, 'index.html'));
writeFileSync(F, JSON.stringify(ver, null, 1) + '\n');
console.log('De main.js:', [...quiero.keys()].join(' '));
console.log(`Taller ${v} · juego ${ver.juego} · ${hechos.size} módulos`);
