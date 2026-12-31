// Vigila los idiomas: busca en el código todos los textos que se ven y dice cuáles no tienen traducción y qué traducciones están mal.
//   npm install --prefix /tmp/acorn acorn acorn-walk     (una vez: es lo que lee el código)
//   node herramientas/idiomas.mjs                        → lo que falta en cada idioma y las traducciones con huecos {0} cambiados
//   node herramientas/idiomas.mjs --no "texto"           → apunta que ese texto no se traduce (es un nombre interno, una marca…)
// Las traducciones están en docs/idiomas/en.js, it.js, fr.js y pt.js: { 'texto en español': 'traducción' }. El español es siempre la clave.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const D = new URL('../docs/', import.meta.url).pathname, NOF = new URL('./idiomas-no.json', import.meta.url).pathname, SOLO = '', nada = new Set(fs.existsSync(NOF) ? JSON.parse(fs.readFileSync(NOF)) : []);
if (process.argv[2] === '--no') { process.argv.slice(3).forEach((x) => nada.add(x)); fs.writeFileSync(NOF, JSON.stringify([...nada].sort(), null, 0).replace(/","/g, '",\n"') + '\n'); process.exit(0); }
if (!fs.existsSync((process.env.ACORN || '/tmp/acorn') + '/node_modules/acorn')) { console.log('Falta acorn: npm install --prefix /tmp/acorn acorn acorn-walk'); process.exit(2); }
const pide = createRequire((process.env.ACORN || '/tmp/acorn') + '/node_modules/'), acorn = pide('acorn'), walk = pide('acorn-walk');
const FUERA = new Set(['sw.js', 'compat.js', 'idioma.js', 'viejo.js', 'mg-sones.js', 'vela.js']);
const PH = (i) => String.fromCharCode(0xE000 + i), ES_PH = /[\uE000-\uE0FF]/;
const ENT = { nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"', times: '×', laquo: '«', raquo: '»', middot: '·', hellip: '…', mdash: '—', ndash: '–', rarr: '→', larr: '←' };
const dec = (s) => s.replace(/&(#?\w+);/g, (m, e) => ENT[e] ?? (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : m));
const IGN = new Set(['querySelector', 'querySelectorAll', 'getElementById', 'addEventListener', 'removeEventListener', 'createElement', 'createElementNS', 'closest', 'matches', 'getContext', 'getItem', 'setItem', 'removeItem', 'add', 'remove', 'toggle', 'contains', 'includes', 'startsWith', 'endsWith', 'indexOf', 'split', 'join', 'getAttribute', 'removeAttribute', 'setProperty', 'getPropertyValue', 'import', 'emit', 'supports', 'matchMedia', 'require', 'test', 'dispatchEvent', 'Color', 'getUniformLocation', 'hasAttribute', 'warn', 'log', 'error', '$', '$$']);
// de un nodo a lista de variantes [texto con huecos]
let huecos, sueltos = [];
const DIB = new Set(['ic', 'icon', 'dibujo']);   // constantes y funciones que dan un dibujo (<span…>, <svg…>): en la página parten la frase en dos
const empieza = (n) => n && (n.type === 'Literal' ? /^\s*</.test(n.value) : n.type === 'TemplateLiteral' ? /^\s*</.test(n.quasis[0].value.cooked) : n.type === 'BinaryExpression' ? empieza(n.left) : n.type === 'ConditionalExpression' && (empieza(n.consequent) || empieza(n.alternate)));
const esDibujo = (n) => (n.type === 'Identifier' && DIB.has(n.name)) || (n.type === 'CallExpression' && n.callee.type === 'Identifier' && DIB.has(n.callee.name));
function plano(n, usa) {   // devuelve array de variantes (cadenas con PH)
  const h = () => { const c = esDibujo(n) ? String.fromCharCode(0xE100 + huecos.n++) : PH(huecos.n++); return [c]; };
  if (n.type === 'Literal') { if (typeof n.value === 'string') { usa.add(n); return [n.value]; } if (typeof n.value === 'number') return [String(n.value)]; return h(); }
  if (n.type === 'TemplateLiteral') { usa.add(n); let v = ['']; n.quasis.forEach((q, i) => { v = v.map((s) => s + (q.value.cooked ?? '')); if (i < n.expressions.length) v = cruza(v, valor(n.expressions[i], usa)); }); return v; }
  if (n.type === 'BinaryExpression' && n.operator === '+' && tieneTexto(n)) { usa.add(n); return cruza(plano(n.left, usa), plano(n.right, usa)); }
  if (n.type === 'ConditionalExpression' && tieneTexto(n)) return valor(n, usa);
  return h();
}
function cruza(a, b) { if (a.length * b.length > 24) { const c = PH(huecos.n++); sueltos.push(...b); return a.map((x) => x + c); } return a.flatMap((x) => b.map((y) => x + y)); }
const corto = (n) => n.type === 'Literal' && typeof n.value === 'string' || n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+' && tieneTexto(n));
function tieneTexto(n) { if (n.type === 'Literal') return typeof n.value === 'string'; if (n.type === 'TemplateLiteral') return true; if (n.type === 'BinaryExpression') return n.operator === '+' && (tieneTexto(n.left) || tieneTexto(n.right)); if (n.type === 'ConditionalExpression') return tieneTexto(n.consequent) || tieneTexto(n.alternate); return false; }
function valor(e, usa) {
  if (e.type === 'ConditionalExpression' && tieneTexto(e)) { const a = valor(e.consequent, usa), b = valor(e.alternate, usa); return [...new Set([...a, ...b])]; }
  if (e.type === 'LogicalExpression' && (tieneTexto(e.right))) { if (e.operator === '&&') return [...new Set([...valor(e.right, usa), ''])]; return [...plano(e.left, usa), ...valor(e.right, usa)]; }
  if (corto(e)) return plano(e, usa);
  return esDibujo(e) ? [String.fromCharCode(0xE100 + huecos.n++)] : [PH(huecos.n++)];
}
const LET = /[A-Za-zÀ-ÿ¡¿]/, VIS = /[a-zà-ÿ]{2,}|[A-ZÁÉÍÓÚÑ]{2,}/;
function esCodigo(s) {
  if (/void main|gl_Pos|gl_Frag|uniform |vec[234]\(|varying |smoothstep\(/.test(s)) return true;
  if (/[{;]\s*[\w-]+\s*:[^;{}]+[;}]/.test(s) && !/<\w/.test(s)) return true;
  return false;
}
function trozos(s) { // separa por etiquetas y saca atributos visibles
  if (/[\uE100-\uE1FF]/.test(s)) { PARTIDAS.add(s); s = s.replace(/[\uE100-\uE1FF]/g, '<x>'); }
  const out = []; if (esCodigo(s.replace(/<style[\s\S]*?<\/style>/g, ''))) { if (!/<\/?(b|div|span|p|button|small|h\d|i|li)\b/.test(s)) return out; }
  s = s.replace(/<style[\s\S]*?<\/style>/g, '<x>').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of s.matchAll(/(aria-label|title|placeholder|alt|data-t)="([^"]*)"/g)) out.push([dec(m[2]), 'attr']);
  if (/<\/?[a-zA-Z]/.test(s) || />/.test(s) && /="/.test(s)) { const i0 = s.search(/</), g = s.indexOf('>'); if (g >= 0 && (i0 < 0 || g < i0)) s = s.slice(g + 1); for (const t of s.split(/<[^>]*(?:>|$)/)) out.push([dec(t), 'html']); }
  else out.push([dec(s), 'txt']);
  return out;
}
const norm = (s) => s.replace(/[\s\u00a0]+/g, ' ').trim();
const R = new Map(), DU = new Map(); var PARTIDAS = new Set();
function mete(seg, tipo, ctx, f, ln) {
  let k = norm(seg); if (!k) return; const mapa = new Map(); k = k.replace(/[\uE000-\uE0FF]/g, (c) => { if (!mapa.has(c)) mapa.set(c, mapa.size); return `{${mapa.size - 1}}`; });
  const solo = k.replace(/\{\d+\}/g, ''); if (!VIS.test(solo)) return;
  if (/^(https?:|\.\/|\/|#|\.(?! )|data:|blob:|\[|@|--|url\(|M ?-?\d)/.test(k) || /^[\w-]+\.(js|png|json|css|mjs|html)$/.test(k)) return;
  if (/^[\d.\s%a-z(),#-]*\d(px|vw|vh|vmin|deg|ms|em|rem|fr)\b/.test(k) || /^(rgba?|hsla?|translate|scale|rotate|matrix|cubic-bezier|calc|var|min|max|clamp|linear-gradient|radial-gradient|drop-shadow)\(/.test(k)) return;
  if (RAROS.test(k) || /^AIza/.test(k)) return; if (/=>|\bfunction\b|===|&&/.test(k)) return;
  const id = /^[a-z][\w]*([-_:.\/ ][a-z0-9_]+)*$/.test(solo.trim()) || /^[\w$]+$/.test(solo.trim()) && !/^[A-ZÁÉÍÓÚÑ¡¿]/.test(solo.trim()) && !/[áéíóúñ]/.test(solo) || /^[a-z]+[A-Z]\w*$/.test(solo.trim()) || /^[A-Z]$/.test(solo.trim());
  if (/\|/.test(k) && /^[\w ]+\|/.test(k) || /^an r zorro|^ba c ola/.test(k)) return; const M = tipo === 'txt' && id ? DU : R; if (!M.has(k)) M.set(k, { c: new Set(), f: new Set() }); const o = M.get(k); o.f.add(f + ':' + ln); if (ctx && o.c.size < 2) o.c.add(ctx);
}
var RAROS = /\w="|\w='|:\/\/|^\w+\|\{|transformed|instanceMatrix|\bvec\d|normalize\(|initial-value|^[A-Z]+(_[A-Z]+)+$|^\w+\|$|width:|height:|background:|left:\{|filter:|\.json|\?key=|\?red=|index\.html|^0123|:disabled|:checked|:hover|::|\[role|position\.|^&|gl_/;
const lee = (f) => acorn.parse(fs.readFileSync(D + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', locations: true });
const files = fs.readdirSync(D).filter((x) => x.endsWith('.js') && !FUERA.has(x) && (!SOLO || SOLO.split(',').includes(x)));
for (const f of files) walk.full(lee(f), (n) => {
  if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) { const i = n.init, b = /Function/.test(i.type) ? i.body : i; if (empieza(b)) DIB.add(n.id.name); }
  if (n.type === 'FunctionDeclaration' && n.body.body.some((x) => x.type === 'ReturnStatement' && empieza(x.argument))) DIB.add(n.id.name);
});
for (const f of files) {
  const ast = lee(f), usa = new Set(), saltar = new Set();
  walk.full(ast, (n) => {
    if (n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'ExportNamedDeclaration' && n.source) saltar.add(n.source);
    if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) { saltar.add(n.left); saltar.add(n.right); }
    if (n.type === 'SwitchCase' && n.test) saltar.add(n.test);
    if (n.type === 'MemberExpression' && n.computed) saltar.add(n.property);
    if (n.type === 'Property' && !n.computed) saltar.add(n.key);
    if (n.type === 'ImportExpression') saltar.add(n.source);
    if (n.type === 'CallExpression' || n.type === 'NewExpression') { const c = n.callee, nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : ''; if (IGN.has(nm) && (c.type === 'MemberExpression' ? !(['warn','error','log'].includes(nm) && c.object.name !== 'console') : ['$','$$','require','getContext'].includes(nm))) n.arguments.forEach((a) => saltar.add(a)); if (nm === 'setAttribute' && n.arguments[0]) saltar.add(n.arguments[0]); }
    if (n.type === 'TaggedTemplateExpression') saltar.add(n.quasi);
  });
  // de fuera adentro: primero los nodos más grandes
  const L = []; walk.full(ast, (n) => { if (corto(n) || n.type === 'BinaryExpression' && n.operator === '+' && tieneTexto(n)) L.push(n); });
  L.sort((a, b) => a.start - b.start || b.end - a.end);
  for (const n of L) { if (usa.has(n) || saltar.has(n)) continue; huecos = { n: 0 }; sueltos = []; const v = plano(n, usa); v.push(...sueltos); const vistos = new Set();
    for (const s of v) { const todo = norm(s.replace(/<[^>]*>/g, '|').replace(/[\uE000-\uE1FF]/g, '…').replace(/(\| *)+/g, '|')); for (const [t, tp] of trozos(s)) { const q = t + tp; if (vistos.has(q)) continue; vistos.add(q); mete(t, tp, tp !== 'txt' && todo.length < 420 ? todo : '', f, n.loc.start.line); } } }
}
if (!SOLO) { const cat = await import(D + 'catalogo.js'), lo = await import(D + 'logros.js'); for (const x of cat.COSAS) mete(x.nm, 'html', '', 'catalogo.js', 'cosa'); for (const l of lo.LOGROS) { mete(l.nm, 'html', '', 'logros.js', 'nombre de logro'); mete(l.x, 'html', '', 'logros.js', 'qué hacer'); mete(l.ti, 'html', '', 'logros.js', 'título del jugador'); } }
for (const w of ['index.html', 'google.html', 'google-app.html']) { let h = fs.readFileSync(D + w, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '<x>').replace(/<svg[\s\S]*?<\/svg>/g, '<x>'); for (const [t, tp] of trozos(h)) mete(t, tp, '', w, 0); }
globalThis.CCi = { pon(l, d) { D2[l] = d; } }; const D2 = {}, LS = ['en', 'it', 'fr', 'pt']; for (const l of LS) (0, eval)(fs.readFileSync(D + 'idiomas/' + l + '.js', 'utf8'));
if (process.argv[2] === '--vuelca') { fs.writeFileSync(process.argv[3], JSON.stringify({ t: [...R].map(([k, o]) => [k, [...o.f]]), partidas: [...PARTIDAS] })); process.exit(0); }
const de = (k) => [...(R.get(k)?.f || [])].slice(0, 2).join(', '), tiene = (d, k) => { const m = k[0] === k[0].toUpperCase() ? k[0].toLowerCase() : k[0].toUpperCase(); return k in d || m + k.slice(1) in d || (k === k.toUpperCase() && Object.keys(d).some((q) => q.toLowerCase() === k.toLowerCase())); };
let mal = 0; const faltan = [...R.keys()].filter((k) => !nada.has(k) && /[A-Za-zÀ-ÿ]/.test(k.replace(/\{\d\}/g, '')) && LS.some((l) => !tiene(D2[l], k)));
for (const k of faltan) { mal++; console.log('FALTA', LS.filter((l) => !tiene(D2[l], k)).join(' '), JSON.stringify(k), de(k)); }
const hu = (s) => [...new Set([...s.matchAll(/\{(\d)/g)].map((m) => m[1]))].sort().join('');
for (const l of LS) for (const k in D2[l]) if (hu(k) !== hu(D2[l][k])) { mal++; console.log('HUECOS', l, JSON.stringify(k), '→', JSON.stringify(D2[l][k])); }
console.log(mal ? `${mal} cosas por arreglar` : `Idiomas al día: ${R.size - nada.size} textos en ${LS.join(', ')}`); process.exit(mal ? 1 : 0);
