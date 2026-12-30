// Gran Premio Animal: carrera de karts de 2 vueltas con objetos.
// La tablet simula la carrera (kartsim.js) y dibuja una vista por cada jugador con móvil (pantalla partida).
// El móvil es el mando: girar a izquierda y derecha, derrapar y usar el objeto. Los karts aceleran solos.
// La pista va elevada: quien se sale se cae, su vista se funde a negro y reaparece parado junto a donde se salió.
// En el puente y por fuera de las dos curvas más cerradas hay quitamiedos: ahí el kart roza la barrera y sigue.
import { MANO, CAL, calMano, calBaja, pide } from './calidad.js';
import { PAL } from './mg-mates.js';
import * as THREE from './vendor/three.module.min.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { ahora, ahoraDia, tinta2, LZ, enciende, luce, domo, farola, DETALLE } from './luz.js';
import { aguaGL } from './agua.js';
import { sfx, setMusic, musicCut } from './sfx.js';
import { esc, wait, rand, clamp, lerp, podium, liveSender, marcaMovil, vibrate, practice, nombres, holdBtn, nameTag, MGDBG } from './mgkit.js';
import { Race, TRACK, LAPS, VMAX, HALF, EDGE, RAMPS, RAMP_IN, RAMP_BIG, PAD_W, PAD_L, FLAT_T, driftLevel, yAt, RAIL_GAP, DRIFT_CHARGE, MILK_T, MILK_FULL, OUT_T, ITEMS, END_AFTER, trackPoint, teamRank, PTS, wrapA } from './kartsim.js';
import { performance, setTimeout, setInterval, clearInterval } from './reloj.js';

const PRAC = 14;          // segundos de ensayo: conducción libre
const STEP = 1 / 60;      // paso de la simulación
const MAX_DT = 0.25;      // lo más que avanza la carrera en un fotograma (por debajo de 4 fps ya no se sigue al reloj)
const CAM_TP = 0.067, CAM_TH = 0.205;   // retraso de la cámara (segundos) al seguir la posición y el rumbo del kart
const DROP = 1.3;         // altura de la calzada sobre el suelo
const T = TRACK;
// El volcán, al este de la isla: siempre a la misma distancia del punto de la pista que más se acerca
const VOLC = (() => { let vx = -1e9; for (let i = 0; i < T.N; i++) vx = Math.max(vx, T.x[i]); return [vx + 45, -9]; })();
const ITEM_NM = { banana: 'Miel', coco: 'Cocos', chili: 'Guindillas', shield: 'Escudo', gold: 'Cabrita dorada', milk: 'Botella de leche' };
// Lo que viaja a los móviles de cada kart: [puesto, vuelta, objeto, cuántos, avisos]
const F = { stun: 1, out: 2, fast: 4, milk: 8, fin: 16, wrong: 32, shield: 64, gold: 128, drift: 256, charged: 512, roll: 1024, auto: 2048, n1: 4096, n2: 8192, dl: 16384, flat: 32768 };

const S1 = 'stroke="#1d1b3a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
export const ICON = {
  banana: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.5h14c1.6 3.6 1.3 8.4-1.8 11.5H6.8C3.7 17.9 3.4 13.1 5 9.5z" fill="#d9743a" ${S1}/><path d="M4.5 13.5h15v4h-15z" fill="#fff0c8" ${S1}/><path d="M4.5 5.5h15v4c-1 0-1.2 3.5-2.5 3.5s-1-2.5-2.2-2.5-1 5-2.6 5-1.3-5-2.5-5-1 2-2.3 2S5.5 9.5 4.5 9.5z" fill="#ffb81c" ${S1}/><path d="M6.5 2.8h11v2.7h-11z" fill="#fff0c8" ${S1}/></svg>`,
  coco: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.5" r="8.5" fill="#8a5a2e" ${S1}/><path d="M5.5 9.5c3-3.5 9-4.5 13-1" fill="none" stroke="#b98347" stroke-width="2" stroke-linecap="round"/><circle cx="9.5" cy="13" r="1.2" fill="#1d1b3a"/><circle cx="14.5" cy="13" r="1.2" fill="#1d1b3a"/><circle cx="12" cy="16.5" r="1.2" fill="#1d1b3a"/></svg>`,
  chili: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6.5c5.5-1 10.5 2.5 10.5 8 0 4-3.5 7-9.5 6.5-2.5-.2-4.5-1.2-5.5-2.5 5 .5 7.5-1.5 7-4.5-.4-2.5-2.5-3.5-4.5-3.5-1 0-1.2-3.5 2-4z" fill="#ff3d3d" ${S1}/><path d="M7.5 6.5C7 4.5 8 3 10 2.5" fill="none" stroke="#2fae5a" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#7de3ff" fill-opacity=".75" ${S1}/><path d="M7 9.5c1-2.5 3-4 5.5-4.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/></svg>`,
  gold: '<img src="img/cabra.png" alt="" style="filter:sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.15) drop-shadow(0 0 1px #1d1b3a) drop-shadow(0 0 2px #1d1b3a)">',
  milk: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 2.5h5v3.5l2.5 4v9.5a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2V10l2.5-4z" fill="#fff" ${S1}/><path d="M9.5 2.5h5v2.5h-5z" fill="#3f8cff" ${S1}/><path d="M7 13h10v4H7z" fill="#bfe3ff"/></svg>`,
};
const ARROW = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15.5 4 6 12l9.5 8z' : 'M8.5 4 18 12l-9.5 8z'}" fill="#fff" stroke="#1d1b3a" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
const ord = (n) => `${n}.º`;
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')},${Math.floor((s * 10) % 10)}`;

function css() {
  if (document.getElementById('ktcss')) return;
  const s = document.createElement('style');
  s.id = 'ktcss';
  s.textContent = (self.PAz || String)(`
.mgx .ktv{position:absolute;overflow:hidden;pointer-events:none;font-family:"Lilita One",sans-serif;color:#fff;container-type:size;box-shadow:inset 0 0 0 2px #1d1b3a}
.ktv .nm{position:absolute;left:1.6cqw;top:3cqh;display:flex;align-items:center;gap:.5em;font-size:clamp(11px,5cqh - 2px,24px);line-height:1.5;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;background:var(--c);border:3px solid #1d1b3a;border-radius:12px;padding:0 .6em;white-space:nowrap}
/* El botón de pausa va en la esquina: el nombre de la primera vista se aparta */
body:not(.aqui) .ktv.v0 .nm{left:calc(max(10px,env(safe-area-inset-left)) + 60px)}body.entre:not(.aqui) .ktv.v0 .nm{left:calc(max(8px,env(safe-area-inset-left)) + 104px)}
.ktv .nm small{font-size:.82em;background:#1d1b3a;-webkit-text-stroke:0;border-radius:8px;padding:0 .5em;margin-right:-.3em}
.ktv .pos{position:absolute;left:2cqw;bottom:3cqh;font-size:clamp(32px,24cqh - 2px,128px);line-height:.85;-webkit-text-stroke:7px #1d1b3a;paint-order:stroke fill;text-shadow:0 .06em 0 #1d1b3a}
.ktv .pos.p1{color:#ffd23f}
.ktv .it{--s:clamp(44px,20cqh,108px);position:absolute;right:1.8cqw;top:3cqh;box-sizing:border-box;height:var(--s);min-width:var(--s);padding:0 calc(var(--s)*.12);border-radius:calc(var(--s)*.24);background:rgba(29,27,58,.6);border:4px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 rgba(14,12,36,.5)}
.ktv .it.has{background:rgba(255,210,63,.92);border-color:#1d1b3a}
.ktv .it i{display:flex;align-items:center;justify-content:center;gap:calc(var(--s)*.05)}
.ktv .it svg,.ktv .it img{flex:none;width:calc(var(--s)*.66);height:calc(var(--s)*.66);object-fit:contain}
.ktv .it b{position:absolute;right:-8%;bottom:-10%;font-size:clamp(11px,7cqh - 2px,32px);-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill}
.ktv .msg{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%) scale(.6);font-size:clamp(16px,13cqh - 2px,70px);white-space:nowrap;-webkit-text-stroke:6px #1d1b3a;paint-order:stroke fill;text-shadow:0 .07em 0 #1d1b3a;opacity:0;transition:opacity .15s,transform .2s cubic-bezier(.2,1.6,.4,1)}
.ktv .msg.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.ktv .msg.gd{color:#ffd23f}.ktv .msg.bd{color:#ff8a8a}
.ktv .left{position:absolute;left:50%;top:3cqh;transform:translateX(-50%);font-size:clamp(11px,5.6cqh - 2px,26px);line-height:1.5;white-space:nowrap;background:#ff3d7f;border:3px solid #1d1b3a;border-radius:12px;padding:0 .7em;opacity:0;transition:opacity .2s}
.ktv .left.on{opacity:1}
.ktv .drf{position:absolute;left:50%;bottom:10cqh;width:clamp(80px,24cqw,230px);height:clamp(9px,2.7cqh,18px);transform:translateX(-50%) scale(.7);background:rgba(29,27,58,.7);border:3px solid #1d1b3a;border-radius:99px;overflow:hidden;opacity:0;transition:opacity .18s,transform .18s}
.ktv .drf.on{opacity:.92;transform:translateX(-50%) scale(1)}
.ktv .drf i{position:absolute;inset:0;border-radius:99px;transform-origin:0 50%;transform:scaleX(0);background:#a79fc0}
.ktv .drf.s1 i{background:#3ed65a}.ktv .drf.s2 i{background:#ffd21f}
.ktv .drf.s3{border-color:#fff}.ktv .drf.s3 i{background:linear-gradient(#fff,#fff1b8);animation:ktpulse .3s infinite alternate}
.ktv .drf::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(33.3% - 1px),#1d1b3a calc(33.3% - 1px) calc(33.3% + 1px),transparent calc(33.3% + 1px) calc(66.6% - 1px),#1d1b3a calc(66.6% - 1px) calc(66.6% + 1px),transparent calc(66.6% + 1px))}
.ktv .spd{--d:max(90cqw,90cqh);position:absolute;left:50%;top:50%;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);opacity:0;transition:opacity .22s;will-change:transform;transform:scale(2);
 background:repeating-conic-gradient(rgba(255,255,255,0) 0 4.4deg,rgba(255,255,255,.95) 5deg 5.5deg,rgba(255,255,255,0) 6.1deg 10deg);
 -webkit-mask-image:radial-gradient(ellipse 25cqw 25cqh at center,transparent 56%,#000 120%);mask-image:radial-gradient(ellipse 25cqw 25cqh at center,transparent 56%,#000 120%)}
.ktv .spd.on{opacity:.6;animation:ktspd .3s steps(3) infinite}
.ktv .spd.soft{opacity:.17;transition-duration:.9s;animation:ktspd .36s steps(3) infinite}
@keyframes ktspd{from{transform:scale(2) rotate(0)}to{transform:scale(2) rotate(10deg)}}
.ktv .fx{position:absolute;inset:0;opacity:0}
.ktv .fx.go{animation:ktfx .55s ease-out}
.ktv .fx.gold{background:radial-gradient(closest-side,rgba(255,240,170,.9),rgba(255,200,50,.7) 65%,rgba(255,170,0,.45))}
.ktv .fx.hit{background:radial-gradient(farthest-side,rgba(255,61,90,0) 45%,rgba(255,61,90,.8))}
.ktv .fx.cool{background:radial-gradient(farthest-side,rgba(110,216,255,0) 50%,rgba(110,216,255,.75))}
.ktv .fx.hot{background:radial-gradient(farthest-side,rgba(255,150,40,0) 45%,rgba(255,140,30,.8))}
.ktv .fx.wht{background:radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,255,255,.6))}
@keyframes ktfx{from{opacity:1}to{opacity:0}}
.ktv .pos{transform-origin:0 100%}
.ktv .pos.up{animation:ktposu .55s cubic-bezier(.2,1.6,.4,1)}
.ktv .pos.dn{animation:ktposd .45s ease-out}
@keyframes ktposu{0%{transform:scale(1)}35%{transform:scale(1.5) rotate(-6deg);color:#7dff9a}100%{transform:scale(1)}}
@keyframes ktposd{0%{transform:scale(1)}30%{transform:scale(.74) translateY(8%);color:#ff8a8a}100%{transform:scale(1)}}
.ktv .nm small{transform-origin:0 50%}
.ktv .nm small.pop{animation:ktlap .7s cubic-bezier(.2,1.6,.4,1)}
@keyframes ktlap{0%{transform:scale(1)}30%{transform:scale(1.6);background:#ffd23f;color:#1d1b3a}100%{transform:scale(1)}}
.ktv .it{transform-origin:100% 0}
.ktv .it.roll{border-color:#ffd23f;background:rgba(29,27,58,.8)}
.ktv .it.roll i{transform:translateY(var(--ry,0));opacity:var(--ro,1)}
.ktv .it.land{animation:ktland .42s cubic-bezier(.2,1.7,.4,1)}
@keyframes ktland{0%{transform:scale(1.5)}100%{transform:scale(1)}}
.ktv .milk.splat{animation:ktsplat .4s cubic-bezier(.2,1.5,.4,1)}
@keyframes ktsplat{0%{transform:scale(1.8)}100%{transform:scale(1)}}
.ktv .sem{position:absolute;left:50%;top:3cqh;transform:translateX(-50%) scale(.5);display:flex;gap:1.6cqh;padding:1.4cqh 2.2cqh;background:#1d1b3a;border:3px solid #fff;border-radius:3.4cqh;opacity:0;transition:opacity .25s,transform .25s cubic-bezier(.2,1.6,.4,1);box-shadow:0 5px 0 rgba(14,12,36,.5)}
.ktv .sem.on{opacity:1;transform:translateX(-50%) scale(1)}
.ktv .sem i{width:clamp(14px,9cqh,46px);height:clamp(14px,9cqh,46px);border-radius:50%;background:#3a3658;box-shadow:inset 0 -3px 0 rgba(0,0,0,.3)}
.ktv .sem i.r{background:#ff3d5a;box-shadow:0 0 14px #ff3d5a,inset 0 -3px 0 rgba(0,0,0,.2)}
.ktv .sem i.g{background:#3dff7a;box-shadow:0 0 16px #3dff7a,inset 0 -3px 0 rgba(0,0,0,.2)}
.ktv .ban{position:absolute;left:-6%;right:-6%;top:36%;transform:translateX(-115%) skewX(-12deg);background:linear-gradient(90deg,#ff3d7f,#ffb020);border-top:4px solid #1d1b3a;border-bottom:4px solid #1d1b3a;text-align:center;font-size:clamp(18px,15cqh - 2px,82px);line-height:1.35;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;white-space:nowrap}
.ktv .ban.go{animation:ktban 2.3s cubic-bezier(.2,.9,.3,1)}
@keyframes ktban{0%{transform:translateX(-115%) skewX(-12deg)}14%,80%{transform:translateX(0) skewX(-12deg)}100%{transform:translateX(115%) skewX(-12deg)}}
/* «¡Última vuelta!»: medio transparente y por encima del horizonte, para no tapar la carretera */
.ktv .ban.ult{opacity:.5;top:12.5%;font-size:clamp(15px,11.5cqh - 2px,62px);line-height:1.3}
.ktv.last{animation:ktlast .75s ease-in-out 3}
@keyframes ktlast{50%{box-shadow:inset 0 0 0 2px #1d1b3a,inset 0 0 0 9px #ffd23f}}
.ktv .fade{position:absolute;inset:0;background:#000;opacity:0}
.mgx.ktcine .ktv,.mgx.ktcine .ktmap{visibility:hidden}
.mgx .ktcin{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;font-family:"Lilita One",sans-serif;color:#fff;container-type:size}
.ktcin .lb{position:absolute;left:0;right:0;height:8.5%;background:#0e0c24;transition:transform .35s ease-out}
.ktcin .lb.t{top:0;transform:translateY(-101%)}
.ktcin .lb.b{bottom:0;transform:translateY(101%)}
.ktcin.on .lb{transform:none}
.ktcin .cap{position:absolute;left:4.5cqw;bottom:13cqh;display:grid;justify-items:start;gap:.6cqh;opacity:0}
.ktcin .cap small{font:800 clamp(11px,2.6cqh - 2px,20px) Nunito,sans-serif;letter-spacing:.06em;text-transform:uppercase;background:#ffd23f;color:#1d1b3a;border:3px solid #1d1b3a;border-radius:10px;padding:.1em .7em}
.ktcin .cap small:empty{display:none}
.ktcin .cap b{font-weight:400;font-size:clamp(26px,10cqh - 2px,90px);line-height:1;-webkit-text-stroke:6px #1d1b3a;paint-order:stroke fill;text-shadow:0 .07em 0 #1d1b3a;white-space:nowrap}
.ktcin.on .cap.go{animation:ktcap var(--t,1.4s) both}
@keyframes ktcap{0%{opacity:0;transform:translateX(-9cqw) skewX(-10deg)}12%{opacity:1;transform:none}86%{opacity:1;transform:none}100%{opacity:0;transform:translateX(5cqw)}}
.ktcin .cap.mid{left:0;right:0;bottom:15cqh;justify-items:center}
.ktcin .cap.mid b{font-size:clamp(32px,13cqh - 2px,118px);color:#ffd23f}
.mgx .ktfade{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;background:#0e0c24;opacity:0;transition:opacity .22s linear}
.ktv .milk{position:absolute;inset:0;opacity:0;background:
 radial-gradient(closest-side,#fff 80%,rgba(255,255,255,.85) 90%,transparent 96%) 8% 22%/40% 58% no-repeat,
 radial-gradient(closest-side,#fff 80%,rgba(255,255,255,.85) 90%,transparent 96%) 64% 12%/46% 62% no-repeat,
 radial-gradient(closest-side,#fff 80%,rgba(255,255,255,.85) 90%,transparent 96%) 84% 74%/38% 56% no-repeat,
 radial-gradient(closest-side,#fff 80%,rgba(255,255,255,.85) 90%,transparent 96%) 30% 84%/44% 54% no-repeat,
 radial-gradient(closest-side,#fff 80%,rgba(255,255,255,.85) 90%,transparent 96%) 50% 44%/34% 46% no-repeat,
 radial-gradient(closest-side,#fff 78%,transparent 94%) 21% 60%/9% 34% no-repeat,
 radial-gradient(closest-side,#fff 78%,transparent 94%) 73% 58%/7% 30% no-repeat,
 radial-gradient(closest-side,#fff 78%,transparent 94%) 47% 78%/6% 26% no-repeat}
.mgx .ktmap{position:absolute;pointer-events:none;background:rgba(29,27,58,.74);border:3px solid #1d1b3a;border-radius:16px;overflow:hidden}
.mgx .ktmap.cell{border-radius:0;background:#1d1b3a;box-shadow:inset 0 0 0 2px #1d1b3a}
.mgx .ktmap canvas{display:block;width:100%;height:100%}
.mgx .ktmap[hidden]{display:none}
.mgx .ktmap .ktrank{display:none}
.mgx .ktmap.cell{display:flex;align-items:center;gap:2%;padding:2%;container-type:size}
.mgx .ktmap.cell canvas{flex:1 1 0;min-width:0;height:100%;object-fit:contain}
.mgx .ktmap.cell .ktrank{display:flex;flex-direction:column;gap:3cqh;flex:none;width:43cqw;margin:0;padding:0;list-style:none;font-family:"Lilita One",sans-serif;color:#fff;font-size:clamp(11px,5.6cqh - 2px,22px)}
.mgx .ktrank li{display:flex;align-items:center;gap:.4em;background:rgba(255,255,255,.1);border-left:.3em solid var(--c);border-radius:8px;padding:.15em .5em;white-space:nowrap}
.mgx .ktrank li b{flex:none;min-width:1.7em}
.mgx .ktrank li i{font-style:normal;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mgx .ktrank li u{text-decoration:none;font:800 .7em Nunito,sans-serif;opacity:.85}
.mgx .ktres{position:absolute;left:50%;top:50%;transform:translate(-50%,-46%);min-width:min(84vw,520px);background:rgba(29,27,58,.92);border:4px solid #fff;border-radius:22px;padding:14px 22px 16px;font-family:"Lilita One",sans-serif;color:#fff;pointer-events:none;box-shadow:0 10px 0 rgba(14,12,36,.55)}
.mgx .ktres h3{margin:0 0 8px;font-weight:400;font-size:clamp(20px,3.6vw - 2px,36px);text-align:center;color:#ffd23f}
.mgx .ktres div{display:grid;grid-template-columns:2.6em 1fr auto;gap:10px;align-items:center;font-size:clamp(15px,2.6vw - 2px,26px);line-height:1.5}
.mgx .ktres div i{font-style:normal;display:flex;align-items:center;gap:.4em;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mgx .ktres div i::before{content:"";width:.7em;height:.7em;border-radius:50%;background:var(--c);border:3px solid #fff;flex:none}
.mgx .ktres div u{text-decoration:none;font-family:Nunito,sans-serif;font-weight:800;font-size:.72em;opacity:.9}
.mgx .ktres p{margin:8px 0 0;font:800 clamp(11px,1.7vw - 2px,15px) Nunito,sans-serif;text-align:center;opacity:.9}
#cmg .ktw{display:grid;gap:2.2cqmin;flex:1;min-height:0;width:100%;padding:0 1cqw 1.6cqh;grid-template-columns:1fr 1fr;grid-template-rows:auto minmax(0,1fr) minmax(0,1.18fr);grid-template-areas:"info info" "item drift" "l r"}
#cmg .ktinfo{grid-area:info;display:flex;align-items:center;justify-content:center;gap:1cqh 4cqw;flex-wrap:wrap;text-align:center;min-width:0}
#cmg .ktp{font:400 clamp(28px,13cqmin - 2px,60px)/1 "Lilita One",sans-serif;color:#ffd23f;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill}
#cmg .ktl{font:800 clamp(11px,4.2cqmin - 2px,18px)/1.2 Nunito,sans-serif}
#cmg .ktinfo .st{flex-basis:100%;margin:0}
#cmg .ktb,#cmg .ktd,#cmg .kti{position:relative;appearance:none;border:5px solid #fff;border-radius:24px;color:#fff;font:400 clamp(15px,6cqmin - 2px,32px)/1 "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill;box-shadow:0 9px 0 #0e0c24;touch-action:none;display:grid;place-items:center;min-width:0;min-height:0;padding:0;margin:0 0 9px;transition:transform .04s,box-shadow .04s,filter .15s;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#cmg .ktb *,#cmg .ktd *,#cmg .kti *{pointer-events:none}
#cmg .ktb.dn,#cmg .ktd.dn,#cmg .kti.dn{transform:translateY(7px);box-shadow:0 2px 0 #0e0c24}
#cmg .ktb{background:linear-gradient(#63a8ff,#2f6fe0)}
#cmg .ktb{width:76%}
#cmg .ktb.l{grid-area:l;justify-self:start}#cmg .ktb.r{grid-area:r;justify-self:start}
#cmg .ktb svg{width:clamp(38px,22cqmin,120px);height:auto;aspect-ratio:1}
#cmg .ktd{grid-area:drift;background:linear-gradient(#ffa64f,#ee6417)}
#cmg .ktd{overflow:hidden}
#cmg .ktd span,#cmg .ktd small{z-index:1}
#cmg .ktd>span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4em;width:100%;padding:0 6px;box-sizing:border-box}
#cmg .ktd i{position:absolute;left:0;right:0;bottom:0;height:100%;transform-origin:50% 100%;transform:scaleY(0);background:rgba(255,255,255,.34)}
#cmg .ktd.lod i{animation:ktload var(--dt,3s) linear forwards}
#cmg .ktd.chg i{display:none}
@keyframes ktload{to{transform:scaleY(1)}}
#cmg .ktd.n1{background:linear-gradient(#8ff09a,#1faa3e)}#cmg .ktd.n2{background:linear-gradient(#ffe95a,#e8a800)}#cmg .ktd.chg{background:linear-gradient(#fff,#ffe9a0);color:#1d1b3a;animation:ktpulse .3s infinite alternate}#cmg .ktb.no{opacity:.28;filter:grayscale(1)}
#cmg .kti{grid-area:item;background:linear-gradient(#7d6fd8,#4a3aa8)}
#cmg .kti.has{background:linear-gradient(#ffe680,#f0a81a)}
#cmg .kti .ic{--s:clamp(38px,23cqmin,120px);width:max-content;height:var(--s);min-width:var(--s);display:flex;align-items:center;justify-content:center}
#cmg .kti .ic svg,#cmg .kti .ic img{flex:none;width:var(--s);height:var(--s);object-fit:contain}
#cmg .kti .ic.two{--s:clamp(32px,19cqmin,100px)}
#cmg .kti .ic.two>*{margin:0 calc(var(--s)*-.05)}
#cmg .kti .ic.two>:first-child{transform:rotate(-9deg)}
#cmg .kti .ic.two>:last-child{transform:rotate(9deg)}
#cmg .kti b{position:absolute;right:9%;bottom:7%}
#cmg .kti small,#cmg .ktd small{position:absolute;left:0;right:0;bottom:7%;font:800 clamp(11px,3cqmin - 2px,12px) Nunito,sans-serif;-webkit-text-stroke:0;opacity:.92;text-align:center}
#cmg .kti small{bottom:auto;top:7%}#cmg .ktd small{position:static;line-height:1.15}
#cmg .ktw.off .ktb,#cmg .ktw.off .ktd,#cmg .ktw.off .kti{filter:grayscale(.85) brightness(.7)}
@keyframes ktpulse{to{filter:brightness(1.25)}}
@container cmg (min-aspect-ratio:1/1){
  #cmg .ktw{grid-template-columns:.6fr .6fr minmax(0,1.5fr) 1.16fr;grid-template-rows:1fr 1fr;grid-template-areas:"l r info item" "l r info drift";padding:0 1cqw 2cqh}
  #cmg .ktb{width:auto;height:88%;align-self:center}
  #cmg .ktb.l,#cmg .ktb.r{justify-self:stretch}
  #cmg .ktb svg{width:min(76%,24cqh)}
  #cmg .ktinfo{flex-direction:column;gap:1.4cqh}
  #cmg .ktinfo .st{flex-basis:auto;font-size:clamp(11px,6.4cqh - 2px,22px);line-height:1.15}
}`);
  document.head.appendChild(s);
}

// ======================================================================
// El mundo: pista elevada, suelo pintado y decorado
// ======================================================================
const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };

function quadGeo(build) {
  const pos = [], col = [], c = new THREE.Color();
  const quad = (a, b, d, e, hex) => {
    c.set(hex);
    for (const p of [a, b, d, a, d, e]) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
  };
  build(quad);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // Con normales (aunque no se iluminen), la pasada del contorno se salta estas piezas en vez de dibujarlas dos veces
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
const tp = (i, d, dy = 0) => [T.x[i] + T.rx[i] * d, T.y[i] + dy, T.z[i] + T.rz[i] * d];
const sp = (s, d, dy = 0) => { const p = trackPoint(T, s, d); return [p.x, p.y + dy, p.z]; };
// Borde de la pista en cada muestra: el del arcén y, donde hay quitamiedos, un poco más allá de la barrera
const EG = (() => {
  const N = T.N, mk = (rail) => {
    const a = new Float32Array(N).fill(EDGE);
    for (let i = 0; i < N; i++) if (rail[i] > 0) a[i] = Math.max(EDGE, rail[i] + RAIL_GAP + 0.4);
    // …y vuelve a su ancho con un escalón intermedio al terminar la barrera
    const b = Float32Array.from(a);
    for (let i = 0; i < N; i++) if (!(rail[i] > 0)) b[i] = EDGE + Math.max(a[(i + 1) % N], a[(i + N - 1) % N], EDGE) / 2 - EDGE / 2;
    return b;
  };
  return { L: mk(T.railL), R: mk(T.railR) };
})();
const eg = (i, sd) => sd * (sd < 0 ? EG.L[i] : EG.R[i]);
// Colores de cada quitamiedos según por dónde pasa: [barra, barra alterna, poste]
const RAIL_COL = [['#ff4d5e', '#ffffff', '#f4f1ea'], ['#ff9a3d', '#fff1cf', '#2a2030'], ['#ff4d5e', '#ffffff', '#f4f1ea'], ['#e9b872', '#d39a52', '#8a5f38']];
const railZone = (r) => T.zone[(r.i0 + (r.n >> 1)) % T.N];

function buildTrackMeshes(world, deco, tN) {
  const N = T.N;
  const flatVC = noOutline(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  // Pintura de la pista: línea central, bordes (pianos en las curvas), tablas del puente y la meta a cuadros
  const paint = quadGeo((quad) => {
    const Y = 0.035;
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, z = T.zone[i], lava = z === 1;
      if (i % 4 < 2 && z !== 3) quad(tp(i, -0.14, Y), tp(i, 0.14, Y), tp(j, 0.14, Y), tp(j, -0.14, Y), lava ? '#ffb24a' : '#fdf6e3');
      const curve = Math.abs(T.k[i]) > 0.012, w = curve ? 0.6 : 0.22;
      const c = !curve ? (lava ? '#ff9a3d' : '#ffffff') : (i >> 1) % 2 ? (lava ? '#ff8a1f' : '#ff4d5e') : (lava ? '#3a2f40' : '#ffffff');
      for (const sd of [-1, 1]) quad(tp(i, sd * (HALF - w), Y), tp(i, sd * HALF, Y), tp(j, sd * HALF, Y), tp(j, sd * (HALF - w), Y), c);
      if (z === 3) { const s = i * T.step; quad(sp(s, -EDGE, Y), sp(s, EDGE, Y), sp(s + 0.16, EDGE, Y), sp(s + 0.16, -EDGE, Y), '#8a5f38'); }
    }
    // Rampas de salto: puntas de flecha que suben y una franja viva en el borde
    for (const [ri, rs] of RAMPS.entries()) {
      const big = ri === RAMP_BIG.i, nf = big ? 5 : 3;
      for (let n = 0; n < nf; n++) {
        const s0 = rs - (big ? RAMP_BIG.in : RAMP_IN) + 3 + n * 3.8, W = HALF - 1.1, c = ['#ffd23f', '#ffb52f', '#ff9a3d', '#ff7a2a', '#ff4d5e'][n + 5 - nf];
        for (const sd of [-1, 1]) for (let q = 0; q < 4; q++) { const u0 = q / 4, u1 = (q + 1) / 4, P = (u, o) => sp(s0 + 2.6 * (1 - u) + o, sd * W * u, Y + 0.012); quad(P(u0, 0), P(u1, 0), P(u1, 1.5), P(u0, 1.5), c); }
      }
      for (let q = 0; q < 8; q++) { const d0 = -EDGE + q * EDGE / 4, d1 = d0 + EDGE / 4; quad(sp(rs - 1, d0, Y + 0.012), sp(rs - 1, d1, Y + 0.012), sp(rs, d1, Y + 0.012), sp(rs, d0, Y + 0.012), q % 2 ? '#1d1b3a' : '#ffd23f'); }
    }
    // Cajones de la parrilla: uno por kart, pintados en el suelo
    for (let n = 0; n < 4; n++) {
      const s0 = T.L - (5 + Math.floor(n / 2) * 6 + (n % 2) * 2.4) + 1.9, d0 = (n % 2 ? 0.48 : -0.48) * HALF, w = 1.5, c = '#fdf6e3';
      quad(sp(s0, d0 - w, Y), sp(s0, d0 + w, Y), sp(s0 + 0.22, d0 + w, Y), sp(s0 + 0.22, d0 - w, Y), c);
      for (const sd of [-1, 1]) quad(sp(s0 - 1.7, d0 + sd * w, Y), sp(s0 - 1.7, d0 + sd * (w - 0.2), Y), sp(s0, d0 + sd * (w - 0.2), Y), sp(s0, d0 + sd * w, Y), c);
    }
    const NC = 2 * Math.round(HALF), cw = 2 * HALF / NC;   // la meta a cuadros ocupa toda la calzada
    for (let r = 0; r < 2; r++) for (let c = 0; c < NC; c++) {
      const s0 = r - 1, d0 = -HALF + c * cw;
      quad(sp(s0, d0, Y + 0.01), sp(s0, d0 + cw, Y + 0.01), sp(s0 + 1, d0 + cw, Y + 0.01), sp(s0 + 1, d0, Y + 0.01), (r + c) % 2 ? '#1d1b3a' : '#ffffff');
    }
  });
  const paintM = paintMat('kt-pintura', { tN: { value: tN } }, '', '', 'uniform sampler2D tN;', 'float g = texture2D(tN, vW.xz * .31).r, h = texture2D(tN, vW.xz * .07).a; if (g + (h - .5) * .5 > .97 && abs(normalize(cross(dFdx(vW), dFdy(vW))).y) > .5) discard; diffuseColor.rgb *= .86 + .14 * smoothstep(.70, .58, g + (h - .5) * .3);', { vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const paintMesh = new THREE.Mesh(paint, paintM); paintMesh.name = 'pintura'; paintMesh.renderOrder = 1;
  world.add(paintMesh);
  // Quitamiedos: una barra corrida a media altura (cara y canto de arriba), a franjas de dos colores. Los postes van con el decorado.
  const light = new THREE.Color(), white = new THREE.Color('#ffffff');
  // Barreras, cuerdas, flechas y banderines van en una sola malla: una llamada de dibujo para todo
  const rails = quadGeo((quad) => {
    for (const r of T.rails) {
      const arr = r.side < 0 ? T.railL : T.railR, col = RAIL_COL[railZone(r)];
      for (let m = 0; m < r.n - 1; m++) {
        const i = (r.i0 + m) % N, j = (i + 1) % N, di = r.side * (arr[i] + RAIL_GAP), dj = r.side * (arr[j] + RAIL_GAP), w = r.side * 0.2;
        const c = col[(m >> 1) % 2];
        const osc = '#' + light.set(c).multiplyScalar(0.62).getHexString(), cl = '#' + light.set(c).lerp(white, 0.45).getHexString(), so = r.side * 0.07;
        quad(tp(i, di + so, 0.32), tp(j, dj + so, 0.32), tp(j, dj, 0.45), tp(i, di, 0.45), osc);
        quad(tp(i, di, 0.45), tp(j, dj, 0.45), tp(j, dj, 0.72), tp(i, di, 0.72), c);
        quad(tp(i, di, 0.72), tp(j, dj, 0.72), tp(j, dj + so, 0.82), tp(i, di + so, 0.82), cl);
        quad(tp(i, di + so, 0.82), tp(j, dj + so, 0.82), tp(j, dj + w, 0.82), tp(i, di + w, 0.82), cl);
      }
      // En el puente, por encima de la barra, una cuerda que cuelga de poste alto en poste alto
      if (railZone(r) === 3) {
        for (let m = 0; m + 4 < r.n; m += 4) {
          const P = (u) => { const f = m + u * 4, i = (r.i0 + Math.floor(f)) % N, d = r.side * (arr[i] + RAIL_GAP + 0.1), p = sp((r.i0 + f) * T.step, d); return [p[0], p[1] + 1.62 - 0.5 * 4 * u * (1 - u), p[2]]; };
          for (let q = 0; q < 5; q++) { const a = P(q / 5), b = P((q + 1) / 5); quad(a, b, [b[0], b[1] + 0.09, b[2]], [a[0], a[1] + 0.09, a[2]], '#f4e2b8'); }
        }
      }
    }
    // Flechas en el exterior de las curvas cerradas: tablero con dos puntas hacia donde gira la pista
    for (const a of deco.arrows) {
      const [x, y, z, ux, uz, dir, zone] = a, P = (u, v) => [x + ux * u, y + v, z + uz * u], lava = zone === 1;
      quad(P(-1.25, 0), P(1.25, 0), P(1.25, 1.15), P(-1.25, 1.15), lava ? '#2a2030' : '#ff4d5e');
      for (const o of [-0.55, 0.55]) {
        const X = (u) => (o + u * 0.9) * dir, c = lava ? '#ffb24a' : '#ffffff';
        quad(P(X(0.5), 0.575), P(X(0.12), 0.575), P(X(-0.38), 1.0), P(X(0), 1.0), c);
        quad(P(X(0.5), 0.575), P(X(0), 0.15), P(X(-0.38), 0.15), P(X(0.12), 0.575), c);
      }
      for (const u of [-1, 1]) quad(P(u - 0.07, -y - DROP), P(u + 0.07, -y - DROP), P(u + 0.07, 0), P(u - 0.07, 0), '#f4f1ea');
    }
    // Banderines: una cuerda que cruza la pista de poste a poste, con triángulos de colores colgando
    const FLAGS = ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffd23f', '#9b5cff', '#ffffff'];
    for (const [A, B] of deco.bunting) {
      const len = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(4, Math.round(len / 1.15));
      const P = (u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - len * 0.07 * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u];
      for (let q = 0; q < n; q++) {
        const a = P(q / n), b = P((q + 1) / n), m = P((q + 0.5) / n);
        quad(a, b, [b[0], b[1] + 0.06, b[2]], [a[0], a[1] + 0.06, a[2]], '#2b2d42');
        const tip = [m[0], m[1] - 0.8, m[2]];
        quad(P((q + 0.12) / n), P((q + 0.88) / n), tip, tip, FLAGS[q % FLAGS.length]);
      }
    }
  });
  const railsM = new THREE.Mesh(rails, flatVC); railsM.name = 'barreras';
  world.add(railsM);
}

// Placas de turbo: una plancha en el suelo, pegada a la rasante, con flechas de luz que corren hacia delante
const padMat = () => noOutline(new THREE.ShaderMaterial({ uniforms: { uT: WT }, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform float uT;
void main() { vec2 p = vec2(abs(vUv.x - .5) * 2., vUv.y); float px = p.x * ${(PAD_W / 2).toFixed(2)}, py = p.y * ${PAD_L.toFixed(2)};
  float f = fract(p.y * 3. + p.x * .55 - uT * 2.6), fl = smoothstep(.06, .14, f) * smoothstep(.62, .54, f) * step(p.x, .74);
  float w = .5 + .5 * sin(uT * 9. - p.y * 7.); vec3 c = mix(vec3(.02, .10, .42), vec3(.05, .34, .95), p.y * .8 + .2 * w);
  c = mix(c, mix(vec3(.25, 1., 1.), vec3(1., 1., .75), p.y), fl); float bo = min(${(PAD_W / 2).toFixed(2)} - px, min(py, ${PAD_L.toFixed(2)} - py));
  c = mix(vec3(1., .82, .18) * (.85 + .35 * w), c, smoothstep(.13, .17, bo)); c = mix(vec3(.08, .07, .2), c, smoothstep(.03, .05, bo)); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` }));
function buildPads(world) {
  const pos = [], uv = [], n = 6;
  for (const p of T.pads) for (let q = 0; q < n; q++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const v = (q + b) / n; pos.push(...sp(p.s - PAD_L / 2 + PAD_L * v, p.d + (a - 0.5) * PAD_W, 0.075)); uv.push(a, v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(g, padMat()); m.name = 'placas'; m.renderOrder = 2; world.add(m);
}
// Oro de la cabrita dorada: el kart y el animal, enteros, de metal brillante con olas de luz que los recorren. Cada material se
// guarda en su versión de oro para que las sombras, los ojos y los dibujos se sigan distinguiendo.
const GT = { value: 0 }, ORO = new Map();
const oro = (m) => {
  if (ORO.has(m)) return ORO.get(m); if (m.userData.oro || !(m.isMeshToonMaterial || m.isMeshBasicMaterial)) return m;
  const u = m.userData; m.userData = {}; const o = m.clone(); m.userData = u; o.userData = { ...u, oro: true };
  o.onBeforeCompile = (sh, rr) => {
    if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) m.onBeforeCompile(sh, rr); else if (m.isMeshToonMaterial) enciende(sh); sh.uniforms.uGT = GT;
    sh.vertexShader = `varying vec3 vGo;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGo = (modelMatrix * vec4(transformed, 1.)).xyz - (modelMatrix * vec4(0., 0., 0., 1.)).xyz;');
    sh.fragmentShader = `varying vec3 vGo; uniform float uGT;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `
      float gl = dot(outgoingLight, vec3(.34, .5, .16)), wa = vGo.y * 5.5 + sin(vGo.x * 3.4 + uGT * 3.1) * 1.1 + sin(vGo.z * 2.7 - uGT * 2.3) * 1.1 - uGT * 6.5, w1 = .5 + .5 * sin(wa);
      vec3 go = mix(vec3(.23, .075, .0), vec3(1., .56, .045), smoothstep(.015, .42, gl)); go = mix(go, vec3(1., .80, .24), smoothstep(.4, .95, w1) * .8 * smoothstep(.02, .12, gl));
      outgoingLight = go + vec3(1., .93, .6) * pow(w1, 16.) * .75 * smoothstep(.015, .1, gl);
#include <opaque_fragment>`);
  };
  const k0 = m.customProgramCacheKey; o.customProgramCacheKey = () => 'oro|' + (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? k0.call(m) : Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile.toString() : '');
  ORO.set(m, o); return o;
};
const dora = (r, on) => {
  if (r.oro === on) return; r.oro = on;
  r.tilt.traverse((o) => { if (!o.isMesh || o === r.flame) return; if (on) { if (!o.userData.mt0) o.userData.mt0 = o.material; o.material = Array.isArray(o.userData.mt0) ? o.userData.mt0.map(oro) : oro(o.userData.mt0); } else if (o.userData.mt0) o.material = o.userData.mt0; });
};

// Río de lava: baja por la ladera del volcán, cruza por debajo de la calzada (que va 1,3 m por encima del suelo) y acaba
// en una poza al otro lado. El cauce va pintado en el suelo; encima corre una cinta con la corriente animada.
const RIVER = (() => {
  let vx = -1e9; for (let i = 0; i < T.N; i++) vx = Math.max(vx, T.x[i]);
  const V = VOLC, A = 3.3;   // el volcán y el rumbo de su colada central
  let ic = 0, best = 1e9;
  for (let i = 0; i < T.N; i++) if (T.zone[i] === 1 && T.x[i] > vx - 30) { const d = Math.abs(T.z[i] - (V[1] + 2)); if (d < best) { best = d; ic = i; } }
  const cx = T.x[ic], cz = T.z[ic], sg = T.rx[ic] > 0 ? 1 : -1, rx = T.rx[ic] * sg, rz = T.rz[ic] * sg;   // (rx, rz): de la pista hacia el volcán
  const eOut = sg > 0 ? EG.R[ic] : EG.L[ic], eIn = sg > 0 ? EG.L[ic] : EG.R[ic];
  const P = [
    [V[0] + Math.cos(A) * 43.5, V[1] + Math.sin(A) * 43.5],
    [cx + rx * 19, cz + rz * 19 - 3],
    [cx + rx * (eOut + 3), cz + rz * (eOut + 3)],
    [cx, cz],
    [cx - rx * (eIn + 3), cz - rz * (eIn + 3)],
    [cx - rx * (eIn + 11), cz - rz * (eIn + 11) + 2.5],
    [cx - rx * (eIn + 17), cz - rz * (eIn + 17) + 3],
  ];
  // Curva suave por esos puntos (Catmull-Rom)
  const pts = [], cm = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let n = 0; n < P.length - 1; n++) {
    const a = P[Math.max(0, n - 1)], b = P[n], c = P[n + 1], d = P[Math.min(P.length - 1, n + 2)];
    for (let k = 0; k < 6; k++) pts.push([cm(a[0], b[0], c[0], d[0], k / 6), cm(a[1], b[1], c[1], d[1], k / 6)]);
  }
  pts.push(P[P.length - 1]);
  // jets: de dónde saltan los chorros de lava, a un lado y a otro del puente
  return { V, A, ic, pts, pool: P[P.length - 1], c: [cx, cz], W: 7, jets: [[cx + rx * (eOut + 4.6), cz + rz * (eOut + 4.6)], [cx - rx * (eIn + 4.6), cz - rz * (eIn + 4.6)]] };
})();

// ---------- El terreno en números: distancias, zonas y alturas (se calcula una vez y se guarda) ----------
const GW = 600, GD = 480, GCX = -6, GCZ = 1;            // isla y mar de alrededor
const FS = 2, FNX = GW / FS + 1, FNZ = GD / FS + 1, HS = 8, HNX = GW / HS + 1, HNZ = GD / HS + 1;
const smo = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const seedR = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const LAGOON = [-50, 12, 13], FALLS = [-61, 12];      // la laguna de la selva y el pie de su cascada
// Ruido que se repite sin costuras. Rojo: manchas; verde: distancia al borde de unas losas irregulares; azul: trazos cortos (hierba); alfa: otras manchas
const NN = 256;
let NOI = null;
function noiseData() {
  if (NOI) return NOI;
  const rnd = seedR(77), d = new Uint8Array(NN * NN * 4), K = 7;
  const lat = (m) => { const a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const layer = (L, m, out, amp) => {
    for (let y = 0; y < NN; y++) {
      const fy = y / NN * m, y0 = fy | 0, ty = smo(0, 1, fy - y0), r0 = y0 * m, r1 = ((y0 + 1) % m) * m;
      for (let x = 0; x < NN; x++) { const fx = x / NN * m, x0 = fx | 0, tx = smo(0, 1, fx - x0), x1 = (x0 + 1) % m, a = L[r0 + x0], b = L[r0 + x1], c = L[r1 + x0], e = L[r1 + x1]; out[y * NN + x] += (a + (b - a) * tx + (c - a) * ty + (a - b - c + e) * tx * ty) * amp; }
    }
  };
  const fbm = () => { const o = new Float32Array(NN * NN); for (const [m, a] of [[4, 8], [8, 5], [16, 3], [32, 1.6]]) layer(lat(m), m, o, a / 17.6); return o; };
  const A = fbm(), B = fbm(), px = lat(K), py = lat(K), S = new Float32Array(NN * NN);
  // Trazos: briznas cortas, un poco curvas
  for (let n = 0; n < 620; n++) {
    let x = rnd() * NN, y = rnd() * NN; const len = 9 + rnd() * 13, dx = (rnd() - 0.5) * 0.9, v = 0.45 + rnd() * 0.55;
    for (let k = 0; k < len; k++) { const w = k < len * 0.6 ? 1 : 0; for (let o = 0; o <= w; o++) S[((y | 0) & 255) * NN + (((x | 0) + o) & 255)] = v; x += dx * (k / len); y += 1; }
  }
  for (let y = 0; y < NN; y++) for (let x = 0; x < NN; x++) {
    const u = x / NN * K, v = y / NN * K, gx = u | 0, gy = v | 0, i = y * NN + x;
    let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const ax = gx + k, ay = gy + j, q = ((ay + K) % K) * K + ((ax + K) % K), dd = Math.hypot(ax + 0.12 + px[q] * 0.76 - u, ay + 0.12 + py[q] * 0.76 - v);
      if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd;
    }
    const st = (f) => clamp((f - 0.5) * 1.55 + 0.5, 0, 1) * 255;
    d[i * 4] = st(A[i]); d[i * 4 + 1] = Math.min(1, (d2 - d1) * 1.1) * 255; d[i * 4 + 2] = S[i] * 255; d[i * 4 + 3] = st(B[i]);
  }
  return (NOI = d);
}
const noiseAt = (u, v, ch = 0) => {
  const x = (((u % 1) + 1) % 1) * NN, y = (((v % 1) + 1) % 1) * NN, x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255, D = noiseData();
  const g = (a, b) => D[(b * NN + (a & 255)) * 4 + ch] / 255;
  return (g(x0, y0 & 255) * (1 - fx) + g(x1, y0 & 255) * fx) * (1 - fy) + (g(x0, y1) * (1 - fx) + g(x1, y1) * fx) * fy;
};
let FLD = null;
function field() {
  if (FLD) return FLD;
  const n = FNX * FNZ, Z = [0, 1, 2, 3].map(() => new Float32Array(n).fill(1e9)), ins = new Uint8Array(n), D = new Float32Array(n);
  const P = [[], [], [], []];
  for (let i = 0; i < T.N; i += 2) P[T.zone[i]].push(T.x[i], T.z[i]);
  for (let j = 0; j < FNZ; j++) {
    const z = GCZ - GD / 2 + j * FS, cut = [];
    for (let i = 0, k = T.N - 1; i < T.N; k = i++) if ((T.z[i] > z) !== (T.z[k] > z)) cut.push((T.x[k] - T.x[i]) * (z - T.z[i]) / (T.z[k] - T.z[i]) + T.x[i]);
    cut.sort((a, b) => a - b);
    for (let i = 0; i < FNX; i++) {
      const x = GCX - GW / 2 + i * FS, o = j * FNX + i;
      let m = 1e9;
      for (let q = 0; q < 4; q++) { const L = P[q]; let b = 1e9; for (let k = 0; k < L.length; k += 2) { const dx = x - L[k], dz = z - L[k + 1], dd = dx * dx + dz * dz; if (dd < b) b = dd; } b = Math.sqrt(b); Z[q][o] = b; if (b < m) m = b; }
      D[o] = m;
      let c = 0; while (c < cut.length && cut[c] < x) c++;
      ins[o] = c & 1;
    }
  }
  // Distancias con signo a cada borde (positivas, dentro): tierra, hierba, lava y río de lava
  const M = [0, 1, 2, 3].map(() => new Float32Array(n)), px = new Uint8Array(n * 4), rp = RIVER.pts;
  for (let j = 0; j < FNZ; j++) for (let i = 0; i < FNX; i++) {
    const x = GCX - GW / 2 + i * FS, z = GCZ - GD / 2 + j * FS, o = j * FNX + i, z0 = Z[0][o], z1 = Z[1][o], z2 = Z[2][o], z3 = Z[3][o], inn = ins[o];
    let s = inn ? 32 : Math.min(32, 33.5 - D[o]);
    s = Math.min(s, Math.max(z3 - 30, 12.5 - Math.min(z0, z1, z2)));
    s = Math.max(s, 51 - Math.hypot(x - VOLC[0], z - VOLC[1]));
    s = Math.min(s, Math.hypot(x - LAGOON[0], z - LAGOON[1]) - LAGOON[2]);
    let g = Math.max(inn ? 30 : -99, 25 - z2); g = Math.max(Math.min(g, z0 - 22, z1 - 24), 12 - z2);
    let l = Math.max(Math.min(27 - z1, Math.min(z0, z2) - 11), 12 - z1); l = Math.max(l, Math.min(12, 50 - Math.hypot(x - VOLC[0], z - VOLC[1])));
    let r = 1e9; for (let k = 0; k < rp.length; k++) { const dd = Math.hypot(x - rp[k][0], z - rp[k][1]); if (dd < r) r = dd; }
    r = Math.max(3.8 - r, 7.4 - Math.hypot(x - RIVER.pool[0], z - RIVER.pool[1]));
    [s, g, l, r].forEach((v, q) => { M[q][o] = v; px[o * 4 + q] = clamp(Math.round((v / 64 + 0.5) * 255), 0, 255); });
  }
  FLD = { D, Z, ins, M, px, H: null };
  // Alturas en una rejilla de 8 m: lomas en la selva, dunas en la playa y cerros quemados en el volcán. Junto a la pista, llano
  const H = new Float32Array(HNX * HNZ);
  for (let j = 0; j < HNZ; j++) for (let i = 0; i < HNX; i++) {
    const x = GCX - GW / 2 + i * HS, z = GCZ - GD / 2 + j * HS, d = fAt(D, x, z), sd = fAt(M[0], x, z), gr = fAt(M[1], x, z), lv = fAt(M[2], x, z), rv = fAt(M[3], x, z);
    const ramp = smo(EDGE + 5, EDGE + 24, d), shore = smo(1.5, 14, sd), n = noiseAt(x * 0.011 + 0.2, z * 0.011), n2 = noiseAt(x * 0.03, z * 0.03 + 0.4, 3);
    const hill = (0.8 + 6.5 * smo(0.3, 0.8, n) + 1.6 * n2) * smo(0, 9, gr) * (1 + 0.55 * smo(34, 60, d));
    const dune = 1.5 * smo(0.35, 0.8, n2), burnt = (0.4 + 3.4 * smo(0.45, 0.85, n2)) * smo(2, 9, lv) * smo(3, 13, -rv);
    let h = Math.max(hill, dune * (1 - smo(0, 9, gr)), burnt) * ramp * shore;
    // El cerro del que cae la cascada
    const cx = x - FALLS[0] + 19.5, cz = z - FALLS[1]; h = Math.max(h, 11.5 * (1 - smo(9, 25, Math.hypot(cx, cz * 0.8))) * smo(LAGOON[2] + 1, LAGOON[2] + 5, Math.hypot(x - LAGOON[0], z - LAGOON[1])));
    H[j * HNX + i] = h;
  }
  FLD.H = H;
  return FLD;
}
// Lectura suave de una de esas rejillas
const fAt = (A, x, z, nx = FNX, nz = FNZ, st = FS) => {
  const u = clamp((x - GCX + GW / 2) / st, 0, nx - 1.001), v = clamp((z - GCZ + GD / 2) / st, 0, nz - 1.001), i = u | 0, j = v | 0, fx = u - i, fz = v - j, o = j * nx + i;
  return (A[o] * (1 - fx) + A[o + 1] * fx) * (1 - fz) + (A[o + nx] * (1 - fx) + A[o + nx + 1] * fx) * fz;
};
const hgt = (x, z) => fAt(field().H, x, z, HNX, HNZ, HS);   // altura del terreno sobre la base de la isla

// ---------- Materiales pintados en el sombreador ----------
// Parten del material sin luces normal, así la niebla y la versión de noche se les aplican como a los demás.
const gl3 = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
const WT = { value: 0 }, UHI = { value: 1 }, UNO = { value: 0 };   // reloj del decorado, calidad (con la baja, menos lecturas de textura) y noche (la lava luce más)
function paintMat(key, uni, vhead, vmain, fhead, fmain, opt = {}) {
  const m = noOutline(new THREE.MeshBasicMaterial(opt));
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LZ, uni, { uT: WT, uHi: UHI, uNo: UNO });
    sh.vertexShader = `varying vec3 vW; varying float vFar;\n${vhead}\n${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
  vW = (modelMatrix * vec4(transformed, 1.)).xyz; vFar = -mvPosition.z; ${vmain}`);
    sh.fragmentShader = `varying vec3 vW; varying float vFar; uniform float uT; uniform float uHi; uniform float uNo; uniform vec3 uTin; uniform vec3 uFar; uniform vec4 uLam[4]; uniform float uLuc; float kS = 0., kB = 0.;
${/aguaBase/.test(fmain) ? aguaGL() : 'uniform float uMasc;'}
float lamparas(vec3 p) { float s = 0.; for (int i = 0; i < 4; i++) { float d = max(0., 1. - length(p - uLam[i].xyz) / uLam[i].w); s += d * d; } return s / (1. + s * .55); }
${fhead}\n${sh.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>\n{ ${fmain} }\n diffuseColor.rgb = mix(diffuseColor.rgb * (uTin + uFar * lamparas(vW)), diffuseColor.rgb, clamp(kS + kB, 0., 1.));`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = mix(gl_FragColor.a, 1. - kB * .8 * uLuc, uMasc);');
  };
  m.customProgramCacheKey = () => key + CAL.agua;
  return m;
}
const MAPUV = `(vW.xz - vec2(${GCX.toFixed(1)}, ${GCZ.toFixed(1)})) / vec2(${(GW + FS).toFixed(1)}, ${(GD + FS).toFixed(1)}) + .5`;

// Suelo y mar en una sola pieza: arena con ondas, hierba, costra de lava con grietas encendidas, playa mojada, espuma que llega y agua que cambia de color con el fondo
function buildGround(world, tN, tS) {
  const F = field(), tM = new THREE.DataTexture(F.px, FNX, FNZ, THREE.RGBAFormat);
  tM.minFilter = tM.magFilter = THREE.LinearFilter; tM.needsUpdate = true;
  const pos = [], aG = [], idx = [], sun = new THREE.Vector3(-6, 14, 12).normalize(), nv = new THREE.Vector3();
  // Rejilla con un anillo de mar muy grande alrededor
  const ix = [-900], iz = [-900];
  for (let i = 0; i < HNX; i++) ix.push(GCX - GW / 2 + i * HS); for (let j = 0; j < HNZ; j++) iz.push(GCZ - GD / 2 + j * HS);
  ix.push(900); iz.push(900);
  const hs = (i, j) => (i < 1 || j < 1 || i > HNX || j > HNZ ? 0 : F.H[(j - 1) * HNX + i - 1]);
  for (let j = 0; j < iz.length; j++) for (let i = 0; i < ix.length; i++) {
    pos.push(ix[i], -DROP + hs(i, j), iz[j]);
    nv.set(hs(i - 1, j) - hs(i + 1, j), 2 * HS, hs(i, j - 1) - hs(i, j + 1)).normalize();
    aG.push(nv.dot(sun) / sun.y, 1 - nv.y);
  }
  const W = ix.length;
  // Lejos de la costa no hacen falta tantos cuadros: donde todo es mar abierto se juntan de cuatro en cuatro… y donde no, la diagonal va por el lado más bajo
  const sea = (i, j) => i < 1 || j < 1 || i >= HNX || j >= HNZ || fAt(F.M[0], ix[i] + HS / 2, iz[j] + HS / 2) < -14;
  for (let j = 0; j < iz.length - 1; j++) for (let i = 0; i < W - 1; i++) {
    if (sea(i, j)) { let n = i; while (n + 1 < W - 1 && sea(n + 1, j)) n++; const a = j * W + i, b = j * W + n + 1; idx.push(a, a + W, b, b, a + W, b + W); i = n; continue; }
    const a = j * W + i;
    if (Math.abs(hs(i, j) - hs(i + 1, j + 1)) < Math.abs(hs(i + 1, j) - hs(i, j + 1))) idx.push(a, a + W, a + W + 1, a, a + W + 1, a + 1); else idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aG', new THREE.Float32BufferAttribute(aG, 2)); geo.setIndex(idx);
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const mat = paintMat('kt-suelo', { tM: { value: tM }, tS: { value: tS }, tN: { value: tN } },
    'attribute vec2 aG; varying vec2 vG;', 'vG = aG;', 'uniform sampler2D tM; uniform sampler2D tS; uniform sampler2D tN; varying vec2 vG;', `
  vec2 w = vW.xz, mu = ${MAPUV};
  vec4 m = (texture2D(tM, mu) - .5) * 64., a = texture2D(tN, w * .0117), b = texture2D(tN, w * .049 + .3);
  vec4 f = vec4(.5, .5, 0., .5), v1 = vec4(.5), v2 = vec4(.5);
  if (uHi > .5) f = texture2D(tN, w * .21);
  float wob = (a.r - .5) * 7. + (b.r - .5) * 3.4, land = m.r + wob * .55 + (f.r - .5) * .7, gr = m.g + wob * .9 + (f.a - .5) * 1.4, lv = m.b + wob * .8, rv = m.a + (b.r - .5) * 3.;
  float cerca = 1. - smoothstep(24., 85., vFar), dp = -land;
  vec3 c = vec3(0.);
  // Agua: la misma del tablero, con los colores de la hora
  if (land < .15) {
  c = aguaBase(w, clamp(dp / 19. + (a.a - .5) * .16, 0., 1.), uT, .62, 1. - smoothstep(30., 130., vFar), normalize(cameraPosition - vW));
  // Olas que llegan a la orilla y borde de espuma
  float ph = fract(dp * .105 + uT * .13 + a.a * 1.4), ola = smoothstep(.0, .03, ph) * (1. - smoothstep(.06, .12, ph + (b.a - .5) * .14)) * smoothstep(.36, .44, b.r + (f.r - .5) * .3) * (1. - smoothstep(6., 12., dp));
  float bor = 1. - smoothstep(.45, .75, dp + .55 * sin(uT * .9 + a.r * 22.) + (f.r - .5) * 1.8);
  c = mix(c, colEspuma(), max(ola * .85, bor * .95)); kS = 1. - smoothstep(-.12, .12, land); kB = briAgua * kS;
  }
  // Arena: seca en dos tonos, mojada junto al agua, ondas del viento y chinas
  if (land > -.15 && min(gr, land - .8) < .15) {
  vec3 s = mix(${gl3('#f6e0a4')}, ${gl3('#ecd08d')}, smoothstep(.5, .56, b.r));
  s = mix(s, ${gl3('#fff0c2')}, smoothstep(.64, .68, a.a + (b.a - .5) * .3));
  float on = sin(w.x * 1.1 + w.y * 2.7 + a.r * 34. + b.r * 5.);
  s = mix(s, ${gl3('#dcba74')}, smoothstep(.72, .9, on) * smoothstep(.42, .55, a.a) * cerca * .55);
  s = mix(s, ${gl3('#c99f5f')}, smoothstep(.86, .9, f.r) * cerca * .8);
  s = mix(s, ${gl3('#c9a263')}, (1. - smoothstep(.7, 1.9, land)) * .75);
  s = mix(s, ${gl3('#a98a4e')}, smoothstep(.22, 0., abs(land - 3.1 + (f.a - .5) * 1.6)) * smoothstep(.5, .6, b.a) * .5 * cerca);
  c = mix(c, s, smoothstep(-.12, .12, land));
  }
  // Hierba: tres verdes a manchas y briznas; el borde, más oscuro, como dibujado
  if (gr > -.15 && land > .6) {
  vec3 g = mix(${gl3('#4fae4c')}, ${gl3('#69c455')}, smoothstep(.47, .53, b.r + (f.r - .5) * .25));
  g = mix(g, ${gl3('#8dd65c')}, smoothstep(.62, .67, a.a + (b.a - .5) * .4));
  g = mix(g, ${gl3('#35924a')}, smoothstep(.62, .67, a.r + (b.r - .5) * .35));
  g += (f.b - .18) * vec3(.05, .13, .02) * cerca;
  g = mix(g, ${gl3('#2f7f43')}, (1. - smoothstep(.0, 1.1, gr)) * .7);
  c = mix(c, g, smoothstep(-.1, .1, gr) * smoothstep(-.1, .1, land - .8));
  }
  // Campo de lava: placas de costra oscura y, entre ellas, vetas encendidas; donde se abre, lava fundida que late
  float li = smoothstep(-.12, .12, lv) * smoothstep(-.1, .1, land - .5);
  if (li > 0.) {
  if (uHi > .5) { v1 = texture2D(tN, w * .047 + (a.ra - .5) * .22 + uT * vec2(.0042, .0031)); v2 = texture2D(tN, w * .071 - (a.ar - .5) * .2 - uT * vec2(.0052, -.0045)); }
  float vein = 1. - smoothstep(.03, .15, v1.g), cool = smoothstep(.40, .47, a.r * .55 + b.a * .5 - smoothstep(4., 13., lv) * .12);
  float molten = .6 + (v2.r - .5) * .75 + (b.a - .5) * .35 + .06 * sin(uT * 1.9 + a.r * 14.);
  float heat = mix(molten, .06 + b.r * .2, cool * (1. - vein)) + vein * mix(.2, .58, cool);
  heat *= smoothstep(-.2, 2.4, lv); heat = mix(heat, .05 + f.r * .1, smoothstep(-3.4, -2.6, rv) * (1. - smoothstep(0., .4, rv)));
  vec3 L = ${gl3('#3a0f0c')};
  L = mix(L, ${gl3('#5e1509')}, smoothstep(.13, .16, heat)); L = mix(L, ${gl3('#9c1f0a')}, smoothstep(.30, .34, heat)); L = mix(L, ${gl3('#ee520c')}, smoothstep(.42, .46, heat));
  L = mix(L, ${gl3('#ffa01c')}, smoothstep(.62, .66, heat)); L = mix(L, ${gl3('#ffe36a')}, smoothstep(.82, .86, heat)); L *= 1. + uNo * 2.6 * smoothstep(.26, .46, heat); kB = li * smoothstep(.28, .5, heat);
  c = mix(c, L, li);
  }
  // Laderas: roca con vetas donde el terreno se empina, y luz de un lado
  float st = smoothstep(.13, .17, vG.y + (b.r - .5) * .1) * (1. - li);
  vec3 r = mix(${gl3('#a08468')}, ${gl3('#7d6656')}, smoothstep(.45, .55, fract(vW.y * .42 + b.r * .9)));
  c = mix(c, r, st);
  float som = smoothstep(.40, .56, texture2D(tS, mu).r + (b.a - .5) * .42 + (f.r - .5) * .16);
  float lit = smoothstep(.70, .86, vG.x + (b.r - .5) * .12);
  c *= mix(vec3(1.), mix(vec3(.55, .62, .78), vec3(1.), min(som, lit)), smoothstep(-.1, .1, land) * (1. - li * .75));
  diffuseColor.rgb = c;`);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'suelo'; mesh.frustumCulled = false; mesh.renderOrder = 2;   // después de lo que lo tapa: así no se pinta dos veces
  // Versión ligera para los niveles de calidad 2, 3 y 4: los mismos terrenos y colores, sin los detalles pequeños
  const low = new THREE.Mesh(geo, paintMat('kt-suelo-l', { tM: { value: tM }, tS: { value: tS }, tN: { value: tN } },
    'attribute vec2 aG; varying vec2 vG;', 'vG = aG;', 'uniform sampler2D tM; uniform sampler2D tS; uniform sampler2D tN; varying vec2 vG; uniform vec3 uShal; uniform vec3 uMid; uniform vec3 uDeep; uniform vec3 uHor; uniform float uEst;', `
  vec2 mu = ${MAPUV};
  vec4 m = (texture2D(tM, mu) - .5) * 64., b = texture2D(tN, vW.xz * .037 + .3);
  float wob = (b.r - .5) * 6., land = m.r + wob * .5, gr = m.g + wob, lv = m.b + wob * .8;
  vec3 c;
  if (land < 0.) { c = mix(uShal, uMid, smoothstep(2., 8., -land)); c = mix(c, uDeep, .7 * step(17., -land)); c = mix(c, mix(vec3(1.), uHor, .25) * (1. - uEst * .5), step(-.6, land)); c += step(b.g, .04) * .1 * (1. - uEst * .7); kS = 1.; }
  else if (lv > 0. && land > .5) { c = mix(${gl3('#33212e')}, ${gl3('#5e1509')}, step(.5, b.r)); float v = 1. - smoothstep(.04, .13, b.g); c = mix(c, mix(${gl3('#9c1f0a')}, ${gl3('#ffa01c')}, v), step(.2, v)) * (1. + uNo * 1.6 * v); kB = step(.2, v); }
  else {
    c = gr > 0. && land > .8 ? mix(${gl3('#4fae4c')}, ${gl3('#74c957')}, step(.5, b.r)) * mix(.8, 1., step(1., gr)) : mix(mix(${gl3('#f6e0a4')}, ${gl3('#ecd08d')}, step(.53, b.r)), ${gl3('#d2ad6c')}, step(land, 1.3));
    c = mix(c, ${gl3('#92785f')}, step(.15, vG.y));
    c *= mix(vec3(.6, .66, .8), vec3(1.), step(.5, min(texture2D(tS, mu).r, vG.x - .28)));
  }
  diffuseColor.rgb = c;`));
  low.name = 'suelo-l'; low.frustumCulled = false; low.renderOrder = 2; low.visible = false;
  world.add(mesh, low);
  return { mesh, low, tris: idx.length / 3, free: () => tM.dispose() };
}

// Mapa de sombras pintadas: una mancha suave donde cae la sombra de cada árbol (el sombreador del suelo y el de la pista le dan el borde)
const SHN = 1024, SHM = Math.round(SHN * GD / GW);
function shadeMap() {
  const cv = document.createElement('canvas'); cv.width = SHN; cv.height = SHM;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, SHN, SHM);
  const K = SHN / GW;
  return {
    cv, tex: Object.assign(new THREE.CanvasTexture(cv), { flipY: false, colorSpace: THREE.NoColorSpace }),
    // la sombra cae hacia el lado contrario al sol y más lejos cuanto más alta es la cosa
    blob(x, z, r, h = 0, a = 0.75) {
      const px = (x + h * 0.32 - GCX + GW / 2) * K, pz = (z - h * 0.62 - GCZ + GD / 2) * K, R = Math.max(2.5, r * K * 1.35), gr = g.createRadialGradient(px, pz, 0, px, pz, R);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.8})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(px, pz, R, 0, 7); g.fill();
    },
  };
}

// La calzada: una pieza con su propio sombreador. Cada zona tiene su firme (asfalto gastado, basalto agrietado, tierra con rodadas y tablones)
// y se mezclan con el borde irregular. Encima caen las sombras de los árboles.
function buildRoad(world, tN, tS) {
  const N = T.N, pos = [], aR = [], aZ = [], idx = [];
  const slope = (i) => { const n = Math.abs(i - RIVER.ic); return Math.max(0, T.y[i] - 0.15) * 0.5 * clamp((n - 4) / 6, 0, 1); };   // (en el puente de la lava, a plomo)
  const zw = (i, q) => { let w = 0; for (let k = -4; k <= 4; k++) w += T.zone[(i + k + N) % N] === q ? 1 : 0; return w / 9; };
  for (let n = 0; n <= N; n++) {
    const i = n % N, s = n * T.step, br = T.zone[i] === 3 || T.zone[(i + N - 1) % N] === 3, foot = br ? T.y[i] - 0.55 : -DROP - 0.35, w = br ? 0 : slope(i);
    const L = tp(i, eg(i, -1)), R = tp(i, eg(i, 1)), W = [zw(i, 1), zw(i, 2), T.zone[i] === 3 ? 1 : 0];
    const row = [[[L[0] - T.rx[i] * w, foot, L[2] - T.rz[i] * w], eg(i, -1), 1], [L, eg(i, -1), 0], [tp(i, -HALF), -HALF, 0], [tp(i, HALF), HALF, 0], [R, eg(i, 1), 0], [[R[0] + T.rx[i] * w, foot, R[2] + T.rz[i] * w], eg(i, 1), 1]];
    for (const [p, d, v] of row) { pos.push(p[0], p[1], p[2]); aR.push(s, d, v * (L[1] - foot)); aZ.push(W[0], W[1], W[2]); }
    if (n < N) for (let k = 0; k < 5; k++) { const a = n * 6 + k, b = a + 6; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 3)); geo.setAttribute('aZ', new THREE.Float32BufferAttribute(aZ, 3)); geo.setIndex(idx);
  const nor = new Float32Array(pos.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const mat = paintMat('kt-pista', { tS: { value: tS }, tN: { value: tN } }, 'attribute vec3 aR; attribute vec3 aZ; varying vec3 vR; varying vec3 vZ;', 'vR = aR; vZ = aZ;', 'uniform sampler2D tS; uniform sampler2D tN; varying vec3 vR; varying vec3 vZ;', `
  vec2 w = vW.xz; float d = vR.y, ad = abs(d), v = vR.z, cerca = 1. - smoothstep(18., 70., vFar);
  vec4 a = texture2D(tN, w * .052), b = texture2D(tN, w * .27), e = texture2D(tN, vec2(d * .083 + .2, vR.x * .0125));
  float nz = (a.r - .5) * 1.1 + (b.r - .5) * .5, H = ${HALF.toFixed(1)}, bor = ad - H;
  float zl = step(.5, vZ.x + nz * vZ.x * (1. - vZ.x) * 3.2), zj = step(.5, vZ.y + nz * vZ.y * (1. - vZ.y) * 3.2), zb = step(.5, vZ.z);
  float rod = smoothstep(1.25, .35, abs(ad - 1.75));   // por donde pasan las ruedas
  // Playa: asfalto con parches, rodadas más oscuras, goma pegada y arena que entra desde los lados
  vec3 c = mix(${gl3('#7c86a9')}, ${gl3('#8b95b6')}, smoothstep(.5, .56, a.a + (b.r - .5) * .3));
  c = mix(c, ${gl3('#6c7598')}, smoothstep(.70, .73, a.r) * .7);
  c = mix(c, ${gl3('#5f688b')}, rod * smoothstep(.42, .62, e.r) * .75);
  c = mix(c, ${gl3('#525a7b')}, smoothstep(.70, .74, e.a) * smoothstep(4.6, 3.2, ad) * .7);
  c *= .94 + .13 * b.r * cerca + .03;
  c = mix(c, ${gl3('#5d6688')}, smoothstep(.028, .012, a.g) * cerca * .55);
  float ar = smoothstep(-.12, .12, bor + .25 + (a.r - .5) * 3. + (b.a - .5) * 1.2);
  vec3 sand = mix(${gl3('#f3dca0')}, ${gl3('#e6c98a')}, smoothstep(.5, .58, b.r)); sand = mix(sand, ${gl3('#fff0c6')}, smoothstep(.72, .76, b.a));
  c = mix(c, sand, ar * .9);
  // Volcán: basalto en losas, con las grietas encendidas cerca de los bordes, y ceniza en el arcén
  if (vZ.x > .01) {
    vec3 l = mix(${gl3('#54465c')}, ${gl3('#625069')}, smoothstep(.48, .54, a.a + (b.a - .5) * .35));
    l = mix(l, ${gl3('#463a50')}, rod * smoothstep(.4, .6, e.r) * .8);
    l *= .93 + .12 * b.r;
    float ash = smoothstep(-.12, .12, bor + .1 + (a.a - .5) * 2.8 + (b.r - .5) * 1.4);
    l = mix(l, mix(${gl3('#332836')}, ${gl3('#43343f')}, smoothstep(.5, .56, b.a)), ash);
    float hot = smoothstep(-3.4, .9, bor + (a.r - .5) * 6.), gr = smoothstep(.05, .022, a.g);
    l = mix(l, ${gl3('#30242f')}, gr * .8 * max(cerca, .4));
    l = mix(l, mix(${gl3('#ff6a1c')}, ${gl3('#ffc64a')}, .5 + .5 * sin(uT * 1.7 + a.r * 18.)), smoothstep(.034, .014, a.g) * step(.42, hot) * hot * (1. + uNo * 1.6));
    c = mix(c, l, zl);
  }
  // Selva: tierra pisada con dos rodadas, charcos secos, piedrecitas y hierba que se come los bordes
  if (vZ.y > .01) {
    vec3 t = mix(${gl3('#b98a58')}, ${gl3('#c89b66')}, smoothstep(.48, .54, a.r + (b.r - .5) * .4));
    t = mix(t, ${gl3('#9d7147')}, rod * smoothstep(.34, .54, e.r + (b.r - .5) * .25) * .85);
    t = mix(t, ${gl3('#a87a4e')}, smoothstep(.66, .70, a.a));
    t = mix(t, ${gl3('#d6b07c')}, smoothstep(.79, .82, b.a) * cerca * .8);
    t = mix(t, ${gl3('#7d5638')}, smoothstep(.03, .015, abs(b.a - .785)) * cerca * .35);
    float hi = smoothstep(-.1, .1, bor + .1 + (a.a - .5) * 2.6 + (b.r - .5) * 1.8);
    vec3 g = mix(${gl3('#4fae4c')}, ${gl3('#74c957')}, smoothstep(.46, .54, b.r)); g += (b.b - .18) * vec3(.05, .14, .02) * cerca; g = mix(g, ${gl3('#35924a')}, smoothstep(.62, .66, a.r));
    t = mix(t, mix(g, ${gl3('#2f7f43')}, 0.), hi);
    c = mix(c, t, zj);
  }
  // Puente: tablones a lo ancho, cada uno de un tono, con veta, clavos y rendijas
  if (vZ.z > .01) {
    float k = vR.x / .74, f = fract(k), row = floor(k), h = fract(sin(row * 12.9898) * 43758.5), vt = texture2D(tN, vec2(d * .045 + h, h * 7. + f * .07)).r;
    vec3 t = mix(${gl3('#b9834b')}, ${gl3('#d9a766')}, smoothstep(.2, .8, h)); t = mix(t, ${gl3('#a5713f')}, smoothstep(.52, .56, vt + (h - .5) * .2) * .7); t = mix(t, ${gl3('#e6bd80')}, smoothstep(.70, .73, vt) * .6);
    t = mix(t, ${gl3('#c2ab84')}, rod * .3);
    float gap = smoothstep(.09, .04, f) + smoothstep(.93, .97, f), cl = step(length(vec2((f - .5) * .74, ad - 5.6)), .07) + step(length(vec2((f - .5) * .74, ad - 1.0)), .05);
    t = mix(t, ${gl3('#5d3c22')}, clamp(gap * mix(.45, .95, cerca) + cl * cerca, 0., 1.));
    c = mix(c, t, zb);
  }
  // Labio del arcén y talud: sillares en la playa, basalto con brasas al pie, tierra con raíces y vigas en el puente
  c *= 1. - .16 * smoothstep(1.1, 1.5, bor) * (1. - zb);
  if (v > .02) {
    float al = vR.x * .5, hil = floor(v / .55), jb = fract(al * .52 + hil * .5 + (a.r - .5) * .2), jh = fract(v / .55);
    float jun = max(smoothstep(.1, .03, jb), smoothstep(.16, .06, jh));
    vec3 k = mix(${gl3('#d8bb7e')}, ${gl3('#c2a164')}, step(.5, fract(sin(hil * 7.3 + floor(al * .52 + hil * .5) * 3.1) * 91.))); k = mix(k, ${gl3('#94774a')}, jun * .8); k = mix(k, ${gl3('#f0dba2')}, smoothstep(.35, .0, v - a.r * .35));
    vec3 q = mix(${gl3('#2a202e')}, ${gl3('#3d2f3f')}, smoothstep(.45, .55, fract(al * 1.1 + b.r * .5))); q = mix(q, ${gl3('#ff7a1f')}, smoothstep(.055, .02, a.g) * .9 * smoothstep(.2, 1.2, v)); q = mix(q, ${gl3('#c2421a')}, smoothstep(.6, .0, vW.y + ${DROP.toFixed(2)}) * .7);
    vec3 r = mix(${gl3('#8a6040')}, ${gl3('#6e4a33')}, smoothstep(.45, .55, fract(v * .9 + b.r * .6 + a.r))); r = mix(r, ${gl3('#4a9c46')}, step(v, .16 + b.a * .75)); r = mix(r, ${gl3('#c9a878')}, smoothstep(.76, .8, b.a) * step(.4, v));
    vec3 x = mix(${gl3('#8a5f38')}, ${gl3('#6b4627')}, step(.3, v));
    c = mix(mix(mix(k, q, zl), r, zj), x, zb) * .92;
  }
  vec2 mu = ${MAPUV};
  float som = smoothstep(.42, .55, texture2D(tS, mu).r + (a.a - .5) * .4 + (b.r - .5) * .22);
  c *= mix(vec3(1.), mix(vec3(.60, .64, .80), vec3(1.), som), 1. - zb);
  diffuseColor.rgb = c;`);
  const m = new THREE.Mesh(geo, mat);
  m.name = 'pista'; m.frustumCulled = false; m.renderOrder = 1;
  const low = new THREE.Mesh(geo, paintMat('kt-pista-l', { tS: { value: tS }, tN: { value: tN } }, 'attribute vec3 aR; attribute vec3 aZ; varying vec3 vR; varying vec3 vZ;', 'vR = aR; vZ = aZ;', 'uniform sampler2D tS; uniform sampler2D tN; varying vec3 vR; varying vec3 vZ;', `
  vec4 b = texture2D(tN, vW.xz * .06);
  float ad = abs(vR.y), nz = (b.r - .5) * 1.3, bor = ad - ${HALF.toFixed(1)}, rod = step(abs(ad - 1.75), .8);
  float zl = step(.5, vZ.x + nz * vZ.x * (1. - vZ.x) * 3.2), zj = step(.5, vZ.y + nz * vZ.y * (1. - vZ.y) * 3.2);
  vec3 c;
  if (vZ.z > .5) { float f = fract(vR.x / .74), h = fract(sin(floor(vR.x / .74) * 12.9898) * 43758.5); c = mix(${gl3('#b9834b')}, ${gl3('#d9a766')}, h); c = mix(c, ${gl3('#7d5430')}, step(f, .08)); if (vR.z > .02) c = ${gl3('#6b4627')}; }
  else {
    float ar = step(0., bor + .25 + nz * 1.5);
    if (zl > .5) { c = mix(mix(${gl3('#54465c')}, ${gl3('#625069')}, step(.5, b.a)), ${gl3('#30242f')}, step(b.g, .035)); c = mix(c, ${gl3('#3a2d3b')}, ar); if (vR.z > .02) c = mix(${gl3('#33262f')}, ${gl3('#c2421a')}, smoothstep(.6, .0, vW.y + ${DROP.toFixed(2)}) * .7); }
    else if (zj > .5) { c = mix(${gl3('#b98a58')}, ${gl3('#c89b66')}, step(.5, b.r)); c = mix(c, ${gl3('#9d7147')}, rod * .7); c = mix(c, mix(${gl3('#4fae4c')}, ${gl3('#74c957')}, step(.5, b.a)), ar); if (vR.z > .3) c = ${gl3('#7a5439')}; }
    else { c = mix(${gl3('#7c86a9')}, ${gl3('#8b95b6')}, step(.52, b.a)); c = mix(c, ${gl3('#6c7598')}, rod * .6); c = mix(c, mix(${gl3('#f3dca0')}, ${gl3('#e6c98a')}, step(.54, b.r)), ar * .9); if (vR.z > .02) c = ${gl3('#c9a868')}; }
    vec2 mu = ${MAPUV}; c *= mix(vec3(.62, .67, .82), vec3(1.), step(.5, texture2D(tS, mu).r));
  }
  diffuseColor.rgb = c;`));
  low.name = 'pista-l'; low.frustumCulled = false; low.renderOrder = 1; low.visible = false;
  world.add(m, low);
  return { mesh: m, low };
}

// ---------- Decorado: moldes y bandejas ----------
// Cada cosa (palmera, seta, roca…) es un molde de pocos triángulos con el color en los vértices. Al cargar se copian todos los moldes a su
// sitio dentro de unas pocas mallas grandes, una por cada cuadro de 56 m de la isla: cada vista dibuja solo los cuadros que tiene delante
// (una llamada por cuadro) y, de los que están lejos, se salta los detalles pequeños (hierbas, flores, piedrecitas).
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
class Mold {
  constructor() { this.p = []; this.n = []; this.c = []; }
  // Un triángulo. col: un color o uno por punta; w: cuánto lo mueve el viento (o uno por punta); k: 1 si se tiñe con el color de cada copia; up: normales tiradas hacia arriba
  tri(a, b, c, col, w = 0, k = 0, up = 0, nr = null) {
    _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _d.crossVectors(_a, _b).normalize();
    if (up) { if (_d.y < 0) _d.negate(); _d.y += up; _d.normalize(); }
    [a, b, c].forEach((q, i) => {
      this.p.push(q[0], q[1], q[2]);
      if (nr) this.n.push(nr[i][0], nr[i][1], nr[i][2]); else this.n.push(_d.x, _d.y, _d.z);
      _c.set(Array.isArray(col) ? col[i] : col); this.c.push(_c.r, _c.g, _c.b, Array.isArray(w) ? w[i] : w, k);
    });
    return this;
  }
  quad(a, b, c, d, col, w = 0, k = 0, up = 0) { const C = Array.isArray(col), W = Array.isArray(w); this.tri(a, b, c, C ? [col[0], col[1], col[2]] : col, W ? [w[0], w[1], w[2]] : w, k, up); return this.tri(a, c, d, C ? [col[0], col[2], col[3]] : col, W ? [w[0], w[2], w[3]] : w, k, up); }
  // Tubo por una línea de puntos, con un radio y un color por punto. flat: con aristas; si no, redondo
  tube(pts, rad, sides, col, { w = 0, k = 0, flat: fl = false, cap = false, tw = 0, sq = 1 } = {}) {
    const R = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); _b.set(1, 0, 0); if (Math.abs(_a.x) > 0.8) _b.set(0, 0, 1);
      _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _d.crossVectors(_a, _b);
      R.push(Array.from({ length: sides }, (_, s) => { const g = (s + (i % 2 ? tw : 0)) / sides * 6.2832, c = Math.cos(g), z = Math.sin(g) * sq, nn = [_b.x * c + _d.x * z, _b.y * c + _d.y * z, _b.z * c + _d.z * z], r = typeof rad[i] === 'function' ? rad[i](s) : rad[i]; return [[pts[i][0] + nn[0] * r, pts[i][1] + nn[1] * r, pts[i][2] + nn[2] * r], nn]; }));
    }
    const C = (i) => (Array.isArray(col) ? col[Math.min(col.length - 1, i)] : col), W = (i) => (Array.isArray(w) ? w[i] : w);
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
      const a = R[i][s], b = R[i][(s + 1) % sides], c = R[i + 1][(s + 1) % sides], d = R[i + 1][s], c0 = C(i), c1 = C(i + 1);
      if ((typeof rad[i] === 'function' ? 1 : rad[i]) > 1e-3) this.tri(a[0], b[0], c[0], [c0, c0, c1], [W(i), W(i), W(i + 1)], k, 0, fl ? null : [a[1], b[1], c[1]]);
      if ((typeof rad[i + 1] === 'function' ? 1 : rad[i + 1]) > 1e-3) this.tri(a[0], c[0], d[0], [c0, c1, c1], [W(i), W(i + 1), W(i + 1)], k, 0, fl ? null : [a[1], c[1], d[1]]);
    }
    if (cap) { const t = R[n - 1]; for (let s = 1; s < sides - 1; s++) this.tri(t[0][0], t[s][0], t[s + 1][0], typeof cap === 'string' ? cap : C(n - 1), W(n - 1), k); }
    return this;
  }
  // Bulto de hojas o de roca: tres anillos irregulares con aristas. cols: [arriba, medio, abajo]
  lump(x, y, z, rx, ry, rz, cols, { r: rnd, j = 0.16, w = 0, k = 0, sides = 7, open = false, sm = 0.45 } = {}) {
    const ring = (e, rr, n, off) => Array.from({ length: n }, (_, s) => { const g = (s + off) / n * 6.2832, q = 1 + (rnd() - 0.5) * 2 * j; return [x + Math.cos(g) * rr * rx * q, y + (e + (rnd() - 0.5) * j) * ry, z + Math.sin(g) * rr * rz * q]; });
    const top = [x + (rnd() - 0.5) * rx * 0.3, y + ry, z + (rnd() - 0.5) * rz * 0.3], A = ring(0.62, 0.72, sides, 0), B = ring(-0.05, 1, sides, 0.5), D = ring(-0.62, 0.62, sides, 0);
    const [ct, cm, cb] = cols, N = (q) => { _d.set((q[0] - x) / rx, (q[1] - y) / ry, (q[2] - z) / rz).normalize(); return [_d.x, _d.y, _d.z]; };
    // normales a medio camino entre la arista y la bola: se notan las caras, pero la sombra corre seguida
    const T3 = (a, b, c, col) => { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); const f = new THREE.Vector3().crossVectors(_a, _b).normalize(); this.tri(a, b, c, col, w, k, 0, [a, b, c].map((q) => { const n = N(q); _d.set(n[0] * sm + f.x * (1 - sm), n[1] * sm + f.y * (1 - sm), n[2] * sm + f.z * (1 - sm)).normalize(); return [_d.x, _d.y, _d.z]; })); };
    for (let s = 0; s < sides; s++) {
      const s1 = (s + 1) % sides;
      T3(top, A[s1], A[s], ct); T3(A[s], A[s1], B[s], [ct, ct, cm]); T3(A[s1], B[s1], B[s], [ct, cm, cm]);
      T3(B[s], B[s1], D[s1], [cm, cm, cb]); T3(B[s], D[s1], D[s], [cm, cb, cb]);
      if (!open && s > 0 && s < sides - 1) T3(D[0], D[s], D[s + 1], cb);
    }
    return this;
  }
  // Hojas sueltas que asoman de un bulto y le rompen el borde liso, repartidas en espiral de arriba abajo
  hojas(x, y, z, rx, ry, rz, cols, n, r, l = 0.3) {
    const nn = new THREE.Vector3(), d = new THREE.Vector3(), sd = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const e = 0.97 - (i + 0.5) / n * 1.5, q = Math.sqrt(Math.max(0, 1 - e * e)), g = i * 2.4 + r() * 0.6, L = l * (0.75 + r() * 0.5) * Math.min(rx, rz); nn.set(Math.cos(g) * q, e, Math.sin(g) * q);
      const c = [x + nn.x * rx * 0.9, y + nn.y * ry * 0.9, z + nn.z * rz * 0.9]; d.copy(nn).multiplyScalar(0.7).add(_a.set(r() - 0.5, -0.25 + r() * 0.5, r() - 0.5)).normalize(); sd.crossVectors(d, nn); if (sd.lengthSq() < 0.01) sd.set(1, 0, 0); sd.normalize().multiplyScalar(L * 0.36);
      const N3 = [nn.x, nn.y * 0.8 + 0.2, nn.z], col = e < -0.15 ? cols[2] : cols[(i * 7) % 3 === 0 ? 0 : 1];
      this.tri([c[0] - sd.x, c[1] - sd.y, c[2] - sd.z], [c[0] + sd.x, c[1] + sd.y, c[2] + sd.z], [c[0] + d.x * L, c[1] + d.y * L, c[2] + d.z * L], [col, col, e < -0.15 ? cols[1] : cols[0]], [0.3, 0.3, 0.42], 0, 0, [N3, N3, N3]);
    }
    return this;
  }
  // Hoja de palma o de helecho: nervio curvo y, a cada lado, puntas en sierra. a: rumbo; len: largo; up: cuánto sube; dr: cuánto cae
  frond(x, y, z, a, len, wid, up, dr, cols, { segs = 5, w = 0.6, k = 0, saw = 1, fold = 0.3 } = {}) {
    const ca = Math.cos(a), sa = Math.sin(a), P = (u, s) => { const r = len * u, h = up * Math.sin(u * 1.9) - dr * u * u, ww = wid * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) ** 0.7; return [x + ca * r - sa * s * ww, y + h - Math.abs(s) * ww * fold, z + sa * r + ca * s * ww]; };
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs, um = Math.min(1, u1 + 0.35 * saw / segs), c = i < segs * 0.45 ? cols[0] : cols[1], c2 = cols[2] || cols[1];
      for (const s of [-1, 1]) {
        const q = i === segs - 1 ? P(1, 0) : P(um, s), a0 = P(u0, 0), a1 = P(u1, 0);
        if (saw) { if (s > 0) this.tri(a0, a1, q, [c, c, c2], [w * u0, w * u1, w * u1], k, 0.9); else this.tri(a0, q, a1, [c, c2, c], [w * u0, w * u1, w * u1], k, 0.9); }
        else { const e0 = P(u0, s), e1 = P(u1, s); this.quad(a0, a1, i === segs - 1 ? a1 : e1, e0, [c, c, c2, c2], [w * u0, w * u1, w * u1, w * u0], k, 0.9); }
      }
    }
    return this;
  }
  box(x, y, z, sx, sy, sz, col, { top = null, ry = 0, w = 0, k = 0 } = {}) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (i, j, q) => [x + (i * c * sx + q * s * sz) / 2, y + j * sy / 2, z + (-i * s * sx + q * c * sz) / 2], t = top || col;
    const F = [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]];
    for (const f of F) this.quad(P(...f[0]), P(...f[1]), P(...f[2]), P(...f[3]), col, w, k);
    this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), t, w, k);
    return this;
  }
  done() { return { p: Float32Array.from(this.p), n: Float32Array.from(this.n), c: Float32Array.from(this.c), v: this.p.length / 3 }; }
}
const mold = (fn, seed = 5) => { const m = new Mold(); fn(m, seedR(seed)); return m.done(); };

const CELL = 56, _m1 = new THREE.Matrix4(), _e1 = new THREE.Euler(), _q1 = new THREE.Quaternion(), _s1 = new THREE.Vector3(), _p1 = new THREE.Vector3();
class Trays {
  constructor() { this.cells = new Map(); this.n = 0; }
  // l: 0 siempre · 1 y 2 selva de relleno (con la calidad baja se quita la mitad o toda) · 3 detalle que solo se ve de cerca
  put(m, x, y, z, { s = 1, S = null, ry = 0, R = null, t = null, l = 0 } = {}) {
    const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    let c = this.cells.get(k); if (!c) this.cells.set(k, c = [[], [], [], []]);
    c[l].push([m, x, y, z, S ? S[0] : s, S ? S[1] : s, S ? S[2] : s, R ? R[0] : 0, R ? R[1] : ry, R ? R[2] : 0, t]); this.n++;
  }
  build(world, mat) {
    const out = [];
    for (const [key, L] of this.cells) {
      let nv = 0; const cut = L.map((a) => (nv += a.reduce((q, it) => q + it[0].v, 0)));
      const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), tc = new THREE.Color();
      let o = 0;
      for (const layer of L) for (const [m, x, y, z, sx, sy, sz, rx, ry, rz, t] of layer) {
        _m1.compose(_p1.set(x, y, z), _q1.setFromEuler(_e1.set(rx, ry, rz)), _s1.set(sx, sy, sz)); const e = _m1.elements, ix = 1 / (sx * sx), iy = 1 / (sy * sy), iz = 1 / (sz * sz);
        if (t) tc.set(t);
        for (let i = 0; i < m.v; i++, o++) {
          const a = m.p[i * 3], b = m.p[i * 3 + 1], c = m.p[i * 3 + 2], u = m.n[i * 3] * ix, v = m.n[i * 3 + 1] * iy, w = m.n[i * 3 + 2] * iz;
          P[o * 3] = e[0] * a + e[4] * b + e[8] * c + e[12]; P[o * 3 + 1] = e[1] * a + e[5] * b + e[9] * c + e[13]; P[o * 3 + 2] = e[2] * a + e[6] * b + e[10] * c + e[14];
          const nx = e[0] * u + e[4] * v + e[8] * w, ny = e[1] * u + e[5] * v + e[9] * w, nz = e[2] * u + e[6] * v + e[10] * w, q = 127 / (Math.hypot(nx, ny, nz) || 1);
          N[o * 4] = nx * q; N[o * 4 + 1] = ny * q; N[o * 4 + 2] = nz * q;
          const k = t && m.c[i * 5 + 4]; // el color va en raíz cuadrada para no perder tonos oscuros con 8 bits
          C[o * 4] = Math.sqrt(Math.min(1, m.c[i * 5] * (k ? tc.r : 1))) * 255; C[o * 4 + 1] = Math.sqrt(Math.min(1, m.c[i * 5 + 1] * (k ? tc.g : 1))) * 255; C[o * 4 + 2] = Math.sqrt(Math.min(1, m.c[i * 5 + 2] * (k ? tc.b : 1))) * 255; C[o * 4 + 3] = m.c[i * 5 + 3] > 1.5 ? 255 : Math.min(250, m.c[i * 5 + 3] * 255);   // (255: luce por sí mismo)
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, mat); mesh.name = 'decorado'; mesh.userData.cut = cut; mesh.userData.far = cut[2];
      // De lejos no se dibujan los detalles (van al final de la malla)
      const [cx, cz] = key.split(',').map((q) => (Number(q) + 0.5) * CELL);
      mesh.onBeforeRender = (r, sc, cam) => { const d = Math.max(Math.abs(cam.position.x - cx), Math.abs(cam.position.z - cz)); g.setDrawRange(0, mesh.userData.near && d < 74 ? cut[3] : mesh.userData.far); };
      world.add(mesh); out.push(mesh);
    }
    this.cells.clear();
    return out;
  }
}
// Material del decorado: dibujo animado con tres tonos, color por vértice, viento en las hojas y las caras de abajo de las hojas iluminadas a contraluz
function decoMat() {
  const m = noOutline(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: toon('#ffffff').gradientMap, side: THREE.DoubleSide }));
  m.onBeforeCompile = (sh) => {
    enciende(sh, { vd: 'attribute vec4 aC; varying vec3 vC; varying float vGl; uniform float uT;\n', fd: 'varying vec3 vC; varying float vGl; uniform float uLuc;\n' + (CAL.agua > 1 ? DETALLE : ''),
      luz: `${CAL.agua > 1 ? 'if (uFin > 0.5) outgoingLight = detalle(outgoingLight, vPW * 0.45, nW, 0.0);' : ''} outgoingLight = mix(outgoingLight, vC * 1.12, vGl);`, luce: '1.0 - vGl * 0.8 * uLuc' });
    sh.uniforms.uT = WT;
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vC = aC.rgb * aC.rgb; vGl = step(.995, aC.a);
  { float g = sin(uT * 1.5 + position.x * .13 + position.z * .17) + .5 * sin(uT * 2.7 + position.x * .4); transformed += vec3(.26, .1 * sin(uT * 2.1 + position.z * .5), .18) * g * aC.a * (1. - vGl * .7); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= gl_FrontFacing ? vC : vC * vec3(.8, .92, .7);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'kt-deco' + CAL.agua;
  return m;
}

// Los moldes. Alturas y anchos en metros, con el pie en y = 0
let MOLDS = null;
function molds() {
  if (MOLDS) return MOLDS;
  const M = {}, tau = 6.2832;
  const LEAF3 = [['#7fe06f', PAL.copa[0], PAL.copaBaja], ['#6fd267', PAL.copa[1], PAL.copaBaja], ['#b4ea74', PAL.lima[1], PAL.limaBaja]];
  // Palmeras: tronco con anillos que se curva y nueve hojas en sierra; cocos bajo la copa
  M.palm = [0, 1, 2].map((n) => mold((m, r) => {
    const bx = [1.5, -1.1, 2.3][n], P = Array.from({ length: 6 }, (_, i) => { const u = i / 5; return [bx * u * u, 8 * u - (i ? 0 : 0.5), 0.35 * Math.sin(u * 3)]; });
    m.tube(P, [0.52, 0.38, 0.34, 0.31, 0.29, 0.27], 6, ['#8a5a32', PAL.tronco[0], PAL.tronco[1], PAL.tronco[0], PAL.tronco[1], PAL.tronco[0]], { flat: true, tw: 0.5 });
    const [x, y, z] = P[5];
    for (let i = 0; i < 9; i++) { const a = i / 9 * tau + r() * 0.35, hi = i % 3 === 0; m.frond(x, y, z, a, 3.4 + r() * 0.6, 1.25, hi ? 2.2 : 1.4, hi ? 1.6 : 2.8, i % 2 ? [PAL.hoja[1], PAL.hoja[2], PAL.hojaBaja] : [PAL.hojaBaja, PAL.hoja[0], PAL.hoja[2]], { w: 1, saw: 0 }); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1; m.lump(x + Math.cos(a) * 0.3, y - 0.18, z + Math.sin(a) * 0.3, 0.24, 0.26, 0.24, ['#9a6a3c', '#7a4f2a', '#5d3a1e'], { r, sides: 4, open: true }); }
  }, 11 + n));
  // Árboles de copa redonda, con ramas y varios bultos de hojas
  const tree = (m, r, h, rad, cols, roots) => {
    const w = 0.022 * h + 0.14, bark = ['#6b4630', '#8a5d3e', '#8f6444'];
    m.tube([[0, -0.6, 0], [0, h * 0.12, 0], [h * 0.02, h * 0.4, 0], [0, h * 0.72, h * 0.02]], [w * 1.7, w * 1.05, w * 0.85, w * 0.6], 6, bark, { flat: true });
    if (roots) for (let i = 0; i < roots; i++) { const a = i / roots * tau + 0.3, c = Math.cos(a), s = Math.sin(a), q = w * 0.35; m.tri([c * w * 0.6 - s * q, h * 0.16, s * w * 0.6 + c * q], [c * w * 3.6, -0.5, s * w * 3.6], [c * w * 0.6 + s * q * 2, -0.5, s * w * 0.6 - c * q * 2], ['#8f6444', '#6b4630', '#5b3a28']); m.tri([c * w * 0.6 + s * q, h * 0.16, s * w * 0.6 - c * q], [c * w * 0.6 - s * q * 2, -0.5, s * w * 0.6 + c * q * 2], [c * w * 3.6, -0.5, s * w * 3.6], ['#8f6444', '#5b3a28', '#6b4630']); }
    const K = [[0, 0.86, 0, 1, 0.62], [0.72, 0.7, 0.2, 0.62, 0.42], [-0.6, 0.74, 0.45, 0.6, 0.4], [-0.1, 0.68, -0.72, 0.62, 0.42]];
    for (const [x, y, z, s, q] of K) m.lump(x * rad, h * y, z * rad, rad * s, rad * q, rad * s, cols, { r, w: 0.3, j: 0.13 });
    for (const [x, , z] of K.slice(1)) m.tri([0, h * 0.42, 0], [x * rad * 0.8, h * 0.66, z * rad * 0.8], [0, h * 0.5, 0], '#7a5136');
  };
  const KH = [[0, 0.86, 0, 1, 0.62, 34], [0.72, 0.7, 0.2, 0.62, 0.42, 15], [-0.6, 0.74, 0.45, 0.6, 0.4, 15], [-0.1, 0.68, -0.72, 0.62, 0.42, 15]], follaje = (m, r, h, rad, cols) => { for (const [x, y, z, s, q, n] of KH) m.hojas(x * rad, h * y, z * rad, rad * s, rad * q, rad * s, cols, n, r); };
  M.treeH = [0, 1, 2].map((n) => mold((m, r) => follaje(m, r, [9, 10, 8.4][n], [2.6, 2.3, 3][n], LEAF3[n]), 131 + n));
  M.giantH = [0, 1].map((n) => mold((m, r) => { follaje(m, r, 15, 4.4, LEAF3[n]); m.hojas(0.8, 10.2, 2.4, 2.5, 1.1, 2.5, LEAF3[1 - n], 18, r); }, 141 + n));
  M.bushH = [0, 1, 2].map((n) => mold((m, r) => { m.hojas(0, 0.75, 0, 1.5, 1.05, 1.4, LEAF3[n], 24, r); m.hojas(1.05, 0.5, 0.5, 0.9, 0.72, 0.85, LEAF3[n], 12, r); }, 151 + n));
  M.luz = mold((m) => m.lump(0, 0, 0, 1, 1, 1, ['#ffffff', '#ffffff', '#fff4d8'], { r: () => 0.5, k: 1, w: 2, sides: 8, sm: 0.9 }));
  M.tree = [0, 1, 2].map((n) => mold((m, r) => tree(m, r, [9, 10, 8.4][n], [2.6, 2.3, 3][n], LEAF3[n], 0), 31 + n));
  // Gigantes de la selva: raíces como aletas, copa en pisos y lianas
  M.giant = [0, 1].map((n) => mold((m, r) => {
    tree(m, r, 15, 4.4, LEAF3[n], 5); m.lump(0.8, 10.2, 2.4, 2.5, 1.1, 2.5, LEAF3[1 - n], { r, w: 0.3 });
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.5, R = 2.6 + r(), x = Math.cos(a) * R, z = Math.sin(a) * R, y = 9.6, l = 3 + r() * 3; m.quad([x - 0.09, y, z], [x + 0.09, y, z], [x + 0.05, y - l, z + 0.2], [x - 0.05, y - l, z + 0.2], '#3f8f47', [0, 0, 0.9, 0.9]); m.quad([x - 0.3, y - l * 0.6, z], [x + 0.3, y - l * 0.55, z], [x + 0.2, y - l * 0.8, z], [x - 0.1, y - l * 0.85, z], '#6cc455', 0.7); }
  }, 41 + n));
  M.bush = [0, 1, 2].map((n) => mold((m, r) => { m.lump(0, 0.75, 0, 1.5, 1.05, 1.4, LEAF3[n], { r, w: 0.12, open: true }); m.lump(1.05, 0.5, 0.5, 0.9, 0.72, 0.85, LEAF3[n], { r, w: 0.12, open: true, sides: 6 }); }, 51 + n));
  M.fern = mold((m, r) => { for (let i = 0; i < 8; i++) m.frond(0, 0.05, 0, i / 8 * tau + r() * 0.4, 1.25 + r() * 0.5, 0.34, 1, 0.75, [PAL.hojaBaja, PAL.hoja[0], PAL.hoja[2]], { segs: 4, w: 0.35, saw: 0 }); }, 61);
  // Planta de hoja grande (como un platanero bajo)
  M.leafy = mold((m, r) => { for (let i = 0; i < 6; i++) m.frond(0, 0.1, 0, i / 6 * tau + r() * 0.5, 1.7 + r() * 0.8, 0.52, 1.9 + r() * 0.5, 0.8, i % 2 ? ['#3aa653', '#7ed65b', '#57bd52'] : ['#2b8f4c', '#5cc054', '#3fa84e'], { segs: 3, saw: 0, w: 0.4 }); }, 62);
  M.flower = mold((m, r) => { for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.9, h = 0.45 + r() * 0.35; m.tri([x - 0.03, 0, z], [x + 0.03, 0, z], [x, h, z], '#3a9a4c', [0, 0, 0.25]); for (let q = 0; q < 5; q++) { const a = q / 5 * tau, b = a + 0.5; m.tri([x, h, z], [x + Math.cos(a - 0.45) * 0.2, h + 0.09, z + Math.sin(a - 0.45) * 0.2], [x + Math.cos(b) * 0.2, h + 0.09, z + Math.sin(b) * 0.2], ['#ffe27a', '#ffffff', '#ffffff'], 0.25, 1, 1); } } m.frond(0, 0, 0, 1, 0.7, 0.2, 0.3, 0.3, ['#3a9a4c', '#58bd4f'], { segs: 2, w: 0.1 }); m.frond(0, 0, 0, 4, 0.7, 0.2, 0.3, 0.3, ['#3a9a4c', '#58bd4f'], { segs: 2, w: 0.1 }); }, 63);
  M.tuft = [['#3a9a4c', '#86d65a'], ['#b89a4e', '#e6d17c'], ['#4a3440', '#8a4a3a']].map(([a, b], n) => mold((m, r) => { for (let i = 0; i < 6; i++) { const g = r() * tau, x = Math.cos(g) * 0.22, z = Math.sin(g) * 0.22, h = 0.5 + r() * 0.55, q = r() * tau; m.tri([x - Math.cos(q) * 0.075, 0, z - Math.sin(q) * 0.075], [x + Math.cos(q) * 0.075, 0, z + Math.sin(q) * 0.075], [x * 2.4, h, z * 2.4], [a, a, b], [0, 0, 0.22], 0, 0.8); } }, 70 + n));
  M.mush = mold((m, r) => { for (const [x, z, s] of [[0, 0, 1], [0.45, 0.25, 0.6], [-0.3, 0.4, 0.45]]) { m.tube([[x, 0, z], [x, 0.5 * s, z]], [0.12 * s, 0.09 * s], 4, ['#e9d9bc', '#fff4dd']); m.lump(x, 0.5 * s, z, 0.36 * s, 0.3 * s, 0.36 * s, ['#ffffff', '#ffffff', '#ead9c0'], { r, k: 1, sides: 6, j: 0.05, open: true }); } }, 73);
  M.log = mold((m, r) => { m.tube([[-1.7, 0.34, 0], [0, 0.4, 0.1], [1.7, 0.32, 0]], [0.4, 0.36, 0.42], 6, ['#7a5136', '#8f6444', '#6b4630'], { flat: true, cap: '#d9b27c' }); m.lump(-0.6, 0.66, 0, 0.7, 0.2, 0.32, ['#8fd65a', '#58b34e', '#3a8f48'], { r, open: true, sides: 5 }); }, 74);
  // Rocas: claras, con musgo y de basalto
  const rock = (cols, moss) => (m, r) => { m.lump(0, 0.35, 0, 1.2, 0.95, 1, cols, { r, j: 0.24, open: true, sides: 6, sm: 0.12 }); m.lump(0.95, 0.15, 0.5, 0.55, 0.45, 0.5, cols, { r, j: 0.24, open: true, sides: 5, sm: 0.12 }); if (moss) m.lump(-0.1, 0.92, 0, 0.85, 0.36, 0.72, ['#94dc5c', '#5cb850', '#3d9349'], { r, open: true, sides: 6 }); };
  M.rock = [0, 1].map((n) => mold(rock(['#bcc2cb', PAL.roca, PAL.rocaBaja], 0), 81 + n)); M.moss = mold(rock(['#bcc2cb', PAL.roca, PAL.rocaBaja], 1), 83); M.basalt = [0, 1].map((n) => mold(rock(['#6b5568', '#453645', '#8a2f18'], 0), 84 + n));
  M.pebble = mold((m, r) => { for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 1.1, z = (r() - 0.5) * 1.1, s = 0.1 + r() * 0.13; m.lump(x, s * 0.4, z, s, s * 0.8, s, ['#ffffff', '#d8d3cc', '#a8a09c'], { r, k: 1, open: true, sides: 4, j: 0.2 }); } }, 86);
  // Volcán: agujas con el pie al rojo, columnas de basalto, árboles quemados y cristales de fuego
  M.spike = [0, 1, 2].map((n) => mold((m, r) => { const Q = (h, b, x, z) => m.tube([[x, -0.6, z], [x + (r() - 0.5) * 0.3, h * 0.12, z], [x + (r() - 0.5) * 0.5, h * 0.5, z + (r() - 0.5) * 0.4], [x + (r() - 0.5) * 0.7, h, z + (r() - 0.5) * 0.6]], [(s) => b * (1.05 + (s % 2) * 0.25), (s) => b * (0.85 + ((s + 1) % 2) * 0.2), (s) => b * (0.42 + (s % 3) * 0.12), 0], 6, ['#e8551a', '#5a2c30', '#4a3a4c', '#8d7788'], { flat: true }); Q([6.5, 4.6, 5.6][n], 1.7, 0, 0); Q(2.6, 0.8, 1.6, 0.7); if (n) Q(3.4, 0.9, -1.5, 0.5); }, 91 + n));
  M.colum = [0, 1].map((n) => mold((m, r) => { for (let i = 0; i < 9; i++) { const g = i * 2.4, R = 0.62 * Math.sqrt(i) * 1.25, x = Math.cos(g) * R, z = Math.sin(g) * R, h = (n ? 3.4 : 2.2) * (1.5 - R * 0.32) + r() * 1.1; m.tube([[x, -0.6, z], [x, h * 0.35, z], [x, h, z]], [0.66, 0.64, 0.62], 6, ['#c2421a', '#4a3a4a', '#5c4a5a'], { flat: true, cap: '#8a7484' }); } }, 95 + n));
  M.burnt = [0, 1].map((n) => mold((m) => { const k = n ? 1 : -1, C = ['#6e2a1c', '#2f2430', '#3d3040', '#4d3f4f']; m.tube([[0, -0.3, 0], [0.1 * k, 1.6, 0], [0.3 * k, 3.2, 0.1], [0.1 * k, 5, 0.2]], [0.36, 0.22, 0.16, 0.03], 5, C, { flat: true }); m.tube([[0.15 * k, 2, 0], [1.1 * k, 2.9, 0.4], [1.5 * k, 4, 0.5]], [0.14, 0.09, 0.02], 4, C.slice(1), { flat: true }); m.tube([[0.25 * k, 2.9, 0], [-0.6 * k, 3.6, -0.5], [-0.9 * k, 4.6, -0.5]], [0.12, 0.08, 0.02], 4, C.slice(1), { flat: true }); m.tube([[1.05 * k, 2.85, 0.35], [1.7 * k, 3, 0.1]], [0.07, 0.01], 3, C[2]); }, 97 + n));
  M.crys = mold((m, r) => { for (const [x, z, h, b] of [[0, 0, 1.7, 0.34], [0.5, 0.2, 1.05, 0.24], [-0.4, 0.3, 0.8, 0.2], [0.1, -0.45, 0.9, 0.2]]) m.tube([[x, -0.2, z], [x * 1.3, h * 0.65, z * 1.3], [x * 1.5, h, z * 1.5]], [b, b * 0.9, 0], 5, ['#ff5a14', '#ff9a2a', '#fff0a0'], { flat: true, w: 2 }); }, 99);
  // Costilla enorme de un bicho prehistórico, junto a la pista del volcán
  M.rib = mold((m) => { m.tube([[0, -0.8, 0], [0.9, 2.4, 0], [0.7, 5, 0.1], [-0.7, 7, 0.2], [-2.6, 8.1, 0.2]], [0.5, 0.42, 0.36, 0.26, 0.04], 6, ['#b98f6a', '#e6d3ae', '#f6e8c8', '#fff4da', '#fff4da']); }, 1);
  M.skull = mold((m, r) => { const W = ['#fff6e0', '#ead8b4', '#c4a57c']; m.lump(0, 1.5, 0, 1.7, 1.45, 1.5, W, { r, j: 0.06, sides: 8 }); m.lump(0, 0.85, 1.7, 0.95, 0.75, 1.2, W, { r, j: 0.06, sides: 7 }); for (const s of [-1, 1]) { m.lump(s * 0.78, 1.55, 1.12, 0.42, 0.46, 0.36, ['#3a2a34', '#2a1f2b', '#ff7a1f'], { r, j: 0.05, sides: 6 }); m.tube([[s * 1.2, 2.2, -0.3], [s * 2.5, 2.7, -0.2], [s * 3.1, 3.9, 0.3]], [0.42, 0.3, 0.02], 6, W[0]); m.box(s * 0.35, 0.35, 2.7, 0.2, 0.5, 0.2, '#fff6e0'); } }, 3);
  // Playa
  M.umb = mold((m) => { const n = 10; m.tube([[0, -0.3, 0], [0.12, 3.1, 0]], [0.07, 0.06], 5, '#fbf7ee'); for (let i = 0; i < n; i++) { const a = i / n * tau, b = (i + 1) / n * tau, c = '#ffffff', k = i % 2, A = (g, R, y) => [0.12 + Math.cos(g) * R, y, Math.sin(g) * R]; m.tri(A(0, 0, 3.75), A(b, 1.25, 3.42), A(a, 1.25, 3.42), c, 0, k); m.quad(A(a, 1.25, 3.42), A(b, 1.25, 3.42), A(b, 2.15, 2.8), A(a, 2.15, 2.8), c, [0, 0, 0.1, 0.1], k); m.quad(A(a, 2.15, 2.8), A(b, 2.15, 2.8), A(b, 2.12, 2.55), A(a, 2.12, 2.55), k ? '#e4e4e4' : '#f2ead8', [0.1, 0.1, 0.2, 0.2], k); } });
  M.lounge = mold((m) => { m.box(0, 0.38, 0.2, 0.9, 0.1, 1.6, '#ffffff', { k: 1 }); m.quad([-0.45, 0.4, -0.6], [0.45, 0.4, -0.6], [0.45, 1.15, -1.25], [-0.45, 1.15, -1.25], '#ffffff', 0, 1); m.quad([0.45, 0.34, -0.6], [-0.45, 0.34, -0.6], [-0.45, 1.08, -1.28], [0.45, 1.08, -1.28], '#d8d2c4', 0, 1); for (const [x, z] of [[-0.4, 0.9], [0.4, 0.9], [-0.4, -0.5], [0.4, -0.5]]) m.box(x, 0.17, z, 0.09, 0.36, 0.09, '#c99558'); m.box(0, 0.9, -1.02, 0.6, 0.14, 0.3, '#fff6e0'); });
  M.surf = mold((m) => { const L = [[0, 0.02], [0.35, 0.28], [1.2, 0.4], [2.2, 0.34], [2.8, 0]]; for (const z of [0.05, -0.05]) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const [y0, w0] = L[i], [y1, w1] = L[i + 1], a = [0.05 * s, y0, z], b = [0.05 * s, y1, z], c = [w1 * s, y1, 0], d = [w0 * s, y0, 0]; if (s * z > 0) m.quad(d, c, b, a, '#ffffff', 0, 1); else m.quad(a, b, c, d, '#ffffff', 0, 1); } m.quad([-0.05, 0, 0.055], [0.05, 0, 0.055], [0.05, 2.8, 0.055], [-0.05, 2.8, 0.055], '#fff6e0'); m.quad([0.05, 0, -0.055], [-0.05, 0, -0.055], [-0.05, 2.8, -0.055], [0.05, 2.8, -0.055], '#fff6e0'); });
  M.ball = mold((m, r) => { const n = 8, L = [0, 0.7, 1.57, 2.44, 3.1416]; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const P = (a, e) => [Math.sin(e) * Math.cos(a) * 0.45, 0.42 + Math.cos(e) * 0.45, Math.sin(e) * Math.sin(a) * 0.45], a = i / n * tau, b = (i + 1) / n * tau, N = (q) => [q[0] / 0.45, (q[1] - 0.42) / 0.45, q[2] / 0.45], A = P(a, L[j]), B = P(b, L[j]), C = P(b, L[j + 1]), D = P(a, L[j + 1]), c = '#ffffff', k = i % 2; if (j < 3) m.tri(A, C, D, c, 0, k, 0, [N(A), N(C), N(D)]); if (j) m.tri(A, B, C, c, 0, k, 0, [N(A), N(B), N(C)]); } });
  M.hut = mold((m) => { for (let i = 0; i < 6; i++) { const x = -1.25 + i * 0.5; for (const z of [-1.2, 1.2]) m.box(x, 1.3, z, 0.5, 2.6, 0.06, i % 2 ? '#ffffff' : '#fff6e0', { k: i % 2 }); } for (const x of [-1.5, 1.5]) m.box(x, 1.3, 0, 0.06, 2.6, 2.4, '#ffffff', { k: 1 }); m.quad([-1.85, 2.45, 1.6], [1.85, 2.45, 1.6], [1.6, 3.8, 0], [-1.6, 3.8, 0], ['#d9a766', '#d9a766', '#f0c987', '#f0c987']); m.quad([1.85, 2.45, -1.6], [-1.85, 2.45, -1.6], [-1.6, 3.8, 0], [1.6, 3.8, 0], ['#c08c4e', '#c08c4e', '#e0b471', '#e0b471']); for (const s of [-1, 1]) m.tri([1.5 * s, 2.5, 1.2 * s], [1.5 * s, 2.5, -1.2 * s], [1.5 * s, 3.65, 0], '#fff6e0'); m.box(0, 1.05, 1.24, 0.9, 1.9, 0.06, '#8a5f38'); m.box(0, 1.65, 1.28, 0.34, 0.34, 0.05, '#fff0b0'); m.box(0.3, 1, 1.29, 0.09, 0.09, 0.05, '#ffd23f'); });
  M.castle = mold((m) => { const c = ['#e8c988', '#f6e0a8', '#fff0c8']; for (const [x, z, h] of [[-0.6, -0.5, 0.9], [0.6, -0.5, 0.9], [-0.6, 0.5, 0.8], [0.6, 0.5, 0.8], [0, 0, 1.35]]) { m.tube([[x, 0, z], [x, h, z]], [0.3, 0.24], 7, [c[0], c[1]]); m.tube([[x, h, z], [x, h + 0.36, z]], [0.32, 0], 7, [c[1], c[2]]); } m.box(0, 0.25, 0, 1.2, 0.5, 1, c[0], { top: c[1] }); m.tube([[0, 1.7, 0], [0, 2.3, 0]], [0.02, 0.02], 3, '#8a5f38'); m.tri([0, 2.3, 0], [0, 1.95, 0], [0.5, 2.1, 0], '#ff4d5e', [0, 0, 0.4]); });
  M.guard = mold((m) => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.tube([[x * 1.25, -0.4, z * 1.25], [x, 2.6, z]], [0.12, 0.1], 5, '#fff6e0'); m.box(0, 2.7, 0, 2.8, 0.2, 2.8, '#d9a766', { top: '#f0c987' }); m.box(0, 3.7, -0.2, 2, 1.9, 1.9, '#ff5a5f', { k: 0 }); m.box(0, 3.8, 0.78, 1.3, 0.9, 0.06, '#bfeaff'); m.quad([-1.6, 4.6, 1.5], [1.6, 4.6, 1.5], [1.6, 5.2, -1.4], [-1.6, 5.2, -1.4], '#ffffff'); m.quad([1.6, 4.52, 1.5], [-1.6, 4.52, 1.5], [-1.6, 5.1, -1.4], [1.6, 5.1, -1.4], '#d8d4e4'); for (const x of [-1.3, 0, 1.3]) m.box(x, 3.15, 1.35, 0.08, 0.8, 0.08, '#fff6e0'); m.box(0, 3.5, 1.35, 2.7, 0.08, 0.08, '#fff6e0'); m.quad([-0.45, 2.7, 1.4], [0.45, 2.7, 1.4], [0.45, 0, 3], [-0.45, 0, 3], '#c99558'); m.tube([[1.2, 4.9, -1], [1.2, 7, -1]], [0.05, 0.04], 4, '#fff6e0'); m.quad([1.2, 6.9, -1], [1.2, 6.2, -1], [2.5, 6.3, -1], [2.5, 6.8, -1], ['#ffd23f', '#ff4d5e', '#ff4d5e', '#ffd23f'], [0, 0, 1, 1]); });
  M.boat = mold((m) => { const S = [[-2.6, 0.5, 0.75], [-1.4, 1, 0.55], [0.8, 1.05, 0.5], [2.7, 0, 0.95]], B = S.map(([z, w]) => [z, w * 0.55]); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const a = [S[i][1] * s, S[i][2], S[i][0]], b = [S[i + 1][1] * s, S[i + 1][2], S[i + 1][0]], c = [B[i + 1][1] * s, -0.3, B[i + 1][0]], d = [B[i][1] * s, -0.3, B[i][0]]; if (s > 0) m.quad(d, c, b, a, '#ffffff', 0, 1); else m.quad(a, b, c, d, '#ffffff', 0, 1); m.quad([0, a[1] - 0.12, a[2]], [0, b[1] - 0.12, b[2]], b, a, '#e6bd80', 0, 0, 1); } m.quad([-0.5, 0.75, -2.6], [0.5, 0.75, -2.6], [0.27, -0.3, -2.6], [-0.27, -0.3, -2.6], '#fff6e0'); m.tube([[0, 0.4, 0.3], [0, 6, 0.1]], [0.09, 0.05], 5, '#8a5f38'); m.quad([0, 5.7, 0.1], [0, 1.3, 0.2], [0.5, 1.5, -2.4], [0.25, 2.6, -1.5], ['#ffffff', '#ffffff', '#f4e8d0', '#ffffff'], [0, 0, 0.6, 0.4]); m.tri([0, 5.2, 0.3], [0, 1.3, 2.4], [0.25, 1.5, 0.5], '#ffffff', [0, 0, 0.3], 1); });
  M.buoy = mold((m) => { m.tube([[0, -0.2, 0], [0, 0.35, 0], [0, 0.6, 0], [0, 1.5, 0]], [0.6, 0.62, 0.34, 0.1], 8, ['#ff4d5e', '#ff4d5e', '#fff6e0', '#ff4d5e'], { flat: true }); m.lump(0, 1.6, 0, 0.18, 0.18, 0.18, ['#fff3a0', '#ffd23f', '#ff9a1f'], { r: seedR(4), sides: 5 }); });
  // Antorcha de bambú, pila de neumáticos y poste
  M.torch = mold((m, r) => { m.tube([[0, 0, 0], [0, 0.8, 0], [0, 1.6, 0], [0, 2.4, 0]], [0.12, 0.1, 0.11, 0.1], 5, ['#8a5f38', '#c99558', '#a87443', '#c99558'], { flat: true }); m.tube([[0, 2.3, 0], [0, 2.75, 0], [0, 2.85, 0]], [0.16, 0.34, 0.28], 6, ['#5d3c22', '#8a5f38', '#3a2d3d'], { flat: true, cap: '#ff7a1a' }); m.tube([[0, 2.8, 0], [0, 3.1, 0], [0.05, 3.7, 0]], [0.18, 0.24, 0], 5, ['#fff0a0', '#ffb52a', '#ff7a24'], { w: 2 }); });
  M.tyres = [0, 1].map((o) => mold((m) => { for (let n = 0; n < 4; n++) { const y = n * 0.62, a = (n + o) % 2 ? '#fbf7ee' : '#ff4d5e', b = (n + o) % 2 ? '#d5cdc4' : '#c93048'; m.tube([[0, y, 0], [0, y + 0.14, 0], [0, y + 0.46, 0], [0, y + 0.6, 0]], [0.52, 0.72, 0.72, 0.52], 8, [b, a, a, b], {}); } m.tube([[0, 2.46, 0], [0, 2.3, 0]], [0.52, 0.34], 8, ['#2b2d42', '#17162b']); for (let i = 1; i < 7; i++) m.tri([0.36, 2.32, 0], [Math.cos((i + 1) / 8 * tau) * 0.36, 2.32, Math.sin((i + 1) / 8 * tau) * 0.36], [Math.cos(i / 8 * tau) * 0.36, 2.32, Math.sin(i / 8 * tau) * 0.36], '#17162b'); }));
  // Tótem de piedra con musgo: una cara de animal que sonríe
  M.totem = mold((m, r) => { const S = '#a8a4a0', D = '#7d7884', K = '#3a3548'; m.box(0, 0.5, 0, 2.6, 1.4, 2.2, D, { top: S }); m.box(0, 2.5, 0, 2.1, 2.7, 1.8, S, { top: '#c4c0b8' }); m.box(0, 4.6, 0, 2.5, 1.5, 2, S, { top: '#c4c0b8' }); for (const s of [-1, 1]) { m.box(s * 0.95, 5.7, 0, 0.6, 0.8, 0.7, S, { top: '#c4c0b8' }); m.box(s * 0.55, 4.8, 1.02, 0.5, 0.5, 0.1, K); m.box(s * 0.5, 4.85, 1.08, 0.22, 0.24, 0.08, '#ffd23f'); m.box(s * 0.5, 2.5, 0.94, 0.5, 0.26, 0.1, K); m.box(s * 1.25, 2.6, 0.2, 0.5, 1.6, 0.7, D, { top: S }); } m.box(0, 4.25, 1.06, 1.3, 0.24, 0.1, K); m.box(0, 4.5, 1.12, 0.4, 0.34, 0.24, D); m.lump(0.2, 5.4, -0.2, 1.3, 0.35, 1, ['#94dc5c', '#5cb850', '#3d9349'], { r, open: true }); m.lump(-1.2, 1.2, 0.7, 0.8, 0.34, 0.7, ['#94dc5c', '#5cb850', '#3d9349'], { r, open: true }); m.quad([-0.9, 5.3, 1.03], [-0.6, 5.3, 1.03], [-0.65, 3.4, 1.1], [-0.8, 3.3, 1.1], '#5cb850', [0, 0, 0.3, 0.3]); }, 8);
  // Islote de roca con copete verde, y globo aerostático
  M.islet = [0, 1].map((n) => mold((m, r) => { const j = () => 0.82 + r() * 0.36, R = (b) => { const q = Array.from({ length: 9 }, j); return (s) => b * q[s]; }; m.tube([[0, -1, 0], [0.4, 5, 0.3], [0, 12, -0.4], [0.3, n ? 21 : 15, 0], [0, n ? 25 : 18, 0]], [R(8), R(6.2), R(6.8), R(5), 0], 9, ['#7d8a96', '#c9b8a0', '#a8968a', '#d6c6ac', '#8fcf6a'], { flat: true }); m.lump(0, n ? 23.5 : 16.5, 0, 6, 3, 5.6, ['#93dc5c', '#4fb84f', '#2b7d48'], { r, open: true, sides: 9 }); m.lump(3.4, n ? 13 : 9, 2.6, 3, 1.4, 2.6, ['#93dc5c', '#4fb84f', '#2b7d48'], { r, open: true }); }, 101 + n));
  M.balloon = mold((m) => { const n = 10, L = [[0, 1.2], [2.2, 3.1], [5.2, 4.4], [8, 3.7], [9.8, 1.8], [10.4, 0]]; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = i / n * tau, b = (i + 1) / n * tau, P = (g, q) => [Math.cos(g) * L[q][1], 3 + L[q][0], Math.sin(g) * L[q][1]], N = (g, q) => { const e = (q / 5 - 0.42) * 2.4; return [Math.cos(g) * Math.cos(e), Math.sin(e), Math.sin(g) * Math.cos(e)]; }, k = i % 2, c = k ? '#ffffff' : '#fff6e0'; m.tri(P(a, j), P(b, j), P(b, j + 1), c, 1, k, 0, [N(a, j), N(b, j), N(b, j + 1)]); if (j < 4) m.tri(P(a, j), P(b, j + 1), P(a, j + 1), c, 1, k, 0, [N(a, j), N(b, j + 1), N(a, j + 1)]); } m.box(0, 0.5, 0, 1.4, 1.1, 1.4, '#b07b45', { top: '#6b4627', w: 1 }); for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) m.tri([x, 1, z], [x + 0.06, 1, z], [x * 1.4, 3.1, z * 1.4], '#6b4627', 1); });
  M.light = mold((m, r) => { m.lump(0, 0.6, 0, 7.5, 3.4, 6.8, ['#c9b8a0', '#a8968a', '#7d8a96'], { r, j: 0.2, open: true, sides: 9, sm: 0.1 }); for (let i = 0; i < 6; i++) m.tube([[0, 3 + i * 2.2, 0], [0, 5.2 + i * 2.2, 0]], [2.1 - i * 0.16, 2.1 - (i + 1) * 0.16], 10, i % 2 ? '#fbf7ee' : '#ff4d5e'); m.tube([[0, 16.2, 0], [0, 16.6, 0]], [1.9, 1.9], 10, '#2b2d42', { cap: '#4a4d66' }); m.tube([[0, 16.6, 0], [0, 18.4, 0]], [0.95, 0.95], 8, '#fff3a0', { w: 2 }); m.tube([[0, 18.3, 0], [0, 19.9, 0]], [1.5, 0], 10, ['#ff4d5e', '#c93048']); m.box(3.6, 3.6, 1.2, 2.4, 2, 2, '#fbf7ee', { top: '#ff4d5e' }); }, 9);
  // Piezas sueltas para lo que se monta a medida: caja, cilindro, cono y bola (se tiñen)
  M.box = mold((m) => m.box(0, 0, 0, 1, 1, 1, '#e8e4ea', { top: '#ffffff', k: 1 })); M.cyl = mold((m) => m.tube([[0, -0.5, 0], [0, 0.5, 0]], [1, 1], 7, '#ffffff', { k: 1, cap: true })); M.cone = mold((m) => m.tube([[0, -0.5, 0], [0, 0.5, 0]], [1, 0], 8, ['#dcd6de', '#ffffff'], { k: 1 })); M.sph = mold((m) => m.lump(0, 0, 0, 1, 1, 1, ['#ffffff', '#ffffff', '#d5cfdc'], { r: () => 0.5, k: 1, sides: 8, sm: 0.9 }));
  return (MOLDS = M);
}

const lowSph = () => new THREE.SphereGeometry(1, 8, 5);
// Lejos de cualquier tramo de pista (la pista se pliega: lo que está fuera de un tramo puede caer encima de otro)
const clearOf = (x, z, min) => { for (let i = 0; i < T.N; i += 2) { const dx = x - T.x[i], dz = z - T.z[i]; if (dx * dx + dz * dz < min * min) return false; } return true; };
const sOf = (s) => ((Math.round(s / T.step) % T.N) + T.N) % T.N;
// Gradas: [desde, hasta (metros desde la meta), lado]. La grande, antes de la meta por dentro; la pequeña, pasada la meta por fuera.
const STANDS = [[T.L - 38, T.L - 7, -1], [9, 29, 1]];
const FUR = ['#c98a4b', '#f2a65a', '#8d8f99', '#7ac74f', '#ffd23f', '#f4f1ea', '#b07a4a', '#6f7f8f', '#e8c39e', '#ff9fb2'];

// Dónde va cada cosa del decorado que necesitan a la vez la pista, el decorado y los efectos
function planDeco() {
  const N = T.N, deco = { arrows: [], bunting: [], tyres: [], torches: [], pillars: [], crowd: [], braziers: [], volcano: [0, 0, 0], gantry: [] };
  const rnd = (() => { let s = 29; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  for (let i = 0; i < N; i++) {
    const k = T.k[i], z = T.zone[i], out = k > 0 ? 1 : -1;
    // Flechas: por fuera de las curvas cerradas, desde un poco antes de que empiecen
    if (i % 3 === 0 && Math.max(Math.abs(k), Math.abs(T.k[(i + 5) % N])) > 0.03 && Math.sign(T.k[(i + 5) % N]) === Math.sign(k)) {
      const d = out * ((out < 0 ? EG.L[i] : EG.R[i]) + 1.7), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
      if (clearOf(x, zz, EDGE + 1.3)) deco.arrows.push([x, T.y[i] + 1.15, zz, T.rx[i], T.rz[i], -out, z]);
    }
    // Neumáticos apilados por dentro de esas curvas
    if (i % 2 === 0 && Math.abs(k) > 0.024 && z !== 3 && T.y[i] < 0.6 && !((out > 0 ? T.railL[i] : T.railR[i]) > 0)) {
      const d = -out * (EDGE + 1), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
      if (clearOf(x, zz, EDGE + 0.7)) deco.tyres.push([x, zz, (i >> 1) % 2]);
    }
    // Antorchas del palmeral, a los dos lados
    if (z === 2 && i % 8 === 0) for (const sd of [-1, 1]) {
      const d = sd * ((sd < 0 ? EG.L[i] : EG.R[i]) + 1.2), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
      if (clearOf(x, zz, EDGE + 0.9)) deco.torches.push([x, T.y[i] + 2.35, zz]);
    }
    if (z === 3 && i % 6 === 0) for (const sd of [-1, 1]) deco.pillars.push([T.x[i] + T.rx[i] * sd * (EDGE - 0.7), T.z[i] + T.rz[i] * sd * (EDGE - 0.7), T.y[i], T.hd[i]]);
  }
  // Banderines que cruzan la pista: en la recta de la playa y en el palmeral
  for (const s of [44, 84, T.L - 52, RAMPS[1] + 1, 424, 606, RAMPS[0] + 1, 832, 1000]) {
    const i = sOf(s), a = tp(i, -(EG.L[i] + 0.9)), b = tp(i, EG.R[i] + 0.9);
    if (clearOf(a[0], a[2], EDGE + 0.6) && clearOf(b[0], b[2], EDGE + 0.6)) deco.bunting.push([[a[0], a[1] + 6.2, a[2]], [b[0], b[1] + 6.2, b[2]]]);
  }
  // Público: tres filas por grada, cada uno de un color y con su propio compás
  for (const [s0, s1, sd] of STANDS) {
    for (let row = 0; row < 3; row++) for (let s = s0 + 0.9; s < s1 - 0.5; s += 1.42) {
      const p = sp(s + rnd() * 0.3, sd * (EDGE + 3 + row * 1.5));
      deco.crowd.push([p[0], 0.55 + row * 0.9, p[2], Math.atan2(-T.rx[sOf(s)] * sd, -T.rz[sOf(s)] * sd), FUR[(rnd() * FUR.length) | 0], rnd() * 6.28, 0.85 + rnd() * 0.3]);
    }
  }
  deco.crowd = deco.crowd.filter((_, i) => i % 2 === 0).concat(deco.crowd.filter((_, i) => i % 2 === 1));
  const a0 = sp(0, -(EDGE + 0.5)), a1 = sp(0, EDGE + 0.5);
  deco.gantry = [[a0[0], 7.3, a0[2]], [a1[0], 7.3, a1[2]]];
  deco.volcano = [VOLC[0], -DROP + 59, VOLC[1]];
  return deco;
}

// Arcos que cruzan la pista por encima: [metros desde la meta, tipo]. Siempre por encima de los 6 m: no tapan ni chocan
const ARCHES = [[286, 'roca'], [536, 'selva'], [934, 'selva']];
function buildScenery(world, deco, shade) {
  const rnd = seedR(11), R = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.floor(rnd() * a.length)];
  const clear = clearOf, M = molds(), D = new Trays(), F = field(), G0 = -DROP, N = T.N, TAU = Math.PI * 2;
  const Y = (x, z) => G0 + hgt(x, z);
  const put = (m, x, z, o = {}, dy = 0) => D.put(m, x, Y(x, z) + dy, z, o);
  // Piezas sueltas con la forma de antes: { p: sitio, s: tamaño, r: giro, c: color }
  const prim = (m) => ({ push: (it) => D.put(m, it.p[0], it.p[1], it.p[2], { S: it.s, R: it.r, t: it.c, l: it.l || 0 }) });
  const sph = prim(M.sph), luz = prim(M.luz), cyl = prim(M.cyl), cone = prim(M.cone), box = prim(M.box);
  const inStand = (i, sd) => [...STANDS, [40, 52, 1]].some(([s0, s1, side]) => side === sd && (((i * T.step - s0 + 6) % T.L) + T.L) % T.L < s1 - s0 + 12);
  const nearArch = (i) => ARCHES.some(([s]) => Math.abs(((i * T.step - s + T.L * 1.5) % T.L) - T.L / 2) < 7);
  const PART = ['#ff5a7a', '#3f8cff', '#ffd23f', '#2fcf76', '#ff8a2a', '#18c8c8'], FLOW = ['#ff7ab8', '#ffd23f', '#ffffff', '#ff8a3a', '#b98aff'];
  const palm = (x, z, h, l = 0) => { const s = h / 8; put(pick(M.palm), x, z, { s, ry: R(0, TAU), l }); shade.blob(x, z, 2.5 * s, h); };
  const HJ = CAL.agua > 0, frondoso = (A, H, x, z, s, a, b, l) => { const k = Math.floor(rnd() * A.length), O = { S: [s, s * R(a, b), s], ry: R(0, TAU), l }; put(A[k], x, z, O); if (HJ) put(H[k], x, z, { ...O, l: 3 }); };   // las hojas sueltas, solo de cerca
  const tree = (x, z, s, l = 0, big = 0) => { if (big) frondoso(M.giant, M.giantH, x, z, s, 0.9, 1.15, l); else frondoso(M.tree, M.treeH, x, z, s, 0.9, 1.15, l); shade.blob(x, z, (big ? 4.6 : 3) * s, (big ? 13 : 8) * s); };
  const bush = (x, z, s, l = 0) => { frondoso(M.bush, M.bushH, x, z, s, 0.8, 1.2, l); shade.blob(x, z, 1.7 * s, 0.6, 0.6); };
  // --- Junto a la pista
  for (let i = 0; i < N; i += 3) {
    const z = T.zone[i];
    for (const sd of [-1, 1]) {
      if (inStand(i, sd) || nearArch(i)) continue;
      if (rnd() < (z === 2 ? 0.1 : z === 0 ? 0.4 : z === 1 ? 0.22 : 0.75)) continue;
      const d = sd * (EDGE + R(3.6, z === 2 ? 15 : 12)), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
      if (!clear(x, zz, EDGE + 3.2) || fAt(F.M[0], x, zz) < 2.5) continue;
      const q = rnd(), face = Math.atan2(-T.rx[i] * sd, -T.rz[i] * sd);
      if (z === 0) {
        if (q < 0.26) {
          const c = pick(PART);
          put(M.umb, x, zz, { ry: R(0, TAU), t: c, s: R(0.95, 1.15) }); shade.blob(x, zz, 2.2, 3);
          for (const o of [-1.15, 1.15]) if (rnd() < 0.8) put(M.lounge, x + T.tx[i] * o, zz + T.tz[i] * o, { ry: face + R(-0.2, 0.2), t: pick([c, '#ffffff', '#fff3a0', '#9fe8ff']) });
          if (rnd() < 0.6) put(M.ball, x - T.tx[i] * 2.6, zz + R(-1, 1), { t: pick(PART), ry: R(0, 3) });
        } else if (q < 0.36) for (let n = 0; n < 3; n++) put(M.surf, x + T.tx[i] * n * 0.95, zz + T.tz[i] * n * 0.95, { R: [R(-0.12, 0.12), face + R(-0.4, 0.4), R(-0.12, 0.12)], t: PART[(n * 2 + (i % 5)) % 6] }, -0.25);
        else if (q < 0.44) { put(M.hut, x, zz, { ry: face, t: pick(PART) }); shade.blob(x, zz, 2.2, 3); put(M.hut, x + T.tx[i] * 3.7, zz + T.tz[i] * 3.7, { ry: face, t: pick(PART) }); }
        else if (q < 0.5) { put(M.castle, x, zz, { ry: R(0, TAU), s: 1.1 }); put(M.ball, x + 1.8, zz + 0.6, { t: pick(PART) }); }
        else palm(x, zz, R(6.8, 9.6));
      } else if (z === 2) {
        if (q < 0.2) { bush(x, zz, R(0.95, 1.5)); for (let n = 0; n < 2; n++) put(M.flower, x + R(-2, 2), zz + R(-2, 2), { s: 1.3, ry: R(0, 6), t: pick(FLOW), l: 3 }); }
        else if (q < 0.32) { put(M.leafy, x, zz, { s: R(1, 1.5), ry: R(0, TAU) }); put(M.fern, x + R(-2, 2), zz + R(-2, 2), { s: R(0.9, 1.4), ry: R(0, TAU) }); }
        else if (q < 0.38) { put(M.log, x, zz, { ry: R(0, TAU), s: R(0.9, 1.3) }); put(M.mush, x + 1, zz + 1, { t: '#ff5a4a', s: 1.2 }); }
        else if (q < 0.43) put(M.moss, x, zz, { ry: R(0, TAU), s: R(0.8, 1.4) });
        else if (q < 0.62) tree(x, zz, R(0.75, 1.1));
        else palm(x, zz, R(6.5, 9.6));
      } else if (z === 1) {
        if (q < 0.34) { put(pick(M.spike), x, zz, { s: R(0.65, 1.1), ry: R(0, TAU) }); if (rnd() < 0.5) put(M.crys, x + R(-2.2, 2.2), zz + R(-2.2, 2.2), { s: R(0.7, 1.1), ry: R(0, 6) }); }
        else if (q < 0.56) put(pick(M.colum), x, zz, { s: R(0.8, 1.15), ry: R(0, TAU) });
        else if (q < 0.74) put(pick(M.burnt), x, zz, { s: R(0.85, 1.25), ry: R(0, TAU) });
        else if (q < 0.9) put(pick(M.basalt), x, zz, { s: R(0.9, 1.6), ry: R(0, TAU) });
        else put(M.skull, x, zz, { ry: face + R(-0.5, 0.5), s: R(0.8, 1) });
      } else put(pick(M.rock), x, zz, { s: R(0.8, 1.6), ry: R(0, TAU) }, -0.1);
    }
    // Segunda fila de la selva, más atrás y más alta: que se note la espesura
    if (z === 2 && i % 6 === 0) for (const sd of [-1, 1]) {
      const d = sd * (EDGE + R(16, 26)), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
      if (clear(x, zz, EDGE + 9) && fAt(F.M[0], x, zz) > 5) { if (rnd() < 0.42) tree(x, zz, R(0.85, 1.1), 0, 1); else palm(x, zz, R(9.5, 12.5)); }
    }
  }
  // --- Primer término: hierbas, flores, conchas y piedras pegadas a la pista (solo se dibujan de cerca)
  for (let i = 0; i < N; i++) {
    const z = T.zone[i]; if (z === 3) continue;
    for (const sd of [-1, 1]) for (let n = 0; n < (z === 2 ? 3 : 2); n++) {
      const e = sd < 0 ? EG.L[i] : EG.R[i], d = sd * (e + 0.9 + rnd() * rnd() * 8), o = R(-1, 1), x = T.x[i] + T.rx[i] * d + T.tx[i] * o, zz = T.z[i] + T.rz[i] * d + T.tz[i] * o, q = rnd();
      if (!clear(x, zz, EDGE + 0.8) || (inStand(i, sd) && Math.abs(d) > EDGE + 1.6)) continue;
      const O = { ry: R(0, TAU), l: 3 };
      if (z === 2) { if (q < 0.6) put(M.tuft[0], x, zz, { ...O, s: R(0.8, 1.5) }); else if (q < 0.74) put(M.flower, x, zz, { ...O, s: R(0.9, 1.3), t: pick(FLOW) }); else if (q < 0.84) put(M.fern, x, zz, { ...O, s: R(0.5, 0.85) }); else if (q < 0.93) put(M.pebble, x, zz, { ...O, s: R(1, 1.8), t: '#c9c4bc' }); else put(M.mush, x, zz, { ...O, s: R(0.6, 1), t: pick(['#ff5a4a', '#ffb03a', '#c77dff']) }); }
      else if (z === 0) { if (q < 0.42) put(M.tuft[1], x, zz, { ...O, s: R(0.7, 1.3) }); else if (q < 0.8) put(M.pebble, x, zz, { ...O, s: R(0.8, 1.7), t: pick(['#ffd9c9', '#fff6e0', '#e8c9a4', '#ffc4d0']) }); }
      else if (q < 0.4) put(M.tuft[2], x, zz, { ...O, s: R(0.7, 1.2) }); else if (q < 0.8) put(M.pebble, x, zz, { ...O, s: R(1, 2.2), t: '#5d4a5c' }); else if (q < 0.88) put(M.crys, x, zz, { ...O, s: R(0.3, 0.5) });
    }
  }
  // --- Más hierba en lo verde, a los lados de la pista (también solo de cerca)
  if (HJ) {
    const r2 = seedR(77);
    for (let i = 0; i < N; i++) for (const sd of [-1, 1]) for (let n = 0; n < (CAL.agua > 1 ? 6 : 3); n++) {
      const e = sd < 0 ? EG.L[i] : EG.R[i], d = sd * (e + 0.8 + r2() * r2() * 15), o = r2() * 2 - 1, x = T.x[i] + T.rx[i] * d + T.tx[i] * o, zz = T.z[i] + T.rz[i] * d + T.tz[i] * o, q = r2();
      if (T.zone[i] === 3 || fAt(F.M[1], x, zz) < 1.2 || !clear(x, zz, EDGE + 0.7) || (inStand(i, sd) && Math.abs(d) > EDGE + 1.6)) continue;
      put(q < 0.9 ? M.tuft[0] : M.flower, x, zz, { ry: r2() * TAU, l: 3, s: 0.9 + r2() * 0.8, t: FLOW[Math.floor(r2() * 5)] });
    }
  }
  // --- Selva del interior y arboleda de la arena: con la calidad baja se dibuja la mitad, o nada
  {
    const [vx0, , vz0] = deco.volcano, put0 = [];
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
    for (let n = 0; n < 5200 && put0.length < 290; n++) {
      const x = R(x0 - 26, x1 + 26), zz = R(z0 - 26, z1 + 26), d = fAt(F.D, x, zz), land = fAt(F.M[0], x, zz);
      if (d < EDGE + 11 || land < 3.5) continue;                     // la franja junto a la pista ya tiene su decorado
      if (Math.hypot(x - vx0, zz - vz0) < 50 || fAt(F.M[3], x, zz) > -9) continue;   // ni en la falda del volcán ni en el río de lava
      if (Math.hypot(x - FALLS[0] + 7, zz - FALLS[1]) < 12) continue; // la roca de la cascada
      const far = d > 34;
      if (put0.some((p) => (p[0] - x) ** 2 + (p[1] - zz) ** 2 < (far ? 60 : 34))) continue;   // con sitio entre uno y otro
      const q = rnd(), l = 1 + (put0.length & 1);
      if (fAt(F.M[2], x, zz) > -2) {
        if (q < 0.45) continue;
        if (q < 0.7) put(pick(M.spike), x, zz, { s: R(0.9, 1.5), ry: R(0, TAU), l }); else if (q < 0.85) put(pick(M.colum), x, zz, { s: R(1, 1.5), ry: R(0, TAU), l }); else put(pick(M.burnt), x, zz, { s: R(0.9, 1.3), ry: R(0, TAU), l });
      } else if (fAt(F.M[1], x, zz) < 0) { if (q < 0.75) palm(x, zz, R(6, 11.5), l); else bush(x, zz, R(0.8, 1.2), l); }
      else if (q < 0.2) tree(x, zz, R(0.85, 1.15), l, 1);
      else if (q < 0.6) tree(x, zz, R(0.75, 1.3), l);
      else if (q < 0.84) palm(x, zz, R(7, 13), l);
      else { bush(x, zz, R(1, 1.7), l); put(M.leafy, x + 1.8, zz + 1, { s: R(1, 1.4), ry: R(0, 6), l }); }
      put0.push([x, zz]);
    }
    deco.forest = put0.length;
  }
  // --- La laguna: rocas alrededor, el farallón por el que cae el agua y dos tótems mirando a la pista
  {
    const [lx, lz, lr] = LAGOON, [fx0, fz0] = FALLS;
    for (let n = 0; n < 15; n++) { const a = n / 15 * TAU, rr = lr + R(0.4, 2.2), x = lx + Math.cos(a) * rr, z = lz + Math.sin(a) * rr; if (Math.hypot(x - fx0, z - fz0) > 6) put(n % 3 ? M.moss : M.rock[0], x, z, { s: R(0.6, 1.3), ry: R(0, TAU) }, -0.2); if (n % 2) put(M.leafy, x + Math.cos(a) * 2, z + Math.sin(a) * 2, { s: R(0.8, 1.3), ry: R(0, 6) }); }
    for (const [dx, dz, s, h] of [[-5.4, -6, 2.5, 8.6], [-5.6, 6.4, 2.6, 9], [-2.4, -7.6, 1.8, 4.6], [-2.6, 8.8, 1.9, 4.4], [-8, -10, 2.8, 8], [-8.4, 11, 2.8, 8.2]]) D.put(M.rock[(h | 0) & 1], fx0 + dx, G0 - 0.4, fz0 + dz, { S: [s * 1.25, h, s * 1.15], ry: R(0, TAU) });
    for (const [dx, dz] of [[-5.2, -6], [-5.4, 6.4], [-2.4, 8.8]]) D.put(M.bush[1], fx0 + dx, G0 + (dz > 7 ? 4.4 : 8.4), fz0 + dz, { s: 1.2 });
    for (const s of [-1, 1]) put(M.totem, lx + 9, lz + s * 13.5, { ry: Math.PI / 2 - s * 0.35, s: 1.05 });
  }
  // --- Arcos sobre la pista
  for (const [s, kind] of ARCHES) {
    const i = sOf(s), y0 = T.y[i], P = (d, y, o = 0) => [T.x[i] + T.rx[i] * d + T.tx[i] * o, y, T.z[i] + T.rz[i] * d + T.tz[i] * o], e0 = EG.L[i], e1 = EG.R[i];
    const line = [P(-e0 - 5.2, G0 - 0.6), P(-e0 - 3.6, y0 + 2.6), P(-e0 - 1.6, y0 + 6.2, 0.4), P(-3.6, y0 + 8.9, 0.2), P(1.5, y0 + 9.5), P(e1 - 1.2, y0 + 8.1, -0.3), P(e1 + 2.4, y0 + 4.4), P(e1 + 4.4, y0 + 1), P(e1 + 5.4, G0 - 0.6)];
    if (kind === 'roca') {
      const m = mold((q, r) => { const J = (b) => { const a = Array.from({ length: 7 }, () => 0.8 + r() * 0.42); return (k) => b * a[k]; }; q.tube(line, [J(3.2), J(2.5), J(2.1), J(1.8), J(1.7), J(1.8), J(2.1), J(2.6), J(3.3)], 7, ['#c2421a', '#57434f', '#6a5463', '#8a7280', '#93798a', '#806a78', '#66505f', '#57434f', '#c2421a'], { flat: true }); });
      D.put(m, 0, 0, 0); for (const n of [2, 3, 5, 6]) { const p = line[n]; D.put(M.spike[0], p[0], p[1] + 0.8, p[2], { s: 0.42, ry: n }); }
      shade.blob(...[0, 2].map((k) => P(0, 0)[k]), 6, 4, 0.6);
    } else {
      const m = mold((q, r) => {
        const L2 = line.map((p, n) => [p[0] + T.tx[i] * (1.3 * Math.sin(n * 0.9)), p[1] - 0.5 + 0.5 * Math.cos(n * 1.3), p[2] + T.tz[i] * (1.3 * Math.sin(n * 0.9))]), bark = ['#5b3a28', '#7a5136', '#8f6444', '#7a5136', '#8f6444', '#7a5136', '#8f6444', '#7a5136', '#5b3a28'];
        q.tube(line, [1.5, 0.95, 0.75, 0.62, 0.55, 0.6, 0.72, 0.95, 1.5], 6, bark, { flat: true }); q.tube(L2, [0.8, 0.5, 0.42, 0.36, 0.34, 0.36, 0.42, 0.5, 0.8], 5, bark.map((c) => (c === '#8f6444' ? '#a87647' : '#8a5d3e')), { flat: true });
        for (let n = 1; n < 8; n++) { const p = line[n]; q.lump(p[0], p[1] + 0.9, p[2], 2.1, 1.05, 1.9, [['#93dc5c', '#4fb84f', '#2b7d48'], ['#b0e160', '#66bf4b', '#33834a']][n % 2], { r, w: 0.25, sides: 6 }); }
        for (let n = 0; n < 15; n++) {   // lianas con hojas y flores: cuelgan hasta unos 6 m, por encima de los karts
          const u = n / 14, dd = -e0 + u * (e0 + e1), top = y0 + 8.6 - Math.abs(dd / 8) ** 3 * 2.4, l = R(1.1, 2.5), o = R(-0.8, 0.8), a = P(dd, top, o), b = P(dd + 0.14, top, o), c = P(dd + 0.1, top - l, o), g = P(dd, top - l, o);
          q.quad(a, b, c, g, ['#3f8f47', '#3f8f47', '#6cc455', '#6cc455'], [0, 0, 1, 1]);
          for (let k = 1; k < 4; k++) { const h = top - l * k / 3.2; const hc = k === 3 && n % 3 === 0 ? '#ff7ab8' : k % 2 ? '#7ed65b' : '#4fb84f', W3 = [k * 0.3, k * 0.3, k * 0.32]; q.tri(P(dd + 0.05, h + 0.1, o), P(dd - 0.42, h - 0.22, o + 0.1), P(dd - 0.02, h - 0.2, o), hc, W3); q.tri(P(dd + 0.05, h - 0.15, o), P(dd + 0.1, h - 0.45, o), P(dd + 0.5, h - 0.42, o - 0.1), hc, W3); }
        }
      }, Math.round(s)); D.put(m, 0, 0, 0);
      shade.blob(P(0, 0)[0], P(0, 0)[2], 7, 5, 0.62); shade.blob(P(6, 0)[0], P(6, 0)[2], 5, 5, 0.62); shade.blob(P(-6, 0)[0], P(-6, 0)[2], 5, 5, 0.62);
    }
  }
  // Costillar gigante a los dos lados de la entrada al volcán
  for (let n = 0; n < 4; n++) { const i = sOf(170 + n * 7); for (const sd of [-1, 1]) { const d = sd * ((sd < 0 ? EG.L[i] : EG.R[i]) + 2.4), x = T.x[i] + T.rx[i] * d, z = T.z[i] + T.rz[i] * d; if (clear(x, z, EDGE + 1.6)) D.put(M.rib, x, G0, z, { S: [1, 1.02 - Math.abs(n - 1.5) * 0.07, 1], ry: Math.atan2(-T.rz[i] * sd, T.rx[i] * sd) }); } }
  { const i = sOf(162), x = T.x[i] + T.rx[i] * (EG.R[i] + 5.5), z = T.z[i] + T.rz[i] * (EG.R[i] + 5.5); if (clear(x, z, EDGE + 3)) put(M.skull, x, z, { s: 1.5, ry: Math.atan2(-T.rx[i], -T.rz[i]) + 0.5 }); }
  // --- Puente: pilares cruzados, postes con farol y rocas
  for (const [x, zz, y, hd] of deco.pillars) { box.push({ p: [x, (y - 0.5 + G0 - 1) / 2, zz], s: [0.7, y - 0.5 - G0 + 1, 0.7], r: [0, hd, 0], c: '#94663b' }); box.push({ p: [x, y - 0.95, zz], s: [1.1, 0.35, 1.1], r: [0, hd, 0], c: '#7d5430' }); box.push({ p: [x, G0 + 0.12, zz], s: [0.95, 0.5, 0.95], r: [0, hd, 0], c: '#5fae6a' }); }
  for (const r of T.rails) {
    const arr = r.side < 0 ? T.railL : T.railR, zr = railZone(r), c = RAIL_COL[zr][2];
    for (let m = 0; m < r.n; m++) {
      const i = (r.i0 + m) % N, d = r.side * (arr[i] + RAIL_GAP + 0.16), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
      if (!(m % 2 && m !== r.n - 1)) { box.push({ p: [x, T.y[i] + 0.42, zz], s: [0.24, 0.98, 0.24], r: [0, T.hd[i], 0], c }); if (zr !== 3) box.push({ p: [x, T.y[i] + 0.95, zz], s: [0.3, 0.12, 0.3], r: [0, T.hd[i], 0], c: zr === 1 ? '#ff8a1f' : '#ffd23f' }); }
      if (zr === 3 && m % 4 === 0) {
        box.push({ p: [x, T.y[i] + 0.86, zz], s: [0.26, 1.72, 0.26], r: [0, T.hd[i], 0], c: '#a5713f' });
        luz.push({ p: [x, T.y[i] + 1.92, zz], s: [0.27, 0.3, 0.27], c: '#ffe08a' }); farola(x, T.y[i] + 1.9, zz, 8); cone.push({ p: [x, T.y[i] + 2.3, zz], s: [0.38, 0.26, 0.38], c: '#7d5430' });
      }
    }
  }
  for (const [x, , zz] of deco.pillars) if (rnd() < 0.5) { const px = x + R(-9, 9), pz = zz + R(-9, 9); if (clear(px, pz, EDGE + 1.5)) D.put(pick(M.rock), px, G0 - 0.25, pz, { s: R(0.7, 1.5), ry: R(0, TAU) }); }
  // --- Antorchas, neumáticos, banderines
  for (const [x, y, zz] of deco.torches) { D.put(M.torch, x, G0, zz, { S: [1, (y - 0.1 - G0) / 3, 1] }); farola(x, y + 0.5, zz, 10); }
  for (const [x, zz, odd] of deco.tyres) D.put(M.tyres[odd ? 1 : 0], x, G0, zz, { ry: R(0, 6) });
  for (const pair of deco.bunting) for (const p of pair) { cyl.push({ p: [p[0], (G0 + p[1]) / 2, p[2]], s: [0.13, p[1] - G0, 0.13], c: '#fbf7ee' }); sph.push({ p: [p[0], p[1] + 0.1, p[2]], s: [0.26, 0.26, 0.26], c: '#ffd23f' }); }
  // --- El mar: veleros y boyas cerca, islotes y un faro más lejos, y dos globos
  for (let n = 0, made = 0; n < 80 && made < 10; n++) {
    const i = Math.floor(rnd() * N); if (T.zone[i] !== 0 && T.zone[i] !== 3) continue;
    const d = (rnd() < 0.5 ? -1 : 1) * R(43, 70), x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
    if (fAt(F.M[0], x, zz) > -9 || !clear(x, zz, 42.5)) continue;
    made++; D.put(M.boat, x, G0 + 0.1, zz, { ry: R(0, TAU), t: pick(PART), s: R(1, 1.35) }); D.put(M.buoy, x + R(-11, 11), G0, zz + R(-9, 9), { s: 0.9 });
  }
  for (const [x, z, n, s] of [[-60, 205, 0, 1.1], [30, 230, 1, 1.25], [88, 196, 0, 0.8], [178, 176, 1, 1], [250, 120, 0, 1.2], [-250, 150, 1, 1.1], [-268, 40, 0, 1], [-255, -60, 1, 1.15], [-190, -150, 0, 0.9], [-90, -188, 1, 1.05], [10, -200, 0, 1.2], [96, -176, 1, 0.9], [205, -150, 0, 1.1]]) D.put(M.islet[n], x, G0 - 0.5, z, { S: [s * 1.1, s, s * 1.1], ry: x });
  D.put(M.light, -218, G0, 112, {});
  for (const [x, y, z, c, s] of [[70, 34, 160, '#ff5a7a', 1], [-120, 42, 40, '#3f8cff', 1.1], [40, 40, 8, '#ffb020', 0.9]]) D.put(M.balloon, x, y, z, { t: c, s });
  // --- Gradas con tejadillo a rayas, y banderas
  for (const [s0, s1, sd] of STANDS) {
    const len = s1 - s0, mid = (s0 + s1) / 2, i = sOf(mid), hd = T.hd[i];
    for (let row = 0; row < 3; row++) {
      const p = sp(mid, sd * (EDGE + 3 + row * 1.5)), h = 0.55 + row * 0.9 - G0;
      box.push({ p: [p[0], G0 + h / 2, p[2]], s: [1.5, h, len], r: [0, hd, 0], c: row % 2 ? '#4f98ff' : '#fbf7ee' });
    }
    const front = sp(mid, sd * (EDGE + 2.1)); box.push({ p: [front[0], G0 + 1.05, front[2]], s: [0.2, 2.1, len], r: [0, hd, 0], c: '#ff3d7f' });
    for (let n = 0; n < len; n += 2) { const f = sp(s0 + n + 1, sd * (EDGE + 1.97)); box.push({ p: [f[0], G0 + 1.05, f[2]], s: [0.08, 1.1, 1.1], r: [0, hd, 0], c: n % 4 ? '#ffd23f' : '#ffffff' }); }
    const w = sp(mid, sd * (EDGE + 6.9)); box.push({ p: [w[0], G0 + 2.9, w[2]], s: [0.4, 5.8, len], r: [0, hd, 0], c: '#ff3d7f' });
    const nR = Math.round(len / 1.5), roof = mold((q) => { for (let n = 0; n < nR; n++) { const a = s0 + n / nR * len, b = s0 + (n + 1) / nR * len, H = 6.7, c = n % 2 ? '#ffffff' : '#ff4d6e', e = (s, d, y) => { const p = sp(s, sd * (EDGE + d)); return [p[0], y, p[2]]; }; q.quad(e(a, 7.4, H + 0.5), e(b, 7.4, H + 0.5), e(b, 1.7, H - 0.6), e(a, 1.7, H - 0.6), c, 0, 0, 1); const m2 = (a + b) / 2; q.tri(e(a, 1.7, H - 0.6), e(b, 1.7, H - 0.6), e(m2, 1.65, H - 1.3), c, [0, 0, 0.3]); } });
    D.put(roof, 0, 0, 0); shade.blob(w[0], w[2], 7, 0, 0.5);
    for (let n = 0; n <= 4; n++) {
      const f = sp(s0 + len * n / 4, sd * (EDGE + 1.9)); cyl.push({ p: [f[0], G0 + 3.7, f[2]], s: [0.09, 7.4, 0.09], c: '#fbf7ee' });
      const b = sp(s0 + len * n / 4, sd * (EDGE + 7.2)); cyl.push({ p: [b[0], G0 + 8.4, b[2]], s: [0.07, 3, 0.07], c: '#fbf7ee' });
      const u = T.tx[i], v = T.tz[i], fc = pick(PART), y = G0 + 9.8; D.put(mold((q) => q.quad([0, 0, 0], [0, -0.9, 0], [1.5 * u, -0.8, 1.5 * v], [1.5 * u, -0.1, 1.5 * v], '#ffffff', [0, 0, 0.9, 0.9], 1)), b[0], y, b[2], { t: fc });
    }
  }
  // --- Chiringuito de la playa, pasada la grada pequeña, y la torre de vigilancia
  {
    const i = sOf(46), p = sp(46, EDGE + 7.5), hd = T.hd[i], L = (a, b) => [p[0] + T.rx[i] * a + T.tx[i] * b, p[2] + T.rz[i] * a + T.tz[i] * b];
    box.push({ p: [p[0], G0 + 0.75, p[2]], s: [3, 1.5, 4.8], r: [0, hd, 0], c: '#e9b872' }); box.push({ p: [p[0], G0 + 1.55, p[2]], s: [3.5, 0.14, 5.3], r: [0, hd, 0], c: '#a5713f' });
    for (const a of [-1.4, 1.4]) for (const b of [-2.3, 2.3]) { const q = L(a, b); cyl.push({ p: [q[0], G0 + 2, q[1]], s: [0.11, 4, 0.11], c: '#c99558' }); }
    cone.push({ p: [p[0], G0 + 4.5, p[2]], s: [3.9, 1.9, 4.4], r: [0, hd + 0.4, 0], c: '#e6bd70' }); cone.push({ p: [p[0], G0 + 5.2, p[2]], s: [2.4, 1.5, 2.8], r: [0, hd, 0], c: '#f2d28c' });
    for (const b of [-1.6, 0, 1.6]) { const q = L(-2.5, b); cyl.push({ p: [q[0], G0 + 0.5, q[1]], s: [0.34, 1, 0.34], c: pick(PART) }); const r = L(-1.3, b); sph.push({ p: [r[0], G0 + 1.85, r[1]], s: [0.24, 0.3, 0.24], c: pick(['#ff8a2a', '#8fd65a', '#ff5a7a']) }); }
    shade.blob(p[0], p[2], 4, 3); const g = sp(66, EDGE + 9); put(M.guard, g[0], g[2], { ry: hd + 2.2 }); shade.blob(g[0], g[2], 2.4, 4);
  }
  // --- El volcán: ladera con barrancos, coladas y la boca encendida
  {
    const [vx, , vz] = deco.volcano, S = 26, rr = seedR(3);
    const vol = mold((m) => {
      const L = [[0.02, 0], [0.12, 1], [0.27, 2], [0.45, 3], [0.64, 4], [0.82, 5], [1, 6]], P = (q, u) => { const a = u / S * TAU, h = 58 * u2(L[q][0]), r = volR(L[q][0], a); return [vx + Math.cos(a) * r, G0 - 1 + h, vz + Math.sin(a) * r]; }, u2 = (f) => f;
      const J = Array.from({ length: 7 * S }, () => (rr() - 0.5) * 1.6), PJ = (q, u) => { const p = P(q, u % S), j = J[q * S + (u % S)]; return q && q < 6 ? [p[0] + j, p[1] + j * 0.8, p[2] - j] : p; };
      const C = ['#5b3a34', '#4d3540', '#443244', '#53405a', '#6a566e', '#8a7488', '#a88f9c'];
      for (let q = 0; q < 6; q++) for (let u = 0; u < S; u++) { const a = u / S * TAU, gully = Math.sin(a * 9 + 1) > 0.35; m.quad(PJ(q, u + 1), PJ(q, u), PJ(q + 1, u), PJ(q + 1, u + 1), gully ? [C[q], C[q], C[Math.max(0, q)], C[Math.max(0, q)]] : [C[q], C[q], C[q + 1], C[q + 1]]); }
      for (let u = 0; u < S; u++) { const a = PJ(6, u), b = PJ(6, u + 1), IN = (p, k, y) => [vx + (p[0] - vx) * k, p[1] - y, vz + (p[2] - vz) * k]; m.quad(b, a, IN(a, 0.72, 2.4), IN(b, 0.72, 2.4), ['#a88f9c', '#a88f9c', '#ff7a1f', '#ff7a1f']); m.tri(IN(a, 0.72, 2.4), IN(b, 0.72, 2.4), [vx, G0 + 55.5, vz], ['#ff7a1f', '#ff7a1f', '#ffe27a'], 2); }
    });
    D.put(vol, 0, 0, 0);
    // cerros y agujas al pie del volcán
    for (let n = 0; n < 16; n++) { const a = n / 16 * TAU + R(-0.1, 0.1), r0 = R(38, 47), x = vx + Math.cos(a) * r0, z = vz + Math.sin(a) * r0; if (!clear(x, z, EDGE + 5) || fAt(F.M[3], x, z) > -6) continue; D.put(n % 2 ? M.colum[n % 4 > 1 ? 1 : 0] : M.spike[n % 3], x, G0 - 0.5, z, { s: R(1.3, 2.4), ry: a }); }
  }
  // --- Arco de meta: dos torres de celosía, viga y focos
  const a0 = sp(0, -(EDGE + 0.5)), a1 = sp(0, EDGE + 0.5), hd = T.hd[0];
  for (const a of [a0, a1]) {
    for (let n = 0; n < 6; n++) box.push({ p: [a[0], G0 + (n + 0.5) * (7.2 + DROP) / 6, a[2]], s: [0.8, (7.2 + DROP) / 6, 0.8], r: [0, hd, 0], c: n % 2 ? '#ff3d7f' : '#fbf7ee' });
    box.push({ p: [a[0], G0 + 0.35, a[2]], s: [1.7, 0.9, 1.7], r: [0, hd, 0], c: '#3a3f5e' });
    sph.push({ p: [a[0], 7.95, a[2]], s: [0.55, 0.55, 0.55], c: '#ffd23f' });
  }
  box.push({ p: [(a0[0] + a1[0]) / 2, 7.12, (a0[2] + a1[2]) / 2], s: [2 * EDGE + 1.6, 0.3, 0.7], r: [0, hd, 0], c: '#3a3f5e' });
  for (let n = 0; n < 7; n++) { const u = (n + 0.5) / 7, x = a0[0] + (a1[0] - a0[0]) * u, z = a0[2] + (a1[2] - a0[2]) * u; luz.push({ p: [x, 7.5, z], s: [0.24, 0.24, 0.24], c: '#fff3a0' }); } farola((a0[0] + a1[0]) / 2, 7, (a0[2] + a1[2]) / 2, 15);
  // Donde el río de lava pasa por debajo de la calzada: un puente de piedra. A cada lado, la boca encendida por la que
  // entra y sale la lava y, en las cuatro esquinas, un poste alto de basalto con una brasa encima (se ven desde lejos)
  {
    const i = RIVER.ic, h = T.y[i], hr = T.hd[i], ax = Math.sin(hr), az = Math.cos(hr);
    for (const sd of [-1, 1]) {
      const e = (sd < 0 ? EG.L[i] : EG.R[i]) + 0.3, mx = T.x[i] + T.rx[i] * sd * e, mz = T.z[i] + T.rz[i] * sd * e;
      for (const k of [-1, 1]) {
        const px = mx + T.rx[i] * sd * 0.5 + ax * k * 5.2, pz = mz + T.rz[i] * sd * 0.5 + az * k * 5.2;
        box.push({ p: [px, G0 + 1.7 + h / 2, pz], s: [1.15, 3.4 + h, 1.15], r: [0, hr, 0], c: '#5a4656' });
        box.push({ p: [px, G0 + 3.5 + h, pz], s: [1.6, 0.35, 1.6], r: [0, hr, 0], c: '#7d6576' }); box.push({ p: [px, G0 + 3.95 + h, pz], s: [1.25, 0.6, 1.25], r: [0, hr + 0.78, 0], c: '#5a4656' });
        luz.push({ p: [px, G0 + 4.35 + h, pz], s: [0.56, 0.5, 0.56], c: '#ffb347' }); farola(px, G0 + 4.4 + h, pz, 11);
        deco.braziers.push([px, G0 + 4.7 + h, pz]);
      }
      box.push({ p: [mx, G0 + 1.28 + h, mz], s: [1.15, 0.5, 11.4], r: [0, hr, 0], c: '#6a5463' });
      for (let k = -3; k <= 3; k++) box.push({ p: [mx + ax * k * 1.5, G0 + 1.68 + h, mz + az * k * 1.5], s: [0.9, 0.42, 0.8], r: [0, hr, 0], c: k % 2 ? '#7d6576' : '#6a5463' });
      box.push({ p: [mx - T.rx[i] * sd * 0.25, G0 + (1.04 + h) / 2, mz - T.rz[i] * sd * 0.25], s: [0.3, 1.04 + h, 7.8], r: [0, hr, 0], c: '#ff8a1f' });
    }
  }
  const count = D.n; deco.trays = D.build(world, decoMat()); shade.tex.needsUpdate = true;
  // Pancarta de meta (a cuadros, con el nombre)
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128;
  const g = cv.getContext('2d');
  for (let c = 0; c < 32; c++) for (let r = 0; r < 4; r++) { g.fillStyle = (r + c) % 2 ? '#1d1b3a' : '#ffffff'; g.fillRect(c * 32, r * 32, 32, 32); }
  const gr = g.createLinearGradient(0, 16, 0, 112); gr.addColorStop(0, '#ff5a96'); gr.addColorStop(1, '#e02a68'); g.fillStyle = '#1d1b3a'; g.fillRect(180, 8, 664, 112); g.fillStyle = gr; g.fillRect(190, 18, 644, 92);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(190, 18, 644, 14);
  g.fillStyle = '#fff'; g.strokeStyle = '#1d1b3a'; g.lineWidth = 10; g.lineJoin = 'round'; g.font = '68px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText('GRAN PREMIO ANIMAL', 512, 68, 610); g.fillText('GRAN PREMIO ANIMAL', 512, 68, 610);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ban = new THREE.Mesh(new THREE.BoxGeometry(2 * EDGE + 1.6, 1.8, 0.3), noOutline(new THREE.MeshBasicMaterial({ map: tex })));
  ban.position.set((a0[0] + a1[0]) / 2, 6.1, (a0[2] + a1[2]) / 2); ban.rotation.y = hd;
  world.add(ban);
  return count;
}
// Perfil del volcán: radio a cada altura (0 al pie, 1 en la boca), con barrancos que bajan por la ladera
const volR = (f, a) => (8.5 + 38 * (1 - f) ** 1.55) * (1 + (0.07 * Math.sin(a * 9 + 1) + 0.045 * Math.sin(a * 5 + 2.3)) * (1 - f * 0.7));

// Cielo: una cúpula con las nubes pintadas (cúmulos con luz arriba y sombra abajo, un banco de nubes en el horizonte y velos altos). El dibujo da tres
// vueltas completas al horizonte, así que se ve nítido. Abajo se funde con el color de la niebla que haya en cada momento.
const UHOR = { value: new THREE.Color('#c5eaff') };
function skyTexture() {
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), rnd = seedR(41), R = (a, b) => a + rnd() * (b - a);
  const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#d6f1ff'); gr.addColorStop(0.2, '#aee0ff'); gr.addColorStop(0.5, '#6fc0f7'); gr.addColorStop(1, '#3a93e4');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const disc = (x, y, r, c) => { g.fillStyle = c; for (const o of [-W, 0, W]) { if (x + o + r < 0 || x + o - r > W) continue; g.beginPath(); g.arc(x + o, y, r, 0, 7); g.fill(); } };
  // velos altos
  for (let n = 0; n < 14; n++) { const y = R(20, 250), x = R(0, W); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(255,255,255,.13)'; for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(x + o + R(-60, 60), y + k * 5 + R(-3, 3), R(50, 130), R(2, 5), -0.06, 0, 7); g.fill(); } } }
  // Un cúmulo: bolas sobre una base casi recta, en tres pasadas (sombra, medio y luz)
  const cloud = (x, base, w, h, cols) => {
    const B = []; const n = Math.round(w / 16) + 4;
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n * 2 - 1, top = h * Math.pow(1 - Math.abs(u) ** 2.2, 0.8) * R(0.62, 1); B.push([x + u * w / 2, base - top * 0.45, Math.max(6, top * 0.55 + h * 0.08)]); if (top > h * 0.5) B.push([x + u * w / 2 + R(-8, 8), base - top * 0.85, top * R(0.28, 0.4)]); }
    g.save(); g.beginPath(); g.rect(0, 0, W, base); g.clip();
    for (const [cx, cy, r] of B) disc(cx, cy, r, cols[0]);
    for (const [cx, cy, r] of B) disc(cx - r * 0.1, cy - r * 0.16, r * 0.88, cols[1]);
    for (const [cx, cy, r] of B) disc(cx - r * 0.2, cy - r * 0.32, r * 0.66, cols[2]);
    g.restore();
    g.fillStyle = cols[0]; for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(x + o, base, w * 0.47, 5, 0, 0, 7); g.fill(); }
  };
  for (let n = 0; n < 13; n++) cloud(n / 13 * W + R(-20, 20), R(438, 462), R(90, 190), R(22, 52), ['#b9dff6', '#cfeafb', '#e2f4ff']);
  for (const [x, y, w, h] of [[120, 372, 270, 105], [420, 330, 190, 72], [610, 392, 230, 88], [880, 350, 320, 128], [300, 300, 90, 26], [730, 290, 110, 32]]) cloud(x, y, w, h, ['#a7d1f0', '#dcf0fc', '#ffffff']);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 2;
  return t;
}
function buildSky(world) {
  const RD = 400, NA = 36, EL = [-0.12, 0.0, 0.1, 0.24, 0.42, 0.66, 0.95, 1.25, 1.571], pos = [], uv = [], idx = [];
  EL.forEach((e, j) => { for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2; pos.push(Math.cos(a) * Math.cos(e) * RD, Math.sin(e) * RD, Math.sin(a) * Math.cos(e) * RD); uv.push(i / NA * 3, Math.min(0.995, Math.max(0.004, e / 0.95))); if (j && i) { const q = j * (NA + 1) + i; idx.push(q, q - 1, q - NA - 2, q, q - NA - 2, q - NA - 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const sky = new THREE.Mesh(g, paintMat('kt-cielo', { uHor: UHOR }, 'varying float vEl;', `vEl = position.y / ${RD}.;`, 'uniform vec3 uHor; varying float vEl;', 'diffuseColor.rgb = mix(uHor, diffuseColor.rgb, smoothstep(.0, .17, vEl) * .85 + smoothstep(.1, .4, vEl) * .15);', { map: skyTexture(), side: THREE.DoubleSide, fog: false, depthWrite: false }));
  sky.frustumCulled = false; sky.renderOrder = 5; sky.name = 'cielo';   // se pinta lo último: solo donde no hay nada delante
  // El sol, con su resplandor
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), gr = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,252,232,1)'); gr.addColorStop(0.2, 'rgba(255,250,222,1)'); gr.addColorStop(0.215, 'rgba(255,240,180,.55)'); gr.addColorStop(0.45, 'rgba(255,236,180,.2)'); gr.addColorStop(1, 'rgba(255,236,190,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), noOutline(new THREE.MeshBasicMaterial({ map: st, transparent: true, fog: false, depthWrite: false })));
  sun.position.set(-150, 175, 290).setLength(380); sun.lookAt(0, 0, 0); sun.renderOrder = 6; sun.name = 'sol'; sky.add(sun); sky.userData.sun = sun;
  world.add(sky);
  return sky;
}
// Ambiente según por dónde ande cada cámara: aire limpio en la playa, bruma verdosa en la selva y calima anaranjada en el volcán.
// Se cambia la niebla justo antes de dibujar cada vista: no cuesta nada y cada tramo tiene su propia profundidad.
const MOOD = [['#c5eaff', '#ffffff', 1, 1], ['#f0a27c', '#ffc9ae', 0.42, 0.86], ['#c3ecc9', '#f2fff0', 0.5, 0.84]].map(([f, s, n, r]) => ({ f: new THREE.Color(f), s: new THREE.Color(s), n, r }));
const BRASA = new THREE.Color('#5a2430');
function setMood(S, sky, cam, base) {
  const F = field(), x = cam.position.x, z = cam.position.z, wl = 1 - smo(16, 62, fAt(F.Z[1], x, z)), wj = (1 - wl) * (1 - smo(14, 56, fAt(F.Z[2], x, z))), wb = 1 - wl - wj, f = S.fog;
  const mix = (o, k) => { const [A, B, C] = MOOD; o.r = A[k].r * wb + B[k].r * wl + C[k].r * wj; o.g = A[k].g * wb + B[k].g * wl + C[k].g * wj; o.b = A[k].b * wb + B[k].b * wl + C[k].b * wj; };
  const q = ahora(); mix(f.color, 'f'); tinta2(f.color, q.hor, ahoraDia().hor); if (q.noche) f.color.lerp(BRASA, wl * 0.45 * q.noche); LZ.uHor.value.copy(f.color); S.background.copy(f.color);   // el cielo y los reflejos del agua se funden con la niebla de aquí
  f.near = base[0] * (MOOD[0].n * wb + MOOD[1].n * wl + MOOD[2].n * wj); f.far = base[1] * (MOOD[0].r * wb + MOOD[1].r * wl + MOOD[2].r * wj);
}
// Cascada de la laguna: dos cortinas de agua con hilos que caen y espuma abajo
function buildFalls(world, tN) {
  const [fx, fz] = FALLS, pos = [], uv = [], idx = [];
  for (const [w, off, dx] of [[7.4, 0, 0], [3, 3.2, 0.5]]) {
    const b = pos.length / 3, L = [[-9.5, 10.6], [-7, 10.3], [-5, 9], [-3.4, 5.6], [-2, 0.4], [1.2, 0.12], [5.5, 0.08]];
    L.forEach(([x, y], n) => { for (const s of [-1, 0, 1]) { pos.push(fx + x + dx, -DROP + y, fz + off + s * w / 2 * (1 + n * 0.07 + (n > 4 ? (n - 4) * 0.5 : 0))); uv.push((s + 1) / 2, n < 5 ? n : 4 + (n - 4) * 0.5); } if (n) for (const q of [0, 1]) { const a = b + (n - 1) * 3 + q; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, paintMat('kt-cascada', { tN: { value: tN } }, 'varying vec2 vF;', 'vF = uv;', 'uniform sampler2D tN; varying vec2 vF;', `
  float e = abs(vF.x - .5) * 2., n = texture2D(tN, vec2(vF.x * .55, vF.y * .1 - uT * .34)).r, q = texture2D(tN, vec2(vF.x * 1.3, vF.y * .22 - uT * .5)).a, pie = smoothstep(3.6, 4.3, vF.y);
  if (e + (q - .5) * .5 > .95 || pie * smoothstep(4.2, 5., vF.y + (q - .5) * 1.6) > .5) discard;
  vec3 c = mix(${gl3('#5fd2ea')}, ${gl3('#a8f0f4')}, smoothstep(.44, .5, n)); c = mix(c, vec3(1.), max(smoothstep(.57, .62, q + (n - .5) * .3), pie * smoothstep(.35, .45, q)));
  diffuseColor.rgb = c;`, { side: THREE.DoubleSide }));
  m.name = 'cascada'; world.add(m);
  return m;
}
// Rayos de sol entre los árboles de la selva: cortinas de luz muy suaves, inclinadas hacia el sol
function buildShafts(world) {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const c = cv.getContext('2d'), im = c.createImageData(32, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) { const u = Math.sin(x / 31 * Math.PI) ** 1.5, v = Math.min(1, y / 26) * (1 - (y / 127) ** 1.6), o = (y * 32 + x) * 4; im.data[o] = 255; im.data[o + 1] = 246; im.data[o + 2] = 190; im.data[o + 3] = 255 * u * v; }
  c.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const rnd = seedR(19), L = [];
  for (let i = 4; i < T.N; i += 5) { if (T.zone[i] !== 2 || T.zone[(i + 12) % T.N] !== 2) continue; const d = (rnd() < 0.5 ? -1 : 1) * (4 + rnd() * 11); L.push([T.x[i] + T.rx[i] * d, T.z[i] + T.rz[i] * d, 1.4 + rnd() * 2.6, T.hd[i] + 1.57 + (rnd() - 0.5)]); }
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), noOutline(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), L.length), o = new THREE.Object3D();
  const up = new THREE.Vector3(-0.32, 1, 0.55).normalize(), sx = new THREE.Vector3(), zz = new THREE.Vector3(), mt = new THREE.Matrix4();
  L.forEach(([x, z, w, a], n) => { sx.set(Math.cos(a), 0, -Math.sin(a)); sx.addScaledVector(up, -sx.dot(up)).normalize(); zz.crossVectors(sx, up); mt.makeBasis(sx.clone().multiplyScalar(w), up.clone().multiplyScalar(13), zz).setPosition(x + up.x * 5.6, -DROP + 5.6, z + up.z * 5.6); m.setMatrixAt(n, mt); });
  m.name = 'rayos'; m.computeBoundingSphere(); world.add(m);
  return m;
}

// La corriente de lava: una cinta con vetas claras que corren cauce abajo, y otras tres por las coladas de la ladera
// del volcán (la del centro llega hasta el río). Todo en una pieza: una llamada de dibujo.
function buildRiver(world) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, '#d94f0c'); gr.addColorStop(0.22, '#ff9a1f'); gr.addColorStop(0.5, '#ffc53d'); gr.addColorStop(0.78, '#ff9a1f'); gr.addColorStop(1, '#d94f0c');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  const rnd = (() => { let s = 31; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  for (let n = 0; n < 26; n++) {
    const x = 7 + rnd() * 50, y = rnd() * 128, h = 14 + rnd() * 30, w = 2 + rnd() * 3.5;
    g.fillStyle = n % 5 === 0 ? 'rgba(120,30,8,.55)' : n % 2 ? 'rgba(255,243,176,.9)' : 'rgba(255,226,122,.8)';
    for (const oy of [-128, 0, 128]) { g.beginPath(); g.ellipse(x, y + oy, w, h / 2, 0, 0, 7); g.fill(); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapT = THREE.RepeatWrapping;
  const pos = [], uv = [], idx = [];
  // Una cinta a lo largo de una línea de puntos [x, y, z]; se abre en horizontal a los dos lados
  const strip = (line, w, v0) => {
    const base = pos.length / 3; let len = 0;
    for (let n = 0; n < line.length; n++) {
      const a = line[Math.max(0, n - 1)], b = line[Math.min(line.length - 1, n + 1)], p = line[n];
      if (n) len += Math.hypot(p[0] - line[n - 1][0], p[1] - line[n - 1][1], p[2] - line[n - 1][2]);
      let tx = b[0] - a[0], tz = b[2] - a[2]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      pos.push(p[0] - tz * w / 2, p[1], p[2] + tx * w / 2, p[0] + tz * w / 2, p[1], p[2] - tx * w / 2);
      uv.push(0, v0 + len / 9, 1, v0 + len / 9);
      if (n) { const i = base + n * 2; idx.push(i - 2, i - 1, i, i, i - 1, i + 1); }
    }
  };
  strip(RIVER.pts.map((p) => [p[0], -DROP + 0.07, p[1]]), RIVER.W, 0);
  const [vx, vz] = RIVER.V;
  for (const a of [2.5, 3.3, 4.1, 0.6, 5.4]) {
    const dx = Math.cos(a), dz = Math.sin(a), line = [], end = a === RIVER.A ? 0 : 0.12;
    for (let k = 0; k <= 10; k++) { const f = 1 - (1 - end) * k / 10, w = Math.sin(k * 1.3 + a) * (k < 10 ? 0.7 : 0), r = volR(f, a) + 0.7 + Math.sin(f * 3.14) * 0.5; line.push([vx + dx * r - dz * w, -DROP - 0.6 + 58 * f + 0.4, vz + dz * r + dx * w]); }
    strip(line, 2.6, a);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, luce(noOutline(new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), 0.75));
  m.name = 'rio';
  world.add(m);
  return m;
}

// Público de las gradas: un muñeco de animal muy sencillo, repetido y teñido de un color distinto cada uno
function buildCrowd(world, deco) {
  const body = new THREE.SphereGeometry(1, 6, 4), cone = new THREE.ConeGeometry(1, 1, 3, 1, true), eye = new THREE.OctahedronGeometry(1, 0);
  const geo = mergeVC([
    [body, M4(0, 0.5, 0, 0.36, 0.5, 0.3), '#ffffff'], [body, M4(0, 1.2, 0, 0.33, 0.3, 0.31), '#ffffff'],
    [cone, M4(-0.2, 1.54, 0, 0.1, 0.26, 0.1), '#cfcfcf'], [cone, M4(0.2, 1.54, 0, 0.1, 0.26, 0.1), '#cfcfcf'],
    [cone, M4(-0.44, 1.05, 0, 0.09, 0.6, 0.09, 0, 0, 0.55), '#e6e6e6'], [cone, M4(0.44, 1.05, 0, 0.09, 0.6, 0.09, 0, 0, -0.55), '#e6e6e6'],
    [eye, M4(-0.12, 1.26, 0.27, 0.055), '#22203a'], [eye, M4(0.12, 1.26, 0.27, 0.055), '#22203a'],
  ]);
  body.dispose(); cone.dispose(); eye.dispose();
  const n = deco.crowd.length, m = new THREE.InstancedMesh(geo, noOutline(new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true })), n), o = new THREE.Object3D();
  deco.crowd.forEach(([x, y, z, ry, c, , k], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, _c.set(c)); });
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.computeBoundingSphere();
  m.name = 'publico';
  world.add(m);
  return m;
}

// Gaviotas: dos alas en uve que, al invertirse, aletean
function buildGulls(world) {
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.3, 1.25, 0.42, -0.12, 0, 0, 0.28, 0.62, 0.2, 0.1, 1.25, 0.42, -0.12], 3));
  const body = new THREE.OctahedronGeometry(1, 0);
  const geo = mergeVC([[tri, null, (x) => (x > 0.9 ? '#3a3f55' : '#ffffff')], [tri, M4(0, 0, 0, 1, 1, 1, 0, 0, 0), '#ffffff'], [body, M4(0, 0, 0, 0.16, 0.14, 0.42), '#f4f1ea']]);
  // la otra ala, reflejada a mano (una escala negativa daría la vuelta a las caras)
  const P = geo.attributes.position, half = 6;
  for (let i = half; i < half * 2; i++) P.setX(i, -P.getX(i));
  const C = geo.attributes.color; for (let i = half; i < half * 2; i++) { const dark = Math.abs(P.getX(i)) > 0.9; _c.set(dark ? '#3a3f55' : '#ffffff'); C.setXYZ(i, _c.r, _c.g, _c.b); }
  tri.dispose(); body.dispose();
  const m = new THREE.InstancedMesh(geo, noOutline(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })), 3);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.boundingSphere = new THREE.Sphere(new THREE.Vector3(T.x[0], 19, T.z[0]), 92);   // dan vueltas sobre la playa de la salida
  m.name = 'gaviotas';
  world.add(m);
  return m;
}

// ======================================================================
// Efectos: todo se crea al cargar y se reutiliza (a mitad de carrera no nace ni una pieza)
// ======================================================================
const _c = new THREE.Color(), _c2 = new THREE.Color(), _v = new THREE.Vector3(), _n3 = new THREE.Matrix3();
// Une varias piezas en una sola geometría con color por vértice: [geometría, matriz o null, color o función (x, y, z) → color]
function mergeVC(parts) {
  const pos = [], nor = [], col = [];
  for (const [g0, m, c] of parts) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal;
    if (m) _n3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i);
      _c.set(typeof c === 'function' ? c(_v.x, _v.y, _v.z) : c);
      if (m) _v.applyMatrix4(m);
      pos.push(_v.x, _v.y, _v.z); col.push(_c.r, _c.g, _c.b);
      if (N) { _v.fromBufferAttribute(N, i); if (m) _v.applyMatrix3(_n3).normalize(); nor.push(_v.x, _v.y, _v.z); } else nor.push(0, 1, 0);
    }
    if (g !== g0) g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const M4 = (px, py, pz, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const grad = (a, b, f) => { const A = new THREE.Color(a), B = new THREE.Color(b); return (x, y, z) => _c2.copy(A).lerp(B, clamp(f(x, y, z), 0, 1)); };
// Llama de los dos escapes en una pieza: clara al nacer (z = 0) y más oscura en la punta (z = -1)
function flameGeo(core, tip) {
  const cone = new THREE.ConeGeometry(1, 1, 7, 2, true);
  cone.rotateX(-Math.PI / 2); cone.translate(0, 0, -0.5);
  const g = mergeVC([-0.3, 0.3].map((x) => [cone, M4(x, 0, 0, 0.2, 0.2, 1), grad(core, tip, (px, py, pz) => -pz * 1.15)]));
  cone.dispose();
  return g;
}
function starGeo() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.46 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false });
  g.translate(0, 0, -0.17);
  return g;
}
// Charco de miel: una mancha brillante de borde irregular con un tarro volcado encima, que se ve venir de lejos
function mielGeo() {
  const N = 26, R = [0, 0.5, 0.86, 1], Y = [0.12, 0.13, 0.1, 0.015], P = [], I = [], rad = (a) => 1.02 + 0.13 * Math.sin(a * 3 + 0.6) + 0.09 * Math.sin(a * 5 + 2);
  for (let j = 0; j < 4; j++) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = R[j] * rad(a); P.push(Math.cos(a) * r, Y[j], Math.sin(a) * r); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + (i + 1) % N; I.push(p, q, p + N, q, q + N, p + N); }
  const ch = new THREE.BufferGeometry(); ch.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ch.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); ch.setIndex(I); ch.computeVertexNormals();
  const cu = new THREE.SphereGeometry(1, 16, 10), ci = new THREE.CylinderGeometry(1, 1, 1, 16), to = new THREE.TorusGeometry(1, 0.2, 7, 18), T = -1.2;   // T: lo tumbado que está el tarro
  const en = (x, y, z, sx, sy, sz) => M4(x, y, z, sx, sy, sz, 0, 0, T);
  const out = mergeVC([
    [ch, null, grad('#ff9d0a', '#ffc72e', (x, y, z) => 1.2 - Math.hypot(x, z))],
    [cu, M4(-0.42, 0.13, 0.34, 0.2, 0.03, 0.1), '#fff3b8'], [cu, M4(0.5, 0.12, -0.44, 0.12, 0.025, 0.07), '#fff3b8'], [cu, M4(-0.6, 0.12, -0.3, 0.1, 0.05, 0.1), '#ffd95a'],
    [cu, en(-0.2, 0.42, 0, 0.4, 0.42, 0.4), '#d9743a'], [ci, en(0.12, 0.54, 0, 0.3, 0.16, 0.3), '#c4622c'], [to, M4(0.2, 0.57, 0, 0.31, 0.31, 0.34, 0, Math.PI / 2, 0), '#fff0c8'],
    [ci, en(-0.2, 0.42, 0, 0.415, 0.16, 0.415), '#fff0c8'], [cu, M4(0.3, 0.44, 0, 0.26, 0.3, 0.24), '#ffb81c'], [cu, M4(0.42, 0.2, 0.02, 0.28, 0.16, 0.26), '#ffb81c'],
  ]);
  for (const g of [ch, cu, ci, to]) g.dispose();
  return out;
}
// Cesta de fruta: lo que se coge en la pista para llevarse un objeto
function cestaGeo() {
  const cu = new THREE.SphereGeometry(1, 14, 9), ci = new THREE.CylinderGeometry(0.72, 0.5, 0.62, 18, 4), to = new THREE.TorusGeometry(1, 0.13, 7, 22), as = new THREE.TorusGeometry(0.62, 0.075, 7, 18, Math.PI), co = new THREE.ConeGeometry(1, 1, 6);
  const mimbre = (x, y, z) => ((Math.floor((Math.atan2(z, x) + 7) * 2.87) + Math.floor((y + 1) * 6.4)) % 2 ? '#c98a3f' : '#e8b468');
  const L = [[ci, M4(0, -0.34, 0), mimbre], [to, M4(0, -0.03, 0, 0.74, 0.74, 0.8, Math.PI / 2, 0, 0), '#a5642a'], [to, M4(0, -0.64, 0, 0.5, 0.5, 0.6, Math.PI / 2, 0, 0), '#a5642a'], [as, M4(0, -0.02, 0, 1.08, 1.25, 1.1), '#a5642a'],
    [cu, M4(-0.33, 0.14, 0.26, 0.29, 0.28, 0.29), '#ff8a1f'], [cu, M4(0.32, 0.16, 0.24, 0.28, 0.27, 0.28), '#ff4056'], [cu, M4(0.02, 0.12, -0.36, 0.3, 0.29, 0.3), '#8fd63a'], [cu, M4(0, 0.36, 0.02, 0.27, 0.32, 0.27), '#ffc928'],
    [cu, M4(-0.42, 0.16, -0.2, 0.2, 0.2, 0.2), '#9b4dff'], [cu, M4(0.42, 0.15, -0.18, 0.2, 0.2, 0.2), '#7a4a2a']];
  for (let i = 0; i < 6; i++) L.push([co, M4(Math.cos(i * 1.05) * 0.08, 0.76, Math.sin(i * 1.05) * 0.08, 0.08, 0.4, 0.05, Math.sin(i * 1.05) * 0.5, 0, -Math.cos(i * 1.05) * 0.5), '#2fae5a']);
  const out = mergeVC(L); for (const g of [cu, ci, to, as, co]) g.dispose();
  return out;
}
// Burbuja con brillo: borde más marcado, un reflejo arriba y una franja de luz que sube
const TIME = { value: 0 };
function bubbleMat(hex, base, rim) {
  return noOutline(new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(hex) }, uT: TIME, uA: { value: base }, uR: { value: rim } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vY; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uC; uniform float uT; uniform float uA; uniform float uR; varying vec3 vN; varying vec3 vV; varying float vY;
void main(){ vec3 n = normalize(vN); float f = 1.0 - abs(dot(n, normalize(vV))); float rim = f * f * f;
 float band = smoothstep(0.9, 1.0, sin(vY * 4.0 - uT * 3.5)) * 0.2;
 float spot = smoothstep(0.9, 0.975, dot(n, normalize(vec3(-0.5, 0.68, 0.54))));
 vec3 c = mix(uC, vec3(1.0), clamp(rim * 0.55 + spot + band, 0.0, 1.0));
 gl_FragColor = vec4(c, clamp(uA + rim * uR + band + spot * 0.8, 0.0, 1.0));
 #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false,
  }));
}

// Chispas, humo y polvo (una pieza), aros de luz en el suelo (otra) y confeti, hojas y astillas (otra).
// Las tres son instanciadas y solo dibujan lo que está vivo: sin nada en marcha no cuestan ni una llamada.
function makeFx(world) {
  const sparkGeo = new THREE.IcosahedronGeometry(1, 1);
  const NP = 280, PS = 20, NR = 22, RS = 11, NC = 180, CS = 22;
  const mk = (geo, mat, n) => {
    const m = new THREE.InstancedMesh(geo, noOutline(mat), n);
    m.frustumCulled = false; m.setColorAt(0, _c.set('#ffffff')); m.count = 0;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.name = 'fx';
    world.add(m);
    return m;
  };
  const pm = mk(sparkGeo, luce(new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0.25), NP), pd = new Float32Array(NP * PS);
  const ringG = new THREE.RingGeometry(0.74, 1, 26); ringG.rotateX(-Math.PI / 2);
  const rm = mk(ringG, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), NR), rd = new Float32Array(NR * RS);
  const cm = mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), NC), cd = new Float32Array(NC * CS);
  const O = new THREE.Object3D();
  let pn = 0, rn = 0, cn = 0, pOver = 0, cOver = 0;
  const fx = {
    k: 1,      // cuánto se emite (baja con la calidad)
    amb: 1,    // lo que es puro adorno (humo, polvo, ascuas…): con la calidad mínima no sale
    // Una partícula: posición, velocidad, vida, tamaño al nacer y al final, gravedad, freno, color al nacer y al final,
    // estirada (0 = redonda; >0 = raya en el sentido en que se mueve) y suelo en el que rebota
    emit(x, y, z, vx, vy, vz, life, s0, s1, grav, drag, c1, c2 = c1, len = 0, floor = -1e9) {
      let i = pn;
      if (i >= NP) i = (pOver = (pOver + 7) % NP); else pn++;
      const o = i * PS;
      pd[o] = x; pd[o + 1] = y; pd[o + 2] = z; pd[o + 3] = vx; pd[o + 4] = vy; pd[o + 5] = vz; pd[o + 6] = 0; pd[o + 7] = life;
      pd[o + 8] = s0; pd[o + 9] = s1; pd[o + 10] = grav; pd[o + 11] = drag;
      _c.set(c1); pd[o + 12] = _c.r; pd[o + 13] = _c.g; pd[o + 14] = _c.b;
      if (c2 !== c1) _c.set(c2);
      pd[o + 15] = _c.r; pd[o + 16] = _c.g; pd[o + 17] = _c.b; pd[o + 18] = len; pd[o + 19] = floor;
    },
    // Estallido redondo (como el de antes): n bolitas hacia fuera y hacia arriba
    puff(x, y, z, hex, n = 6, v = 3, up = 3, life = 0.5, size = 0.14, grav = 9) {
      n = Math.max(1, Math.round(n * fx.k));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, sp = v * (0.4 + Math.random() * 0.6), s = size * (0.7 + Math.random() * 0.6);
        fx.emit(x, y, z, Math.cos(a) * sp, up * (0.4 + Math.random() * 0.8), Math.sin(a) * sp, life * (0.6 + Math.random() * 0.6), s, s * 0.4, grav, 0, hex);
      }
    },
    // Chispas alargadas en abanico
    sparks(x, y, z, c1, c2, n = 8, v = 6, up = 4, life = 0.4, size = 0.07, floor = -1e9) {
      n = Math.max(1, Math.round(n * fx.k));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28, sp = v * (0.35 + Math.random() * 0.65);
        fx.emit(x, y, z, Math.cos(a) * sp, up * (0.3 + Math.random() * 0.9), Math.sin(a) * sp, life * (0.6 + Math.random() * 0.7), size * 1.15, size * 0.3, 13, 0.4, c1, c2, 6.5, floor);
      }
    },
    // Aro de luz que se abre en el suelo
    ring(x, y, z, r0, r1, life, hex, delay = 0) {
      if (rn >= NR) return;
      const o = rn++ * RS;
      _c.set(hex);
      rd[o] = x; rd[o + 1] = y; rd[o + 2] = z; rd[o + 3] = -delay; rd[o + 4] = life; rd[o + 5] = r0; rd[o + 6] = r1; rd[o + 7] = _c.r; rd[o + 8] = _c.g; rd[o + 9] = _c.b;
    },
    // Papelitos (o astillas, u hojas): n piezas planas que saltan, giran y caen
    conf(x, y, z, cols, n = 20, v = 4, up = 6, life = 2, size = 0.16, grav = 9, floor = -1e9, spread = 0.3) {
      n = Math.max(1, Math.round(n * fx.k));
      for (let j = 0; j < n; j++) {
        let i = cn;
        if (i >= NC) i = (cOver = (cOver + 5) % NC); else cn++;
        const o = i * CS, a = Math.random() * 6.28, sp = v * (0.25 + Math.random() * 0.75), s = size * (0.7 + Math.random() * 0.6);
        cd[o] = x + (Math.random() - 0.5) * spread; cd[o + 1] = y + (Math.random() - 0.5) * spread; cd[o + 2] = z + (Math.random() - 0.5) * spread;
        cd[o + 3] = Math.cos(a) * sp; cd[o + 4] = up * (0.35 + Math.random() * 0.75); cd[o + 5] = Math.sin(a) * sp;
        cd[o + 6] = Math.random() * 6; cd[o + 7] = Math.random() * 6; cd[o + 8] = Math.random() * 6;
        cd[o + 9] = (Math.random() - 0.5) * 16; cd[o + 10] = (Math.random() - 0.5) * 16; cd[o + 11] = (Math.random() - 0.5) * 16;
        cd[o + 12] = 0; cd[o + 13] = life * (0.7 + Math.random() * 0.5); cd[o + 14] = s; cd[o + 15] = s * (0.6 + Math.random() * 0.7); cd[o + 16] = s * 0.18;
        _c.set(cols[(Math.random() * cols.length) | 0]); cd[o + 17] = _c.r; cd[o + 18] = _c.g; cd[o + 19] = _c.b; cd[o + 20] = floor; cd[o + 21] = grav;
      }
    },
    step(dt) {
      const A = pm.instanceMatrix.array, C = pm.instanceColor.array, had = pm.count + rm.count + cm.count;
      for (let i = 0; i < pn;) {
        const o = i * PS, t = (pd[o + 6] += dt), life = pd[o + 7];
        if (t >= life) { pn--; if (i !== pn) pd.copyWithin(o, pn * PS, pn * PS + PS); continue; }
        const dr = Math.max(0, 1 - pd[o + 11] * dt);
        let vx = pd[o + 3] * dr, vy = (pd[o + 4] - pd[o + 10] * dt) * dr, vz = pd[o + 5] * dr;
        const x = (pd[o] += vx * dt), z = (pd[o + 2] += vz * dt);
        let y = pd[o + 1] + vy * dt;
        if (y < pd[o + 19]) { y = pd[o + 19]; vy = -vy * 0.45; vx *= 0.7; vz *= 0.7; }
        pd[o + 1] = y; pd[o + 3] = vx; pd[o + 4] = vy; pd[o + 5] = vz;
        const f = t / life, m = i * 16, len = pd[o + 18];
        let s = pd[o + 8] + (pd[o + 9] - pd[o + 8]) * f;
        if (f > 0.7) s *= (1 - f) / 0.3;
        if (len > 0) {
          const sp = Math.hypot(vx, vy, vz) || 1, dx = vx / sp, dy = vy / sp, dz = vz / sp;
          let ux = -dz, uz = dx; const ul = Math.hypot(ux, uz);
          if (ul < 1e-3) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
          const L = s * len;
          A[m] = ux * s; A[m + 1] = 0; A[m + 2] = uz * s; A[m + 4] = dx * L; A[m + 5] = dy * L; A[m + 6] = dz * L;
          A[m + 8] = -uz * dy * s; A[m + 9] = (uz * dx - ux * dz) * s; A[m + 10] = ux * dy * s;
        } else { A[m] = s; A[m + 1] = 0; A[m + 2] = 0; A[m + 4] = 0; A[m + 5] = s; A[m + 6] = 0; A[m + 8] = 0; A[m + 9] = 0; A[m + 10] = s; }
        A[m + 3] = 0; A[m + 7] = 0; A[m + 11] = 0; A[m + 12] = x; A[m + 13] = y; A[m + 14] = z; A[m + 15] = 1;
        const c = i * 3;
        C[c] = pd[o + 12] + (pd[o + 15] - pd[o + 12]) * f; C[c + 1] = pd[o + 13] + (pd[o + 16] - pd[o + 13]) * f; C[c + 2] = pd[o + 14] + (pd[o + 17] - pd[o + 14]) * f;
        i++;
      }
      const RA = rm.instanceMatrix.array, RC = rm.instanceColor.array;
      for (let i = 0; i < rn;) {
        const o = i * RS, t = (rd[o + 3] += dt), life = rd[o + 4];
        if (t >= life) { rn--; if (i !== rn) rd.copyWithin(o, rn * RS, rn * RS + RS); continue; }
        const f = Math.max(0, t / life), e = 1 - (1 - f) * (1 - f), R = t < 0 ? 0.0001 : rd[o + 5] + (rd[o + 6] - rd[o + 5]) * e, m = i * 16, a = (1 - f) * (1 - f);
        RA[m] = R; RA[m + 1] = 0; RA[m + 2] = 0; RA[m + 3] = 0; RA[m + 4] = 0; RA[m + 5] = 1; RA[m + 6] = 0; RA[m + 7] = 0; RA[m + 8] = 0; RA[m + 9] = 0; RA[m + 10] = R; RA[m + 11] = 0;
        RA[m + 12] = rd[o]; RA[m + 13] = rd[o + 1]; RA[m + 14] = rd[o + 2]; RA[m + 15] = 1;
        RC[i * 3] = rd[o + 7] * a; RC[i * 3 + 1] = rd[o + 8] * a; RC[i * 3 + 2] = rd[o + 9] * a;
        i++;
      }
      const CC = cm.instanceColor.array;
      for (let i = 0; i < cn;) {
        const o = i * CS, t = (cd[o + 12] += dt), life = cd[o + 13];
        if (t >= life) { cn--; if (i !== cn) cd.copyWithin(o, cn * CS, cn * CS + CS); continue; }
        const dr = Math.max(0, 1 - 1.3 * dt);
        cd[o + 3] *= dr; cd[o + 5] *= dr; cd[o + 4] = (cd[o + 4] - cd[o + 21] * dt) * Math.max(0, 1 - 2.2 * dt);
        cd[o] += cd[o + 3] * dt; cd[o + 1] += cd[o + 4] * dt; cd[o + 2] += cd[o + 5] * dt;
        let spin = 1;
        if (cd[o + 1] < cd[o + 20]) { cd[o + 1] = cd[o + 20]; cd[o + 4] = Math.abs(cd[o + 4]) * 0.3; cd[o + 3] *= 0.6; cd[o + 5] *= 0.6; if (cd[o + 4] < 0.4) spin = 0; }
        if (spin) { cd[o + 6] += cd[o + 9] * dt; cd[o + 7] += cd[o + 10] * dt; cd[o + 8] += cd[o + 11] * dt; }
        const f = t / life, sh = f > 0.82 ? (1 - f) / 0.18 : 1;
        O.position.set(cd[o], cd[o + 1], cd[o + 2]); O.rotation.set(cd[o + 6], cd[o + 7], cd[o + 8]); O.scale.set(cd[o + 14] * sh, cd[o + 15] * sh, cd[o + 16]);
        O.updateMatrix(); O.matrix.toArray(cm.instanceMatrix.array, i * 16);
        CC[i * 3] = cd[o + 17]; CC[i * 3 + 1] = cd[o + 18]; CC[i * 3 + 2] = cd[o + 19];
        i++;
      }
      pm.count = pn; rm.count = rn; cm.count = cn;
      if (had + pn + rn + cn > 0) {
        pm.instanceMatrix.needsUpdate = pm.instanceColor.needsUpdate = true; rm.instanceMatrix.needsUpdate = rm.instanceColor.needsUpdate = true;
        cm.instanceMatrix.needsUpdate = cm.instanceColor.needsUpdate = true;
      }
    },
    live: () => [pn, rn, cn],
  };
  return fx;
}

// ======================================================================
// Karts y objetos
// ======================================================================
// ---------- Ruedas ----------
// Dos ruedas (las de un eje) en una pieza: neumático con tacos y flancos, llanta con cinco radios y tuerca de color. Para que se note
// el giro no son simétricas: un radio y una franja del dibujo van en otro color y el flanco lleva una marca clara.
// Cada punto guarda, además de su color, el color medio de su anillo (cm) y cuánto se le notan las estelas (st: fuerza y cuántas por vuelta).
// Colores de la carga del derrape por segundos: [chispa, brasa]
const DRIFT_COL = [['#d9d2e6', '#8f86a8'], ['#c9ffb4', '#2fc94a'], ['#fff7a8', '#ffce14'], ['#ffffff', '#fff1cf']];   // derrape: sin turbo, verde, amarillo y blanco
const WHEEL_R = 0.34, WHEEL_X = 0.82;   // radio y separación al centro del eje de delante; el de atrás es la misma pieza, más grande
const REAR = [1.12, 1.18];              // cuánto más anchas y más altas son las de atrás
function wheelsGeo(col, hi) {
  const SEG = hi ? 20 : 14, TY = '#262840', TY2 = '#3d4060', ME = '#eef1fa', DK = '#30324c', n0 = hi ? 4 : 2;
  const spoke = (j) => (j % n0 < n0 / 2 ? (j < n0 ? col : ME) : DK), tread = (o) => (j) => (j === 0 ? '#c9cde6' : (j + o) % 2 ? TY : TY2), mark = (j) => (j < SEG * 0.15 ? '#ffffff' : j === SEG >> 1 ? '#ffd23f' : TY);
  // Perfil, de la cara de dentro a la de fuera: [hacia fuera, radio, color de la banda que empieza aquí, fuerza de las estelas, cuántas]
  const P = hi ? [
    [-0.15, 0, '#1c1d30', 0, 1], [-0.15, 0.29, TY, 0.05, 2], [-0.115, 0.333, tread(0), 0.2, 5], [0, 0.34, tread(1), 0.2, 5], [0.115, 0.333, TY2, 0.1, 5], [0.148, 0.3, mark, 0.3, 2], [0.152, 0.222, ME, 0.08, 2],
    [0.165, 0.206, ME, 0.08, 2], [0.12, 0.178, spoke, 0.42, 2], [0.13, 0.072, '#8d93b0', 0, 2], [0.172, 0.058, '#ffd23f', 0, 2], [0.186, 0],
  ] : [
    [-0.15, 0, '#1c1d30', 0, 1], [-0.15, 0.3, tread(0), 0.2, 5], [0, 0.34, tread(1), 0.2, 5], [0.148, 0.3, mark, 0.3, 2], [0.155, 0.212, spoke, 0.42, 2], [0.15, 0.066, '#ffd23f', 0, 2], [0.18, 0],
  ];
  const B = P.length - 1, nb = [];
  for (let b = 0; b < B; b++) { const o = P[b + 1][0] - P[b][0], q = P[b + 1][1] - P[b][1], l = Math.hypot(o, q); nb.push([-q / l, o / l]); }
  const nv = P.map((_, k) => { const a = nb[Math.max(0, k - 1)], b = nb[Math.min(B - 1, k)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
  // Relieve de la versión detallada: tacos en la banda de rodadura y radios que sobresalen
  const at = (k, j) => {
    let [o, q] = P[k];
    if (hi && k === 3 && j % 2) q *= 0.965; else if (hi && (k === 2 || k === 4) && !(j % 2)) q *= 0.975;
    if (hi && (k === 8 || k === 9)) o += [0, 0.012, 0, -0.045][j % 4];
    return [o, q];
  };
  const pos = [], nor = [], c1 = [], c2 = [], st = [], A = new THREE.Color(), M = new THREE.Color();
  for (const sx of [-1, 1]) for (let b = 0; b < B; b++) {
    const f = P[b][2], cs = [];
    M.setRGB(0, 0, 0);
    for (let j = 0; j < SEG; j++) { A.set(typeof f === 'function' ? f(j) : f); cs.push([A.r, A.g, A.b]); M.r += A.r / SEG; M.g += A.g / SEG; M.b += A.b / SEG; }
    if (f === mark) M.set('#383b5a');   // el flanco borroso sigue siendo de goma: la marca apenas lo aclara
    for (let j = 0; j < SEG; j++) {
      const V = (k, jj) => { const [o, q] = at(k, jj % SEG), a = jj / SEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), n = nv[k]; return [sx * (WHEEL_X + o), q * ca, q * sa, sx * n[0], n[1] * ca, n[1] * sa]; };
      const a = V(b, j), d = V(b, j + 1), e = V(b + 1, j), g = V(b + 1, j + 1);
      const tris = P[b][1] === 0 ? [[a, e, g]] : P[b + 1][1] === 0 ? [[a, e, d]] : [[a, e, d], [d, e, g]];
      for (const t of tris) for (const v of sx < 0 ? t : [t[0], t[2], t[1]]) { pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); c1.push(...cs[j]); c2.push(M.r, M.g, M.b); st.push(P[b][3], P[b][4]); }
    }
  }
  const geo = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  geo.setAttribute('position', F(pos, 3)); geo.setAttribute('normal', F(nor, 3)); geo.setAttribute('color', F(c1, 3)); geo.setAttribute('cm', F(c2, 3)); geo.setAttribute('st', F(st, 2));
  return geo;
}
// A toda velocidad una rueda da más de media vuelta entre dos dibujos y, tal cual, parecería parada o que va hacia atrás.
// Por eso, a partir de cierto giro, el dibujo se funde con el color medio de cada anillo (uB) y encima corren unas estelas (uA)
// en el sentido de la marcha, al paso más rápido que el ojo puede seguir. Todo en el mismo material: ni una llamada de dibujo más.
function wheelMat() {
  const m = toon('#ffffff', { fresh: true, vc: true }), u = { uB: { value: 0 }, uA: { value: 0 } };
  m.onBeforeCompile = (s) => {
    enciende(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cm; attribute vec2 st; varying vec3 vCm; varying vec2 vSt; varying vec2 vYZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCm = cm; vSt = st; vYZ = position.yz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uB; uniform float uA; varying vec3 vCm; varying vec2 vSt; varying vec2 vYZ;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (uB > 0.0) {
        float wq = max(0.0, cos((atan(vYZ.y, vYZ.x) + uA) * vSt.y)); wq *= wq * wq;
        diffuseColor.rgb = mix(diffuseColor.rgb, vCm + (vec3(1.0) - vCm) * wq * vSt.x, uB);
      }`);
  };
  m.customProgramCacheKey = () => 'rueda-kart' + CAL.agua;
  m.userData.u = u;
  return m;
}

function buildKart(p, col, sh, detail) {
  const g = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group();
  g.name = 'kart';
  g.add(tilt); tilt.add(body);
  const C = toon(col), D = toon('#2b2d42'), W = toon('#f4f1ea'), M = toon('#9aa0b8');
  body.add(mesh(G.box, C, [0, 0.38, 0.05], [1.2, 0.3, 2.05]));
  body.add(mesh(sh.ball, C, [0, 0.44, 1.02], [0.52, 0.27, 0.58]));
  body.add(mesh(G.box, C, [-0.74, 0.42, -0.02], [0.36, 0.3, 1.02]));
  body.add(mesh(G.box, C, [0.74, 0.42, -0.02], [0.36, 0.3, 1.02]));
  body.add(mesh(G.box, D, [0, 0.66, -0.76], [0.92, 0.56, 0.4]));
  body.add(mesh(G.box, W, [0, 0.3, 1.36], [1.36, 0.15, 0.17]));
  body.add(mesh(G.box, W, [0, 0.98, -1.04], [1.3, 0.08, 0.34]));
  body.add(mesh(G.box, D, [-0.5, 0.8, -1], [0.07, 0.34, 0.1]));
  body.add(mesh(G.box, D, [0.5, 0.8, -1], [0.07, 0.34, 0.1]));
  body.add(mesh(sh.wheel, M, [-0.3, 0.5, -1.1], [0.1, 0.3, 0.1], [Math.PI / 2, 0, 0]));
  body.add(mesh(sh.wheel, M, [0.3, 0.5, -1.1], [0.1, 0.3, 0.1], [Math.PI / 2, 0, 0]));
  body.add(mesh(G.torus, D, [0, 0.86, 0.5], 0.2, [1.15, 0, 0]));
  // Más kart de carreras: franja por el capó y por los pontones, tomas de aire, derivas en los dos alerones,
  // difusor trasero y barra antivuelco. Todo con los cuatro materiales de antes: no añade llamadas de dibujo.
  body.add(mesh(G.box, W, [0, 0.545, 0.3], [0.3, 0.03, 1.5]));
  for (const sx of [-1, 1]) {
    body.add(mesh(G.box, D, [sx * 0.74, 0.43, 0.5], [0.26, 0.18, 0.04]));
    body.add(mesh(G.box, W, [sx * 0.925, 0.44, -0.02], [0.02, 0.1, 0.8]));
    body.add(mesh(G.box, C, [sx * 0.7, 0.36, 1.34], [0.06, 0.3, 0.34]));
    body.add(mesh(G.box, C, [sx * 0.67, 0.9, -1.04], [0.05, 0.34, 0.42]));
    body.add(mesh(sh.wheel, M, [sx * 0.5, 0.92, -0.5], [0.04, 0.7, 0.04]));
  }
  body.add(mesh(sh.wheel, M, [0, 1.27, -0.5], [0.04, 1.04, 0.04], [0, 0, Math.PI / 2]));
  body.add(mesh(G.box, D, [0, 0.3, -1.02], [1, 0.14, 0.12]));
  fuse(body);
  // Ruedas: cada eje es una sola pieza (las dos ruedas), con una versión detallada y otra ligera
  const wg = [wheelsGeo(col, true), wheelsGeo(col, false)];
  const fr = new THREE.Mesh(wg[0], wheelMat()), re = new THREE.Mesh(wg[0], wheelMat());
  for (const a of [fr, re]) { a.matrixAutoUpdate = false; tilt.add(a); }
  const a = buildAnimal(p, detail);
  a.scale.setScalar(0.62); a.position.set(0, 0.36, -0.16);
  tilt.add(a);
  // Llama de los escapes (turbo), burbuja del escudo, brillo dorado y estrellas del golpe
  const flame = new THREE.Mesh(sh.flameHot, sh.flameM); flame.position.set(0, 0.5, -1.2); flame.visible = false; tilt.add(flame);
  const bubble = new THREE.Mesh(sh.ball, sh.shield); bubble.position.y = 0.75; bubble.scale.setScalar(1.75); bubble.visible = false; g.add(bubble);
  const stars = [0, 1, 2].map(() => { const s = new THREE.Mesh(sh.starG, sh.star); s.scale.setScalar(0.2); s.visible = false; g.add(s); return s; });
  const cocos = [0, 1].map(() => { const c = new THREE.Mesh(sh.ball, sh.coco); c.scale.setScalar(0.36); c.visible = false; g.add(c); return c; });
  const shadow = new THREE.Mesh(sh.disc, sh.shadow); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05; shadow.scale.set(1.25, 1.7, 1); g.add(shadow);
  const tag = nameTag(p.nm, col, 0.46); tag.position.y = 2.45; g.add(tag);
  return {
    g, tilt, fr, re, a, flame, bubble, stars, cocos, shadow, tag, tag0: tag.scale.clone(), p, col, flip: 0,
    // Ruedas: ángulo de cada eje, giro que se ve en el dibujo borroso y dónde estaba el kart en el dibujo anterior (de ahí sale lo que han rodado)
    wg, wf: 0, wr: 0, pf: 0, pr: 0, wx: 0, wz: 0, skid: 0,
    // Altura: la de la pista en el dibujo anterior, la del kart y su velocidad hacia arriba (en las rampas vuela un poco)
    yr: 0, yk: 0, vy: 0, air: 0, pitch: 0,
    // Muelles y relojes de las animaciones: estirón, saltito, bote, inclinación, saludo, golpe de la burbuja y lo que va soltando
    sq: 0, sqV: 0, hop: 0, flat: 0, flatV: 0, trick: 0, trickK: 0, oro: false, dk: 0, dst: 0, by: 0, bv: 0, lean: 0, cheer: 0, cheerCd: 0, bubK: 0, place0: 0, alt: 1, ph: Math.random() * 6, e: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

// ---------- Carrera de noche (versión especial) ----------
// Sin luces de verdad, que en la tablet cuestan mucho: el decorado se oscurece en su propio material y cada kart lleva un
// «haz de faros» que se calcula ahí mismo (cuatro como mucho). Las farolas son halos y charcos de luz pintados encima.
const NIGHT = { fog: '#10153a', near: 42, far: 215 };
function makeNight(stage, world, sky, skip) {
  const uK = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e5, 0, 0, 1)) }, done = new Map();
  // Los materiales guardados se comparten con el tablero: de esos se usa una copia
  const patch = (m0) => {
    if (!m0 || !(m0.isMeshBasicMaterial || m0.isMeshToonMaterial)) return m0;
    if (done.has(m0)) return done.get(m0);
    const m = m0.userData.keep ? m0.clone() : m0;
    if (m !== m0) m.userData.keep = false;
    done.set(m0, m); done.set(m, m);
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey, own = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey');
    const dark = m.isMeshToonMaterial ? 'vec3(.42,.5,.86)' : 'vec3(.2,.25,.47)', lit = m.isMeshToonMaterial ? 'vec3(1.75,1.6,1.25)' : 'vec3(1.02,.95,.76)';
    m.onBeforeCompile = (sh, rr) => {
      if (prev) prev.call(m, sh, rr);
      sh.uniforms.uKN = uK;
      sh.vertexShader = `varying vec2 vKN;\n${sh.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 kn = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
  kn = instanceMatrix * kn;
  #endif
  vKN = (modelMatrix * kn).xz; }`);
      sh.fragmentShader = `uniform vec4 uKN[4];\nvarying vec2 vKN;\n${sh.fragmentShader}`.replace('#include <opaque_fragment>', `{ float kl = 0.;
  for (int i = 0; i < 4; i++) { vec2 q = vKN - uKN[i].xy; float f = dot(q, uKN[i].zw), a = abs(q.x * uKN[i].w - q.y * uKN[i].z), w = 1.6 + max(f, 0.) * .3;
    kl = max(kl, max((1. - smoothstep(w * .45, w, a)) * smoothstep(-.5, 3., f) * (1. - smoothstep(12., 44., f)), .5 * (1. - smoothstep(1.5, 5.5, length(q))))); }
  outgoingLight *= mix(${dark}, ${lit}, kl); }
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `noche|${own ? key.call(m) : ''}`;
    m.needsUpdate = true;
    return m;
  };
  world.traverse((o) => { if (o.isMesh && !skip.includes(o)) o.material = Array.isArray(o.material) ? o.material.map(patch) : patch(o.material); });
  // Cielo: la misma cúpula en azul de noche, con estrellas y luna pegadas a ella
  sky.material.color.set('#1f2a63'); sky.userData.sun.visible = false; UHOR.value.set(NIGHT.fog);
  const st = [], sc = [], c = new THREE.Color();
  for (let n = 0; n < 420; n++) {
    const a = Math.random() * 6.283, e = 0.06 + Math.random() * 1.3, R = 370;
    st.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R);
    c.set(Math.random() < 0.2 ? '#ffe9b0' : '#dfe8ff').multiplyScalar(rand(0.45, 1)); sc.push(c.r, c.g, c.b);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(st, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const stars = new THREE.Points(sg, noOutline(new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })));
  stars.frustumCulled = false; stars.renderOrder = 6;
  const moonG = new THREE.CircleGeometry(24, 28), moon = new THREE.Mesh(moonG, noOutline(new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false, depthWrite: false })));
  moon.position.set(-190, 150, -270); moon.lookAt(0, 0, 0); moon.renderOrder = 6;
  sky.add(stars, moon);
  // Farolas: una cada 36 m, a un lado y a otro (en las curvas, por fuera); en el puente se encienden sus faroles
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const add = (op) => noOutline(new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const pool = [], bulb = [], pole = [], step = Math.max(1, Math.round(36 / T.step)), COL = ['#ffc46b', '#ff9a5c', '#9be8ff', '#ffc46b'];
  let flip = 1;
  for (let i = 0; i < T.N; i += step) {
    const z = T.zone[i], k = T.k[(i + 2) % T.N], sd = Math.abs(k) > 0.012 ? Math.sign(k) : (flip = -flip), y = T.y[i], col = COL[z] || COL[0];
    const d = z === 3 ? sd * (HALF + 1.15) : sd * ((sd < 0 ? EG.L[i] : EG.R[i]) + 0.7), h = z === 3 ? 1.86 : 4.6, x = T.x[i] + T.rx[i] * d, zz = T.z[i] + T.rz[i] * d;
    bulb.push([x, y + h, zz, z === 3 ? 0.26 : 0.4, col]);
    if (z !== 3) pole.push([x, y + h / 2 - 0.9, zz, h + 1.8]);
    pool.push([T.x[i] + T.rx[i] * sd * 3.2, y + 0.06, T.z[i] + T.rz[i] * sd * 3.2, i, col]);
  }
  const O = new THREE.Object3D(), inst = (geo, mat, list, put, name) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length); m.name = name; m.frustumCulled = false;
    list.forEach((q, n) => { put(q); O.updateMatrix(); m.setMatrixAt(n, O.matrix); if (typeof q[4] === 'string') m.setColorAt(n, c.set(q[4])); });
    world.add(m); return m;
  };
  const flatG = new THREE.PlaneGeometry(1, 1); flatG.rotateX(-Math.PI / 2);
  O.rotation.order = 'YXZ';
  const pools = inst(flatG, add(0.6), pool, (q) => {
    const j = (q[3] + 2) % T.N, b = (q[3] - 2 + T.N) % T.N;
    O.position.set(q[0], q[1], q[2]); O.scale.set(15, 1, 19); O.rotation.set(-Math.atan2(T.y[j] - T.y[b], 4 * T.step), T.hd[q[3]], 0);
  }, 'charcos-luz');
  O.rotation.set(0, 0, 0);
  const bulbs = inst(new THREE.SphereGeometry(1, 8, 6), noOutline(new THREE.MeshBasicMaterial({ color: '#ffffff' })), bulb, (q) => { O.position.set(q[0], q[1], q[2]); O.scale.setScalar(q[3]); }, 'bombillas');
  const poles = inst(new THREE.CylinderGeometry(0.09, 0.13, 1, 5), noOutline(new THREE.MeshBasicMaterial({ color: '#2a2850' })), pole, (q) => { O.position.set(q[0], q[1], q[2]); O.scale.set(1, q[3], 1); }, 'farolas');
  // Halos de las bombillas: puntos con la misma mancha de luz
  const hg = new THREE.BufferGeometry(), hp = [], hc = [];
  for (const q of bulb) { hp.push(q[0], q[1], q[2]); c.set(q[4]); hc.push(c.r, c.g, c.b); }
  hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3));
  const halo = new THREE.Points(hg, noOutline(new THREE.PointsMaterial({ map: tex, size: 5.5, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  halo.frustumCulled = false; world.add(halo);
  // Los karts y los animales, con la luz general más baja (se devuelve al acabar)
  const L = stage.scene.children.filter((o) => o.isLight).map((o) => ({ o, i: o.intensity, c: o.color.clone() }));
  for (const q of L) { q.o.intensity *= q.o.isHemisphereLight ? 0.62 : 0.6; if (!q.o.isHemisphereLight) q.o.color.set('#c9d4ff'); }
  return {
    // Dos faros encendidos en el morro de cada kart, con su halo
    lamps(kart) {
      const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 7, 5), noOutline(new THREE.MeshBasicMaterial({ color: '#fff6cf' })), 2);
      [-1, 1].forEach((sx, n) => { O.position.set(sx * 0.42, 0.5, 1.36); O.scale.setScalar(1); O.rotation.set(0, 0, 0); O.updateMatrix(); m.setMatrixAt(n, O.matrix); });
      m.name = 'faros'; m.frustumCulled = false; kart.tilt.add(m);
      const t = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 4), noOutline(new THREE.MeshBasicMaterial({ color: '#ff3a3a' })), 2);
      [-1, 1].forEach((sx, n) => { O.position.set(sx * 0.42, 0.72, -1.0); O.scale.set(1.3, 0.8, 0.8); O.updateMatrix(); t.setMatrixAt(n, O.matrix); });
      t.name = 'pilotos'; t.frustumCulled = false; kart.tilt.add(t);
    },
    beam(n, x, z, h, on) { const v = uK.value[n]; if (v) { if (on) v.set(x, z, Math.sin(h), Math.cos(h)); else v.set(1e5, 0, 0, 1); } },
    quality(lvl) { halo.visible = stars.visible = lvl < 4; pools.visible = lvl < 4; bulbs.visible = true; poles.visible = lvl < 3; },
    off() { for (const q of L) { q.o.intensity = q.i; q.o.color.copy(q.c); } },
  };
}

// ======================================================================
// Tablet
// ======================================================================
export async function play(stage, info) {
  css();
  const { mg, pl, teams, team } = info;
  const S = stage.scene;
  S.background = new THREE.Color('#9ad8ff'); S.background.fija = true;
  S.fog = new THREE.Fog('#c5eaff', 80, 330); S.fog.fija = true; stage.solar = false; stage.lejos = 17; stage.pista = 24; if (mg.vr === 1) stage.hora = 'dia';   // (la carrera de noche lleva su propia oscuridad)
  const world = new THREE.Group();
  S.add(world);
  const deco = planDeco(), gantry = deco.gantry;
  const tN = new THREE.DataTexture(noiseData(), NN, NN, THREE.RGBAFormat);
  tN.wrapS = tN.wrapT = THREE.RepeatWrapping; tN.magFilter = THREE.LinearFilter; tN.minFilter = THREE.LinearMipmapLinearFilter; tN.generateMipmaps = true; tN.anisotropy = 4; tN.needsUpdate = true;
  const shade = shadeMap(), ground = buildGround(world, tN, shade.tex);
  const road = buildRoad(world, tN, shade.tex); buildTrackMeshes(world, deco, tN); buildPads(world);
  const sceneryN = buildScenery(world, deco, shade);
  const sky = mg.vr === 1 ? buildSky(world) : domo(); world.add(sky);
  const falls = buildFalls(world, tN), shafts = buildShafts(world), river = buildRiver(world), crowd = buildCrowd(world, deco), gulls = buildGulls(world);
  // Semáforo colgado del arco de meta, mirando a la parrilla: tres luces que se pintan en una textura pequeña
  const semCv = document.createElement('canvas'); semCv.width = 256; semCv.height = 68;
  const semTex = new THREE.CanvasTexture(semCv); semTex.colorSpace = THREE.SRGBColorSpace;
  let semState = -1;
  const drawSem = (st) => {
    if (st === semState) return;
    semState = st;
    const g = semCv.getContext('2d');
    g.fillStyle = '#1d1b3a'; g.fillRect(0, 0, 256, 68);
    g.strokeStyle = '#8f89b0'; g.lineWidth = 6; g.strokeRect(3, 3, 250, 62);
    for (let n = 0; n < 3; n++) {
      const on = st === 9 || n < st, c = st === 9 ? '#3dff7a' : '#ff3d5a';
      g.beginPath(); g.arc(48 + n * 80, 34, 22, 0, 7); g.fillStyle = on ? c : '#3a3658'; g.fill();
      if (on) { g.beginPath(); g.arc(41 + n * 80, 27, 7, 0, 7); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); }
    }
    semTex.needsUpdate = true;
  };
  drawSem(0);
  {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), luce(noOutline(new THREE.MeshBasicMaterial({ map: semTex })), 0.3));
    m.position.set(T.x[0] - Math.sin(T.hd[0]) * 0.22, 4.66, T.z[0] - Math.cos(T.hd[0]) * 0.22); m.rotation.y = T.hd[0] + Math.PI; m.name = 'semaforo';
    world.add(m);
  }

  // Piezas compartidas por todos los karts y objetos
  UNO.value = mg.vr === 1 ? 1 : 0;
  const night = mg.vr === 1 ? makeNight(stage, world, sky, [sky, shafts, river]) : null;
  if (night) { S.background.set(NIGHT.fog); S.fog.color.set(NIGHT.fog); }
  const sh = {
    sph: lowSph(), cone: new THREE.ConeGeometry(1, 1, 8), disc: new THREE.CircleGeometry(1, 14),
    ball: new THREE.SphereGeometry(1, 14, 10), wheel: new THREE.CylinderGeometry(1, 1, 1, 12), spark: new THREE.IcosahedronGeometry(1, 0),
    flameHot: flameGeo('#fff7c2', '#ff4a1c'), flameMid: flameGeo('#fff3b0', '#ff8a1f'), flameVer: flameGeo('#efffd0', '#2fd04c'), flameAma: flameGeo('#ffffff', '#ffd21f'), flameBla: flameGeo('#ffffff', '#fff3d0'), flameM: luce(noOutline(new THREE.MeshBasicMaterial({ vertexColors: true })), 0.8),
    shield: bubbleMat('#7de3ff', 0.16, 0.75),
    starG: starGeo(), star: toon('#ffe14d'), shadow: flat('#0e0c24', { transparent: true, opacity: 0.28, depthWrite: false }),
    coco: toon('#8a5a2e'), banana: toon('#ffffff', { vc: true }), chili: toon('#ff3d3d'), stem: toon('#2fae5a', { outline: false }),
  };
  const banG = mielGeo();

  // Parrilla: sale delante quien menos monedas tiene
  const teamed = teams.some((t) => t.ids.length > 1);
  const order = pl.map((p, i) => ({ p, i })).sort((a, b) => (a.p.mo ?? 0) - (b.p.mo ?? 0) || a.i - b.i).map((o) => o.p);
  // Persona: quien juega con móvil, aunque ahora mismo se le haya caído (entonces p.bot vale true, pero el kart sigue siendo suyo)
  const person = (p) => !p.bot || !!p.away || !!p.cid;
  const defs = order.map((p) => ({ id: p.id, bot: !person(p), team: team.get(p.id) }));
  const nViews = Math.max(1, Math.min(4, order.filter(person).length));
  const rig = order.map((p) => {
    const r = buildKart(p, (teamed ? teams[team.get(p.id)].col : p.co) || '#ff3d7f', sh, nViews > 1 ? 0.25 : 0.42);
    world.add(r.g);
    if (night) night.lamps(r);
    return r;
  });
  const kartOf = new Map(order.map((p, i) => [p.id, i]));
  const lv = mg.lv;
  let race = new Race(defs, { free: true, lv });
  info.quien = (id) => { const k = race.karts[kartOf.get(id)]; return k ? { k } : null; };

  // Cestas de fruta con los objetos
  const boxes = new THREE.InstancedMesh(cestaGeo(), toon('#ffffff', { vc: true, outline: false, fresh: true }), T.boxes.length);
  boxes.frustumCulled = false;
  boxes.name = 'cestas';
  world.add(boxes);
  const boxPop = T.boxes.map(() => 1), boxUp = T.boxes.map(() => 0), BOX_RISE = 2.7, O3 = new THREE.Object3D();
  // …y su sombra en el suelo, para que se vea que flotan
  const boxSh = new THREE.InstancedMesh(sh.disc, sh.shadow, T.boxes.length);
  boxSh.frustumCulled = false; boxSh.name = 'sombras-cajas';
  world.add(boxSh);

  // Chispas, humo, polvo, aros de luz y confeti: tres piezas para todo
  const fx = makeFx(world), puff = fx.puff;
  const PARTY = ['#ff3d7f', '#3f8cff', '#2fcf76', '#ffd23f', '#9b5cff', '#ffffff'], GOLDS = ['#ffd23f', '#fff3a0', '#ffb020', '#ffffff'];

  // Objetos en el suelo y cocos rodando
  const gfx = new Map(), cfx = new Map();
  const groundMesh = (k) => {
    const o = new THREE.Group();
    if (k === 'banana') { const b = new THREE.Mesh(banG, sh.banana), s = new THREE.Mesh(sh.disc, sh.shadow); s.rotation.x = -Math.PI / 2; s.position.y = 0.025; s.scale.setScalar(0.8); o.add(b, s); o.userData.b = b; }
    else { const c = new THREE.Mesh(sh.cone, sh.chili); c.scale.set(0.24, 0.8, 0.24); c.rotation.z = 2.5; c.position.y = 0.42; o.add(c); const s = new THREE.Mesh(sh.sph, sh.stem); s.scale.setScalar(0.1); s.position.set(-0.26, 0.76, 0); o.add(s); }
    return o;
  };

  // ---------- Vistas: una por jugador con móvil ----------
  const humans = rig.filter((r) => person(r.p));
  const watch = humans.length ? humans.slice(0, 4) : [rig.find((r) => r.p.id === info.yo) || rig[0]];
  const views = watch.map((r, vi) => {
    const el = document.createElement('div');
    el.className = vi ? 'ktv' : 'ktv v0';
    el.style.setProperty('--c', r.col);
    el.innerHTML = `<div class="spd"></div><div class="fx"></div><div class="fade"></div><div class="milk"></div><div class="nm">${humans.length ? esc(r.p.nm) : 'Carrera'}<small></small></div><div class="pos"></div><div class="it"><i></i><b></b></div><div class="sem"><i></i><i></i><i></i></div><div class="drf"><i></i></div><div class="ban"></div><div class="msg"></div><div class="left"></div>`;
    stage.el.insertBefore(el, stage.hud);
    const q = (s) => el.querySelector(s);
    return {
      r, i: rig.indexOf(r), el, cam: new THREE.PerspectiveCamera(52, 1, 0.3, 520), rect: { x: 0, y: 0, w: 1, h: 1 }, ch: 0, fov: 52, shake: 0, fovK: 0,
      nm: q('.nm small'), pos: q('.pos'), it: q('.it'), itI: q('.it i'), itB: q('.it b'), msgEl: q('.msg'), leftEl: q('.left'), fadeEl: q('.fade'), milkEl: q('.milk'),
      spdEl: q('.spd'), fxEl: q('.fx'), semEl: q('.sem'), banEl: q('.ban'), drEl: q('.drf'), drI: q('.drf i'),
      key: {}, flash: null, flashT: 0, look: new THREE.Vector3(), from: new THREE.Vector3(), init: false, place0: 0, rollOn: false,
      g0: new THREE.Vector3(), g1: new THREE.Vector3(), tg0: 0, kx0: 0, kz0: 0,   // objetivos de la cámara en el fotograma anterior
    };
  });
  const viewOf = (i) => views.find((v) => v.i === i);
  // Mapa del circuito con los karts
  const mapEl = document.createElement('div');
  mapEl.className = 'ktmap';
  const MS = views.length === 3 ? 2 : 1;   // el mapa grande se dibuja con el doble de puntos
  mapEl.innerHTML = `<canvas width="${320 * MS}" height="${256 * MS}"></canvas><ol class="ktrank"></ol>`;
  stage.el.insertBefore(mapEl, stage.hud);
  const mapCv = mapEl.firstChild, mapG = mapCv.getContext('2d'), rankEl = mapEl.lastChild;
  let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
  for (let i = 0; i < T.N; i++) { bx0 = Math.min(bx0, T.x[i]); bx1 = Math.max(bx1, T.x[i]); bz0 = Math.min(bz0, T.z[i]); bz1 = Math.max(bz1, T.z[i]); }
  const MK = Math.min(320 / (bx1 - bx0 + 30), 256 / (bz1 - bz0 + 30));   // el circuito entero, con margen para el ancho de la pista
  const MX = (x) => (x - (bx0 + bx1) / 2) * MK + 160, MZ = (z) => (z - (bz0 + bz1) / 2) * MK + 128;
  const mapBase = document.createElement('canvas'); mapBase.width = 320 * MS; mapBase.height = 256 * MS;
  {
    const g = mapBase.getContext('2d');
    g.scale(MS, MS);
    g.lineJoin = g.lineCap = 'round';
    const line = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < T.N; i += 2) g[i ? 'lineTo' : 'moveTo'](MX(T.x[i]), MZ(T.z[i])); g.closePath(); g.stroke(); };
    line(17, '#1d1b3a'); line(12, '#f4f1ea');
    g.strokeStyle = '#ff3d7f'; g.lineWidth = 4; g.beginPath(); g.moveTo(MX(T.x[0] - T.rx[0] * 9), MZ(T.z[0] - T.rz[0] * 9)); g.lineTo(MX(T.x[0] + T.rx[0] * 9), MZ(T.z[0] + T.rz[0] * 9)); g.stroke();
  }
  // ---------- Cinemáticas: una sola cámara a pantalla completa, con franjas de cine y rótulos ----------
  const cineEl = document.createElement('div');
  cineEl.className = 'ktcin';
  cineEl.innerHTML = '<div class="lb t"></div><div class="lb b"></div><div class="cap"><small></small><b></b></div>';
  stage.el.insertBefore(cineEl, stage.hud);
  const fadeEl = document.createElement('div');
  fadeEl.className = 'ktfade';
  stage.el.insertBefore(fadeEl, stage.hud);
  const cine = { on: false, cam: new THREE.PerspectiveCamera(50, 1, 0.3, 560), tick: null, tags: false, cap: cineEl.querySelector('.cap') };
  const cineOn = (on, tags = false) => { cine.on = on; cine.tags = tags; if (!on) { cine.tick = null; cine.cap.classList.remove('go'); } stage.el.classList.toggle('ktcine', on); cineEl.classList.toggle('on', on); };
  const lens = (fov) => { if (cine.cam.fov !== fov) { cine.cam.fov = fov; cine.cam.updateProjectionMatrix(); } };
  const caption = (small, big, secs = 1.4, mid = false) => {
    const c = cine.cap;
    c.firstChild.textContent = small || ''; c.lastChild.textContent = big || '';
    c.className = 'cap' + (mid ? ' mid' : '');
    if (big) { c.style.setProperty('--t', `${secs}s`); void c.offsetWidth; c.classList.add('go'); }
  };
  const fadeTo = async (on, ms = 220) => { fadeEl.style.transitionDuration = `${ms}ms`; void fadeEl.offsetWidth; fadeEl.style.opacity = on ? 1 : 0; await wait(ms + 40); };
  // Un plano: mientras dura, la función coloca la cámara según cuánto lleva (de 0 a 1) y lo que ha pasado desde el dibujo anterior
  const shot = async (secs, fn) => {
    const t0 = performance.now();
    let last = t0;
    cine.tick = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; fn(clamp((now - t0) / (secs * 1000), 0, 1), dt); };
    cine.tick();
    await wait(secs * 1000);
  };
  let mapT = 0, rankKey = '';
  const drawMap = () => {
    mapG.setTransform(1, 0, 0, 1, 0, 0);
    mapG.clearRect(0, 0, 320 * MS, 256 * MS);
    mapG.drawImage(mapBase, 0, 0);
    mapG.setTransform(MS, 0, 0, MS, 0, 0);
    const byPlace = [...race.karts].sort((a, b) => b.place - a.place);
    for (const k of byPlace) {
      const r = rig[k.i];
      mapG.fillStyle = r.col; mapG.strokeStyle = '#1d1b3a'; mapG.lineWidth = 3;
      mapG.beginPath(); mapG.arc(MX(k.x), MZ(k.z), person(r.p) ? 10 : 7.5, 0, 7); mapG.fill(); mapG.stroke();
    }
    // Con el mapa grande (tres vistas), la clasificación en directo al lado
    if (MS > 1) {
      const key = race.free ? '' : byPlace.map((k) => `${k.i}:${k.lap}:${k.fin ? 1 : 0}`).join();
      if (key !== rankKey) {
        rankKey = key;
        rankEl.innerHTML = race.free ? '' : byPlace.reverse().map((k) => `<li style="--c:${esc(rig[k.i].col)}"><b>${ord(k.place)}</b><i>${esc(rig[k.i].p.nm)}</i><u>${k.fin ? 'Meta' : `V${k.lap}`}</u></li>`).join('');
      }
    }
  };
  const layout = () => {
    const W = stage.w || innerWidth, Hh = stage.h || innerHeight, n = views.length;
    const cells = n === 1 ? [[0, 0, W, Hh]] : n === 2 ? [[0, 0, W, Hh / 2], [0, Hh / 2, W, Hh / 2]]
      : [[0, 0, W / 2, Hh / 2], [W / 2, 0, W / 2, Hh / 2], [0, Hh / 2, W / 2, Hh / 2], [W / 2, Hh / 2, W / 2, Hh / 2]];
    const top = stage.topNow || 0;
    cine.cam.aspect = W / Hh; cine.cam.updateProjectionMatrix();
    for (const el of [cineEl, fadeEl]) Object.assign(el.style, { top: `${top}px`, width: `${W}px`, height: `${Hh}px` });
    views.forEach((v, i) => {
      const [x, y, w, h] = cells[i].map(Math.round);
      v.rect = { x, y, w, h };
      Object.assign(v.el.style, { left: `${x}px`, top: `${y + top}px`, width: `${w}px`, height: `${h}px` });
      v.cam.aspect = w / h;
      const a = w / h;
      v.fov0 = a > 2.3 ? 36 : a > 1.25 ? 50 : 60;
      v.tagK = clamp(560 / h, 1, 1.7);   // en las vistas bajas, los nombres algo más grandes
      v.cam.fov = v.fov = v.fov0; v.cam.updateProjectionMatrix();
    });
    // Mapa: con tres vistas ocupa el cuarto hueco; con una o dos va pequeño en la esquina; con cuatro no hay (no queda sitio libre)
    mapEl.className = 'ktmap' + (n === 3 ? ' cell' : '');
    if (n === 3) { const [x, y, w, h] = cells[3].map(Math.round); Object.assign(mapEl.style, { left: `${x}px`, top: `${y + top}px`, width: `${w}px`, height: `${h}px` }); }
    else {
      const mw = Math.round(clamp(Math.min(W * 0.16, Hh * (n === 2 ? 0.2 : 0.3)), 96, 210) * (self.PAz?.k || 1)), mh = Math.round(mw * 0.8);
      Object.assign(mapEl.style, { left: `${W - mw - 12}px`, top: `${Math.round(Hh - mh - 12 + top)}px`, width: `${mw}px`, height: `${mh}px` });
    }
    mapEl.hidden = n === 4;
  };
  stage.onResize = layout;
  layout();

  // ---------- Calidad: si la tablet no llega, se quita carga por escalones hasta que la carrera va fluida ----------
  // 0: completa · 1: sin contornos y algo menos de resolución · 2: un píxel por punto, medio público, la mitad de partículas y sin gaviotas, sombras de las
  // cajas ni segunda capa de espuma · 3: resolución al 75 %, sin público ni partículas de adorno · 4: resolución al 60 %, sin
  // cielo ni espuma y se ve menos lejos (la niebla lo tapa). En automático se recuerda lo que necesitó este dispositivo (por número de vistas) y las opciones de
  // gráficos del juego mandan: «alta» fija el 0 y «ahorro» empieza en el 3.
  const rdLS = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const gopt = (rdLS('pa.gfx') || '').replace(/"/g, '') || 'auto', qKey = 'pa.ktq' + nViews, QMAX = 4;
  const Q = { lvl: -1, n: 0, acc: 0, bad: 0, skip: 1, fps: 0, fixed: MANO ? calMano() : gopt === 'alta' };
  const fogB = [80, 330];
  const applyQ = (lvl, save) => {
    Q.lvl = lvl; stage.q.lvl = lvl >= 3 ? 3 : 0;   // (desde el 3, sin el acabado ni la sombra del sol: mgkit.js)
    const pr = Math.min(stage.dpr, MANO ? CAL.dpr * (Q.menos || 1) : [9, 1.25, 1, 0.75, 0.6][lvl]);
    if (pr !== stage.renderer.getPixelRatio()) { stage.renderer.setPixelRatio(pr); if (stage.w) stage.renderer.setSize(stage.w, stage.h, false); }
    Q.n = 0; Q.acc = 0; Q.bad = 0; Q.skip = 1;
    // Con menos calidad, menos partículas; desde el 3, solo las de los golpes y los objetos
    fx.k = [1, 0.8, 0.55, 0.3, 0.2][lvl] * (nViews > 2 ? 0.8 : 1); fx.amb = lvl >= 3 ? 0 : fx.k;
    // Lo que avisa al piloto (humo y chispas del derrape, humo de las ruedas) no se quita nunca: son pocas partículas y van todas en una sola llamada de dibujo
    fx.drv = [1, 0.9, 0.78, 0.64, 0.55][lvl];
    for (const q of rig) { const g = q.wg[lvl < 2 && nViews < 3 ? 0 : 1]; q.fr.geometry = g; q.re.geometry = g; }   // ruedas detalladas o ligeras
    crowd.count = lvl >= 2 ? Math.ceil(deco.crowd.length / 2) : deco.crowd.length; crowd.visible = lvl < 3;
    // La selva del interior (lo «extra» de cada lote): entera hasta el nivel 2, la mitad de los árboles en el 3 y nada en el 4
    // y los detalles de cerca, hasta el 1 (el 2 con una o dos vistas)
    for (const m of deco.trays) { m.userData.far = m.userData.cut[lvl >= 4 ? 0 : lvl === 3 ? 1 : 2]; m.userData.near = lvl < 2 || (lvl === 2 && nViews < 3); }
    gulls.visible = boxSh.visible = lvl < 2; sky.visible = lvl < 4; UHI.value = lvl < 2 ? 1 : 0;
    for (const o of [ground, road]) { o.mesh.visible = lvl < 2; o.low.visible = lvl >= 2; }
    // Con la mínima se dibuja hasta menos lejos: la niebla se cierra antes y el cielo se encoge para caber
    const far = lvl >= 4 ? 236 : 520;
    fogB[0] = lvl >= 4 ? 60 : 80; fogB[1] = lvl >= 4 ? 225 : 330; if (night) { S.fog.near = NIGHT.near; S.fog.far = NIGHT.far; }
    shafts.visible = !night && lvl < 3;
    if (night) night.quality(lvl);
    for (const v of views) if (v.cam.far !== far) { v.cam.far = far; v.cam.updateProjectionMatrix(); }
    sky.scale.setScalar(lvl >= 4 ? 0.55 : 1);
    if (save) { try { localStorage.setItem(qKey, String(lvl)); } catch { /* */ } }
  };
  {
    let start = MANO ? CAL.kt : gopt === 'baja' ? 3 : 0;
    if (!MANO && gopt === 'auto') {
      // Lo que hizo falta con estas vistas o con menos (con más vistas nunca cuesta menos)
      for (let n = 1; n <= nViews; n++) start = Math.max(start, clamp(parseInt(rdLS('pa.ktq' + n), 10) || 0, 0, QMAX));
      // Si en este dispositivo al tablero ya le cuesta, la carrera empieza sin contornos
      if ((parseInt(rdLS('pa.glvl'), 10) || 0) >= 3) start = Math.max(start, nViews > 1 ? 2 : 1);
    }
    applyQ(start);
    stage.gfxAl = (q) => { if (MANO) { stage.dpr = Math.min(devicePixelRatio || 1, CAL.dpr); Q.fixed = calMano(); applyQ(CAL.kt); return; } Q.fixed = q === 'alta'; applyQ(q === 'baja' ? 3 : 0); };   // si cambian los gráficos en Opciones con la carrera en marcha
  }
  // Se miden los fps de reloj cada segundo. Si no llegan a 28 se baja un escalón (dos o tres si va muy lento) y se guarda.
  const quality = (dt) => {
    if (MGDBG.ktq !== undefined) { if (Q.lvl !== MGDBG.ktq) applyQ(MGDBG.ktq); return; }
    if (Q.fixed || Q.lvl >= QMAX) return;
    if (dt >= MAX_DT || dt <= 0) { Q.n = 0; Q.acc = 0; return; }   // un parón suelto no cuenta
    Q.acc += dt; Q.n++;
    if (Q.acc < 1) return;
    const fps = Q.n / Q.acc;
    Q.n = 0; Q.acc = 0; Q.fps = fps;
    if (Q.skip > 0) { Q.skip--; return; }
    if (fps >= pide(28)) { Q.bad = 0; return; }
    // En las cinemáticas (una sola vista y recién cargado) y cuando va algo justo (24–28) se confirma con otra medida; por debajo se baja ya
    if ((cine.on || fps >= 24) && ++Q.bad < 2) return;
    if (MANO) { Q.bad = 0; Q.skip = 1; if (!calBaja()) { Q.menos = (Q.menos || 1) * 0.85; applyQ(QMAX); } return; }
    applyQ(Math.min(QMAX, Q.lvl + (cine.on ? 1 : fps < 10 ? 3 : fps < 17 ? 2 : 1)), true);
  };
  stage.draw = () => {
    const r = stage.renderer, Hh = stage.h; if (!night) { const q = ahora(); shafts.material.opacity = 0.22 * (1 - q.noche); shafts.material.color.copy(q.sol); }
    if (cine.on) {
      // Cinemática: una sola vista, a toda la pantalla
      r.setScissorTest(false); r.setViewport(0, 0, stage.w, Hh);
      for (const k of rig) {
        const d2 = k.g.position.distanceToSquared(cine.cam.position);
        k.tag.visible = cine.tags && k.g.visible && d2 > 12;
        if (k.tag.visible) k.tag.scale.copy(k.tag0).multiplyScalar(clamp(Math.sqrt(d2) / 12, 0.8, 2.2));
      }
      sky.position.set(cine.cam.position.x, 0, cine.cam.position.z); if (!night) setMood(S, sky, cine.cam, fogB); stage.alumbra?.(cine.cam);
      if (Q.lvl === 0) stage.effect.render(S, cine.cam); else r.render(S, cine.cam);
      return;
    }
    r.setScissorTest(true);
    for (const v of views) {
      const { x, y, w, h } = v.rect;
      r.setViewport(x, Hh - y - h, w, h); r.setScissor(x, Hh - y - h, w, h);
      for (const k of rig) {
        const d2 = k.g.position.distanceToSquared(v.cam.position);
        k.tag.visible = k !== v.r && k.g.visible && d2 > 130;
        if (k.tag.visible) k.tag.scale.copy(k.tag0).multiplyScalar(clamp(Math.sqrt(d2) / 20, 1, 2.6) * v.tagK);
      }
      sky.position.set(v.cam.position.x, 0, v.cam.position.z); if (!night) setMood(S, sky, v.cam, fogB); stage.alumbra?.(v.cam);
      if (Q.lvl === 0) stage.effect.render(S, v.cam); else r.render(S, v.cam);
    }
  };

  // ---------- Estado ----------
  let phase = 'intro', cd = 0, acc = 0, laps = LAPS, endLeft = -1, finOrder = [];
  // Reloj propio: la base recorta cada fotograma a 0,05 s y, por debajo de 20 fps, la carrera iría a cámara lenta.
  // lastNow: instante del fotograma anterior · clock: segundos de reloj acumulados · alpha: fracción del paso siguiente ya transcurrida
  let lastNow = 0, clock = 0, alpha = 1;
  const seen = new Map(order.map((p) => [p.id, { seq: 0, last: 0, u: -1, n: 0 }]));
  const touch = () => { const now = performance.now(); for (const sn of seen.values()) sn.last = now; };
  const live = liveSender(info, 'kt', 180);
  const flagsOf = (k) => (k.stun > 0 ? F.stun : 0) | (k.out > 0 ? F.out : 0) | (k.boost > 0 || k.mini > 0 || k.gold > 0 || k.pad > 0 ? F.fast : 0) | (k.milk > 0 ? F.milk : 0) | (k.fin ? F.fin : 0)
    | (k.wrong > 1 ? F.wrong : 0) | (k.shield > 0 ? F.shield : 0) | (k.gold > 0 ? F.gold : 0) | (k.drift ? F.drift : 0) | (k.drift && k.driftT >= DRIFT_CHARGE ? F.charged : 0) | (k.drift && driftLevel(k.driftT) === 1 ? F.n1 : 0) | (k.drift && driftLevel(k.driftT) === 2 ? F.n2 : 0) | (k.drift < 0 ? F.dl : 0) | (k.flat > 0 ? F.flat : 0)
    | (k.item && k.item.roll > 0 ? F.roll : 0) | (k.auto && !k.bot && !k.fin ? F.auto : 0);
  const sendLive = (force) => live({
    ph: phase, cd, lp: laps, el: endLeft >= 0 ? Math.ceil(endLeft) : -1,
    k: pl.map((p) => { const k = race.karts[kartOf.get(p.id)]; return [race.free ? 0 : k.place, k.lap, k.item ? ITEMS.indexOf(k.item.k) + 1 : 0, k.item ? k.item.n : 0, flagsOf(k)]; }),
  }, force);
  const flash = (i, txt, cls = '', secs = 1.4) => { const v = viewOf(i); if (v) { v.flash = [txt, cls]; v.flashT = secs; } };
  const human = (i) => person(rig[i].p);
  // Piloto automático: quien se ha quedado sin móvil (away) y quien lo tiene callado. Conduce un bot, pero el kart y su ventana siguen siendo suyos
  const away = new Set(order.filter((p) => person(p) && p.bot).map((p) => p.id));
  const pilot = (k) => { if (!k.fin) { k.auto = true; k.ai.skill = 0.8; } };
  // Se ha caído un móvil (true) o ha vuelto y ha terminado su cuenta atrás (false): entonces el kart le hace caso desde la primera jugada
  info.onSeat = (pid, bot) => {
    const i = kartOf.get(pid), sn = seen.get(pid);
    if (i === undefined || !human(i)) return;
    const k = race.karts[i];
    if (bot) { away.add(pid); pilot(k); }
    else {
      away.delete(pid);
      sn.seq = 0; sn.u = -1; sn.last = performance.now();
      if (!k.fin) { k.auto = false; k.vk = 1; k.in.s = 0; k.in.d = 0; }
      flash(i, '¡Tuyo otra vez!', 'gd', 1.2);
    }
    sendLive(true);
  };

  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'kt') return;
    const i = kartOf.get(pid), sn = seen.get(pid);
    if (i === undefined || away.has(pid) || !(mi.s > sn.seq)) return;
    sn.seq = mi.s; sn.last = performance.now();
    const k = race.karts[i];
    if (k.bot || k.fin) return;
    if (k.auto) { k.auto = false; k.vk = 1; k.in.d = 0; }   // vuelve a mandar el móvil
    const u = Number(mi.u) || 0;
    if (sn.u >= 0 && u > sn.u && (phase === 'race' || phase === 'prac')) sn.n++;
    sn.u = u;
    race.input(i, clamp(Math.round(Number(mi.d) || 0), -1, 1), mi.f ? 1 : 0, sn.n);
  };

  // ---------- Lo que pasa en la carrera → sonidos, partículas, animaciones y avisos ----------
  const DUST = [['#f0e1ad', '#d9c58a'], ['#6a586c', '#3a2d3d'], ['#8fcf7a', '#77573a'], ['#d9b27a', '#a87443']];
  const pop = (el, cls, all = cls) => { for (const c of all.split(' ')) el.classList.remove(c); void el.offsetWidth; el.classList.add(cls); };
  const screenFx = (i, kind) => { const v = viewOf(i); if (v) { v.fxEl.className = 'fx'; void v.fxEl.offsetWidth; v.fxEl.className = 'fx go ' + kind; } };
  const near = (x, z, d = 40) => views.some((v) => { const k = race.karts[v.i]; return (k.x - x) ** 2 + (k.z - z) ** 2 < d * d; });
  const boostFx = (i, k, hot, n = 0) => {
    const r = rig[i], v = viewOf(i), bx = k.x - Math.sin(k.h) * 1.3, bz = k.z - Math.cos(k.h) * 1.3;
    r.sq = hot ? 0.3 : 0.2; r.sqV = 0;
    fx.sparks(bx, k.y + 0.45, bz, n ? DRIFT_COL[n][0] : hot ? '#fff3a0' : '#ffffff', n ? DRIFT_COL[n][1] : hot ? '#ff3d1f' : '#3f8cff', hot ? 14 : 7 + n * 4, 6, 3.5, 0.4, 0.075, k.y + 0.03);
    fx.ring(k.x, k.y + 0.08, k.z, 0.6, hot ? 3.4 : 2 + n * 0.6, 0.4, n ? DRIFT_COL[n][1] : hot ? '#ff9a3d' : '#6fd8ff');
    if (v) { v.fovK = hot ? 6 : 2 + n * 1.4; if (hot) screenFx(i, 'hot'); }
  };
  // Cañones de confeti a los dos lados de la meta
  const cannons = (n) => { for (const p of gantry) fx.conf(p[0], p[1], p[2], PARTY, n, 7, 10, 2.8, 0.2, 8, 0.04, 0.6); };
  const onEvents = () => {
    for (const e of race.events) {
      const k = e.i >= 0 ? race.karts[e.i] : null, hm = e.i >= 0 && human(e.i), r = e.i >= 0 ? rig[e.i] : null;
      if (e.k === 'pick') {
        // La cesta sale disparada hacia arriba girando y, arriba del todo, revienta en confeti de fruta (ver el dibujo de las cestas)
        const b = race.boxes[e.b];
        boxPop[e.b] = 0; boxUp[e.b] = 1e-6;
        fx.sparks(b.x, b.y + 1.25, b.z, '#fff3a0', '#ffb020', 5, 4, 3, 0.3, 0.06);
        fx.ring(b.x, b.y + 0.08, b.z, 0.4, 2.6, 0.4, '#ffd23f');
        if (hm) sfx.kitem();
      } else if (e.k === 'box') {
        const b = race.boxes[e.b];
        boxPop[e.b] = 0.01;
        fx.ring(b.x, b.y + 0.08, b.z, 0.3, 2, 0.45, '#fff3a0');
        fx.puff(b.x, b.y + 1.25, b.z, '#fff3a0', 6, 3, 2.5, 0.4, 0.12, 3);
        if (near(b.x, b.z, 34)) sfx.kpop?.();
      } else if (e.k === 'ready') { if (hm) { sfx.kready(); sendLive(true); } }
      else if (e.k === 'use') {
        if (e.it === 'chili') { if (hm) sfx.kboost(); boostFx(e.i, k, true); }
        else if (e.it === 'shield') {
          if (hm) sfx.kshield();
          r.bubK = 1; screenFx(e.i, 'cool');
          fx.ring(k.x, k.y + 0.08, k.z, 0.5, 3, 0.45, '#7de3ff'); fx.ring(k.x, k.y + 0.08, k.z, 0.5, 2.2, 0.45, '#ffffff', 0.12);
          fx.sparks(k.x, k.y + 0.9, k.z, '#ffffff', '#7de3ff', 10, 5, 4, 0.45, 0.06);
        } else if (e.it === 'gold') {
          sfx.kgold(); flash(e.i, '¡Cabrita dorada!', 'gd');
          screenFx(e.i, 'gold'); r.sq = 0.3; r.sqV = 0;
          for (let n = 0; n < 3; n++) fx.ring(k.x, k.y + 0.08, k.z, 0.6, 3.2 + n, 0.5, '#ffd23f', n * 0.13);
          fx.conf(k.x, k.y + 1.2, k.z, GOLDS, 14, 5, 7, 1.2, 0.2, 9, k.y + 0.04);
          fx.sparks(k.x, k.y + 0.9, k.z, '#ffffff', '#ffb020', 14, 7, 6, 0.5, 0.08);
          const v = viewOf(e.i); if (v) v.fovK = 6;
        } else if (e.it === 'milk') {
          sfx.kmilk();
          fx.ring(k.x, k.y + 0.08, k.z, 0.5, 4.5, 0.5, '#ffffff');
          fx.puff(k.x, k.y + 1.3, k.z, '#ffffff', 10, 3, 7, 0.7, 0.16, 12);
        } else {
          if (hm) sfx.kthrow();
          const f = e.it === 'coco' ? 1.7 : -1.9;
          fx.puff(k.x + Math.sin(k.h) * f, k.y + 0.6, k.z + Math.cos(k.h) * f, e.it === 'coco' ? '#e8d9c0' : '#ffe98a', 5, 2.5, 2, 0.35, 0.14, 4);
        }
        if (hm) sendLive(true);
      } else if (e.k === 'milk') {
        for (const j of e.got) {
          const o = race.karts[j];
          flash(j, '¡Leche!', 'bd', 1.2);
          fx.puff(o.x, o.y + 1.4, o.z, '#ffffff', 12, 4, 4, 0.7, 0.24);
          fx.sparks(o.x, o.y + 1.4, o.z, '#ffffff', '#dff3ff', 10, 5, 5, 0.6, 0.07, o.y + 0.03);
          fx.ring(o.x, o.y + 0.08, o.z, 0.4, 2.4, 0.4, '#ffffff');
          rig[j].sq = -0.2; rig[j].sqV = 0;
          if (human(j)) sfx.ksplat?.();
        }
      } else if (e.k === 'hit') {
        const v = viewOf(e.i);
        if (v) v.shake = 0.6;
        screenFx(e.i, 'hit');
        r.sq = -0.34; r.sqV = 0; r.bv = 3;
        if (e.kind === 'banana') {
          fx.puff(k.x, k.y + 0.6, k.z, '#ffb81c', 10, 5, 5, 0.6, 0.18);
          fx.conf(k.x, k.y + 0.4, k.z, ['#ffd23f', '#fff3a0', '#f2b518'], 7, 4, 6, 1, 0.3, 12, k.y + 0.04);
          fx.ring(k.x, k.y + 0.08, k.z, 0.5, 3, 0.4, '#ffe14d');
          sfx.kslip();
        } else {
          const gold = e.kind === 'gold';
          fx.puff(k.x, k.y + 1, k.z, gold ? '#fff3a0' : '#ffffff', 10, 6, 6, 0.6, 0.2);
          fx.conf(k.x, k.y + 1, k.z, gold ? GOLDS : ['#8a5a2e', '#b98347', '#fff8e8', '#6e4521'], 12, 6, 7, 1.1, 0.26, 14, k.y + 0.04);
          fx.sparks(k.x, k.y + 1, k.z, '#ffffff', gold ? '#ffb020' : '#ffd9a0', 10, 8, 6, 0.4, 0.07, k.y + 0.03);
          fx.ring(k.x, k.y + 0.08, k.z, 0.5, 3.6, 0.4, gold ? '#ffd23f' : '#ffffff');
          sfx.kbonk();
        }
        r.flip = e.kind === 'banana' ? 0 : 1;
        flash(e.i, e.kind === 'banana' ? '¡Pegajoso!' : '¡Cocazo!', 'bd', 1.1);
        if (e.by >= 0 && e.by !== e.i) { flash(e.by, `¡Le has dado a ${rig[e.i].p.nm}!`, 'gd', 1.3); rig[e.by].cheer = 1.1; }
        if (hm) sendLive(true);
      } else if (e.k === 'block') {
        r.bubK = 1;
        fx.sparks(k.x, k.y + 1, k.z, '#ffffff', k.gold > 0 ? '#ffd23f' : '#7de3ff', 12, 7, 5, 0.45, 0.07);
        fx.ring(k.x, k.y + 0.08, k.z, 0.6, 3, 0.35, k.gold > 0 ? '#ffd23f' : '#7de3ff');
        if (hm) { sfx.kblock(); flash(e.i, e.own ? '¡Parado con tu coco!' : '¡Protegido!', 'gd', 1.1); }
      } else if (e.k === 'chili') { if (hm) sfx.kboost(); flash(e.i, '¡Guindilla!', 'gd', 1); boostFx(e.i, k, true); }
      else if (e.k === 'out') {
        fx.puff(k.x, k.y + 0.3, k.z, DUST[T.zone[k.idx]][0], 8, 3.5, 3, 0.5, 0.24, 5);
        if (hm) { sfx.fall(); sendLive(true); }
      } else if (e.k === 'rail') {
        // Golpe contra el quitamiedos: chispas donde toca, más cuantas más de frente llega
        const i = k.idx, cx = k.x + T.rx[i] * e.side, cz = k.z + T.rz[i] * e.side;
        fx.sparks(cx, k.y + 0.55, cz, '#fff3a0', '#ff7a1a', 6 + 14 * e.f, 4 + 6 * e.f, 4, 0.45, 0.07, k.y + 0.03);
        fx.puff(cx, k.y + 0.5, cz, '#ffffff', 2 + 4 * e.f, 2, 2, 0.3, 0.14, 3);
        r.bv = 1.5 + 3 * e.f; r.sq = -0.1 - 0.2 * e.f; r.sqV = 0;
        if (hm) { sfx.punch(2); sfx.kscrape?.(); const v = viewOf(e.i); if (v) v.shake = Math.max(v.shake, 0.15 + 0.35 * e.f); }
      } else if (e.k === 'back') {
        // Reaparece: aro de luz y cae con un botecito
        const v = viewOf(e.i); if (v) v.init = false;
        fx.ring(k.x, k.y + 0.08, k.z, 0.5, 3, 0.5, '#ffffff'); fx.puff(k.x, k.y + 0.4, k.z, '#ffffff', 8, 3, 2, 0.4, 0.16, 2);
        r.sq = -0.25; r.sqV = 0; r.by = 0.5; r.bv = 0;
      } else if (e.k === 'drift' || e.k === 'undrift') { r.hop = 1e-6; if (hm && e.k === 'drift') sfx.kdrift(); else if (hm) sfx.hop?.(); }
      else if (e.k === 'pad') {
        boostFx(e.i, k, false); fx.ring(k.x, k.y + 0.08, k.z, 0.6, 3.6, 0.45, '#4ff0ff'); fx.sparks(k.x, k.y + 0.3, k.z, '#ffffff', '#4ff0ff', 14, 7, 5, 0.45, 0.07, k.y + 0.03);
        if (hm) { sfx.kboost(); flash(e.i, '¡Turbo!', 'gd', 0.8); }
      } else if (e.k === 'flat') {
        // Aplastado: el kart queda como una tortita, con polvo alrededor y monedillas de oro
        r.flatV = -9; fx.ring(k.x, k.y + 0.08, k.z, 0.4, 3.8, 0.45, '#ffd23f'); fx.puff(k.x, k.y + 0.3, k.z, '#ffffff', 12, 6, 1.5, 0.5, 0.24, 4); fx.conf(k.x, k.y + 0.8, k.z, GOLDS, 10, 5, 6, 1, 0.22, 12, k.y + 0.04);
        sfx.kbonk(); flash(e.i, '¡Aplastado!', 'bd', 1.2); const v = viewOf(e.i); if (v) v.shake = 0.5; if (e.by >= 0) { flash(e.by, `¡Has aplastado a ${rig[e.i].p.nm}!`, 'gd', 1.3); rig[e.by].cheer = 1.1; } if (hm) sendLive(true);
      } else if (e.k === 'charged') {
        fx.ring(k.x, k.y + 0.08, k.z, 0.5, 1.6 + e.n * 0.5, 0.35, DRIFT_COL[e.n][1]);
        fx.sparks(k.x - Math.sin(k.h), k.y + 0.3, k.z - Math.cos(k.h), DRIFT_COL[e.n][0], DRIFT_COL[e.n][1], 4 + e.n * 3, 5, 4, 0.35, 0.07, k.y + 0.03);
        if (hm) { sfx.tick(); sendLive(true); }
      } else if (e.k === 'mini') { if (hm) sfx.kmini(); boostFx(e.i, k, false, e.n); }
      else if (e.k === 'bump') {
        const o = race.karts[e.o], mx = (k.x + o.x) / 2, mz = (k.z + o.z) / 2;
        if (hm || human(e.o)) sfx.punch(1);
        fx.puff(mx, k.y + 0.7, mz, '#ffffff', 4, 3, 2, 0.3, 0.13);
        fx.sparks(mx, k.y + 0.7, mz, '#ffffff', '#ffd23f', 6, 5, 4, 0.3, 0.06);
        r.bv = 2.2; rig[e.o].bv = 2.2;
      } else if (e.k === 'lap') {
        fx.ring(k.x, k.y + 0.08, k.z, 0.6, 3.4, 0.5, '#ffd23f');
        if (e.lap === laps) {
          const v = viewOf(e.i);
          if (v) { v.banEl.textContent = '¡Última vuelta!'; v.banEl.classList.add('ult'); pop(v.banEl, 'go'); pop(v.el, 'last'); }
          if (hm) { sfx.kfinal(); cannons(14); }
        } else { flash(e.i, `Vuelta ${e.lap}`, '', 1.6); if (hm) sfx.klap(); }
      } else if (e.k === 'finish') {
        finOrder.push(e.i);
        fx.conf(k.x, k.y + 2.5, k.z, PARTY, finOrder.length === 1 ? 40 : 20, 6, 8, 2.6, 0.2, 8, k.y + 0.04);
        cannons(finOrder.length === 1 ? 26 : 10);
        if (hm) screenFx(e.i, 'wht');
        if (hm || finOrder.length === 1) sfx.good();
        if (finOrder.length === 1) sfx.kcheer?.();
        r.cheer = 9;
        sendLive(true);
      } else if (e.k === 'cocoEnd') {
        fx.conf(e.x, e.y + 0.5, e.z, ['#8a5a2e', '#b98347', '#fff8e8'], 7, 4, 4, 0.7, 0.22, 14, e.y + 0.04);
        fx.puff(e.x, e.y + 0.5, e.z, '#e8d9c0', 5, 3, 3, 0.4, 0.16);
      } else if (e.k === 'bounce') {
        const c = race.cocos.find((x) => x.id === e.c);
        if (c) fx.sparks(c.x, c.y + 0.5, c.z, '#ffffff', '#b98347', 5, 4, 3, 0.3, 0.06);
      } else if (e.k === 'gone' && e.r === 'coco') {
        const o = gfx.get(e.g);
        if (o) fx.puff(o.position.x, o.position.y + 0.3, o.position.z, '#ffd23f', 6, 3, 3, 0.4, 0.14);
      }
    }
    race.events.length = 0;
  };

  // ---------- Dibujo de cada instante ----------
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  let WX = 0, WZ = 0;
  const WM = new THREE.Matrix4(), WM2 = new THREE.Matrix4(), WV = new THREE.Vector3();
  const showKart = (r, k, dt, t) => {
    const falling = k.out > OUT_T / 2, gone = k.out > 0;
    const fast = k.boost > 0 || k.gold > 0 || k.mini > 0 || k.pad > 0, hot = k.boost > 0 || k.gold > 0, mn = !hot && k.mini > 0 ? k.miniL : 0;
    // Entre dos pasos de la simulación se dibuja el punto intermedio: si no, cuando la pantalla no va justo a 60 fps
    // el kart avanza unas veces un paso y otras dos (o ninguno) y se le ve ir a tirones.
    let kx = k.x, ky = k.y, kz = k.z, kh = k.h, ksl = k.slide, ksp = k.spin;
    if (alpha < 1) {
      const dx = kx - r.x0, dz = kz - r.z0;
      if (dx * dx + dz * dz < 4) {   // un salto mayor es una reaparición: ahí no se interpola
        kx = r.x0 + dx * alpha; ky = r.y0 + (ky - r.y0) * alpha; kz = r.z0 + dz * alpha;
        kh = r.h0 + wrapA(kh - r.h0) * alpha; ksl = r.s0 + (ksl - r.s0) * alpha; ksp = r.p0 + (ksp - r.p0) * alpha;
      }
    }
    // Rasantes: en el suelo el kart sigue la pista; si la pista cae más deprisa de lo que cae él (el borde de una rampa), vuela hasta volver a tocarla.
    // Es solo dibujo: en la simulación va siempre pegado al suelo, así que el salto ni quita ni da nada.
    const road = ky, jump = (kx - r.wx) ** 2 + (kz - r.wz) ** 2 > 16;
    if (gone || jump || !(dt > 1e-4)) { if (gone || jump) { r.yr = r.yk = road; r.vy = 0; r.air = 0; } }
    else {
      const vr = clamp((road - r.yr) / dt, -10, 9), G9 = 19;
      if (r.air > 0) {
        r.vy -= G9 * dt; r.yk += r.vy * dt;
        if (r.yk <= road) {
          const hit = Math.max(0, vr - r.vy);
          r.yk = road; r.vy = vr;
          if (hit > 2) { r.bv -= Math.min(2.6, hit * 0.42); r.sq = -Math.min(0.2, hit * 0.035); r.sqV = 0; r.land = hit; }
        }
      } else {
        const free = r.yk + (r.vy - G9 * dt) * dt;
        if (free > road + 0.004 && k.v > 9) {
          // En la rampa grande se sale volando de verdad: pirueta, brazos arriba y fuegos a los lados
          if (r.vy > 5.2 && !r.trick) { r.vy *= 1.28; r.trick = 1e-6; r.trickK = Math.random() < 0.5 ? 0 : 1; r.cheer = 1.2; const c = PARTY[Math.floor(Math.random() * PARTY.length)]; for (const q of [-1, 1]) { const w = trackPoint(T, k.s, q * (EDGE - 0.4)); fx.sparks(w.x, w.y + 0.4, w.z, '#fff3a0', c, 12, 4, 11, 0.8, 0.1); } fx.ring(kx, ky + 0.1, kz, 0.6, 4, 0.5, '#ffd23f'); if (human(k.i)) { sfx.kwhoosh?.(); const v = viewOf(k.i); if (v) v.fovK = 7; } }
          r.vy -= G9 * dt; r.yk = free;
        } else { r.yk = road; r.vy = vr; }
      }
      r.yr = road; r.air = r.yk - road;
    }
    const air = r.air > 0.12;
    r.rx = kx; r.ry = road + r.air * 0.5; r.rz = kz; r.rh = kh; r.rs = ksl;
    if (night) night.beam(rig.indexOf(r), kx, kz, kh + ksl, !gone);
    const fwx = Math.sin(kh), fwz = Math.cos(kh), sb = Math.sin(kh + ksl), cb = Math.cos(kh + ksl);
    const zone = T.zone[k.idx], amb = fx.amb, drv = fx.drv, E = r.e;
    // Un punto de la carrocería (izquierda/derecha, delante/detrás) puesto en el mundo
    const at = (lx, lz) => { WX = kx + lx * cb + lz * sb; WZ = kz - lx * sb + lz * cb; };
    if (r.land) { const n = Math.round(3 + r.land); at(0, -0.7); fx.puff(WX, ky + 0.12, WZ, DUST[zone][0], n, 3, 1.4, 0.4, 0.2, 3); if (human(k.i)) sfx.hop?.(); r.land = 0; }
    // --- Muelles: estirón al salir con turbo, saltito al empezar a derrapar y bote en los golpes y en el arcén
    for (let n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; n > 0; n--) {   // a pasos cortos: con fotogramas largos no se disparan
      r.sqV += (-170 * r.sq - 13 * r.sqV) * h; r.sq += r.sqV * h;
      r.bv += (-240 * r.by - 15 * r.bv) * h; r.by += r.bv * h;
    }
    if (r.hop > 0) {
      r.hop += dt / 0.27;
      if (r.hop >= 1) { r.hop = 0; r.sq = -0.07; r.sqV = 0; if (!gone) { at(0, -0.8); fx.puff(WX, ky + 0.15, WZ, DUST[zone][0], 4, 2.5, 1.2, 0.35, 0.18, 3); } }
    }
    if (k.off && k.v > 5 && !gone) { E[7] += dt * 9; if (E[7] >= 1) { E[7] = 0; r.bv += 1.1 + Math.random() * 1.3; } }
    else if (zone === 3 && k.v > 8 && !gone) { E[7] += dt * k.v * 0.5; if (E[7] >= 1) { E[7] = 0; r.bv += 0.5; } }   // los tablones del puente
    r.cheer = Math.max(0, r.cheer - dt); r.cheerCd = Math.max(0, r.cheerCd - dt); r.bubK = Math.max(0, r.bubK - dt * 3);
    // Adelanta a otro: suelta el volante un momento y lo celebra
    if (phase === 'race' && !race.free && !k.fin && r.place0 && k.place < r.place0 && race.t > 4 && r.cheerCd <= 0 && k.stun <= 0 && !gone) { r.cheer = 0.9; r.cheerCd = 3.5; }
    r.place0 = k.place;
    const hopY = r.hop > 0 ? Math.sin(r.hop * Math.PI) * 0.34 : 0;
    if (r.trick) { r.trick += dt / 0.85; if (r.trick >= 1 && !air) r.trick = 0; } const tq = clamp(r.trick, 0, 1), tk = tq * tq * (3 - 2 * tq) * Math.PI * 2;
    // Aplastado: baja de golpe con un muelle y, al acabar, vuelve a hincharse
    r.flatV += ((k.flat > 0 ? 1 : 0) - r.flat) * 260 * Math.min(0.03, dt) - r.flatV * Math.min(1, 15 * dt); r.flat = clamp(r.flat + r.flatV * dt, -0.25, 1.15);
    r.g.position.set(kx, ky + r.air - (falling ? 7 * k.fall * k.fall : 0), kz);
    r.g.rotation.y = kh;
    const stunP = k.stun > 0 ? 1 - k.stun : 0;   // de 0 a 1 mientras dura el golpe
    // Cabeceo: el kart se inclina con la cuesta (y en el aire baja el morro poco a poco)
    const inc = gone ? 0 : Math.atan((yAt(T, k.s + 1.1) - yAt(T, k.s - 1.1)) / 2.2) * (k.wrong > 0.2 ? -1 : 1);
    r.pitch += ((air ? clamp(r.vy * 0.03, -0.1, 0.12) : inc) - r.pitch) * Math.min(1, dt * (air ? 5 : 16));
    r.shadow.position.y = 0.05 + Math.abs(inc) * 0.5 - r.air; r.shadow.rotation.x = -Math.PI / 2 - inc;
    r.tilt.rotation.y = ksl + (k.stun > 0 && !r.flip ? ksp : 0) + (r.trickK ? tk : 0);
    r.dk += (k.drift - r.dk) * Math.min(1, dt * 5);   // el derrape entra y sale poco a poco
    r.tilt.rotation.z = k.steer * 0.07 + r.dk * 0.105 + (r.trickK ? 0 : tk);
    r.tilt.rotation.x = (falling ? -k.fall * 2.2 : k.stun > 0 && r.flip ? -stunP * Math.PI * 2 : -r.sq * 0.3) - r.pitch;
    r.tilt.position.y = (k.stun > 0 && r.flip ? Math.sin(stunP * Math.PI) * 1.5 : 0) + hopY + Math.max(-0.06, r.by) + (r.trick && !r.trickK ? Math.sin(tq * Math.PI) * 0.7 : 0);
    r.tilt.scale.set((1 - r.sq * 0.28) * (1 + r.flat * 0.12), (1 - r.sq * 0.45) * (1 - r.flat * 0.7), (1 + r.sq) * (1 - r.flat * 0.12));
    // Ruedas: ruedan justo lo que el kart ha avanzado de un dibujo a otro (en su dirección y con su signo): si está parado, quietas; si
    // va marcha atrás, al revés. Las de atrás patinan un poco al derrapar y al salir con turbo.
    {
      const run = jump ? 0 : (kx - r.wx) * fwx + (kz - r.wz) * fwz;
      r.wx = kx; r.wz = kz;
      r.skid += ((k.drift ? 0.45 : fast ? 0.3 : 0) - r.skid) * Math.min(1, dt * 8);
      const df = run / WHEEL_R, dr = run * (1 + r.skid) / (WHEEL_R * REAR[1]);
      r.wf = wrapA(r.wf + df); r.wr = wrapA(r.wr + dr);
      if (dt > 1e-4) for (const [m, d, a, key] of [[r.fr, df, r.wf, 'pf'], [r.re, dr, r.wr, 'pr']]) {
        const w = Math.abs(d) / dt, u = m.material.userData.u;
        r[key] = wrapA(r[key] + Math.sign(d) * Math.min(Math.abs(d), 17 * dt, 0.6));   // las estelas nunca van tan deprisa que engañen al ojo
        u.uB.value += (clamp((w - 15) / 22, 0, 1) * 0.94 - u.uB.value) * Math.min(1, dt * 14); u.uA.value = wrapA(a - r[key]);
      }
      // Las de delante, además, giran con el volante: se tuercen sobre su sitio (una cizalla) sin mover el eje. En el aire, cuelgan un poco
      const hang = air ? 0.05 : 0;
      WM.makeShear(0, 0, 0, 0, Math.tan(-k.steer * 0.4), 0).multiply(WM2.makeRotationX(r.wf)); r.fr.matrix.copy(WM).setPosition(0, WHEEL_R - hang, 0.84);
      r.re.matrix.makeRotationX(r.wr).scale(WV.set(REAR[0], REAR[1], REAR[1])).setPosition(0, WHEEL_R * REAR[1] - hang, -0.8);
    }
    // Parpadea mientras está protegido tras un golpe o al reaparecer
    const blink = k.prot > 0 && k.stun <= 0 && k.out <= 0 && (t * 6) % 1 > 0.66;
    r.g.visible = !(blink || (k.out > 0 && k.out <= OUT_T / 2 && k.out > OUT_T / 2 - 0.08));
    // --- El animal: se inclina en las curvas, bota, levanta los brazos al adelantar o al llegar y se encoge con los golpes
    const hurt = k.stun > 0 || falling, win = k.fin && k.place === 1;
    const mood = hurt ? -1 : win ? (Math.sin(t * 2.4 + r.ph) > 0.2 ? 2 : 1) : k.fin || r.cheer > 0 || fast ? 1 : 0;
    animateAnimal(r.a, t, 0, mood, 0.3);
    const u = r.a.userData;
    if (hurt) { u.arms[0].rotation.set(0, 0, -2.5 + Math.sin(t * 31) * 0.3); u.arms[1].rotation.set(0, 0, 2.5 + Math.sin(t * 27) * 0.3); }
    else if (k.fin || r.cheer > 0) { u.arms[0].rotation.x = u.arms[1].rotation.x = 0; }   // suelta el volante y saluda
    else { u.arms[0].rotation.set(-1.25, 0, -0.18 + k.steer * 0.25); u.arms[1].rotation.set(-1.25, 0, 0.18 + k.steer * 0.25); }
    r.lean += (k.steer * 0.2 + k.drift * 0.16 - r.lean) * Math.min(1, dt * 9);
    r.a.rotation.z = r.lean;
    r.a.rotation.x = -Math.max(-0.25, r.sq) * 0.6;
    u.head.rotation.y = -k.steer * 0.34 - r.dk * 0.1;
    u.rig.position.y += Math.max(0, r.by) * 1.7 + hopY * 0.35;
    const hitK = k.stun > 0 ? Math.sin(Math.min(1, stunP * 1.2) * Math.PI) : 0;
    r.a.scale.set(0.62 * (1 + hitK * 0.14), 0.62 * (1 - hitK * 0.45), 0.62 * (1 + hitK * 0.14));
    // --- Llama de los escapes: naranja con la guindilla o la cabrita, verde, amarilla o blanca con el turbo del derrape
    r.flame.visible = fast && !falling;
    if (r.flame.visible) {
      const big = hot ? 1 : mn === 3 ? 0.95 : mn === 2 ? 0.8 : 0.66, fl = 0.86 + Math.sin(t * 43 + r.ph) * 0.13 + Math.sin(t * 71) * 0.09;
      r.flame.geometry = k.gold > 0 ? sh.flameMid : hot ? sh.flameHot : mn === 3 ? sh.flameBla : mn === 2 ? sh.flameAma : sh.flameVer;
      r.flame.scale.set(big * (1.12 - fl * 0.14), big * (1.12 - fl * 0.14), big * 1.55 * fl);
    }
    r.bubble.visible = k.shield > 0 && (k.shield > 1.3 || Math.floor(t * 12) % 2 === 0);
    if (r.bubble.visible) r.bubble.scale.setScalar(1.75 * (1 + r.bubK * 0.22) + Math.sin(t * 7) * 0.05);
    dora(r, k.gold > 0 && (k.gold > 1.3 || Math.floor(t * 12) % 2 === 0)); GT.value = t;
    r.stars.forEach((s, n) => {
      s.visible = k.stun > 0;
      if (s.visible) { const a = t * 8 + n * 2.1; s.position.set(Math.cos(a) * 0.78, 2.05 + Math.sin(a * 2) * 0.1, Math.sin(a) * 0.78); s.rotation.set(0, -a * 1.6, 0.3); s.scale.setScalar(0.2 * Math.min(1, k.stun * 5)); }
    });
    const nc = k.item && k.item.k === 'coco' && !(k.item.roll > 0) ? k.item.n : 0;
    r.cocos.forEach((c, n) => { c.visible = n < nc; if (c.visible) { const a = t * 4.5 + n * Math.PI; c.position.set(Math.cos(a) * 1.5, 0.6, Math.sin(a) * 1.5); } });
    r.shadow.visible = !falling;
    r.shadow.scale.set(1.25 - hopY * 0.6, 1.7 - hopY * 0.8, 1);
    if (gone || air || k.fin && k.v < 1) return;
    // --- Lo que va soltando ---
    // Derrape: humo en las dos ruedas de atrás y chispas en la de fuera. El color dice cuánto lleva cargado: blancas el primer segundo,
    // verdes con el turbo corto, amarillas con el largo y blancas con el bueno; en cada paso, un aro de luz del color nuevo
    if (k.drift && k.v > 6 && k.stun <= 0) {
      const ch = clamp(k.driftT / DRIFT_CHARGE, 0, 1), full = k.driftT >= DRIFT_CHARGE;
      const step = driftLevel(k.driftT);
      if (step !== r.dst) { if (step > r.dst) { r.dst = step; fx.ring(kx, ky + 0.07, kz, 0.5, step === 3 ? 2.6 : 1.5, step === 3 ? 0.4 : 0.26, DRIFT_COL[step][1]); } else r.dst = step; }
      E[0] += dt * 15 * drv;
      while (E[0] >= 1) {
        E[0]--; r.alt = -r.alt; at(r.alt * 0.8, -0.78);
        fx.emit(WX + rand(-0.15, 0.15), ky + 0.14, WZ + rand(-0.15, 0.15), -fwx * k.v * 0.1 + rand(-0.6, 0.6), rand(0.5, 1.5), -fwz * k.v * 0.1 + rand(-0.6, 0.6), rand(0.35, 0.6), 0.13, rand(0.3, 0.5), -0.5, 2, '#eef1f8', DUST[zone][0]);
      }
      E[1] += dt * (full ? 46 : 9 + 27 * ch) * drv;
      while (E[1] >= 1) {
        E[1]--; at(k.drift * 0.82, -0.74);
        const lat = k.drift * rand(0.5, 4), c1 = Math.random() < 0.5 ? DRIFT_COL[step][0] : '#ffffff', c2 = DRIFT_COL[step][1];
        fx.emit(WX, ky + 0.1, WZ, -fwx * k.v * 0.22 + cb * lat + rand(-1, 1), rand(1.6, full ? 5.2 : 2.6 + ch), -fwz * k.v * 0.22 - sb * lat + rand(-1, 1), rand(0.24, 0.45), full ? 0.075 : 0.06, 0.02, 12, 0.5, c1, c2, 7.5, ky + 0.03);
      }
      if (full) { E[6] += dt; if (E[6] > 0.32) { E[6] = 0; fx.ring(kx, ky + 0.07, kz, 0.5, 2.1, 0.32, '#ff2f3f'); } }
    }
    if (!k.drift) r.dst = 0;
    // Rodando deprisa por la pista: un hilillo de humo claro en las ruedas de atrás (poco, para que adorne sin tapar)
    if (!k.drift && !k.off && k.v > 9 && k.stun <= 0) {
      E[10] += dt * 9 * drv;
      while (E[10] >= 1) {
        E[10]--; r.alt = -r.alt; at(r.alt * 0.8, -0.82);
        fx.emit(WX + rand(-0.08, 0.08), ky + 0.1, WZ + rand(-0.08, 0.08), -fwx * k.v * 0.05 + rand(-0.25, 0.25), rand(0.25, 0.7), -fwz * k.v * 0.05 + rand(-0.25, 0.25), rand(0.28, 0.42), 0.05, rand(0.15, 0.22), -0.35, 2.2, '#f6f7fb', DUST[zone][0]);
      }
    }
    // Arcén: polvo (o ceniza, hierba, astillas) en las dos ruedas de atrás
    if (k.off && k.v > 5) {
      E[2] += dt * 20 * amb;
      while (E[2] >= 1) {
        E[2]--; r.alt = -r.alt; at(r.alt * 0.8, -0.8);
        fx.emit(WX + rand(-0.2, 0.2), ky + 0.15, WZ + rand(-0.2, 0.2), -fwx * k.v * 0.08 + rand(-0.8, 0.8), rand(0.8, 2), -fwz * k.v * 0.08 + rand(-0.8, 0.8), rand(0.4, 0.75), 0.2, rand(0.5, 0.85), -0.3, 1.6, DUST[zone][0], DUST[zone][1]);
        if (Math.random() < 0.3) fx.emit(WX, ky + 0.12, WZ, -fwx * k.v * 0.2 + rand(-2, 2), rand(2, 4.5), -fwz * k.v * 0.2 + rand(-2, 2), rand(0.4, 0.7), 0.07, 0.05, 14, 0, DUST[zone][1], DUST[zone][1], 0, ky + 0.03);
      }
    }
    // Rozando el quitamiedos: chorro de chispas en el lado que toca
    if (k.rail > 0 && k.v > 4) {
      E[3] += dt * 46 * Math.max(amb, 0.3);
      const i = k.idx, sd = k.d < 0 ? -1 : 1, cx = kx + T.rx[i] * sd * 0.98 - fwx * 0.3, cz = kz + T.rz[i] * sd * 0.98 - fwz * 0.3;
      while (E[3] >= 1) {
        E[3]--;
        fx.emit(cx, ky + 0.5 + rand(-0.12, 0.12), cz, -fwx * k.v * 0.3 - T.rx[i] * sd * rand(0.5, 3.5), rand(1.5, 5), -fwz * k.v * 0.3 - T.rz[i] * sd * rand(0.5, 3.5), rand(0.3, 0.55), 0.07, 0.02, 14, 0.4, Math.random() < 0.5 ? '#fff27a' : '#ffffff', '#ffa51f', 7, ky + 0.03);
      }
      E[9] += dt * 24;
      if (E[9] >= 1) { E[9] = 0; fx.emit(cx + fwx * 0.3, ky + 0.52, cz + fwz * 0.3, fwx * k.v, 0, fwz * k.v, 0.07, rand(0.2, 0.36), 0.08, 0, 0, '#ffffff', '#ffc93a'); }
    }
    // Turbo: lenguas de fuego por los escapes y rayas de aire que el kart deja atrás
    if (fast) {
      E[4] += dt * (hot ? 34 : 20) * amb;
      while (E[4] >= 1) {
        E[4]--; r.alt = -r.alt; at(r.alt * 0.3, -1.55);
        const sp = rand(3, 8);
        fx.emit(WX, ky + 0.5 + r.tilt.position.y, WZ, -sb * sp + rand(-0.8, 0.8), rand(-0.3, 1.2), -cb * sp + rand(-0.8, 0.8), rand(0.16, 0.3), hot || mn === 3 ? 0.11 : 0.085, 0.02, -1, 1.5, k.gold > 0 ? '#ffffff' : mn ? DRIFT_COL[mn][0] : hot ? '#fff3a0' : '#ffffff', k.gold > 0 ? '#ffc02f' : mn ? DRIFT_COL[mn][1] : hot ? '#ff3d1f' : '#3f8cff', 2.6);
      }
      E[5] += dt * 14 * amb;
      while (E[5] >= 1) {
        E[5]--;
        const lat = rand(1.3, 3.4) * (Math.random() < 0.5 ? -1 : 1), ahead = rand(5, 20);
        fx.emit(kx + fwx * ahead + fwz * lat, ky + rand(0.3, 2.6), kz + fwz * ahead - fwx * lat, fwx * 0.6, 0, fwz * 0.6, 0.34, 0.035, 0.03, 0, 0, '#ffffff', k.gold > 0 ? '#ffe9a0' : '#dff4ff', 70);
      }
    }
    // Cabrita dorada: va soltando brillos
    if (k.gold > 0) {
      E[8] += dt * 16 * amb;
      while (E[8] >= 1) { E[8]--; fx.emit(kx + rand(-1, 1), ky + rand(0.3, 1.9), kz + rand(-1, 1), rand(-0.5, 0.5), rand(0.8, 2.2), rand(-0.5, 0.5), rand(0.35, 0.6), 0.12, 0.03, -0.5, 0.5, '#ffffff', '#ffd23f'); }
    }
  };
  const RN = 9;   // pasos de la ruleta de objetos
  const showView = (v, dt, t) => {
    const k = race.karts[v.i], kr = rig[v.i];
    const tgt = kr.rh + kr.rs * 0.45;
    if (!v.init) { v.init = true; v.snap = true; }
    if (!(k.out > OUT_T / 2) && dt > 1e-4) {
      // La cámara sigue al kart con retraso, pero con la solución exacta del filtro para un objetivo que se mueve:
      // así la distancia al kart es la misma a 60 que a 15 fps y no da tirones cuando los fotogramas salen desiguales.
      const jump = v.snap || (kr.rx - v.kx0) * (kr.rx - v.kx0) + (kr.rz - v.kz0) * (kr.rz - v.kz0) > 36;   // reaparición o cambio de kart: sin transición
      if (jump) v.ch = tgt;
      else { const a = Math.exp(-dt / CAM_TH), m = CAM_TH * (1 - a) / dt; v.ch = tgt + wrapA(v.ch - v.tg0) * a - wrapA(tgt - v.tg0) * m; }
      v.tg0 = tgt; v.kx0 = kr.rx; v.kz0 = kr.rz;
      const fx2 = Math.sin(v.ch), fz = Math.cos(v.ch), tall = v.cam.aspect < 1.25;
      const D = tall ? 7.4 : 6.6, Hc = tall ? 3.9 : 3.1;
      P0.set(kr.rx - fx2 * D, kr.ry + Hc, kr.rz - fz * D);
      P1.set(kr.rx + fx2 * 4.5, kr.ry + 1.2, kr.rz + fz * 4.5);
      if (jump) { v.from.copy(P0); v.look.copy(P1); v.snap = false; }
      else {
        const a = Math.exp(-dt / CAM_TP), m = CAM_TP * (1 - a) / dt, F = v.from, L = v.look, A = v.g0, B = v.g1;
        F.set(P0.x + (F.x - A.x) * a - (P0.x - A.x) * m, P0.y + (F.y - A.y) * a - (P0.y - A.y) * m, P0.z + (F.z - A.z) * a - (P0.z - A.z) * m);
        L.set(P1.x + (L.x - B.x) * a - (P1.x - B.x) * m, P1.y + (L.y - B.y) * a - (P1.y - B.y) * m, P1.z + (L.z - B.z) * a - (P1.z - B.z) * m);
      }
      v.g0.copy(P0); v.g1.copy(P1);
    }
    v.shake = Math.max(0, v.shake - dt);
    v.cam.position.copy(v.from);
    if (v.shake > 0) {
      // Temblor en dos ejes, con un poco de balanceo
      const a = v.shake, sx = Math.sin(t * 47) * 0.2 * a;
      v.cam.position.y += Math.sin(t * 61) * 0.18 * a; v.cam.position.x += Math.cos(v.ch) * sx; v.cam.position.z -= Math.sin(v.ch) * sx;
    }
    v.cam.lookAt(v.look);
    if (v.shake > 0) v.cam.rotateZ(Math.sin(t * 53) * 0.04 * v.shake);
    const fast = k.boost > 0 || k.gold > 0 || k.mini > 0 || k.pad > 0;
    v.fovK *= Math.max(0, 1 - dt * 3.2);
    // Cuanto más corre, más se abre el objetivo; con el turbo, un tirón más
    const vk = clamp(k.v / VMAX, 0, 1.4), quick = k.out > 0 ? 0 : clamp((vk - 0.5) / 0.5, 0, 1);
    const fov = v.fov0 + 5 * quick * quick + (k.boost > 0 || k.gold > 0 ? 8 : k.mini > 0 || k.pad > 0 ? 5 : 0) + v.fovK;
    if (Math.abs(fov - v.fov) > 0.05) { v.fov += (fov - v.fov) * Math.min(1, dt * 6); v.cam.fov = v.fov; v.cam.updateProjectionMatrix(); }
    // Marcador de la vista (solo se toca lo que cambia)
    const K = v.key, set = (name, val, fn) => { if (K[name] !== val) { K[name] = val; fn(val); } };
    set('pos', race.free || phase === 'intro' ? '' : ord(k.place), (x) => { v.pos.textContent = x; v.pos.className = 'pos' + (k.place === 1 ? ' p1' : ''); });
    // El puesto da un salto al ganar una posición y se encoge al perderla
    if (phase === 'race' && !race.free && !k.fin && v.place0 && k.place !== v.place0) { pop(v.pos, k.place < v.place0 ? 'up' : 'dn', 'up dn'); if (k.place < v.place0 && race.t > 4) sfx.kpass?.(); }
    v.place0 = k.place;
    set('lap', race.free ? 'Ensayo' : k.fin ? 'Meta' : `Vuelta ${k.lap}/${laps}`, (x) => { v.nm.textContent = x; if (phase === 'race' && !race.free) pop(v.nm, 'pop'); });
    // Rayas de velocidad: las del turbo salen con cualquier calidad; a tope sin turbo, unas muy suaves (no con la calidad baja)
    v.top = vk > (v.top ? 0.9 : 0.95) && Q.lvl < 3 && phase === 'race';
    set('spd', k.out > 0 ? 0 : fast ? 2 : v.top ? 1 : 0, (x) => { v.spdEl.className = 'spd' + (x === 2 ? ' on' : x ? ' soft' : ''); });
    // Objeto: al coger la caja gira una ruleta que va frenando y se para en el que toca
    const it = k.item, rolling = !!it && it.roll > 0;
    let shown = it ? it.k : '';
    if (rolling) {
      if (!v.rollOn) { v.rollOn = true; v.roll0 = it.roll; v.rollN = -1; }
      const pr = 1 - clamp(it.roll / v.roll0, 0, 1), at = RN * (1 - (1 - pr) * (1 - pr)), n = Math.min(RN - 1, Math.floor(at)), fr = at - n;
      shown = ITEMS[(ITEMS.indexOf(it.k) + (RN - 1 - n) * 5) % ITEMS.length];
      const last = n === RN - 1, ry = last ? (fr - 1) * 42 : (fr - 0.5) * 84, ro = last ? 0.35 + fr * 0.65 : 1 - Math.abs(fr - 0.5) * 1.5;
      v.itI.style.setProperty('--ry', `${ry.toFixed(1)}%`); v.itI.style.setProperty('--ro', ro.toFixed(2));
      if (n !== v.rollN) { v.rollN = n; if (person(rig[v.i].p)) sfx.kroul?.(n / (RN - 1)); }
    } else if (v.rollOn) {
      v.rollOn = false;
      v.itI.style.removeProperty('--ry'); v.itI.style.removeProperty('--ro');
      if (it) pop(v.it, 'land');
    }
    const two = !!it && !rolling && it.n === 2;   // con dos unidades se ven las dos; al gastar una, queda una
    set('it', shown + (two ? '+' : ''), () => { v.itI.innerHTML = shown ? ICON[shown] + (two ? ICON[shown] : '') : ''; });
    set('itn', it && !rolling && it.n > 2 ? `×${it.n}` : '', (x) => { v.itB.textContent = x; });
    set('ith', it && !rolling ? 1 : 0, (x) => v.it.classList.toggle('has', !!x));
    set('itr', rolling ? 1 : 0, (x) => v.it.classList.toggle('roll', !!x));
    // Semáforo de la salida: una luz roja por cada número de la cuenta y, con el «¡YA!», todas en verde
    set('sem', phase === 'grid' && cd > 0 ? 4 - cd : phase === 'race' && !race.free && race.t < 1.3 ? 9 : 0, (x) => {
      v.semEl.classList.toggle('on', x > 0);
      if (x > 0) [...v.semEl.children].forEach((d, n) => { d.className = x === 9 ? 'g' : n < x ? 'r' : ''; });
    });
    // Barra del derrape: se llena en tres pasos y, llena, hay turbo al soltar
    const dr = k.drift && k.stun <= 0 && k.out <= 0 ? 1 + Math.round(clamp(k.driftT / DRIFT_CHARGE, 0, 1) * 60) : 0;
    set('drf', dr, (x) => { if (x) v.drI.style.transform = `scaleX(${(x - 1) / 60})`; });
    set('drs', dr ? 1 + Math.min(3, Math.floor((dr - 1) / 20)) : 0, (x) => { v.drEl.className = 'drf' + (x ? ` on s${x - 1}` : ''); });
    v.flashT -= dt;
    const auto = k.auto && !k.bot && !k.fin && (phase === 'race' || phase === 'prac');
    const m = phase === 'end' ? null : k.fin ? [`¡Meta! ${ord(k.place)}`, 'gd'] : k.wrong > 1 ? ['¡Vas al revés!', 'bd'] : v.flashT > 0 && v.flash ? v.flash : auto ? ['Piloto automático', ''] : null;
    set('msg', m ? m.join('|') : '', () => { if (m) { v.msgEl.textContent = m[0]; v.msgEl.className = `msg on ${m[1]}`; } else v.msgEl.className = 'msg'; });
    const fade = k.out > 0 ? clamp(k.out > OUT_T / 2 ? (OUT_T - k.out) / (OUT_T / 2) * 1.15 : k.out / (OUT_T / 2) * 1.15, 0, 1) : 0;
    set('fade', Math.round(fade * 25), (x) => { v.fadeEl.style.opacity = x / 25; });
    const milk = k.milk > 0 ? clamp(k.milk / (MILK_T - MILK_FULL), 0, 1) : 0;
    // La leche cae de golpe en la pantalla y, mientras se va, escurre hacia abajo
    if (milk > 0 && !K.milk) pop(v.milkEl, 'splat');
    set('milk', Math.round(milk * 25), (x) => { v.milkEl.style.opacity = x / 25; v.milkEl.style.transform = x && x < 25 ? `translateY(${((25 - x) * 0.3).toFixed(1)}%)` : ''; });
  };

  // Ambiente de cada zona alrededor de quien se ve en pantalla: ascuas y burbujas en la lava, hojas y pavesas de las
  // antorchas en el palmeral, espuma en los pilares del puente… y el humo del volcán, que se ve desde lejos.
  const LEAF = ['#3fa84e', '#7fd66b', '#d9c24a'];
  let volc = 0, sneeze = 5;
  const ambient = (dt) => {
    const a = fx.amb;
    if (a <= 0) return;
    const vp = deco.volcano;
    volc += dt * 1.3 * a;
    while (volc >= 1) { volc--; fx.emit(vp[0] + rand(-3, 3), vp[1], vp[2] + rand(-3, 3), rand(0.8, 2.4), rand(3, 5), rand(-0.9, 0.9), rand(4.5, 6.5), 3, rand(8, 12), -0.1, 0.1, '#2c2230', '#6f6478'); }
    sneeze -= dt;
    if (sneeze <= 0) {
      sneeze = rand(7, 11);
      for (let n = 0; n < 5; n++) fx.emit(vp[0] + rand(-4, 4), vp[1] + rand(0, 3), vp[2] + rand(-4, 4), rand(-3, 5), rand(7, 12), rand(-3, 3), rand(3, 4.5), 4, rand(9, 13), 1.2, 0.5, '#241b28', '#7a6f84');
      for (let n = 0; n < 7; n++) fx.emit(vp[0] + rand(-2, 2), vp[1], vp[2] + rand(-2, 2), rand(-9, 9), rand(14, 24), rand(-9, 9), rand(2.4, 3.4), rand(1.4, 2.2), 0.6, 13, 0, '#ffd23f', '#ff3d1f');
    }
    for (const v of views) {
      const k = race.karts[v.i], j = (k.idx + 3 + ((Math.random() * 24) | 0)) % T.N, z = T.zone[j], sd = Math.random() < 0.5 ? -1 : 1, E = v.e || (v.e = [0, 0, 0, 0, 0]);
      if (z === 1) {
        const d = sd * ((sd < 0 ? EG.L[j] : EG.R[j]) + 1.5 + Math.random() * 15), x = T.x[j] + T.rx[j] * d, zz = T.z[j] + T.rz[j] * d;
        E[0] += dt * 11 * a;
        while (E[0] >= 1) { E[0]--; fx.emit(x + rand(-3, 3), -DROP + 0.1, zz + rand(-3, 3), rand(-0.6, 0.6), rand(2.2, 4.6), rand(-0.6, 0.6), rand(1.3, 2.3), rand(0.1, 0.18), 0.03, -0.7, 0.3, '#ffe08a', '#ff3d1f', 1.7); }
        E[1] += dt * 2.4 * a;
        if (E[1] >= 1) { E[1] = 0; fx.emit(x, -DROP + 0.05, zz, 0, 0.3, 0, rand(0.7, 1), 0.2, rand(0.6, 1.15), 0, 0, '#ff8a1f', '#ffe08a'); }
        E[2] += dt * 1.1 * a;
        if (E[2] >= 1) { E[2] = 0; fx.emit(x, -DROP + 0.4, zz, rand(-0.4, 0.4), rand(2, 3.2), rand(-0.4, 0.4), rand(2.2, 3), 0.7, rand(2, 3.1), -0.2, 0.2, '#4a3f52', '#8d8496'); }
      } else if (z === 2) {
        E[3] += dt * 2.6 * a;
        if (E[3] >= 1) { E[3] = 0; const d = rand(-EDGE - 9, EDGE + 9); fx.conf(T.x[j] + T.rx[j] * d, rand(4.5, 8), T.z[j] + T.rz[j] * d, LEAF, 1, 0.9, 0.2, 4.2, 0.34, 2.4, Math.abs(d) < EDGE ? T.y[j] + 0.03 : -DROP + 0.03); }
      } else if (z === 3 && deco.pillars.length) {
        E[4] += dt * 8 * a;
        if (E[4] >= 1) { E[4] = 0; const p = deco.pillars[(Math.random() * deco.pillars.length) | 0]; if ((p[0] - k.x) ** 2 + (p[1] - k.z) ** 2 < 2500) fx.puff(p[0] + rand(-0.6, 0.6), -DROP + 0.05, p[1] + rand(-0.6, 0.6), '#ffffff', 2, 1.6, 2.6, 0.55, 0.2, 7); }
      }
      // Pavesas de las antorchas cercanas
      if (deco.torches.length) {
        const p = deco.torches[(Math.random() * deco.torches.length) | 0];
        if (Math.random() < dt * 28 * a && (p[0] - k.x) ** 2 + (p[2] - k.z) ** 2 < 3600) fx.emit(p[0] + rand(-0.12, 0.12), p[1], p[2] + rand(-0.12, 0.12), rand(-0.4, 0.4), rand(1.2, 2.6), rand(-0.4, 0.4), rand(0.4, 0.8), rand(0.09, 0.15), 0.02, -0.6, 0.4, '#fff3a0', '#ff5a1f', 1.5);
      }
    }
  };

  // El decorado que se mueve: espuma del mar, lava que late, nubes, gaviotas y el público dando botes
  const crowdY = deco.crowd.map((c) => c[1]);
  let hype = 0.3, rivE = 0, rivJ = 1, rivS = 1;
  const scenery = (dt, t) => {
    WT.value = t;
    // Río de lava: la corriente baja sin parar; cerca del cruce saltan pavesas del cauce (no de debajo de la calzada)
    river.material.map.offset.y = -((t * 0.3) % 1);
    if (fx.amb > 0 && near(RIVER.c[0], RIVER.c[1], 85)) {
      rivE += dt * 14 * fx.amb;
      while (rivE >= 1) {
        rivE--;
        const p = RIVER.pts[(Math.random() * RIVER.pts.length) | 0];
        if (Math.hypot(p[0] - RIVER.c[0], p[1] - RIVER.c[1]) < 10) continue;
        fx.emit(p[0] + rand(-2, 2), -DROP + 0.2, p[1] + rand(-2, 2), rand(-0.4, 0.4), rand(1.4, 3.6), rand(-0.4, 0.4), rand(0.5, 1.1), rand(0.08, 0.14), 0.02, -0.4, 0.3, '#fff3a0', '#ff5a14');
      }
      // llamitas en las brasas de los cuatro postes
      for (const b of deco.braziers) if (Math.random() < dt * 9 * fx.amb) fx.emit(b[0] + rand(-0.2, 0.2), b[1], b[2] + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(1, 2.2), rand(-0.3, 0.3), rand(0.3, 0.6), rand(0.16, 0.26), 0.03, -0.6, 0.4, '#fff3a0', '#ff5a14');
    }
    // …y cada poco salta un chorro de lava a un lado del puente (se alternan): sube por encima de la calzada y vuelve a caer
    rivJ -= dt;
    if (rivJ <= 0 && near(RIVER.c[0], RIVER.c[1], 130)) {
      rivJ = rand(0.9, 1.9); rivS = -rivS;
      const j = RIVER.jets[rivS > 0 ? 0 : 1], n = Math.round(13 * Math.max(fx.k, 0.4));
      for (let q = 0; q < n; q++) fx.emit(j[0] + rand(-0.7, 0.7), -DROP + 0.3, j[1] + rand(-0.7, 0.7), rand(-1.4, 1.4), rand(8.5, 13.5), rand(-1.4, 1.4), rand(1, 1.6), rand(0.24, 0.44), 0.12, 15, 0.15, '#fff3a0', '#ff5a14');
      fx.ring(j[0], -DROP + 0.1, j[1], 0.5, 3.4, 0.5, '#ffd23f');
    }
    sky.rotation.y = t * 0.004;
    for (let n = 0; n < 3 && gulls.visible; n++) {
      // Cada gaviota da vueltas sobre la playa; unas aletean y otras planean un rato
      const a = t * (0.3 + n * 0.05) + n * 2.1, R = 20 + n * 7, cx = T.x[0] + (n - 1) * 46, cz = T.z[0] + 6 - n * 5, flap = Math.sin(t * (6.5 + n) + n * 2), glide = Math.sin(t * 0.7 + n * 1.9) > 0.55;
      O3.position.set(cx + Math.cos(a) * R, 15 + n * 3.5 + Math.sin(t * 0.8 + n) * 1.6, cz + Math.sin(a) * R);
      O3.rotation.set(0, -a, 0.25); O3.scale.set(1.7, 1.7 * (glide ? 0.5 : flap), 1.7); O3.updateMatrix();
      gulls.setMatrixAt(n, O3.matrix);
    }
    gulls.instanceMatrix.needsUpdate = true;
    // El público se anima cuando hay karts cerca de la meta (y en la salida y la llegada)
    let want = phase === 'grid' || phase === 'end' || cine.on ? 1 : 0.25;
    for (const k of race.karts) { const ds = Math.min(k.s, T.L - k.s); if (ds < 70) want = 1; }
    hype += (want - hype) * Math.min(1, dt * 2.5);
    const A = crowd.instanceMatrix.array;
    for (let i = 0; i < crowd.count; i++) { const c = deco.crowd[i]; A[i * 16 + 13] = crowdY[i] + Math.abs(Math.sin(t * (4.2 + (i % 5) * 0.5) + c[5])) * 0.42 * hype * c[6]; }
    crowd.instanceMatrix.needsUpdate = true;
  };

  stage.frame = (dt0) => {
    // Tiempo de reloj entre fotogramas. Un parón largo (pestaña oculta, tablet bloqueada) no se recupera: se descarta lo que pase de un cuarto de segundo.
    const now = performance.now();
    let dt = lastNow ? (now - lastNow) / 1000 : dt0;
    lastNow = now;
    if (!(dt > 0)) dt = 0; else if (dt > MAX_DT) dt = MAX_DT;
    clock += dt;
    const t = clock;
    quality(dt);
    TIME.value = t;
    if (phase === 'prac' || phase === 'race' || phase === 'grid') {
      // La simulación va siempre a pasos de 1/60 s y da los que hagan falta para seguir al reloj, vaya la pantalla a 60, a 20 o a 8 fps.
      const fast = MGDBG.ktspeed || 1, max = Math.ceil(MAX_DT / STEP + 1) * fast;   // ktspeed: solo para las pruebas (carrera a cámara rápida)
      acc += dt * fast;
      let n = 0;
      while (acc >= STEP && n < max) {
        // Se guarda dónde estaba cada kart antes del paso, para dibujarlo entre un paso y el siguiente
        for (let i = 0; i < rig.length; i++) { const k = race.karts[i], r = rig[i]; r.x0 = k.x; r.y0 = k.y; r.z0 = k.z; r.h0 = k.h; r.s0 = k.slide; r.p0 = k.spin; }
        race.step(STEP); acc -= STEP; n++; onEvents();
      }
      if (acc >= STEP) acc = 0;
      alpha = fast === 1 ? acc / STEP : 1;
    } else alpha = 1;
    // Quien tiene el móvil callado 3 s (pantalla apagada, sin red…) pasa a piloto automático hasta que vuelva
    if (phase === 'race' || phase === 'prac') {
      const now = performance.now();
      for (const r of humans) { const k = race.karts[rig.indexOf(r)], sn = seen.get(r.p.id); if (!k.auto && !k.fin && now - sn.last > 3000) pilot(k); }
    }
    race.karts.forEach((k, i) => showKart(rig[i], k, dt, t));
    // Sin jugadores con móvil se sigue al que va primero
    if (!humans.length) { const lead = race.karts.find((k) => k.place === 1) || race.karts[0]; if (views[0].i !== lead.i && Math.floor(t) % 5 === 0) { views[0].i = lead.i; views[0].r = rig[lead.i]; views[0].init = false; } }
    for (const v of views) showView(v, dt, t);
    // Cajas: flotan, giran y, al reaparecer, salen de golpe girando más deprisa
    race.boxes.forEach((b, i) => {
      if (b.t > 0) boxPop[i] = 0; else boxPop[i] = Math.min(1, boxPop[i] + dt * 3.4);
      // Recién cogida: medio segundo subiendo y girando cada vez más deprisa; arriba encoge de golpe y estalla
      let up = boxUp[i];
      if (up > 0) {
        up = boxUp[i] = up + dt / 0.46;
        if (up >= 1) {
          up = boxUp[i] = 0;
          const y = b.y + 1.25 + BOX_RISE;
          if (near(b.x, b.z, 60)) {
            fx.conf(b.x, y, b.z, ['#ff8a1f', '#ff4056', '#8fd63a', '#ffc928', '#9b4dff'], 12, 5, 5, 0.9, 0.3, 16, b.y + 0.05, 0.7);
            fx.sparks(b.x, y, b.z, '#fff3a0', '#ffb020', 9, 6, 5, 0.4, 0.07);
            fx.puff(b.x, y, b.z, '#fff3a0', 5, 2.5, 2, 0.35, 0.13, 3);
          }
        }
      }
      const pp = boxPop[i];
      if (up > 0) {
        const e2 = 1 - (1 - up) * (1 - up), s = up < 0.72 ? 1 + up * 0.3 : Math.max(0.001, (1 - up) / 0.28 * 1.22);
        O3.position.set(b.x, b.y + 1.25 + e2 * BOX_RISE, b.z); O3.rotation.set(0.18, t * 1.3 + i * 0.7 + up * up * 15, 0); O3.scale.setScalar(s);
      } else {
        const s = pp <= 0 ? 0.001 : 1.12 * pp * (1 + Math.sin(pp * Math.PI) * 0.45), tw = (1 - pp) * (1 - pp) * 7;
        O3.position.set(b.x, b.y + 1.25 + Math.sin(t * 2.4 + i) * 0.14, b.z); O3.rotation.set(Math.sin(t * 1.7 + i) * 0.16, t * 1.3 + i * 0.7 + tw, Math.cos(t * 1.4 + i) * 0.12); O3.scale.setScalar(s);
      }
      O3.updateMatrix();
      boxes.setMatrixAt(i, O3.matrix);
      O3.position.set(b.x, b.y + 0.06, b.z); O3.rotation.set(-Math.PI / 2, 0, 0); O3.scale.setScalar(up > 0 ? Math.max(0.001, 0.78 * (1 - up)) : pp <= 0 ? 0.001 : 0.78 * pp * (1 - Math.sin(t * 2.4 + i) * 0.1)); O3.updateMatrix();
      boxSh.setMatrixAt(i, O3.matrix);
    });
    boxes.instanceMatrix.needsUpdate = true; boxSh.instanceMatrix.needsUpdate = true;
    // Charcos de miel y guindillas del suelo
    for (const g of race.ground) {
      let o = gfx.get(g.id);
      if (!o) { o = groundMesh(g.k); o.position.set(g.x, g.y, g.z); o.rotation.y = Math.random() * 6; world.add(o); gfx.set(g.id, o); o.userData.t0 = t; }
      if (g.k === 'banana') {
        // Cae aplastándose, y luego se mece un poco y suelta un brillo cada tanto para que se vea venir
        const b = o.userData.b, a = t - o.userData.t0, q = Math.exp(-a * 5) * Math.cos(a * 19) * 0.45, w = Math.sin(t * 2.6 + g.id * 1.7);
        b.scale.set(1 + q * 0.5, 1 - q + w * 0.03, 1 + q * 0.5); b.rotation.set(w * 0.05, 0, Math.sin(t * 2.1 + g.id) * 0.06);
        const n = Math.floor(t * 0.7 + g.id * 0.37); if (o.userData.n !== n) { if (o.userData.n !== undefined && fx.amb > 0) { const y = g.y + 0.62, c = Math.random() * 6; for (let m = 0; m < 3; m++) fx.emit(g.x + Math.cos(c + m * 2) * 0.3, y, g.z + Math.sin(c + m * 2) * 0.3, 0, 0.5, 0, 0.34, 0.075, 0.02, 0, 0, '#ffffff', '#ffe98a', 2.4); } o.userData.n = n; }
      }
      if (g.k === 'chili') { o.rotation.y += dt * 3; o.position.y = g.y + 0.2 + Math.sin(t * 5 + g.id) * 0.12; o.visible = g.life > 2 || Math.floor(t * 10) % 2 === 0; }
    }
    if (gfx.size > race.ground.length) for (const [id, o] of gfx) if (!race.ground.some((g) => g.id === id)) { world.remove(o); gfx.delete(id); }
    // Cocos
    for (const c of race.cocos) {
      let o = cfx.get(c.id);
      if (!o) { o = new THREE.Mesh(sh.ball, sh.coco); o.scale.setScalar(0.55); world.add(o); cfx.set(c.id, o); }
      const back = (1 - alpha) * STEP;
      o.position.set(c.x - c.vx * back, c.y + 0.55, c.z - c.vz * back); o.rotation.x = c.rot; o.rotation.z = c.rot * 0.7;
    }
    if (cfx.size > race.cocos.length) for (const [id, o] of cfx) if (!race.cocos.some((c) => c.id === id)) { world.remove(o); cfx.delete(id); }
    if (cine.tick) cine.tick();
    drawSem(phase === 'grid' && cd > 0 ? 4 - cd : phase === 'race' && !race.free && race.t < 3 ? 9 : 0);
    ambient(dt);
    scenery(dt, t);
    fx.step(dt);
    mapT -= dt;
    if (mapT <= 0) { mapT = 0.1; drawMap(); }
  };
  const clearItems = () => { for (const o of gfx.values()) world.remove(o); gfx.clear(); for (const o of cfx.values()) world.remove(o); cfx.clear(); };
  const newRace = (opt) => {
    race = new Race(defs, { ...opt, lv });
    laps = race.laps; finOrder = []; endLeft = -1; acc = 0;
    clearItems();
    for (const v of views) { v.init = false; v.flash = null; v.flashT = 0; v.place0 = 0; v.rollOn = false; v.shake = 0; v.fovK = 0; v.itI.style.removeProperty('--ry'); v.itI.style.removeProperty('--ro'); }
    for (const r of rig) { r.flip = 0; r.g.visible = true; r.sq = r.sqV = r.hop = r.by = r.bv = r.cheer = r.cheerCd = r.bubK = r.place0 = r.vy = r.air = r.pitch = r.skid = 0; r.e.fill(0); }
    race.karts.forEach((k, i) => { const r = rig[i]; r.x0 = r.rx = k.x; r.y0 = r.ry = r.yr = r.yk = k.y; r.z0 = r.rz = k.z; r.wx = k.x; r.wz = k.z; r.h0 = r.rh = k.h; r.s0 = r.rs = 0; r.p0 = 0; if (away.has(r.p.id)) pilot(k); });
    alpha = 1;
    touch();
  };
  if (MGDBG.dbg) MGDBG.dbg.kt = { hgt, field, fAt, race: () => race, rig, views, phase: () => phase, Q, T, stage, sceneryN, fx, cine };

  // ---------- Planos de las cinemáticas ----------
  const ZNAME = ['Playa Chancleta', 'Volcán Estornudo', 'Palmeral Enredado', 'Puente Tembleque'];
  const C0 = new THREE.Vector3(), C1 = new THREE.Vector3();
  const avgAt = (s, span, out) => { out.set(0, 0, 0); for (let n = -3; n <= 3; n++) { const p = trackPoint(T, s + n * span / 6); out.x += p.x; out.y += p.y; out.z += p.z; } return out.multiplyScalar(1 / 7); };
  // Una pasada: la cámara vuela sobre la pista de s0 a s1 (con el recorrido suavizado, para que no dé bandazos),
  // mirando hacia delante, y rotula cada zona según va entrando en ella
  const flyover = async (s0, s1, secs, hold = 0) => {
    let zShown = -1;
    lens(52);
    await shot(secs + hold, (u0) => {
      // «hold»: al principio casi no avanza (da tiempo a que se abra el telón del minijuego)
      const tt = u0 * (secs + hold), u = clamp((tt - hold) / secs, 0, 1), e = u * u * (3 - 2 * u), s = s0 - 7 * (1 - Math.min(1, tt / Math.max(0.01, hold))) + (s1 - s0) * (0.35 * u + 0.65 * e);
      avgAt(s, 50, C0); avgAt(s + 38, 30, C1);
      const dx = C1.x - C0.x, dz = C1.z - C0.z, dl = Math.hypot(dx, dz) || 1;
      cine.cam.position.set(C0.x - dz / dl * 5, C0.y + 10.5 - 2.5 * e, C0.z + dx / dl * 5);
      cine.cam.lookAt(C1.x, C1.y + 1.2, C1.z);
      const z = T.zone[sOf(s + 45)];
      if (z !== zShown) { zShown = z; caption(`Zona ${z + 1} de 4`, ZNAME[z], 1.5); sfx.kwhoosh?.(); }
    });
  };
  // Parrilla: la cámara pasa por delante de los karts, de un lado al otro, y cada animal saluda cuando le toca
  const gridShow = async () => {
    cineOn(true, true);
    lens(46);
    caption('Sale delante quien menos monedas tiene', 'Parrilla de salida', 2.7);
    [0, 2, 1, 3].forEach((i, n) => setTimeout(() => { if (rig[i] && cine.on) rig[i].cheer = 1.25; }, 220 + n * 480));
    await shot(2.7, (u) => {
      const e = u * u * (3 - 2 * u), p = trackPoint(T, T.L + 1.4, -6.8 + 13.6 * e), q = trackPoint(T, T.L - 8.2, -1.2 + 2.4 * e);
      cine.cam.position.set(p.x, p.y + 1.3 + 0.9 * e, p.z);
      cine.cam.lookAt(q.x, q.y + 1.05, q.z);
    });
    cineOn(false);
  };

  // Se preparan ya todos los materiales (también los de los efectos que aún no se ven): así no hay tirones la primera vez que salen
  try { stage.renderer.compile(S, views[0].cam); } catch { /* */ }

  // Lo que queda desde que llega el primero, arriba en el centro
  let finK = ''; const pintaFin = () => { const n = endLeft >= 0 && race.karts.some((k) => !k.fin) ? Math.ceil(endLeft) : -1, k = String(n);
    if (!race.free) marcaMovil(info, info.teams.map((t) => t.ids.map((id) => ord(race.karts[kartOf.get(id)].place)).join(' ')), n >= 0 ? `${n} s` : '', n >= 0);   // en el móvil, el puesto de cada uno
    if (k === finK) return; finK = k; stage.hud.innerHTML = n >= 0 ? `<div class="sc clock hurry">${n} s</div>` : ''; };

  // ---------- Desarrollo ----------
  const trozos = () => nombres(stage, views.map((v) => ({ r: [v.rect.x, v.rect.y, v.rect.w, v.rect.h], pl: [v.r.p], c: v.r.col })));
  const movie = !MGDBG.nocine;   // nocine: solo para las pruebas
  newRace({ free: true });
  const rule = mg.mode === '2v2' ? 'por parejas: 3, 2, 1 y 0 puntos según el puesto, y se suman'
    : mg.mode === '1vN' ? `${info.nmOf(mg.tm[0][0])} va solo: gana si queda ${mg.tm[1].length >= 3 ? '1.º o 2.º' : '1.º'}`
      : 'gana quien llegue antes';
  stage.big('Gran Premio Animal', 'pop'); stage.sub(`${LAPS} vueltas · ${rule}`);
  if (Math.min(innerWidth, innerHeight) > 520 && stage.helpEl.parentElement.clientWidth > 900) stage.help(`◀ ▶ giran · DERRAPE + un lado para derrapar: 1 s, turbo verde; 2 s, amarillo; 3 s, blanco · OBJETO usa lo que lleves`);   // (en un móvil, o con el mando al lado, taparía el puesto y el plano)
  sendLive(true);
  if (movie) {
    // Vuelo de presentación sobre el circuito: una pasada si después hay ensayo y dos si no
    cineOn(true);
    await flyover(-18, 236, 3.2, 0.7);
    if (!mg.prac && stage.alive) { stage.big(''); stage.sub(''); await flyover(884, 1084, 2.6); }
  } else await wait(2800);
  if (mg.prac && stage.alive) {
    // Ensayo: conducción libre, con cajas y objetos, sin vueltas ni meta
    cineOn(false);
    stage.big(''); stage.sub(''); await trozos();
    phase = 'prac';
    race.start();
    touch();
    sendLive(true);
    await practice(stage, info, () => sendLive(), PRAC);
    phase = 'intro';
    await fadeTo(true, 250);
    newRace(MGDBG.ktlaps ? { laps: MGDBG.ktlaps } : undefined);   // ktlaps: solo para las pruebas
    sendLive(true);
    if (movie) cineOn(true, true);
    fadeTo(false, 250);
  } else { stage.big(''); stage.sub(''); newRace(MGDBG.ktlaps ? { laps: MGDBG.ktlaps } : undefined); }
  if (movie && stage.alive) await gridShow();
  cineOn(false);
  phase = 'grid';
  stage.sub(''); await trozos();
  for (cd = 3; cd >= 1 && stage.alive; cd--) {
    stage.big(String(cd), 'pop');
    sfx.count();
    sendLive(true);
    await wait(900);
  }
  cd = 0;
  race.start();
  touch();
  phase = 'race';
  stage.big('¡YA!', 'pop go');
  sfx.go();
  setMusic('karts');
  sendLive(true);
  setTimeout(() => { if (phase === 'race') stage.big(''); }, 900);
  setTimeout(() => { if (phase === 'race') stage.help(''); }, 6000);
  let told = false;
  while (stage.alive && race.phase !== 'done') {
    await wait(100);
    endLeft = race.endAt ? Math.max(0, race.endAt - race.t) : -1; pintaFin();
    if (!told && finOrder.length) {
      told = true;
      const w = rig[finOrder[0]].p.nm;
      stage.sub(race.karts.every((k) => k.fin) ? '' : `¡${w} cruza la meta! Los demás tienen ${END_AFTER} s`);
      setTimeout(() => stage.sub(''), 3200);
    }
    sendLive();
  }
  // ---------- Final ----------
  phase = 'end';
  endLeft = -1; pintaFin();
  musicCut();
  const final = race.place();
  const placeOf = (id) => race.karts[kartOf.get(id)].place;
  const rank = teamRank(mg.mode, mg.tm, placeOf);
  const first = final[0];
  const res = document.createElement('div');
  res.className = 'ktres';
  const gap = (k) => (k.fin ? (k === first ? fmtTime(k.fin) : `+${(k.fin - first.fin).toFixed(1).replace('.', ',')} s`) : 'no llegó');
  let note = '';
  if (mg.mode === '2v2') note = teams.map((tm) => { const l = tm.ids.map((id) => PTS[placeOf(id) - 1] || 0), n = l[0] + l[1]; return `${tm.nm}: ${l.join(' + ')} = ${n} ${n === 1 ? 'punto' : 'puntos'}`; }).join(' · ') + (rank.pos ? ' · ¡Empate!' : '');
  else if (mg.mode === '1vN') note = `${info.nmOf(mg.tm[0][0])} va solo: gana si queda ${mg.tm[1].length >= 3 ? '1.º o 2.º' : '1.º'}`;
  res.innerHTML = `<h3>Llegada</h3>${final.map((k) => `<div><b>${ord(k.place)}</b><i style="--c:${esc(rig[k.i].col)}">${esc(rig[k.i].p.nm)}</i><u>${gap(k)}</u>${mg.mode === '2v2' ? `<b>+${PTS[k.place - 1] || 0}</b>` : ''}</div>`).join('')}${note ? `<p>${esc(note)}</p>` : ''}`;
  stage.big(''); stage.sub(''); stage.help('');
  sendLive(true);
  if (movie && stage.alive) {
    // Ceremonia en la meta: los karts se colocan pasado el arco, por orden de llegada, y la cámara gira alrededor del primero
    await fadeTo(true, 200);
    const spots = [[10.5, 0], [2.8, -5.3], [2.8, 5.3], [-3.5, 0]];
    final.forEach((k, n) => {
      const [s, d] = spots[n] || [-3 - n * 3.5, 0], p = trackPoint(T, s, d);
      Object.assign(k, { x: p.x, y: p.y, z: p.z, h: T.hd[0], idx: sOf(s), s, d, v: 0, steer: 0, slide: 0, spin: 0, stun: 0, out: 0, fall: 0, drift: 0, boost: 0, mini: 0, gold: 0, shield: 0, rail: 0, prot: 0, off: false, item: null });
      rig[k.i].cheer = k.fin ? 99 : 0;
    });
    clearItems();
    cineOn(true, true);
    lens(48);
    const nm = rig[first.i].p.nm, solo = mg.mode !== '2v2' && mg.mode !== '1vN';
    caption(solo ? '' : 'Primero en la meta', solo ? `¡Gana ${nm}!` : `¡${nm}!`, 2.7, true);
    sfx.kcheer?.(); sfx.good();
    cannons(26);
    let rain = 0, shots = 1;
    shot(6.6, (u, dt) => {
      // Media vuelta larga alrededor del ganador, acercándose; después sigue girando despacio mientras sale la clasificación
      const e = 1 - (1 - u) * (1 - u), a = first.h + 0.75 + 3.5 * e, R = 6.6 - 1.7 * e, pv = clamp((u - 0.36) / 0.1, 0, 1);
      cine.cam.position.set(first.x + Math.sin(a) * R, first.y + 2.7 - 1.1 * e, first.z + Math.cos(a) * R);
      cine.cam.lookAt(first.x, first.y + 1.2 + 1.35 * pv * pv * (3 - 2 * pv), first.z);
      rain += dt * 34;
      while (rain >= 1) { rain--; fx.conf(first.x + rand(-4.5, 4.5), first.y + rand(5, 7), first.z + rand(-4.5, 4.5), PARTY, 1, 1.2, 0, 3.2, 0.2, 4.5, first.y + 0.04); }
      if (u * 6.6 > shots * 1.5 && shots < 3) { shots++; cannons(16); }
    });
    fadeTo(false, 260);
    await wait(2500);
    stage.el.insertBefore(res, stage.hud);
    sfx.round();
    await wait(3900);
  } else {
    stage.el.insertBefore(res, stage.hud);
    sfx.round();
    await wait(4200);
  }
  // El podio usa la cámara y el dibujo normales: fuera vistas, mapa y circuito
  cineOn(false); cineEl.remove(); fadeEl.remove();
  stage.frame = null; stage.draw = null;
  try { stage.renderer.setScissorTest(false); stage.renderer.setViewport(0, 0, stage.w || 1, stage.h || 1); stage.renderer.setPixelRatio(stage.dpr); if (stage.w) stage.renderer.setSize(stage.w, stage.h, false); } catch { /* */ }
  res.remove(); mapEl.remove();
  for (const v of views) v.el.remove();
  S.fog = null;
  if (night) { night.off(); S.background.set('#9ad8ff'); }
  world.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  banG.dispose(); tN.dispose(); shade.tex.dispose(); ground.free();
  stage.free(world);
  // En el podio se ven de cerca: animales nuevos, con todo el detalle
  const animals = new Map(order.map((p) => [p.id, buildAnimal(p)]));
  await podium(stage, info, rank, animals);
  return rank;
}

// ======================================================================
// Mando del móvil: girar, derrapar y usar el objeto
// ======================================================================
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="ktw off"><div class="ktinfo"><div class="ktp" id="ktp"></div><div class="ktl" id="ktl"></div><div class="st" id="ktst">Mira la pantalla…</div></div>
      <button class="ktb l" id="ktL" aria-label="Girar a la izquierda">${ARROW(-1)}</button>
      <button class="ktb r" id="ktR" aria-label="Girar a la derecha">${ARROW(1)}</button>
      <button class="kti" id="ktI" aria-label="Usar el objeto"><small>OBJETO</small><span class="ic" id="ktic"></span><b id="ktin"></b></button>
      <button class="ktd" id="ktD" aria-label="Derrapar"><span><i></i><span>DERRAPE</span><small>con un lado pulsado; suelta para el turbo</small></button></div>`;
    Object.assign(g, { L: false, R: false, D: false, u: 0, seq: Date.now(), on: false, idx: Math.max(0, mg.tm.flat().indexOf(mine.id)), fl: 0, it: -1, key: '', ph: '' });
    const q = (s) => el.querySelector(s);
    // now: la jugada sale además como aviso directo (llega a la tablet sin esperar a su siguiente fotograma). Solo al tocar o soltar un botón;
    // el latido va por el camino normal.
    g.push = (now) => { send({ g: mg.n, k: 'kt', s: ++g.seq, d: (g.R ? 1 : 0) - (g.L ? 1 : 0), f: g.D ? 1 : 0, u: g.u }, now === true); };
    const hold = (b, key) => holdBtn(b, () => { g[key] = true; if (g.on) { vibrate(8); g.push(true); } }, () => { g[key] = false; if (g.on) g.push(true); });
    hold(q('#ktL'), 'L'); hold(q('#ktR'), 'R'); hold(q('#ktD'), 'D');
    const it = q('#ktI');
    it.addEventListener('pointerdown', (e) => { e.preventDefault(); it.classList.add('dn'); if (!g.on) return; g.u++; vibrate(14); g.push(true); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) it.addEventListener(ev, () => it.classList.remove('dn'));
    it.addEventListener('contextmenu', (e) => e.preventDefault());
    // Mientras dura la carrera el móvil avisa cada poco de que sigue ahí (si calla, la tablet pone el piloto automático)
    g.iv = setInterval(() => { if (g.on) g.push(); }, 400);
    c.onLeave(() => clearInterval(g.iv));
  }
  if (!lv) return;
  const q = (s) => el.querySelector(s);
  const me = Array.isArray(lv.k) ? lv.k[g.idx] : null;
  const on = lv.ph === 'prac' || lv.ph === 'race';
  if (on !== g.on) { g.on = on; q('.ktw').classList.toggle('off', !on); if (on) g.push(); }
  if (!me) return;
  const [place, lap, itemN, count, fl] = me.map((x) => Number(x) || 0);
  const has = (b) => (fl & b) !== 0, had = (b) => (g.fl & b) !== 0, rise = (b) => has(b) && !had(b);
  const item = itemN > 0 && !has(F.roll) ? ITEMS[itemN - 1] : null;
  const key = [lv.ph, lv.cd, place, lap, itemN, count, fl, lv.el].join('|');
  if (key === g.key) return;
  g.key = key;
  q('#ktp').textContent = place > 0 ? ord(place) : '';
  q('#ktl').textContent = lv.ph === 'prac' ? 'Ensayo libre' : has(F.fin) ? 'En la meta' : lv.ph === 'race' ? `Vuelta ${lap} de ${Number(lv.lp) || LAPS}` : '';
  const itb = q('#ktI');
  itb.classList.toggle('has', !!item);
  const icon = has(F.roll) ? '…' : item ? ICON[item] : '';
  const two = !!item && count === 2;   // con dos unidades se ven las dos; al gastar una, queda una
  const ik = icon + (two ? '+' : '');
  if (ik !== g.icon) { g.icon = ik; const ic = q('#ktic'); ic.innerHTML = two ? icon + icon : icon; ic.classList.toggle('two', two); }
  q('#ktin').textContent = item && count > 2 ? `×${count}` : '';
  itb.querySelector('small').textContent = item ? ITEM_NM[item] : has(F.roll) ? 'Sorteando…' : 'OBJETO';
  // El botón se va llenando durante los segundos que tarda en cargarse el turbo
  const dB = q('#ktD');
  dB.style.setProperty('--dt', DRIFT_CHARGE + 's');
  dB.classList.toggle('lod', has(F.drift) && !has(F.charged)); dB.classList.toggle('chg', has(F.charged)); dB.classList.toggle('n1', has(F.n1)); dB.classList.toggle('n2', has(F.n2)); q('#ktL').classList.toggle('no', has(F.drift) && !has(F.dl)); q('#ktR').classList.toggle('no', has(F.drift) && has(F.dl));
  const st = q('#ktst');
  st.textContent = lv.ph === 'intro' ? 'Mira la pantalla…'
    : lv.ph === 'grid' ? (lv.cd > 0 ? `Prepárate… ${lv.cd}` : '¡Prepárate!')
      : lv.ph === 'end' ? `Carrera terminada${place ? ` · has quedado ${ord(place)}` : ''}`
        : has(F.fin) ? `¡Meta! Has quedado ${ord(place)}`
          : has(F.out) ? '¡Te has salido! Vuelves enseguida'
            : has(F.stun) ? '¡Te han dado!'
              : has(F.wrong) ? '¡Vas al revés! Da la vuelta'
                : has(F.milk) ? '¡Leche en tu pantalla!'
                  : has(F.auto) ? 'Piloto automático: toca un botón'
                    : has(F.flat) ? '¡Aplastado!' : has(F.charged) ? '¡Turbo blanco a tope! Suelta' : has(F.n2) ? 'Turbo amarillo… aguanta' : has(F.n1) ? 'Turbo verde… aguanta'
                      : lv.el >= 0 ? `¡Corre! Quedan ${lv.el} s`
                        : lv.ph === 'prac' ? 'Prueba el kart: gira, derrapa y usa los objetos' : item ? `Llevas: ${ITEM_NM[item]}` : '';
  if (rise(F.stun)) vibrate([90, 40, 140]);
  if (rise(F.out)) vibrate([180]);
  if (rise(F.charged)) vibrate(40); if (rise(F.n1) || rise(F.n2)) vibrate(16); if (rise(F.flat)) vibrate([90, 40, 90]);
  if (rise(F.milk)) vibrate([40, 30, 40]);
  if (rise(F.fin)) { vibrate([40, 40, 40, 40, 140]); if (place === 1) sfx.good(); }
  if (item && g.it !== itemN) vibrate([18, 30, 18]);
  g.it = item ? itemN : -1;
  g.fl = fl;
}
