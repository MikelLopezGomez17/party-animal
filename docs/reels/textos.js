// Los textos de YouTube de un reel. Los usan el Taller (para enseñarlos) y youtube.html (para publicarlos).
// Lo normal es que vengan hechos en reels.json: "es": { …, "yt": { "titulo", "descripcion", "etiquetas": [], "comentario" } }.
// Si un reel no los trae, se sacan de su texto de TikTok.
const FIN = {
  es: 'CoCo Party: el juego de fiesta donde tu móvil es el mando.\nLlega a mediados de enero. Suscríbete para no perdértelo.',
  en: 'CoCo Party: the party game where your phone is the controller.\nComing mid-January. Subscribe so you don’t miss it.',
};
// La lista de reproducción de cada idioma. Si no existe en el canal, se crea.
export const LISTA = { es: 'CoCo Party en español', en: 'CoCo Party in English' };
const COMUNES = { es: ['coco party', 'juego de fiesta', 'juegos con amigos', 'minijuegos'], en: ['coco party', 'party game', 'games with friends', 'minigames'] };
const limpia = (t) => String(t || '').replace(/[<>]/g, '').trim();   // YouTube no deja < ni > en los textos
const corta = (t, n) => { const l = [...t]; return l.length > n ? l.slice(0, n - 1).join('').trim() + '…' : t; };

export function textosYT(d, i, cambios = {}) {
  const y = d.yt || {}, al = [...String(d.texto || '').matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1]);
  const frase = limpia(String(d.texto || '').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' '));
  const lista = cambios.etiquetas != null ? String(cambios.etiquetas).split(',') : y.etiquetas || [...COMUNES[i], ...al.filter((x) => x !== 'cocoparty')];
  const etiquetas = []; let n = 0;   // caben 500 caracteres; las que llevan espacios cuentan dos más
  for (const e of new Set(lista.map((x) => limpia(x).replace(/^#/, '')).filter(Boolean))) { const m = e.length + (e.includes(' ') ? 2 : 0) + 1; if (n + m > 480) break; n += m; etiquetas.push(e); }
  return {
    titulo: corta(limpia(cambios.titulo ?? y.titulo ?? frase), 100),
    descripcion: limpia(cambios.descripcion ?? y.descripcion ?? `${FIN[i]}\n\n${al.slice(0, 2).map((x) => '#' + x).join(' ')}`).slice(0, 4500),
    etiquetas, comentario: limpia(cambios.comentario ?? y.comentario),
  };
}
