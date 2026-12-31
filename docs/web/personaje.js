// Viste a tu animal: el mismo probador 3D del juego, con todo el armario. No toca el perfil que tengas guardado en el juego.
import { ARMARIO as TODO } from './armario.js';
import { $, $$, calma, chispas, monedas, uno } from './web.js';
const COLORES = ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffb020', '#9b5cff', '#18c8c8', '#ff6a3d', '#2b2d42'], NCOL = ['Rosa', 'Azul', 'Verde', 'Amarillo', 'Morado', 'Turquesa', 'Naranja', 'Negro'];
const GRUPOS = [['an', 'Animal'], ['ro', 'Ropa'], ['h', 'Cabeza'], ['e', 'Gafas'], ['n', 'Cuello'], ['cl', 'Color'], ['au', 'Aura'], ['ba', 'Baile']];
const ARMARIO = {}, SITIO = {}, HOY = Date.now() / 864e5; let k0 = 0;
for (const g of ['an', 'ro', 'h', 'e', 'n', 'au', 'ba']) { SITIO[g] = k0; k0 += TODO[g].filter((x) => x[2] === undefined).length; ARMARIO[g] = TODO[g].filter((x) => !(x[3] > HOY)); }   // dónde empieza cada cajón en el dibujo grande (lo nuevo de cada mes lleva su sitio) y lo que ya ha salido
const p = { an: 'cabra', cl: '#ff3d7f', ro: 'hawaiana', h: 'corona', e: '', n: 'medalla', au: '', ba: '' };
if (!ARMARIO.n.some(([i]) => i === p.n)) p.n = ARMARIO.n[0][0];
let grupo = 'an', pv = null, retrato = null, bailando = false, tocado = false, girado = 0, vel = 0, cargando = null, foto = 0;
const esc = $('#probador .escenario'), op = $('#opciones'), lz = $('#lienzo'), bb = $('#bailar');

function opciones() {
  op.scrollTop = 0; op.scrollLeft = 0; op.classList.toggle('solo', grupo === 'cl');
  if (grupo === 'cl') {
    op.innerHTML = `<div class="colores">${COLORES.map((c, i) => `<button type="button" style="--co:${c}" data-c="${c}" aria-label="${NCOL[i]}" aria-pressed="${p.cl === c}"></button>`).join('')}<label><span>El que tú quieras</span><input type="color" value="${p.cl}" aria-label="El que tú quieras"></label></div>`;
    $$('[data-c]', op).forEach((b) => { b.onclick = () => { p.cl = b.dataset.c; $$('[data-c]', op).forEach((o) => o.setAttribute('aria-pressed', o === b)); cambia(b); }; });
    $('input', op).oninput = (e) => { p.cl = e.target.value; $$('[data-c]', op).forEach((o) => o.setAttribute('aria-pressed', false)); cambia(); };
    return;
  }
  const l = ARMARIO[grupo], nada = !['an', 'ba'].includes(grupo);
  op.innerHTML = (nada ? `<button class="prenda" type="button" data-v="" aria-pressed="${!p[grupo]}"><i class="d nada"><svg class="ic"><use href="#i-no"/></svg></i><span>Sin nada</span></button>` : '')
    + l.map(([id, nm, sitio], i) => { const k = sitio ?? SITIO[grupo] + i; return `<button class="prenda" type="button" data-v="${id}" aria-pressed="${p[grupo] === id}"><i class="d" style="background-position:${((k % 10) / 9 * 100).toFixed(2)}% ${(Math.floor(k / 10) / 8 * 100).toFixed(2)}%"></i><span>${nm}</span></button>`; }).join('');
  $$('.prenda', op).forEach((b) => { b.onclick = () => { p[grupo] = b.dataset.v; $$('.prenda', op).forEach((o) => o.setAttribute('aria-pressed', o === b)); if (grupo === 'ba') baila(true); cambia(b); }; });
}
function pestanas() {
  const c = $('#pestanas'); c.innerHTML = GRUPOS.map(([g, n]) => `<button type="button" role="tab" data-g="${g}" aria-selected="${g === grupo}"><span>${n}</span></button>`).join('');
  $$('button', c).forEach((b) => { b.onclick = () => { grupo = b.dataset.g; $$('button', c).forEach((o) => o.setAttribute('aria-selected', o === b)); opciones(); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calma ? 'auto' : 'smooth' }); }; });
}
// Lo que se cambia, se ve al momento
function cambia(b) {
  carga(); $('#quieto').src = `img/a/${p.an === 'cabraoro' ? 'cabra' : p.an}-y.webp`; if (pv) { pv.setProfile({ ...p }); pv.cheer = 0.9; }
  if (b) { const r = esc.getBoundingClientRect(); chispas(r.left + r.width / 2, r.top + r.height * 0.45, { n: 16, v: 8, col: [p.cl, '#fff', '#ffd23f'] }); }
  clearTimeout(foto); foto = setTimeout(retrata, 500);
}
// Tu animal pasa a ser la ficha del camino, la del mapa y quien gana el podio
function retrata() {
  if (!retrato) return; let src = ''; try { src = retrato({ ...p, ba: '', au: '' }, 2); } catch (e) { return; }
  if (src) document.dispatchEvent(new CustomEvent('mi-animal', { detail: { src, nm: ARMARIO.an.find(([i]) => i === p.an)[1] } }));
}
function baila(si) {
  bailando = si; bb.setAttribute('aria-pressed', si); $('span', bb).textContent = si ? 'Que pare' : '¡A bailar!'; if (si && !p.ba) p.ba = uno(ARMARIO.ba)[0]; if (pv) pv.modo(si ? p.ba : '', false);
  if (grupo === 'ba') $$('.prenda', op).forEach((o) => o.setAttribute('aria-pressed', o.dataset.v === p.ba));
}

/* ---------- El 3D: se trae solo cuando el apartado está delante ---------- */
const hay3d = () => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return true; } catch (e) { return false; } };
function carga() {
  if (cargando) return cargando; if (!hay3d()) { lz.hidden = true; return cargando = Promise.resolve(); }   // sin 3D se queda la imagen
  cargando = import('../scene.js').then((m) => {
    lz.hidden = false; esc.classList.add('en3d'); pv = new m.Preview(lz); retrato = m.portrait; pv.setProfile({ ...p }); if (bailando) pv.modo(p.ba, false);
    const pinta = pv.effect.render.bind(pv.effect);   // si lo giras con el dedo, manda tu giro
    pv.effect.render = (s, c) => { if (pv.animal && tocado) { girado += vel; vel *= 0.94; pv.animal.rotation.y = girado + (bailando ? pv.animal.rotation.y : 0); } pinta(s, c); };
    const oj = $('#ojal'); oj.hidden = false; setTimeout(() => { oj.style.opacity = 0; }, 6000);
  }).catch((e) => { console.warn('sin 3D', e); lz.hidden = true; esc.classList.remove('en3d'); });
  return cargando;
}
function giros() {
  let x = 0, id = null, anda = 0;
  lz.addEventListener('pointerdown', (e) => {
    id = e.pointerId; x = e.clientX; anda = 0; try { lz.setPointerCapture(id); } catch (er) { /* se soltó ya */ }
    if (!tocado && pv && pv.animal) girado = bailando ? 0 : pv.animal.rotation.y;
  });
  lz.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return; const d = e.clientX - x; x = e.clientX; anda += Math.abs(d);
    if (anda > 5) { tocado = true; girado += d * 0.011; vel = d * 0.007; $('#ojal').style.opacity = 0; }
  });
  const suelta = (e) => { if (e.pointerId !== id) return; id = null; if (anda <= 5 && e.type === 'pointerup') { if (pv) pv.cheer = 1; chispas(e.clientX, e.clientY, { n: 12 }); monedas(1, e.clientX, e.clientY); } };
  lz.addEventListener('pointerup', suelta); lz.addEventListener('pointercancel', suelta);
}
export function monta() {
  pestanas(); opciones(); giros();
  bb.onclick = () => { carga(); baila(!bailando); };
  $('#azar').onclick = (e) => {
    const al = (g, k) => (Math.random() < k ? uno(ARMARIO[g])[0] : '');
    p.an = uno(ARMARIO.an)[0]; p.cl = uno(COLORES); p.ro = al('ro', 0.85); p.h = al('h', 0.7); p.e = al('e', 0.45); p.n = al('n', 0.45); p.au = al('au', 0.35); opciones(); cambia(e.currentTarget);
  };
  const o = new IntersectionObserver((l) => { if (l.some((e) => e.isIntersecting)) { o.disconnect(); if (!(navigator.connection && navigator.connection.saveData)) carga(); } }, { rootMargin: '250px 0px' });
  o.observe(esc);
}
