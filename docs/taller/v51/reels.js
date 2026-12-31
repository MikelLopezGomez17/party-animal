// La pestaña Reels: revisar los vídeos nuevos, aprobar el español y el inglés a la vez, ver cuándo salen, prepararlos para TikTok y mirar qué funciona.
// - Los vídeos y la lista (reels.json) están en la rama «reels» del repositorio: al añadir uno sale aquí solo, sin sacar otro Taller.
// - YouTube: lo aprobado se manda a youtube.html, que lo sube desde el navegador con su hora (Google no deja entrar desde dentro de una app) y deja aquí un recado con cómo ha ido (buzon.js).
// - Lo que se quita en la ficha de un vídeo (borrarlo, ocultarlo o volver a publicarlo) también lo hace youtube.html: se apunta en reelsQuita y se tacha cuando el recado dice que está hecho.
// - Un vídeo puede traer su fecha en reels.json: "sale": { d: '2027-01-01', es: '00:00', en: '05:00', nota: 'por qué' }. Va fuera de las dos tandas del día.
// - TikTok se sube a mano: aquí está todo listo para descargar y copiar.
// - El directo lee las visitas de YouTube cada 15 segundos con una clave que se guarda solo en este móvil.
import { textosYT, LISTA } from './reels/textos.js';
import { deja, recoge } from './reels/buzon.js';
const RAMA = 'https://raw.githubusercontent.com/MikelLopezGomez17/party-animal/reels/', PASA = 'https://mikellopezgomez17.github.io/party-animal/reels/', YT = 'https://www.googleapis.com/youtube/v3/';
const IDI = { es: 'Español', en: 'Inglés' }, TANDA = [{ es: '14:00', en: '17:00' }, { es: '20:00', en: '23:00' }], SEC = 'Reels', H1 = 36e5, D1 = 864e5;
// Cómo se llama cada texto en «Mis cambios»
const CAMPO = { titulo: 'Título de YouTube', descripcion: 'Descripción de YouTube', etiquetas: 'Etiquetas de YouTube', comentario: 'Comentario', texto: 'Texto y hashtags' };
// De qué va cada vídeo, para comparar. Un reel nuevo lo puede traer hecho en reels.json: "fmt" y "pj"
const FMT = { mando: 'Contestar a un comentario', enero: 'Explicar el juego', conecta: 'Explicar el juego', isla: 'Explicar el juego', robo: 'Final en el último segundo', grupo: 'Etiqueta a un amigo', cabra: 'Parodia de algo famoso', chef: 'Parodia de algo famoso', mates: 'Parodia de algo famoso', camuflados: 'Parodia de algo famoso', voley: 'Parodia de algo famoso', sierra: 'Parodia de algo famoso' };
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = { play: svg('<path d="M7 4l13 8-13 8z"/>'), ok: svg('<path d="M4 13l5 5L20 6"/>'), izq: svg('<path d="M15 5l-7 7 7 7"/>'), der: svg('<path d="M9 5l7 7-7 7"/>'), nota: svg('<path d="M10 17V4c1 4 4 5 7 5"/><circle cx="7" cy="17" r="3"/>') };
const red = (r, s = '') => `<span class="red ${r === 'tt' ? 't' : ''} ${s}">${r === 'tt' ? I.nota : I.play}</span>`;
const may = (t) => t[0].toUpperCase() + t.slice(1), mil = (n) => Math.round(n).toLocaleString('es-ES', { useGrouping: 'always' }), uno = (n) => n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// Días como «2026-12-29», en la hora del móvil
const dds = (t) => { const f = new Date(t); return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`; };
const mas = (d, n) => { const f = new Date(d + 'T12:00'); f.setDate(f.getDate() + n); return dds(f); }, hoyD = () => dds(Date.now()), cuando = (d, h) => new Date(`${d}T${h}`).getTime();
const dia = (d) => ({ [mas(hoyD(), -1)]: 'Ayer', [hoyD()]: 'Hoy', [mas(hoyD(), 1)]: 'Mañana' }[d] || may(new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long' })));
const corta = (d) => new Date(d + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', ''), enDia = (d) => (['Ayer', 'Hoy', 'Mañana'].includes(dia(d)) ? dia(d).toLowerCase() : `el ${dia(d).toLowerCase()} ${corta(d)}`);

export function reels({ $, esc, lee, guarda, sfx, capa, cierraCapa, cierraHoja, copia, anota, apunta, TODO, notas, calla, enReels }) {
  let L = lee('reels', []), falla = false, tab = 'hoy', sel = '', idi = 'es', rd = 'yt', kit = '', rr = 'yt', dim = 'Formato', fil = '', dura = {}, tm = 0, malo = '', visto = 0, atras = 2, masYT = 0, masTT = 0;
  // cola: [{ id, d: día, h: { es, en }, i: idiomas }] · marca: lo que hay en YouTube, { 'robo-es:1': [vídeo, minuto en que sale, comentario (1 por poner, 2 puesto), público, visitas, me gusta, comentarios, % visto, suscriptores, compartidos] }
  const cola = () => lee('reelsCola', []), marca = () => lee('reelsMarca', {}), tt = () => lee('reelsTT', {}), subidos = () => lee('reelsSubidos', {}), enviados = () => lee('reelsYT', {}), no = () => lee('reelsNo', {}), clave = () => lee('claveYT', '');
  const llave = () => { let k = lee('llaveYT', ''); if (!k) guarda('llaveYT', k = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('')); return k; };
  const reel = (id) => L.find((r) => r.id === id), nk = (r, i) => `rl:${r.id}-${i}:${r[i].v}`, mk = (r, i) => `${r.id}-${i}:${r[i].v}`, hay = (r) => Object.keys(IDI).filter((i) => r[i]), url = (r, i, f) => `${RAMA}${r.id}-${i}${f}?v=${r[i].v}`, foto = (r) => url(r, hay(r)[0], '.jpg');
  // Los textos, con lo que se haya corregido aquí
  const corr = (r, i) => { const c = notas()[nk(r, i)]?.c || {}, t = lee('reelsTx', {})[mk(r, i)] || {}; return { ...Object.fromEntries(Object.entries(CAMPO).filter(([, n]) => c[n] != null).map(([k, n]) => [k, c[n]])), ...t }; };
  const T = (r, i) => { const c = corr(r, i), y = textosYT(r[i], i, c); return { ...y, etiquetas: y.etiquetas.join(', '), texto: c.texto ?? r[i].texto }; };
  // En YouTube ya: por el recado, porque se mandó o se marcó con un Taller de antes, o porque lo dice la lista
  const enYT = (r, i) => !!(marca()[mk(r, i)] || subidos()[nk(r, i)] || enviados()[nk(r, i)] || (/ya está en YouTube/.test(r.sub || '') && !lee('reelsFuera', {})[mk(r, i)]));
  // qt: lo que falta por hacer en YouTube, { 'robo-es:1': ['borra' | 'oculta' | 'publica', 1 si además se descarta] } · reelsSin: los idiomas que ya no se quieren subir
  const qt = () => lee('reelsQuita', {}), oculto = (a) => a[3] === 2;
  const faltan = (r) => { const s = lee('reelsSin', {}); return hay(r).filter((i) => !enYT(r, i) && !s[mk(r, i)]); }, quita = (r) => `${r.id}:${hay(r).map((i) => r[i].v).join('.')}`, conCambio = (r) => hay(r).some((i) => notas()[nk(r, i)]?.e === 'cambio');
  const pend = () => { const q = new Set(cola().map((x) => x.id)), n = no(); return L.filter((r) => !q.has(r.id) && !n[quita(r)] && !conCambio(r) && faltan(r).length).sort((a, b) => !!fijo(b) - !!fijo(a)); };
  const tres = () => { const l = pend(), n = Math.max(0, l.findIndex((r) => r.id === sel)); return n < 3 ? l.slice(0, 3) : [l[n], ...l.filter((_, k) => k !== n).slice(0, 2)]; };
  const dur = (r) => dura[r.id] || 0;
  // ---------- El calendario ----------
  // Salen dos vídeos al día: uno en cada tanda, cada uno con su hora para el español y para el inglés. Si se le ha cambiado la hora a mano, cuenta para la tanda más cercana
  // Los que traen su propia fecha (f: 1) no ocupan tanda
  const fijo = (r) => { const s = r.sale; return s?.d && hay(r).some((i) => s[i] && cuando(s.d, s[i]) > Date.now()) ? { d: s.d, h: { ...TANDA[0], ...Object.fromEntries(hay(r).filter((i) => s[i]).map((i) => [i, s[i]])) }, f: 1 } : null; };
  const tanda = (q) => +((q.h.es || q.h.en) >= '17:00'), aTiempo = (d, n) => Date.now() < cuando(d, TANDA[n].es) - 20 * 6e4;
  const libres = (d) => { const l = cola().filter((x) => x.d === d && !x.f); return l.length >= TANDA.length ? [] : TANDA.map((_, n) => n).filter((n) => aTiempo(d, n) && !l.some((x) => tanda(x) === n)); };
  const hueco = (r) => { const s = r && fijo(r); if (s) return s; let d = hoyD(); while (!libres(d).length) d = mas(d, 1); return { d, h: { ...TANDA[libres(d)[0]] } }; };
  const orden = (a, b) => (a.d + a.h.es < b.d + b.h.es ? -1 : 1);
  /** Lo aprobado que aún no está en YouTube, o que está con otra hora. */
  const porSubir = () => { const m = marca(), p = qt(); return cola().flatMap((q) => { const r = reel(q.id); return r ? q.i.filter((i) => r[i]).flatMap((i) => { const k = mk(r, i), at = cuando(q.d, q.h[i]), y = m[k]; return !p[k] && !y || (!p[k] && !oculto(y) && y[1] * 6e4 > Date.now() && at > Date.now() && Math.abs(y[1] * 6e4 - at) > 6e4) ? [{ r, i, k, at, cambia: !!y }] : []; }) : []; }); };
  /** Lo que se quedó sin mandar y ya se le ha pasado el día se pone en el siguiente hueco. */
  function recoloca() {
    const c = cola(), m = marca(); let n = 0;
    for (const q of c) { const r = reel(q.id); if (r && q.i.every((i) => !r[i] || (!m[mk(r, i)] && cuando(q.d, q.h[i]) < Date.now()))) { q.d = ''; delete q.f; guarda('reelsCola', c); Object.assign(q, hueco()); n++; } }
    if (n) guarda('reelsCola', c);
  }
  const tocaTT = () => { const s = tt(); const pr = (q, i) => q.d <= hoyD() || cuando(q.d, q.h[i]) - Date.now() < 12 * H1, sn = lee('reelsSin', {}); return cola().sort(orden).flatMap((q) => { const r = reel(q.id); return r ? hay(r).filter((i) => q.i.includes(i) && pr(q, i) && !s[mk(r, i)] && !sn[mk(r, i)]).map((i) => ({ k: mk(r, i), r, i, q })) : []; }); };

  // ---------- La lista ----------
  function registra() {
    for (const k of [...TODO.keys()]) if (k.startsWith('rl:')) TODO.delete(k);
    for (const r of L) for (const i of hay(r)) {
      const y = textosYT(r[i], i); apunta(SEC, nk(r, i), [['Vídeo', `${r.nm} (${IDI[i].toLowerCase()})`], [CAMPO.texto, r[i].texto], [CAMPO.titulo, y.titulo], [CAMPO.descripcion, y.descripcion], [CAMPO.etiquetas, y.etiquetas.join(', ')], [CAMPO.comentario, y.comentario]]);
      // Si hay una versión más nueva del vídeo, lo que se dijo de la anterior ya no vale
      for (const k of Object.keys(notas())) if (k.startsWith(`rl:${r.id}-${i}:`) && +k.split(':')[2] < r[i].v) anota(k, null);
    }
  }
  async function carga() {
    try {
      const j = await (await fetch(RAMA + 'reels.json?t=' + Math.floor(Date.now() / 6e4))).json();
      if (!Array.isArray(j.reels)) throw 0;
      const cambia = JSON.stringify(j.reels) !== JSON.stringify(L); falla = false; if (!cambia) return;
      L = j.reels; guarda('reels', L); registra();
    } catch { falla = !L.length; }
    if (enReels() && $('hoja').hidden && $('capa').hidden && !sonando()) pinta(1);
  }
  // ---------- El recado de YouTube ----------
  let mirando = 0, leido = 0;
  /** Fuera todas las marcas de que un vídeo está en YouTube. */
  function olvida(k) {
    const [id, i, v] = k.split(/[-:]/), q = `rl:${id}-${i}:${v}`; for (const n of ['reelsSubidos', 'reelsYT', 'reelsFij']) { const x = lee(n, {}); if (x[q] || x[k]) { delete x[q]; delete x[k]; guarda(n, x); } }
    guarda('reelsFuera', { ...lee('reelsFuera', {}), [k]: 1 });
    const r = reel(id), s = lee('reelsSin', {}); if (r && hay(r).every((x) => s[mk(r, x)])) guarda('reelsNo', { ...no(), [quita(r)]: 'Quitado de YouTube' });
  }
  async function recado() {
    if (mirando || !lee('llaveYT', '') || !(lee('reelsEnvio', 0) || Object.keys(marca()).length)) return; mirando = 1; leido = Date.now();
    try {
      const o = await recoge(llave()); if (!o) return;
      const m = marca(), idos = new Set((o.x || []).filter((k) => m[k])); for (const k of idos) delete m[k];
      for (const [k, a] of Object.entries(o.h)) { const v = m[k] || []; m[k] = [...a, ...v.slice(a.length)]; }
      guarda('reelsMarca', m); guarda('reelsCanal', { t: o.t, ca: o.ca, an: o.an || lee('reelsCanal', {}).an || 0 });
      // Lo que se pidió quitar y ya está hecho
      const p = qt(), sin = lee('reelsSin', {}), hechos = [];
      for (const [k, [que, fue]] of Object.entries(p)) if (que === 'borra' ? !m[k] : m[k] && m[k][3] === (que === 'oculta' ? 2 : 1)) { delete p[k]; hechos.push(que); if (que === 'borra' && fue) sin[k] = 1; }
      if (hechos.length) { guarda('reelsQuita', p); guarda('reelsSin', sin); }
      for (const k of idos) olvida(k);
      if (idos.size) guarda('reelsCola', cola().map((q) => { const r = reel(q.id); return r ? { ...q, i: q.i.filter((i) => !r[i] || !idos.has(mk(r, i))) } : q; }).filter((q) => q.i.length));   // borrado en YouTube: vuelve a «Hoy»
      if (!porSubir().length && !Object.keys(qt()).length) guarda('reelsEnvio', 0); foto24(o.t); if (enReels() && $('hoja').hidden && !sonando()) pinta(1);
      if (hechos.length && enReels()) dicho(hechos.length > 1 ? 'Cambios hechos en YouTube' : { borra: 'Borrado de YouTube', oculta: 'Oculto en YouTube', publica: 'Publicado otra vez' }[hechos[0]]);
    } catch (e) { console.warn('Recado:', e.message || e); } finally { mirando = 0; }
  }
  // ---------- Lo que se le cuenta al encargo que hace los vídeos de cada día (herramientas/reels/aprende.mjs) ----------
  let dejado = '', dejando = 0;
  async function cuenta(ya) {
    const c = lee('reelsDiario', ''); if (!c || dejando) return '';
    const n = no(), h = {}; for (const [k, a] of Object.entries(marca())) if (a[7] != null) h[k] = [a[7], a[1], a[9] || 0, a[8] || 0];
    const o = { no: Object.fromEntries(L.filter((r) => n[quita(r)]).slice(0, 60).map((r) => [r.id, String(n[quita(r)]).slice(0, 140)])), si: [...new Set([...cola().map((q) => q.id), ...L.filter((r) => hay(r).some((i) => enYT(r, i))).map((r) => r.id)])].slice(0, 120), h }, f = JSON.stringify(o);
    if (!ya && f === dejado) return ''; dejando = 1;
    try { await deja('diario|' + c, { ...o, t: Date.now() }); dejado = f; return ''; } catch (e) { return e.message || 'sin conexión'; } finally { dejando = 0; }
  }
  function pideDiario() {
    hoja(`<h2>Que aprenda solo</h2><p>Con este código, los vídeos de cada día tienen en cuenta lo que apruebas, lo que descartas y por qué.</p><label>Código<input id="dIn" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(lee('reelsDiario', ''))}" placeholder="XXXX-XXXX-XXXX"></label><small id="dAv">Te lo da Claude en el chat. Se queda en este móvil.</small><div class="fil"><button class="bt" data-x>Volver</button><button class="bt p" id="hOk">Guardar</button></div>`, () => {
      $('hOk').onclick = async () => {
        const v = $('dIn').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!v) { guarda('reelsDiario', ''); cierraHoja(); return pinta(1); }
        if (v.length !== 12) { $('dAv').textContent = 'Son 12 letras y números. Revísalo.'; return; }
        const antes = lee('reelsDiario', ''); guarda('reelsDiario', v); $('dAv').textContent = 'Probándolo…'; const e = await cuenta(1);
        if (e) { guarda('reelsDiario', antes); if ($('dAv')) $('dAv').textContent = 'No se ha podido conectar. Mira si hay internet y prueba otra vez.'; return; } cierraHoja(); sfx.good(); pinta(1); dicho('Conectado: aprende de lo que decidas');
      };
    });
  }
  const viaje = (l) => {
    para(); guarda('reelsEnvio', Date.now());
    location.href = `${PASA}youtube.html#${new URLSearchParams({ k: llave(), l: JSON.stringify([...Object.entries(qt()).map(([k, [q]]) => { const [id, i, v] = k.split(/[-:]/); return { r: `${id}-${i}`, v: +v, q, id: marca()[k]?.[0] }; }), ...l.map((x) => { const { texto, ...c } = corr(x.r, x.i); return { r: `${x.r.id}-${x.i}`, v: x.r[x.i].v, at: new Date(x.at).toISOString(), ...(Object.keys(c).length ? { c } : {}) }; })]) })}`;
    setTimeout(() => { if (enReels()) pinta(1); }, 600);
  };

  // ---------- Avisos y hojas ----------
  function dicho(t, des) {
    const o = $('rTos'); if (!o) return; o.innerHTML = `<span>${esc(t)}</span>${des ? '<button>Deshacer</button>' : '<i></i>'}`; o.hidden = false; clearTimeout(tm); tm = setTimeout(() => { o.hidden = true; }, des ? 6000 : 2600);
    if (des) o.querySelector('button').onclick = () => { o.hidden = true; des(); pinta(); };
  }
  /** Para deshacer: cómo estaba todo antes. */
  function antes(r) { const c = cola(), n = no(), v = r ? hay(r).map((i) => [nk(r, i), notas()[nk(r, i)]]) : []; return () => { guarda('reelsCola', c); guarda('reelsNo', n); for (const [k, x] of v) anota(k, x || null); if (r) sel = r.id; }; }
  function hoja(h, luego) { para(); if ($('rTos')) $('rTos').hidden = true; $('hoja').innerHTML = `<div class="hj R" role="dialog" aria-modal="true">${h}</div>`; $('hoja').hidden = false; $('hoja').querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { sfx.close(); cierraHoja(); }; }); luego?.(); }
  const para = () => document.querySelectorAll('.R video').forEach((v) => v.pause()), sonando = () => [...document.querySelectorAll('.R video')].some((v) => !v.paused);

  // ---------- Hoy ----------
  function hoy() {
    const l = tres(), n = pend().length;
    if (!l.length) return `<div class="vacio"><img src="./img/logo.png" alt="">${L.length ? '<h2>Todo revisado</h2><p>Cuando haya vídeos nuevos, saldrán aquí.</p><button class="bt" data-rt="cal">Ver el calendario</button><button class="lk" data-todos>Todos los vídeos</button>' : falla ? '<h2>No se han podido cargar</h2><p>Mira si tienes internet.</p><button class="bt" data-otra>Probar otra vez</button>' : '<h2>Cargando…</h2>'}</div>`;
    if (!l.some((r) => r.id === sel)) sel = l[0].id;
    return `<div class="hoy"><div><h2>${n === 1 ? 'Queda 1 vídeo' : `${n} vídeos por revisar`}</h2><small>Salen dos al día, en los dos idiomas. <button class="lk" data-todos>Ver todos</button></small>
      <div class="car" id="car">${l.map((r) => `<div class="sl" data-sl="${r.id}"><video playsinline loop preload="none"></video><button class="pl" aria-label="Ver ${esc(r.nm)}"><i>${I.play}</i></button><span class="et" hidden></span><span class="et r"></span></div>`).join('')}</div>
      <div class="cab">${l.length > 1 ? `<button class="fl" data-mv="-1" aria-label="Anterior">${I.izq}</button>` : ''}<div class="sg">${Object.keys(IDI).map((i) => `<button data-idi="${i}">${IDI[i]}</button>`).join('')}</div>${l.length > 1 ? `<button class="fl" data-mv="1" aria-label="Siguiente">${I.der}</button>` : ''}</div></div><div class="det" id="det"></div></div>`;
  }
  function hoyLuego() {
    const c = $('car'); if (!c) return; const l = tres().map((r) => r.id); vid(); det();
    const va = (x, s) => { const e = c.querySelector(`[data-sl="${x}"]`); c.scrollTo({ left: e.offsetLeft - (c.clientWidth - e.offsetWidth) / 2, behavior: s && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' }); };
    va(sel); let t = 0;
    c.onscroll = () => { clearTimeout(t); t = setTimeout(() => { if (!c.isConnected) return; const m = c.scrollLeft + c.clientWidth / 2, e = [...c.children].reduce((a, b) => (Math.abs(b.offsetLeft + b.offsetWidth / 2 - m) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - m) ? b : a)); if (e.dataset.sl !== sel) { sel = e.dataset.sl; para(); vid(); det(); } }, 90); };
    document.querySelectorAll('[data-mv]').forEach((b) => { b.onclick = () => va(l[(l.indexOf(sel) + +b.dataset.mv + l.length) % l.length], 1); });
    c.querySelectorAll('.pl').forEach((b) => { b.onclick = () => { const s = b.parentNode, v = s.querySelector('video'); if (s.dataset.sl !== sel) return va(s.dataset.sl, 1); if (v.paused) { calla(); v.play().catch(() => dicho('No se ha podido abrir el vídeo')); } else v.pause(); }; });
    c.querySelectorAll('video').forEach((v) => { v.onplay = v.onpause = () => v.parentNode.classList.toggle('va', !v.paused); });
  }
  // GitHub no dice que el archivo es un vídeo: si el móvil no lo quiere abrir así, se baja entero y se le dice
  async function enBloque(v, u, luego) { v.onerror = null; try { const b = await (await fetch(u)).blob(); if (v.dataset.u !== u) return; v.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); luego?.(); } catch { dicho('No se ha podido cargar el vídeo'); } }
  const cual = (r) => (r[idi] ? idi : hay(r)[0]);
  function vid() {
    document.querySelectorAll('.sl').forEach((s) => {
      const r = reel(s.dataset.sl), i = cual(r), v = s.querySelector('video'), u = url(r, i, '-vista.mp4'), et = s.querySelector('.et'), mia = r.id === sel;
      const du = () => { et.hidden = !dur(r); et.textContent = Math.round(dur(r)) + ' s'; }; du(); s.querySelector('.et.r').textContent = i.toUpperCase();
      if (v.dataset.u !== u) { v.dataset.u = u; v.poster = url(r, i, '.jpg'); s.classList.remove('va'); v.removeAttribute('src'); }
      if (mia && !v.getAttribute('src')) {
        v.preload = 'metadata'; v.src = u; v.onloadedmetadata = () => { if (!dura[r.id] && isFinite(v.duration)) { dura[r.id] = v.duration; du(); if (sel === r.id && $('det')) det(); } };
        v.onerror = () => enBloque(v, u);
      }
    });
    document.querySelectorAll('[data-idi]').forEach((b) => { const r = reel(sel); b.setAttribute('aria-pressed', b.dataset.idi === cual(r)); b.disabled = !r[b.dataset.idi]; });
  }
  function porque(r) {
    if (dur(r) > 26) return ['av', `Dura ${Math.round(dur(r))} segundos, y los cortos se ven más hasta el final. Puedes pedir que se recorte con «Cambiar».`];
    const f = filas('yt').filter((x) => x.dias >= 3), g = f.length && grupos(f, 'Formato').find((x) => x.n === fmt(r)); if (!g || g.c < 3) return null;
    return g.t > tasa(f) ? ['', `${fmt(r)}: de lo que mejor funciona hasta ahora.`] : ['av', `${fmt(r)}: hasta ahora va por debajo de la media.`];
  }
  function det() {
    const r = reel(sel), i = cual(r), t = T(r, i), { d, h: hr, f: fe } = hueco(r), pq = fe ? ['', r.sale.nota || 'Tiene su propia fecha.'] : porque(r), fi = faltan(r), si = (x) => `<span class="ok">${I.ok}${x}</span>`, f = (n, k, h) => `<div><dt>${n}</dt><dd>${h ?? (t[k] ? esc(t[k]) : '<small>No lleva</small>')}</dd>${k ? `<button data-ed="${k}" aria-label="Editar ${n.toLowerCase()}">Editar</button>` : ''}</div>`, hs = fi.map((x) => `${IDI[x]} ${hr[x]}`).join('<br>');
    $('det').innerHTML = `<h2>${esc(r.nm)}</h2>${pq ? `<p class="pq ${pq[0]}">${esc(pq[1])}</p>` : ''}
      <div class="sale"><h3>Si lo apruebas, sale ${enDia(d)}</h3><div>${red('yt')}<span><b>YouTube</b><small>Sale solo a su hora</small></span><em>${hs}</em></div><div>${red('tt')}<span><b>TikTok</b><small>Te lo dejo preparado</small></span><em>${hs}</em></div>${fi.length < hay(r).length ? `<small>El ${IDI[hay(r).find((x) => !fi.includes(x))].toLowerCase()} ya está en YouTube.</small>` : ''}</div>
      <div><div class="sg"><button data-red="yt" aria-pressed="${rd === 'yt'}">YouTube</button><button data-red="tt" aria-pressed="${rd === 'tt'}">TikTok</button></div>
      <dl>${f('Miniatura', '', `<img src="${url(r, i, '.jpg')}" alt="">`)}${rd === 'yt' ? f('Título', 'titulo') + f('Descripción', 'descripcion') + f('Etiquetas', 'etiquetas') + f('Comentario', 'comentario') + f('Lista', '', LISTA[i]) + f('Idioma', '', IDI[i]) + f('Hecho con IA', '', si('Marcado')) : f('Texto', 'texto') + f('Comentario', 'comentario') + f('Hecho con IA', '', 'Lo marcas tú al subirlo. Te lo recuerdo en la pestaña TikTok.')}</dl></div>`;
  }
  function aprueba() {
    const r = reel(sel), a = antes(r), s = hueco(r), i = faltan(r);
    for (const x of hay(r)) { const c = TODO.get(nk(r, x)), n = notas()[nk(r, x)]; anota(nk(r, x), { nm: c.nm, sec: c.sec, e: 'ok', ...(n?.c && Object.keys(n.c).length ? { c: n.c, de: n.de } : {}) }); }
    guarda('reelsCola', [...cola(), { id: r.id, ...s, i }]); sfx.good(); pinta(); dicho(`Aprobado: sale ${enDia(s.d)} a las ${s.h[i[0]]}`, a);
  }
  function pide(t, s, l, b, fin) {
    hoja(`<h2>${t}</h2><p>${s}</p><div class="op">${l.map((x) => `<button class="bt mini" aria-pressed="false">${x}</button>`).join('')}</div><label>Algo más, si quieres<textarea id="hTx"></textarea></label><div class="fil"><button class="bt" data-x>Volver</button><button class="bt p" id="hOk">${b}</button></div>`, () => {
      $('hoja').querySelectorAll('.op button').forEach((x) => { x.onclick = () => x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); });
      $('hOk').onclick = () => { const q = [...[...$('hoja').querySelectorAll('.op [aria-pressed=true]')].map((x) => x.textContent), $('hTx').value.trim()].filter(Boolean).join('. '); if (fin(q) !== false) cierraHoja(); };
    });
  }
  const descarta = () => pide('¿Por qué no te convence?', 'Se tiene en cuenta para los próximos.', ['No hace gracia', 'Muy largo', 'No se entiende', 'Se ve mal', 'Ya hay uno parecido'], 'Descartar', (q) => { const r = reel(sel), a = antes(r); guarda('reelsNo', { ...no(), [quita(r)]: q || 'Sin motivo' }); sfx.close(); pinta(); dicho('Descartado', a); });
  const cambia = () => pide('¿Qué le cambio?', 'Se guarda en «Mis cambios», para que se lo pases a Claude. Cuando esté rehecho, vuelve a salirte aquí.', ['Más corto', 'Otro principio', 'Otro final', 'La música', 'La miniatura', 'Los textos'], 'Pedir el cambio', (q) => {
    if (!q) { $('hTx').focus(); $('hTx').placeholder = 'Elige algo o escríbelo aquí'; return false; }
    const r = reel(sel), a = antes(r); for (const x of hay(r)) { const c = TODO.get(nk(r, x)), n = notas()[nk(r, x)]; anota(nk(r, x), { nm: c.nm, sec: c.sec, e: 'cambio', q, c: n?.c || {}, de: n?.de || {} }); } sfx.good(); pinta(); dicho('Apuntado en «Mis cambios»', a); return true;
  });
  function edita(k) {
    const r = reel(sel), i = cual(r), n = k === 'texto' ? 'Texto de TikTok' : CAMPO[k], max = { titulo: 100, descripcion: 4500, etiquetas: 480, comentario: 1000, texto: 2200 }[k];
    hoja(`<h2>${n} (${IDI[i].toLowerCase()})</h2><textarea id="hEd" class="g" aria-label="${n}" maxlength="${max}"></textarea><small id="hN"></small><div class="fil"><button class="bt" data-x>Volver</button><button class="bt p" id="hOk">Guardar</button></div>`, () => {
      const a = $('hEd'), c = () => { $('hN').textContent = `${a.value.length} de ${max} caracteres`; }; a.value = T(r, i)[k]; c(); a.oninput = c; a.focus();
      $('hOk').onclick = () => { const v = a.value.trim(); if (k === 'titulo' && !v) return dicho('El título no puede quedar vacío'); const x = lee('reelsTx', {}); x[mk(r, i)] = { ...x[mk(r, i)], [k]: v }; guarda('reelsTx', x); cierraHoja(); det(); sfx.good(); dicho('Guardado'); };
    });
  }
  // ---------- La ficha de un vídeo: verlo, cambiarle la hora y quitarlo o marcarlo en cada red ----------
  const aLas = (ms) => { const d = dds(ms); return `${enDia(d)}, ${horaDe(ms)}`; };
  /** Cómo está un idioma en YouTube: [estado, texto]. p: cambio pedido · s: esperando su hora · h: publicado · o: oculto · v: marcado con un Taller de antes · n: sin mandar */
  function enQue(r, i) {
    const k = mk(r, i), a = marca()[k], p = qt()[k]?.[0], q = cola().find((x) => x.id === r.id);
    if (p) return ['p', { borra: 'Falta borrarlo', oculta: 'Falta ocultarlo', publica: 'Falta publicarlo otra vez' }[p]];
    if (a) return oculto(a) ? ['o', 'Oculto: solo lo ves tú'] : a[1] * 6e4 > Date.now() ? ['s', `Sale ${aLas(a[1] * 6e4)}`] : ['h', `Publicado ${enDia(dds(a[1] * 6e4))}${a[4] ? `, ${mil(a[4])} ${a[4] === 1 ? 'visita' : 'visitas'}` : ''}`];
    return enYT(r, i) ? ['v', 'Marcado como subido'] : q?.i.includes(i) ? ['n', cuando(q.d, q.h[i]) > Date.now() ? `Sin mandar. Sale ${aLas(cuando(q.d, q.h[i]))}` : 'Sin mandar. Sale en cuanto lo mandes'] : ['', 'No está en YouTube'];
  }
  function ponTT(k, si) {
    const s = tt(), p = lee('reelsPaso', {}), a = { reelsTT: { ...s }, reelsPaso: { ...p } }, q = cola().find((x) => x.id === k.split('-')[0]);
    if (si) s[k] = q && q.d < hoyD() ? q.d : hoyD(); else { delete s[k]; delete p[k]; guarda('reelsPaso', p); } guarda('reelsTT', s); return () => { for (const n in a) guarda(n, a[n]); };
  }
  const apuntaYT = (r, is, que, fue) => { const p = qt(); for (const i of is) p[mk(r, i)] = [que, fue ? 1 : 0]; guarda('reelsQuita', p); cierraHoja(); viaje(porSubir()); };
  function quitaYT(id, is) {
    const r = reel(id), m = marca(), resto = cola().some((x) => x.id === id && x.i.some((i) => r[i] && !is.includes(i))), a = is.map((i) => m[mk(r, i)]), pu = a.filter((x) => x[1] * 6e4 <= Date.now()), v = pu.reduce((s, x) => s + (x[4] || 0), 0), dos = is.length > 1, lo = dos ? 'los' : 'lo', cu = dos ? 'Los dos idiomas' : IDI[is[0]], vis = v ? `, con ${mil(v)} ${v === 1 ? 'visita' : 'visitas'}` : '', op = (i, t2, s, q) => `<button class="opc ${q || ''}" id="${i}"><b>${t2}</b><small>${s}</small></button>`;
    hoja(`<h2>¿${dos ? 'Quitarlos' : 'Quitarlo'} de YouTube?</h2><p>«${esc(r.nm)}», ${cu.toLowerCase()}. ${pu.length ? `${pu.length < is.length ? 'Uno ya' : dos ? 'Ya' : 'Ya'} se ha${pu.length > 1 ? 'n' : ''} publicado${vis}.` : `Aún no ${dos ? 'han' : 'ha'} salido, así que no pierdes nada.`}</p>
      ${pu.length ? (a.every(oculto) ? '' : op('qOc', `Ocultar${lo}`, 'Nadie lo ve, pero no pierdes las visitas. Puedes volver a publicarlo cuando quieras.', 'p')) + op('qBo', `Borrar${lo} para siempre`, 'También se borra de YouTube Studio. Se pierden sus visitas, me gusta y comentarios.', 'f') : resto ? op('qOt', 'Quitarlo', 'Se borra de YouTube Studio. El otro idioma sigue igual, y este lo puedes volver a poner desde su ficha.') : op('qDe', `Quitar${lo} y descartar${lo}`, 'Se borra de YouTube Studio y no te vuelve a salir.') + op('qOt', `Quitar${lo} y dejar${lo} para otro día`, 'Se borra de YouTube Studio y vuelve a «Hoy».')}
      <small>Se abre YouTube un momento para hacerlo, como al mandar los vídeos.</small><button class="bt" id="qVo">Volver</button>`, () => {
      const q = (i, que, fue) => { if ($(i)) $(i).onclick = () => { sfx.good(); apuntaYT(r, is, que, fue); }; }; q('qOc', 'oculta'); q('qBo', 'borra', 1); q('qDe', 'borra', 1); q('qOt', 'borra'); $('qVo').onclick = () => { sfx.close(); ficha(id); };
    });
  }
  let fi = 'es';
  function ficha(id, i0) {
    const r = reel(id); if (!r) return; const q = cola().find((x) => x.id === id), m = marca(), hs = hay(r); fi = r[i0 || fi] ? i0 || fi : hs[0];
    const fut = q ? q.i.filter((i) => r[i] && cuando(q.d, q.h[i]) > Date.now() && !(m[mk(r, i)] && (oculto(m[mk(r, i)]) || m[mk(r, i)][1] * 6e4 <= Date.now()))) : [], en = fut.some((i) => m[mk(r, i)]), pon = (f, t2) => { const a = antes(), c = cola(); f(c, c.find((x) => x.id === id)); guarda('reelsCola', c); cierraHoja(); pinta(1); dicho(t2, a); };
    const filasR = () => {
      const s = tt(), b = (d, x, p) => `<button class="bt mini ${p || ''}" data-f="${d}">${x}</button>`, fila = (i, [e, x], bs) => `<div class="fe"><span><b>${IDI[i]}</b><small class="es ${e === 'h' || e === 's' ? 'h' : e ? 'f' : ''}">${esc(x)}</small></span><span class="bs">${bs}</span></div>`, los = hs.filter((i) => ['s', 'h'].includes(enQue(r, i)[0]));
      return `<section><h3>${red('yt', 's')} YouTube</h3>${hs.map((i) => { const e = enQue(r, i), k = mk(r, i); return fila(i, e, { p: b('no:' + i, 'Dejarlo como estaba'), s: b('qu:' + i, 'Quitar'), h: b('ab:' + i, 'Abrir') + b('qu:' + i, 'Quitar'), o: b('pu:' + i, 'Publicar') + b('qu:' + i, 'Borrar'), v: b('nv:' + i, 'No está subido') }[e[0]] || (!e[0] && (lee('reelsSin', {})[k] || q) ? b('si:' + i, 'Volver a ponerlo') : '')); }).join('')}${los.length > 1 ? `<button class="lk" data-f="qu:${los.join(',')}">Quitar los dos de YouTube</button>` : ''}</section>
        <section><h3>${red('tt', 's')} TikTok</h3>${hs.map((i) => { const x = s[mk(r, i)]; return fila(i, x ? ['h', `Subido ${enDia(x)}`] : ['', 'Sin subir'], x ? b('tn:' + i, 'No lo he subido') : b('tp:' + i, 'Prepararlo') + b('ts:' + i, 'Ya está subido')); }).join('')}</section>`;
    };
    hoja(`<h2>${esc(r.nm)}</h2><div class="sl" id="fSl"><video playsinline loop preload="none"></video><button class="pl" aria-label="Ver el vídeo"><i>${I.play}</i></button></div>${hs.length > 1 ? `<div class="cab"><div class="sg">${hs.map((i) => `<button data-fid="${i}">${IDI[i]}</button>`).join('')}</div></div>` : ''}
      ${fut.length ? `<section><h3>Sale ${enDia(q.d)}</h3><div class="num">${fut.map((i) => `<label>${IDI[i]}<input type="time" id="h-${i}" value="${q.h[i]}"></label>`).join('')}</div>${en ? '<small>Ya está en YouTube. Si cambias el día o la hora, hay que mandársela otra vez.</small>' : ''}<div class="fil"><button class="bt mini" id="hAn">Un día antes</button><button class="bt mini" id="hDe">Un día después</button><button class="bt mini p" id="hOk" hidden>Guardar la hora</button></div></section>` : ''}
      <div id="fRe" class="fre">${filasR()}</div>${q && !q.i.some((i) => r[i] && m[mk(r, i)]) ? '<button class="bt" id="hQu">Quitar del calendario</button>' : ''}<button class="bt" data-x>Cerrar</button>`, () => {
      const s = $('fSl'), v = s.querySelector('video'), pn = () => { const u = url(r, fi, '-vista.mp4'); $('hoja').querySelectorAll('[data-fid]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.fid === fi)); if (v.dataset.u === u) return; v.dataset.u = u; v.poster = url(r, fi, '.jpg'); s.classList.remove('va'); v.preload = 'metadata'; v.src = u; v.onerror = () => enBloque(v, u, () => { if (s.classList.contains('va')) v.play().catch(() => {}); }); };
      pn(); v.onplay = v.onpause = () => s.classList.toggle('va', !v.paused); s.querySelector('.pl').onclick = () => { if (v.paused) { calla(); v.play().catch(() => { if (v.onerror) dicho('No se ha podido abrir el vídeo'); }); } else v.pause(); };
      $('hoja').querySelectorAll('[data-fid]').forEach((b) => { b.onclick = () => { fi = b.dataset.fid; sfx.tap(); v.pause(); pn(); }; });
      // Las filas se vuelven a pintar solas al marcar o desmarcar, sin cerrar la ficha ni parar el vídeo
      const re = () => { $('fRe').innerHTML = filasR(); pinta(1); };
      $('fRe').onclick = (e) => {
        const b = e.target.closest('[data-f]'); if (!b) return; const [que, l] = b.dataset.f.split(':'), is = l.split(','), i = is[0], k = mk(r, i); sfx.tap();
        if (que === 'qu') return quitaYT(id, is); if (que === 'pu') return apuntaYT(r, is, 'publica'); if (que === 'ab') { location.href = 'https://www.youtube.com/shorts/' + marca()[k][0]; return; }
        if (que === 'no') { const p = qt(); delete p[k]; guarda('reelsQuita', p); if (!porSubir().length && !Object.keys(p).length) guarda('reelsEnvio', 0); } if (que === 'nv') olvida(k); if (que === 'si') { const x = lee('reelsSin', {}), n = no(); delete x[k]; delete n[quita(r)]; guarda('reelsSin', x); guarda('reelsNo', n); const c2 = cola(), y = c2.find((z) => z.id === id); if (y) { if (!y.i.includes(i)) y.i.push(i); guarda('reelsCola', c2); } cierraHoja(); pinta(1); return dicho(y ? 'Puesto otra vez: falta mandarlo a YouTube' : 'Vuelve a estar en «Hoy»'); }
        if (que === 'ts' || que === 'tn') ponTT(k, que === 'ts'); if (que === 'tp') { kit = k; tab = 'tt'; cierraHoja(); return pinta(); }
        re();
      };
      if ($('hQu')) $('hQu').onclick = () => pon((c, x) => c.splice(c.indexOf(x), 1), 'Quitado del calendario: vuelve a «Hoy»');
      if (!fut.length) return;
      for (const i of fut) $('h-' + i).oninput = () => { $('hOk').hidden = fut.every((x) => $('h-' + x).value === q.h[x]); };
      $('hOk').onclick = () => pon((c, x) => { for (const i of fut) x.h[i] = $('h-' + i).value || q.h[i]; }, 'Horas guardadas');
      // A la misma tanda del otro día; si hoy ya ha pasado, a la siguiente. Si está ocupada, los dos se cambian el sitio, salvo que el otro ya haya empezado a salir
      const mv = (n) => {
        const d = mas(q.d, n), t2 = tanda(q), sale = (x, e, h) => x.i.some((i) => cuando(e, h[i]) < Date.now()), l = cola().filter((x) => x.d === d && !x.f);
        if (q.f) return d < hoyD() || sale(q, d, q.h) ? dicho('Más pronto no puede ser') : pon((c, x) => { x.d = d; }, `Ahora sale ${enDia(d)}`);
        for (const k of [t2, 1 - t2]) {
          const h = k === t2 ? q.h : TANDA[k], o = l.find((x) => tanda(x) === k) || (l.length >= TANDA.length ? l[0] : null); if (d < hoyD() || sale(q, d, h) || (o && sale(o, d, o.h))) continue;
          return pon((c, x) => { const y = o && c.find((z) => z.id === o.id); if (y) { y.d = x.d; if (k !== t2) y.h = { ...x.h }; } x.d = d; x.h = { ...h }; }, o ? 'Cambiados de sitio' : `Ahora sale ${enDia(d)}`);
        }
        dicho('Más pronto no puede ser');
      };
      $('hAn').onclick = () => mv(-1); $('hDe').onclick = () => mv(1);
    });
  }
  /** Todos los vídeos, con en qué punto está cada uno. Tocar uno por revisar lo pone el primero; uno descartado o con cambios, lo recupera. */
  function todos() {
    para(); const q = cola(), n = no(), est = (r) => { const x = q.find((y) => y.id === r.id); return x ? ['h', `${x.i.every((i) => cuando(x.d, x.h[i]) < Date.now()) ? 'Salió' : 'Sale'} ${enDia(x.d)}`] : n[quita(r)] ? ['f', `Descartado: ${n[quita(r)]}`] : conCambio(r) ? ['f', 'Con cambios pedidos'] : faltan(r).length ? ['', 'Por revisar'] : ['h', 'En YouTube']; };
    capa('Todos los vídeos', `<div class="cc R">${L.map((r) => { const [c, t] = est(r); return `<button class="vi" data-id="${r.id}"><img src="${foto(r)}" alt="" loading="lazy"><span><b>${esc(r.nm)}</b><small class="es ${c}">${esc(t)}</small></span>${c === 'f' ? '<em class="r">Recuperar</em>' : ''}</button>`; }).join('')}</div>`, (otra) => { if (!otra && enReels()) pinta(); });
    document.querySelectorAll('.cc.R [data-id]').forEach((b) => { b.onclick = () => { const r = reel(b.dataset.id), [c, t] = est(r); sfx.tap(); if (c === 'f') { const x = no(); delete x[quita(r)]; guarda('reelsNo', x); const s = lee('reelsSin', {}); for (const i of hay(r)) { delete s[mk(r, i)]; if (notas()[nk(r, i)]?.e === 'cambio') anota(nk(r, i), null); } guarda('reelsSin', s); } if (c === 'h') { cierraCapa(); return ficha(r.id); } sel = r.id; tab = 'hoy'; cierraCapa(); }; });
  }

  // ---------- Calendario ----------
  function cal() {
    const c = cola().filter((q) => reel(q.id)), h0 = hoyD(), m = marca(), s = tt(), fin = c.reduce((a, q) => (q.d > a ? q.d : a), mas(h0, 6)); let h = '<h2>Lo que va a salir</h2><small>YouTube sale solo y TikTok lo subes tú. Toca un vídeo para verlo, cambiarle la hora o quitarlo.</small><div class="dias">';
    if (c.some((q) => q.d < mas(h0, -atras))) h += '<button class="bt mini" data-atras>Ver días anteriores</button>';
    for (let d = mas(h0, -atras); d <= fin; d = mas(d, 1)) {
      const l = c.filter((q) => q.d === d).sort(orden), lb = d < h0 ? [] : libres(d), p = qt(); if (!l.length && d < h0) continue;
      h += `<div class="dia"><time>${dia(d)}<small>${corta(d)}</small></time><div>${l.map((q) => {
        const r = reel(q.id), li = (n) => (n === 'yt' && q.i.every((i) => !r[i] || !m[mk(r, i)]) ? `<span class="lin">${red(n, 's')}<span class="es f">Sin mandar todavía</span></span>` : `<span class="lin">${red(n, 's')}${q.i.filter((i) => r[i]).map((i) => { const k = mk(r, i), ya = cuando(d, q.h[i]) < Date.now(), y = n === 'yt' ? (p[k] ? 'q' : m[k] ? (oculto(m[k]) ? 'o' : m[k][1] * 6e4 <= Date.now() ? 'h' : 'p') : '') : s[k] ? 'h' : ''; return `<span class="es ${y === 'h' || y === 'p' ? 'h' : ya || n === 'yt' ? 'f' : ''}">${i.toUpperCase()} ${y === 'h' ? 'subido' : y === 'q' ? 'falta quitarlo' : y === 'o' ? 'oculto' : y === 'p' ? q.h[i] : n === 'yt' ? 'sin mandar' : ya ? 'falta' : q.h[i]}</span>`; }).join('')}</span>`), v = q.i.reduce((a, i) => a + (r[i] && m[mk(r, i)]?.[4] || 0), 0);
        return `<button class="tar" data-ver="${q.id}"><img src="${foto(r)}" alt=""><span><b>${esc(r.nm)}</b>${li('yt')}${li('tt')}${v ? `<span class="es">${mil(v)} ${v === 1 ? 'visita' : 'visitas'}</span>` : ''}</span></button>`;
      }).join('')}${lb.length || !l.length ? `<button class="hue" data-rt="hoy">${l.length ? 'Cabe otro' : lb.length === 1 ? 'Cabe uno' : lb.length ? 'Caben dos' : 'Hoy ya no da tiempo'}${lb.length ? `. ${pend().length ? 'Aprueba un vídeo para llenarlo' : 'Se llenará con los próximos que apruebes'}` : ''}</button>` : ''}</div></div>`;
    }
    return h + '</div>';
  }

  // ---------- YouTube: lo que espera, lo publicado y lo oculto ----------
  function yts() {
    const m = marca(), ah = Date.now(), G = {}, fj = porFijar(), ca = lee('reelsCanal', {}), sm = [...new Set(porSubir().filter((x) => !x.cambia).map((x) => x.r.id))].map(reel);
    for (const [k, a] of Object.entries(m)) { const [id, i] = k.split(/[-:]/), r = reel(id); if (r?.[i] && mk(r, i) === k) (G[id] ||= { r, l: [] }).l.push({ i, a, at: a[1] * 6e4 }); }
    const T3 = Object.values(G).map((g) => { g.l.sort((x, y) => (x.i === 'es' ? -1 : 1)); return { ...g, es: g.l.some((x) => !oculto(x.a) && x.at > ah), pu: g.l.some((x) => !oculto(x.a) && x.at <= ah), v: g.l.reduce((s, x) => s + (x.a[4] || 0), 0), at: Math.min(...g.l.map((x) => x.at)), ul: Math.max(...g.l.map((x) => x.at)) }; });
    const p = qt(), que = (g) => g.l.map((x) => `${x.i.toUpperCase()} ${p[mk(g.r, x.i)] ? 'falta quitarlo' : oculto(x.a) ? 'oculto' : x.at > ah ? aLas(x.at) : enDia(dds(x.at))}`).join('<br>'), fila = (r, tx, em) => `<button class="vi" data-ver="${r.id}"><img src="${foto(r)}" alt="" loading="lazy"><span><b>${esc(r.nm)}</b><small>${tx}</small></span>${em ? `<em>${em}</em>` : I.der}</button>`;
    const es = T3.filter((g) => g.es).sort((a, b) => a.at - b.at), pu = T3.filter((g) => !g.es && g.pu).sort((a, b) => b.ul - a.ul), oc = T3.filter((g) => !g.es && !g.pu), sec = (t2, s, h) => `<section class="sec"><h2>${t2}</h2>${s ? `<small>${s}</small>` : ''}${h}</section>`;
    let h = `<h2>${pu.length || es.length ? [pu.length && `${pu.length} publicado${pu.length === 1 ? '' : 's'}`, es.length && `${es.length} esperando`].filter(Boolean).join(' y ') : 'Aún no hay nada en YouTube'}</h2><small>${pu.length || es.length ? `Toca un vídeo para verlo o quitarlo. Lo que quites aquí se quita también de YouTube Studio.${ca.t ? ` Mirado ${enDia(dds(ca.t))} a las ${horaDe(ca.t)}.` : ''}` : 'Cuando mandes el primero, saldrá aquí.'}</small><button class="bt mini act" data-viaje>Mirar mi canal ahora</button>`;
    if (sm.length) h += sec('Aprobados, sin mandar', '', sm.map((r) => { const q = cola().find((x) => x.id === r.id); return fila(r, `Sale ${enDia(q.d)}`); }).join(''));
    if (es.length) h += sec('Esperando su hora', 'Ya están en YouTube y salen solos.', es.map((g) => fila(g.r, que(g))).join(''));
    if (pu.length) h += sec('Publicados', '', pu.slice(0, masYT ? 999 : 8).map((g) => fila(g.r, que(g), g.v ? `${mil(g.v)}<small>${g.v === 1 ? 'visita' : 'visitas'}</small>` : '')).join('') + (pu.length > 8 && !masYT ? `<button class="bt mini act" data-mas="yt">Ver los ${pu.length}</button>` : ''));
    if (oc.length) h += sec('Ocultos', 'Solo los ves tú. Puedes volver a publicarlos.', oc.map((g) => fila(g.r, que(g))).join(''));
    // Los comentarios: ponerlos lo hace youtube.html; fijarlos solo se puede en la app de YouTube
    if (fj.some((x) => x.a[2] === 1)) h += sec('Comentarios', '', '<div class="mano"><p>Ya han salido vídeos y falta ponerles el comentario.</p><button class="bt mini" data-viaje>Ponerlos</button></div>');
    const fr = fj.filter((x) => x.a[2] === 2); if (fr.length) h += sec('Comentarios por fijar', 'YouTube solo deja fijarlos desde su app: ábrelo, mantén pulsado tu comentario y toca «Fijar».', fr.slice(0, 4).map((x) => `<div class="vi"><img src="${url(x.r, x.i, '.jpg')}" alt="" loading="lazy"><span><b>${esc(x.r.nm)}</b><small>${IDI[x.i]}</small></span><span class="mt"><button class="bt mini" data-abre="${x.a[0]}">Abrir</button><button class="bt mini" data-fij="${x.k}">Fijado</button></span></div>`).join(''));
    return h;
  }
  function ytLuego() {
    document.querySelectorAll('[data-fij]').forEach((b) => { b.onclick = () => { guarda('reelsFij', { ...lee('reelsFij', {}), [b.dataset.fij]: 1 }); sfx.good(); pinta(1); }; });
    document.querySelectorAll('[data-abre]').forEach((b) => { b.onclick = () => { location.href = 'https://www.youtube.com/shorts/' + b.dataset.abre; }; });
  }

  // ---------- TikTok, a mano ----------
  const NUM = ['Visitas', 'Me gusta', 'Comentarios', 'Compartidos', 'Guardados'];
  const porApuntar = () => { const s = tt(), n = lee('reelsNum', {}); return Object.keys(s).filter((k) => !n[k] && Date.now() - cuando(s[k], '12:00') > 2.5 * D1).sort((a, b) => (s[a] < s[b] ? -1 : 1)).map((k) => { const [id, i] = k.split(/[-:]/), r = reel(id); return r?.[i] ? { k, r, i, n: Math.round((Date.now() - cuando(s[k], '12:00')) / D1) } : null; }).filter(Boolean)[0]; };
  const porFijar = () => { const f = lee('reelsFij', {}); return Object.entries(marca()).filter(([k, a]) => a[2] && !oculto(a) && a[1] * 6e4 < Date.now() && !f[k]).map(([k, a]) => { const [id, i] = k.split(/[-:]/), r = reel(id); return r?.[i] ? { k, a, r, i } : null; }).filter(Boolean); };
  /** Uno que se quiere preparar aunque no le toque hoy. */
  const suelto = (k) => { if (!k || tt()[k]) return null; const [id, i] = k.split(/[-:]/), r = reel(id); return r?.[i] && mk(r, i) === k ? { k, r, i, q: cola().find((q) => q.id === id && q.h[i]) } : null; };
  function tik() {
    const l = tocaTT(), a = l.find((x) => x.k === kit) || suelto(kit) || l[0], n = porApuntar(); kit = a?.k || '';
    let h = `<h2>${l.length ? `${l.length} por subir a TikTok` : 'TikTok está al día'}</h2><small>${l.length ? 'Todo preparado: descarga, copia y pega.' : 'Cuando toque subir el siguiente, saldrá aquí.'}</small>`;
    if (l.length) h += `<div class="pen">${l.map((x) => `<button data-kit="${x.k}" aria-pressed="${x === a}"><img src="${url(x.r, x.i, '.jpg')}" alt=""><span>${IDI[x.i]}<small>${dia(x.q.d)}, ${x.q.h[x.i]}</small></span></button>`).join('')}</div>`;
    if (a) {
      const p = lee('reelsPaso', {})[a.k] || {}, t = T(a.r, a.i), ps = (n2, k, tt2, b, q) => `<div class="paso ${p[k] ? 'h' : ''}"><i>${p[k] ? I.ok : n2}</i><span><b>${tt2}</b></span><button class="bt mini" data-ps="${k}">${b}</button>${q ? `<q>${esc(q)}</q>` : ''}</div>`;
      h += `<section class="kit"><header><img src="${url(a.r, a.i, '.jpg')}" alt=""><div><h3>${esc(a.r.nm)}</h3><small>${IDI[a.i]}${a.q ? ` · mejor ${enDia(a.q.d)} a las ${a.q.h[a.i]}` : ''}</small></div></header>
        ${ps(1, 'v', 'Vídeo', 'Descargar')}${ps(2, 'm', 'Miniatura', 'Descargar')}${ps(3, 'x', 'Texto y hashtags', 'Copiar', t.texto)}
        <div class="paso nt"><i>4</i><span><b>Al subirlo, en TikTok</b><br><small>Pon la miniatura como portada y activa «Contenido generado por IA» en las opciones.</small></span></div>${t.comentario ? ps(5, 'c', 'Primer comentario', 'Copiar', t.comentario) : ''}
        <div class="pie"><button class="bt" id="kTt">Pasarlo a TikTok</button><button class="bt p" id="kOk">Ya está subido</button></div></section>`;
    }
    h += `<section class="sec"><h2>Apunta cómo va</h2>${n ? `<p>«${esc(n.r.nm)}», en ${IDI[n.i].toLowerCase()}, lleva ${n.n} días en TikTok. Copia sus números una sola vez y ya cuentan en Resultados.</p><div class="num">${NUM.map((x, k) => `<label>${x}<input id="n${k}" inputmode="numeric" autocomplete="off"></label>`).join('')}</div><button class="bt" id="nOk">Guardar los números</button>` : '<p>A los 3 días de subir cada vídeo te pediré aquí sus números. Ahora no hay ninguno.</p>'}</section>`;
    // Qué está subido de verdad y qué no: un toque lo marca y otro lo quita
    const s = tt(), dq = Object.fromEntries(cola().map((q) => [q.id, q.d])), sn = no(), T3 = L.filter((r) => hay(r).some((i) => s[mk(r, i)]) || (!sn[quita(r)] && (dq[r.id] ? dq[r.id] <= hoyD() : hay(r).some((i) => enYT(r, i))))).sort((x, y) => ((dq[x.id] || '0') < (dq[y.id] || '0') ? 1 : -1)), nS = T3.reduce((q, r) => q + hay(r).filter((i) => s[mk(r, i)]).length, 0);
    if (T3.length) h += `<section class="sec"><h2>Qué está subido</h2><small>${nS === 1 ? '1 marcado' : `${nS} marcados`} como subidos a TikTok. Toca un idioma para marcarlo o quitarle la marca.</small>${T3.slice(0, masTT ? 999 : 6).map((r) => `<div class="vi"><img src="${foto(r)}" alt="" loading="lazy"><button class="nm" data-ver="${r.id}"><b>${esc(r.nm)}</b><small>${dq[r.id] ? may(enDia(dq[r.id]).replace(/^el /, '')) : 'De antes'}</small></button><span class="mt">${hay(r).map((i) => { const x = !!s[mk(r, i)]; return `<button class="bt mini ${x ? 'v' : ''}" data-tkm="${mk(r, i)}" aria-pressed="${x}" aria-label="${IDI[i]}, ${x ? 'subido' : 'sin subir'}">${x ? I.ok : ''}${i.toUpperCase()}</button>`; }).join('')}</span></div>`).join('')}${T3.length > 6 && !masTT ? `<button class="bt mini act" data-mas="tt">Ver los ${T3.length}</button>` : ''}</section>`;
    return h;
  }
  function tikLuego() {
    const a = tocaTT().find((x) => x.k === kit) || suelto(kit), t = a && T(a.r, a.i), hecho = (k) => { const p = lee('reelsPaso', {}); p[a.k] = { ...p[a.k], [k]: 1 }; guarda('reelsPaso', p); pinta(1); };
    document.querySelectorAll('[data-kit]').forEach((b) => { b.onclick = () => { kit = b.dataset.kit; sfx.tap(); pinta(1); }; });
    document.querySelectorAll('[data-ps]').forEach((b) => { b.onclick = async () => {
      const k = b.dataset.ps, q = `${PASA}?r=${a.r.id}-${a.i}`; if (k === 'v' || k === 'm') { hecho(k); location.href = `${q}&b=${k === 'v' ? 'mp4' : 'jpg'}`; return; }
      if (await copia(k === 'x' ? t.texto : t.comentario)) { hecho(k); sfx.good(); dicho(k === 'x' ? 'Texto copiado' : 'Comentario copiado'); } else dicho('No se ha podido copiar');
    }; });
    if ($('kTt')) $('kTt').onclick = () => { copia(t.texto); location.href = `${PASA}?r=${a.r.id}-${a.i}${t.texto !== a.r[a.i].texto ? '&t=' + encodeURIComponent(t.texto) : ''}`; };
    if ($('kOk')) $('kOk').onclick = () => { const k = a.k, d = ponTT(k, 1); sfx.good(); pinta(); dicho('Apuntado como subido', () => { d(); kit = k; }); };
    document.querySelectorAll('[data-tkm]').forEach((b) => { b.onclick = () => { const k = b.dataset.tkm, si = !tt()[k], d = ponTT(k, si); if (si) sfx.good(); else sfx.tap(); pinta(1); dicho(si ? 'Marcado como subido' : 'Marca quitada', d); }; });
    for (let k = 0; k < 5; k++) if ($('n' + k)) $('n' + k).oninput = (e) => { e.target.value = e.target.value.replace(/\D/g, ''); };
    if ($('nOk')) $('nOk').onclick = () => { const v = NUM.map((_, k) => $('n' + k).value); if (!v[0] || !v[1]) return dicho('Pon al menos las visitas y los me gusta'); guarda('reelsNum', { ...lee('reelsNum', {}), [porApuntar().k]: v.map(Number) }); sfx.good(); pinta(1); dicho('Números guardados'); };
  }

  // ---------- Resultados ----------
  const fmt = (r) => r.fmt || FMT[r.id] || 'Situación de la vida real', pj = (r) => r.pj || /Paco|Karen|Kevin|Nugget/.exec(`${r.nm} ${r.sub || ''} ${r.es ? textosYT(r.es, 'es').descripcion : ''}`)?.[0] || 'Todos';
  const filas = (n) => { const num = lee('reelsNum', {}), s = tt(); return (n === 'yt' ? Object.entries(marca()).filter(([, a]) => a[1] * 6e4 <= Date.now()).map(([k, a]) => [k, { v: a[4] || 0, g: a[5] || 0, c: a[6] || 0, p: a[7], u: a[8], x: a[9], at: a[1] * 6e4, yt: a[0] }]) : Object.entries(num).filter(([k]) => s[k]).map(([k, a]) => [k, { v: a[0], g: a[1], c: a[2] || 0, x: a[3] || 0, u: a[4] || 0, at: cuando(s[k] || hoyD(), '12:00') }])).flatMap(([k, o]) => { const [id, i] = k.split(/[-:]/), r = reel(id); return r ? [{ ...o, k, id, i, nm: r.nm, Formato: fmt(r), Personaje: pj(r), Idioma: IDI[i], dias: (Date.now() - o.at) / D1 }] : []; }); };
  const suma = (l, k) => l.reduce((a, x) => a + (x[k] || 0), 0), tasa = (l) => (suma(l, 'v') ? suma(l, 'g') / suma(l, 'v') * 100 : 0);
  const grupos = (l, k) => [...new Set(l.map((x) => x[k]))].map((n) => { const f = l.filter((x) => x[k] === n); return { n, t: tasa(f), v: suma(f, 'v'), c: new Set(f.map((x) => x.id)).size, m: f }; }).sort((a, b) => b.t - a.t);
  // El directo. Cada 15 segundos se leen las visitas y cada cuarto de hora se guarda una foto, para saber qué ha entrado en las últimas 24 horas
  function foto24(t = Date.now()) {
    const l = lee('reelsCurva', []), m = Object.values(marca()).filter((a) => a[1] * 6e4 <= t), u = l[l.length - 1]; if (!m.length || (u && t - u.t < 9e5)) return;
    l.push({ t, v: Object.fromEntries(m.map((a) => [a[0], a[4] || 0])), g: m.reduce((a, x) => a + (x[5] || 0), 0), c: m.reduce((a, x) => a + (x[6] || 0), 0) });
    let k = 0; while (l[k + 1] && l[k + 1].t < t - D1) k++; guarda('reelsCurva', l.slice(k));   // una de hace más de un día, para saber de dónde se partía
  }
  function ultimas() {
    const ah = Date.now(), m = Object.values(marca()).filter((a) => a[1] * 6e4 <= ah), tot = (o) => Object.values(o.v).reduce((a, x) => a + x, 0), fin = { t: ah, v: Object.fromEntries(m.map((a) => [a[0], a[4] || 0])), g: m.reduce((a, x) => a + (x[5] || 0), 0), c: m.reduce((a, x) => a + (x[6] || 0), 0) }, l = [...lee('reelsCurva', []).filter((x) => x.t < ah), fin];
    // Entre dos fotos, lo que ha entrado se reparte por igual
    const en = (t, f) => { if (t <= l[0].t) return f(l[0]); for (let k = 1; k < l.length; k++) if (t <= l[k].t) { const [a, b] = [l[k - 1], l[k]]; return f(a) + (f(b) - f(a)) * (t - a.t) / (b.t - a.t || 1); } return f(fin); };
    const d = ah - D1, desde = Math.max(d, l[0].t), h = Array.from({ length: 24 }, (_, k) => Math.max(0, en(d + (k + 1) * H1, tot) - en(d + k * H1, tot)));
    const sube = m.map((a) => { const f = (o) => o.v[a[0]] ?? 0; return [a[0], (a[4] || 0) - en(Math.max(desde, ah - H1), f)]; }).sort((a, b) => b[1] - a[1])[0];
    return { v: tot(fin) - en(desde, tot), g: fin.g - en(desde, (o) => o.g), c: fin.c - en(desde, (o) => o.c), h, desde, entero: l[0].t <= d + 6e5, sube };
  }
  const horaDe = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  function dire() {
    if (!clave()) return `<section class="pq cn"><h3>Pon las visitas en directo</h3><p>Hace falta una clave de YouTube. Es gratis y se crea una sola vez.</p><button class="bt" id="cPon">Ver cómo se hace</button></section>`;
    if (malo) return `<section class="pq av cn"><h3>El directo está parado</h3><p>${esc(malo)}</p><button class="bt" id="cPon">Cambiar la clave</button></section>`;
    const u = ultimas(), mx = Math.max(1, ...u.h), s = u.sube && u.sube[1] >= 1 && filas('yt').find((x) => x.yt === u.sube[0]);
    return `<section class="dir"><p><i></i>En directo</p><div class="dn"><div><b>${mil(u.v)}</b><span>visitas ${u.entero ? 'en 24 horas' : `desde las ${horaDe(u.desde)}`}</span></div><div><b>${mil(Math.max(0, u.g))}</b><span>me gusta</span></div><div><b>${mil(Math.max(0, u.c))}</b><span>comentarios</span></div></div><div class="hs" role="img" aria-label="Visitas por hora en las últimas 24 horas">${u.h.map((x) => `<i style="height:${(x / mx * 100).toFixed(1)}%"></i>`).join('')}</div><div class="eje"><small>Hace 24 horas</small><small>Ahora</small></div>
      ${s ? `<div class="sub"><img src="${url(reel(s.id), s.i, '.jpg')}" alt=""><span><b>${esc(s.nm)}</b><small>El que más sube en la última hora</small></span><em>+${mil(u.sube[1])}</em></div>` : ''}</section>`;
  }
  function decide(l) {
    const f = l.filter((x) => x.dias >= 3), m = tasa(f), g = grupos(f, 'Formato').filter((x) => x.v >= 100), si = g.find((x) => x.c >= 3 && x.t > m), pr = g.find((x) => x.c < 3 && x.t > m), de = [...g].reverse().find((x) => x.c >= 3 && x.t < m && x.m.every((y) => tasa([y]) <= m)), fr = (x) => `${esc(x.n)}: ${uno(x.t)} de cada 100, en ${x.c === 1 ? '1 vídeo' : x.c + ' vídeos'}.`;
    return { si, pr, de, h: `<section class="sec"><h2>Para los próximos vídeos</h2><small>Se decide con los vídeos que llevan 3 días o más, para comparar en igualdad.</small>${lee('reelsDiario', '') ? '<small>Tus decisiones llegan solas a los vídeos de mañana. <button class="lk" id="dPon">Cambiar el código</button></small>' : '<button class="bt mini act" id="dPon">Que aprenda solo</button>'}${si || pr || de ? `<div class="dec"><div><h3>Se repite</h3><p>${si ? fr(si) : 'Aún no hay ningún tipo con 3 vídeos por encima de la media.'}</p></div><div><h3>Se prueba</h3><p>${pr ? fr(pr) + ' Hacen falta 3 para fiarse.' : 'Nada pendiente de confirmar.'}</p></div><div><h3>Se deja de hacer</h3><p>${de ? fr(de) + ' Todos por debajo de la media.' : 'Nada por ahora.'}</p></div></div>` : '<p class="hq2">Aún no hay bastantes. Hacen falta 3 vídeos del mismo tipo, cada uno con 3 días o más.</p>'}</section>` };
  }
  function res() {
    const l = filas(rr), yt = rr === 'yt', ca = lee('reelsCanal', {}), cab = `<div class="sg"><button data-rr="yt" aria-pressed="${yt}">YouTube</button><button data-rr="tt" aria-pressed="${!yt}">TikTok</button></div>`;
    if (!l.length) return `${cab}${yt && clave() ? '' : yt ? dire() : ''}<div class="vacio"><h2>Aún no hay números</h2><p>${yt ? 'Saldrán aquí cuando el Taller sepa qué vídeos hay en tu canal.' : 'Cuando apuntes los números de un vídeo en la pestaña TikTok, saldrán aquí.'}</p>${yt ? '<button class="bt p" data-viaje>Mirar mi canal</button>' : '<button class="bt" data-rt="tt">Ir a TikTok</button>'}${lee('reelsDiario', '') ? '' : ' <button class="bt" id="dPon">Que aprenda solo</button>'}</div>`;
    const vivo = yt && clave() && !malo, fr = (a) => (!yt ? 'Lo que has apuntado' : a && vivo ? 'Al momento' : a ? `Del ${corta(dds(ca.t))}, a las ${horaDe(ca.t)}` : ca.an ? 'Con 2 o 3 días de retraso' : 'Falta activarlo en Google'), m = tasa(l), g = grupos(l, dim), top = Math.max(.1, ...g.map((x) => x.t)) * 1.08, D = decide(l), con = l.filter((x) => x.p != null), vp = suma(con, 'v');
    const vs = [...new Set(l.filter((x) => !fil || x[dim] === fil).map((x) => x.id))].map((id) => { const f = l.filter((x) => x.id === id && (!fil || x[dim] === fil)); return { id, nm: f[0].nm, t: tasa(f), v: suma(f, 'v'), g: suma(f, 'g'), i: f.map((x) => x.i.toUpperCase()).join(' y ') }; }).sort((a, b) => b.v - a.v);
    return `${cab}${yt ? dire() : ''}
      <h2 class="tit">${D.si ? `Lo que más gusta: ${esc(D.si.n[0].toLowerCase() + D.si.n.slice(1))}` : 'Cómo van tus vídeos'}</h2><small>${l.length === 1 ? '1 vídeo publicado' : `${l.length} vídeos publicados`}, contando cada idioma por separado.</small>
      <div class="cif"><div><b>${mil(suma(l, 'v'))}</b><span>visitas</span><small>${fr(1)}</small></div><div><b>${uno(m)}</b><span>me gusta de cada 100 visitas</span><small>${fr(1)}</small></div><div><b>${yt ? (vp ? mil(con.reduce((a, x) => a + x.v * x.p, 0) / vp) + ' %' : '–') : mil(suma(l, 'x'))}</b><span>${yt ? 'del vídeo visto, de media' : 'veces compartidos'}</span><small>${fr(0)}</small></div><div><b>${yt && !ca.an ? '–' : mil(suma(l, 'u'))}</b><span>${yt ? 'suscriptores nuevos' : 'veces guardados'}</span><small>${fr(0)}</small></div></div>
      ${yt ? `<button class="bt mini act" data-viaje>${vivo ? 'Actualizar lo que va con retraso' : 'Actualizar los números'}</button>${ca.t && !ca.an ? ' <button class="bt mini act" id="cAn">Activar lo que falta</button>' : ''}` : ''}
      <section class="sec"><h2>Qué gusta más</h2><small>Me gusta de cada 100 visitas. La raya marca la media, ${uno(m)}. Toca una barra para ver sus vídeos.</small><div class="ch">${['Formato', 'Personaje', 'Idioma'].map((x) => `<button class="bt mini" data-dim="${x}" aria-pressed="${x === dim}">${x}</button>`).join('')}</div>
        <div class="gr">${g.map((x) => `<button class="fi" data-fil="${esc(x.n)}" aria-pressed="${fil === x.n}"><span><span><b>${esc(x.n)}</b> <small>${x.c === 1 ? '1 vídeo' : x.c + ' vídeos'}</small></span><b>${uno(x.t)}</b></span><span class="ba"><i style="width:${(x.t / top * 100).toFixed(1)}%"></i><u style="left:${(m / top * 100).toFixed(1)}%"></u></span></button>`).join('')}</div></section>
      ${D.h}<section class="sec"><h2>${fil ? esc(fil) : 'Todos los vídeos'}</h2>${fil ? '<button class="bt mini act" data-fil="">Ver todos</button>' : ''}<div>${vs.map((x) => `<div class="vi"><img src="${foto(reel(x.id))}" alt="" loading="lazy"><span><b>${esc(x.nm)}</b><small>${x.i} · ${mil(x.g)} me gusta · ${uno(x.t)} de cada 100</small></span><em>${mil(x.v)}</em></div>`).join('')}</div></section>
      ${yt && ca.ca ? `<p class="nota">Canal: ${esc(ca.ca[1])}.${clave() ? ' <button class="lk" id="cPon">Cambiar la clave del directo</button>' : ''}</p>` : ''}`;
  }
  function pideClave() {
    hoja(`<h2>La clave del directo</h2><ol class="ps"><li>Abre Google Cloud con la cuenta con la que conectaste el canal y toca <b>Crear credenciales</b>, <b>Clave de API</b>.</li><li>En <b>Restricciones de API</b> elige solo <b>YouTube Data API v3</b>.</li><li>En <b>Restricciones de aplicaciones</b> elige <b>Sitios web</b> y añade <b>https://mikellopezgomez17.github.io/*</b> <button class="lk" id="cCo">Copiarla</button></li><li>Copia la clave y pégala aquí.</li></ol><button class="bt" id="cAb">Abrir Google Cloud</button><label>Clave<input id="cIn" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(clave())}"></label><small id="cAv">Se queda en este móvil y solo sirve para leer visitas.</small><div class="fil"><button class="bt" data-x>Volver</button><button class="bt p" id="hOk">Guardar</button></div>`, () => {
      $('cCo').onclick = async () => { $('cCo').textContent = await copia('https://mikellopezgomez17.github.io/*') ? 'Copiada' : 'No se ha podido'; };
      $('cAb').onclick = () => { location.href = 'https://console.cloud.google.com/apis/credentials'; };
      $('hOk').onclick = async () => {
        const v = $('cIn').value.trim(); if (!v) { guarda('claveYT', ''); malo = ''; cierraHoja(); return pinta(1); }
        if (!/^[\w.-]{30,90}$/.test(v)) { $('cAv').textContent = 'Eso no parece una clave. Cópiala entera, sin espacios.'; return; }
        $('cAv').textContent = 'Probándola…'; const e = await pregunta(v, Object.values(marca())[0]?.[0] || 'dQw4w9WgXcQ').then(() => '', (x) => x.message);
        if (!$('cAv')) return; if (e) { $('cAv').textContent = e; return; } guarda('claveYT', v); malo = ''; cierraHoja(); sfx.good(); pinta(1); dicho('Directo conectado'); vivo();
      };
    });
  }
  // Hasta 50 vídeos por pregunta. Si la vía rápida no contesta como toca, se usa la de siempre
  let lenta = false;
  async function pregunta(k, ids) {
    const f = async (r) => { const x = await fetch(`${YT}${r}?part=id,statistics&id=${ids}&key=${encodeURIComponent(k)}`, { cache: 'no-store' }), j = await x.json().catch(() => ({})); return { ok: x.ok && Array.isArray(j.items) && j.items.every((y) => y.statistics), j, s: x.status }; };
    let r = lenta ? null : await f('videos:batchGetStats'); if (!r?.ok) { r = await f('videos'); if (r.ok) lenta = true; }
    if (r.ok) return r.j.items;
    const m = r.j.error?.details?.find((x) => x.reason)?.reason || r.j.error?.errors?.[0]?.reason || r.s;
    throw Object.assign(new Error({ API_KEY_INVALID: 'Google dice que esa clave no existe. Cópiala entera otra vez.', API_KEY_HTTP_REFERRER_BLOCKED: 'La clave no deja entrar desde el Taller. Revisa el paso 3: https://mikellopezgomez17.github.io/*', API_KEY_SERVICE_BLOCKED: 'La clave no tiene permiso para YouTube. Revisa el paso 2.', ACCESS_DENIED: 'La clave no tiene permiso para YouTube. Revisa el paso 2.', SERVICE_DISABLED: 'Falta activar YouTube Data API v3 en ese proyecto de Google Cloud.', quotaExceeded: 'Se ha llegado al límite de consultas de hoy. Vuelve solo mañana.', RATE_LIMIT_EXCEEDED: '' }[m] ?? `YouTube no ha aceptado la clave (${m}).`), { m });
  }
  async function vivo() {
    if (document.hidden || !enReels() || !['res', 'cal', 'yt'].includes(tab) || !clave() || Date.now() - visto < 14e3) return; visto = Date.now();
    const l = Object.values(marca()).filter((a) => a[1] * 6e4 <= Date.now()).map((a) => a[0]); if (!l.length) return;
    try {
      const S = {}; for (let i = 0; i < l.length; i += 50) for (const x of await pregunta(clave(), l.slice(i, i + 50).join(','))) S[x.id] = x.statistics;
      const m = marca(); if (!lee('reelsCurva', []).length) foto24();
      for (const a of Object.values(m)) { const s = S[a[0]]; if (s) { a[3] = 1; a[4] = +s.viewCount || 0; a[5] = +s.likeCount || 0; a[6] = +s.commentCount || 0; } }
      guarda('reelsMarca', m); foto24(); malo = '';
    } catch (e) { if (!e.m) return; malo = e.message; }   // sin internet: a la próxima
    if ($('hoja').hidden && (tab !== 'res' || rr === 'yt')) { const d = document.createElement('div'); d.innerHTML = TABS[tab][1](); parche($('rPag'), d); TABS[tab][2]?.(); }
  }
  // Cambia solo lo que es distinto, sin tocar el resto: no se pierde dónde estabas ni lo que tenías pulsado
  function parche(a, b) {
    if (a.childNodes.length !== b.childNodes.length) { a.innerHTML = b.innerHTML; return; }
    [...a.childNodes].forEach((x, n) => { const y = b.childNodes[n]; if (x.nodeName !== y.nodeName) return x.replaceWith(y.cloneNode(true)); if (x.nodeType === 3) { if (x.data !== y.data) x.data = y.data; return; } if (x.nodeType !== 1) return; for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name); for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value); parche(x, y); });
  }
  setInterval(() => { if (enReels() && !document.hidden) cuenta(); }, 20e3);
  setInterval(() => { vivo(); if (enReels() && !document.hidden && Date.now() - leido > 14e3 && Date.now() - lee('reelsEnvio', 0) < 18e5) recado(); }, 5e3);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { para(); if (enReels()) cuenta(); } else if (enReels()) { recado(); vivo(); } });

  // ---------- Todo junto ----------
  const TABS = { hoy: ['Hoy', hoy, hoyLuego], cal: ['Calendario', cal], yt: ['YouTube', yts, ytLuego], tt: ['TikTok', tik, tikLuego], res: ['Resultados', res] };
  function barra() {
    const l = porSubir(), n = new Set(l.map((x) => x.r.id)).size, e = lee('reelsEnvio', 0), va = e && Date.now() - e < 18e5, cb = Object.keys(qt()).length; $('rSube').hidden = !l.length && !cb;
    if (!l.length && cb) { $('rSube').innerHTML = `<span><b>${va ? 'Pedido a YouTube' : cb === 1 ? 'Falta 1 cambio en YouTube' : `Faltan ${cb} cambios en YouTube`}</b><small>${va ? 'Esperando a que diga que ya está.' : 'Se abre un momento y vuelves.'}</small></span><button class="bt ${va ? 'mini' : 'p'}" id="rVa">${va ? 'Repetir' : 'Hacerlo'}</button>`; $('rVa').onclick = () => { sfx.good(); viaje([]); }; }
    if (l.length) { const soloHora = l.every((x) => x.cambia); $('rSube').innerHTML = `<span><b>${va ? 'Mandado a YouTube' : soloHora ? 'Hay horas cambiadas' : n === 1 ? '1 vídeo aprobado' : `${n} vídeos aprobados`}</b><small>${va ? 'Esperando a que diga que ya está.' : soloHora ? 'Falta decírselo a YouTube.' : `Falta mandarlo${n === 1 ? '' : 's'} a YouTube.`}</small></span><button class="bt ${va ? 'mini' : 'p'}" id="rVa">${va ? 'Repetir' : 'Mandar a YouTube'}</button>`; $('rVa').onclick = () => { sfx.good(); viaje(porSubir()); }; }
    $('rAcc').hidden = tab !== 'hoy' || !pend().length;
    if (!$('rAcc').hidden) { $('rAcc').innerHTML = `<button class="bt" id="aNo">Descartar</button><button class="bt" id="aCam">Cambiar</button><button class="bt p" id="aOk">${faltan(reel(sel) || pend()[0]).length > 1 ? 'Aprobar los dos' : 'Aprobar'}</button>`; $('aOk').onclick = aprueba; $('aNo').onclick = descarta; $('aCam').onclick = cambia; }
  }
  function pinta(quieto) {
    if (!enReels()) return; recoloca();
    if (!$('rPag')) { $('pag').innerHTML = '<div class="R rr0"><div id="rSeg" role="tablist"></div><div id="rPag"></div><div class="tosc"><div id="rTos" role="status" hidden></div></div><div id="rSube" hidden></div><div id="rAcc" hidden></div></div>'; $('pag').querySelector('.R').onclick = toca; }
    const y = $('rPag').scrollTop, n = { hoy: Math.min(3, pend().length), tt: tocaTT().length };
    $('rSeg').innerHTML = Object.entries(TABS).map(([k, [t]]) => `<button role="tab" data-rt="${k}" aria-selected="${k === tab}">${t}${n[k] ? `<span class="n">${n[k]}</span>` : ''}</button>`).join('');
    $('rPag').innerHTML = TABS[tab][1](); barra(); TABS[tab][2]?.(); $('rPag').scrollTop = quieto ? y : 0;
  }
  function toca(e) {
    const q = (s) => e.target.closest(s); let b;
    if ((b = q('[data-rt]'))) { para(); sfx.tap(); tab = b.dataset.rt; pinta(); return vivo(); }
    if ((b = q('[data-idi]'))) { para(); idi = b.dataset.idi; sfx.tap(); vid(); return det(); }
    if ((b = q('[data-red]'))) { rd = b.dataset.red; sfx.tap(); return det(); }
    if ((b = q('[data-ed]'))) return edita(b.dataset.ed);
    if ((b = q('[data-ver]'))) { sfx.open(); return ficha(b.dataset.ver); }
    if (q('[data-atras]')) { atras += 7; sfx.tap(); return pinta(1); }
    if ((b = q('[data-mas]'))) { if (b.dataset.mas === 'yt') masYT = 1; else masTT = 1; sfx.tap(); return pinta(1); }
    if (q('[data-todos]')) { sfx.open(); return todos(); }
    if (q('[data-otra]')) { falla = false; pinta(); return carga(); }
    if ((b = q('[data-rr]'))) { rr = b.dataset.rr; fil = ''; sfx.tap(); return pinta(1); }
    if ((b = q('[data-dim]'))) { dim = b.dataset.dim; fil = ''; sfx.tap(); return pinta(1); }
    if ((b = q('[data-fil]'))) { fil = fil === b.dataset.fil ? '' : b.dataset.fil; sfx.tap(); return pinta(1); }
    if (q('[data-viaje]')) return viaje([]);
    if (q('#cAn')) { hoja('<h2>Lo que falta por activar</h2><p>El porcentaje visto, los compartidos y los suscriptores los da otro servicio de Google. Se activa una vez, en el mismo proyecto: toca <b>Habilitar</b> y luego vuelve y pulsa «Actualizar los números».</p><div class="fil"><button class="bt" data-x>Volver</button><button class="bt p" id="hOk">Abrir Google Cloud</button></div>', () => { $('hOk').onclick = () => { cierraHoja(); location.href = 'https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com'; }; }); return; }
    if (q('#dPon')) { sfx.open(); return pideDiario(); }
    if (q('#cPon')) { sfx.open(); return pideClave(); }
  }
  registra(); carga();
  return {
    pagina: () => { pinta(); carga(); recado(); vivo(); },
    /** Lo que Claude necesita saber para los próximos vídeos. Va en «Mis cambios». */
    paraClaude: () => {
      const t = [], n = no(), pu = [...new Set(L.filter((r) => hay(r).some((i) => enYT(r, i))).map((r) => r.nm))], de = L.filter((r) => n[quita(r)]).map((r) => `${r.nm} [${r.id}]: ${n[quita(r)]}`);
      if (pu.length) t.push(`REELS EN YOUTUBE (${pu.length})`, '  ' + pu.join(', '), ''); if (de.length) t.push(`REELS DESCARTADOS (${de.length})`, ...de.map((x) => '  ' + x), '');
      for (const [r, nm] of [['yt', 'YOUTUBE'], ['tt', 'TIKTOK']]) { const l = filas(r).filter((x) => x.dias >= 3); if (l.length) t.push(`CÓMO VAN EN ${nm} (vídeos de 3 días o más, media ${uno(tasa(l))} me gusta de cada 100 visitas)`, ...['Formato', 'Personaje', 'Idioma'].flatMap((k) => grupos(l, k).map((x) => `  ${k} · ${x.n}: ${uno(x.t)}, ${mil(x.v)} visitas, ${x.c === 1 ? '1 vídeo' : x.c + ' vídeos'}`)), ''); }
      return t;
    },
  };
}
