// Estrena cocopartygame.com: se usa una sola vez, cuando la dirección ya enseña el juego (cloudflare/LEEME.md).
//   node herramientas/dominio.mjs            → mira que el dominio funcione y cambia los archivos
//   node herramientas/dominio.mjs --sin-mirar → los cambia sin mirar (para ensayarlo)
// Desde ese momento la web de GitHub lleva a la nueva, los QR y los enlaces salen con ella y los buscadores la pueden guardar.
import { readFileSync, writeFileSync } from 'node:fs';
const D = new URL('../docs/', import.meta.url), CASA = 'https://cocopartygame.com/', VIEJA = 'https://mikellopezgomez17.github.io/party-animal/';
if (!process.argv.includes('--sin-mirar')) for (const [ruta, trozo] of [['index.html', 'mudanza.js'], ['web/', 'data-fase='], ['version.json', '"archivos"']]) {
  const r = await fetch(CASA + ruta, { redirect: 'manual' }).catch((e) => ({ status: e.cause?.code || e.message, text: () => '' }));
  if (r.status !== 200 || !(await r.text()).includes(trozo)) { console.log(`${CASA}${ruta} todavía no enseña el juego (${r.status}). No se ha cambiado nada.`); process.exit(1); }
}
const lee = (f) => readFileSync(new URL(f, D), 'utf8');
function cambia(f, ...l) { let s = lee(f); for (const [a, b] of l) { if (s.includes(b)) continue; if (!s.includes(a)) throw new Error(`${f}: no encuentro «${a}»`); s = s.replace(a, b); } writeFileSync(new URL(f, D), s); console.log('docs/' + f); }
cambia('sitio.js', ['export const DOMINIO = false;', 'export const DOMINIO = true;']);
cambia('mudanza.js', ['var LISTA = false;', 'var LISTA = true;']);
cambia('404.html', [`href="${VIEJA}"`, `href="${CASA}"`]);
cambia('web/index.html', ['<meta name="robots" content="noindex">', `<link rel="canonical" href="${CASA}web/">`], [`content="${VIEJA}web/img/og.jpg"`, `content="${CASA}web/img/og.jpg">\n<meta property="og:url" content="${CASA}web/"`]);
writeFileSync(new URL('robots.txt', D), `User-agent: *\nDisallow: /taller/\nDisallow: /reels/\nDisallow: /anteriores/\nSitemap: ${CASA}sitemap.xml\n`);
writeFileSync(new URL('sitemap.xml', D), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${CASA}web/</loc></url>\n<url><loc>${CASA}privacidad.html</loc></url>\n</urlset>\n`);
console.log('docs/robots.txt\ndocs/sitemap.xml\n\nFalta sacar versión (node herramientas/version.mjs …) y subirlo a main.');
