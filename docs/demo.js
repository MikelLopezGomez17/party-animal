// La explicación de los minijuegos: el propio minijuego jugándose en una ventana, con los jugadores de la partida (los mueven los bots), y al
// lado un móvil con el mando de verdad y unos dedos que tocan lo mismo que hace su personaje. No es un vídeo grabado: no pesa nada, sale en
// cualquier idioma y siempre enseña el juego tal como está. En los de uno contra los demás hay dos partes: primero juega quien va solo y luego los otros.
// Cada minijuego cuenta lo que hacen sus bots con info.dedo (joy, toca, pon, arrastra y apunta); fuera de aquí no existe y no pasa nada.
import { playMinigame, mandoDemo, carga } from './minigames.js';
import { MARCO, CLOCK, LAG, esc } from './mgkit.js';
import { guiaPasos, DEDO, mayus } from './guiamg.js';
import { flojo, callado } from './sfx.js';
import { performance, adelanta, marca, barre, para, sigue, desfase } from './reloj.js';

const JUEGA = /^(go|run|play|race|rap|in|pick|music|elige)$/;   // fases en las que ya se está jugando: hasta ahí se pasa a toda prisa, detrás de la foto
const CSS = `
#mgi.vid{background:#2a2160;padding:8px}
#mgi.vid .wrap{width:100%;height:100%;max-width:none;max-height:100%;overflow:hidden;display:grid;grid-template:"nm vs" auto "vr vr" auto "gu gu" minmax(0,1fr)/auto minmax(0,1fr);justify-items:stretch;align-items:center;gap:8px 18px;padding:10px 16px 12px}
#mgi.vid #mgname{grid-area:nm;order:0;text-align:left;font-size:clamp(20px,5vmin - 2px,50px)}
#mgi.vid .vs{grid-area:vs;width:auto;justify-content:flex-end;flex-wrap:wrap}
#mgi.vid .vrb{grid-area:vr;justify-self:center}
#mgi.vid #mggu{grid-area:gu;height:100%;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto;gap:9px}
.dm{position:relative;min-height:0;height:100%;display:flex;align-items:center;justify-content:center;gap:14px;pointer-events:none}
.dmv{position:relative;flex:none;border:4px solid #1d1b3a;border-radius:20px;overflow:hidden;background:#1d1b3a;box-shadow:0 5px 0 #1d1b3a;isolation:isolate}
.dmx,.dmf{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden}
.dmx .mgx,body.aqui .dmx .mgx:not(.esp){left:0!important;top:0!important;right:0!important;bottom:0!important}
.dmi{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:20;transition:opacity .35s}.dmv.va .dmi{opacity:0}
.dme{position:absolute;left:10px;bottom:10px;z-index:21;padding:3px 12px 4px;border:3px solid #1d1b3a;border-radius:12px;background:#ffd23f;color:#1d1b3a;font:400 clamp(12px,2.1vmin,22px) "Lilita One",sans-serif;box-shadow:0 3px 0 #1d1b3a}
.dm[data-j=karts] .dme{left:50%;top:10px;bottom:auto;transform:translateX(-50%)}
.dmm{flex:none;display:grid;justify-items:center;gap:6px}
.dmn{display:flex;align-items:center;justify-content:center;gap:7px;max-width:100%;font:400 clamp(12px,2.2vmin - 1px,22px)/1.1 "Lilita One",sans-serif;color:#1d1b3a;white-space:nowrap}
.dmn em{font-style:normal;color:#fff;background:#2f9bff;border:3px solid #1d1b3a;border-radius:10px;padding:1px 9px 2px}.dmn em.m{background:#ff4d6d}
.dmn i{flex:none;width:.8em;height:.8em;border-radius:50%;border:2.500px solid #1d1b3a}
.dmc{position:relative;border:6px solid #1d1b3a;border-radius:24px;overflow:hidden;background:#1d1b3a;box-shadow:0 5px 0 rgba(29,27,58,.35),0 0 0 3px var(--dc,#ffd23f)}
.dmf #cmg{left:0!important;top:0!important;right:0!important;bottom:0!important;width:100%!important;height:100%!important;border:0!important}
.dmf #cmrot,.dmf #cmside,.dmf #cmsal,.dmf .pingv{display:none!important}
.dmd{position:absolute;left:0;top:0;width:0;height:0;z-index:70;transition:transform .07s linear,opacity .25s;opacity:0}.dmd.v{opacity:1}.dmd.q{opacity:.55}
.dmd svg{position:absolute;left:-26px;top:-6px;width:84px;height:84px;overflow:visible;filter:drop-shadow(0 4px 0 rgba(29,27,58,.35));transition:transform .08s;transform-origin:26px 6px}
.dmd.iz svg{transform:scaleX(-1)}.dmd.ab svg{transform:scale(.86)}.dmd.iz.ab svg{transform:scale(-.86,.86)}
.dmd::before{content:"";position:absolute;left:-24px;top:-24px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #fff;transform:scale(0);transition:transform .1s}.dmd.ab::before{transform:scale(1)}
.dmb{display:flex;align-items:center;gap:14px;min-width:0}
.dmt{flex:1;min-width:0;display:flex;align-items:center;gap:12px;margin:0;text-align:left;font:800 clamp(13px,2.9vmin - 2px,34px)/1.2 Nunito,sans-serif;text-wrap:balance}
.dmt svg{flex:none;width:clamp(76px,14vmin,150px);height:auto;border:3px solid #1d1b3a;border-radius:12px;background:#fff6df}.dmt svg text{font-family:"Lilita One",sans-serif}
.dmm .dmt{flex:none;flex-direction:column;text-align:center;gap:8px;padding-top:4px}.dmm .dmt svg{width:clamp(110px,24vmin,250px)}.dmm .dmt span{min-height:3.7em;display:grid;place-items:center}
.dmx .mgx .help{display:none!important}
.dmt.pop{animation:dmt .34s cubic-bezier(.3,1.4,.5,1)}@keyframes dmt{0%{opacity:0;transform:translateY(12px)}100%{opacity:1;transform:none}}
.dmb .gmb{flex:0 0 clamp(190px,30%,420px);width:auto}.dm.fb+.dmb .gmb{flex:1 1 auto}
@media (orientation:portrait){
  #mgi.vid .wrap{grid-template:"nm" auto "vs" auto "vr" auto "gu" minmax(0,1fr)/minmax(0,1fr);padding:10px 12px 12px}#mgi.vid #mgname{text-align:center}#mgi.vid .vs{justify-content:center}
  .dm{flex-direction:column;gap:10px}.dmb{flex-direction:column;align-items:stretch;gap:8px}.dmb .gmb{flex:none;width:100%}
}
@media (max-height:480px){
  #mgi.vid{padding:4px}#mgi.vid .wrap{padding:6px 10px 8px;gap:5px 12px;border-radius:16px}#mgi.vid #mgname{font-size:18px}#mgi.vid #mggu{gap:6px}#mgi.vid .vrb{padding:1px 12px 2px}#mgi.vid .vrb span{display:none}
  .dmm .dmt{gap:3px;padding-top:0}.dmm .dmt svg{width:clamp(70px,24vmin,96px)}.dmm .dmt span{min-height:2.5em}
  .dm{gap:10px}.dmv{border-width:3px;border-radius:14px}.dmt{font-size:12px;gap:8px}.dmt svg{width:58px;border-width:2px;border-radius:8px}.dmb{gap:10px}.dmc{border-width:4px;border-radius:16px}.dmn{font-size:11px}.dmn em{border-width:2px;padding:0 7px}
}`;
let AHORA = null;
/** La explicación en marcha, si la hay (y no se ha quitado ya). */
export const hayDemo = () => !!AHORA;
export const paraDemo = () => { AHORA?.fin(); };
export const pausaDemo = (on) => { AHORA?.pausa(on); };

// caja: dónde se monta · barra: la barra del tiempo con «Saltar» · g: la ficha del minijuego · mg: qué se juega y quién contra quién · pl: los jugadores
// dura: los ms que hay hasta que empiece el minijuego de verdad · monta(): va a empezar a dibujar (el tablero ya puede dormirse) · roto(): no se ha podido (se quedan los dibujos de siempre)
export function explica({ caja, barra, g, mg, pl, dura, monta, roto }) {
  paraDemo();
  if (mg.sec) { const l = pl.map((p) => p.id); mg = { ...mg, tm: [[l[0]], l.slice(1)] }; }   // papel secreto: en el ejemplo el topo es siempre la primera persona, sea quien sea el de verdad
  if (!document.getElementById('dmcss')) { const s = document.createElement('style'); s.id = 'dmcss'; s.textContent = (self.PAz || String)(CSS); document.head.append(s); }
  let t00 = window.performance.now();
  const W = window, M0 = marca(), antes = { off: CLOCK.off, rtt: LAG.rtt }, h = g.pose === 'h', FW = h ? 720 : 380, FH = h ? 338 : 740;
  const P = (id) => pl.find((p) => p.id === id) || pl[0], humano = (ids) => ids.find((id) => !P(id).bot) || ids[0], uno = mg.mode === '1vN' && !!g.ro;
  const deJuego = (id) => { const f = MG?.figura(id); return !f || f.alive !== false; };
  const partes = (uno ? [[mg.tm[0][0], 0], [humano(mg.tm[1]), 1]] : [[humano(mg.tm.flat())]]).map(([yo, rol]) => ({ yo, rol, otros: rol === 0 ? [yo] : rol ? mg.tm[1] : mg.tm.flat(), pasos: guiaPasos(g, rol, mg.vr) }));
  const S = { ph: 'mg', pl: pl.map((p) => ({ ...p, bot: true, hum: !p.bot })), mg: { ...mg, prac: false, gu: 0 } };
  let muerto = false, MG = null, lv = null, V0 = 0, R = 1, parte = -1, paso = -1, K = 1, yo = '', ojo = 0, caido = 0, off0 = null, pz = 0;
  caja.innerHTML = `<div class="dm" data-j="${esc(g.id)}"><div class="dmv"><div class="dmx"></div><img class="dmi" src="./img/mini/${esc(g.id)}.png" alt=""><span class="dme">Así se juega</span></div><div class="dmm"><div class="dmn"></div><div class="dmc"><div class="dmf"><div class="dmg"></div><div class="dmd iz">${DEDO}</div><div class="dmd">${DEDO}</div></div></div></div></div><div class="dmb"><p class="dmt"></p>${barra}</div>`;
  const q = (s) => caja.querySelector(s), dm = q('.dm'), dmv = q('.dmv'), dmx = q('.dmx'), dmm = q('.dmm'), dmb = q('.dmb'), dmc = q('.dmc'), dmf = q('.dmf'), dmg = q('.dmg'), nom = q('.dmn'), txt = q('.dmt');
  // Tamaños: el juego y el mando se dibujan a su tamaño natural y se encogen enteros, así que se ven exactamente como luego
  const mide = () => {
    const w = dm.clientWidth, a = dm.clientHeight; if (!w || !a) return;
    const tumba = w > a * 1.05, cab = nom.offsetHeight + 8, bo = dmc.offsetWidth - dmc.clientWidth, bv = dmv.offsetWidth - dmv.clientWidth; let fw, vw, vh; dm.classList.toggle('fb', !!(tumba && h)); if (txt.parentElement !== (tumba && h ? dmm : dmb)) { if (tumba && h) dmm.append(txt); else dmb.prepend(txt); return mide(); }
    if (tumba) { fw = Math.min(w * (h ? 0.4 : 0.32), ((a - cab - bo) * FW) / FH); vw = w - fw - 14 - bo; vh = Math.min(a - 5, vw / 1.16); vw = Math.min(vw, vh * 1.9); } else {
      const q = a - cab - 16 - bo; vw = w; fw = w - bo; vh = h ? Math.max(Math.min(w * 0.95, q - (fw * FH) / FW), a * 0.4) : Math.min(w * 0.8, a * 0.48); fw = Math.min(fw, ((q - vh) * FW) / FH);   // de pie: el juego, todo lo alto que deje el mando
    }
    dmv.style.width = `${vw}px`; dmv.style.height = `${vh}px`; const iw = vw - bv, ih = vh - bv, k = iw / innerWidth; MARCO.k = k;
    dmx.style.width = `${innerWidth}px`; dmx.style.height = `${ih / k}px`; dmx.style.transform = `scale(${k})`;
    K = (fw + 1.5) / FW; dmm.style.width = tumba && h ? `${fw + bo}px` : ''; dmc.style.width = `${fw + bo}px`; dmc.style.height = `${(fw * FH) / FW + bo}px`; dmf.style.width = `${FW}px`; dmf.style.height = `${FH}px`; dmf.style.transform = `scale(${K})`; dmg.style.cssText = `position:absolute;left:0;top:0;width:${FW}px;height:${FH}px;transform:translateZ(0)`;
  };
  // ---------- Los dedos: tocan de verdad el mando dibujado (el izquierdo lleva la palanca y el derecho, lo demás) ----------
  const [eL, eR] = caja.querySelectorAll('.dmd'), L = { el: eL, id: 71, on: null }, D = { el: eR, id: 72, on: null }, J = { x: 0, y: 0, sx: 0, sy: 0, q: 0 };
  const busca = (s) => (typeof s === 'string' ? dmg.querySelector(s) : s);
  const lleva = (d, x, y) => { const r = dmf.getBoundingClientRect(); d.el.style.transform = `translate(${((x - r.left) / K).toFixed(1)}px,${((y - r.top) / K).toFixed(1)}px)`; d.el.classList.add('v'); d.el.classList.remove('q'); d.t = performance.now(); };
  const manda = (el, tipo, x, y, id) => { try { callado(() => el.dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: tipo === 'pointerup' ? 0 : 1 }))); } catch (e) { console.warn(e); } };
  const sitio = (el, u = 0.5, v = 0.5) => { const r = el.getBoundingClientRect(); return [r.left + r.width * u, r.top + r.height * v]; };
  const alza = (d) => { if (!d.on) return; const o = d.on; d.on = null; d.hasta = 0; d.tr = d.pt = null; d.fin = performance.now(); d.el.classList.remove('ab'); manda(o.el, 'pointerup', o.x, o.y, d.id); };
  const baja = (d, el, x, y, sel) => { alza(d); d.on = { el, x, y, sel }; lleva(d, x, y); d.el.classList.add('ab'); manda(el, 'pointerdown', x, y, d.id); };
  const mueve = (d, x, y) => { d.on.x = x; d.on.y = y; lleva(d, x, y); manda(d.on.el, 'pointermove', x, y, d.id); };
  const vale = (pid) => !muerto && V0 > 0 && pid === yo;
  const dedo = {
    /** La palanca o la cruceta: x a la derecha, y hacia abajo, de −1 a 1. */
    joy(pid, x, y) { if (vale(pid)) { J.x = Number(x) || 0; J.y = Number(y) || 0; } },
    /** Un toque en un botón (izq: con el dedo izquierdo). */
    toca(pid, sel, ms = 160, izq = false) { if (!vale(pid)) return; const el = busca(sel), d = izq ? L : D; if (!el) return; baja(d, el, ...sitio(el), sel); d.hasta = performance.now() + ms; },
    /** Un botón que se deja pulsado (on) o se suelta. */
    pon(pid, sel, on, izq = false) { if (!vale(pid)) return; const d = izq ? L : D; if (!on) { if (d.on?.sel === sel) alza(d); return; } if (d.on?.sel === sel) return; const el = busca(sel); if (el) baja(d, el, ...sitio(el), sel); },
    /** Arrastrar dentro de algo, de a hasta b (de 0 a 1), en ms. */
    arrastra(pid, sel, a, b, ms = 260) { if (!vale(pid)) return; const el = busca(sel); if (!el) return; baja(D, el, ...sitio(el, ...a), sel); D.tr = { el, a, b, t: performance.now(), ms }; },
    /** El dedo apoyado y moviéndose por algo (de 0 a 1). */
    apunta(pid, sel, u, v) { if (!vale(pid)) return; const el = busca(sel); if (!el) return; const p = sitio(el, u, v); if (D.on?.sel === sel) mueve(D, ...p); else baja(D, el, ...p, sel); },
    /** El dedo en un punto del juego (x, z) visto en el mapa del mando. */
    mapa(pid, sel, x, z, izq = false) { if (!vale(pid)) return; const el = busca(sel), d = izq ? L : D; if (!el?.donde) return; const p = sitio(el, ...el.donde(x, z)); if (d.on?.sel === sel) mueve(d, ...p); else baja(d, el, ...p, sel); },
    /** Varios movimientos seguidos del dedo derecho: ['toca', botón, ms], ['lleva', botón, mapa, [x, z], ms] o ['mapa', mapa, [x, z], [x, z], ms]. */
    sigue(pid, l) { if (vale(pid)) D.cola = l; },
    /** Levanta el dedo derecho. */
    alza(pid) { if (vale(pid)) alza(D); },
  };
  const dedos = (dt) => {
    const f = MG.figura(yo), now = performance.now(), k = 1 - Math.exp(-dt * 16); if (f) { engancha(f); MANOS?.(f); if (f.alive === false && (caido += dt) > 1.7 && partes[parte].otros.some((q) => q !== yo && deJuego(q))) return ponParte(parte); } if (f && typeof f.ix === 'number' && f.iv === undefined) { const v = f.alive !== false && !(f.stun > 0); J.x = v ? f.ix : 0; J.y = v ? f.iz : 0; } J.sx += (J.x - J.sx) * k; J.sy += (J.y - J.sy) * k;
    const pad = dmg.querySelector('.dpz .dp,.cru'), m = Math.hypot(J.sx, J.sy);
    if (pad) {
      const area = pad.closest('.dpa') || pad.closest('.dpz') || pad, r = pad.getBoundingClientRect(), n = Math.max(1, m), x = r.left + r.width * (0.5 + (J.sx / n) * 0.31), y = r.top + r.height * (0.5 + (J.sy / n) * 0.31);
      if (m > 0.14) { J.q = now; if (!L.on) baja(L, area, r.left + r.width / 2, r.top + r.height / 2, 'joy'); mueve(L, x, y); } else if (L.on && now - J.q > 260) alza(L); else if (!L.on && !L.t) { lleva(L, r.left + r.width / 2, r.top + r.height / 2); }
    } else {
      const fl = dmg.querySelectorAll('.pqlr button'), b = J.sx > 0.3 ? fl[1] : J.sx < -0.3 ? fl[0] : null;   // dos flechas grandes: el dedo va de una a otra
      if (b) { if (L.on?.el !== b) baja(L, b, ...sitio(b), 'lados'); } else if (L.on?.sel === 'lados') alza(L);
    }
    if (D.cola?.length && !D.on && now - (D.fin || 0) > 70) {
      const [q, a, b, c, d] = D.cola.shift();
      if (q === 'toca') dedo.toca(yo, a, b); else { const A = busca(a), M = q === 'lleva' ? busca(b) : A, p = (w) => (M?.donde ? M.donde(w[0], w[1]) : [0.5, 0.5]); if (A && M) { const p0 = q === 'lleva' ? sitio(A) : sitio(M, ...p(b)), p1 = q === 'lleva' ? sitio(M, ...p(c)) : sitio(M, ...p(c)); baja(D, A, ...p0, a); D.pt = { p0, p1, t: now, ms: d }; } }
    }
    if (D.pt) { const o = D.pt, w = Math.min(1, (now - o.t) / o.ms), e = w * w * (3 - 2 * w); mueve(D, o.p0[0] + (o.p1[0] - o.p0[0]) * e, o.p0[1] + (o.p1[1] - o.p0[1]) * e); if (w >= 1) alza(D); } else if (D.tr) { const o = D.tr, w = Math.min(1, (now - o.t) / o.ms); mueve(D, ...sitio(o.el, o.a[0] + (o.b[0] - o.a[0]) * w, o.a[1] + (o.b[1] - o.a[1]) * w)); if (w >= 1) alza(D); } else for (const d of [L, D]) if (d.on && d.hasta && now > d.hasta) alza(d);
    for (const d of [L, D]) if (d.t && !d.on && now - d.t > 900) d.el.classList.add('q');
  };
  // Lo que el mando tiene pulsado sale de la propia figura: want es una pulsación; lo demás lo dice MANOS
  const TECLA = { boca: '#pqbt', caparazon: '#pqbt', bomba: '#pqbt', balsa: '#pqbt', tesoro: '#pqbt', apisona: '#pqbt', galeon: '#pqbt', ovejas: '#pqbt', gancho: '#pqbt', topo: '#pqbt', muro: '#pqbt', carro: '#pqbt', pulpo: '#pqb', chef: '#cfjump' }[g.id], vistas = new WeakSet();
  const engancha = (f) => { if (!TECLA || !('want' in f) || vistas.has(f)) return; vistas.add(f); let v = f.want; const id = yo; Object.defineProperty(f, 'want', { configurable: true, enumerable: true, get: () => v, set: (x) => { v = x; if (x > 0) dedo.toca(id, TECLA); } }); };
  const MANOS = {
    coquito: (f) => dedo.pon(yo, '#cqbt', !!f.h && !f.fin), cuerda: (f) => dedo.pon(yo, '#cubt', !!f.h), museo: (f) => dedo.pon(yo, '#pqb', !!f.h),
    pesca: (f) => { if (f.h) dedo.apunta(yo, '#pem', 0.5 + (f.ta / 0.79) * 0.27, 0.7); else dedo.alza(yo); },
    globos: (f) => { J.y = f.iv; J.x = 0; if (f.ap) dedo.apunta(yo, '#glm', 0.55, 0.5 + f.az * 0.4); else dedo.alza(yo); },
    karts: ({ k }) => { const s = k.in.s, l = L.on?.sel; dedo.pon(yo, '#ktL', s < (l === '#ktL' ? -0.12 : -0.34), true); dedo.pon(yo, '#ktR', s > (l === '#ktR' ? 0.12 : 0.34), true); dedo.pon(yo, '#ktD', !!k.drift); if (k.uu !== undefined && k.uu !== k.in.u) dedo.toca(yo, '#ktI', 220); k.uu = k.in.u; },
  }[g.id];
  const quitaDedos = () => { D.cola = null; alza(L); alza(D); J.x = J.y = J.sx = J.sy = 0; for (const d of [L, D]) { d.t = 0; d.el.classList.remove('v', 'q', 'ab'); } };
  // ---------- Partes y frases ----------
  const mando = () => {
    try { callado(() => mandoDemo(dmg, S, S.pl.find((p) => p.id === yo), lv)); } catch (e) { console.warn(e); }
    // En una tablet los mandos llevan botones más grandes: el dibujado se queda con las medidas de un móvil (escala.js)
    const t = self.PAz?.movil?.(); if (t) { const s = document.createElement('style'); s.textContent = t; document.head.append(s); W.dispatchEvent(new Event('resize')); }
  };
  const ponParte = (i) => {
    if (i !== parte) paso = -1; parte = i; caido = 0; quitaDedos(); const { yo: el, rol, otros } = partes[i], id = deJuego(el) && el !== yo ? el : otros.find((q) => q !== yo && deJuego(q)) || el, p = P(id); mandoDemo(null); yo = id;
    nom.innerHTML = rol === undefined ? `<i style="background:${esc(p.co)}"></i>El móvil de ${esc(p.nm)}` : `<em class="${rol ? '' : 'm'}">${esc(mayus(g.ro[rol]))}</em><span>${mg.sec ? 'Solo es un ejemplo' : esc(p.nm)}</span>`; dmc.style.setProperty('--dc', mg.sec ? '#e8b46a' : p.co); mando();
  };
  const ponPaso = (i) => { paso = i; const c = partes[Math.max(0, parte)].pasos[i]; if (!c) return; txt.innerHTML = `<svg viewBox="0 0 160 100" aria-hidden="true">${c.dib}</svg><span>${c.txt}</span>`; txt.classList.remove('pop'); void txt.offsetWidth; txt.classList.add('pop'); };
  let ult = W.performance.now();
  const bucle = (t) => {
    if (muerto) return; W.requestAnimationFrame(bucle); const dt = Math.min(0.1, Math.max(0, (t - ult) / 1000)); ult = t; if (pz) return;
    if (dm.clientWidth !== ojo) { ojo = dm.clientWidth; mide(); }
    if (!MG) return;
    if (!V0) {   // el título, las presentaciones y la cuenta atrás se pasan deprisa y sin sonido, detrás de la foto
      if (lv && JUEGA.test(lv.ph)) { V0 = performance.now(); R = Math.max(4000, dura - (W.performance.now() - t00)); flojo(0.5); dmv.classList.add('va'); if (parte < 0) ponParte(0); } else { adelanta(dt * 9000); if (W.performance.now() - t00 > Math.max(9000, dura * 0.6)) return falla(); }
      return;
    }
    const n = partes.length, x = Math.min(n - 1e-6, Math.max(0, ((performance.now() - V0) / R) * n)), i = Math.floor(x), l = partes[i].pasos.length; if (i !== parte) ponParte(i);
    const j = Math.min(l - 1, Math.floor((x - i) * l)); if (j !== paso) ponPaso(j);
    dedos(dt);
  };
  const quita = () => { if (muerto) return false; muerto = true; if (AHORA === yoMismo) AHORA = null; W.removeEventListener('resize', mide); quitaDedos(); mandoDemo(null); try { MG?.stop(); } catch (e) { console.warn(e); } MARCO.el = null; MARCO.k = 1; CLOCK.off = antes.off; LAG.rtt = antes.rtt; if (pz) pausa(false); barre(M0); flojo(1); return true; };
  const falla = () => { if (quita()) roto?.(); };
  const pausa = (on) => { if (on === !!pz) return; if (on) { pz = W.performance.now(); off0 = desfase(); para(); } else { const d = W.performance.now() - pz; pz = 0; if (!V0) t00 += d; sigue(off0); adelanta(-d); } };
  const yoMismo = AHORA = { fin: quita, pausa };
  W.addEventListener('resize', mide); mide(); parte = 0; ponPaso(0); parte = -1; nom.innerHTML = `<i style="background:${esc(P(partes[0].yo).co)}"></i>El móvil de ${esc(P(partes[0].yo).nm)}`;
  // Se monta un momento después, para que la presentación entre sin tirones
  const traido = carga(g.id);
  W.setTimeout(() => traido.then(() => {
    if (muerto) return; CLOCK.off = 0; LAG.rtt = 0; flojo(0); monta?.(); mide(); MARCO.el = dmx;
    try { MG = playMinigame({ id: g.id, mg: { ...S.mg, lv: 2 }, pl: S.pl.map((p) => ({ ...p, bot: true, away: false, cid: null, pad: false })), prizes: () => ({}), dedo, yo: partes[0].yo, leave: () => new Promise(() => {}), onLive: (o) => { if (muerto) return; lv = JSON.parse(JSON.stringify(o)); if (parte < 0) ponParte(0); else mando(); } }); } catch (e) { console.error(e); falla(); return; } finally { MARCO.el = null; }
    ult = W.performance.now();
  }, () => falla()), 1200);
  W.requestAnimationFrame(bucle);
  return yoMismo;
}
