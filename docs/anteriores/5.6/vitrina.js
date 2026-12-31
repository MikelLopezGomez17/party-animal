// CoCo Party: la vitrina. En el editor del animal (móvil), al tocar una categoría sale una ventana con todo lo que hay de ella: lo que se tiene,
// para ponérselo con un toque, y lo que falta, en gris, con su candado y cómo se consigue. En «Color» sale la paleta entera.
import { RAREZA } from './catalogo.js';
import { loDa } from './logros.js';
import { tienda, logros, delMes } from './cartera.js';
import { COCO } from './perfil.js';
import { paleta } from './paleta.js';
import { icon } from './iconos.js';

const CSS = `
#edv{z-index:9;padding:8px}#edv .edvb{display:flex;flex-direction:column;gap:10px;width:min(620px,100%);max-height:100%;padding:12px 14px 0;box-sizing:border-box;overflow:hidden;text-align:left}
#edv .hhead{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0}#edv .hhead h2{display:flex;align-items:center;gap:8px;min-width:0;margin:0;font-size:24px;line-height:1.05}#edv .hhead h2 .icn{width:26px;height:26px}
.edvl{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:grid;align-content:start;gap:9px;margin:0 -14px;padding:3px 14px 16px}
.edvh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:1px 2px 0}.edvh:not(:first-child){margin-top:9px}.edvh h3{margin:0;font:400 17px/1.1 "Lilita One",sans-serif}.edvh small{flex:none;font:900 12.5px/1.1 Nunito,sans-serif;color:#56577a}
.edvl p{margin:0 2px;font:800 12.5px/1.35 Nunito,sans-serif;color:#56577a}.edvl p.av{margin:0;padding:8px 11px;border-radius:12px;background:#fff3c9;color:var(--ink)}
.edvg{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:9px}
.edvc{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:5px 5px 8px;border:3px solid var(--ink);border-radius:16px;background:#fff;color:var(--ink);text-align:center;box-shadow:0 3px 0 var(--ink)}
.edvc:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ink)}.edvc.on{background:var(--yellow)}
.edvc .im{position:relative;display:block;width:100%;aspect-ratio:1;border-radius:10px;overflow:hidden;background:linear-gradient(rgba(255,255,255,.62),rgba(255,255,255,.62)),var(--r,#9ecbff)}.edvc .im img{display:block;width:100%;height:100%;object-fit:cover;animation:fadein .2s}.edvc .im img.mk{box-sizing:border-box;width:80%;height:80%;margin:10%;border-radius:16px;--mg:8px}
.edvc b{font:400 14px/1.1 "Lilita One",sans-serif;overflow-wrap:anywhere}
.edvc .tk{position:absolute;right:-5px;top:-6px;display:grid;place-items:center;width:25px;height:25px;border:3px solid var(--ink);border-radius:50%;background:var(--green)}.edvc .tk .icn{width:15px;height:15px}.edvc:not(.on) .tk{display:none}
.edvc.no{background:#e9ebf3;border-color:#8a8dac;box-shadow:0 3px 0 #8a8dac;color:#4a4b6a}.edvc.no .im{background:#d9dce9}.edvc.no .im img{filter:grayscale(1);opacity:.62}
.edvc.no .cd{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#3b3c5c;color:#fff}.edvc.no .cd .icn{width:21px;height:21px}.edvc.no .im .cd{position:absolute;right:4px;bottom:4px;width:34px;height:34px}
.edvc.no .qu{display:flex;align-items:center;gap:4px;font:900 12px/1 Nunito,sans-serif;color:var(--ink)}.edvc.no .qu .icn{width:15px;height:15px}.edvc.no .co{font:800 12px/1.2 Nunito,sans-serif;overflow-wrap:anywhere}
.edvc.no .pr{margin-top:auto;padding:2px 8px;border-radius:11px;background:#fff;color:var(--ink);font:900 12.5px/1.45 Nunito,sans-serif;white-space:nowrap}.edvc.no .pr .coco{width:17px;height:17px;vertical-align:-4px}
.edvc.nx .cd{animation:edvno .38s}@keyframes edvno{20%{transform:rotate(-16deg)}45%{transform:rotate(14deg)}70%{transform:rotate(-8deg)}}
/* Los títulos no tienen dibujo: van en filas */
.edvg.ti{grid-template-columns:repeat(auto-fill,minmax(236px,1fr))}.edvg.ti .edvc{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 10px;padding:9px 12px;text-align:left}.edvg.ti .edvc.no{grid-template-columns:auto minmax(0,1fr) auto}
.edvg.ti b{font-size:15.5px}.edvg.ti .no .cd{grid-row:1/3;width:32px;height:32px}.edvg.ti .no .co{grid-column:2}.edvg.ti .no .pr{grid-column:3;grid-row:1/3;margin:0}
/* El color: el animal arriba (o a un lado) y la paleta */
#edv[data-k=co] .edvb{height:min(600px,100%)}#edv[data-k=co] .edvl{flex:1;overflow:hidden;grid-template-rows:auto minmax(0,1fr);align-content:stretch;justify-items:center}#edv[data-k=co] .edvl>*{width:100%;min-width:0}
.edvr{display:block;width:min(168px,24vh)!important;aspect-ratio:1;box-sizing:border-box;border:3px solid var(--ink);border-radius:20px;overflow:hidden;background:radial-gradient(circle at 50% 42%,#fff 5%,#cdeeff)}.edvp{display:grid;min-height:0}.edvr img{display:block;width:100%;height:100%;object-fit:cover}
@media (max-height:480px){#edv .hhead h2{font-size:21px}#edv[data-k=co] .edvl{grid-template-rows:minmax(0,1fr);grid-template-columns:auto minmax(0,1fr);gap:14px}.edvr{align-self:center;width:min(210px,52vh)!important}}`;

/**
 * g: { esc, sfx, toca(), mini(p, k, id), faltan(k), cuenta(), colores, nombres } (mini: { u: imagen, m: marco o null } de esa cosa puesta en p)
 * abre({ k, nm, l, v, p, foto, pon(id), color(c, final) }): k y nm, la categoría; l, lo que se tiene; v, lo que lleva; p, el animal; foto, su retrato.
 * Devuelve { abre, cierra, foto(u) }.
 */
export function monta(g) {
  const st = document.createElement('style'); st.textContent = (self.PAz || String)(CSS, 1); document.head.append(st);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'edv';
  ov.innerHTML = '<div class="wrap panel edvb" role="dialog" aria-modal="true" aria-labelledby="edvt"><div class="hhead"><h2 id="edvt"></h2><button class="btn small rojo" type="button" data-x>Cerrar</button></div><div class="edvl"></div></div>';
  document.body.append(ov);
  const li = ov.querySelector('.edvl'); let O = null, turno = 0, tc = 0;
  const cierra = () => { O = null; turno++; clearTimeout(tc); ov.classList.remove('on'); li.innerHTML = ''; };

  /** Cómo se consigue algo que falta: [icono, dónde, qué hay que hacer, lo que cuesta o lo que se lleva hecho]. */
  function como(x, sem, mes) {
    const n = (c) => c.toLocaleString('es-ES'), l = x.x ? x : loDa(x.id);
    if (l) { const y = logros().find((q) => q.id === l.id); return ['estrella', 'Logro', l.x, y ? `${n(y.c)} de ${n(y.n)}` : '']; }
    if (!x.v) return ['regalo', 'Evento especial', x.ev || '', ''];   // lo que solo se dé en una fecha señalada: ni se vende ni sale de un logro
    return ['tienda', 'Tienda', sem.has(x.id) ? 'A la venta esta semana' : mes.has(x.id) ? 'A la venta todo el mes' : 'Vuelve otra semana', `${n(x.v)} ${COCO}`];
  }
  const mia = (o) => { const on = o.id === O.v; return `<button class="edvc${on ? ' on' : ''}" type="button" data-v="${o.id}" aria-pressed="${on}"${o.r ? ` style="--r:${RAREZA[o.r].co}"` : ''}>${O.k === 'ti' ? '' : `<span class="im" data-i="${o.id}"></span>`}<b>${g.esc(o.nm)}</b><span class="tk">${icon('tick')}</span></button>`; };
  const falta = (x, sem, mes) => { const [i, d, q, pr] = como(x, sem, mes); return `<button class="edvc no" type="button" aria-disabled="true">${O.k === 'ti' ? '' : `<span class="im" data-i="${x.id}"><span class="cd">${icon('candado')}</span></span>`}${O.k === 'ti' ? `<span class="cd">${icon('candado')}</span>` : ''}<b>${g.esc(x.nm)}</b>${O.k === 'ti' ? '' : `<span class="qu">${icon(i)}${d}</span>`}<span class="co">${g.esc(q)}</span>${pr ? `<span class="pr">${pr}</span>` : ''}</button>`; };

  function pinta() {
    const sem = new Set(tienda().map((x) => x.id)), mes = new Set((delMes()?.l || []).map((x) => x.id)), no = g.faltan(O.k), or = (x) => (x.x || loDa(x.id) ? 2e6 : sem.has(x.id) || mes.has(x.id) ? 0 : 1e6) + (x.v || 0);   // primero lo que se puede comprar hoy, después lo de otras semanas y los logros
    no.sort((a, b) => or(a) - or(b));
    const ti = O.k === 'ti' ? ' ti' : '', hay = O.l.length, tot = hay + no.length;
    li.innerHTML = `<div class="edvh"><h3>Lo que tienes</h3><small>${hay} de ${tot}</small></div><div class="edvg${ti}">${O.l.map(mia).join('')}</div>`
      + (no.length ? `<div class="edvh"><h3>Lo que te falta</h3><small>${no.length}</small></div>${g.cuenta() ? '' : '<p class="av">Necesitas una cuenta para conseguir estas cosas.</p>'}<div class="edvg${ti}">${no.map((x) => falta(x, sem, mes)).join('')}</div>${ti ? '' : '<p>Los Cocotazos se ganan jugando y con las misiones.</p>'}` : '<p>¡Lo tienes todo!</p>');
    // Los dibujos, de uno en uno para no parar el móvil
    const yo = ++turno, l = [...li.querySelectorAll('.im')];
    const paso = () => { if (yo !== turno || !l.length) return; const e = l.shift(), { u, m } = g.mini(O.p, O.k, e.dataset.i); if (u) e.insertAdjacentHTML('afterbegin', `<img alt="" src="${u}"${m ? ` class="${m.c}" style="${g.esc(m.s)}"` : ''}>`); requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }

  li.addEventListener('click', (e) => {
    const b = e.target.closest('.edvc'); if (!b || !O) return;
    if (b.classList.contains('no')) { g.sfx.error(); g.toca(); b.classList.remove('nx'); void b.offsetWidth; b.classList.add('nx'); return; }
    g.sfx.tap(); g.toca(); if (b.dataset.v !== O.v) O.pon(b.dataset.v);
    li.querySelectorAll('[data-v]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    O.v = b.dataset.v; clearTimeout(tc); tc = setTimeout(cierra, 190);   // un momento para ver la marca, y vuelve a tu animal con ello puesto
  });
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-x]')) { g.sfx.close(); cierra(); } });

  return {
    cierra,
    abre(o) {
      O = o; clearTimeout(tc); ov.dataset.k = o.k; ov.querySelector('#edvt').innerHTML = `${icon(o.k)}<span>${o.nm}</span>`; g.sfx.open();
      if (o.k === 'co') { turno++; li.innerHTML = `<span class="edvr"><img alt="" src="${o.foto}"></span><div class="edvp"></div>`; paleta(li.lastElementChild, { color: o.p.co, vivos: g.colores.map((c, i) => [c, g.nombres[i]]), cambia: (c, fin) => O?.color(c, fin) }); } else pinta();
      ov.classList.add('on'); li.scrollTop = 0; li.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    },
    /** El retrato que se ve encima de la paleta, al día mientras se arrastra el dedo. */
    foto(u) { const i = li.querySelector('.edvr img'); if (i && u) i.src = u; },
  };
}
