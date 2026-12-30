// CoCo Party: cómo se ve el mando en el móvil y en la tablet durante la partida (lo que la tablet tiene distinto está en tablet.js): la tarjeta de arriba, los MS en su esquina, «Ver tablero» siempre fijo,
// los tres huecos de objetos, la clasificación, las reacciones y la ayuda. En los demás aparatos no se usa.
import { MANO } from './calidad.js';

const CSS = `
/* Dentro de la partida cada texto lleva 1 px más que en los menús (lo suma escala.js) */
body.enpart,#cmg{--mas:1px}
/* Los MS: una pastilla pequeña casi en la esquina. No se toca, así que nunca le quita un toque a los botones de al lado */
#cping{top:max(2px,env(safe-area-inset-top));right:max(4px,env(safe-area-inset-right));gap:3px;padding:0 6px 0 5px;border-radius:8px;line-height:17px;pointer-events:none;cursor:default}
#cping::after{display:none}
/* Con muesca o sin ella, la tarjeta empieza siempre por debajo de los MS, y nada se mete en los lados de la muesca con el móvil tumbado */
#ctrl.cgame{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
#ctabs{padding-left:max(4px,env(safe-area-inset-left));padding-right:max(4px,env(safe-area-inset-right))}
@media (orientation:portrait){body.hasping #ctrl.cgame .inner{padding-top:calc(max(2px,env(safe-area-inset-top)) + 22px)}}
/* Tarjeta de arriba: nombre y botones en una fila; puesto, vuelta y monedas en la otra */
#ctrl.cgame #cme{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto auto;align-items:center;gap:6px 10px;padding:8px 11px}
#ctrl.cgame #cme .pic,#ctrl.cgame #cme>.dot{grid-row:1/3}
#ctrl.cgame #cme .pic{width:68px;height:68px;border-radius:19px}
#ctrl.cgame #cme .nm{grid-column:2;font-size:25px;line-height:1.15}
/* Los botones, un pelín más pequeños que el dedo: lo que falta lo pone un borde invisible */
#ctrl.cgame #cme .gearb{width:39px;height:39px;border-radius:12px;padding:5px;position:relative}#ctrl.cgame #cme .gearb::after{content:"";position:absolute;inset:-8px -6px}body.bigb #ctrl.cgame #cme .gearb{width:46px;height:46px}
#ctrl.cgame #cme .mfil{grid-row:2;grid-column:2/-1;display:flex;align-items:center;gap:6px;min-width:0}
#ctrl.cgame #cme .rkb{font-size:12.8px;line-height:1.45;padding:0 8px;border-radius:9px}
#ctrl.cgame #cme .mo{margin-left:auto;font-size:25px;line-height:1.15}
@media (max-width:345px){#ctrl.cgame #cme{gap:4px 8px;padding:7px 9px}#ctrl.cgame #cme .pic{width:60px;height:60px}#ctrl.cgame #cme .nm{font-size:22px}#ctrl.cgame #cme .rkb{font-size:12px;padding:0 6px}#ctrl.cgame #cme .mo{font-size:22px}}
/* Las cinco pestañas: a «Clasificación» y «Reacciones» les toca más sitio, e Inicio sigue justo en el centro */
#ctabs [data-tab=obj]{flex:.78}#ctabs [data-tab=rk]{flex:1.24}#ctabs [data-tab=fx]{flex:1.17}#ctabs [data-tab=help]{flex:.85}
@media (max-width:345px){#ctabs button{letter-spacing:-.03em;padding-left:0;padding-right:0}#ctabs button.home{flex:1.02}#ctab .helpin .htabs{gap:3px}#ctab .helpin .htabs button{padding-left:0;padding-right:0;letter-spacing:-.02em}}
/* «Ver tablero», fijo encima del botón redondo de Inicio; lo que haya en la pantalla pasa por debajo y se desvanece antes de llegar */
#ctrl.conver #cview{position:fixed;z-index:6;left:0;right:0;bottom:calc(93px + max(4px,env(safe-area-inset-bottom)));margin:0 auto;box-sizing:border-box;width:min(536px,calc(100% - 24px));min-height:52px}
#ctabs::before{content:"";position:absolute;left:0;right:0;bottom:calc(100% + 3px);height:104px;background:linear-gradient(rgba(223,246,255,0),#dff6ff 30px);pointer-events:none;opacity:0}
#ctrl.conver #ctabs::before{opacity:1}
#ctrl.conver .inner{padding-bottom:calc(158px + max(4px,env(safe-area-inset-bottom)))}
/* El tapete, algo más pequeño: así caben debajo los avisos y las cartas */
#ctrl.cgame #cdice .dwrap{min-height:140px;gap:10cqw}#ctrl.cgame #cdice .dwrap:has(.d3:nth-child(2)) .d3{--s:clamp(50px,min(36cqw,68cqh),170px)}
/* El resultado sale donde estaba el aviso, en la misma fila: el tapete y los dados no cambian de tamaño al enseñarlo */
#ctrl.cgame #cdice .dlabel,#ctrl.cgame #cdice .dres{flex:none;display:grid;place-items:center;height:40px;min-height:0;line-height:1.1}
#ctrl.cgame #cdice .dres{order:-1}#ctrl.cgame #cdice .dres:empty,#ctrl.cgame #cdice.conres .dlabel{display:none}
#cdice.conres .dres{animation:respop .42s cubic-bezier(.3,1.5,.5,1)}@keyframes respop{from{transform:scale(.3);opacity:0}}
@media (orientation:portrait) and (max-height:620px),(max-height:480px){#ctrl.cgame #cdice .dwrap{min-height:88px}#ctrl.cgame #cdice .dlabel,#ctrl.cgame #cdice .dres{height:33px}#ctrl.cgame #cdice .dres{font-size:29px}}
@media (orientation:portrait){#ctrl.cgame #cdice{max-height:clamp(200px,47vh,400px);max-height:clamp(200px,47dvh,400px)}}
/* En tu turno, si llevas dos o tres objetos distintos van uno al lado del otro, sin la explicación: así se ven todos sin bajar */
#ctrl.cgame #cmain .row.varios.varios{display:grid;grid-template-columns:repeat(var(--k),minmax(0,1fr));gap:9px}
@media (orientation:portrait) and (max-height:720px){#ctrl.conobj #cdice.panel{padding:7px 10px 9px;gap:4px}#ctrl.cgame.conobj #cdice .dwrap{min-height:80px;padding:8px}#ctrl.cgame.conobj #cdice .dlabel,#ctrl.cgame.conobj #cdice .dres{height:28px}#ctrl.cgame.conobj #cmain{padding:8px 11px 10px;gap:5px}#cmain .varios .card-opt.hasic{padding:7px 4px;row-gap:4px}}
#cmain .varios .card-opt.hasic{position:relative;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:start;row-gap:6px;padding:9px 5px;text-align:center}
#cmain .varios .card-opt.hasic .cic{grid-row:auto}#cmain .varios .card-opt.hasic .sub{display:none}
#cmain .varios .card-opt.hasic>span:first-of-type{grid-column:1;align-self:center;white-space:normal;font-size:15px;line-height:1.1}#cmain .varios .card-opt.hasic .cpr{position:absolute;top:5px;right:5px;padding:0 7px}
@media (max-height:480px) and (orientation:landscape){#ctrl.conobj #cmain .antes{display:none}#ctrl.cgame.conobj #cmain{padding:9px}#ctrl.cgame #cmain .row.varios.varios{gap:7px}#cmain .varios .card-opt.hasic{grid-template-columns:auto minmax(0,1fr);column-gap:6px;align-items:center;padding:5px 6px;text-align:left}#cmain .varios .card-opt.hasic .cic{width:34px;height:34px;border-radius:11px}#cmain .varios .card-opt.hasic .cic svg{width:26px;height:26px}#cmain .varios .card-opt.hasic>span:first-of-type{grid-column:2;font-size:13px}}
/* Objetos: los tres huecos, uno por fila y de lado a lado */
.inv.filas{grid-template-columns:minmax(0,1fr);gap:12px}
.inv.filas .icard{grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;justify-items:start;align-content:center;gap:3px 15px;box-sizing:border-box;min-height:106px;padding:12px 16px;text-align:left}
.inv.filas .cic{grid-row:1/3;align-self:center}
.inv.filas .icard b{grid-column:2;align-self:end;font-size:21px}.inv.filas .icard span{grid-column:2;align-self:start;font-size:14.5px;line-height:1.3}
/* Clasificación */
#ctab .lrk{gap:11px}
#ctab .lrk .r{gap:10px;padding:12px 12px;border-radius:17px;font-size:22px}
#ctab .lrk .r img{width:58px;height:58px;border-radius:16px;border-width:3px}
#ctab .lrk .r .p{width:30px}#ctab .lrk .r .n{line-height:1.2;white-space:normal}#ctab .lrk .r small{font-size:14px}
#ctab .lrk .r .n>b{display:block;font:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:345px){#ctab .lrk .r{gap:7px;padding:10px 9px}#ctab .lrk .r .p{width:27px}#ctab .lrk .r img{width:49px;height:49px}#ctab .lrk .r small{font-size:12.5px}}
/* Reacciones: un apartado para cada cosa, uno debajo de otro */
#ctab.sueltas{gap:12px;padding:0;border:0;background:none;box-shadow:none}
#ctab .caja{display:grid;gap:10px;padding:12px 14px 15px}
#ctab .caja h3{margin:0;font:400 21px/1.1 "Lilita One",sans-serif}
#ctab .caja .emo{gap:8px}#ctab .caja .phr{gap:8px}#ctab .caja .phr button{padding:9px 13px}
/* La ayuda, igual que la de la pantalla principal */
#ctab .helpin{display:grid;gap:8px;text-align:left}
#ctab .helpin h3{font:400 20px "Lilita One",sans-serif;margin:8px 0 2px}
#ctab .helpin .rules{margin:0;padding-left:20px;display:grid;gap:4px}
#ctab .helpin .hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px}
#ctab .helpin .hgrid.wide{grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))}
#ctab .helpin .hitem{display:flex;gap:10px;align-items:center;border:2px solid #e3e4f2;border-radius:14px;padding:6px 8px}
#ctab .helpin .wide .hitem{align-items:start}
#ctab .helpin .hitem img{width:46px;height:46px;flex:none}
#ctab .helpin .hitem b{display:block;font:400 15px "Lilita One",sans-serif}
#ctab .helpin .hitem span{font-size:14px;line-height:1.35;color:#4a4870}
@media (orientation:portrait){
  /* Como en el menú: la ayuda se desliza dentro de su cuadro, con el título y las pestañas siempre arriba */
  #ctrl.enayuda{overflow:hidden}#ctrl.enayuda .inner{flex:1 1 0;min-height:0;height:100%}
  #ctrl.enayuda #ctab{flex:1 1 0;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;align-content:start;padding-top:0}
  #ctab .helpin>h2{position:sticky;top:0;z-index:2;margin:0;padding:12px 0 4px;background:var(--paper)}
  #ctab .helpin .htabs{top:42px;z-index:1;background:var(--paper)}
}
@media (max-height:480px) and (orientation:landscape){
  #ctab .helpin .htabs{position:static}
  #ctrl.cgame #cme{padding:6px 10px}#ctrl.cgame #cme .pic{width:56px;height:56px;border-radius:16px}
  #ctrl.cgame #cme .nm{font-size:22px}#ctrl.cgame #cme .gearb{width:36px;height:36px}#ctrl.cgame #cme .mo{font-size:22px}
  #ctrl.conver #cview{bottom:calc(54px + max(4px,env(safe-area-inset-bottom)));width:min(340px,46%);min-height:42px}
  #ctabs::before{height:58px;background:linear-gradient(rgba(223,246,255,0),#dff6ff 16px)}
  #ctrl.conver .inner{padding-bottom:112px}
  body.hasping #ctrl.cgame #cdice,#ctrl.cgame #cdice{height:calc(100dvh - 138px)}
  /* Junto al dado, las cartas van de una en una; y cuando no hay dado, la tarjeta ocupa todo el ancho en una sola fila */
  #ctrl.cgame:not(.ancha) #cmain .row{grid-template-columns:minmax(0,1fr)}
  #ctrl.cgame.ancha .inner>#cme{grid-column:1/-1!important;grid-row:1;grid-template-columns:auto auto minmax(0,1fr) auto auto auto;gap:4px 12px}
  #ctrl.cgame.ancha #cme .pic{grid-row:1;width:46px;height:46px;border-radius:14px}#ctrl.cgame.ancha #cme .mfil{grid-row:1;grid-column:3}
  .dgl{inset:-24px -9px -4px;width:calc(100% + 18px);height:calc(100% + 28px)}
  .inv.filas .icard{min-height:84px;padding:9px 15px}
}
/* Con los botones grandes de Opciones, las pestañas suben un poco más */
@media (min-height:481px){body.bigb #ctrl.conver #cview{bottom:calc(106px + max(4px,env(safe-area-inset-bottom)))}body.bigb #ctrl.conver .inner{padding-bottom:calc(192px + max(4px,env(safe-area-inset-bottom)))}body.bigb #ctabs::before{height:134px}}
@media (max-height:480px){body.bigb #ctrl.conver .inner{padding-bottom:128px}body.bigb #ctabs::before{height:74px}body.bigb #ctrl.cgame #cdice{height:calc(100dvh - 152px)}}
`;
if (MANO) { const s = document.createElement('style'); s.textContent = (self.PAz || String)(CSS, 1); document.head.append(s); }

/** Un apartado con su título (Reacciones). */
export const caja = (t, h) => `<section class="panel caja"><h3>${t}</h3>${h}</section>`;
