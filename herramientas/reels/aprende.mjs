// Qué funciona en el canal. Lee las visitas y los «me gusta» públicos, lo que se aprueba y descarta en el Taller, y saca conclusiones.
//   node herramientas/reels/aprende.mjs <carpeta de la rama reels>
// Lee  reels.json.  Escribe  numeros.json (la historia de cada vídeo) y aprendido.md (lo que tiene que leer quien haga los siguientes).
// COCO_DIARIO: el código que también está puesto en el Taller (Resultados → «Que aprenda solo»). Sin él, solo se usa lo público.
import fs from 'node:fs'; import path from 'node:path';
const CANAL = 'UCqx1f5pJRIWwVKzLToRLw3A', D = process.argv[2]; if (!D || !fs.existsSync(path.join(D, 'reels.json'))) { console.error('Falta la carpeta de la rama reels'); process.exit(1); }
const lee = (f, x) => { try { return JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch { return x; } }, H = 36e5, AHORA = Date.now();
const pela = (t) => t.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/#[\p{L}\p{N}_]+/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();
const baja = async (u) => { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0', Cookie: 'SOCS=CAI' }, signal: AbortSignal.timeout(20e3) }); if (!r.ok) throw new Error(r.status); return r.text(); };

// ---------- Los vídeos y de qué va cada uno ----------
const { reels } = lee('reels.json'), N = lee('numeros.json', { v: {} }), porTitulo = new Map();
const FMT = { mando: 'Contestar a un comentario', enero: 'Explicar el juego', conecta: 'Explicar el juego', isla: 'Explicar el juego', robo: 'Final en el último segundo', grupo: 'Etiqueta a un amigo', cabra: 'Parodia de algo famoso', chef: 'Parodia de algo famoso', mates: 'Parodia de algo famoso', camuflados: 'Parodia de algo famoso', voley: 'Parodia de algo famoso', sierra: 'Parodia de algo famoso' };
for (const r of reels) for (const i of ['es', 'en']) if (r[i]?.yt?.titulo) porTitulo.set(pela(r[i].yt.titulo), [r.id, i]);
const ficha = (id) => { const r = reels.find((x) => x.id === id) || { id }; return { Formato: r.fmt || FMT[id] || 'Situación de la vida real', Personaje: r.pj || /Paco|Karen|Kevin|Nugget/.exec(`${r.nm} ${r.sub || ''} ${r.es?.yt?.descripcion || ''}`)?.[0] || 'Todos', Gancho: r.gan, Voz: r.voz == null ? undefined : r.voz ? 'Con narrador' : 'Sin narrador', Minijuego: r.mj }; };

// ---------- YouTube, en público ----------
const mal = [];
try {
  const x = await baja('https://www.youtube.com/feeds/videos.xml?channel_id=' + CANAL);
  for (const [, e] of x.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const g = (p) => e.match(p)?.[1], y = g(/<yt:videoId>(.*?)</), t = g(/<title>(.*?)</) || ''; const k = porTitulo.get(pela(t)); if (!y || !k) continue;
    const v = N.v[y] ||= { r: k[0], i: k[1], p: g(/<published>(.*?)</), n: [] }; v.nuevo = [+g(/views="(\d+)"/) || 0, +g(/starRating count="(\d+)"/) || 0];
  }
} catch (e) { mal.push(`la lista del canal (${e.message})`); }
for (const [y, v] of Object.entries(N.v).filter(([, v]) => !v.nuevo).sort((a, b) => b[1].p.localeCompare(a[1].p)).slice(0, 60)) {   // los que ya no salen en la lista: uno a uno
  try { const h = await baja(`https://www.youtube.com/watch?v=${y}&hl=en`), a = h.match(/"viewCount":"(\d+)"/), b = h.match(/like this video along with ([\d,]+) other/); if (a) v.nuevo = [+a[1], b ? +b[1].replace(/,/g, '') : v.n.at(-1)?.[2] || 0]; } catch { mal.push(y); }
}
for (const v of Object.values(N.v)) { if (v.nuevo) { v.n = v.n.filter((a) => AHORA - a[0] * H > 2 * H).concat([[Math.round(AHORA / H), ...v.nuevo]]).slice(-60); delete v.nuevo; } }

// ---------- Lo que se decide en el Taller ----------
if (process.env.COCO_DIARIO) try {
  globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
  const { recoge } = await import('../../docs/reels/buzon.js'), o = await recoge('diario|' + process.env.COCO_DIARIO.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  if (o) { const texto = (s) => String(s).replace(/[\n\r`<>]/g, ' ').slice(0, 160); N.taller = { t: o.t, no: Object.fromEntries(Object.entries(o.no || {}).map(([k, m]) => [texto(k), texto(m)])), si: (o.si || []).map(texto), h: o.h || {} }; }
} catch (e) { mal.push(`el recado del Taller (${e.message})`); }
N.t = AHORA; fs.writeFileSync(path.join(D, 'numeros.json'), JSON.stringify(N, (k, v) => v, 1).replace(/\[\n\s+(\d+),\n\s+(\d+),\n\s+(\d+)\n\s+\]/g, '[$1,$2,$3]') + '\n');

// ---------- Conclusiones ----------
const T = N.taller || { no: {}, si: [], h: {} }, uno = (x) => x.toFixed(1).replace('.', ',');
const L = Object.entries(N.v).filter(([, v]) => v.n.length).map(([y, v]) => {
  const [, vis, gus] = v.n.at(-1), h = (AHORA - Date.parse(v.p)) / H, extra = Object.entries(T.h).find(([k]) => k.startsWith(`${v.r}-${v.i}:`))?.[1];   // [% visto, minuto en que salió, compartidos, suscriptores]
  return { y, id: v.r, i: v.i, h, vis, gus, visto: extra?.[0], ...ficha(v.r), Idioma: v.i === 'es' ? 'Español' : 'Inglés' };
});
const J = L.filter((x) => x.h >= 24), sum = (l, k) => l.reduce((a, x) => a + x[k], 0), media = J.length ? sum(J, 'gus') / Math.max(1, sum(J, 'vis')) : 0;
const med = (l) => { const s = l.map((x) => x.vis).sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0; }, tipica = { es: med(J.filter((x) => x.i === 'es')), en: med(J.filter((x) => x.i === 'en')) };
// Pocas visitas dicen poco: cada grupo se acerca a la media como si tuviera 1.500 visitas más de lo normal
const nota = (l) => { const g = (sum(l, 'gus') + media * 1500) / (sum(l, 'vis') + 1500) / (media || 1), a = l.reduce((s, x) => s + Math.log((x.vis + 200) / ((tipica[x.i] || 1) + 200)), 0) / (l.length + 2); return g * Math.exp(a); };
const centro = J.length ? nota(J) : 1, grupos = (k) => { const g = {}; for (const x of J) if (x[k]) (g[x[k]] ||= []).push(x); return Object.entries(g).map(([n, l]) => ({ n, l, v: new Set(l.map((x) => x.id)).size, nota: nota(l) / centro })).sort((a, b) => b.nota - a.nota); };
const juicio = (g) => (g.v < 3 ? 'pocos datos' : g.nota >= 1.15 ? '**repetir**' : g.nota <= 0.85 ? '**dejar**' : 'normal');
const nm = (id) => reels.find((r) => r.id === id)?.nm || id, S = [];
S.push('# Lo que vamos aprendiendo', '', `Lo escribe \`herramientas/reels/aprende.mjs\`; no lo cambies a mano. Última lectura: ${new Date(AHORA).toISOString().slice(0, 16).replace('T', ' ')} (UTC).`, '');
if (mal.length) S.push(`No se ha podido leer: ${mal.slice(0, 5).join(', ')}.`, '');
S.push(`${J.length} vídeos con un día o más, contando cada idioma. Media: ${uno(media * 100)} me gusta de cada 100 visitas. Lo normal: ${Math.round(tipica.es)} visitas en español y ${Math.round(tipica.en)} en inglés.`, '', '«Nota»: 1,0 es lo normal del canal; junta visitas y me gusta. Con menos de 3 vídeos distintos no se decide nada.', '');
for (const k of ['Formato', 'Gancho', 'Personaje', 'Voz', 'Minijuego', 'Idioma']) { const g = grupos(k); if (g.length > 1) S.push(`## ${k}`, '', '| | Vídeos | Visitas | Me gusta /100 | Nota | |', '|---|---|---|---|---|---|', ...g.map((x) => `| ${x.n} | ${x.v} | ${sum(x.l, 'vis')} | ${uno(sum(x.l, 'gus') / Math.max(1, sum(x.l, 'vis')) * 100)} | ${uno(x.nota)} | ${k === 'Idioma' ? '' : juicio(x)} |`), ''); }
S.push('## Vídeo a vídeo', '', '| Vídeo | Idioma | Horas | Visitas | Me gusta /100 | Visto |', '|---|---|---|---|---|---|', ...L.sort((a, b) => a.h - b.h).slice(0, 60).map((x) => `| ${nm(x.id)} [${x.id}] | ${x.i} | ${Math.round(x.h)} | ${x.vis} | ${uno(x.gus / Math.max(1, x.vis) * 100)} | ${x.visto ? Math.round(x.visto) + ' %' : ''} |`), '');
const no = Object.entries(T.no); if (no.length) S.push('## Descartados en el Taller (no repetir la idea)', '', ...no.map(([k, m]) => `- ${nm(k.split(':')[0])} [${k.split(':')[0]}]: ${m}`), '');
if (T.si.length) S.push('## Aprobados', '', T.si.map(nm).join(', ') + '.', '');
const cl = grupos('Formato'), rep = cl.filter((g) => juicio(g) === '**repetir**').map((g) => g.n), dej = cl.filter((g) => juicio(g) === '**dejar**').map((g) => g.n), falta = cl.filter((g) => g.v < 3).map((g) => g.n);
S.push('## Los próximos cinco', '', ...(rep.length ? [`1 y 2. Repetir formato con otra situación: ${rep.join(', ')}.`, `3 y 4. Seguir probando lo que tiene pocos datos: ${falta.join(', ') || 'un personaje o un minijuego que lleve días sin salir'}.`, '5. Algo que no se haya hecho nunca.'] : ['Todavía no hay datos para quedarse con ninguno: cinco formatos distintos, para comparar.', `Con pocos datos: ${falta.join(', ') || 'ninguno'}.`]), ...(dej.length ? [`No hacer más: ${dej.join(', ')}.`] : []), '');
fs.writeFileSync(path.join(D, 'aprendido.md'), S.join('\n')); console.log(S.join('\n'));
