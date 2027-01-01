// Convierte la lista del preregistro en un CSV para avisar por correo.
//   1. Consola de Firebase → Realtime Database → pestaña «Datos» → preregistro → ⋮ → «Exportar JSON»
//   2. node herramientas/preregistro.mjs ~/Descargas/lista.json ~/Descargas/lista.csv            → todo el mundo
//      node herramientas/preregistro.mjs ~/Descargas/lista.json ~/Descargas/prueba.csv --prueba  → solo quien quiere probarlo antes
// Son correos de personas: ni el JSON ni el CSV se guardan en este repositorio, que es público. Para escribirles, en copia oculta (CCO).
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
const [de, a] = process.argv.slice(2).filter((x) => !x.startsWith('--')), prueba = process.argv.includes('--prueba');
if (!de || !a) { console.log('node herramientas/preregistro.mjs lista.json salida.csv [--prueba]'); process.exit(1); }
const dentro = relative(fileURLToPath(new URL('../', import.meta.url)), resolve(a)); if (!dentro.startsWith('..') && !isAbsolute(dentro)) { console.log('Ese CSV quedaría dentro del repositorio, que es público. Elige otra carpeta.'); process.exit(1); }
const j = JSON.parse(readFileSync(de, 'utf8')) || {}, filas = Object.values(j.preregistro || j).filter((x) => x && typeof x.correo === 'string' && typeof x.t === 'number').sort((x, y) => x.t - y.t);
// Quien se ha apuntado desde varios aparatos sale una vez, con lo último que dijo. Los que empiezan por «=», «+» o «-» se apartan: una hoja de cálculo los tomaría por fórmulas
const por = new Map(), raros = []; for (const f of filas) { const c = f.correo.toLowerCase(); if (/^[=+\-]/.test(c)) raros.push(c); else por.set(c, { ...por.get(c), ...f, correo: c }); }
const l = [...por.values()].filter((f) => !prueba || f.prueba === true), q = (t) => `"${String(t).replace(/"/g, '""')}"`;
writeFileSync(a, '\ufeffcorreo,idioma,juega en,quiere probar,apuntado\n' + l.map((f) => [f.correo, f.idioma, f.en, f.prueba ? 'sí' : 'no', new Date(f.t).toISOString().slice(0, 10)].map(q).join()).join('\n') + (l.length ? '\n' : ''));
const cuenta = (k) => Object.entries(l.reduce((o, f) => { o[f[k]] = (o[f[k]] || 0) + 1; return o; }, {})).map(([x, n]) => `${x} ${n}`).join(', ');
console.log(`${l.length} personas (${filas.length} apuntes)${l.length ? `\nDónde: ${cuenta('en')}\nIdioma: ${cuenta('idioma')}` : ''}${raros.length ? `\nApartados por raros: ${raros.join(' ')}` : ''}`);
