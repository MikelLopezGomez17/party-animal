// CoCo Party: cómo se ven en el móvil el Perfil, los Logros, la Tienda y las Misiones. Las compras y las cuentas siguen en perfil.js.
import { cocos, misDia, misSem, saldo, diasSeguidos, VALE } from './misiones.js';
import { queda, enCuenta, tienda, tiene, logros, delMes, salidas } from './cartera.js';
import { RAREZA, HUECO } from './catalogo.js';
import { titulo } from './logros.js';
import { marco } from './marcos.js';
import { icon, deQue } from './iconos.js';
import { CAMARA } from './movil.js';
import { TABLET, PC } from './calidad.js';

export const CSSM = `
#pfl{padding:8px}#pfl .pflb{--op:14px;width:min(620px,100%);max-height:100%;padding:var(--op) 14px 16px}
#pfl[data-q=tie] .pflb,#pfl[data-q=mis] .pflb,#pfl[data-s=lo] .pflb{width:100%;height:100%;align-content:start}
#pfl .hhead .pfco{display:none}#pfl[data-q=mis] .hhead .pfco,#pfl[data-q=tie] .hhead .pfco{display:flex}#pfl .hhead h2{font-size:24px}
.pmba{display:block;flex:1;min-width:0;height:13px;border:2px solid var(--ink);border-radius:9px;background:#fff;overflow:hidden}.pmba::before{content:"";display:block;height:100%;width:var(--p);border-radius:0 6px 6px 0;background:var(--b,var(--blue))}
.pmti{position:relative;flex:none;display:grid;place-items:center;width:54px;height:54px;border:3px solid var(--ink);border-radius:16px;background:var(--d,#fff)}.pmti>.icn{width:32px;height:32px}
.pmtk{position:absolute;right:-9px;bottom:-8px;display:grid;place-items:center;width:27px;height:27px;border:3px solid var(--ink);border-radius:50%;background:var(--green)}.pmtk .icn{width:16px;height:16px}
.pmpr{flex:none;display:inline-flex;align-items:center;gap:5px;padding:4px 11px 4px 5px;border:2px solid var(--ink);border-radius:999px;background:#fff3c9;font:400 16px/1 "Lilita One",sans-serif;white-space:nowrap}.pmpr .coco{width:22px;height:22px;vertical-align:0}.pmpr.tuyo{padding:5px 11px;background:#c9f5da}.pmpr.tuyo .icn{width:15px;height:15px}
.pmrl{display:inline-flex;align-items:center;gap:6px;padding:5px 11px 5px 8px;border-radius:999px;background:#e9ebf8;font:900 12.5px/1.1 Nunito,sans-serif}.pmrl .icn{width:17px;height:17px}
.pmh{display:flex;align-items:center;justify-content:space-between;gap:10px}.pmh h3{margin:0;font:400 20px/1.1 "Lilita One",sans-serif}
/* El Perfil */
.pmyo{--b:color-mix(in srgb,var(--c) 45%,#fff);display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:14px;padding:13px;border:3px solid var(--ink);border-radius:22px;background:#eef3ff;background:linear-gradient(130deg,var(--b),#fff 85%);box-shadow:0 4px 0 var(--ink)}
.pmyo>img,.pmyo>.dot{width:96px;height:96px;box-sizing:border-box;border:3px solid var(--ink);border-radius:24px;object-fit:cover}
.pmyo b{display:block;font:400 26px/1.05 "Lilita One",sans-serif;overflow-wrap:anywhere}.pmyo small{display:block;margin-top:2px;font:800 13.5px/1.2 Nunito,sans-serif;color:#3f4064;overflow-wrap:anywhere}.pmyo .pmpr{margin-top:9px;font-size:19px;padding:4px 14px 4px 5px}.pmyo .pmpr .coco{width:28px;height:28px}
.pmes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pmst{display:grid;gap:5px;padding:11px 12px;border:3px solid var(--ink);border-radius:18px;background:#dfecff}.pmst.g{background:#fff0b8}
.pmst span{display:flex;align-items:center;gap:8px;min-width:0}.pmst b{font:400 30px/1 "Lilita One",sans-serif}.pmst .icn{width:28px;height:28px}.pmst em{margin-left:auto;padding:4px 8px;border:2px solid var(--ink);border-radius:10px;background:#fff;font:400 15px/1 "Lilita One",sans-serif;white-space:nowrap}
.pmst small{font:900 13px/1.15 Nunito,sans-serif;color:#3f4064}
#pfl .btn.pmed{min-height:56px;font-size:20px}
.btn.pmlo{justify-content:flex-start;gap:12px;padding:9px 13px;text-align:left}.pmlo>.icn:first-child{width:32px;height:32px}.pmlo>span:nth-child(2){flex:1;min-width:0;display:grid;gap:6px}.pmlo>span:nth-child(2)>span{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.pmlo small{font:900 13px/1 Nunito,sans-serif;color:#3f4064}
/* Los logros */
.pmre{display:grid;gap:8px;padding:11px 13px;border:3px solid var(--ink);border-radius:18px;background:#d9f8e4}.pmre b{font:400 19px/1.1 "Lilita One",sans-serif}.pmre .pmba{height:16px;--b:var(--green)}.pmre small{font:800 12.5px/1.3 Nunito,sans-serif;color:#24513a}
.pmlg{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:13px;padding:11px;border:3px solid var(--ink);border-radius:18px;background:#eceef7}.pmlg .pmti{background:#fff;color:#7d7f9e;border-color:#7d7f9e}
.pmlg.si{background:#b9f3cf;box-shadow:0 4px 0 var(--ink)}.pmlg.si .pmti{color:var(--ink);border-color:var(--ink)}
.pmlg>span:nth-child(2){min-width:0;display:grid;gap:4px;justify-items:start}.pmlg b{font:400 18px/1.1 "Lilita One",sans-serif}.pmlg small{font:800 13px/1.3 Nunito,sans-serif;color:#4a4b6e}.pmlg.si small{color:#0f4a2a}
.pmlg .av{display:flex;align-items:center;gap:9px;width:100%;margin-top:2px;font:900 12.5px/1 Nunito,sans-serif;color:#4a4b6e}
.pmlg .po{min-height:40px;margin-top:3px;padding:5px 12px;border:3px solid var(--ink);border-radius:12px;background:#fff;box-shadow:0 3px 0 var(--ink);font:400 14.5px/1.1 "Lilita One",sans-serif;color:var(--ink);text-align:left}.pmlg .po.on{background:var(--green);box-shadow:0 1px 0 var(--ink);transform:translateY(2px)}
.pmlg .im{width:72px;padding:0;border:3px solid var(--ink);border-radius:14px;overflow:hidden;background:radial-gradient(circle at 50% 42%,#fff 10%,#ffd3c4);font:900 11px/1.15 Nunito,sans-serif;color:var(--ink)}.pmlg .im span{display:block;aspect-ratio:1}.pmlg .im img{width:100%;height:100%;object-fit:cover;display:block}.pmlg .im i{display:block;padding:4px 2px;border-top:3px solid var(--ink);background:#fff;font-style:normal}
/* La tienda */
.pmfr{display:flex;gap:5px;margin:0 -14px;padding:1px 14px 5px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}.pmfr::-webkit-scrollbar{display:none}
.pmch{flex:1 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:42px;padding:0 6px;border:3px solid var(--ink);border-radius:13px;background:#fff;box-shadow:0 3px 0 var(--ink);font:400 13.5px/1 "Lilita One",sans-serif;color:var(--ink)}.pmch i{flex:none;width:11px;height:11px;box-sizing:border-box;border-radius:50%;border:2px solid var(--ink);background:var(--r)}
.pmch.on{background:var(--yellow);box-shadow:0 1px 0 var(--ink);transform:translateY(2px)}.pmfr.k .pmch{flex:1 0 62px;flex-direction:column;gap:3px;min-height:60px;padding:5px 5px;font-size:12.5px}.pmfr.k .icn{width:26px;height:26px}
/* La franja del tema y las cosas van juntas: con la pantalla tumbada, a un lado los filtros y al otro esto (tablet.js) */
.pmdc{display:contents}#pflc>.pct{order:-2}.pmdc>.pcte{order:-1}
.pmgr{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:11px}
.pmit{--f:color-mix(in srgb,var(--r) 55%,#fff);grid-column:span 3;position:relative;display:grid;justify-items:center;align-content:start;gap:4px;min-width:0;padding:0 0 10px;border:3px solid var(--ink);border-radius:19px;overflow:hidden;background:#fff;box-shadow:0 4px 0 var(--ink);color:var(--ink);text-align:center}.pmit:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ink)}
.pmit .im{display:block;width:100%;aspect-ratio:1.18;border-bottom:3px solid var(--ink);background:#eef0fb;background:radial-gradient(circle at 50% 46%,#fff 6%,var(--f) 78%)}.pmit .im img{width:100%;height:100%;object-fit:contain;display:block;animation:fadein .2s}
.pmit .im .mk{width:auto;height:74%;aspect-ratio:1;margin:0 auto;position:relative;top:13%;box-sizing:border-box;border-radius:18px;object-fit:cover}
.pmit .ra{position:absolute;left:0;top:0;padding:5px 10px 5px 8px;border-right:3px solid var(--ink);border-bottom:3px solid var(--ink);border-bottom-right-radius:12px;background:#fff;background:var(--f);font:900 11.5px/1 Nunito,sans-serif}
.pmit>b{padding:3px 5px 0;font:400 16px/1.08 "Lilita One",sans-serif;overflow-wrap:anywhere}.pmit>small{padding:0 4px;font:800 12.5px/1.1 Nunito,sans-serif;color:#4a4b6e}.pmit .pmpr{margin-top:auto}
.pmit.c{grid-column:span 2}.pmit.c .im{aspect-ratio:.94;box-sizing:border-box;padding-top:15%}.pmit.c>b{font-size:14px}.pmit.c .pmpr{font-size:14.5px;padding-right:9px}
.pmit.l{grid-column:1/-1;grid-template-columns:47% minmax(0,1fr);grid-template-rows:1fr auto auto auto 1fr;justify-items:start;padding:0;text-align:left;background:linear-gradient(110deg,#fff8dc,#ffe28a);column-gap:14px}.pmit.l .im{grid-row:1/6;aspect-ratio:1.22;border-bottom:0;border-right:3px solid var(--ink)}
.pmit.l>b{grid-area:2/2;padding:0 8px 0 0;font-size:23px}.pmit.l>small{grid-area:3/2;padding:0}.pmit.l .pmpr{grid-area:4/2;margin-top:5px;font-size:18px}
.pmit.l::after{content:"";position:absolute;inset:0 auto 0 -40%;width:30%;background:linear-gradient(100deg,transparent,#fffa,transparent);animation:pmbri 4.5s ease-in-out infinite;pointer-events:none}@keyframes pmbri{0%,55%{left:-40%}100%{left:125%}}html[data-cal=bajo] .pmit.l::after{display:none}
.pmit.l .te{right:auto;left:calc(47% - 46px)}
.pmgr.fi .pmit:not(.l){grid-column:span 3}.pmgr.fi .pmit.c>b{font-size:16px}.pmgr.fi .pmit.c .im{aspect-ratio:1.18;padding-top:0}
.pmva{display:grid;gap:10px;justify-items:center;padding:26px 14px;border:3px dashed #a9abc9;border-radius:18px;text-align:center;font:800 14px/1.3 Nunito,sans-serif}
/* El probador */
#pfl[data-s=v] .pflb{width:100%;height:100%;grid-template-rows:auto minmax(0,1fr)}#pflc[data-v]{grid-template-rows:minmax(190px,1fr) auto;min-height:0}#pflc[data-v] .mvpv{--f:color-mix(in srgb,var(--r) 45%,#fff);min-height:0;background:#eef0fb;background:radial-gradient(circle at 50% 44%,#fff 8%,var(--f))}
.mvpv canvas.mk{position:absolute;inset:0;margin:auto;width:82%;height:auto;aspect-ratio:1;box-sizing:border-box;border-radius:44px;--mg:clamp(16px,3dvh,24px)}
.pmpi{display:grid;gap:9px}.pmpi .pfpi h3{font-size:27px}.pmpi .pfpi{gap:9px}
/* Las misiones */
.pfre{border-radius:18px;box-shadow:0 3px 0 var(--ink)}.pfre>div>b{font-size:18px}.pfre button{min-height:40px}.pmmis>.pfre{grid-column:1/-1}
.pmcf{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:13px;padding:13px;border:3px solid var(--ink);border-radius:20px;background:linear-gradient(120deg,#fff0ae,#ffd23f 70%);box-shadow:0 4px 0 var(--ink)}.pmcf.si{background:linear-gradient(120deg,#d9f8e4,#7ce3a6)}
.pmcf .pmti{width:66px;height:66px;border-radius:19px}.pmcf .pmti>.icn{width:42px;height:42px}.pmcf b{display:block;font:400 20px/1.1 "Lilita One",sans-serif}.pmcf small{font:800 13px/1.25 Nunito,sans-serif}
.pmse{display:flex;gap:6px;margin-top:6px}.pmse i{display:grid;place-items:center;width:28px;height:28px;box-sizing:border-box;border:3px solid var(--ink);border-radius:50%;background:#fff9}.pmse i.on{background:var(--green)}.pmse .icn{width:16px;height:16px}
.pmra{display:grid;gap:10px;padding:12px 10px;border:3px solid var(--ink);border-radius:18px;background:#e6ecff}.pmra>b{display:flex;align-items:center;gap:8px;padding:0 4px;font:400 17px/1.15 "Lilita One",sans-serif}.pmra>b .icn{width:26px;height:26px}
.pmdi{position:relative;display:grid;grid-template-columns:repeat(7,1fr);justify-items:center;gap:0}.pmdi::before,.pmdi::after{content:"";position:absolute;left:7.1%;top:16px;height:6px;border-radius:3px;background:#b9bcdc;width:85.8%}.pmdi::after{background:var(--ink);width:calc(85.8%*var(--e))}
.pmdi span{position:relative;z-index:1;display:grid;justify-items:center;gap:4px}.pmdi i{display:grid;place-items:center;box-sizing:border-box;width:37px;height:37px;border:3px solid #9496b8;border-radius:50%;background:#fff;font:900 14px/1 Nunito,sans-serif;font-style:normal;color:#5b5c80}.pmdi .on i{background:var(--yellow);border-color:var(--ink);color:var(--ink)}.pmdi .p i{border-radius:12px}.pmdi .icn{width:21px;height:21px}
.pmdi small{display:flex;align-items:center;gap:2px;font:900 12px/1 Nunito,sans-serif;min-height:15px}.pmdi small .coco{width:15px;height:15px;vertical-align:0}
.pmls{display:grid;gap:10px;margin:0;padding:0;list-style:none}
.pmmi{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:9px 13px;padding:11px;border:3px solid var(--ink);border-radius:18px;background:#fff;box-shadow:0 3px 0 var(--ink)}.pmmi.si{background:#c9f5da}.pmmi.si .pmti{background:#fff}
.pmmi>b{font:800 15px/1.25 Nunito,sans-serif}.pmmi .av{grid-column:1/3;display:flex;align-items:center;gap:10px;font:900 13px/1 Nunito,sans-serif;color:#4a4b6e}.pmmi.si .av{display:none}
.pmmi .av:last-child{grid-column:1/-1}.pmmi button{justify-self:end;display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:4px 10px 4px 7px;border:2px solid var(--ink);border-radius:11px;background:#eef0fb;font:900 13px/1.1 Nunito,sans-serif;color:var(--ink);text-align:left}.pmmi button .icn{width:17px;height:17px}.pmmi button.ya{grid-column:1/-1;width:100%;justify-content:center;min-height:42px;border-width:3px;background:var(--pink);color:#fff}
@media (max-width:349px){.pmyo>img,.pmyo>.dot{width:78px;height:78px}.pmyo b{font-size:22px}.pmst b{font-size:25px}.pmst em{padding:3px 6px;font-size:13.5px}.pmlg .im{width:60px}.pmcf .pmti{width:54px;height:54px}.pmdi i{width:33px;height:33px}.pmdi::before,.pmdi::after{top:14px}.pmit.l>b{font-size:20px}}
@media (max-height:480px) and (min-width:540px){
#pfl .pflb{width:100%}#pfl[data-q=log]:not([data-s=lo]) #pflc{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}#pfl[data-q=log]:not([data-s=lo]) .pmyo{grid-row:1/4}#pfl[data-q=log]:not([data-s=lo]) #pflc>.pfn{grid-column:1/-1}
.pmgr{grid-template-columns:repeat(4,minmax(0,1fr))}.pmgr.nov{grid-template-columns:repeat(3,minmax(0,1fr))}.pmgr.nov .pmit .im,.pmgr.nov .pmit.c .im{aspect-ratio:1.9}.pmit.l .te{left:auto;right:7px}.pmit,.pmit.c,.pmit.l,.pmgr.fi .pmit:not(.l){grid-column:span 1}.pmit .im,.pmit.c .im,.pmgr.fi .pmit.c .im{aspect-ratio:1.5;padding-top:0}
.pmit.l{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;justify-items:center;padding:0 0 10px;text-align:center}.pmit.l .im{grid-row:auto;aspect-ratio:1.5;border-right:0;border-bottom:3px solid var(--ink)}.pmit.l>b,.pmit.l>small,.pmit.l .pmpr{grid-area:auto}.pmit.l>b{padding:3px 5px 0;font-size:16px}.pmit.l .pmpr{font-size:16px;margin-top:auto}
#pflc[data-lo]{grid-template-columns:repeat(2,minmax(0,1fr))}#pflc[data-lo] .pmre,#pflc[data-lo]>.pfn{grid-column:1/-1}
#pflc[data-v]{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:stretch}.pmfr .pmch{min-height:36px}.pmfr.k .pmch{flex-direction:row;gap:5px;min-height:40px}.pmfr.k .icn{width:20px;height:20px}#pflc[data-v] .pmpi{align-content:center;overflow:auto}.mvpv canvas.mk{width:auto;height:86%}.pmmis{grid-template-columns:repeat(2,minmax(0,1fr))}.pmmis>.pmh,.pmmis>.pmls,.pmmis>.pfn{grid-column:1/-1}.pmmis .pmls{grid-template-columns:repeat(3,minmax(0,1fr))}.pmmis .pmmi{align-content:start}}
`;
const num = (n) => Number(n).toLocaleString('es-ES'), pc = (c, n) => Math.min(100, Math.round((100 * c) / n));
const CORTO = { ...HUECO, pa: 'Adorno' };

/** g: lo de perfil.js · u: { COCO, puesto(x), falta(q), reto(), CC (monedero.js) } */
export function vistas(g, u) {
  const F = { r: '', k: '' };   // los filtros de la tienda
  const precio = (x) => (tiene(x.id) ? `<span class="pmpr tuyo">${icon('tick')}${u.puesto(x) ? 'Puesto' : 'Tuyo'}</span>` : `<span class="pmpr">${u.COCO}${num(x.v)}</span>`);
  const aviso = () => (enCuenta() ? '' : `<p class="pfn av">${TABLET ? 'De momento esto se guarda solo en esta tablet. Pasará a tu cuenta en cuanto se pueda.' : PC ? 'De momento esto se guarda solo en este ordenador. Pasará a tu cuenta en cuanto se pueda.' : 'De momento esto se guarda solo en este móvil. Pasará a tu cuenta en cuanto se pueda.'}</p>`);

  function perfil(c) {
    const p = g.perfil(), im = g.retrato(p), mk = marco(p), l = logros(), n = l.filter((x) => x.ok).length, ju = c.p.h?.parti || 0, ga = Math.min(ju, c.p.h?.victo || 0);
    return `<div class="pmyo" style="--c:${g.esc(p.co)}">${im ? `<img class="${mk.c}" src="${im}" alt="" style="${g.esc(mk.s)}">` : `<span class="dot" style="background:${g.esc(p.co)}"></span>`}<span><b translate="no">${g.esc(p.nm)}</b>${g.usuario() === p.nm ? '' : `<small translate="no">${g.esc(g.usuario())}</small>`}${titulo(p.ti) ? `<span class="pftt">${g.esc(titulo(p.ti))}</span>` : ''}<span class="pmpr" role="img" aria-label="Tienes ${cocos(saldo(c))}">${u.COCO}${num(saldo(c))}</span></span></div>
      <div class="pmes"><div class="pmst"><span>${icon('mando')}<b>${num(ju)}</b></span><small>Partidas jugadas</small></div><div class="pmst g"><span>${icon('copa')}<b>${num(ga)}</b><em>${ju ? Math.round((100 * ga) / ju) : 0} %</em></span><small>Partidas ganadas</small></div></div>
      <button class="btn pink pmed" type="button" data-edita>Cambiar mi animal</button>
      <button class="btn pmlo" type="button" data-logros>${icon('estrella')}<span><span><span>Logros</span><small>${n} de ${l.length}</small></span><span class="pmba" style="--p:${pc(n, l.length)}%;--b:var(--green)"></span></span>${icon('sig')}</button>${aviso()}`;
  }

  function losLogros() {
    const l = logros(), ti = g.perfil().ti, n = l.filter((x) => x.ok).length;
    return `<div class="pmre"><b>${n} de ${l.length} conseguidos</b><span class="pmba" style="--p:${pc(n, l.length)}%"></span><small>Cada logro te da un título para poner bajo tu nombre. Cinco dan, además, un premio que no se vende.</small></div>
      ${[...l].sort((a, b) => b.ok - a.ok || b.c / b.n - a.c / a.n).map((x) => `<div class="pmlg${x.ok ? ' si' : ''}"><span class="pmti">${icon(deQue(x.k))}${x.ok ? `<span class="pmtk">${icon('tick')}</span>` : ''}</span><span><b>${g.esc(x.nm)}</b><small>${g.esc(x.x)}</small>${x.ok
    ? `<button class="po${ti === x.id ? ' on' : ''}" type="button" data-ti="${x.id}" aria-pressed="${ti === x.id}">«<span>${g.esc(x.ti)}</span>»</button>`
    : `<small>Título: «${g.esc(x.ti)}»</small><span class="av" role="img" aria-label="Llevas ${num(x.c)} de ${num(x.n)}"><span class="pmba" style="--p:${pc(x.c, x.n)}%"></span>${num(x.c)} de ${num(x.n)}</span>`}</span>${x.da ? `<button class="im" type="button" data-ver="${x.da.id}" aria-label="${g.esc(x.da.nm)}"><span></span><i>${x.ok ? 'Tuyo' : 'Premio'}</i></button>` : ''}</div>`).join('')}`;
  }

  const carta = (x, de, s = '') => `<button class="pmit ${de}" type="button" data-ver="${x.id}" style="--r:${RAREZA[x.r].co}"><span class="im"></span><span class="ra">${RAREZA[x.r].nm}</span>${s}<b>${g.esc(x.nm)}</b><small>${CORTO[x.k]}</small>${precio(x)}</button>`;
  /** Lo nuevo del mes: el animal, a lo grande, y las otras cinco debajo, de lo más raro a lo más común. */
  function delNuevo() {
    const [an, ...l] = [...delMes().l].sort((a, b) => (b.k === 'an') - (a.k === 'an') || 'lerc'.indexOf(a.r) - 'lerc'.indexOf(b.r));
    return `<div class="pmdc">${u.CC.banda('nov')}<div class="pmgr nov">${carta(an, 'l')}${l.map((x, i) => carta(x, i < 2 ? 'r' : 'c')).join('')}</div></div><p class="pfn">${u.CC.pronto('nov')}</p>`;
  }
  function laTienda(cual) {
    if (cual === 'nov') return delNuevo();
    const todo = tienda(), ks = [...new Set(todo.map((x) => x.k))].sort((a, b) => Object.keys(HUECO).indexOf(a) - Object.keys(HUECO).indexOf(b));
    if (F.k && !ks.includes(F.k)) F.k = '';
    const l = todo.filter((x) => (!F.r || x.r === F.r) && (!F.k || x.k === F.k)), fi = F.r || F.k;
    const ch = (d, v, on, c) => `<button class="pmch${on ? ' on' : ''}" type="button" data-${d}="${v}" aria-pressed="${on}"${v && RAREZA[v] ? ` style="--r:${RAREZA[v].co}"` : ''}>${c}</button>`;
    return `<div class="pmfr" role="group" aria-label="Rareza">${ch('fr', '', !F.r, 'Todo')}${['c', 'r', 'e', 'l'].map((r) => ch('fr', r, F.r === r, `<i></i>${RAREZA[r].nm}`)).join('')}</div>
      <div class="pmfr k" role="group" aria-label="Categoría">${ch('fk', '', !F.k, `${icon('todo')}Todo`)}${ks.map((k) => ch('fk', k, F.k === k, `${icon(k)}${CORTO[k]}`)).join('')}</div>
      <div class="pmdc">${u.CC.banda('sem')}${l.length ? `<div class="pmgr${fi ? ' fi' : ''}">${l.map((x) => carta(x, x.r, u.CC.sello(x))).join('')}</div>`
    : '<div class="pmva"><span>Esta semana no hay nada así.</span><button class="btn small" type="button" data-sinf>Quitar los filtros</button></div>'}</div>
      <p class="pfn">Cada lunes cambian las ocho cosas. Lo que compras es para siempre y te lo pones en tu Perfil, en «Cambiar mi animal». Tienes ${salidas().filter((x) => tiene(x.id)).length} de ${salidas().length}.${u.CC.pronto('sem') && ` <span>${u.CC.pronto('sem')}</span>`}</p>`;
  }

  const mision = (m, d, o = '') => `<li class="pmmi${m.ok ? ' si' : ''}" style="--d:${d}"><span class="pmti">${icon(deQue(m.k))}${m.ok ? `<span class="pmtk">${icon('tick')}</span>` : ''}</span><b>${g.esc(m.x)}</b><span class="pmpr">${u.COCO}+${m.v}</span><span class="av" role="img" aria-label="${m.ok ? 'Hecha' : `Llevas ${m.c} de ${m.n}`}"><span class="pmba" style="--p:${pc(m.c, m.n)}%;--b:${m.ok ? 'var(--green)' : 'var(--pink)'}"></span>${m.ok ? '¡Hecha!' : `${m.c} de ${m.n}`}</span>${o}</li>`;
  function lasMisiones(c, seguro) {
    const q = queda(), hoy = misDia(c), sem = misSem(c), n = hoy.filter((m) => m.ok).length, r = diasSeguidos(c), en = r ? ((r - 1) % 7) + 1 : 0, D = ['#c9f5da', '#fff0b8', '#ffd0de'];
    return `<div class="pmcf${n === 3 ? ' si' : ''}"><span class="pmti">${icon('cofre')}</span><span><b>Cofre del día</b><small>${n === 3 ? '¡Abierto! Mañana, otro' : 'Haz las tres misiones de hoy'}</small><span class="pmse" role="img" aria-label="Llevas ${n} de 3">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${i < n ? icon('tick') : ''}</i>`).join('')}</span></span><span class="pmpr">${u.COCO}+${VALE.cofre}</span></div>
      <div class="pmra"><b>${icon('llama')}<span>${r ? `Llevas ${r} ${r === 1 ? 'día seguido' : 'días seguidos'}` : 'Haz una misión cada día y suma días seguidos'}</span></b><div class="pmdi" role="img" aria-label="Premio el día 3 y el día 7" style="--e:${en > 1 ? (en - 1) / 6 : 0}">${[1, 2, 3, 4, 5, 6, 7].map((i) => { const v = i === 3 ? VALE.racha3 : i === 7 ? VALE.racha7 : 0; return `<span class="${i <= en ? 'on' : ''}${v ? ' p' : ''}"><i>${i <= en ? icon('tick') : v ? icon('regalo') : i}</i><small>${v ? `+${v}${u.COCO}` : ''}</small></span>`; }).join('')}</div></div>
      <div class="pmh"><h3>Misiones de hoy</h3><span class="pmrl">${icon('reloj')}Nuevas en ${u.falta(q)}</span></div>
      <ul class="pmls">${hoy.map((m, i) => mision(m, D[i], !m.ok && c.p.s < 0 ? `<button type="button" data-cambia="${i}"${seguro === i ? ' class="ya"' : ''}>${icon('cambia')}<span>${seguro === i ? '¿Seguro? Solo una al día. Toca otra vez' : 'Cambiar'}</span></button>` : '')).join('')}</ul>
      ${u.reto()}
      <div class="pmh"><h3>Misiones de la semana</h3><span class="pmrl">${icon('dias')}${q.dias === 1 ? 'Último día' : `Quedan ${q.dias} días`}</span></div>
      <ul class="pmls">${sem.map((m) => mision(m, '#cfe3ff')).join('')}</ul>
      <p class="pfn">Se cobran solas. Cuentan al acabar cada ronda, también si juegas con bots. En el entrenamiento, no.</p>${aviso()}`;
  }

  return {
    perfil, logros: losLogros, tienda: laTienda, misiones: lasMisiones,
    /** El probador: el animal con lo que se mira puesto. Con un marco, el lienzo entero va enmarcado. */
    probador: (x, p) => { const m = x.k === 'ma' ? marco(p) : null; return `<div class="mvpv" style="--r:${RAREZA[x.r].co}"><canvas${m ? ` class="${m.c}" style="${g.esc(m.s)}"` : ''} aria-label="${g.esc(`Tu animal con ${x.nm}`)}"></canvas>${CAMARA}</div><div class="pmpi"><div class="pfpi" style="--r:${RAREZA[x.r].co}"></div></div>`; },
    filtra: (q, v) => { F[q] = v; }, limpia: () => { F.r = F.k = ''; },
  };
}
