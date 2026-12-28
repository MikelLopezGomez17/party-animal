// Los reels de TikTok y YouTube Shorts: verlos, darles el visto bueno o pedir cambios, y mandarlos a publicar.
// Los vídeos y la lista (reels.json) están en la rama «reels» del repositorio: al añadir uno sale aquí solo, sin sacar otro Taller.
import { textosYT } from './reels/textos.js';
const RAMA = 'https://raw.githubusercontent.com/MikelLopezGomez17/party-animal/reels/', PASA = 'https://mikellopezgomez17.github.io/party-animal/reels/';
const IDI = { es: 'Español', en: 'Inglés' }, TXT = 'Texto y hashtags', SEC = 'Reels';
const YT = { titulo: 'Título de YouTube', descripcion: 'Descripción de YouTube', etiquetas: 'Etiquetas de YouTube' };
export function reels({ $, esc, lee, guarda, di, sfx, capa, copia, opina, anota, st, apunta, TODO, notas, calla, enReels }) {
  let L = lee('reels', []), falla = false, idi = lee('reelIdi', 'es');
  const clave = (r, i) => `rl:${r.id}-${i}:${r[i].v}`, vistos = () => lee('reelsVistos', {}), subidos = () => lee('reelsSubidos', {});
  const url = (r, i, f) => `${RAMA}${r.id}-${i}${f}?v=${r[i].v}`, texto = (r, i) => notas()[clave(r, i)]?.c?.[TXT] || r[i].texto;
  // Lo de YouTube, con lo que se haya corregido aquí
  const cambiosYT = (r, i) => { const c = notas()[clave(r, i)]?.c || {}; return Object.fromEntries(Object.entries(YT).filter(([, t]) => c[t] != null).map(([k, t]) => [k, c[t]])); };
  const enviados = () => lee('reelsYT', {}), llave = () => { let k = lee('llaveYT', ''); if (!k) guarda('llaveYT', k = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('')); return k; };
  const estado = (r, i) => { const k = clave(r, i), n = notas()[k]; return subidos()[k] ? 'Publicado' : enviados()[k] ? 'Enviado a YouTube' : n?.e === 'ok' ? 'Listo para subir' : n ? 'Con cambios pedidos' : 'Por revisar'; };
  function registra() {
    for (const k of [...TODO.keys()]) if (k.startsWith('rl:')) TODO.delete(k);
    for (const r of L) for (const i in IDI) if (r[i]) {
      apunta(SEC, clave(r, i), [['Vídeo', `${r.nm} (${IDI[i].toLowerCase()})`], [TXT, r[i].texto], ...((y) => [[YT.titulo, y.titulo], [YT.descripcion, y.descripcion], [YT.etiquetas, y.etiquetas.join(', ')]])(textosYT(r[i], i))]);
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
    if (enReels() && $('capa').hidden) pagina();
  }
  function pagina() {
    const vi = vistos(), tot = L.flatMap((r) => Object.keys(IDI).filter((i) => r[i]).map((i) => estado(r, i))), n = (e) => tot.filter((x) => x === e).length;
    $('pag').innerHTML = `<section class="sec"><h2>Reels</h2><p>${L.length ? `${n('Por revisar')} por revisar · ${n('Listo para subir')} listos para subir · ${n('Publicado') + n('Enviado a YouTube')} publicados` : falla ? 'No se han podido cargar. Mira si tienes internet.' : 'Cargando…'}</p>${falla ? '<button id="rOtra">Probar otra vez</button>' : ''}
      <div class="juegos rls">${L.map((r) => `<button class="jg" data-rl="${esc(r.id)}"><img src="${url(r, r.es ? 'es' : 'en', '.jpg')}" alt="" loading="lazy"><b>${esc(r.nm)}</b><small>${esc(r.sub || '')}</small><span class="rle">${Object.keys(IDI).filter((i) => r[i]).map((i) => `<i class="${{ 'Listo para subir': 'l', 'Con cambios pedidos': 'c', 'Enviado a YouTube': 'pu', Publicado: 'pu' }[estado(r, i)] || ''}">${i.toUpperCase()} · ${estado(r, i)}</i>`).join('')}</span>${Object.keys(IDI).some((i) => r[i] && !vi[clave(r, i)] && !notas()[clave(r, i)]) ? '<span class="nv">Nuevo</span>' : ''}</button>`).join('')}</div></section>`;
    document.querySelectorAll('[data-rl]').forEach((b) => { b.onclick = () => { sfx.open(); ficha(b.dataset.rl); }; });
    if ($('rOtra')) $('rOtra').onclick = () => { falla = false; pagina(); carga(); };
  }
  function ficha(id) {
    const r = L.find((x) => x.id === id); if (!r) return; if (!r[idi]) idi = r.es ? 'es' : 'en';
    const i = idi, k = clave(r, i), e = estado(r, i), ok = e === 'Listo para subir' || e === 'Enviado a YouTube', y = textosYT(r[i], i, cambiosYT(r, i)), ye = enviados()[k]; guarda('reelsVistos', { ...vistos(), [k]: 1 }); calla();
    capa(r.nm, `<div class="cc rl"><div class="chips">${Object.keys(IDI).filter((x) => r[x]).map((x) => `<button data-idi="${x}" class="${x === i ? 'on' : ''}">${IDI[x]}</button>`).join('')}</div>
      <video controls playsinline preload="metadata" poster="${url(r, i, '.jpg')}" src="${url(r, i, '-vista.mp4')}"></video>
      <p class="rlh"><b>${e}</b> ${st(k)}</p>
      <div class="bts"><button class="${ye ? '' : 'p'}" id="rYT">${ye ? `Enviado a YouTube el ${ye.split('-').reverse().join('/')}. Abrirlo` : 'Me gusta, publicar en YouTube'}</button></div>
      <div class="bts"><button class="ok" id="rOk">Me gusta, pero aún no</button><button id="rCam">Quiero cambiar algo</button></div>
      <div><h3>Así saldrá en YouTube</h3><p class="txt yt"><b>${esc(y.titulo)}</b>\n${esc(y.descripcion)}\n<small>Etiquetas: ${esc(y.etiquetas.join(', '))}</small></p></div>
      <div><h3>Texto para TikTok</h3><p class="txt">${esc(texto(r, i))}</p></div>
      <div class="bts"><button id="rCop">Copiar el texto</button><button class="${ok ? 'p' : ''}" id="rCom">Compartir en TikTok</button></div>
      <p class="rls1">Se abre en el navegador, prepara el vídeo y te deja elegir TikTok, YouTube o Instagram. El texto se copia solo: en TikTok, mantén pulsado y pega.</p>
      <div class="bts"><button id="rSub">${e === 'Publicado' ? 'Quitar de publicados' : 'Ya lo he publicado'}</button></div></div>`, (otra) => { if (!otra && enReels()) pagina(); });
    document.querySelectorAll('[data-idi]').forEach((b) => { b.onclick = () => { idi = b.dataset.idi; guarda('reelIdi', idi); sfx.tap(); ficha(id); }; });
    // GitHub no dice que el archivo es un vídeo: si el móvil no lo quiere abrir así, se baja entero y se le dice
    const v = document.querySelector('.rl video'); v.onerror = async () => { v.onerror = null; try { v.src = URL.createObjectURL(new Blob([await (await fetch(v.src)).blob()], { type: 'video/mp4' })); } catch { di('No se ha podido cargar el vídeo'); } };
    const c = TODO.get(k);
    $('rOk').onclick = () => { const n = notas()[k]; anota(k, { nm: c.nm, sec: c.sec, e: 'ok', ...(n?.c && Object.keys(n.c).length ? { c: n.c, de: n.de } : {}) }); sfx.good(); di('Listo para subir'); ficha(id); };
    // Publicar: se abre en el navegador (Google no deja entrar desde dentro de una app) y allí se sube solo. Los datos van tras la almohadilla, que no sale del móvil
    $('rYT').onclick = () => { document.querySelector('.rl video').pause(); if (!ye) { $('rOk').onclick(); guarda('reelsYT', { ...enviados(), [k]: new Date().toISOString().slice(0, 10) }); ficha(id); } location.href = `${PASA}youtube.html#${new URLSearchParams({ r: `${r.id}-${i}`, v: r[i].v, k: llave(), ...cambiosYT(r, i) })}`; };
    $('rCam').onclick = () => { document.querySelector('.rl video').pause(); opina(k, () => ficha(id)); };
    $('rCop').onclick = async () => { di(await copia(texto(r, i)) ? 'Texto copiado' : 'No se ha podido copiar'); };
    $('rCom').onclick = async () => { document.querySelector('.rl video').pause(); sfx.tap(); const a = notas()[k]?.c?.[TXT]; copia(texto(r, i)); location.href = `${PASA}?r=${r.id}-${i}${a ? '&t=' + encodeURIComponent(a) : ''}`; };
    $('rSub').onclick = () => { const s = subidos(); if (s[k]) delete s[k]; else s[k] = new Date().toISOString().slice(0, 10); guarda('reelsSubidos', s); sfx.good(); ficha(id); };
  }
  registra(); carga();
  return { pagina: () => { pagina(); carga(); }, publicados: () => [...TODO.values()].filter((c) => subidos()[c.k]).map((c) => c.nm) };
}
