// CoCo Party: los packs de Cocotazos. Es la segunda pestaña de la tienda (perfil.js): seis packs que se pagan con dinero dentro de las apps.
// El dinero lo cobran Google Play y App Store. La app trae el recibo, el servidor lo comprueba y suma los Cocotazos (servidor/lib/monedas.js); aquí no
// se suma nada. En la web y en la app de casa se enseñan, pero no se pueden comprar.
//
// Con la app se habla como en pack.js: tienda('precios:cocos_1,cocos_2…'), tienda('cocos_3') para comprar ese, tienda('pendientes') por si quedó
// alguno a medias y tienda('hecho:…') cuando ya están en la cuenta. Contesta con «paapp»: { q: 'cocos', id, precio } · { q: 'recibo', cocos: id, tienda,
// recibo, fin, nuevo } · { q: 'compra', est: 'cancelada' | 'pendiente' | 'mal' }
import { PACKS, packDe, total, extra } from './packs.js';
import { dibujo } from './packsdib.js';
import { SERVIDOR } from './sitio.js';
import { sesion, confirmado } from './cuenta.js';
import { abona, alMover, delMes, tema } from './cartera.js';
import { cocos } from './misiones.js';
import { icon } from './iconos.js';

const APP = window.PATienda || null, vende = !!APP && SERVIDOR;
const num = (n) => n.toLocaleString('es-ES');
const PRONTO = 'Todavía no se pueden comprar. Llegarán con la app de CoCo Party en Google Play y App Store; mientras, los Cocotazos se ganan jugando.';

export const CSSC = `
/* Las dos pestañas de la tienda */
.pct{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.pct button{display:flex;align-items:center;justify-content:center;gap:9px;min-width:0;min-height:52px;padding:5px 9px;border:3px solid var(--ink);border-radius:16px;background:#fff;box-shadow:0 4px 0 var(--ink);color:var(--ink);text-align:left}
.pct button.on{background:var(--yellow);box-shadow:0 1px 0 var(--ink);transform:translateY(3px)}.pct button>span:last-child{min-width:0}
.pct b{display:block;font:400 18px/1.05 "Lilita One",sans-serif}.pct small{display:block;margin-top:2px;font:800 12px/1.1 Nunito,sans-serif;color:#4a4b6e}.pct .on small{color:#4d420f}
.pct .icn,.pct .coco{flex:none;width:29px;height:29px}
/* Con novedades del mes son tres. En el móvil, el icono va encima */
.pct.tres{grid-template-columns:repeat(3,minmax(0,1fr))}
@media (max-width:539px){.pct.tres{gap:7px}.pct.tres button{flex-direction:column;justify-content:flex-start;gap:3px;padding:7px 3px 6px;text-align:center}.pct.tres button>span:last-child{max-width:100%}.pct.tres b{font-size:15px}.pct.tres small{font-size:11.5px}.pct.tres .icn,.pct.tres .coco{width:26px;height:26px}}
/* El tema de la semana y lo nuevo del mes */
.pcte{display:flex;align-items:center;gap:11px;padding:7px 14px 7px 9px;border:3px solid var(--ink);border-radius:16px;background:var(--t);color:var(--ink)}.pcte>.icn{flex:none;box-sizing:border-box;width:42px;height:42px;padding:4px;border:3px solid var(--ink);border-radius:50%;background:#fff}
.pcte>span:last-child{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 12px;min-width:0}.pcte b{font:400 19px/1.08 "Lilita One",sans-serif}.pcte small{font:800 12.5px/1.2 Nunito,sans-serif}
.te{position:absolute;right:7px;top:7px;z-index:1;display:grid;place-items:center;box-sizing:border-box;width:32px;height:32px;padding:2px;border:3px solid var(--ink);border-radius:50%;background:var(--t)}.te .icn{width:100%;height:100%}
/* Los packs */
.pcg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.pcc{--f:color-mix(in srgb,var(--r) 55%,#fff);position:relative;display:grid;grid-template-rows:minmax(0,1fr) auto auto auto;justify-items:center;gap:5px;min-width:0;padding:0 0 11px;border:3px solid var(--ink);border-radius:19px;overflow:hidden;background:#fff;box-shadow:0 4px 0 var(--ink);color:var(--ink);text-align:center}
.pcc:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}
.pcc .im{display:block;width:100%;box-sizing:border-box;padding:20px 6px 4px;border-bottom:3px solid var(--ink);background:#eef0fb;background:radial-gradient(circle at 50% 52%,#fff 6%,var(--f) 78%);overflow:hidden}.pcc .im svg{display:block;width:100%;height:clamp(84px,12.6vh,190px)}
.pcc .ra{position:absolute;left:0;top:0;padding:5px 11px 5px 8px;border-right:3px solid var(--ink);border-bottom:3px solid var(--ink);border-bottom-right-radius:12px;background:#fff;background:var(--f);font:900 12px/1 Nunito,sans-serif}
.pcc .ex{position:absolute;right:7px;top:7px;display:grid;place-items:center;width:50px;height:50px;box-sizing:border-box;border:3px solid var(--ink);border-radius:50%;background:var(--pink);color:#fff;font:400 14px/1 "Lilita One",sans-serif;white-space:nowrap;transform:rotate(10deg);box-shadow:0 3px 0 var(--ink)}
.pcc>b{display:flex;align-items:center;gap:6px;padding:4px 4px 0;font:400 22px/1 "Lilita One",sans-serif;white-space:nowrap}.pcc>b .coco{width:25px;height:25px}
.pcc .rg{display:inline-flex;align-items:center;gap:4px;max-width:calc(100% - 10px);box-sizing:border-box;padding:3px 8px 3px 6px;border-radius:9px;background:#c9f5da;color:#0d4f29;font:900 12px/1.15 Nunito,sans-serif}.pcc .rg .icn{flex:none;width:15px;height:15px}.pcc .rg.no{background:#eceef7;color:#4a4b6e;padding:3px 8px}
.pcc .eu{min-width:62%;box-sizing:border-box;margin-top:3px;padding:7px 12px 8px;border:3px solid var(--ink);border-radius:13px;background:var(--green);font:400 19px/1 "Lilita One",sans-serif;white-space:nowrap}
.pcc.va .eu{background:#fff}.pcc[disabled]:not(.va){opacity:.6}
.pcc .bri{animation:pcbri 2.6s ease-in-out infinite;transform-box:fill-box}.pcc .bri:nth-of-type(2n){animation-delay:-1.3s}@keyframes pcbri{50%{opacity:.25}}html[data-cal=bajo] .pcc .bri{animation:none}
.pcn{margin:0;padding:10px 12px;border:3px solid var(--ink);border-radius:14px;background:#fff3c9;font:800 13.5px/1.35 Nunito,sans-serif}.pcn.nx{animation:pcno .4s}@keyframes pcno{25%{transform:translateX(-6px)}60%{transform:translateX(5px)}}
.pfp0{display:inline-flex;align-items:center;justify-content:center;gap:7px}.pfp0 .coco{width:22px;height:22px}
/* La fiesta de cuando llegan */
.pcf{position:absolute;inset:0;z-index:5;display:grid;place-items:center;overflow:hidden;pointer-events:none}.pcf span{display:flex;align-items:center;gap:10px;padding:14px 24px 14px 16px;border:4px solid var(--ink);border-radius:22px;background:var(--yellow);box-shadow:0 7px 0 var(--ink);font:400 clamp(24px,6vmin,46px)/1 "Lilita One",sans-serif;animation:pcfs 2.8s both}.pcf span .coco{width:1.5em;height:1.5em}
.pcf i{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;animation:pcfm 1.5s cubic-bezier(.15,.7,.5,1) both}.pcf i .coco{width:100%;height:100%;display:block}
@keyframes pcfs{0%{transform:scale(0) rotate(-8deg)}14%{transform:scale(1.16) rotate(3deg)}22%,82%{transform:scale(1)}100%{transform:scale(.6);opacity:0}}@keyframes pcfm{0%{transform:none;opacity:1}75%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(320deg);opacity:0}}
/* Móvil tumbado: los seis en una fila */
@media (min-aspect-ratio:1/1){.pcg{grid-template-columns:repeat(3,minmax(0,1fr))}.pcc .im{padding-top:14px}.pcc .im svg{height:clamp(96px,20.5vh,300px)}}
/* Ordenador y tele: hay sitio, así que las letras crecen con la pantalla */
@media (min-width:1100px) and (min-height:640px){html:not([data-mano]) .pcg{gap:clamp(12px,1.8vh,22px)}html:not([data-mano]) .pcc{gap:clamp(5px,.9vh,10px);padding-bottom:clamp(11px,1.6vh,20px)}html:not([data-mano]) .pcc .ra{padding:.42em .9em .42em .7em;font-size:clamp(13px,1.8vh,24px)}html:not([data-mano]) .pcc .ex{width:clamp(54px,8vh,100px);height:clamp(54px,8vh,100px);font-size:clamp(15px,2.2vh,28px)}html:not([data-mano]) .pcc>b{font-size:clamp(25px,3.5vh,46px)}html:not([data-mano]) .pcc>b .coco{width:1.15em;height:1.15em}html:not([data-mano]) .pcc .rg{padding:.28em .7em .28em .5em;font-size:clamp(13px,1.8vh,24px)}html:not([data-mano]) .pcc .rg .icn{width:1.25em;height:1.25em}html:not([data-mano]) .pcc .eu{min-width:46%;font-size:clamp(21px,2.9vh,38px)}html:not([data-mano]) .pcte{gap:clamp(11px,1.4vh,20px)}html:not([data-mano]) .pcte>.icn{width:clamp(42px,5vh,66px);height:clamp(42px,5vh,66px)}html:not([data-mano]) .pcte b{font-size:clamp(20px,2.5vh,32px)}html:not([data-mano]) .pcte small{font-size:clamp(13px,1.6vh,21px)}html:not([data-mano]) .te{width:clamp(32px,4.4vh,58px);height:clamp(32px,4.4vh,58px)}html:not([data-mano]) .pct b{font-size:clamp(18px,2.2vh,28px)}html:not([data-mano]) .pct small{font-size:clamp(12px,1.5vh,19px)}html:not([data-mano]) .pcn{font-size:clamp(14px,1.7vh,22px)}}
@media (max-height:480px) and (min-aspect-ratio:1/1){.pcte{padding:3px 14px 3px 5px}.pcte>.icn{width:32px;height:32px;padding:4px;border-width:2px}.pcte b{font-size:17px}.pcg{grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.pcc .im{padding:24px 3px 2px}.pcc .im svg{height:clamp(56px,21vh,92px)}.pcc .ex{width:42px;height:42px;right:4px;top:4px;font-size:12px}.pcc>b{font-size:18px}.pcc>b .coco{width:20px;height:20px}.pcc .rg{padding:3px 5px;font-size:11px}.pcc .rg .icn{display:none}.pct button{min-height:44px}}
@media (max-width:350px){.pcc>b{font-size:18px}.pcc .rg{font-size:11px;padding:3px 5px}.pcc .rg .icn{display:none}}
`;

/** g: { esc, sfx, COCO, pinta() (volver a dibujar la tienda), fiesta() (dónde se celebra: el panel, o null si no está abierta) } */
export function monta(g) {
  let dice = '', va = '', mueve = false, reT = 0;
  const precios = {}, cola = [];
  const dentro = () => { const s = sesion(); return !!s && !s.falta; };
  const precio = (p) => precios[p.id] || `${p.eur} €`;
  /** Las pestañas de la tienda. cual: 'sem' (la semana), 'nov' (lo nuevo del mes, si hay) o 'cocos' (los packs). */
  const pestanas = (cual, q) => {
    const m = delMes(), l = [['sem', icon('tienda'), 'Esta semana', q.dias === 1 ? 'Mañana cambia' : `Cambia en ${q.dias} días`], ...(m ? [['nov', icon('regalo'), 'Novedades', m.nm]] : []), ['cocos', g.COCO, 'Cocotazos', 'Seis packs']];
    return `<div class="pct${m ? ' tres' : ''}" role="tablist" aria-label="Tienda">${l.map(([k, ic, a, b]) => `<button type="button" role="tab" data-ho="${k}" aria-selected="${cual === k}"${cual === k ? ' class="on"' : ''}>${ic}<span><b>${a}</b><small>${b}</small></span></button>`).join('')}</div>`;
  };
  /** La franja que va encima de las cosas: el tema de la semana (si lo hay) o lo nuevo del mes. */
  const banda = (cual) => {
    const t = tema(), m = delMes();
    if (cual === 'nov') return `<div class="pcte" style="--t:#ffc2d6">${icon('regalo')}<span><b>Novedades del mes</b><small>${m.dias === 1 ? 'Último día' : `Quedan ${m.dias} días`}</small></span></div>`;
    return t ? `<div class="pcte" style="--t:${t.co}">${icon('t_' + t.id)}<span><b>${t.nm}</b><small>Las cosas con este dibujo son del tema</small></span></div>` : '';
  };
  /** El dibujo del tema, en la esquina de lo que es de esta semana temática. */
  const sello = (x) => { const t = tema(); return t?.l.includes(x.id) ? `<span class="te" style="--t:${t.co}">${icon('t_' + t.id)}</span>` : ''; };
  /** Lo que se cuenta debajo: qué viene el lunes o qué pasa con lo del mes. */
  const pronto = (cual) => { const t = tema(1); return cual === 'nov' ? 'Estas seis cosas están a la venta todo el mes. Después van saliendo en la tienda de cada semana, como las demás.' : t ? `El lunes que viene: ${t.nm}.` : ''; };
  const carta = (p, i) => `<button class="pcc${va === p.id ? ' va' : ''}" type="button" data-pc="${p.id}" style="--r:${p.co}"${va ? ' disabled' : ''} aria-label="${g.esc(`${p.nm}: ${cocos(total(p))}, ${precio(p)}`)}"><span class="im">${dibujo(i)}</span><span class="ra">${p.nm}</span>${p.mas ? `<span class="ex">+${extra(p)} %</span>` : ''}<b>${g.COCO}${num(total(p))}</b>${p.mas ? `<span class="rg">${icon('regalo')}<span>+${num(p.mas)} de regalo</span></span>` : '<span class="rg no">Para empezar</span>'}<span class="eu">${va === p.id ? 'Un momento…' : g.esc(precio(p))}</span></button>`;

  addEventListener('paapp', (ev) => {
    const d = ev.detail || {};
    if (d.q === 'cocos' && packDe(d.id) && d.precio) { precios[d.id] = String(d.precio); g.pinta(); }
    else if (d.q === 'recibo' && d.cocos && d.recibo) llega(d);
    else if (d.q === 'compra' && va) {
      va = ''; dice = d.est === 'pendiente' ? 'El pago está pendiente. En cuanto se complete, los Cocotazos entran solos.' : d.est === 'cancelada' ? '' : 'La tienda no contesta ahora mismo. Prueba otra vez en un momento.';
      g.pinta();
    }
  });
  /** Un recibo: el servidor lo comprueba y suma los Cocotazos una sola vez, aunque llegue repetido. Si no hay conexión, se guarda y se intenta luego. */
  async function llega(d) {
    if (!cola.some((x) => x.recibo === d.recibo)) cola.push(d);
    if (mueve || !dentro()) return;
    mueve = true; clearTimeout(reT);
    while (cola.length && dentro()) {
      const x = cola[0];
      try {
        const r = await abona(x.tienda, x.recibo, x.cocos);
        cola.shift(); va = ''; dice = '';
        if (r.pendiente) dice = 'El pago está pendiente. En cuanto se complete, los Cocotazos entran solos.';
        else { APP?.tienda('hecho:' + x.fin); if (r.mas) celebra(r.mas); else if (r.otra) dice = 'Esos Cocotazos ya están en otra cuenta de CoCo Party.'; }
      } catch (e) {
        const mia = va || x.nuevo; va = '';
        if (e.c === 'red' || e.c === 'muchos') { if (mia) dice = 'La compra está hecha, pero ahora no hay conexión con el juego. Los Cocotazos entrarán solos en cuanto vuelva.'; reT = setTimeout(() => cola[0] && llega(cola[0]), 30e3); break; }
        cola.shift(); if (mia) dice = e.c === 'anulada' ? 'Esa compra se devolvió, así que ya no vale.' : 'No se ha podido comprobar la compra. Prueba otra vez en un momento.';
      }
    }
    mueve = false; g.pinta();
  }
  function celebra(n) {
    const donde = g.fiesta(); g.sfx.win(); if (!donde) return;
    const f = document.createElement('div'); f.className = 'pcf'; f.setAttribute('role', 'status');
    f.innerHTML = `${Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, r = 150 + (i % 4) * 60; return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * 0.8 + 60)}px;animation-delay:${(0.12 + (i % 5) * 0.05).toFixed(2)}s">${g.COCO}</i>`; }).join('')}<span>${g.COCO}+${cocos(n)}</span>`;
    donde.append(f); setTimeout(() => f.remove(), 2900);
  }
  async function compra(id) {
    va = id; dice = ''; g.pinta();
    try { if (!await confirmado()) { va = ''; dice = 'Antes de comprar, confirma tu correo: toca el enlace que te hemos mandado. Si no lo ves, pide otro en «Mi cuenta».'; g.sfx.bad(); return g.pinta(); } } catch { va = ''; dice = 'Ahora mismo no hay conexión. Prueba otra vez dentro de un momento.'; g.sfx.bad(); return g.pinta(); }
    APP.tienda(id);
  }
  // Una compra que se quedó a medias (sin conexión, o la app cerrada justo entonces): se mira al entrar en la cuenta
  if (vende) { let de = ''; const mira = () => { const u = dentro() ? sesion().uid : ''; if (u && u !== de) { de = u; setTimeout(() => { APP.tienda('pendientes'); if (cola[0]) llega(cola[0]); }, 4000); } }; alMover(mira); mira(); }

  return {
    pestanas, banda, sello, pronto,
    /** La pestaña de los packs. */
    html: () => `${vende && !dice ? '' : `<p class="pcn" role="${dice ? 'alert' : 'note'}">${dice || PRONTO}</p>`}
      <div class="pcg">${PACKS.map(carta).join('')}</div>
      <p class="pfn"><span>Los Cocotazos se gastan en la tienda: animales, ropa, auras, bailes y podios. No dan ventaja en las partidas. También se ganan con las misiones.</span>${vende ? ' <span>Los precios llevan los impuestos incluidos. Si eres menor de edad, pide permiso antes de comprar.</span>' : ''}</p>`,
    /** Al abrir la pestaña. */
    abre() { dice = ''; if (vende && PACKS.some((p) => !precios[p.id])) APP.tienda('precios:' + PACKS.map((p) => p.id).join(',')); },
    /** Se ha tocado un pack. */
    toca(id, caja) {
      if (!packDe(id) || va) return;
      if (vende) { g.sfx.tap(); compra(id); return; }
      g.sfx.error(); const n = caja.querySelector('.pcn'); if (n) { n.classList.remove('nx'); void n.offsetWidth; n.classList.add('nx'); n.scrollIntoView({ block: 'nearest' }); }
    },
  };
}
