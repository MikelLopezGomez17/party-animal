// Los trileros, para jugar aquí mismo: el zorro esconde el coco, mueve los vasos y hay que decir dónde está. Cada acierto, más rápido.
import { $, $$, calma, centro, chispas, espera, monedas, uno } from './web.js';
const X = [150, 300, 450]; let sitio = [0, 1, 2], coco = 1, racha = 0, fase = 'nada', caja;
const vaso = (i) => `<g class="vaso" data-i="${i}" tabindex="-1" role="button" aria-label="Vaso" style="transform:translate(${X[i]}px,0)"><ellipse cx="0" cy="331" rx="58" ry="12" fill="#1d1b3a" opacity=".25"/><g class="copa"><path d="M-37 214h74l17 110a54 14 0 0 1-108 0z" fill="#ff3d7f" stroke="#1d1b3a" stroke-width="6" stroke-linejoin="round"/><path d="M-41 240h82l3 18h-88z" fill="#ffd23f" stroke="#1d1b3a" stroke-width="5" stroke-linejoin="round"/><path d="M-25 268l-5 50" stroke="#ff9cbf" stroke-width="8" stroke-linecap="round"/><ellipse cx="0" cy="214" rx="37" ry="9" fill="#ff6f9f" stroke="#1d1b3a" stroke-width="5"/></g></g>`;
const pinta = () => `<svg viewBox="0 0 600 400" aria-hidden="false"><defs><linearGradient id="tl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b2ba0"/><stop offset="1" stop-color="#8d4fd6"/></linearGradient></defs><rect width="600" height="400" fill="url(#tl)"/><path d="M0 0h600v26q-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0-30 34-60 0z" fill="#ff3d7f" stroke="#1d1b3a" stroke-width="5"/><path d="M60 0h60v26q-30 34-60 0zM180 0h60v26q-30 34-60 0zM300 0h60v26q-30 34-60 0zM420 0h60v26q-30 34-60 0zM540 0h60v26q-30 34-60 0z" fill="#ffd23f" stroke="#1d1b3a" stroke-width="5"/><image class="zorro" href="img/a/zorro.webp" x="212" y="42" width="176" height="229" style="transform-origin:300px 262px"/><path d="M0 262h600v138H0z" fill="#c98a4f"/><path d="M0 262h600v20H0z" fill="#e3a869"/><path d="M0 262h600" stroke="#1d1b3a" stroke-width="6"/><path d="M40 372h210M330 384h190M420 356h120" stroke="#a96f3b" stroke-width="5" stroke-linecap="round"/><g class="coco-t" style="transform:translate(300px,0)"><svg x="-27" y="276" width="54" height="54" viewBox="0 0 100 100"><use href="#coco"/></svg></g>${[0, 1, 2].map(vaso).join('')}</svg>`;
const copa = (i) => $(`.vaso[data-i="${i}"] .copa`, caja), va = (e, kf, o) => (calma || !e.animate ? Promise.resolve() : e.animate(kf, o).finished.catch(() => {}));
const sube = (i, si) => { const c = copa(i); c.style.transition = 'transform .28s cubic-bezier(.3,1.4,.5,1)'; c.style.transform = si ? 'translateY(-84px) rotate(-9deg)' : ''; return espera(calma ? 0 : 300); };
const dice = (t) => { $('.dice', caja).textContent = t; };
const zorro = (a) => { $('.zorro', caja).setAttribute('href', `img/a/zorro${a ? '-y' : ''}.webp`); };
function elige(si) { $$('.vaso', caja).forEach((v) => { v.setAttribute('tabindex', si ? 0 : -1); v.style.cursor = si ? 'pointer' : 'default'; }); }
async function juega() {
  if (fase !== 'nada') return; fase = 'mezcla'; const b = $('.btn', caja); b.disabled = true; b.style.opacity = 0.5; zorro(false); const cc = $('.coco-t', caja);
  coco = Math.floor(Math.random() * 3); cc.style.transform = `translate(${X[sitio[coco]]}px,0)`; dice('Mira bien dónde está el coco…'); await sube(coco, true); await espera(calma ? 500 : 750); await sube(coco, false); cc.style.visibility = 'hidden';
  dice(uno(['¡Que no se te escape!', '¡Ojo a los vasos!', 'Esto va rápido…'])); const n = 4 + Math.min(6, racha), ms = Math.max(170, 430 - racha * 45);
  for (let k = 0; k < n; k++) {
    let a = Math.floor(Math.random() * 3), c = (a + 1 + Math.floor(Math.random() * 2)) % 3; const va1 = $(`.vaso[data-i="${a}"]`, caja), vb = $(`.vaso[data-i="${c}"]`, caja), xa = X[sitio[a]], xb = X[sitio[c]], m = (xa + xb) / 2, amago = racha > 1 && Math.random() < 0.22;
    if (amago) { await Promise.all([va(va1, [{ transform: `translate(${xa}px,0)` }, { transform: `translate(${(xa * 2 + m) / 3}px,10px)` }, { transform: `translate(${xa}px,0)` }], { duration: ms, easing: 'ease-in-out' }), va(vb, [{ transform: `translate(${xb}px,0)` }, { transform: `translate(${(xb * 2 + m) / 3}px,-8px)` }, { transform: `translate(${xb}px,0)` }], { duration: ms, easing: 'ease-in-out' })]); continue; }
    va1.parentNode.append(va1);
    await Promise.all([va(va1, [{ transform: `translate(${xa}px,0)` }, { transform: `translate(${m}px,24px) scale(1.06)` }, { transform: `translate(${xb}px,0)` }], { duration: ms, easing: 'ease-in-out' }), va(vb, [{ transform: `translate(${xb}px,0)` }, { transform: `translate(${m}px,-20px) scale(.94)` }, { transform: `translate(${xa}px,0)` }], { duration: ms, easing: 'ease-in-out' })]);
    [sitio[a], sitio[c]] = [sitio[c], sitio[a]]; va1.style.transform = `translate(${X[sitio[a]]}px,0)`; vb.style.transform = `translate(${X[sitio[c]]}px,0)`; if (calma) await espera(420);
  }
  dice('¿Dónde está? Toca un vaso.'); fase = 'elige'; elige(true);
}
async function toca(i) {
  if (fase !== 'elige') return; fase = 'fin'; elige(false); const cc = $('.coco-t', caja), v = $(`.vaso[data-i="${i}"]`, caja), bien = i === coco; cc.style.transform = `translate(${X[sitio[coco]]}px,0)`; cc.style.visibility = ''; await sube(i, true);
  if (bien) { racha++; const [x, y] = centro(v); chispas(x, y, { n: 26, v: 8 }); monedas(3, x, y); dice(racha > 3 ? '¡Vista de lince! La siguiente, más rápida todavía.' : '¡Ahí estaba! La siguiente va más rápida.'); }
  else { zorro(true); await espera(calma ? 0 : 260); sube(coco, true); dice(racha ? '¡Casi! El zorro se lo guarda y empiezas otra vez.' : '¡Casi! El zorro se ríe el último.'); racha = 0; }
  await espera(1500); for (const k of [0, 1, 2]) sube(k, false); const b = $('.btn', caja); b.disabled = false; b.style.opacity = ''; $('.btn span', caja).textContent = bien ? 'Otra más' : 'Otra vez'; fase = 'nada';
}
export function monta() {
  caja = $('#trile'); caja.innerHTML = `<div class="txt"><h3>Prueba uno: Los trileros</h3><p class="dice" aria-live="polite">El zorro esconde un coco y mueve los vasos. ¿Sabrás dónde acaba?</p><button class="btn verde grande" type="button"><svg class="ic"><use href="#i-play"/></svg><span>Empezar</span></button></div><div class="mesa-t">${pinta()}</div>`;
  $('.btn', caja).onclick = juega; $$('.vaso', caja).forEach((v) => { const f = () => toca(+v.dataset.i); v.onclick = f; v.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; }); elige(false);
}
