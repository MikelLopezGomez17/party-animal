// Diccionarios de la web (docs/web/idiomas/xx.js): los textos propios (textos.json) y, del diccionario del juego, solo lo que la web usa.
// node herramientas/web/idiomas.mjs            → los escribe
// node herramientas/web/idiomas.mjs --comprueba → solo dice si están al día
import fs from 'node:fs';
const R = new URL('../../', import.meta.url), lee = (p) => fs.readFileSync(new URL(p, R), 'utf8'), LS = ['en', 'it', 'fr', 'pt'], D = {};
for (const l of LS) new Function('CCi', lee(`docs/idiomas/${l}.js`))({ pon: (x, d) => { D[x] = d; } });
const propios = JSON.parse(lee('herramientas/web/textos.json')), mios = new Set(propios.map((f) => f[0]));
if (mios.size !== propios.length) throw new Error('Hay textos repetidos en textos.json');
for (const f of propios) if (f.length !== 5 || f.some((t) => !t)) throw new Error('Faltan idiomas en: ' + f[0]);
const huecos = (t) => (t.match(/\{\d/g) || []).sort().join(); for (const f of propios) for (const t of f) if (huecos(t) !== huecos(f[0])) throw new Error('Los huecos no cuadran en: ' + f[0]);

// Lo que se puede leer en la web: su página, su código y las piezas del juego que enseña
const fuente = ['web/index.html', 'web/web.js', 'web/preregistro.js', 'web/juegos.js', 'web/trileros.js', 'web/personaje.js', 'web/armario.js', 'web/isla.js', 'web/aparatos.js', 'rules.js', 'guiamg.js', 'board.js'].map((f) => lee('docs/' + f)).join('\n').replace(/\\(['"`])/g, '$1').replace(/\s+/g, ' ');
const L = /[A-Za-zÀ-ÖØ-öø-ÿ]/, esta = (t) => { for (let i = fuente.indexOf(t); i >= 0; i = fuente.indexOf(t, i + 1)) if (!(L.test(t[0]) && L.test(fuente[i - 1] || '')) && !(L.test(t[t.length - 1]) && L.test(fuente[i + t.length] || ''))) return true; return false; };
const vale = (k) => { if (mios.has(k) || k.includes('@')) return false; const p = k.split(/\{\d\}/).map((t) => t.trim()).filter((t) => L.test(t)); return p.length > 0 && Math.max(...p.map((t) => t.length)) > (k.includes('{') ? 5 : 1) && p.every(esta); };
const claves = Object.keys(D.en).filter(vale), fr = (t) => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
let mal = 0; const mira = process.argv.includes('--comprueba'); fs.mkdirSync(new URL('docs/web/idiomas/', R), { recursive: true });
LS.forEach((l, i) => {
  const d = {}; for (const f of propios) d[f[0]] = l === 'fr' ? fr(f[i + 1]) : f[i + 1]; for (const k of claves) d[k] = D[l][k];
  const s = `// Hecho con herramientas/web/idiomas.mjs: no se toca a mano\nCCi.pon('${l}', ${JSON.stringify(d).replace(/","/g, '",\n"')});\n`, u = new URL(`docs/web/idiomas/${l}.js`, R), hay = fs.existsSync(u) ? fs.readFileSync(u, 'utf8') : '';
  if (mira) { if (hay !== s) { mal++; console.log(`docs/web/idiomas/${l}.js no está al día`); } } else fs.writeFileSync(u, s);
  if (!mira) console.log(`${l}: ${Object.keys(d).length} textos, ${Math.round(Buffer.byteLength(s) / 1024)} KB`);
});
if (mira && !mal) console.log('Idiomas de la web al día'); process.exitCode = mal ? 1 : 0;
