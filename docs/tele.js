// El juego en la tele: todo lo de la pantalla que aloja se maneja con el mando (flechas, OK y Atrás) o con el puntero.
// Un recuadro marca el botón en el que estás; las flechas lo llevan al más cercano en esa dirección y OK lo pulsa.
// Vale igual para un teclado. En los móviles que hacen de mando no hace nada, porque no tienen flechas.
import { tecla } from './teclas.js';
export const esTele = self.PA_AP === 'tele';   // (escala.js: por el nombre del navegador o con ?tele)
const FLECHA = { ArrowLeft: 'i', ArrowRight: 'd', ArrowUp: 'a', ArrowDown: 'b', Left: 'i', Right: 'd', Up: 'a', Down: 'b', 37: 'i', 39: 'd', 38: 'a', 40: 'b' };
// Atrás es 10009 en Samsung, 461 en LG y «GoBack/BrowserBack» en otras. Las de reproducir/pausar sirven para la pausa
const ATRAS = new Set(['Escape', 'GoBack', 'BrowserBack', 'XF86Back', 10009, 461, 27, 166]), PAUSA = new Set(['MediaPlayPause', 'MediaPause', 'MediaPlay', 'Pause', 10252, 19, 415, 179]);
const PULSABLE = 'button,a[href],input,select,textarea,summary,[role="slider"],[role="button"]', ESCRIBE = 'input:not([type]),input[type="text"],input[type="email"],input[type="password"],input[type="search"],input[type="number"],input[type="tel"],textarea';
const CAPAS = '.over,.modal,#pact';
const CSS_T = `
#tfoc{position:fixed;left:0;top:0;z-index:999;pointer-events:none;border:5px solid #ffd23f;box-shadow:0 0 0 3px #1d1b3a,inset 0 0 0 3px #1d1b3a,0 0 26px 6px rgba(255,210,63,.75);opacity:0;transition:left .13s ease-out,top .13s ease-out,width .13s ease-out,height .13s ease-out,opacity .15s;box-sizing:border-box}
#tfoc.on{opacity:1;animation:tfo 1.1s ease-in-out infinite}#tfoc.ed{border-color:#2fcf76}#tfoc.ok{animation:tfk .18s ease-out}
@keyframes tfo{50%{box-shadow:0 0 0 3px #1d1b3a,inset 0 0 0 3px #1d1b3a,0 0 34px 13px rgba(255,210,63,.55)}}@keyframes tfk{40%{transform:scale(.94)}}
#tayu{position:fixed;left:50%;bottom:2.2vh;z-index:998;transform:translateX(-50%);display:none;gap:1.2em;align-items:center;padding:.4em 1em;border:3px solid #1d1b3a;border-radius:999px;background:#fff;color:#1d1b3a;font:800 clamp(13px,1.15vw - 2px,24px)/1.3 Nunito,sans-serif;white-space:nowrap;pointer-events:none}
#tayu.on{display:flex}#tayu span{display:flex;gap:.4em;align-items:center}#tayu b{font:400 1em/1.5 "Lilita One",sans-serif;background:#1d1b3a;color:#fff;border-radius:.5em;padding:0 .5em}#tayu svg{width:1.4em;height:1.4em}
body.entele{cursor:default}body.entele button:hover,body.entele a[href]:hover{filter:brightness(1.07)}
@media (min-width:1500px) and (min-height:800px){body.entele #home .card,body.entele #train .trbox,body.entele .over>.panel,body.entele .modal>.panel{zoom:1.35}body.entele #hTop{zoom:1.35}body.entele #setup .lobL{zoom:1.25;min-width:350px}body.entele .lobcode.qr #lobqr{width:clamp(130px,calc(80vh - 612px),300px)}body.entele #lobtags .ptag>*{zoom:1.3}body.entele #gcorner,body.entele #rside{zoom:1.15}}
`;
let cur = null, capa = null, rect = null, visto = false, edita = false, pulsa = 0, marca = null, ayuda = null, guardado = false, ultAtras = 0, H = {}, sonó = 0, tick = 0, auto = false;
const memo = new WeakMap(), $ = (id) => document.getElementById(id);
const hayCaja = (e) => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 ? r : null; };
const seVe = (e) => { if (!e.isConnected || e.disabled || e.type === 'hidden' || e.type === 'file' || !hayCaja(e)) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.pointerEvents !== 'none' && Number(s.opacity) > 0.05; };
const pulsables = (raiz) => [...raiz.querySelectorAll(PULSABLE)].filter((e) => seVe(e) && !e.parentElement.closest('button,[role="slider"]'));
// La ventana de más arriba que tenga algo que pulsar (las cinemáticas no tienen botones y no cuentan)
function dondeEstoy() {
  let m = null, mz = -1; for (const o of document.querySelectorAll(CAPAS)) { if (!hayCaja(o)) continue; const s = getComputedStyle(o); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.3) continue; const z = Number(s.zIndex) || 0; if (z >= mz && pulsables(o).length) { m = o; mz = z; } }
  return m || document.body;
}
// Fuera de las ventanas solo vale lo que no está tapado por otra cosa
function lista(c) {
  const l = pulsables(c); if (c !== document.body) return l;
  return l.filter((e) => { if (e.closest(CAPAS)) return false; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return !!rollo(e); const q = document.elementFromPoint(x, y); return !q || e.contains(q) || q.contains(e); });
}
function rollo(e, dir) { for (let p = e?.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p), v = dir === 'i' || dir === 'd'; if (/auto|scroll/.test(v ? s.overflowX : s.overflowY) && (v ? p.scrollWidth - p.clientWidth : p.scrollHeight - p.clientHeight) > 4) return p; } return null; }
const cierre = (c) => c.querySelector('[data-atras]') || pulsables(c).find((b) => /X$|^bQuitNo$|^bResume$|^csalno$|^donden$/.test(b.id) || /^\s*(←|✕|×)?\s*(cerrar|volver|cancelar|no|ahora no|atrás|seguir jugando|entendido|seguir)\s*$/i.test(b.textContent) || /^(cerrar|volver)/i.test(b.getAttribute('aria-label') || ''));
function primero(c, l) {
  const m = memo.get(c); if (m && l.includes(m)) return m;
  if (c.id === 'quit') return $('bQuitNo'); if (c.id === 'echar') return $('echNo');
  const X = c === document.body ? null : cierre(c), b = l.filter((e) => e !== X);
  if (esTele && $('train')?.classList.contains('on')) { const y = l.find((e) => e.matches('.yellow')); if (y) return y; }   // en la tele, el mando es el móvil
  return l.find((e) => e.matches('.pink')) || b.find((e) => e.matches('.green,.yellow')) || b.find((e) => e.id === 'bGopt') || b[0] || l[0] || null;
}
function pinta() {
  if (!marca) return; const on = visto && cur && seVe(cur); marca.classList.toggle('on', !!on); marca.classList.toggle('ed', edita); if (!on) return;
  const r = rect = cur.getBoundingClientRect(), m = 7 * (self.PAz?.g || 1), R = (parseFloat(getComputedStyle(cur).borderTopLeftRadius) || 10) + m; Object.assign(marca.style, { left: `${r.left - m}px`, top: `${r.top - m}px`, width: `${r.width + 2 * m}px`, height: `${r.height + 2 * m}px`, borderRadius: `${Math.min(R, r.height / 2 + m)}px` });
}
function pon(e, c = capa, solo = false) {   // solo = lo he elegido yo, no el jugador
  auto = solo;
  if (cur !== e) { edita = false; const a = document.activeElement; if (a && a !== document.body && a !== e) a.blur(); }
  cur = e; if (!e) return pinta(); if (!solo) memo.set(c || document.body, e);
  const p = rollo(e); if (p) { const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(), m = Math.min(70, q.height * 0.15); if (r.top < q.top + m) p.scrollBy({ top: r.top - q.top - m }); else if (r.bottom > q.bottom - m) p.scrollBy({ top: Math.min(r.bottom - q.bottom + m, r.top - q.top - m) }); }
  const px = rollo(e, 'd'); if (px) { const r = e.getBoundingClientRect(), q = px.getBoundingClientRect(); if (r.left < q.left + 20) px.scrollBy({ left: r.left - q.left - 40 }); else if (r.right > q.right - 20) px.scrollBy({ left: r.right - q.right + 40 }); }
  pinta();
}
// Se mira cada poco si la ventana ha cambiado o si el botón ya no está (se vuelve a pintar todo a menudo)
function repasa() {
  const c = dondeEstoy(); let nuevo = c !== capa; if (nuevo) { capa = c; edita = false; }
  if (!auto && !nuevo && cur && seVe(cur) && c.contains(cur)) return pinta();
  const l = lista(c); let e = null;
  if (auto && !nuevo) { e = primero(c, l); return e === cur ? pinta() : pon(e, c, true); }   // mientras no se mueva nadie, el botón principal
  if (cur && !nuevo) {   // el mismo botón, vuelto a pintar: por su nombre, por sus datos o el que esté en su sitio
    e = (cur.id && $(cur.id)) || null; if (e && !l.includes(e)) e = null;
    if (!e) { const d = JSON.stringify(cur.dataset || {}); if (d !== '{}') e = l.find((x) => x.tagName === cur.tagName && JSON.stringify(x.dataset) === d) || null; }
    if (!e && rect) { const X = rect.left + rect.width / 2, Y = rect.top + rect.height / 2; let m = 160; for (const x of l) { const r = x.getBoundingClientRect(), k = Math.hypot(r.left + r.width / 2 - X, r.top + r.height / 2 - Y); if (k < m) { m = k; e = x; } } }
  }
  pon(e || primero(c, l), c, !e);
}
function mueve(dir) {
  repasa(); if (!cur) return; const l = lista(capa).filter((e) => e !== cur), a = cur.getBoundingClientRect(), hor = dir === 'i' || dir === 'd', s = dir === 'd' || dir === 'b' ? 1 : -1; let m = null, mk = 1e9;
  for (const e of l) {
    const r = e.getBoundingClientRect(), ca = hor ? (a.left + a.right) / 2 : (a.top + a.bottom) / 2, cb = hor ? (r.left + r.right) / 2 : (r.top + r.bottom) / 2, da = hor ? (s > 0 ? r.left - a.right : a.left - r.right) : (s > 0 ? r.top - a.bottom : a.top - r.bottom);
    if ((cb - ca) * s < 4 || da < -Math.min(hor ? a.width : a.height, hor ? r.width : r.height) * 0.45) continue;
    const l0 = hor ? a.top : a.left, l1 = hor ? a.bottom : a.right, m0 = hor ? r.top : r.left, m1 = hor ? r.bottom : r.right, sep = Math.max(0, m0 - l1, l0 - m1), cen = Math.abs((m0 + m1) / 2 - (l0 + l1) / 2);
    if (hor && sep > 0 && sep > Math.max(0, da) * 1.2 + 30) continue;   // de lado no se salta a otra fila
    const k = Math.max(0, da) + sep * 2.6 + cen * 0.22; if (k < mk) { mk = k; m = e; }
  }
  const p = rollo(cur, dir) || (capa !== document.body && [...capa.querySelectorAll('*')].find((q) => rollo({ parentElement: q }, dir) === q));
  if (p) {   // si hay mucho texto por medio, primero se pasa el texto
    const q = p.getBoundingClientRect(), f = hor ? 'left' : 'top', tam = hor ? q.width : q.height, d0 = m && p.contains(m) ? (hor ? (s > 0 ? m.getBoundingClientRect().left - q.right : q.left - m.getBoundingClientRect().right) : (s > 0 ? m.getBoundingClientRect().top - q.bottom : q.top - m.getBoundingClientRect().bottom)) : 1e9;
    const queda = hor ? (s > 0 ? p.scrollWidth - p.clientWidth - p.scrollLeft : p.scrollLeft) : (s > 0 ? p.scrollHeight - p.clientHeight - p.scrollTop : p.scrollTop);
    if (queda > 4 && d0 > tam * 0.35) { p.scrollBy({ [f]: s * Math.min(tam * 0.6, queda) }); H.tap?.(); pinta(); return; }
  }
  if (m) { pon(m); H.tap?.(); }
}
function desliza(e, s) { const lo = Number(e.min) || 0, hi = e.max === '' ? 100 : Number(e.max), st = Number(e.step) || 1, k = Math.max(st, (hi - lo) / 20); e.value = String(Math.min(hi, Math.max(lo, Number(e.value) + s * k))); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
function ok() {
  repasa(); const e = cur; if (!e) return; memo.set(capa, e); marca.classList.remove('ok'); void marca.offsetWidth; marca.classList.add('ok'); setTimeout(() => marca.classList.remove('ok'), 200);
  if (e.matches(ESCRIBE)) { e.focus(); return; }
  if (e.matches('[role="slider"]')) { edita = !edita; if (edita) e.focus({ preventScroll: true }); else e.blur(); pinta(); return; }
  if (e.matches('input[type="range"]')) return;
  if (esTele && !document.fullscreenElement && !guardado) pantallaEntera();
  e.click(); setTimeout(repasa, 60); setTimeout(repasa, 350);
}
function pantallaEntera() { guardado = true; try { document.documentElement.requestFullscreen?.()?.catch(() => {}); } catch { /* no se deja */ } }
/** Atrás: cierra la ventana de arriba, vuelve a la pantalla de antes o pone la pausa. false si ya no hay a dónde volver. */
function atras() {
  if (edita) { edita = false; cur?.blur(); pinta(); return true; }
  const c = dondeEstoy(); if (c !== document.body) { const b = cierre(c); if (b) b.click(); return true; }
  if ($('game')?.classList.contains('on')) { const b = $('mpau') && !$('mpau').hidden ? $('mpau') : $('bPause'); b?.click(); return true; }
  if ($('setup')?.classList.contains('on')) { $('bBack').click(); return true; }
  if ($('home')?.classList.contains('on')) { for (const [c, x] of [['mcrea', 'mcX'], ['mjug', 'mjX']]) if ($(c) && !$(c).hidden) { $(x).click(); return true; } if (!$('hplay').hidden) { $('bPlayX').click(); return true; } return false; }
  const b = pulsables(document.querySelector('.screen.on') || document.body).find((x) => /^\s*(←\s*)?(volver|salir|pausa)/i.test(x.textContent)); if (b) { b.click(); return true; } return false;
}
const despierta = () => { visto = true; document.body.classList.add('confle'); clearTimeout(tick); const ve = () => { if (!visto) return; repasa(); tick = setTimeout(ve, 220); }; ve(); };
const duerme = () => { visto = false; document.body.classList.remove('confle'); clearTimeout(tick); if (edita) { edita = false; } marca?.classList.remove('on'); };
// En la partida el recuadro no se queda puesto: se va solo a los 4 segundos sin tocar nada
let siesta = 0; const enJuego = () => $('game')?.classList.contains('on') && dondeEstoy() === document.body;
const luegoDuerme = () => { clearTimeout(siesta); siesta = setTimeout(() => { if (visto && enJuego()) duerme(); }, 4000); };
// Las teles LG no mandan la tecla Atrás: retroceden en el historial. Se deja una entrada de guardia y se usa como Atrás
let guardia = false; const vigila = () => { if (!esTele || guardia) return; guardia = true; try { history.pushState({ cc: 1 }, ''); } catch { guardia = false; } };
function llega(e) {
  if (!e.defaultPrevented && tecla(e)) { e.preventDefault(); e.stopPropagation(); if (visto) duerme(); return; }   // jugando en un ordenador: es para el mando
  if (e.defaultPrevented || document.body.classList.contains('sinfle')) return; const k = e.key, n = e.keyCode, dir = FLECHA[k] || FLECHA[n], a = document.activeElement, esc = a && a.matches?.(ESCRIBE);
  if ($('ctrl')?.classList.contains('on') && !esTele) return;   // un móvil con teclado sigue a lo suyo
  if (ATRAS.has(k) || ATRAS.has(n)) { e.preventDefault(); e.stopPropagation(); if (esc) { a.blur(); return; } const t = Date.now(); if (t - ultAtras < 400) return; ultAtras = t; if (!atras() && esTele && guardia) { guardia = false; history.go(-2); } despierta(); luegoDuerme(); return; }
  if (PAUSA.has(k) || PAUSA.has(n)) { if ($('game')?.classList.contains('on')) { e.preventDefault(); if ($('pausa').classList.contains('on')) $('bResume').click(); else if (dondeEstoy() === document.body) { atras(); setTimeout(despierta, 60); } } return; }
  const ent = k === 'Enter' || n === 13; if (!dir && !ent) return;
  if (esc && !(dir === 'a' || dir === 'b')) return;   // escribiendo: las teclas son del texto
  if (dir && !visto && a && a !== document.body && a !== cur && a.matches('[role="slider"],input,select')) return;   // teclado de ordenador, con el foco puesto a mano
  if (edita && dir) return;   // la paleta de color se mueve con sus flechas
  vigila(); e.preventDefault(); e.stopPropagation(); luegoDuerme();
  if (!visto) { const j = enJuego(); despierta(); if (ent && !j && cur) { ok(); } return; }
  if (ent) { if (!e.repeat) ok(); return; }
  const t = performance.now(); if (e.repeat && t - pulsa < 130) return; pulsa = t; if (esc) a.blur();
  if (cur?.matches?.('input[type="range"]') && (dir === 'i' || dir === 'd')) { desliza(cur, dir === 'd' ? 1 : -1); return; }
  mueve(dir);
}
/** Para las pruebas: en qué botón está el recuadro y llevarlo a otro. */
export const actual = () => (visto ? cur : null), lleva = (e) => { despierta(); pon(e); };
/** g.sfx = sonidos del juego. */
export function monta(g) {
  H = { tap: () => { const t = performance.now(); if (t - sonó > 70) { sonó = t; g.sfx.tap(); } } };
  const st = document.createElement('style'); st.textContent = (self.PAz || String)(CSS_T); document.head.appendChild(st);
  marca = document.createElement('i'); marca.id = 'tfoc'; marca.setAttribute('aria-hidden', 'true'); document.body.appendChild(marca);
  addEventListener('keydown', llega, true);
  // Con el puntero (o el ratón) se quita el recuadro: se pulsa lo que se señala
  let mx = 0, my = 0; addEventListener('mousemove', (e) => { if (Math.abs(e.screenX - mx) + Math.abs(e.screenY - my) > 6) { if (mx && visto) duerme(); mx = e.screenX; my = e.screenY; } }, { passive: true }); addEventListener('pointerdown', () => { vigila(); if (visto) duerme(); }, { passive: true, capture: true });
  if (!esTele) return;
  document.body.classList.add('entele');
  // Teles: gráficos un punto por debajo hasta saber cómo va esta
  try { if (localStorage.getItem('pa.glvl') === null) localStorage.setItem('pa.glvl', '1'); } catch { /* */ }
  addEventListener('popstate', () => { guardia = false; const t = Date.now(); if (t - ultAtras < 400) { vigila(); return; } ultAtras = t; if (atras()) vigila(); else history.back(); });
  ayuda = document.createElement('div'); ayuda.id = 'tayu'; ayuda.innerHTML = '<span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.6 4.6H8.4zM12 22l-3.6-4.6h7.2zM2 12l4.6-3.6v7.2zM22 12l-4.6 3.6V8.4z"/></svg>Moverte</span><span><b>OK</b>Elegir</span><span><b>Atrás</b>Volver</span>'; document.body.appendChild(ayuda);
  const pinta2 = () => ayuda.classList.toggle('on', !!($('home')?.classList.contains('on') || $('setup')?.classList.contains('on')) && !document.body.classList.contains('entre') && dondeEstoy() === document.body); pinta2(); setInterval(pinta2, 600);
  setTimeout(despierta, 600);
}
