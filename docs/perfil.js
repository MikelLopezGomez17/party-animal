// CoCo Party: las tres ventanas de una cuenta (el Perfil con sus logros, las misiones y la tienda) y el resumen al acabar la partida.
import { cocos, misDia, misSem, saldo, diasSeguidos, VALE } from './misiones.js';
import { retoHoy, vista as laMarca } from './marcas.js';
import { MINIGAMES } from './rules.js';
import { cartera, cambia, queda, enCuenta, dePartida, alMover, tienda, tiene, compra, logros, hecho, ojea, delMes, salidas } from './cartera.js';
import { RAREZA, HUECO, JUNTAS as POD, cosa, partesPo, juntaPo, soloPodio } from './catalogo.js';
import { titulo, loDa, LOGROS } from './logros.js';
import { marco, pinta as pintaMarcos } from './marcos.js';
import { MANO } from './calidad.js';
import { icon } from './iconos.js';
import { camara } from './movil.js';
import { vistas, CSSM } from './perfilmovil.js';
import { monta as montaPacks, CSSC } from './monedero.js';

// El Cocotazo: un coco brillante con el borde dorado
const DIB = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><radialGradient id='a' cx='.36' cy='.28' r='.85'><stop offset='0' stop-color='#e0a063'/><stop offset='.45' stop-color='#a5642f'/><stop offset='1' stop-color='#5e3114'/></radialGradient><linearGradient id='b' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff2a8'/><stop offset='.5' stop-color='#ffd23f'/><stop offset='1' stop-color='#f09a13'/></linearGradient></defs><circle cx='32' cy='33' r='28.5' fill='url(#b)' stroke='#1d1b3a' stroke-width='3'/><circle cx='32' cy='33' r='21.5' fill='url(#a)' stroke='#7a4319' stroke-width='1.6'/><g fill='none' stroke='#7b431b' stroke-width='1.7' stroke-linecap='round' opacity='.75'><path d='M15 40c5 7 12 11 20 11'/><path d='M13.500 32c2 3 4 5 7 7'/><path d='M50 41c-3 5-7 8-11 9'/><path d='M52 31c-1 3-3 6-6 8'/></g><g fill='#33180a'><ellipse cx='30' cy='30' rx='3.600' ry='4.300'/><ellipse cx='41' cy='30.500' rx='3.300' ry='4'/><ellipse cx='35.300' cy='39.500' rx='3.400' ry='4'/></g><path d='M17.500 27c2-6 6-10 12-11.500' fill='none' stroke='#fff' stroke-width='4.200' stroke-linecap='round' opacity='.92'/><path d='M53 3l2.300 6.700L62 12l-6.700 2.300L53 21l-2.300-6.700L44 12l6.700-2.300z' fill='#fff' stroke='#1d1b3a' stroke-width='1.800' stroke-linejoin='round'/><path d='M10 47l1.500 4.500L16 53l-4.500 1.500L10 59l-1.500-4.500L4 53l4.500-1.500z' fill='#fff' stroke='#1d1b3a' stroke-width='1.500' stroke-linejoin='round'/></svg>`;
const CSS = `
.coco{display:inline-block;width:1.3em;height:1.3em;vertical-align:-.3em;background:url("data:image/svg+xml,${encodeURIComponent(DIB)}") center/contain no-repeat}
.pflb{width:min(640px,100%);max-height:100%;overflow:auto;text-align:left}#pfl[data-q=mis] .pflb{width:min(600px,100%)}
/* La tienda ocupa casi toda la pantalla */
#pfl[data-q=tie]{padding:clamp(6px,1.8vmin,20px)}#pfl[data-q=tie] .pflb{width:min(1760px,100%);height:100%;align-content:start}
.pflb .hhead h2{flex:1;min-width:0}.pflb .hhead .pfco{color:var(--ink)}#pfl[data-q=tie] .hhead .pfco::after{content:"+";display:grid;place-items:center;width:22px;height:22px;margin:0 -4px 0 2px;box-sizing:border-box;border:2px solid var(--ink);border-radius:50%;background:var(--green);font:900 17px/1 Nunito,sans-serif;padding-bottom:2px}.pflb .hhead .pfco{padding:3px 10px 3px 5px;font-size:18px}.pflb .hhead .pfco .coco{width:26px;height:26px}#pfl:not([data-q=mis]):not([data-q=tie]) .hhead .pfco{display:none}
.pflb p{margin:0}.pflb .hhead{position:sticky;top:calc(var(--op)*-1);z-index:2;background:var(--paper);margin:-12px 0 -4px;padding:12px 0 6px}
@media (max-width:380px){.pfyo{gap:9px;flex-wrap:wrap}.pfyo>span:nth-child(2){flex:1 1 calc(100% - 70px)!important}.pfyo .pfco{width:100%;justify-content:center}.pfyo img,.pfyo .dot{width:54px!important;height:54px!important;border-radius:15px!important}.pfyo b{font-size:17px!important}.pfyo .pfco{padding:5px 10px 5px 6px!important;font-size:17px!important}.pfco .coco{width:26px!important;height:26px!important}.pfh{flex-wrap:wrap;gap:0 10px}.pfh small{text-align:left!important}}
.pfyo{display:flex;align-items:center;gap:12px;min-width:0}.pfyo img,.pfyo .dot{width:76px;height:76px;flex:none;border-radius:20px;border:3px solid var(--ink);object-fit:cover}
.pfyo b{display:block;font:400 23px/1.1 "Lilita One",sans-serif;overflow-wrap:anywhere}.pfyo>span:nth-child(2){flex:1;min-width:0}
.pfco{flex:none;display:flex;align-items:center;gap:7px;padding:7px 13px 7px 9px;border:3px solid var(--ink);border-radius:999px;background:#fff3c9;font:400 21px/1 "Lilita One",sans-serif}.pfco .coco{width:32px;height:32px}
.pfh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:4px}.pfh h3{margin:0;font:400 19px "Lilita One",sans-serif}.pfh small{font:800 11.5px Nunito,sans-serif;color:#56577a;text-align:right}
.pfl{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.pfm{display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 12px;padding:10px 12px;border:3px solid var(--ink);border-radius:14px;background:#f5f6ff}
.pfm.si{background:#d3f8e1;border-color:#12703a}.pfm>b{font:800 14px/1.25 Nunito,sans-serif}
.pfm .pr{font:400 16px/1 "Lilita One",sans-serif;white-space:nowrap;text-align:right}.pfm.si .pr{color:#0d4f29}
.pfm .ba{grid-column:1/3;display:flex;align-items:center;gap:10px;font:900 11.5px/1 Nunito,sans-serif;color:#56577a}
.pfm .ba i{flex:1;height:11px;border:2px solid var(--ink);border-radius:9px;background:#fff;overflow:hidden}.pfm .ba i::before{content:"";display:block;height:100%;width:var(--p);background:var(--blue)}
.pfm.nu .ba i::before{background:var(--pink)}.pfm.si .ba i::before{background:var(--green)}.pfm.si .ba{color:#0d4f29}
.pfm button{grid-column:1/3;justify-self:start;border:0;background:none;padding:4px 0;min-height:34px;font:900 12.5px Nunito,sans-serif;color:#1c5fd0;text-decoration:underline;text-underline-offset:3px}.pfm button.ya{color:#b01238}
.pfm.cof{background:#fff3c9;border-style:dashed}.pfm.cof.si{background:#d3f8e1;border-style:solid}
.pfr{display:grid;gap:7px;padding:10px 12px;border-radius:14px;background:#eef0fb}.pfr>b{font:800 13.5px/1.3 Nunito,sans-serif}
.pfr div{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.pfr span{display:grid;place-items:center;height:34px;border-radius:9px;border:2px solid #b9bbd6;background:#fff;font:900 11px/1 Nunito,sans-serif;color:#56577a}.pfr span.on{background:var(--yellow);border-color:var(--ink);color:var(--ink)}.pfr span .coco{width:16px;height:16px;vertical-align:-3px}
.pfre{display:flex;flex-wrap:wrap;align-items:center;gap:8px 13px;padding:10px 13px 10px 10px;border:3px solid var(--ink);border-radius:14px;background:var(--yellow)}.pfre.si{background:#d3f8e1;border-color:#12703a}.pfre img{flex:none;width:112px;height:auto;aspect-ratio:8/5;object-fit:cover;border:3px solid var(--ink);border-radius:11px;display:block}.pfre>div{display:grid;gap:2px;flex:1 1 130px;min-width:0}.pfre small{font:900 11.5px/1.2 Nunito,sans-serif}.pfre>div>b{font:400 17px/1.1 "Lilita One",sans-serif}.pfre .mrc{justify-content:flex-start;font-size:16px}.pfre .pr{font:400 17px/1 "Lilita One",sans-serif;white-space:nowrap}.pfre button{margin-left:auto}.pfre>em{font:400 15px/1 "Lilita One",sans-serif;color:#0d4f29}
.pfn{font:700 12px/1.35 Nunito,sans-serif;color:#56577a}.pfn.av{padding:9px 12px;border-radius:12px;background:#fff3c9;color:var(--ink)}
.pfin{width:100%;display:grid;gap:8px;text-align:left}.pfin .tot{display:flex;align-items:center;justify-content:center;gap:9px;padding:9px;border:3px solid var(--ink);border-radius:14px;background:var(--yellow);font:400 22px/1.1 "Lilita One",sans-serif}.pfin .tot .coco{width:36px;height:36px}
.pfin p{margin:0}.pfin .pfm{padding:8px 11px}.pfin .pfm.si .ba{display:none}.pfin .pfm>b{font-size:12.5px}.pfin .pfm .pr{font-size:14px}
.pfti{display:grid;grid-template-columns:repeat(auto-fill,minmax(134px,1fr));gap:10px}@media (max-width:360px){.pfti{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}
@media (min-width:620px){#pfl[data-q=tie] .pfti{gap:clamp(10px,1.2vw,18px)}#pfl[data-q=tie] .pfti.sem{grid-template-columns:repeat(4,minmax(0,1fr))}#pfl[data-q=tie] .pfti.nov{grid-template-columns:repeat(3,minmax(0,1fr))}#pfl[data-q=tie] .pfti.fij{grid-template-columns:repeat(auto-fill,minmax(clamp(134px,12vw,190px),1fr))}}
@media (min-width:620px) and (min-aspect-ratio:1/1){#pfl[data-q=tie] .pfti.sem .im,#pfl[data-q=tie] .pfti.nov .im{aspect-ratio:auto;height:22vh}#pfl[data-q=tie] .pfti.nov .im img:not(.mk){object-fit:contain}#pfl[data-q=tie] .pfti.nov .im .mk{width:auto;height:78%;aspect-ratio:1;margin:0 auto;position:relative;top:11%}#pfl[data-q=tie] .pfti.sem .im img:not(.mk){object-fit:contain}#pfl[data-q=tie] .pfti.sem .im .mk{width:auto;height:78%;aspect-ratio:1;margin:0 auto;position:relative;top:11%}}
@media (max-aspect-ratio:1/1){#pfl[data-q=tie] .pfpv{height:min(620px,56dvh)}}
/* El probador, con sitio a lo ancho: el animal a un lado y lo demás al otro */
@media (min-width:560px) and (min-aspect-ratio:1/1){#pflc[data-v]{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:center;gap:18px!important}#pflc[data-v] .pfpv{height:min(400px,calc(100dvh - 104px))}#pfl[data-q=tie] #pflc[data-v] .pfpv{height:calc(100dvh - 130px)}#pfl[data-q=tie] #pflc[data-v] .pfpi{width:min(460px,100%);justify-self:center}}
.pfit{position:relative;display:grid;justify-items:center;align-content:start;gap:4px;min-width:0;padding:7px 7px 9px;border:3px solid var(--ink);border-radius:17px;background:#fff;box-shadow:0 4px 0 var(--ink);color:var(--ink);text-align:center}
.pfit:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}
.pfit .im{width:100%;aspect-ratio:1;border-radius:11px;background:radial-gradient(circle at 50% 42%,#fff 10%,color-mix(in srgb,var(--r) 45%,#fff));overflow:hidden;display:block}.pfit .im img{width:100%;height:100%;object-fit:cover;display:block;animation:fadein .2s}
.pfit .im .mk{width:78%;height:78%;margin:11%;box-sizing:border-box;border-radius:20px}
.pfit b{font:400 15px/1.1 "Lilita One",sans-serif;overflow-wrap:anywhere}.pfra{max-width:100%;box-sizing:border-box;padding:2px 7px;border-radius:12px;border:2px solid var(--r);background:color-mix(in srgb,var(--r) 24%,#fff);color:var(--ink);font:900 11px/1.15 Nunito,sans-serif}
.pfit .pr{margin-top:auto;font:400 16px/1.1 "Lilita One",sans-serif}.pfit .pr.tuyo{color:#0d6b37}
.pfpv{position:relative;height:min(330px,42dvh);border:3px solid var(--ink);border-radius:18px;overflow:hidden;background:radial-gradient(circle at 50% 42%,#fff 10%,color-mix(in srgb,var(--r) 40%,#fff))}.pfpv canvas{width:100%;height:100%;display:block}
.pfpv .mk{position:absolute;inset:0;margin:auto;height:80%;aspect-ratio:1;box-sizing:border-box;border-radius:44px;object-fit:cover;--mg:clamp(16px,3dvh,24px)}
.pfpi{display:grid;gap:10px;justify-items:center;text-align:center}.pfpi h3{margin:0;font:400 25px/1.1 "Lilita One",sans-serif}.pfpi .btn{width:100%}.pfpi .btn[disabled]{opacity:1;background:#e4e6f3;color:#56577a}
@media (max-width:430px) and (min-width:381px){.pfyo{gap:9px}.pfyo img,.pfyo .dot{width:64px;height:64px}.pfyo b{font-size:19px}.pfco{padding:5px 10px 5px 7px;font-size:18px}.pfco .coco{width:26px;height:26px}}
.pftt{display:block;margin:2px 0 1px;font:900 12px/1.2 Nunito,sans-serif;color:#a8321a}
.pflo{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:3px 12px;padding:10px 12px;border:3px solid var(--ink);border-radius:14px;background:#f5f6ff}.pflo.si{background:#fff3c9}
.pflo>b{font:400 16px/1.15 "Lilita One",sans-serif}.pflo>small{grid-column:1;font:800 12px/1.3 Nunito,sans-serif;color:#56577a}.pflo.si>small{color:#5b4a14}
.pflo .im{grid-column:2;grid-row:1/4;width:86px;border:3px solid var(--ink);border-radius:14px;overflow:hidden;padding:0;background:radial-gradient(circle at 50% 42%,#fff 10%,#ffd3c4);font:900 11px/1.15 Nunito,sans-serif;color:var(--ink)}.pflo .im span{display:block;aspect-ratio:1}.pflo .im img{width:100%;height:100%;object-fit:cover;display:block}.pflo .im i{display:block;font-style:normal;padding:3px 2px 4px;border-top:2px solid var(--ink);background:#fff}
.pflo .ba{grid-column:1;display:flex;align-items:center;gap:10px;font:900 11.5px/1 Nunito,sans-serif;color:#56577a}.pflo .ba i{flex:1;height:11px;border:2px solid var(--ink);border-radius:9px;background:#fff;overflow:hidden}.pflo .ba i::before{content:"";display:block;height:100%;width:var(--p);background:var(--blue)}
.pflo .po{grid-column:1;justify-self:start;min-height:40px;padding:5px 13px;border:3px solid var(--ink);border-radius:12px;background:#fff;box-shadow:0 3px 0 var(--ink);font:400 14px/1.1 "Lilita One",sans-serif;color:var(--ink)}.pflo .po.on{background:var(--green);box-shadow:0 1px 0 var(--ink);transform:translateY(2px)}
.pfgo{display:flex;align-items:center;justify-content:center;gap:8px;width:100%}
`;
export const COCO = '<span class="coco" aria-hidden="true"></span>';
const falta = (q) => (q.h ? `${q.h} h ${q.m ? q.m + ' min' : ''}` : `${Math.max(1, q.m)} min`).trim();
const plural = (n, a, b) => (n === 1 ? a : b);

/** g: { esc, sfx, retrato(p, encuadre), previa(lienzo), perfil(), ponte(p), usuario(), edita(vuelve) }. Devuelve { abre, linea, resumen, boton }. */
export function monta(g) {
  const st = document.createElement('style'); st.textContent = (self.PAz || String)((MANO ? CSS + CSSM : CSS) + CSSC, 1); document.head.append(st);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'pfl';
  ov.innerHTML = `<div class="wrap panel optbox pflb" role="dialog" aria-modal="true" aria-labelledby="pflt"><div class="hhead"><h2 id="pflt"></h2><button class="pfco" id="pflm" type="button" data-ho="cocos"></button><button class="btn small" type="button" data-x>Cerrar</button>${MANO ? `<button class="btn small rojo volv" type="button" data-atras aria-label="Volver" hidden>${icon('atras')}</button>` : ''}</div><div id="pflc" style="display:grid;gap:12px"></div></div>`;
  document.body.append(ov);
  const caja = ov.querySelector('#pflc');
  const $m = ov.querySelector('#pflm');
  let seguro = -1, luego = 0;
  pintaMarcos();
  const TITULO = { log: 'Perfil', mis: 'Misiones', tie: 'Tienda' };
  let hoja = 'log';   // qué ventana es: el Perfil (con los logros), las misiones o la tienda
  let pes = 'sem';   // en la tienda: lo de la semana ('sem'), lo nuevo del mes ('nov') o los packs de Cocotazos ('cocos')
  let V = null;   // el probador: { x: lo que se mira, pide: falta confirmar, va: comprando, nuevo: recién comprado, mal: por qué no se ha podido }
  let previa = null, turno = 0;
  let lo = false;   // en el móvil los logros van en su propia pantalla, dentro del Perfil
  const TIPO = (x) => `${RAREZA[x.r].nm} · ${HUECO[x.k]}`;
  const vestido = (x) => { const p = g.perfil(); return POD.includes(x.k) ? { ...p, po: juntaPo({ ...partesPo(p.po), [x.k]: x.id }) } : { ...p, [x.k]: x.id }; };
  const foto = (x) => { const p = vestido(x); if (x.k === 'ba' || POD.includes(x.k)) return `<img src="${g.retrato(p, POD.includes(x.k) && x.k !== 'da' ? 'po' : x.k)}" alt="">`; if (x.k !== 'ma') return `<img src="${g.retrato(p, 'he'.includes(x.k) ? true : MANO && x.k === 'au' ? 'au' : 2)}" alt="">`; const m = marco(p); return `<img class="${m.c}" style="${g.esc(m.s)}--mg:calc(9.5*var(--bm,1px))" src="${g.retrato(p)}" alt="">`; };
  const puesto = (x) => (POD.includes(x.k) ? partesPo(g.perfil().po)[x.k] : g.perfil()[x.k]) === x.id;
  const tiendaHtml = (q) => `${CC.pestanas(pes, q)}
      ${pes === 'cocos' ? CC.html() : `${CC.banda(pes)}${rejilla(pes === 'nov' ? delMes().l : tienda(), pes)}
      <p class="pfn">${pes === 'nov' ? CC.pronto(pes) : ((l) => `Toca algo para probártelo antes de comprar. Lo que compras es para siempre y te lo pones en tu Perfil, en «Cambiar mi animal». Tienes ${l.filter((x) => tiene(x.id)).length} de ${l.length}; ${l.filter((x) => x.r === 'g').length} solo salen de los logros.${CC.pronto(pes) && ` <span>${CC.pronto(pes)}</span>`}`)(salidas())}</p>`}`;
  const rejilla = (l, c) => `<div class="pfti ${c}">${l.map((x) => `<button class="pfit" type="button" data-ver="${x.id}" style="--r:${RAREZA[x.r].co}"><span class="im"></span>${c === 'sem' ? CC.sello(x) : ''}<b>${g.esc(x.nm)}</b><span class="pfra">${TIPO(x)}</span><span class="pr${tiene(x.id) ? ' tuyo' : ''}">${puesto(x) ? 'Lo llevas puesto' : tiene(x.id) ? '✓ Ya es tuyo' : `${x.v.toLocaleString('es-ES')} ${COCO}`}</span></button>`).join('')}</div>`;
  const logrosHtml = () => {
    const l = logros(), ti = g.perfil().ti;
    return `<div class="pfh"><h3>Logros</h3><small>${l.filter((x) => x.ok).length} de ${l.length}</small></div>
      <p class="pfn">Retos largos, sin prisa. Cada uno te da un título para poner bajo tu nombre y cinco, además, algo que no se vende. Cuenta también lo que ya habías jugado.</p>
      ${[...l].sort((a, b) => b.ok - a.ok).map((x) => `<div class="pflo${x.ok ? ' si' : ''}"><b>${x.ok ? '✓ ' : ''}${g.esc(x.nm)}</b><small>${g.esc(x.x)}${x.ok ? '' : `. Título: «${g.esc(x.ti)}»`}</small>${x.ok ? `<button class="po${ti === x.id ? ' on' : ''}" type="button" data-ti="${x.id}" aria-pressed="${ti === x.id}">${ti === x.id ? '✓ ' : ''}«<span>${g.esc(x.ti)}</span>»</button>` : `<span class="ba" role="img" aria-label="Llevas ${x.c} de ${x.n}"><i style="--p:${Math.round(100 * x.c / x.n)}%"></i>${x.c.toLocaleString('es-ES')} de ${x.n.toLocaleString('es-ES')}</span>`}${x.da ? `<button class="im" type="button" data-ver="${x.da.id}" aria-label="Ver el premio: ${g.esc(x.da.nm)}"><span></span><i>${g.esc(x.da.nm)}</i></button>` : ''}</div>`).join('')}`;
  };
  const CC = montaPacks({ esc: g.esc, sfx: g.sfx, COCO, pinta: () => { if (abierto() && !V) pinta(); }, fiesta: () => (abierto() ? ov.firstElementChild : null) });
  const M = MANO ? vistas(g, { COCO, puesto, falta, reto: () => reto(), CC }) : null;
  // La cabecera del móvil: «Cerrar» en la pantalla principal (rojo en la tienda) y una flecha roja para volver en las de dentro
  function cabeza() {
    if (!M) return;
    const den = !!V || lo, x = ov.querySelector('[data-x]'), a = ov.querySelector('[data-atras]');
    x.hidden = den; a.hidden = !den; x.classList.toggle('rojo', hoja === 'tie'); ov.dataset.s = lo && !V ? 'lo' : V ? 'v' : '';
    ov.querySelector('#pflt').textContent = lo ? 'Logros' : TITULO[hoja];
  }
  // Los dibujos, de uno en uno para no parar el móvil
  function rellena() {
    const yo = ++turno, l = [...caja.querySelectorAll('[data-ver]')];
    const paso = () => { if (yo !== turno || !l.length || !abierto()) return; const e = l.shift(), x = cosa(e.dataset.ver); if (x) e.querySelector('span').innerHTML = foto(x); requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }
  const VE = { h: [0.72, 0.42], e: [0.6, 0.3], n: [0.68, 0.05], ro: [0.84, -0.12], ma: [0.64, 0.14], au: [1.12, 0] };   // por dónde empieza la cámara según lo que se mira
  function mira(x) {
    V = { x }; turno++;
    caja.dataset.h = 'probador'; caja.dataset.v = 1; delete caja.dataset.lo; cabeza();
    if (M) {
      caja.innerHTML = M.probador(x, vestido(x)); ov.firstElementChild.scrollTop = 0; sueltaPrevia();
      try { previa = g.previa(caja.querySelector('canvas')).mano(); prueba(x); previa.encuadra(VE[x.k] || [1, 0]); camara(caja.querySelector('.mvpv'), () => previa); }
      catch (e) { console.warn(e); caja.querySelector('.mvpv').innerHTML = foto(x); }
      pie(); return;
    }
    caja.innerHTML = `<div class="pfpv" style="--r:${RAREZA[x.r].co}">${x.k === 'ma' ? foto(x).replace('--mg:calc(9.5*var(--bm,1px))', '') : `<canvas aria-label="${g.esc(`Tu animal con ${x.nm}`)}"></canvas>`}</div><div class="pfpi" style="--r:${RAREZA[x.r].co}"></div>`;
    ov.firstElementChild.scrollTop = 0;
    sueltaPrevia();
    if (x.k !== 'ma') { try { previa = g.previa(caja.querySelector('canvas')); prueba(x); } catch (e) { console.warn(e); caja.querySelector('.pfpv').innerHTML = foto(x); } }
    pie();
  }
  // El animal con lo que se mira puesto. Con un podio se aleja para que se vea entero, y con un dado lo hace rodar por encima
  function prueba(x) { const p = vestido(x), da = x.k === 'da', pod = POD.includes(x.k) && !da; previa.setProfile(pod ? { ...p, po: soloPodio(p.po) } : da ? { ...p, po: '' } : p); previa.modo(x.k === 'ba' ? x.id : '', pod, da ? x.id : ''); }
  function sueltaPrevia() { try { previa?.dispose(); } catch { /* */ } previa = null; }
  function pie() {
    const e = caja.querySelector('.pfpi'), c = cartera(); if (!e || !V || !c) return;
    const x = V.x, hay = saldo(c), mio = tiene(x.id), falta = x.v - hay;
    const h = `<h3>${V.nuevo ? '¡Es tuyo!' : g.esc(x.nm)}</h3><span class="pfra">${TIPO(x)}</span>
      ${mio ? (puesto(x) ? '<button class="btn green" type="button" disabled>Lo llevas puesto</button>' : '<button class="btn pink" type="button" data-pon>Ponérmelo</button>')
    : x.r === 'g' ? (([l]) => `<button class="btn" type="button" disabled>No se vende: se gana</button><p class="pfn">${g.esc(l.x)}. Llevas ${l.c.toLocaleString('es-ES')} de ${l.n.toLocaleString('es-ES')}.</p>`)(logros().filter((l) => l.id === loDa(x.id)?.id))
    : V.va ? '<button class="btn" type="button" disabled>Comprando…</button>'
      : falta > 0 ? `<button class="btn" type="button" disabled>Te faltan ${falta.toLocaleString('es-ES')} ${COCO}</button><button class="btn pink" type="button" data-ho="cocos"><span class="pfp0">${COCO}<span>Conseguir Cocotazos</span></span></button><p class="pfn">Cuesta ${cocos(x.v)}. Haz misiones para conseguir más.</p>`
        : `<button class="btn ${V.pide ? 'green' : 'pink'}" type="button" data-compra>${V.pide ? '¿Seguro? Toca otra vez' : `Comprar por ${x.v.toLocaleString('es-ES')} ${COCO}`}</button><p class="pfn">${V.pide ? `Te quedarán ${cocos(hay - x.v)}.` : `Tienes ${cocos(hay)}.`}</p>`}
      ${V.mal ? `<p class="pfn av" role="alert">${V.mal}</p>` : ''}
      ${M ? '' : `<button class="btn small" type="button" data-tienda>${V.nuevo ? 'Seguir mirando' : hoja === 'log' ? 'Volver al Perfil' : 'Volver a la tienda'}</button>`}`;
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  async function paga() {
    const x = V.x, v = V, antes = logros().filter((l) => l.ok).length; Object.assign(V, { va: true, pide: false, mal: '' }); pie();
    const no = await compra(x.id); v.va = false;
    if (!no && logros().filter((l) => l.ok).length > antes) v.mal = '¡Y además tienes un logro nuevo! Míralo en tu Perfil.';
    if (no) v.mal = no === 'red' ? 'Ahora mismo no hay conexión. Prueba otra vez dentro de un momento.' : no === 'falta' ? 'No te llegan los Cocotazos.' : no === 'correo' ? 'Antes de comprar, confirma tu correo: toca el enlace que te hemos mandado. Si no lo ves, pide otro en «Mi cuenta».' : no === 'retirado' ? 'La tienda acaba de cambiar y esto ya no está. Volverá más adelante.' : 'Ahora mismo no se puede comprar. Prueba más tarde.';
    else v.nuevo = true;
    if (V !== v || !abierto()) return;
    if (no) g.sfx.bad(); else { g.sfx.win(); if (previa) previa.cheer = 1.5; }
    pie();
  }

  const fila = (m, o = {}) => `<li class="pfm${m.ok ? ' si' : ''}${o.nueva ? ' nu' : ''}"><b>${g.esc(m.x)}</b><span class="pr">${m.ok ? '✓ ' : ''}+${m.v} ${COCO}</span><span class="ba" role="img" aria-label="${m.ok ? 'Hecha' : `Llevas ${m.c} de ${m.n}`}"><i style="--p:${Math.round(100 * m.c / m.n)}%"></i>${m.ok ? '¡Hecha!' : `${m.c} de ${m.n}`}</span>${o.boton || ''}</li>`;
  function pinta() {
    const c = cartera(); if (!c) { cierra(true); return; }
    if (pes === 'nov' && !delMes()) pes = 'sem';   // se ha acabado el mes con la tienda abierta
    if (V) { if (M) { $m.innerHTML = `${COCO}${saldo(c).toLocaleString('es-ES')}`; } pie(); return; }
    if (M) {
      cabeza(); delete caja.dataset.v; if (lo) caja.dataset.lo = 1; else delete caja.dataset.lo; caja.className = hoja === 'mis' ? 'pmmis' : '';
      $m.innerHTML = `${COCO}${saldo(c).toLocaleString('es-ES')}`; $m.setAttribute('aria-label', `Tienes ${cocos(saldo(c))}`);
      const h = lo ? M.logros() : hoja === 'tie' ? CC.pestanas(pes, queda()) + (pes === 'cocos' ? CC.html() : M.tienda(pes)) : hoja === 'mis' ? M.misiones(c, seguro) : M.perfil(c);
      if (caja.dataset.h !== h) { const fx = [...caja.querySelectorAll('.pmfr')].map((e) => e.scrollLeft); caja.dataset.h = h; caja.innerHTML = h; caja.querySelectorAll('.pmfr').forEach((e, i) => { e.scrollLeft = fx[i] || 0; }); if (lo || hoja === 'tie') rellena(); }
      return;
    }
    const p = g.perfil(), im = g.retrato(p), mk = marco(p), q = queda(), hoy = misDia(c), sem = misSem(c), hechas = hoy.filter((m) => m.ok).length, r = diasSeguidos(c), en = r ? ((r - 1) % 7) + 1 : 0;
    const cof = { x: 'Cofre del día: haz las tres', v: VALE.cofre, n: 3, c: hechas, ok: hechas === 3 };
    $m.innerHTML = `${COCO}${saldo(c).toLocaleString('es-ES')}`; $m.setAttribute('aria-label', `Tienes ${cocos(saldo(c))}`); delete caja.dataset.v;
    const h = `${hoja !== 'log' ? '' : `<div class="pfyo">${im ? `<img class="${mk.c}" src="${im}" alt="" style="${g.esc(mk.s)}">` : `<span class="dot" style="background:${g.esc(p.co)}"></span>`}<span><b>${g.esc(p.nm)}</b>${g.usuario() === p.nm ? '' : `<small class="pfn">${g.esc(g.usuario())}</small>`}${titulo(p.ti) ? `<span class="pftt">${g.esc(titulo(p.ti))}</span>` : ''}</span><span class="pfco" role="img" aria-label="Tienes ${cocos(saldo(c))}">${COCO}${saldo(c).toLocaleString('es-ES')}</span></div>
      <button class="btn pink" type="button" data-edita>Cambiar mi animal</button>`}
      ${hoja === 'tie' ? tiendaHtml(q) : hoja === 'log' ? logrosHtml() : `<div class="pfh"><h3>Misiones de hoy</h3><small>Nuevas en ${falta(q)}</small></div>
      <ul class="pfl">${hoy.map((m, i) => fila(m, { boton: !m.ok && c.p.s < 0 ? `<button type="button" data-cambia="${i}"${seguro === i ? ' class="ya"' : ''}>${seguro === i ? '¿Seguro? Solo una al día. Toca otra vez' : 'Cambiar por otra'}</button>` : '' })).join('')}${fila(cof).replace('class="pfm', 'class="pfm cof')}</ul>
      ${reto()}
      <div class="pfr"><b>${r ? `Llevas ${r} ${plural(r, 'día seguido', 'días seguidos')}` : 'Haz una misión cada día y suma días seguidos'}</b><div role="img" aria-label="Premio el día 3 y el día 7">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span class="${n <= en ? 'on' : ''}">${n === 3 ? `+${VALE.racha3}` : n === 7 ? `+${VALE.racha7}` : n}</span>`).join('')}</div></div>
      <div class="pfh"><h3>Misiones de la semana</h3><small>${q.dias === 1 ? 'Último día' : `Quedan ${q.dias} días`}</small></div>
      <ul class="pfl">${sem.map((m) => fila(m)).join('')}</ul>
      <p class="pfn">Se cobran solas. Cuentan al acabar cada ronda, también si juegas con bots. En el entrenamiento, no.</p>`}
      ${enCuenta() ? '' : '<p class="pfn av">De momento esto se guarda solo en este móvil. Pasará a tu cuenta en cuanto se pueda.</p>'}`;
    if (caja.dataset.h !== h) { caja.dataset.h = h; caja.innerHTML = h; if (hoja !== 'mis') rellena(); }
  }
  // El reto del día: se juega en el entrenamiento, en este mismo aparato
  const reto = () => { const R = retoHoy(g.cerrados?.() || []), m = MINIGAMES.find((x) => x.id === R.id); return `<div class="pfre${R.ok ? ' si' : ''}"><img src="./img/mini/${m.id}.png" alt="" width="320" height="200"><div><small>Reto del día</small><b>${g.esc(m.nm)}</b>${laMarca(m.id, R.v)}</div><span class="pr">${COCO}+${VALE.reto}</span>${R.ok ? '<em>Conseguido</em>' : document.documentElement.dataset.ap === 'tele' ? '' : '<button class="btn small pink" type="button" data-reto>Jugar</button>'}</div>`; };
  const abierto = () => ov.classList.contains('on');
  function cierra(calla) { if (!abierto()) return; if (calla !== true) g.sfx.close(); ov.classList.remove('on'); clearInterval(luego); seguro = -1; V = null; lo = false; turno++; sueltaPrevia(); caja.dataset.h = ''; caja.innerHTML = ''; }
  /** Abre una de las tres ventanas: 'log' (el Perfil), 'mis' o 'tie'. Sin cuenta no hay nada que enseñar y devuelve false. */
  function abre(q = 'log') {
    if (!cartera()) return false;
    hoja = q; pes = 'sem'; $m.disabled = q !== 'tie'; ov.dataset.q = q; ov.querySelector('#pflt').textContent = TITULO[q]; seguro = -1; V = null; lo = false; M?.limpia(); caja.dataset.h = ''; pinta(); ov.classList.add('on'); ov.firstElementChild.scrollTop = 0;
    clearInterval(luego); luego = setInterval(pinta, 20e3); ojea();   // por si se ha ganado o comprado algo con el otro aparato
    return true;
  }
  ov.onclick = (e) => {
    if (e.target === ov || e.target.closest('[data-x]')) return cierra();
    if (e.target.closest('[data-reto]')) { g.sfx.open(); cierra(true); g.reto(); return; }
    if (e.target.closest('[data-edita]')) { g.sfx.tap(); cierra(true); g.edita(() => abre()); return; }
    if (M) {
      if (e.target.closest('[data-logros]')) { g.sfx.open(); lo = true; pinta(); ov.firstElementChild.scrollTop = 0; return; }
      if (e.target.closest('[data-atras]') && !V) { g.sfx.close(); lo = false; pinta(); ov.firstElementChild.scrollTop = 0; return; }
      const f = e.target.closest('[data-fr],[data-fk],[data-sinf]');
      if (f) { g.sfx.tap(); if (f.dataset.sinf != null) M.limpia(); else if (f.dataset.fr != null) M.filtra('r', f.dataset.fr); else M.filtra('k', f.dataset.fk); pinta(); return; }
    }
    const ho = e.target.closest('[data-ho]'), pc = e.target.closest('[data-pc]');
    if (pc) { CC.toca(pc.dataset.pc, caja); return; }
    if (ho) { if (V) { V = null; sueltaPrevia(); caja.dataset.h = ''; } else if (pes === ho.dataset.ho) { g.sfx.tap(); return; } g.sfx.open(); pes = ho.dataset.ho; if (pes === 'cocos') CC.abre(); pinta(); ov.firstElementChild.scrollTop = 0; return; }
    const it = e.target.closest('[data-ver]');
    if (it) { g.sfx.open(); mira(cosa(it.dataset.ver)); return; }
    const ti = e.target.closest('[data-ti]');
    if (ti) { const p = { ...g.perfil() }; if (p.ti === ti.dataset.ti) delete p.ti; else p.ti = ti.dataset.ti; g.sfx.good(); g.ponte(p); pinta(); return; }
    if (e.target.closest('[data-tienda],[data-atras]')) { g.sfx.close(); const id = V?.x.id; V = null; sueltaPrevia(); caja.dataset.h = ''; pinta(); caja.querySelector(`[data-ver="${id}"]`)?.scrollIntoView({ block: 'center' }); return; }
    if (e.target.closest('[data-pon]')) { g.sfx.good(); g.ponte(vestido(V.x)); if (previa) previa.cheer = 1; V.nuevo = false; pie(); return; }
    if (e.target.closest('[data-compra]')) { if (V.va) return; if (V.pide) paga(); else { V.pide = true; V.mal = ''; g.sfx.tap(); pie(); } return; }
    const b = e.target.closest('[data-cambia]'); if (!b) return;
    const i = Number(b.dataset.cambia);
    if (seguro !== i) { seguro = i; g.sfx.tap(); } else { seguro = -1; g.sfx.pop(); cambia(i); }
    pinta();
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  alMover(() => { if (abierto()) pinta(); });

  return {
    abre,
    /** Lo que va debajo de «Perfil» en el inicio. */
    linea: () => { const c = cartera(); return c ? `${saldo(c).toLocaleString('es-ES')} ${COCO}` : ''; },
    /** Lo que se ve en el botón de las misiones del inicio. */
    hoy: () => { const c = cartera(); return c ? `${misDia(c).filter((m) => m.ok).length}/3` : ''; },
    boton: () => { const c = cartera(); if (!c) return ''; return `<button class="btn small pfgo" type="button" data-mis>${COCO}Misiones de hoy: ${misDia(c).filter((m) => m.ok).length} de 3</button>`; },
    /** El resumen del final de la partida: lo ganado y lo que falta. */
    resumen: (gid) => {
      const c = cartera(), d = c && dePartida(gid); if (!d) return '';
      const v = d.gana.reduce((a, x) => a + x.v, 0), an = d.antes;
      const suma = (l, a, vale) => l.map((m, i) => ({ m, mas: vale ? m.c - Math.min(m.n, a[i]) : 0 }));
      const l = [...suma(misDia(c), an.di, an.d === c.p.d && an.s === c.p.s), ...suma(misSem(c), an.se, an.w === c.p.w)];
      const hechas = l.filter((x) => x.m.ok && x.mas > 0), quedan = l.filter((x) => !x.m.ok);
      const extra = d.gana.filter((x) => x.q === 'cofre' || x.q === 'racha').map((x) => (x.q === 'cofre' ? `Cofre del día +${x.v}` : `${x.x} +${x.v}`));
      const lo = d.gana.filter((x) => x.q === 'logro').map((x) => LOGROS.find((l) => l.id === x.id)).filter((l) => l && hecho(l.id));
      return `<div class="pfin">${lo.map((l) => `<div class="pflo si"><b>¡Logro! ${g.esc(l.nm)}</b><small>Ya puedes llevar el título «${g.esc(l.ti)}»${l.da ? ` y ponerte ${l.da.k === 'ba' ? 'un baile' : 'algo en el podio'} que no se vende: ${g.esc(l.da.nm)}` : ''}.</small></div>`).join('')}<div class="tot">${v ? `${COCO}+${cocos(v)}` : 'Vas sumando misiones'}</div>${extra.length ? `<p class="pfn" style="text-align:center">${g.esc(extra.join(' · '))}</p>` : ''}${hechas.length ? `<ul class="pfl">${hechas.map((x) => fila(x.m)).join('')}</ul>` : ''}${quedan.length ? `<p class="pfn" style="margin:2px 0 0">Te ${plural(quedan.length, 'falta', 'faltan')}:</p><ul class="pfl">${quedan.map((x) => fila(x.m, { nueva: x.mas > 0 })).join('')}</ul>` : '<p class="pfn" style="text-align:center">¡Las tienes todas!</p>'}</div>`;
    },
  };
}
