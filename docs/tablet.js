// CoCo Party: las pantallas de la tablet y del ordenador. Son las mismas que las del móvil (movil.js, mandomovil.js, perfilmovil.js, editormovil.js y vitrina.js),
// un poco más grandes: la medida general la pone escala.js. Aquí está lo que cambia por tener más sitio. De pie se ven como en el móvil;
// tumbada, cada ventana se reparte a lo ancho para que quepa todo sin deslizar.
import { TABLET, PC } from './calidad.js';

const CSS = `
/* Inicio y Jugar */
#home .card{width:min(500px,100%);padding:21px;gap:13px}
#home .card .btn:not(.small){min-height:55px;font-size:20px}#home .card .btn.hbig{min-height:68px;font-size:31px}
#home .btn.hb{grid-template-columns:32px minmax(0,1fr) 32px}#home .btn.hb>.ic{width:28px;height:28px}
#home .card .btn.mjb{min-height:90px!important;font-size:24px}#home .btn.mjb>.ic{width:34px!important;height:34px!important}#home .btn .sub{font-size:13px}
#home .hphead h2{font-size:31px}
/* Opciones y Ajustes de la partida: de pie, una lista; tumbada, dos columnas (.tb2) */
.tb2,.tb2>div{display:grid;gap:13px;min-width:0}.tb2>div{align-content:start}.optbox .tb2>div>.orow:first-child{border-top:0}.tb2>div>.gsec:first-child{margin-top:0}
#opts>.optbox,#cset>.optbox,#gopt>.optbox{width:min(620px,100%)}#opts[data-w=home]>.optbox{height:auto;max-height:100%}
.orow .olab2 small{font-size:13px}.orow .seg .chip{min-width:58px;font-size:14px}.orow.idrow .seg{display:grid;grid-template-columns:repeat(5,minmax(min-content,1fr));gap:8px;width:100%}.orow.idrow .seg .chip{min-width:0;padding-left:5px;padding-right:5px}
.orow.apil .seg .chip{flex:1 0 auto}.orow .stepr{flex:none}#gopt .orow .seg{flex:none;flex-wrap:nowrap}
@media (orientation:landscape){
  #opts>.optbox,#cset>.optbox,#gopt>.optbox{width:min(1040px,100%)}
  .tb2{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:40px}
}
@media (orientation:landscape) and (max-height:640px){.tb2>div{gap:5px}.tb2>div>.lgbox{margin-top:5px}.optbox .tb2 .orow{padding-top:6px;padding-bottom:6px}#opts>.optbox,#cset>.optbox,#gopt>.optbox{padding-top:14px;padding-bottom:14px}}
/* Ayuda */
#help .helpbox{width:min(1000px,100%);padding:20px 24px}
#help .hitem span{font-size:13.5px;line-height:1.35}#help .hitem b{font-size:16.5px}#help .rules{font-size:15px;gap:6px}
.hq{grid-template-columns:repeat(6,minmax(0,1fr))}.hqc{grid-column:span 2;padding:16px 14px}.hqc:nth-child(n+4){grid-column:span 3}.hqc p{font-size:14px}
/* Perfil */
#pfl .pflb{width:min(640px,100%)}
@media (orientation:landscape){
  #pfl[data-q=log][data-s=""] .pflb{width:min(960px,100%)}
  #pfl[data-q=log][data-s=""] #pflc{grid-template-columns:minmax(0,.85fr) minmax(0,1fr);gap:14px 18px!important}
  #pfl[data-q=log][data-s=""] .pmyo{grid-row:1/4;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:center;gap:12px;padding:20px 16px;text-align:center}
  #pfl[data-q=log][data-s=""] .pmyo>img,#pfl[data-q=log][data-s=""] .pmyo>.dot{width:min(200px,34vh);height:min(200px,34vh);border-radius:34px;--mg:12px}
  #pfl[data-q=log][data-s=""] #pflc>.pfn{grid-column:1/-1}
  #pflc[data-lo]{grid-template-columns:repeat(2,minmax(0,1fr))}#pflc[data-lo] .pmre,#pflc[data-lo]>.pfn{grid-column:1/-1}
}
/* Tienda: tumbada, los filtros a un lado y las ocho cosas a la vista */
.pmit>b{font-size:17px}.pmit.c>b{font-size:15.5px}.pmch{font-size:15px}.pmfr.k .pmch{font-size:13.5px}
@media (orientation:landscape){
  #pfl[data-q=tie][data-s=""] #pflc{grid-template-columns:218px minmax(0,1fr);grid-template-rows:auto auto auto 1fr;gap:12px 20px!important;align-items:start}
  #pfl[data-q=tie] #pflc>.pct{grid-area:1/1;grid-template-columns:minmax(0,1fr);gap:8px}#pfl[data-q=tie] .pct button{flex-direction:row;justify-content:flex-start;min-height:46px;padding:3px 12px;gap:9px;text-align:left}#pfl[data-q=tie] #pflc>.pcn{grid-area:2/1}#pfl[data-q=tie] #pflc>.pcg{grid-area:1/2/5/3}.pcc .im svg{height:clamp(96px,18.2vh,240px)}#pfl[data-q=tie] #pflc>.pmfr{grid-area:2/1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 8px;margin:0;padding:0 0 4px;overflow:visible}
  #pfl[data-q=tie] #pflc>.pmfr.k{grid-area:3/1}#pfl[data-q=tie] .pmfr .pmch:first-child{grid-column:1/-1}#pfl[data-q=tie] .pmfr .pmch{min-height:38px;padding:3px 5px}
  #pfl[data-q=tie] .pmfr.k .pmch{flex-direction:row;justify-content:flex-start;gap:4px;padding:3px 4px}#pfl[data-q=tie] .pmfr.k .pmch:first-child{justify-content:center}.pmfr.k .icn{width:24px;height:24px}
  #pfl[data-q=tie] #pflc>.pfn{grid-area:4/1}#pfl[data-q=tie] #pflc>.pmdc{grid-area:1/2/5/3;display:grid;gap:12px;align-content:start}
  .pmgr{grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.pmit,.pmit.c,.pmit.l,.pmgr.fi .pmit:not(.l){grid-column:span 1}.pmit .im,.pmit.c .im,.pmgr.fi .pmit.c .im{aspect-ratio:auto;height:calc((100vh - 405px)/2);min-height:104px;padding-top:0}.pmit.c>b{font-size:17px}.pmgr.nov{grid-template-columns:repeat(3,minmax(0,1fr))}.pmit.l .te{left:auto;right:7px}
  .pmit.l{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;justify-items:center;padding:0 0 10px;text-align:center}.pmit.l .im{grid-row:auto;aspect-ratio:auto;border-right:0;border-bottom:3px solid var(--ink)}.pmit.l>b,.pmit.l>small,.pmit.l .pmpr{grid-area:auto}.pmit.l>b{padding:3px 5px 0;font-size:17px}.pmit.l .pmpr{font-size:16px;margin-top:auto}
  #pflc[data-v]{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:stretch;gap:22px!important}#pflc[data-v] .pmpi{align-content:center;overflow:auto}.mvpv canvas.mk{width:auto;height:84%}.pmpi .pfpi h3{font-size:32px}.pmpi .pfpi{gap:13px}.pmpi .btn{min-height:58px;font-size:20px}
}
/* Misiones: tumbada, el cofre y los días seguidos juntos y las misiones de tres en tres */
#pfl[data-q=mis]>.pflb{height:auto;max-height:100%}
@media (orientation:landscape){
  .pmmis{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px!important}.pmmis>.pmh,.pmmis>.pmls,.pmmis>.pfn{grid-column:1/-1}.pmmis>.pmh{margin-top:6px}
  .pmmis .pmls{grid-template-columns:repeat(3,minmax(0,1fr));gap:13px}.pmmis .pmmi{align-content:space-between;padding:14px}
}
/* El editor del animal y su ventana */
#edm .edmb{width:min(700px,100%);padding:14px 18px 18px}.edli{margin:0 -18px;padding-left:18px;padding-right:18px}.edf .v{font-size:19px}.edpie .btn{min-height:54px}
#edv .edvb{width:min(720px,100%);padding:14px 18px 0}.edvl{margin:0 -18px;padding-left:18px;padding-right:18px}.edvg:not(.ti){grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:11px}.edvc b{font-size:15.5px}.edvg.ti{grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
@media (orientation:landscape){
  #edm .edmb{width:min(1240px,100%);grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:18px}#edm .mvpv{grid-row:1/4}#edm .hhead,#edm .edli,#edm .edpie{grid-column:2}.edli{margin:0 -8px;padding:2px 8px 10px}
  #edv .edvb{width:min(1040px,100%)}#edv[data-k=co] .edvl{grid-template-rows:minmax(0,1fr);grid-template-columns:auto minmax(0,1fr);gap:20px}#edv[data-k=co] .edvr{align-self:center;width:min(260px,44vh)!important}
}
/* El mando en la partida. De pie, como en el móvil pero más ancho; tumbada, los datos y las cartas a la izquierda y los dados a la derecha */
#ctrl.cgame .inner{width:min(700px,100%);gap:12px;padding-bottom:104px}#ctrl.conver .inner{padding-bottom:calc(182px + max(4px,env(safe-area-inset-bottom)))}
#ctabs{padding-top:5px}#ctabs button{min-height:62px;font-size:14px;gap:2px}#ctabs button span{width:29px;height:29px}#ctabs button.home{min-height:66px}#ctabs button.home span{width:68px;height:68px;margin-top:-34px;padding:14px}#ctabs::before{height:124px}
#ctrl.conver #cview{bottom:calc(110px + max(4px,env(safe-area-inset-bottom)));width:min(676px,calc(100% - 24px));min-height:58px;font-size:20px}
#ctrl.cgame #cme{padding:10px 14px;gap:6px 13px}#ctrl.cgame #cme .pic{width:76px;height:76px}#ctrl.cgame #cme .nm{font-size:28px}#ctrl.cgame #cme .gearb{width:45px;height:45px;border-radius:13px;padding:6px}#ctrl.cgame #cme .rkb{font-size:14.4px}#ctrl.cgame #cme .mo{font-size:28px}
#cturn{font-size:20px;padding:8px 10px}#cmis{padding:9px 14px}#cmis b{font-size:16px}#cmis small{font-size:13px}#cmis .ic{width:40px;height:40px}#cmel{padding:10px 14px 14px;gap:9px}#cmel small{font-size:14px}#cmel button{font-size:16px;min-height:84px}#cmel button em{font-size:15px}
#ctrl.cgame #cdice .dwrap{gap:52px}#ctrl.cgame #cdice .dwrap:has(.d3:nth-child(2)) .d3{--s:clamp(60px,min(36cqw,62cqh),230px)}#ctrl.cgame #cdice .dwrap:has(.d3:nth-child(3)){gap:26px}
#cmain .row .btn small,#cmain .btn .sub{font-size:13.5px}
.inv.filas .icard{min-height:120px;padding:15px 20px}#ctab .lrk .r{padding:14px 16px}
@media (orientation:portrait){#ctrl.cgame #cdice{max-height:clamp(260px,46vh,580px);max-height:clamp(260px,46dvh,580px)}}
@media (orientation:landscape){
  #ctabs{padding-left:max(4px,calc(50% - 540px));padding-right:max(4px,calc(50% - 540px))}
  #ctrl.cgame .inner{width:min(1120px,100%)}
  #ctrl.cgame:not(.ancha) .inner{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);grid-template-rows:repeat(6,auto) 1fr;gap:12px 18px;align-content:start}
  #ctrl.cgame:not(.ancha) .inner>*{grid-column:1;align-self:start}
  #ctrl.cgame:not(.ancha) #cdice{grid-column:2;grid-row:1/-1;position:sticky;top:12px;height:calc(100dvh - 206px);max-height:640px}
  #ctrl.cgame:not(.ancha) .inner:has(#cdice[hidden]):has(#cmain .pos)>#cmain{grid-column:2;grid-row:1/-1}
  #ctrl.cgame.ancha #cmain .row{grid-template-columns:repeat(2,minmax(0,1fr))}#ctrl.cgame.ancha #cmain .row.nums{grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}#cmain .btn.num{min-height:104px;font-size:32px}.nums .nd img,.nums .nd .cic{width:46px;height:46px}
  #ctrl.conver #cview{width:min(500px,60%)}
  #ctab.sueltas{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}#ctab.sueltas .caja:nth-child(3){grid-column:2;grid-row:1/3;align-self:stretch;align-content:start}
  #ctrl.cgame #cmain:has(.finpo){grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:24px}#ctrl.cgame #cmain:has(.finpo)>*{grid-column:1}#ctrl.cgame #cmain:has(.finpo)>.finpo{grid-column:2;grid-row:1/span 6}
}
/* Con los «botones grandes» de Opciones */
body.bigb #ctabs button{font-size:16px;min-height:74px}body.bigb #ctabs button:not(.home) span{width:36px;height:36px}body.bigb #ctabs::before{height:136px}
body.bigb #ctrl.conver #cview{bottom:calc(122px + max(4px,env(safe-area-inset-bottom)));font-size:23px}body.bigb #ctrl.conver .inner{padding-bottom:calc(212px + max(4px,env(safe-area-inset-bottom)))}body.bigb #ctrl.cgame:not(.conver) .inner{padding-bottom:118px}
body.bigb #ctrl.cgame #cme .gearb{width:58px;height:58px}
@media (orientation:landscape){body.bigb #ctrl.cgame:not(.ancha) #cdice{height:calc(100dvh - 232px)}}
/* Unirse y la sala de espera */
#ctrl:not(.cgame) .inner{width:min(600px,100%)}
@media (orientation:landscape){
  #ctrl:not(.cgame) .inner:has(.lbtop){width:min(1000px,100%)}
  #cmain:has(.lbtop){grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,auto);gap:16px 26px;padding:20px 22px;align-items:center}#cmain:has(.lbtop)>h2{grid-column:1/-1}
  #cmain>.lbtop{grid-column:1;grid-row:2/4}#cmain>.lbpl{grid-column:2;grid-row:2}#cmain>.lbemo{grid-column:2;grid-row:3}#cmain>#crdy{grid-column:1;grid-row:4;min-height:70px}#cmain>.lbbt{grid-column:2;grid-row:4;flex-wrap:nowrap}
}
/* La pantalla que aloja: los botones de la esquina se tocan con el dedo, y el turno y la ronda se leen desde más lejos (estos van con la medida del tablero) */
.corner{gap:9px}.corner .btn{min-height:54px;min-width:60px;padding:6px 15px;font-size:17px}
.info{font-size:16px;padding:3px 13px;border-width:3px}#prompt{padding:10px 20px;gap:4px}#prompt h2{font-size:24px}#prompt .note{font-size:14px}
.rside{--f:clamp(19px,min(2vw,3.1vh) - 2px,34px);top:78px}
#mgi #mgtxt{font-size:clamp(15px,2.3vmin,19px)}#mgi #mghow{font-size:clamp(14px,2.1vmin,17px)}
/* Las letras pequeñas puestas a mano en alguna pantalla */
[style*="font-size:11px"],[style*="font-size:12px"]{font-size:14px!important}[style*="font-size:calc(11px"],[style*="font-size:calc(12px"]{font-size:14.5px!important}#cjl,#copen>.muted{font-size:15px!important}
/* Cuenta y textos legales. Al crear la cuenta con la tablet tumbada, los datos van en dos columnas y no hay que bajar */
body .ctab{width:min(540px,100%)}
.ctab .cf label,.ctab .cf legend,.ctab .cfe,.ctab .clis,.ctab .clegal,.ctab .clegal button,.ctab .cdiv,.ctab .cgv small{font-size:14px}.ctab .cfe button,.ctab .clk{font-size:15px}
.ctab .cf input,.ctab .cf select{min-height:50px;font-size:17px}
@media (orientation:landscape) and (min-width:860px){
  .ctab:has(#ct-repite):has(#ct-dia){width:min(900px,100%)}
  .ctab form:has(#ct-repite):has(#ct-dia){grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 24px;align-items:start}
  .ctab form:has(#ct-repite):has(#ct-dia)>:not(.cf){grid-column:1/-1}
  .ctab form:has(#ct-repite):has(#ct-dia)>[data-c=clave]{grid-row:span 2}
}
body #legal>.optbox{width:min(760px,100%)}.lgt p,.lgt li{font-size:15px}.lgt h3{font-size:20px}
/* Entrenamiento: el juego y el mando en la misma pantalla. «Pausa» y la barra del mando, para tocarlas con el dedo */
.trp>b{font-size:17px}.trp>small{font-size:13px}.trge p{font-size:15px}.trp .ech{font-size:14px}.trp img{width:52px;height:52px}.trr .mode b{font-size:17px}#trd .trdb{width:min(700px,100%)}.trt{grid-template-columns:minmax(150px,240px) 1fr}
body>#cmg .cmgt{min-height:50px;padding:5px 12px}body>#cmg .cmgt .tt{font-size:17px}body>#cmg .cmgt .tt small{font-size:13px}
@container cmg (min-width:341px){body.aqui #cmg .cmgt{min-height:52px;padding-left:124px!important}body.aqui #cmg .cmgt .tt{display:flex;flex-wrap:wrap;column-gap:8px;align-items:baseline;white-space:normal;line-height:1.15}body.aqui #cmg .cmgt .tt small{margin-left:0;white-space:nowrap}}
@media (orientation:portrait),(min-width:860px){body.aqui #trsal{min-height:38px;padding:3px 14px;font-size:15px}}
@media (orientation:portrait){body.aqui #trsal{top:calc(100% - var(--mdo) + 9px)}}
@media (orientation:landscape){#trd .trdb{width:min(1120px,100%);grid-template-columns:minmax(0,1.12fr) minmax(0,1fr);gap:14px 26px}#trd .hhead{grid-column:1/-1}#trd .tra{display:grid;gap:14px;align-content:start}#trd .trres:not([hidden]){grid-column:1}#trd .trres:not([hidden])+.tra{grid-column:1;grid-row:3}#trd .trres:not([hidden])~.tra:last-child{grid-column:2;grid-row:2/span 2}}
#trd .trr .modes:not(.uno){grid-template-columns:repeat(auto-fit,minmax(118px,1fr))}
@media (orientation:landscape) and (min-width:860px){body.aqui #trsal{right:calc(var(--mdo) - 118px)}}
@container cmg (max-aspect-ratio:1/1){body>#cmg .cbwrap{gap:clamp(12px,6cqh,46px)}}
/* La guía en el mando y las frases de ayuda: los dibujos y la letra, más grandes */
body>#cmg p{font-size:clamp(13px,3.2cqmin,17px)}body>#cmg .tmn{font-size:15px}
body>#cmg .gui .gmg,body>#cmg .gui .gmb{max-width:680px}body>#cmg .gui .gmc p{font-size:clamp(14px,3.4cqw,22px)}
body>#cmg .gui .pose b{font-size:16px}body>#cmg .gui .gmb button{font-size:20px}body>#cmg .gui .vrb b{font-size:23px}body>#cmg .gui .vrb span{font-size:15px}
body>#cmg .gui.h .gmg,body>#cmg .gui.h .gmb{max-width:1160px}body>#cmg .gui.h .gmg.c2{grid-template-columns:repeat(2,minmax(0,400px))}
body>#cmg .gui.h .gmc p,body>#cmg .gui.h .gmg.c4 .gmc p{font-size:clamp(13px,1.7cqw,20px)}
body>#cmg .gui.h .gmg.c2 .gmc svg{height:min(44cqh,25cqw)}body>#cmg .gui.h .vrb~.gmg.c2 .gmc svg{height:min(34cqh,22cqw)}
/* Palanca y dos botones con la tablet de pie: en diagonal, que uno al lado del otro no caben */
@container cmg (min-aspect-ratio:1/1) and (max-width:900px){
  body>#cmg .cbwrap{padding-right:4cqw}
  body>#cmg .pq2{gap:0}body>#cmg .pq2 .pqj{width:min(21cqw,40cqh,170px)}
  body>#cmg .pq2 #pqbt{margin-right:-2cqw;transform:translateY(38%)}body>#cmg .pq2 #pqb2{margin-left:-2cqw;transform:translateY(-38%)}
  body>#cmg .pq2 #pqbt.dn{transform:translateY(calc(38% + 6px))}body>#cmg .pq2 #pqb2.dn{transform:translateY(calc(-38% + 6px))}
}
/* Sala de la partida y Minijuegos */
.lobcode small{font-size:13.5px}.lobcode .status{font-size:13px}.gob .sub{font-size:13px}.mode small,.len small{font-size:13px}
.mgc small{font-size:13px}.mgmd em{font-size:12.5px}
`;

/** Junta en dos columnas lo que hay en una caja: dcha dice qué va en la de la derecha. De pie quedan una debajo de otra. */
function parte(caja, dcha) {
  if (!caja) return;
  const t = document.createElement('div'), a = document.createElement('div'), b = document.createElement('div'); let pasa = false;
  t.className = 'tb2'; t.append(a, b);
  for (const e of [...caja.children]) { if (e.matches('.hhead')) continue; pasa ||= e.matches(dcha); (pasa ? b : a).append(e); }
  caja.append(t);
}

/** Cambia lo que dice de un móvil en las ventanas que comparten. */
function dice(q, tx) { for (const e of document.querySelectorAll(q)) e.textContent = tx; }

// Lo que cambia en un ordenador: el código y el QR de la sala, uno al lado del otro, y la mano del ratón en todo lo que se pulsa
const CSSP = `
@media (orientation:landscape){
  .lobcode.qr{grid-template-columns:1fr auto;column-gap:12px;padding:8px 10px}
  .lobcode.qr>span{grid-area:1/1;align-self:end}.lobcode.qr>b{grid-area:2/1;font-size:clamp(36px,12vh - 2px,60px);letter-spacing:.08em;margin-right:-.08em}.lobcode.qr .status{grid-area:3/1;align-self:start}.lobcode.qr small{grid-area:4/1/5/3}
  .lobcode.qr #lobqr{grid-area:1/2/4/3;width:min(26vh,156px)}
}
button:not(:disabled),[role=button],label.swt,summary{cursor:pointer}
#cmrot{display:none!important}`;

// Y lo de una tableta tumbada con poca altura (la ventana del navegador): el logo sigue arriba y los botones debajo, todo un poco más junto
const CSST = `
@media (orientation:landscape) and (min-height:521px) and (max-height:639px){
  #home{gap:clamp(6px,1.5vh,10px);padding:10px 18px}#home .brand img{width:min(27vh,168px);margin:-6px 0 -8px}#home .logo{font-size:clamp(44px,11vh,66px)}
  #home .card{padding:12px 18px;gap:clamp(7px,1.6vh,11px)}#home .card .btn{min-height:clamp(46px,9vh,54px);padding-top:6px;padding-bottom:6px}#home .card .btn.hbig{min-height:clamp(60px,11vh,68px)}
}`;

/** Se llama cuando ya están puestas las demás ventanas. */
export function monta() {
  if (!TABLET && !PC) return;
  const s = document.createElement('style'); s.textContent = (self.PAz || String)(PC ? CSS + CSSP : CSS + CSST, 1); document.head.append(s);
  parte(document.getElementById('optbody'), PC ? '.solo-mano' : '.idrow');
  parte(document.querySelector('#cset>.optbox'), '.solo-mano');
  parte(document.querySelector('#gopt>.optbox'), '.gsec');
  if (PC) {   // un ordenador no vibra
    dice('.szrow small', 'De este ordenador cuando hace de mando'); dice('#cset .solo-mano:nth-child(1) small', 'Solo de este ordenador: la pantalla grande tiene los suyos');
    for (const e of document.querySelectorAll('.vibrow,.vibno')) e.remove(); return;
  }
  dice('.szrow small', 'De esta tablet cuando hace de mando');
  dice('#cset .solo-mano:nth-child(1) small', 'Solo de esta tablet: la pantalla grande tiene los suyos');
  dice('.vibno', 'Esta tablet no deja vibrar desde el navegador. Los avisos te llegarán con sonido.');
}
