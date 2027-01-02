// Piezas comunes de los minijuegos: escenario 3D, textos, botones de la tablet, confeti y podio.
import { MANO, PC, CAL, calMano, calBaja, Nitidez } from './calidad.js';
import { templa } from './ligero.js';
import * as THREE from './vendor/three.module.min.js';
import { ahora, ahoraDia, dentroQ, ponHora, ponLamparas, neutro, tono, factor, tinta2, sombraDe, cercanas, sinFaroles, Acabado, SombraSol, LZ } from './luz.js';
import { Contorno } from './contorno.js';
import { animateAnimal, textSprite, toon, mesh, G, flat, portrait } from './scene.js';
import { sfx, haptic, callado } from './sfx.js';
import { SIM, EQUIPO, forma, traza } from './simbolos.js';
import { performance, setTimeout, clearTimeout, requestAnimationFrame, enPausa, corrido } from './reloj.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
export const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
// Tiempo en segundos con dos decimales y coma: 3450 → "3,45"
export const fmtS = (ms) => (Math.round(ms / 10) / 100).toFixed(2).replace('.', ',');
export const KEYS = [['KeyA', 'A'], ['KeyF', 'F'], ['KeyJ', 'J'], ['KeyL', 'L']];
// Para pruebas: error de los bots (1 normal, 0 tiro perfecto).
export const MGDBG = { noise: 1, frames: 0, shots: 0, goals: 0 };
export const TEAM_COL = ['#3f8cff', '#ff3d7f'];

// Nombre de cada equipo según el modo.
export function teamName(mg, ti, nmOf) {
  const ids = mg.tm[ti] || [];
  if (ids.length === 1) return nmOf(ids[0]);
  if (mg.mode === '2v2') return ti ? 'Equipo rosa' : 'Equipo azul';
  return 'Equipo';
}
// Texto corto del modo: "Todos contra todos", "Ana y Leo contra Pepe y Lola"...
export function modeLine(mg, nmOf) {
  if (mg.sec) return 'Alguien es el topo';
  if (mg.mode === 'jefe') return 'Todos contra el cangrejo';
  if (mg.mode === 'todos') return mg.tm.length === 2 ? `${nmOf(mg.tm[0][0])} contra ${nmOf(mg.tm[1][0])}` : 'Todos contra todos';
  const side = (ids) => ids.map(nmOf).join(ids.length > 2 ? ', ' : ' y ');
  return `${side(mg.tm[0])} contra ${side(mg.tm[1])}`;
}

export function injectCss() {
  if (document.getElementById('mgcss')) return;
  const st = document.createElement('style');
  st.id = 'mgcss';
  st.textContent = (self.PAz || String)(`
.mgx{position:fixed;inset:0;z-index:15;background:#1d1b3a;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
.mgx.esp{position:absolute;z-index:0;border-radius:inherit}.mgx.esp>div:not(.ve){display:none!important}
.mgx>canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.mgx .hud{position:absolute;left:0;right:0;top:0;display:grid;grid-template-columns:1fr auto 1fr;gap:8px clamp(8px,1.2vw,18px);align-items:start;padding:10px;pointer-events:none}
.mgx .hud>div:not(.sc){display:flex;flex-wrap:wrap;gap:8px}.mgx .hud .hl{justify-content:flex-end;grid-column:1}.mgx .hud .hr{grid-column:3}.mgx .hud .clock{grid-column:2;grid-row:1}
@media (max-width:700px){.mgx .hud{grid-template-columns:1fr 1fr}.mgx .hud .clock{grid-column:1/3;justify-self:center}.mgx .hud .hl{grid-row:2}.mgx .hud .hr{grid-row:2;grid-column:2}}
#cmg .cse{display:inline-flex;align-items:center;gap:.5em;align-self:center;padding:.5em 1em;border:3px solid #1d1b3a;border-radius:99px;background:#ffd23f;color:#1d1b3a;box-shadow:0 4px 0 #1d1b3a;font:400 clamp(15px,4.6cqmin,22px) "Lilita One",sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}
#cmg .cse svg{width:1.4em;height:1.4em;flex:none}#cmg .cse.dn{transform:translateY(3px);box-shadow:0 1px 0 #1d1b3a}
#cmg .cse.ch{position:absolute;z-index:7;left:8px;top:8px;padding:.35em .7em;font-size:clamp(12px,3.6cqmin,16px);background:#fff}
#cmg .cset{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6cqh;padding:0 8cqw;text-align:center;background:#1d1b3a;border-radius:inherit;pointer-events:none}#cmg .cset[hidden]{display:none}
#cmg .cset b{font:400 clamp(26px,9cqmin,44px)/1.05 "Lilita One",sans-serif;color:#ffd23f}#cmg .cset span{font:800 clamp(14px,4.6cqmin,20px)/1.3 Nunito,sans-serif;color:#fff;max-width:34ch}#cmg .cset small{font:800 clamp(11px,3.2cqmin,14px) Nunito,sans-serif;color:#bdb8e6}
#cmg .cmback{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1cqh;text-align:center;background:rgba(29,27,58,.93);border-radius:inherit;touch-action:none;padding:0 6cqw}
#cmg .cmback span{font:400 clamp(22px,8cqmin - 2px,36px) "Lilita One",sans-serif;color:#ffd23f}
#cmg .cmback b{font:400 clamp(88px,42cqmin - 2px,218px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:6px #1d1b3a;paint-order:stroke fill}
#cmg .cmback b.pop{animation:cmbk .9s cubic-bezier(.3,1.5,.5,1)}
#cmg .cmback p{margin:0;font:800 clamp(12px,4cqmin - 2px,16px) Nunito,sans-serif;max-width:32ch}
#cmg .cmback.go{background:rgba(47,207,118,.92);pointer-events:none;transition:opacity .35s .2s;opacity:0}
#cmg .cmback.go b{font-size:clamp(48px,20cqmin - 2px,108px)}
@keyframes cmbk{0%{transform:scale(1.9);opacity:0}25%{transform:scale(1);opacity:1}}
.mgx .sc{background:#fff;border:3px solid #1d1b3a;border-radius:14px;box-shadow:0 4px 0 #1d1b3a;padding:3px 12px;display:flex;align-items:center;gap:8px;font:400 17px "Lilita One",sans-serif;color:#1d1b3a}
.mgx .sc .d{width:18px;height:18px;border-radius:50%;border:2px solid #1d1b3a}
.mgx .sc b{font-weight:400;font-size:24px}
.mgx .sc small{font:800 11px Nunito,sans-serif}
.mgx .sc.lead{background:#ffd23f}
.mgx .sc .pips{display:flex;gap:3px}.mgx .sc .pips i{width:14px;height:14px;border-radius:50%;border:2px solid #1d1b3a;background:#fff}.mgx .sc .pips i.on{background:#2fcf76}
.mgx .sc.clock{background:#1d1b3a;color:#fff;border-color:#fff;border-width:4px;border-radius:18px;box-shadow:0 0 0 3px #1d1b3a,0 6px 0 2px rgba(29,27,58,.55);padding:3px 20px 5px;font-size:clamp(24px,3.9vw - 2px,44px);line-height:1.1;white-space:nowrap}.mgx .sc.clock b{font-size:1em}
.mgx .sc.clock.hurry{background:#ff3d7f;animation:mghur .5s infinite alternate}@keyframes mghur{to{transform:scale(1.08)}}
/* Pantalla pequeña (un móvil que aloja, o el entrenamiento en un solo móvil): marcador fino que no tapa el juego, con el tiempo en medio y los jugadores a los lados */
@media (max-width:760px),(max-height:520px){
  .mgx .hud{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:4px 6px;padding:6px}
  .mgx .hud .clock{grid-column:2;grid-row:1;justify-self:center}
  .mgx .hud .hl,.mgx .hud .hr{grid-row:1;gap:4px;min-width:0}.mgx .hud .hl{grid-column:1}.mgx .hud .hr{grid-column:3}
  .mgx .sc{font-size:11px;line-height:1.25;padding:1px 7px;gap:4px;border-width:2px;border-radius:9px;box-shadow:0 2px 0 #1d1b3a;max-width:100%;box-sizing:border-box;white-space:nowrap}
  .mgx .sc .nm{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .mgx .sc b{font-size:15px;flex:none}
  .mgx .sc .d{width:12px;height:12px;flex:none}
  .mgx .sc .pips{gap:2px}.mgx .sc .pips i{width:10px;height:10px}
  .mgx .sc.clock{font-size:18px;padding:1px 11px 2px;border-width:3px;border-radius:12px;box-shadow:0 0 0 2px #1d1b3a,0 4px 0 1px rgba(29,27,58,.55)}
}
.mgx .big{position:absolute;left:50%;top:27%;transform:translate(-50%,-50%);font:400 clamp(42px,9vw - 2px,126px) "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-shadow:0 7px 0 #1d1b3a;text-align:center;pointer-events:none;white-space:nowrap;line-height:1}
.mgx .big.pop{animation:mgpop .45s cubic-bezier(.2,1.6,.4,1)}
.mgx .big.go{color:#ffd23f;font-size:clamp(68px,16vw - 2px,218px)}
.mgx .sub{position:absolute;left:50%;top:calc(27% + clamp(44px,7vw,96px));transform:translateX(-50%);font:400 clamp(20px,3.6vw - 2px,42px) "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;text-shadow:0 4px 0 #1d1b3a;text-align:center;pointer-events:none;width:max-content;max-width:calc(100% - 24px);box-sizing:border-box}
/* El nombre de cada cual, en grande, en su trozo de pantalla */
.mgx .nmz{position:absolute;box-sizing:border-box;z-index:7;pointer-events:none;border:var(--b) solid var(--c);background:rgba(29,27,58,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.16em;color:#fff;animation:nmz var(--t) linear both}
.mgx .nmz>span{display:flex;align-items:center;justify-content:center;gap:.26em;animation:nmc .42s cubic-bezier(.3,1.5,.5,1) both}.mgx .nmz>span+span{animation-delay:.12s}
.mgx .nmz img{width:1.5em;height:1.5em;border-radius:.4em;border:.08em solid #1d1b3a;box-sizing:border-box;box-shadow:0 .08em 0 #1d1b3a}
.mgx .nmz b{font:400 1em/1.15 "Lilita One",sans-serif;-webkit-text-stroke:.15em #1d1b3a;paint-order:stroke fill;text-shadow:0 .08em 0 #1d1b3a;white-space:nowrap}
.mgx .nmz.uno>span{flex-direction:column;gap:.08em}.mgx .nmz.uno img{width:1.9em;height:1.9em}
.mgx.connom>.hud{opacity:0}
@keyframes nmz{0%,100%{opacity:0}9%,88%{opacity:1}}@keyframes nmc{0%{transform:scale(.3)}100%{transform:none}}
@keyframes mgpop{0%{transform:translate(-50%,-50%) scale(.2)}100%{transform:translate(-50%,-50%) scale(1)}}
.mgx .pads{position:absolute;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px;justify-content:center;pointer-events:none;transition:opacity .3s}
.mgx .pads:not(:empty){background:#2b2560;border-top:3px solid #1d1b3a}
.mgx .pads.hide{opacity:0}
.mgx .pad{flex:1;max-width:380px;border:3px solid #1d1b3a;border-radius:18px;background:rgba(255,255,255,.88);box-shadow:0 4px 0 #1d1b3a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;touch-action:none;pointer-events:auto;position:relative}
.mgx .pad .pn{font:400 16px "Lilita One",sans-serif;display:flex;align-items:center;gap:6px;color:#1d1b3a}
.mgx .pad .pn i{width:16px;height:16px;border-radius:50%;border:2px solid #1d1b3a;display:inline-block}
.mgx .pad .kh{font:800 11px Nunito,sans-serif;color:#56577a}
.mgx .rbtn{width:clamp(70px,13vh,120px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#e8202f 58%,#a5101c);border:4px solid #1d1b3a;box-shadow:0 7px 0 #1d1b3a;transition:transform .05s,box-shadow .05s,filter .2s}
.mgx .rbtn.dn{transform:translateY(6px);box-shadow:0 1px 0 #1d1b3a}
.mgx .rbtn.off{filter:grayscale(.9) brightness(.95)}
.mgx .swz{width:100%;height:clamp(90px,19vh,170px);border-radius:12px;border:2px dashed #1d1b3a;background:linear-gradient(0deg,rgba(255,61,127,.12),rgba(63,140,255,.12));position:relative;overflow:hidden;touch-action:none}
.mgx .swz svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.mgx .swz .hint{position:absolute;inset:0;display:grid;place-items:center;font:900 12px Nunito,sans-serif;color:#56577a;pointer-events:none;text-align:center}
.mgx .pw{position:absolute;left:10px;right:10px;bottom:6px;height:8px;border-radius:5px;background:#e6e8f5;overflow:hidden;border:2px solid #1d1b3a}
.mgx .pw i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2fcf76,#ffd23f,#ff3d7f)}
.mgx .bars{position:absolute;left:50%;top:50%;transform:translateX(-50%);display:grid;gap:6px;width:min(780px,94vw);pointer-events:none}
.mgx .bar{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr) 170px;align-items:center;gap:10px;background:#fff;border:3px solid #1d1b3a;border-radius:12px;padding:4px 10px;font:400 16px "Lilita One",sans-serif;color:#1d1b3a;animation:barin .3s both}
.mgx .bar .nm{display:flex;align-items:center;gap:6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mgx .bar .nm i{width:14px;height:14px;border-radius:50%;border:2px solid #1d1b3a;flex:none}
.mgx .bar .tr{position:relative;height:20px;border-radius:10px;background:#eef0fa;border:2px solid #1d1b3a;overflow:hidden}
.mgx .bar .tr i{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--c);transition:width .9s cubic-bezier(.2,.8,.3,1)}
.mgx .bar .tr b{position:absolute;top:-2px;bottom:-2px;width:4px;background:#1d1b3a}
.mgx .bar .v{text-align:right;white-space:nowrap}
.mgx .bar.win{background:#ffd23f}
@keyframes barin{from{opacity:0;transform:translateY(10px)}}
.mgx .help{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);font:800 12px Nunito,sans-serif;color:#fff;background:rgba(29,27,58,.75);border-radius:12px;padding:4px 12px;pointer-events:none;width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;text-align:center}
.mgx .pads:not(:empty)~.help{bottom:auto;top:62px}
/* En un móvil, la ayuda de abajo se quita sola: ya está en la guía y en el mando */
@media (max-width:760px),(max-height:520px){.mgx .help{animation:mghelp .5s 7s both}}
@keyframes mghelp{to{opacity:0}}
.mgx .pod{position:absolute;left:50%;top:12px;transform:translateX(-50%);display:grid;justify-items:center;gap:6px;pointer-events:none}
.mgx .pod h2{font:400 clamp(28px,5vw - 2px,54px) "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;text-shadow:0 5px 0 #1d1b3a;margin:0;white-space:nowrap}
/* Ensayo (tablet) */
.mgx .prac{position:absolute;left:50%;top:58px;transform:translateX(-50%);display:grid;grid-template-columns:auto auto auto;align-items:baseline;column-gap:12px;row-gap:3px;background:#ffd23f;border:3px solid #1d1b3a;border-radius:16px;box-shadow:0 5px 0 #1d1b3a;padding:3px 18px 7px;color:#1d1b3a;pointer-events:none;animation:barin .3s both;z-index:3;white-space:nowrap}
.mgx .prac b{font:400 clamp(22px,3.4vw - 2px,38px) "Lilita One",sans-serif;line-height:1.05}
.mgx .prac span{font:800 clamp(11px,1.5vw - 2px,14px) Nunito,sans-serif}
.mgx .prac i{grid-column:1/-1;display:block;width:100%;height:6px;border-radius:4px;background:rgba(29,27,58,.2);overflow:hidden}
.mgx .prac u{display:block;height:100%;width:100%;background:#1d1b3a}
.mgx .prac small{font:400 clamp(13px,2vw - 2px,20px) "Lilita One",sans-serif;min-width:2.4em;text-align:right}
/* Móvil: mando del minijuego. .cmgb es la caja del mando (se gira 90° con «Girar mando»).
   Dentro se usan medidas cq* (relativas a esa caja) para que todo se adapte igual de pie, tumbado o girado. */
#cmg{position:fixed;inset:0;z-index:40;background:linear-gradient(#3b2a8f,#1d1b3a);color:#fff;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#cmg .cmgb{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;container:cmg/size}
#cmg.rot .cmgb{transform-origin:0 0;transform:rotate(90deg)}
#cmg .cmgt{flex:none;display:flex;align-items:center;gap:8px;padding:4px 8px;min-height:38px;background:rgba(0,0,0,.25)}
#cmg:not(.rot) .cmgt{padding-top:max(4px,env(safe-area-inset-top))}
#cmg .cmgt .tt{flex:1;min-width:0;text-align:left;font:400 14px "Lilita One",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cmg .cmgt .tt small{font:800 11px Nunito,sans-serif;opacity:.85;margin-left:8px}
#cmg .cmgt{flex-wrap:wrap;gap:4px 8px}
#cmg .cmgh{order:9;flex:1 0 100%;min-width:0;display:flex;align-items:center;justify-content:center;gap:4px;font:800 11px/18px Nunito,sans-serif;pointer-events:none}
#cmg .cmgh[hidden]{display:none}
#cmg .cmgh>*{display:flex;align-items:center;justify-content:center;gap:4px;min-width:0;height:18px;padding:0 6px;border-radius:9px;background:rgba(255,255,255,.16);white-space:nowrap}
#cmg .cmgh .rj{flex:none;background:#fff;color:#1d1b3a;font-variant-numeric:tabular-nums}#cmg .cmgh .rj.pr{background:#ff3d7f;color:#fff}
#cmg .cmgh .yo{background:rgba(255,255,255,.34);box-shadow:inset 0 0 0 1.5px #fff}#cmg .cmgh .va b{color:#ffd23f}
#cmg .cmgh .d{flex:none;width:9px;height:9px;border-radius:50%;border:1.5px solid #fff;font:900 11px/13px Nunito,sans-serif;text-align:center;text-shadow:0 0 2px #1d1b3a,0 1px 1px #1d1b3a}
#cmg .cmgh.ini em{display:none}#cmg .cmgh.ini .d{width:13px;height:13px;margin-left:-3px}#cmg .cmgh.ini .d::before{content:attr(data-i)}#cmg .cmgh.ini .rd{display:none}
#cmg .cmgh em{flex:0 1 auto;min-width:0;overflow:hidden;font-style:normal}#cmg .cmgh b{flex:none;font:400 13px/18px "Lilita One",sans-serif;font-variant-numeric:tabular-nums}
#cmg .cmgh .pt{display:flex;gap:2px}#cmg .cmgh .pt i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.28)}#cmg .cmgh .pt i.on{background:#4be38f}
@container cmg (min-aspect-ratio:1/1){#cmg .cmgt{flex-wrap:nowrap}#cmg .cmgh{order:0;flex:0 1 auto;max-width:64cqw}#cmg .cmgt .tt{flex:1 1 60px}}
@container cmg (max-width:520px){#cmg .cmgt:has(.cmgh:not([hidden])) .rotb span{display:none}}
@container cmg (min-aspect-ratio:1/1) and (max-width:900px){#cmg .cmgt:has(.cmgh:not([hidden])) .rotb span{display:none}#cmg .cmgt:has(.cmgh:not([hidden])) .tt small{display:none}}
#cmg .rotb{flex:none;display:flex;align-items:center;gap:5px;height:30px;padding:0 9px;border-radius:10px;border:2px solid rgba(255,255,255,.8);background:rgba(255,255,255,.14);color:#fff;font:800 11px Nunito,sans-serif}
#cmg .rotb:active{background:rgba(255,255,255,.35)}
#cmg .rotb[hidden]{display:none}
body.ctl-r #cmg .lvrow,body.ctl-r #cmg .swaprow{flex-direction:row-reverse}
@container cmg (min-aspect-ratio:1/1){
  body.ctl-r #cmg .ktw{grid-template-columns:1.16fr minmax(0,.9fr) .9fr .9fr;grid-template-areas:"item info l r" "drift info l r"}
}
#cmg .rotb svg{width:17px;height:17px}#cmg .rotb.cdl{padding:0 7px}html[data-cand] #cmg .rotb.cdl{background:#ffd23f;color:#1d1b3a}
.pingv{display:inline-flex;align-items:center;gap:4px;padding:1px 7px 1px 6px;border-radius:9px;background:rgba(29,27,58,.84);color:#fff;font:800 11px/16px Nunito,system-ui,sans-serif;white-space:nowrap;flex:none}
.pingv svg{width:14px;height:12px;flex:none}
.pingv rect{fill:rgba(255,255,255,.3)}
.pingv.g rect.on{fill:#2fcf76}.pingv.y rect.on{fill:#ffd23f}.pingv.r rect.on{fill:#ff5d7a}
.pingv.off{background:#c8102e}
#cmg .cmgc{flex:1;min-height:0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;padding:2cqh 4cqw;text-align:center}
#cmg .cmgc.intro{justify-content:safe center;overflow:hidden auto;touch-action:pan-y}
/* La guía en el móvil: tarjetas en filas (de pie) o una al lado de otra (tumbado) */
#cmg .cmgc.gui{gap:clamp(6px,1.6cqh,14px)}
#cmg .gui .gmg{grid-template-columns:1fr;gap:clamp(6px,1.4cqh,12px);max-width:520px}
#cmg .gui .gmc{flex-direction:row;align-items:stretch;border-radius:16px}
#cmg .gui .gmc svg{width:min(46%,26cqh);flex:none;border-bottom:0;border-right:3px solid #1d1b3a;align-self:center}
#cmg .gui .gmc p{font:800 clamp(12px,4.2cqw - 2px,18px)/1.2 Nunito,sans-serif;max-width:none;padding:.3em .6em}
#cmg .gui .gmg.c4 .gmc svg{width:min(41%,19cqh)}#cmg .gui .vrb~.gmg.c4 .gmc svg{width:min(36%,14.5cqh)}#cmg .gui .gmg.c4 .gmc p{font-size:clamp(11.5px,3.8cqw - 2px,16px)}#cmg .gui .pose{padding:4px 12px}#cmg .gui .pose svg{width:48px;height:36px}#cmg .gui .pose>div{display:flex;align-items:center;gap:10px}#cmg .gui .pose b{font-size:13px}#cmg .gui .pose span{display:none}#cmg .gui .pose button{margin:0;flex:none}
#cmg .gui .vrb{padding:5px 12px 6px;border-radius:14px}#cmg .gui .vrb b{font-size:clamp(15px,5cqmin - 2px,20px)}#cmg .gui .vrb span{font-size:clamp(11px,3.4cqmin - 2px,13px);line-height:1.2}#cmg .gui .vrb~.gmg svg{width:min(42%,21cqh)}
#cmg .gui .gmb{max-width:520px}#cmg .gui .gmb button{font-size:18px;padding:.5em 1em .55em}
#cmg .gui.h .gmg{grid-template-columns:repeat(3,minmax(0,1fr));max-width:none}#cmg .gui.h .gmg.c2{grid-template-columns:repeat(2,minmax(0,250px));justify-content:center}
#cmg .gui.h .gmg.c4{grid-template-columns:repeat(4,minmax(0,1fr))}#cmg .gui.h .gmc{flex-direction:column}#cmg .gui.h .gmc svg{width:auto;max-width:100%;height:min(38cqh,18cqw);align-self:stretch;border-right:0;border-bottom:3px solid #1d1b3a}
#cmg .gui.h .gmc p{font-size:clamp(11px,1.9cqw - 2px,16px)}#cmg .gui.h .vrb~.gmg svg{width:auto;height:min(29cqh,18cqw)}#cmg .gui.h .gmg.c4 .gmc svg,#cmg .gui.h .vrb~.gmg.c4 .gmc svg{width:auto;height:min(36cqh,14.2cqw)}#cmg .gui.h .gmg.c4 .gmc p{font-size:clamp(11px,1.9cqw - 2px,16px)}#cmg .gui.h .gmb{max-width:none}#cmg .gui.h .pose{display:none}
#cmg h2{font:400 clamp(20px,6.5cqmin - 2px,32px) "Lilita One",sans-serif;margin:0;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill}
#cmg p{margin:0;font:700 clamp(11px,3.6cqmin - 2px,14px)/1.35 Nunito,sans-serif;max-width:min(92cqw,600px)}
#cmg .tmn{font:800 clamp(11px,3.2cqmin - 2px,12px) Nunito,sans-serif;background:rgba(255,255,255,.15);border-radius:12px;padding:5px 12px}
#cmg .cbig{width:min(72cqw,52cqh,300px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a9a,#e8202f 58%,#a5101c);border:6px solid #fff;box-shadow:0 12px 0 #0e0c24;transition:transform .05s,box-shadow .05s,filter .2s;flex:none}
#cmg .cbig.dn{transform:translateY(10px);box-shadow:0 2px 0 #0e0c24}
#cmg .cbig.off{filter:grayscale(.9) brightness(.8)}
#cmg .st{font:400 clamp(18px,7cqmin - 2px,28px) "Lilita One",sans-serif;min-height:1.25em}
#cmg .st.go{color:#ffd23f;font-size:clamp(32px,13cqmin - 2px,54px)}
#cmg .csw{width:100%;flex:1;min-height:0;border-radius:20px;border:3px dashed rgba(255,255,255,.6);position:relative;overflow:hidden;touch-action:none;background:repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 40px,transparent 40px 80px)}
#cmg .csw canvas,#cmg .csw svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#cmg .csw .hint{position:absolute;inset:0;display:grid;place-items:end center;font:800 clamp(11px,4cqmin - 2px,15px) Nunito,sans-serif;opacity:.85;pointer-events:none;padding:14px}
#cmg .row{display:flex;gap:10px;align-items:center;justify-content:center;font:400 clamp(15px,5.5cqmin - 2px,22px) "Lilita One",sans-serif;flex:none}
#cmg .row span{background:rgba(255,255,255,.14);border-radius:12px;padding:3px 12px}
#cmg .pw{width:100%;height:12px;border-radius:7px;background:rgba(255,255,255,.2);overflow:hidden;flex:none}
#cmg .pw i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2fcf76,#ffd23f,#ff3d7f)}
.pose{display:flex;gap:10px;align-items:center;text-align:left;background:rgba(255,255,255,.14);border-radius:16px;padding:8px 12px;max-width:min(92cqw,460px)}
.pose svg{width:74px;height:58px;flex:none}
.pose b{display:block;font:400 14px "Lilita One",sans-serif;color:#ffd23f}
.pose span{display:block;font:700 11px/1.3 Nunito,sans-serif}
.pose button{margin-top:5px;font:400 12px "Lilita One",sans-serif;border:2px solid #1d1b3a;border-radius:10px;background:#ffd23f;color:#1d1b3a;padding:4px 12px;min-height:32px;box-shadow:0 2px 0 #1d1b3a}
/* Joystick y botones redondos (lava, parkour, mates) */
#cmg .dpa{position:relative;touch-action:none;-webkit-user-select:none;user-select:none;border-radius:26px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 2px rgba(255,255,255,.13)}
#cmg .dpa>button{position:relative;z-index:2;margin-top:calc(var(--jy,0px)*2)}
#cmg .dpz{position:relative;touch-action:none}
#cmg .dp{position:absolute;z-index:1;left:50%;top:50%;width:var(--s,180px);height:var(--s,180px);margin:calc(var(--s,180px) / -2) 0 0 calc(var(--s,180px) / -2);border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(29,27,58,.2) 0 34%,rgba(29,27,58,.5) 35% 60%,rgba(255,255,255,.2) 61% 100%);border:4px solid rgba(255,255,255,.75);box-shadow:0 8px 0 rgba(0,0,0,.3);transition:transform .16s cubic-bezier(.3,1.4,.6,1)}
#cmg .dp.act{transition:none;border-color:#ffd23f}
#cmg .dp i{position:absolute;width:13%;height:13%;opacity:.8}
#cmg .dp i svg{width:100%;height:100%;display:block}
#cmg .dp .u{left:43.5%;top:4%}
#cmg .dp .d{left:43.5%;bottom:4%}#cmg .dp .d svg{transform:rotate(180deg)}
#cmg .dp .l{left:4%;top:43.5%}#cmg .dp .l svg{transform:rotate(-90deg)}
#cmg .dp .r{right:4%;top:43.5%}#cmg .dp .r svg{transform:rotate(90deg)}
#cmg .dp .nub{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:radial-gradient(circle at 35% 28%,#fff,#dfe5ff 42%,#a9b6ee);border:4px solid #1d1b3a;box-shadow:0 7px 0 rgba(0,0,0,.4);transition:transform .12s cubic-bezier(.3,1.5,.6,1)}
#cmg .dp.act .nub{background:radial-gradient(circle at 35% 28%,#fff7d0,#ffd23f 50%,#e8a600);transition:none}
#cmg .cru{position:absolute;z-index:1;left:50%;top:50%;width:var(--s,200px);height:var(--s,200px);margin:calc(var(--s,200px) / -2) 0 0 calc(var(--s,200px) / -2);pointer-events:none}
#cmg .cru s{position:absolute;left:31%;top:31%;width:38%;height:38%;background:#1d1b3a;border-radius:12%}
#cmg .cru i{position:absolute;box-sizing:border-box;width:35%;height:35.5%;display:grid;place-items:center;border:4px solid #1d1b3a;border-radius:20%;background:linear-gradient(#fff,#dfe5ff 60%,#b9c4f2);box-shadow:0 6px 0 rgba(0,0,0,.42);transition:transform .05s,box-shadow .05s}
#cmg .cru i svg{width:56%;height:56%;display:block}
#cmg .cru .u{left:32.5%;top:0}#cmg .cru .d{left:32.5%;bottom:0}#cmg .cru .d svg{transform:rotate(180deg)}
#cmg .cru .l{left:0;top:32.25%}#cmg .cru .l svg{transform:rotate(-90deg)}
#cmg .cru .r{right:0;top:32.25%}#cmg .cru .r svg{transform:rotate(90deg)}
#cmg .cru i.on{background:linear-gradient(#fff3c0,#ffd23f 55%,#f0a800);transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.42)}
#cmg .cru.cr2{height:calc(var(--s,200px)*.56);margin-top:calc(var(--s,200px)*-.28)}#cmg .cru.cr2 i{top:0;width:47.5%;height:100%;border-radius:22%}#cmg .cru.cr2 i svg{width:58%;height:58%}#cmg .cr2+.lab{position:absolute;left:0;right:0;bottom:auto;text-align:center}
#cmg .dpz .lab{position:absolute;left:0;right:0;bottom:5px;font:800 11px Nunito,sans-serif;opacity:.75;pointer-events:none;text-align:center}
@container cmg (min-aspect-ratio:1/1){#cmg .dpz .lab{display:none}}
#cmg .rnd{border-radius:50%;aspect-ratio:1;border:5px solid #fff;box-shadow:0 9px 0 #0e0c24;font:400 clamp(14px,5cqmin - 2px,24px) "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:1.5px #1d1b3a;paint-order:stroke fill;touch-action:none;transition:transform .04s,box-shadow .04s;flex:none;display:grid;place-items:center;padding:0}
#cmg .rnd.dn{transform:translateY(7px);box-shadow:0 2px 0 #0e0c24}
#cmg .rnd.off{filter:grayscale(.9) brightness(.75)}
`);
  document.head.appendChild(st);
}

// ---------- Escenario común: lienzo 3D, textos y botones de la tablet ----------
// Un solo motor 3D para todos los minijuegos: se crea la primera vez y se reutiliza.
// (Antes cada minijuego creaba el suyo; el navegador solo deja unos pocos a la vez y,
// al pasarse, apagaba el más antiguo, que era el del tablero: por eso se quedaba vacío.)
let GL = null;
function nuevoGL() {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  // Si el dispositivo le quita el motor a mitad de minijuego, se deja que lo devuelva en vez de quedarse en negro
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  return { canvas, renderer, aca: new Acabado(renderer), sol: null };
}
function sharedGL() {
  if (GL) {
    let lost = true;
    try { lost = GL.renderer.getContext().isContextLost(); } catch { /* */ }
    if (!lost) return GL;
    dropGL();
  }
  GL = nuevoGL();
  return GL;
}
function dropGL() {
  if (!GL) return;
  try { GL.aca.suelta(); GL.sol?.suelta(); GL.renderer.dispose(); GL.renderer.forceContextLoss(); } catch { /* */ }
  GL.canvas.remove();
  GL = null;
}
export const glInfo = () => (GL ? { ...GL.renderer.info.memory, programs: GL.renderer.info.programs?.length || 0 } : null);

// Calidad automática: tope de píxeles por nivel (9 = lo que dé el aparato). Desde el nivel 3 se dibuja sin contornos,
// que es media carga menos. Lo que elija cada uno en Opciones manda: «Alta» no baja nunca y «Ahorro» empieza en el 3.
const QDPR = [9, 1.1, 0.85, 0.85, 0.65];
const gfxOpt = () => { try { return (localStorage.getItem('pa.gfx') || 'auto').replace(/"/g, '') || 'auto'; } catch { return 'auto'; } };
// La ventana de la explicación (demo.js): dónde se pone el siguiente escenario y cuánto se encoge (así no dibuja más puntos de los que se ven)
export const MARCO = { el: null, k: 1 };
const HORA_FIJA = { alba: 20, dia: 280, dorada: 512, tarde: 560, ocaso: 604, noche: 750 }, foco = new THREE.Vector3(), luzS = new THREE.Vector3(), NADA = {};
export class Stage {
  // en: dentro de qué elemento se pone (la vista del malo en su móvil, con su propio motor). Sin él, a pantalla completa
  constructor(id = '', en = null) {
    injectCss();
    const el = this.el = document.createElement('div');
    this.esp = !!en;
    el.className = en ? 'mgx esp' : 'mgx';
    el.innerHTML = '<div class="hud"></div><div class="big"></div><div class="sub"></div><div class="bars"></div><div class="pads"></div><div class="help"></div><div class="pod"></div>';
    const gl = en ? nuevoGL() : sharedGL(); if (!en) gl.uso = this;
    const mk = !en && MARCO.el ? MARCO.k : 1; if (en) en.prepend(el); else (MARCO.el || document.body).appendChild(el);
    const q = (s) => el.querySelector(s);
    this.hud = q('.hud'); this.bigEl = q('.big'); this.subEl = q('.sub'); this.bars = q('.bars'); this.pads = q('.pads'); this.pod = q('.pod'); this.helpEl = q('.help');
    this.canvas = gl.canvas;
    this.canvas.style.cssText = '';
    el.prepend(this.canvas);
    this.renderer = gl.renderer;
    this.dpr = Math.min(devicePixelRatio || 1, MANO ? nitido() : en && document.body.classList.contains('aqui') ? 1 : 1.5) * mk;   // (con el juego y la vista del malo a la vez en un solo móvil, 1) con 2 se dibujaba casi el doble de píxeles sin que se notase
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setScissorTest(false);
    this.renderer.autoClear = true;
    this.renderer.setClearColor('#1d1b3a', 1);
    this.effect = new Contorno(this.renderer, { defaultThickness: 0.004, defaultColor: [0.11, 0.1, 0.23] });
    this.scene = new THREE.Scene(); templa(this.scene);
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#8a90b8', 1.7));
    const sun = new THREE.DirectionalLight('#fff3dc', 2.1);
    sun.position.set(-6, 14, 12);
    this.scene.add(sun);
    // La luz de la hora que sea (luz.js). dentro: bajo techo, la luz no cambia · hora: siempre a la misma hora · solar: dónde caen las sombras del sol ({ x, y, z, r }; false, sin ellas)
    this.gl = gl; this.dentro = false; this.hora = null; this.solar = null; this.lejos = 15; this.mira = new THREE.Vector3(); sinFaroles();
    this.t = 0;
    this.alive = true;
    this.frame = null;
    this.draw = null; // dibujo propio (varias vistas a la vez); si no hay, se dibuja la escena con la cámara normal
    this.camGoal = null;
    this.fx = [];
    this.w = this.h = 0;
    // Si el aparato no llega, primero se dibuja con algo menos de nitidez y solo si no basta se quitan cosas (los contornos, lo último): por debajo de 20
    // imágenes por segundo el juego iría a cámara lenta y los botones llegarían con retraso. Cada minijuego recuerda en este aparato lo que le fue bien (calidad.js).
    const gopt = gfxOpt(), qKey = 'pa.mgq.' + (id || 'x');
    const Q = this.q = { lvl: 0, key: qKey, auto: (MANO ? !calMano() : gopt === 'auto') && (!MGDBG.dbg || /[?&]autoq\b/.test(location.search)) }, nit = this.nit = new Nitidez(id || 'x', MANO ? undefined : () => 'x' + Q.lvl);
    if (MGDBG.dbg && !en) MGDBG.stage = this;   // solo para las pruebas
    const setQ = (lvl) => {
      Q.lvl = lvl; if (MANO) this.dpr = Math.min(devicePixelRatio || 1, nitido()) * mk;
      this.ponPr(Math.min(this.dpr, MANO ? 9 : QDPR[lvl]) * nit.k);
    };
    // Qué se hace cuando el aparato va justo: r > 0, poner la nitidez nueva; si no, quitar cosas. Los karts tienen lo suyo (alNit)
    const alNit = (r) => { if (r > 0) setQ(Q.lvl); else if (MANO) { if (calMano() || !calBaja()) setQ(Q.lvl); } else if (Q.lvl < 4) { Q.lvl++; nit.nueva(1); setQ(Q.lvl); try { localStorage.setItem(qKey, String(Q.lvl)); } catch { /* */ } } };
    const seMide = !en && mk === 1 && (MANO || gopt === 'auto');
    let q0 = document.body.classList.contains('entele') ? 1 : 0;   // en una tele se empieza un punto por debajo
    if (MANO) q0 = CAL.tinta ? 0 : 3;   // en los móviles y las tablets manda lo elegido en Opciones: bajo, medio o alto (calidad.js)
    else if (gopt === 'baja') q0 = 3;
    else if (Q.auto) { try { q0 = clamp(Math.round(Number(localStorage.getItem(qKey) ?? q0) || 0), 0, 4); } catch { /* */ } }
    if (!MANO) { Q.lvl = q0; nit.nueva(); } if (q0 || nit.k < 1) setQ(q0);
    // Si cambian los gráficos en Opciones con el juego en marcha, se nota al momento
    const agua0 = CAL.agua, alGfx = (e) => {
      if (this.aguaQ !== CAL.agua && (this.aguaQ !== undefined || CAL.agua !== agua0)) { this.aguaQ = CAL.agua; this.scene.traverse((o) => { for (const m of [].concat(o.material || [])) m.needsUpdate = true; }); if (this.gl.sol) this.gl.sol.vale = false; this.fria = 1; }   // los materiales llevan otra luz
      if (MANO) { Q.auto = Q.auto && !calMano(); nit.nueva(); } else Q.auto = e.detail === 'auto';
      if (this.gfxAl) { this.gfxAl(e.detail); return; } if (MANO) { setQ(CAL.tinta ? 0 : 3); return; } Q.lvl = e.detail === 'baja' ? 3 : e.detail === 'auto' && document.body.classList.contains('entele') ? 1 : 0; nit.nueva(); setQ(Q.lvl);
    };
    addEventListener('pa-gfx', alGfx); this.offGfx = () => removeEventListener('pa-gfx', alGfx);
    let last = null, nP = -1; this.otroTam = true; this.fria = 2;
    // Lo que mide la pantalla se mira solo cuando cambia: preguntarlo en cada fotograma obligaba al navegador a colocar la página dos veces
    this.ro = new ResizeObserver(() => { this.otroTam = true; }); this.ro.observe(this.canvas); this.ro.observe(this.pads);
    // El dibujo no se para con la pausa (por si cambia el tamaño de la pantalla), pero no avanza nada
    const loop = (t) => {
      if (!this.alive) return;
      window.requestAnimationFrame(loop);
      const quieto = enPausa(), nH = this.pads.childElementCount, top = this.topPad || 0; if (nH !== nP || top !== this.topNow) { nP = nH; this.otroTam = true; }
      if (quieto && !this.otroTam) return;
      if (last === null) last = t - corrido();
      const now = quieto ? last : Math.max(last, t - corrido());
      const raw = (now - last) / 1000;
      const dt = Math.min(0.05, raw); last = now;
      this.t += dt;
      if (seMide && !quieto) { const r = nit.mide(raw, this.minF || (MANO ? (CAL.sombra ? 48 : 30) : Q.lvl < 2 ? 38 : 26)); if (r) (this.alNit || alNit)(r); }
      if (this.otroTam) {
        this.otroTam = false;
        // Los botones de la tablet van debajo del dibujo, sin taparlo.
        const padH = nH ? this.pads.offsetHeight : 0; if (padH !== this.padH || top !== this.topNow) { this.padH = padH; this.topNow = top; this.canvas.style.top = `${top}px`; this.canvas.style.height = `calc(100% - ${padH + top}px)`; }
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        if (w && h && (w !== this.w || h !== this.h)) {
          this.w = w; this.h = h;
          this.renderer.setSize(w, h, false);
          this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
          if (this.onResize) this.onResize(w / h);
        }
      }
      if (this.camGoal) {
        const g = this.camGoal, k = 1 - Math.exp(-dt * g.speed);
        this.camera.position.lerp(g.pos, k);
        g.cur.lerp(g.look, k);
        this.camera.lookAt(g.cur);
      }
      MGDBG.frames++;
      try { if (this.frame && !quieto) { if (en) callado(() => this.frame(dt, this.t)); else this.frame(dt, this.t); } } catch (e) { console.error(e); }
      if (!quieto) this.palco?.paso(dt);
      if (MGDBG.norender || !this.w || nit.son || (!en && gl.uso !== this)) return;   // (si el minijuego siguiente ya ha cogido el lienzo, este no pinta nada más: dejaba puesta su pantalla partida)
      try { this.pinta(() => { if (this.draw) this.draw(dt, this.t); else if (Q.lvl >= 3) this.renderer.render(this.scene, this.camera); else this.effect.render(this.scene, this.camera); }); this.palco?.dibuja(); } catch (e) { console.error(e); }
    };
    window.requestAnimationFrame(loop);
  }
  // Los puntos por punto de pantalla, sin cambiar el lienzo dos veces
  ponPr(pr) { const r = this.renderer; if (pr === r.getPixelRatio()) return; if (this.w) r.setDrawingBufferSize(this.w, this.h, pr); else r.setPixelRatio(pr); }
  // Un fotograma con la luz de ahora: colores de la hora en luces, niebla y fondo (solo mientras se dibuja), sombras del sol y acabado
  // El punto del suelo que mira una cámara: de ahí salen los faroles que se encienden y el centro de las sombras. lejos: lo más lejos que puede quedar cuando la cámara mira de frente
  lampas(cam) {
    const m = this.mira, e = cam.matrixWorld.elements, h = cam.position.y - 0.2, dy = -e[9], k = dy < -0.3 ? Math.min(60, h / -dy) : Math.min(this.lejos || 15, dy < -0.02 ? h / -dy : 15); m.set(cam.position.x - e[8] * k, Math.max(0, cam.position.y - e[9] * k), cam.position.z - e[10] * k);
    return cercanas(m, [m.x, m.y + 6, m.z + 2, this.pista || 16]);
  }
  /** Con varias vistas a la vez, cada una enciende lo que tiene cerca: se llama justo antes de dibujarla. */
  alumbra(cam) { if (!this.dentro) { cam.updateMatrixWorld(); ponLamparas(this.lampas(cam)); } }
  pinta(dibuja) {
    const S = this.scene, fuera = !this.dentro, q = fuera ? ahora(this.hora ? HORA_FIJA[this.hora] : undefined) : dentroQ, gl = this.gl, lv = this.q.lvl, G = this._g ||= [], fo = this._fo ||= { a: new THREE.Color(), b: new THREE.Color() }; let n = 0, nie = null, fon = null;
    ponHora(q, { mini: true, cielo: fuera, t: this.t, lamp: this.lampas(this.camera), fino: lv < 3 ? CAL.agua : 0 });
    // Las luces, la niebla y el fondo toman el color de la hora solo mientras se dibuja: aquí se guarda cómo estaban (siempre en los mismos huecos, sin crear nada en cada fotograma)
    if (fuera) {
      const f = factor(q), D = ahoraDia();
      for (const l of S.children) {
        if (l.isLight !== true || !(l.isHemisphereLight || l.isDirectionalLight)) continue; const g = G[n] ||= { l: null, a: new THREE.Color(), b: new THREE.Color(), p: new THREE.Vector3() }; n++; g.l = l; g.a.copy(l.color);
        if (l.isHemisphereLight) { g.b.copy(l.groundColor); l.color.multiply(f.cie); l.groundColor.multiply(f.tie); } else { g.p.copy(l.position); l.color.multiply(f.sol); l.position.addScaledVector(LZ.uSolD.value, l.position.length() * 0.8); }
      }
      if (S.fog && !S.fog.fija) { nie = S.fog; fo.a.copy(nie.color); tono(tinta2(nie.color, q.hor, D.hor)); }
      if (S.background?.isColor && !S.background.fija) { fon = S.background; fo.b.copy(fon); tono(tinta2(fon, q.hor, D.hor)); }
    }
    try {
      if (fuera && this.solar !== false && CAL.agua && lv < 3 && !this.esp) this.sombras(q.p);
      gl.aca.nivel(CAL.agua > 1 && lv < 1 && !this.esp ? 1 : 0); const fin = gl.aca.abre(); if (this.fria && !--this.fria) this.renderer.compile(S, this.camera);   // (lo que saldrá más tarde, ya preparado: así no da un tirón la primera vez)
      dibuja(); if (fin) gl.aca.cierra(q);
    } finally { for (let i = 0; i < n; i++) { const g = G[i], l = g.l; l.color.copy(g.a); if (l.isHemisphereLight) l.groundColor.copy(g.b); else l.position.copy(g.p); g.l = null; } if (nie) nie.color.copy(fo.a); if (fon) fon.copy(fo.b); neutro(); }
  }
  // Sombras del sol sobre el decorado: una foto que solo se repite si cambia el tramo del día, si la cámara se va lejos o si el juego dice que ha movido el decorado (sombraVieja)
  sombras(p) {
    const s = this.gl.sol ||= new SombraSol(this.gl.renderer, this.scene, 2048), t = sombraDe(p, luzS), o = this.solar || NADA, m = this.mira, r = o.r || 34; if (s.s !== this.scene) { s.s = this.scene; s.vale = false; }
    foco.set(o.x ?? m.x, o.y ?? 0, o.z ?? m.z);
    if (!s.vale || s.i !== t.i || this.sombraVieja || s.foco.distanceToSquared(foco) > r * r * 0.2) { s.i = t.i; this.sombraVieja = false; s.haz(luzS, foco, r, r, 80); }
    s.usa(t.k * 0.85);
  }
  setCam(pos, look) {
    this.camera.position.copy(pos);
    this.camera.lookAt(look);
    this.camGoal = null;
  }
  big(txt, cls = '') {
    const b = this.bigEl;
    b.className = 'big';
    b.textContent = txt || '';
    // Textos largos: letra más pequeña para que quepan en una línea (cuenta lo que mide ya traducido, y el ancho del tablero, que no siempre es toda la pantalla)
    const n = (window.CCi?.tr(txt || '') || txt || '').length, an = Math.min(1, (this.el.clientWidth || innerWidth) / innerWidth);
    // (los de «go», que son enormes, solo se quedan enormes si son cortos, como ¡YA! o ¡STOP!)
    const go = /\bgo\b/.test(cls);
    b.style.fontSize = n > 12 || (go && n > 7) ? (self.PAz?.v || String)(`clamp(26px, ${((go ? 132 : 108) / n * an).toFixed(2)}vw, 128px)`) : '';
    // En pantallas bajas el marcador puede ocupar dos filas: el cartel empieza por debajo
    b.style.top = '';
    if (txt && this.hud.childElementCount) {
      const H = this.el.clientHeight || 1, low = this.hud.offsetTop + this.hud.offsetHeight + 10 + b.offsetHeight / 2;
      if (low > H * 0.27 && low < H * 0.62) b.style.top = low + 'px';
    }
    if (cls) { void b.offsetWidth; b.className = 'big ' + cls; }
    this.subBajo();
  }
  sub(txt) { this.subEl.textContent = txt || ''; this.subBajo(); }
  // Si el cartel ha tenido que bajar (marcador de dos filas en pantallas bajas), la frase baja con él y no se pisan
  subBajo() {
    const b = this.bigEl, s = this.subEl; s.style.top = '';
    if (b.textContent && s.textContent) { const y = b.offsetTop + b.offsetHeight / 2 + 6; if (y > s.offsetTop) s.style.top = y + 'px'; }
  }
  help(txt) { this.helpEl.textContent = txt || ''; this.helpEl.hidden = !txt; }
  // Suelta de la memoria gráfica una pieza que se quita de la escena a mitad de partida.
  free(o) {
    o.removeFromParent();
    freeTree(o);
  }
  dispose() {
    if (!this.alive) return;
    this.alive = false; this.offGfx(); this.ro.disconnect();
    // Si ha ido muy sobrado toda la partida, la próxima vez prueba un nivel mejor
    const Q = this.q, nit = this.nit; nit.fin();
    if (!MANO && Q.auto && Q.lvl > 0 && nit.cnt >= 5 && nit.k > 0.95 && nit.sum / nit.cnt > 50) { try { localStorage.setItem(Q.key, String(Q.lvl - 1)); } catch { /* */ } }
    this.palco?.cierra();
    this.frame = this.draw = this.onResize = null;
    freeTree(this.scene);
    this.scene.clear();
    // Si el minijuego siguiente ya ha cogido el lienzo compartido, este no lo toca
    const r = this.renderer, mio = this.esp || !GL || GL.uso === this;
    if (mio) try {
      r.setScissorTest(false);
      r.setViewport(0, 0, this.w || 1, this.h || 1);
      r.renderLists.dispose();
    } catch { /* */ }
    if (mio) this.canvas.remove();
    this.el.remove();
    if (this.esp) { try { r.dispose(); r.forceContextLoss(); } catch { /* */ } return; }
    if (!mio) return;
    // Entre minijuegos el motor se queda vivo, pero con un lienzo mínimo: a tamaño completo le quitaba memoria gráfica al tablero.
    try { r.setSize(2, 2, false); } catch { /* */ }
    // Si aun así queda memoria gráfica sin soltar, se reinicia el motor entero (el siguiente minijuego crea otro).
    const mem = r.info.memory;
    if (mem.geometries > 90 || mem.textures > 40) dropGL();
  }
}
// Libera geometrías, materiales y texturas propias de un árbol (las compartidas, marcadas con keep, se quedan).
function freeTree(root) {
  const seen = new Set();
  root.traverse((o) => {
    const g = o.geometry; if (o.isInstancedMesh) o.dispose();
    if (g && !o.isSprite && !g.userData.keep && !seen.has(g)) { seen.add(g); g.dispose(); }
    for (const m of [].concat(o.material || [])) {
      if (!m || m.userData.keep || seen.has(m)) continue;
      seen.add(m);
      for (const k of ['map', 'alphaMap', 'emissiveMap']) if (m[k] && !m[k].userData.keep) m[k].dispose();
      m.dispose();
    }
  });
}

// Sprite con el nombre del jugador.
// Un símbolo que flota mirando a la cámara (simbolos.js)
export function simbolo(i, s = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; traza(cv.getContext('2d'), i, 64, 64, 46);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); q.scale.setScalar(s); q.renderOrder = 9;
  q.material.userData.outlineParameters = { visible: false }; return q;
}
export function nameTag(nm, color, size = 0.55) {
  const e = SIM.on ? SIM.eq.get(nm) : undefined, s = textSprite(nm, color, size, e === undefined ? false : 'f' + EQUIPO[e]);   // por parejas y con los símbolos puestos, la forma de su equipo
  s.material.depthTest = true;
  return s;
}

// Confeti: cuadraditos de colores que saltan y caen.
const CONF_COL = ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffd23f', '#9b5cff', '#ffffff'].map((c) => { const m = flat(c); m.userData.keep = true; return m; });
// Con el juego y el mando en el mismo móvil hay dos escenas a la vez: algo menos de resolución
const nitido = () => (document.body.classList.contains('aqui') ? Math.max(0.8, CAL.dpr * 0.75) : CAL.dpr);
export function confetti(stage, pos, n = 40, spread = 1) {
  n = Math.ceil(n * CAL.fx);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(G.box, CONF_COL[i % CONF_COL.length]);
    m.scale.set(0.14, 0.14, 0.03);
    m.position.copy(pos);
    const a = Math.random() * Math.PI * 2, sp = rand(2, 6) * spread;
    stage.fx.push({ m, v: new THREE.Vector3(Math.cos(a) * sp, rand(3, 8) * spread, Math.sin(a) * sp * 0.6), r: new THREE.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), t: 0 });
    stage.scene.add(m);
  }
}
export function stepFx(stage, dt) {
  if (!stage.fx.length) return;
  stage.fx = stage.fx.filter((c) => {
    c.t += dt;
    c.v.y -= 9 * dt;
    c.v.multiplyScalar(1 - dt * 0.8);
    c.m.position.addScaledVector(c.v, dt);
    c.m.rotation.x += c.r.x * dt; c.m.rotation.y += c.r.y * dt; c.m.rotation.z += c.r.z * dt;
    if (c.t > 2.4) { stage.scene.remove(c.m); return false; }
    return true;
  });
}

// El marcador en corto, para los móviles (mk en el aviso en directo): [reloj, prisa, un valor por equipo, los que van ganando].
// Los puntos de vida viajan como «~2/3» y en el móvil se vuelven a pintar como puntos. Un valor vacío no se enseña.
const sinHtml = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const enCorto = (h) => (/class="pips"/.test(h) ? String(h).split('class="pips"').slice(1).map((x) => { const l = x.split('</span>')[0].match(/<i[^>]*>/g) || []; return `~${l.filter((i) => /\bon\b/.test(i)).length}/${l.length}`; }).join(' ') : sinHtml(h));
export function marcaMovil(info, vals, reloj = '', prisa = false, lead = []) {
  const mk = [sinHtml(reloj), prisa ? 1 : 0, vals.map(enCorto), lead.filter((i) => i >= 0)], k = JSON.stringify(mk);
  if (k === info.mkK) return;
  info.mkK = k; info.mk = mk; info.mkAvisa?.();
}
// Marcador de arriba. vals: un texto (HTML) por equipo; lead: índices que van ganando; corto: lo mismo para los móviles, si hace falta más breve («~2/3» son puntos de vida).
export function scoreHud(stage, info, vals, extra = '', lead = [], corto = vals) {
  const t0 = info.teams.map((t, i) => `<div class="sc${lead.includes(i) ? ' lead' : ''}">${info.mg?.mode === '2v2' && forma(EQUIPO[i], esc(t.col)) || `<span class="d" style="background:${esc(t.col)}"></span>`}<span class="nm">${esc(t.hud || t.nm)}</span> <b>${vals[i]}</b></div>`), m = Math.ceil(t0.length / 2);
  // La cuenta atrás (o la ronda) va siempre en el centro, con los marcadores a los lados
  stage.hud.innerHTML = `<div class="hl">${t0.slice(0, m).join('')}</div>${extra}<div class="hr">${t0.slice(m).join('')}</div>`;
  marcaMovil(info, corto, extra, /\bhurry\b/.test(extra), lead);
}

// Podio final con las monedas de cada uno: en su propio archivo
export { podium } from './mgpod.js';

// Clasificación de equipos (más es mejor) con desempate opcional (menos es mejor). Los empates exactos comparten puesto.
export function rankBy(vals, tie = null) {
  const r = vals.map((v, i) => ({ i, v, t: tie ? tie[i] : 0, x: Math.random() }));
  r.sort((a, b) => b.v - a.v || a.t - b.t || a.x - b.x);
  const out = r.map((o) => o.i);
  // Empate exacto (también en el desempate): comparten puesto y se reparten los premios. pos es, por ejemplo, [1, 2, 2, 4]
  const pos = r.map((_, i) => i + 1), eq = (x, y) => Math.abs(x - y) < 1e-9;
  for (let i = 1; i < r.length; i++) if (eq(r[i].v, r[i - 1].v) && eq(r[i].t, r[i - 1].t)) pos[i] = pos[i - 1];
  if (pos.some((q, i) => q !== i + 1)) out.pos = pos;
  return out;
}

// Datos comunes: equipos, colores, quién juega en la tablet.
export function setup(opts) {
  const { mg, pl } = opts;
  const team = new Map();
  mg.tm.forEach((ids, ti) => ids.forEach((id) => team.set(id, ti)));
  SIM.eq.clear(); if (mg.mode === '2v2') for (const p of pl) if (team.has(p.id)) SIM.eq.set(p.nm, team.get(p.id));
  const nmOf = (id) => pl.find((p) => p.id === id)?.nm || '?';
  const ownCol = (ids) => pl.find((p) => p.id === ids[0])?.co || '#fff';
  const teams = mg.tm.map((ids, ti) => {
    let col = ids.length === 1 ? ownCol(ids) : TEAM_COL[ti % 2];
    // En uno contra todos, el equipo no repite el color de quien va solo
    const solo = ids.length > 1 ? mg.tm.find((t, k) => k !== ti && t.length === 1) : null;
    if (solo && ownCol(solo).toLowerCase() === col.toLowerCase()) col = TEAM_COL[(ti + 1) % 2];
    // Papel secreto: el marcador no puede decir quién va solo
    if (mg.sec) return { ids, nm: ti ? 'La tripulación' : 'El topo', hud: ti ? 'Tablas' : 'Agua', col: ti ? '#e8b46a' : '#3fb4f0' };
    return { ids, nm: teamName(mg, ti, nmOf), col };
  });
  const pads = pl.filter((p) => p.pad && !p.bot);
  pads.forEach((p, i) => { p.key = KEYS[i] ? KEYS[i][0] : null; p.keyNm = KEYS[i] ? KEYS[i][1] : ''; });
  // stats: datos para los premios finales (cada juego apunta lo suyo por jugador) · rec: la marca de cada persona, para los récords (marcas.js)
  const rec = {};
  return { ...opts, team, teams, nmOf, pads, input: null, skip: null, prac: null, stats: {}, rec,
    marcas: (rig, f) => { for (const r of rig) { const v = f(r); if (typeof v === 'number' && isFinite(v)) rec[r.p.id] = v; } } };
}
export const keyOwner = (pads, e) => pads.find((q) => q.key === e.code) || (pads.length === 1 && e.code === 'Space' ? pads[0] : null);

// Valor de cada equipo: la media de sus jugadores (con equipos iguales da lo mismo que la suma).
export function teamAvg(teams, valOf) {
  return teams.map((tm) => tm.ids.reduce((a, id) => a + (valOf(id) || 0), 0) / Math.max(1, tm.ids.length));
}
export const fmtV = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));
export const vibrate = (p) => haptic(p);   // respeta los ajustes de vibración del móvil

// Parpadeo fantasma: vuelve semitransparente a un animal con materiales propios (los compartidos no se tocan).
export function setGhost(a, on) {
  const u = a.userData;
  if (!!u.ghost === !!on) return;
  if (on) {
    const made = new Map();
    a.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      let m = made.get(o.material);
      if (!m) {
        m = o.material.clone();
        const op = { ...(o.material.userData.outlineParameters || {}) };
        delete op.alpha;   // así el contorno se desvanece igual que el cuerpo
        m.userData = { ...o.material.userData, keep: false, outlineParameters: op };
        m.transparent = true;
        made.set(o.material, m);
      }
      o.userData.m0 = o.material; o.material = m;
    });
    u.ghost = [...made.values()];
  } else {
    a.traverse((o) => { if (o.userData.m0) { o.material = o.userData.m0; o.userData.m0 = null; } });
    for (const m of u.ghost) m.dispose();
    u.ghost = null;
  }
}
export function ghostOpacity(a, v) { for (const m of a.userData.ghost || []) m.opacity = v; }

// Mezcla con semilla (para que tablet y móvil generen lo mismo).
export function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// Envía el estado en directo a los móviles como mucho cada `ms`, salvo si cambia la fase.
// Durante el ensayo añade pr: [segundos que quedan, cuántos han pulsado Saltar, cuántos hay].
export function liveSender(info, g, ms = 66) {
  let last = 0, lastPh = '', timer = 0, pend = null, ult = null;
  const flush = () => { timer = 0; if (pend) { last = performance.now(); if (info.mk) pend.mk = info.mk; info.onLive(pend); pend = null; } };
  const manda = (o, force = false) => {
    ult = o; pend = { n: info.mg.n, g, ...o };
    if (info.prac) pend.pr = [info.prac.left, info.prac.sk, info.prac.of];
    if (force || o.ph !== lastPh || performance.now() - last >= ms) { lastPh = o.ph; clearTimeout(timer); flush(); }
    else if (!timer) timer = setTimeout(flush, ms - (performance.now() - last));
  };
  info.mkAvisa = () => { if (ult && !pend) manda(ult); };   // ha cambiado el marcador y el juego no tenía nada más que contar
  return manda;
}

// Ensayo: 10 s para probar los mandos la primera vez que sale cada minijuego en la partida.
// Mientras dura, info.prac está activo; se corta antes si todos los que tienen móvil pulsan «Saltar».
// tick() se llama cada 100 ms para que el juego reenvíe su estado. Devuelve true si hubo ensayo.
// Cuando la pantalla se divide, antes de empezar sale en grande de quién es cada trozo, para saber dónde hay que mirar.
// l: [{ r: [x, y, ancho, alto], pl: [jugadores], c: color }]
export async function nombres(stage, l, ms = 2700) {
  if (!stage.alive || l.length < 2 || MARCO.el || stage.esp || MGDBG.sinnom) return;
  stage.big(''); stage.sub(''); stage.help('');
  const els = l.map(({ r: [x, y, w, h], pl, c }) => {
    const e = document.createElement('div'), n = pl.length, lar = Math.max(...pl.map((p) => [...p.nm].length), 3), uno = n === 1 && h > w * 0.42;
    // Lo más grande que quepa: a lo ancho, el nombre (y el retrato, si va al lado) y a lo alto, todas las filas
    const f = Math.min((w * 0.86) / (lar * 0.62 + (uno ? 0 : 1.8)), (h * 0.74) / (uno ? 3.2 : 1.75 * n), 170 * (self.PAz?.gz || 1));
    e.className = uno ? 'nmz uno' : 'nmz'; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;font-size:${f.toFixed(1)}px;--c:${c};--b:${clamp(Math.min(w, h) * 0.022, 5, 14 * (self.PAz?.gz || 1)).toFixed(1)}px;--t:${ms}ms`;
    e.innerHTML = pl.map((p) => { const u = portrait(p); return `<span>${u ? `<img src="${u}" alt="" style="background:${esc(p.co)}">` : ''}<b>${esc(p.nm)}</b></span>`; }).join('');
    stage.el.append(e); return e;
  });
  stage.el.classList.add('connom'); sfx.turn(); await wait(ms); els.forEach((e) => e.remove()); stage.el.classList.remove('connom');
}
export async function practice(stage, info, tick, secs = 10) {
  const humans = info.pl.filter((p) => !p.bot);
  if (!info.mg.prac || !humans.length || MGDBG.noprac) return false;
  const el = document.createElement('div');
  el.className = 'prac';
  el.innerHTML = '<b>ENSAYO</b><span>No cuenta: probad los mandos</span><small></small><i><u></u></i>';
  stage.el.appendChild(el);
  const skipped = new Set();
  info.skip = (pid) => { if (humans.some((p) => p.id === pid) && !skipped.has(pid)) { skipped.add(pid); sfx.tap(); } };
  const t0 = performance.now();
  sfx.turn();
  for (;;) {
    const left = secs - (performance.now() - t0) / 1000;
    if (left <= 0 || skipped.size >= humans.length || !stage.alive) break;
    info.prac = { left: Math.ceil(left), sk: skipped.size, of: humans.length };
    el.querySelector('u').style.width = `${(left / secs) * 100}%`;
    el.querySelector('small').textContent = skipped.size ? `Saltar: ${skipped.size} de ${humans.length}` : `${Math.ceil(left)} s`;
    try { tick?.(); } catch (e) { console.warn(e); }
    await wait(100);
  }
  info.prac = null; info.skip = null;
  el.remove();
  return true;
}

// Lado de las flechas de movimiento en los mandos que las tienen: a la izquierda (lo normal) o a la derecha, a gusto de
// cada uno; se guarda en el móvil. El mando pone joystick y botón en una fila con la clase swaprow (joystick primero):
// con el lado derecho la fila se dibuja al revés. El botón «Lado» de la barra del mando sale solo cuando hay una fila así.
const SIDE_KEY = 'pa.ctlside2';   // clave nueva: todos los móviles vuelven a empezar con el joystick a la izquierda
export const ctlSide = () => { try { return localStorage.getItem(SIDE_KEY) === 'r' ? 'r' : 'l'; } catch { return 'l'; } };
export function setCtlSide(s) {
  const r = s === 'r';
  try { localStorage.setItem(SIDE_KEY, r ? 'r' : 'l'); } catch { /* */ }
  document.body.classList.toggle('ctl-r', r);
  dispatchEvent(new Event('ctlside'));
}
if (typeof document !== 'undefined' && document.body) document.body.classList.toggle('ctl-r', ctlSide() === 'r');

// Retraso de la red visto desde este móvil: la ida y vuelta más corta medida hace poco con la tablet (ms), o null.
// Lo rellena la pantalla del mando con su medidor de ping; los juegos de ritmo lo usan para poner su reloj en hora.
export const LAG = { rtt: null };
// Reloj común de la partida: la referencia es la tablet. nowMs() es un reloj en milisegundos que no da saltos;
// CLOCK.off es lo que este dispositivo tiene que sumar al suyo para tener el de la tablet (en la tablet, 0;
// en un móvil, null hasta que el ping da una medida buena). hostNow() es la hora de la tablet ahora mismo y
// toLocal(h) convierte una hora de la tablet a la de nowMs() de este dispositivo.
export const CLOCK = { off: null, rtt: null, n: 0 };
export const nowMs = () => performance.timeOrigin + performance.now() + (MGDBG.skew || 0);
/** La hora de verdad, sin descontar las pausas: solo para poner los relojes en hora y para la propia pausa. */
export const nowReal = () => window.performance.timeOrigin + window.performance.now() + (MGDBG.skew || 0);
export const clockOk = () => CLOCK.off !== null;
export const hostNow = () => nowMs() + (CLOCK.off || 0);
export const toLocal = (hostMs) => hostMs - (CLOCK.off || 0);

// ---------- Toques en el mando (también con el mando girado 90°) ----------
const rotated = (el) => !!el.closest('.rot');
// Posición de un toque dentro de un elemento: [u, v] de 0 a 1 y [ancho, alto] del elemento, en su propio sentido.
export function relXY(el, e) {
  const r = el.getBoundingClientRect(), W = el.offsetWidth, H = el.offsetHeight;   // (el tamaño propio: en la explicación el mando está encogido)
  if (rotated(el)) return [(e.clientY - r.top) / r.height, (r.right - e.clientX) / r.width, W || r.height, H || r.width];
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, W || r.width, H || r.height];
}
// Joystick grande y flotante. Tiene su sitio fijo, pero si se toca fuera de él, salta a donde está el dedo (y vuelve a su
// sitio al soltar). Si el dedo se aleja mucho, la base lo va siguiendo. Se puede tocar en toda la fila de alrededor
// (la que tiene la clase swaprow o lvrow), menos encima de los botones.
// onMove(x, y) con valores de -1 a 1 (y positivo hacia abajo); label es el texto de ayuda de debajo (opcional).
const DP_ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5 21 18H3z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
const JOY_DEAD = 0.13, JOY_FULL = 0.6, JOY_LEASH = 1.05;   // en radios de la base: zona muerta, a tope y a partir de dónde la base sigue al dedo
export function dpad(zone, onMove, label = '') {
  if (PC && label && !zone.closest('.dmf')) label = 'Muévete con las flechas o arrastra con el ratón';
  zone.classList.add('dpz');
  zone.innerHTML = `<div class="dp"><i class="u">${DP_ARROW}</i><i class="r">${DP_ARROW}</i><i class="d">${DP_ARROW}</i><i class="l">${DP_ARROW}</i><b class="nub"></b></div>${label ? `<span class="lab">${label}</span>` : ''}`;
  const row = zone.parentElement, area = row && row.matches('.lvrow,.swaprow') ? row : zone;
  area.classList.add('dpa');
  const pad = zone.firstElementChild, nub = pad.querySelector('.nub');
  let id = null, S = 180, bx = 0, by = 0, lx = 0, ly = 0;   // bx, by: cuánto se ha movido la base de su sitio
  // Sitio de reposo: pegado al lado (izquierda, o derecha con «Lado») y abajo, donde cae el pulgar. qx, qy: respecto al centro de la zona
  let qx = 0, qy = 0;
  const size = () => {
    const W = zone.clientWidth, H = zone.clientHeight, fr = zone.querySelector('.lab')?.offsetHeight, lab = fr ? fr + 11 : 6, m = Math.min(W, H - lab);   // la frase de abajo puede ocupar dos líneas: el joystick no la pisa
    if (!(m > 0)) return;
    const k = (zone.closest('.dmf') ? self.PAz?.mm : self.PAz?.m) || 1;   // el tamaño del mando (escala.js); con un botón al lado, un pelín menos
    S = clamp(m * 0.98 * Math.min(1, k) * (area.querySelector('button') ? 0.91 : 1), 104, 300 * k);
    const tall = H > S * 1.5, side = document.body.classList.contains('ctl-r') ? 1 : -1;
    qx = side * Math.max(0, W / 2 - S / 2 - 6);
    qy = Math.max(0, Math.min(H / 2 - S / 2 - lab, tall ? H * 0.22 : H));
    pad.style.setProperty('--s', `${S}px`);
    pad.style.left = `calc(50% + ${qx.toFixed(1)}px)`; pad.style.top = `calc(50% + ${qy.toFixed(1)}px)`;
    area.style.setProperty('--jy', `${qy.toFixed(1)}px`);   // el botón de al lado se pone a la misma altura
  };
  const base = () => { pad.style.transform = bx || by ? `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)` : ''; };
  const emit = (x, y) => { x = Math.round(x * 100) / 100; y = Math.round(y * 100) / 100; if (x === lx && y === ly) return; lx = x; ly = y; onMove(x, y); };
  // Dedo respecto al centro de reposo, en píxeles del mando (relXY ya tiene en cuenta el mando girado)
  const rel = (e) => {
    const [u, v, W, H] = relXY(area, e), own = area === zone;
    return [u * W - (own ? 0 : zone.offsetLeft) - zone.offsetWidth / 2 - qx, v * H - (own ? 0 : zone.offsetTop) - zone.offsetHeight / 2 - qy];
  };
  const move = (e) => {
    const [px, py] = rel(e), R = S / 2;
    let dx = px - bx, dy = py - by, d = Math.hypot(dx, dy);
    if (d > R * JOY_LEASH) { const k = 1 - (R * JOY_LEASH) / d; bx += dx * k; by += dy * k; dx = px - bx; dy = py - by; d = R * JOY_LEASH; base(); }
    const t = d > 0 ? Math.min(1, (R * JOY_FULL) / d) : 1;
    nub.style.transform = `translate(${(dx * t).toFixed(1)}px,${(dy * t).toFixed(1)}px)`;
    const q = d / R, dead = lx || ly ? JOY_DEAD * 0.6 : JOY_DEAD;
    if (q < dead) return emit(0, 0);
    // Un imán suave hacia los cuatro lados: ir recto no pide un pulso de cirujano
    const a0 = Math.atan2(dy, dx), k4 = Math.round(a0 / (Math.PI / 2)) * (Math.PI / 2), off = a0 - k4;
    const a = k4 + Math.sign(off) * (Math.PI / 4) * Math.pow(Math.abs(off) / (Math.PI / 4), 1.4);
    const m = clamp((q - JOY_DEAD * 0.6) / (JOY_FULL - JOY_DEAD * 0.6), 0.18, 1);
    emit(Math.cos(a) * m, Math.sin(a) * m);
  };
  area.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    if (id !== null) return;
    id = e.pointerId;
    try { area.setPointerCapture(id); } catch { /* */ }
    size();
    const [px, py] = rel(e);
    bx = by = 0;
    if (Math.hypot(px, py) > S / 2) { bx = px; by = py; }
    pad.classList.add('act');
    base(); vibrate(6);
    move(e);
  });
  area.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null; bx = by = 0;
    pad.classList.remove('act'); nub.style.transform = '';
    base(); emit(0, 0);
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(ev, end);
  area.addEventListener('contextmenu', (e) => e.preventDefault());
  requestAnimationFrame(size);
  if (typeof ResizeObserver === 'function') new ResizeObserver(size).observe(zone);
  addEventListener('ctlside', size);
}
// Cruceta: cuatro flechas grandes para los juegos en cuadrícula. Se mantiene pulsada, se puede pasar de una flecha a otra sin
// levantar el dedo y, con dos dedos, manda la última que se tocó. Tocar cerca también vale: cuenta la flecha más próxima.
// onMove(x, y): (0, −1) arriba, (0, 1) abajo, (−1, 0) izquierda, (1, 0) derecha y (0, 0) al soltar. Con dos, solo hay izquierda y derecha, más grandes, y una frase debajo.
const CRUZ = { u: [0, -1], r: [1, 0], d: [0, 1], l: [-1, 0] }, CRU_FL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5 20.5 17h-17z" fill="#1d1b3a" stroke="#1d1b3a" stroke-width="2.6" stroke-linejoin="round"/></svg>';
export function cruceta(zone, onMove, dos = false, label = '') {
  zone.classList.add('dpz', 'crz');
  zone.innerHTML = `<div class="cru${dos ? ' cr2' : ''}">${dos ? '' : '<s></s>'}${(dos ? ['l', 'r'] : Object.keys(CRUZ)).map((k) => `<i class="${k}">${CRU_FL}</i>`).join('')}</div>${dos && label ? `<span class="lab">${label}</span>` : ''}`;
  const row = zone.parentElement, area = row && row.matches('.lvrow,.swaprow') ? row : zone;
  area.classList.add('dpa');
  const pad = zone.firstElementChild, dedos = new Map();
  let S = 200, qx = 0, qy = 0, ult = '';
  const size = () => {
    const W = zone.clientWidth, H = zone.clientHeight;
    if (!(Math.min(W, H) > 0)) return;
    const k = (zone.closest('.dmf') ? self.PAz?.mm : self.PAz?.m) || 1;
    S = clamp(Math.min(W, dos ? H * 1.5 : H) * 0.98 * Math.min(1, k), 132, (dos ? 340 : 320) * k);
    const side = document.body.classList.contains('ctl-r') ? 1 : -1, la = dos && zone.querySelector('.lab'), alto = dos ? S * 0.56 + (la ? la.offsetHeight + 12 : 0) : S;
    qx = side * Math.max(0, Math.min(W / 2 - S / 2 - 4, W * 0.16));
    qy = Math.max(0, Math.min(H / 2 - alto / 2 - 6, H > S * 1.5 ? H * 0.2 : dos ? H * 0.12 : H));
    if (la) { la.style.top = `calc(50% + ${(qy + S * 0.28 + 12).toFixed(1)}px)`; la.style.transform = `translateX(${qx.toFixed(1)}px)`; }
    pad.style.setProperty('--s', `${S.toFixed(1)}px`);
    pad.style.left = `calc(50% + ${qx.toFixed(1)}px)`; pad.style.top = `calc(50% + ${qy.toFixed(1)}px)`;
    area.style.setProperty('--jy', `${qy.toFixed(1)}px`);
  };
  const cual = (e) => {
    const [u, v, W, H] = relXY(area, e), own = area === zone;
    const x = u * W - (own ? 0 : zone.offsetLeft) - zone.offsetWidth / 2 - qx, y = v * H - (own ? 0 : zone.offsetTop) - zone.offsetHeight / 2 - qy, d = Math.hypot(x, y);
    if (d < S * 0.07) return dedos.get(e.pointerId) || ''; if (dos) return Math.abs(x) < S * 0.02 ? dedos.get(e.pointerId) || '' : x > 0 ? 'r' : 'l';
    // Al deslizar, la flecha en la que ya está el dedo aguanta un poco: así no salta sola en las esquinas
    const a = Math.abs(x) * (/[lr]/.test(dedos.get(e.pointerId) || '-') ? 1.25 : 1), b = Math.abs(y) * (/[ud]/.test(dedos.get(e.pointerId) || '-') ? 1.25 : 1);
    return a > b ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u';
  };
  const di = () => {
    const k = [...dedos.values()].filter(Boolean).pop() || '';
    if (k === ult) return;
    ult = k;
    for (const b of pad.querySelectorAll('i')) b.classList.toggle('on', b.className.split(' ')[0] === k);
    if (k) vibrate(7);
    onMove(...(CRUZ[k] || [0, 0]));
  };
  area.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault(); size();
    try { area.setPointerCapture(e.pointerId); } catch { /* */ }
    dedos.delete(e.pointerId); dedos.set(e.pointerId, cual(e)); di();
  });
  area.addEventListener('pointermove', (e) => { if (!dedos.has(e.pointerId)) return; const k = cual(e); if (k !== dedos.get(e.pointerId)) { dedos.delete(e.pointerId); dedos.set(e.pointerId, k); di(); } });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(ev, (e) => { if (dedos.delete(e.pointerId)) di(); });
  area.addEventListener('contextmenu', (e) => e.preventDefault());
  requestAnimationFrame(size);
  if (typeof ResizeObserver === 'function') new ResizeObserver(size).observe(zone);
  addEventListener('ctlside', size);
}
// Dedos que hay ahora mismo en la pantalla y quién los tiene. A veces el móvil se come el «soltar» (un aviso del sistema, cambiar
// de aplicación, demasiados dedos a la vez…) y el botón o el joystick se quedaría pillado, sin responder, hasta el siguiente
// minijuego: aquí se descubre ese dedo que ya no está y se suelta por él.
const DEDOS = new Map();
function sueltaDedo(id) {
  const d = DEDOS.get(id); DEDOS.delete(id);
  try { if (d && d.el.isConnected) d.el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true })); } catch { /* */ }
}
if (typeof document !== 'undefined' && typeof PointerEvent === 'function') {
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    // Un dedo que un botón o el joystick se quedó y que el navegador ya no le tiene apuntado, no está. De los demás se sabe
    // cuando llega un dedo que es el primero de todos (isPrimary): entonces no había ningún otro
    for (const [id, d] of [...DEDOS]) if (id !== e.pointerId && (d.cap ? !d.el.hasPointerCapture(id) : e.isPrimary && e.isTrusted)) sueltaDedo(id);
    DEDOS.set(e.pointerId, { el: e.target, cap: false });
  }, true);
  addEventListener('pointerdown', (e) => {   // ya lo han atendido: ¿quién se lo ha quedado?
    const d = DEDOS.get(e.pointerId); let n = e.target;
    while (d && n && n.hasPointerCapture) { if (n.hasPointerCapture(e.pointerId)) { d.el = n; d.cap = true; return; } n = n.parentElement; }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.isTrusted) DEDOS.delete(e.pointerId); }, true);
  const todos = () => { for (const id of [...DEDOS.keys()]) sueltaDedo(id); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) todos(); });
  addEventListener('pagehide', todos);
}
// Botón que se mantiene pulsado (varios dedos a la vez): onDown al tocar, onUp al soltar.
export function holdBtn(el, onDown, onUp) {
  const ids = new Set();
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* */ }
    const was = ids.size;
    ids.add(e.pointerId);
    if (!was) { el.classList.add('dn'); onDown?.(e); }
  });
  const up = (e) => {
    if (!ids.delete(e.pointerId) || ids.size) return;
    el.classList.remove('dn'); onUp?.(e);
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
// Dibujo de cómo coger el móvil.
export function poseSvg(pose) {
  const hand = (x, y, f) => `<path d="M${x} ${y}c${4 * f} -5 ${9 * f} -5 ${11 * f} 0v9c0 4 ${-4 * f} 7 ${-8 * f} 7z" fill="#ffd9b0" stroke="#1d1b3a" stroke-width="2" stroke-linejoin="round"/>`;
  if (pose === 'h') return `<svg viewBox="0 0 74 58" aria-hidden="true"><rect x="9" y="14" width="56" height="30" rx="6" fill="#fff" stroke="#1d1b3a" stroke-width="3"/><rect x="15" y="19" width="44" height="20" rx="2" fill="#3f8cff"/>${hand(5, 30, 1)}${hand(69, 30, -1)}</svg>`;
  if (pose === 'v') return `<svg viewBox="0 0 74 58" aria-hidden="true"><rect x="23" y="3" width="28" height="52" rx="6" fill="#fff" stroke="#1d1b3a" stroke-width="3"/><rect x="28" y="9" width="18" height="38" rx="2" fill="#3f8cff"/>${hand(19, 36, 1)}</svg>`;
  return `<svg viewBox="0 0 74 58" aria-hidden="true"><rect x="6" y="6" width="24" height="46" rx="5" fill="#fff" stroke="#1d1b3a" stroke-width="3"/><rect x="10" y="11" width="16" height="34" rx="2" fill="#3f8cff"/><rect x="36" y="18" width="34" height="22" rx="5" fill="#fff" stroke="#1d1b3a" stroke-width="3"/><rect x="41" y="22" width="24" height="14" rx="2" fill="#3f8cff"/></svg>`;
}

// Texto bonito de la mano (sin móvil) para cada juego.
export const padLabel = (p) => `<div class="pn"><i style="background:${esc(p.co)}"></i>${esc(p.nm)}</div>`;

// Gesto de deslizar en una zona: al soltar llama a cb(apuntado -1..1, fuerza 0..1).
// Gesto de lanzar: se arrastra hacia arriba; la fuerza depende solo de lo largo del gesto.
// Mientras se arrastra, onAim({a, p}) avisa de la dirección (-1 a 1) y la fuerza (0 a 1); al soltar, cb(a, p).
// Si el dedo vuelve cerca del punto de partida, el tiro se cancela (onAim(null) y no se lanza).
const SWIPE_LEN = 0.52, SWIPE_ANG = 0.64;   // recorrido del dedo para fuerza máxima (parte de la altura) y giro para apuntar del todo a un lado (rad)
export const SWIPE_A = 1.3;                 // girando el dedo más allá se llega un poco más lejos: la dirección va de -1,3 a 1,3
export function attachSwipe(zone, cb, onAim) {
  const svg = zone.querySelector('svg'), pw = zone.querySelector('.pw i') || zone.parentElement?.querySelector('.pw i');
  let st = null;
  const calc = (e) => {
    const [u, v, W, H] = relXY(zone, e);
    const dx = (u - st.u) * W, dy = (v - st.v) * H;
    const len = Math.hypot(dx, dy);
    // Recorrido corto pero sin pasarse de sensible: con media zona ya es fuerza máxima y con unos 37° de giro apuntas del todo a un lado
    const ref = Math.max(150, H) * SWIPE_LEN;
    const ok = dy < -14 && len > 22;
    return { W, H, dx, dy, len, ok, a: clamp(Math.atan2(dx, -dy) / SWIPE_ANG, -SWIPE_A, SWIPE_A), p: clamp(len / ref, 0, 1) };
  };
  const draw = (c) => {
    const on = !!(c && c.ok);
    onAim?.(on ? { a: c.a, p: c.p } : null);
    if (pw) pw.style.width = on ? (c.p * 100).toFixed(0) + '%' : '0';
    if (!svg) return;
    if (!c) { svg.innerHTML = ''; return; }
    // La flecha enseña el tiro, no el dedo: como el recorrido es corto, se dibuja ampliada (hasta donde quepa)
    const x1 = st.u * 100, y1 = st.v * 100;
    let x2 = x1 + (c.dx / c.W) * 100, y2 = y1 + (c.dy / c.H) * 100;
    if (on) {
      const th = c.a * 0.8, L = Math.min(c.p * Math.max(150, c.H) * 0.72, Math.max(40, st.v * c.H - 18) / Math.max(0.3, Math.cos(th)));
      x2 = clamp(x1 + (Math.sin(th) * L / c.W) * 100, 3, 97); y2 = y1 - (Math.cos(th) * L / c.H) * 100;
    }
    const col = !on ? '#9aa3b5' : c.p < 0.4 ? '#2fcf76' : c.p < 0.75 ? '#ffb020' : '#ff3d7f';
    // Flecha desde el dedo: línea con punta, más larga cuanta más fuerza
    const ang = Math.atan2((y2 - y1) * c.H, (x2 - x1) * c.W), hx = 16 / c.W * 100, hy = 16 / c.H * 100;
    const tip = (d) => `${x2 + Math.cos(ang + d) * hx},${y2 + Math.sin(ang + d) * hy}`;
    svg.innerHTML = `<circle cx="${x1}" cy="${y1}" r="1" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".35"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1d1b3a" stroke-width="13" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${on ? `<polygon points="${tip(0)} ${tip(2.5)} ${tip(-2.5)}" fill="${col}" stroke="#1d1b3a" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : ''}`;
  };
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (st) return;
    try { zone.setPointerCapture(e.pointerId); } catch { /* */ }
    const [u, v] = relXY(zone, e);
    st = { u, v, id: e.pointerId };
  });
  zone.addEventListener('pointermove', (e) => { if (st && e.pointerId === st.id) draw(calc(e)); });
  const end = (e) => {
    if (!st || e.pointerId !== st.id) return;
    const c = calc(e);
    draw(null);
    st = null;
    onAim?.(null);
    if (e.type === 'pointerup' && c.ok) cb(c.a, c.p);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
}

