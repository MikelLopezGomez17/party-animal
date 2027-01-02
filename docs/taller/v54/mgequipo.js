// Piezas comunes de los minijuegos de «uno contra tres» (museo, pulpo) y de pareja (sierra, tarta): mandos del móvil,
// salpicaduras, animación de correr, cuenta atrás y pantalla partida.
import * as THREE from './vendor/three.module.min.js';
import { D } from './mg-mates.js';
import { flat, mesh } from './scene.js';
import { sfx } from './sfx.js';
import { wait, rand, clamp, vibrate, dpad, cruceta, holdBtn, relXY, MGDBG } from './mgkit.js';
import { performance, setTimeout, clearTimeout } from './reloj.js';

export function css() {
  if (document.getElementById('pqcss')) return;
  const s = document.createElement('style');
  s.id = 'pqcss';
  s.textContent = (self.PAz || String)(`
.mgx .pqen{display:inline-block;width:clamp(70px,13vw,170px);height:16px;border:3px solid #1d1b3a;border-radius:9px;background:#3a3560;overflow:hidden;pointer-events:none}
.mgx .pqen i{display:block;height:100%;background:linear-gradient(90deg,#ff8a1f,#ffd23f)}
.mgx .pqwarn{position:absolute;left:50%;top:19%;transform:translateX(-50%);padding:4px 20px 7px;border:4px solid #1d1b3a;border-radius:16px;background:#ff3d7f;color:#fff;font:400 clamp(16px,3.2vw - 2px,38px) "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;white-space:nowrap;pointer-events:none;animation:pqw .28s infinite alternate}
.mgx .pqwarn[hidden]{display:none}@keyframes pqw{to{transform:translateX(-50%) scale(1.07)}}
.mgx .pqv{position:absolute;pointer-events:none;overflow:hidden}.mgx .pqv+.pqv{border-left:6px solid #1d1b3a}
@media (orientation:portrait){.mgx .pqv+.pqv{border-left:0;border-top:6px solid #1d1b3a}}
.mgx .pqc{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);white-space:nowrap;font:400 clamp(18px,3.6vw - 2px,44px)/1.05 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-align:center;opacity:0}
.mgx .pqc.on{opacity:1}.mgx .pqc.pop{animation:pqp .28s cubic-bezier(.3,1.7,.5,1)}@keyframes pqp{0%{scale:.6}60%{scale:1.15}}.mgx .pqc.s{color:#ffd23f}
.mgx .pqbar{position:absolute;left:8%;right:8%;top:max(60px,11%);height:12px;border:3px solid #1d1b3a;border-radius:9px;background:rgba(255,255,255,.75)}.mgx .pqbar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px}
#cmg .pqlr{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:clamp(10px,3cqmin,20px)}#cmg .pqlr button{display:grid;place-items:center;min-width:0;min-height:0;border:5px solid #fff;border-radius:clamp(20px,6cqmin,34px);background:radial-gradient(circle at 50% 30%,#6cb0ff,#2f6fe0 74%);box-shadow:0 8px 0 #0e0c24;touch-action:none;transition:transform .04s,box-shadow .04s}#cmg .pqlr button.dn{transform:translateY(6px);box-shadow:0 2px 0 #0e0c24;filter:brightness(1.18)}#cmg .pqlr svg{width:min(56%,34cqmin,180px);height:auto;pointer-events:none}#cmg .pqlr button+button svg{transform:scaleX(-1)}#cmg .pqla{flex:none;text-align:center;font:800 clamp(13px,3.6cqmin,19px)/1.25 Nunito,sans-serif;color:#cfd0ff}#cmg .pqst{font:400 clamp(15px,5cqmin - 2px,24px) "Lilita One",sans-serif;text-align:center;min-height:1.3em}#cmg .pqst.mal{color:#ff8fa8}#cmg .pqst.s{color:#ffd23f}
#cmg .pqrow{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:stretch}#cmg .pqrow .dpz{flex:1.5;min-width:0}
#cmg .pqj{position:relative;align-self:center;width:min(34cqw,62cqh,200px);background:var(--g,radial-gradient(circle at 35% 30%,#9affc0,#2fcf76 58%,#13804a))}
#cmg .pqj.vac{filter:grayscale(.8) brightness(.7)}
#cmg .pqj.vac.carga{filter:none;background:radial-gradient(circle at 35% 30%,#b9c9c0,#75907f 58%,#3d5648);color:rgba(255,255,255,.78)}#cmg .pqcw{display:block;width:100%;pointer-events:none}#cmg .pqcar{display:block;width:62%;height:clamp(10px,3cqmin,18px);margin:.3em auto 0;border:3px solid #1d1b3a;border-radius:99px;background:#5b5880;overflow:hidden;pointer-events:none}#cmg .pqcar b{display:block;height:100%;width:100%;border-radius:99px;background:#ffd23f;transition:width .1s linear}#cmg .pqj.lista{animation:pqlis .34s ease-out}@keyframes pqlis{40%{box-shadow:0 0 0 9px rgba(255,210,63,.75),0 9px 0 #0e0c24}}
#cmg .pq2{position:relative;z-index:2;flex:1.15;min-width:0;display:flex;align-items:center;justify-content:center;gap:clamp(10px,3cqmin,24px);margin-top:calc(var(--jy,0px)*2)}#cmg .pq2 .pqj{width:min(23cqw,56cqh,180px)}#cmg .pq2 #pqbt{transform:translateY(16%)}#cmg .pq2 #pqb2{transform:translateY(-16%)}#cmg .pq2 #pqbt.dn{transform:translateY(calc(16% + 6px))}#cmg .pq2 #pqb2.dn{transform:translateY(calc(-16% + 6px))}
@container cmg (max-aspect-ratio:1/1){#cmg .pq2{flex-direction:column-reverse;align-self:flex-end;margin-top:0;padding-bottom:12px}#cmg .pq2 .pqj{width:min(35cqw,24cqh,180px)}#cmg .pq2 #pqbt,#cmg .pq2 #pqb2{transform:none}#cmg .pq2 #pqbt.dn,#cmg .pq2 #pqb2.dn{transform:translateY(6px)}}
#cmg .pqk{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;gap:1.4cqh;justify-content:center}
#cmg .pqb{position:relative;display:grid;align-items:center;height:clamp(26px,4cqh,32px);border:3px solid #fff;border-radius:14px;background:#2d2752;overflow:hidden;flex:none}
#cmg .pqb i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#ff8a1f,#ffd23f);transition:width .12s linear}#cmg .pqb b{position:relative;display:block;text-align:center;font:800 clamp(11px,2.6cqh - 2px,14px)/18px Nunito,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
#cmg .pqb.no{animation:pqno .3s}@keyframes pqno{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
#cmg .pqm{position:relative;flex:0 1 112cqw;min-height:0;border:4px solid #fff;border-radius:18px;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent}
#cmg .pqm u{position:absolute;width:clamp(22px,8cqmin,38px);aspect-ratio:1;border-radius:50%;border:3px solid #1d1b3a;transform:translate(-50%,-50%);display:grid;place-items:center;font:400 clamp(11px,4cqmin - 2px,17px) "Lilita One",sans-serif;color:#fff;text-decoration:none;pointer-events:none;transition:left .1s linear,top .1s linear}
#cmg .pqm u.out{display:none}#cmg .pqm em{position:absolute;width:64px;aspect-ratio:1;border-radius:50%;border:4px solid #ffd23f;transform:translate(-50%,-50%);pointer-events:none;animation:pqf .5s ease-out forwards}@keyframes pqf{from{scale:.2}to{scale:1.3;opacity:0}}
#cmg .pqf{display:grid;grid-template-columns:repeat(4,1fr);gap:1.8cqw;flex:none}
#cmg .pqf button{position:relative;display:grid;justify-items:center;gap:0;padding:.7cqh 2px;border:4px solid #fff;border-radius:16px;background:#4b4380;color:#fff;font:400 clamp(11px,3.4cqmin - 2px,16px) "Lilita One",sans-serif;touch-action:none}
#cmg .pqf svg{width:clamp(34px,11cqmin,64px);height:auto;pointer-events:none}#cmg .pqf small{font:800 clamp(11px,2.6cqmin - 2px,11px) Nunito,sans-serif;pointer-events:none}#cmg .pqf b{font-weight:400;pointer-events:none}
#cmg .pqf .on{background:#ffd23f;color:#1d1b3a;border-color:#1d1b3a;box-shadow:0 0 0 3px #fff}
#cmg .pqf .lk{filter:grayscale(1) brightness(.6)}#cmg .pqf .po svg{opacity:.45}
#cmg .pqf.uno{grid-template-columns:1fr}#cmg .pqf.uno button{padding:1.2cqh 2px;font-size:clamp(18px,6cqmin - 2px,32px);border-radius:20px}#cmg .pqf.uno .go{background:#ff3d7f}
@container cmg (min-aspect-ratio:1/1){#cmg .pqk{display:grid;grid-template:"b b" auto "m f" minmax(0,1fr) / 1fr minmax(120px,26cqw)}#cmg .pqb{grid-area:b}#cmg .pqm{grid-area:m;height:auto}#cmg .pqf{grid-area:f;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(0,1fr);min-height:0}#cmg .pqf.uno{grid-template-columns:1fr}#cmg .pqf button{align-content:center}#cmg .pqf svg{width:min(56%,15cqh)}}
#cmg .pips{display:flex;gap:8px;justify-content:center;margin:0 0 .4em}#cmg .pips i{width:20px;height:20px;border-radius:50%;border:3px solid #fff;background:transparent}#cmg .pips i.on{background:#2fcf76}
#cmg .pqdos{flex:1;min-height:0;width:100%;display:flex;gap:4cqw}
#cmg .pqw{position:relative;flex:1;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:1.4cqh}
#cmg .pqbig{position:relative;flex:1;min-height:0;width:100%;border:6px solid #fff;border-radius:34px;background:radial-gradient(circle at 50% 30%,var(--a),var(--b) 70%);box-shadow:0 11px 0 #0e0c24;color:#fff;font:400 clamp(36px,15cqmin - 2px,90px)/1 "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;display:grid;place-content:center;justify-items:center;gap:1cqh;touch-action:none;overflow:hidden;transition:transform .04s,box-shadow .04s,filter .08s}
#cmg .pqbig.dn{transform:translateY(8px);box-shadow:0 3px 0 #0e0c24}#cmg .pqbig.wt{filter:saturate(.45) brightness(.62)}
#cmg .pqdos .pqbig{font-size:min(clamp(38px,15cqmin,92px),calc(56cqw/var(--lt,4)))}#cmg .pqbig small{font:400 clamp(14px,5cqmin - 2px,26px) "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a}#cmg .pqbig svg{width:min(40cqmin,230px);height:auto}
#cmg .pqr{position:absolute;left:50%;top:50%;width:62cqmin;aspect-ratio:1;border-radius:50%;border:8px solid rgba(255,255,255,.75);transform:translate(-50%,-50%);pointer-events:none;opacity:0}
#cmg .pqlv{position:relative;width:min(92%,460px);height:clamp(26px,6cqh,40px);border:4px solid #fff;border-radius:22px;background:linear-gradient(90deg,#ff4b5c,#ffb020 22%,#2fcf76 38% 62%,#ffb020 78%,#ff4b5c);flex:none}#cmg .pqlv i{position:absolute;left:50%;top:-5px;bottom:-5px;width:clamp(14px,4cqw,22px);border:4px solid #1d1b3a;border-radius:12px;background:#fff;transform:translateX(-50%);transition:left .1s linear}
`);
  document.head.appendChild(s);
}

// Trocitos que salen volando
export function splats(stage) {
  const mt = new Map(), get = (c) => { if (!mt.has(c)) mt.set(c, flat(c, { outline: false })); return mt.get(c); };
  return (x, y, z, c, n = 9, k = 1) => { for (let i = 0; i < n; i++) { const m = mesh(D.dot, get(c), [x, y, z], rand(0.06, 0.15) * k), a = Math.random() * 6.3, s = rand(1.4, 4.2) * k; stage.fx.push({ m, v: new THREE.Vector3(Math.cos(a) * s, rand(2, 5.5) * k, Math.sin(a) * s), r: new THREE.Vector3(), t: 1.5 }); stage.scene.add(m); } };
}
// Brazos y piernas al correr. sp: velocidad (0 = quieto)
export function trot(r, u, dt, sp, air) {
  if (air) { u.arms[0].rotation.x = u.arms[1].rotation.x = -2.2; return; }
  if (sp < 0.3) { u.arms[0].rotation.x = u.arms[1].rotation.x = 0; return; }
  r.run = (r.run || 0) + dt * (3 + sp * 2.1); const c = Math.sin(r.run); u.rig.position.y = Math.abs(c) * 0.13; u.arms[0].rotation.x = c * 1.1; u.arms[1].rotation.x = -c * 1.1;
}
export const giro = (from, to, k) => { const d = ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return from + d * Math.min(1, k); };
export async function cuenta(stage, txt) { for (let i = 3; i > 0 && stage.alive; i--) { stage.big(String(i), 'pop'); sfx.count(); await wait(700); } stage.big(txt, 'pop go'); stage.help(''); sfx.go(); }
export const aviso = (stage) => { const w = document.createElement('div'); w.className = 'pqwarn'; w.hidden = true; stage.el.insertBefore(w, stage.hud); return (t) => { if (!t) { w.hidden = true; return; } w.textContent = t; w.hidden = false; }; };
// Empuja un círculo fuera de otro (columnas, vitrinas…)
export const fuera = (r, x, z, d) => { const dx = r.x - x, dz = r.z - z, l = Math.hypot(dx, dz) || 0.01; if (l < d) { r.x = x + (dx / l) * d; r.z = z + (dz / l) * d; return true; } return false; };
export function separa(rig, rad = 0.42) { for (let i = 0; i < rig.length; i++) for (let j = i + 1; j < rig.length; j++) { const a = rig[i], b = rig[j]; if (a.alive === false || b.alive === false) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, o = rad * 2 - d; if (o > 0 && Math.abs((a.y || 0) - (b.y || 0)) < 0.9) { a.x -= (dx / d) * o * 0.5; b.x += (dx / d) * o * 0.5; a.z -= (dz / d) * o * 0.5; b.z += (dz / d) * o * 0.5; } } }

// Pantalla partida: una vista por equipo (boats: objetos con cam). Devuelve cómo dejarlo todo como estaba. reparto(n, ancho, alto): en cuántas columnas, para el juego que prefiera otras (y entonces el objetivo de la cámara lo pone él)
export function partida(stage, S, vs, before, reparto = null) {
  const layout = () => {
    const n = vs.length, co = reparto ? reparto(n, stage.w, stage.h) : n > 3 ? 2 : stage.h > stage.w ? 1 : n, w = stage.w / co, h = stage.h / Math.ceil(n / co);   // dos o tres, en columnas (con la pantalla de pie, en filas); cuatro, en cuadro
    vs.forEach((b, i) => { b.rect = [(i % co) * w, Math.floor(i / co) * h, w, h]; Object.assign(b.el.style, { left: `${b.rect[0]}px`, top: `${b.rect[1]}px`, width: `${w}px`, height: `${h}px` }); b.cam.aspect = w / h; if (!reparto) b.cam.fov = clamp(46 / Math.sqrt(w / h), 44, 66); b.cam.updateProjectionMatrix(); });
  };
  stage.onResize = layout; if (stage.w) layout();
  stage.draw = () => {
    if (!vs[0].rect) return;
    const r = stage.renderer; r.setScissorTest(true);
    for (const b of vs) { const [x, y, w, h] = b.rect; r.setViewport(x, stage.h - y - h, w, h); r.setScissor(x, stage.h - y - h, w, h); before(b); stage.alumbra?.(b.cam); if (stage.q.lvl >= 3) r.render(S, b.cam); else stage.effect.render(S, b.cam); }
  };
  return () => { vs.forEach((b) => b.el.remove()); stage.draw = null; stage.onResize = null; S.fog = null; try { const r = stage.renderer; r.setScissorTest(false); r.setViewport(0, 0, stage.w || 1, stage.h || 1); } catch { /* */ } };
}

// ---------- Mandos ----------
// Joystick (o cruceta de cuatro flechas, con cruz; con cruz = 'h', solo izquierda y derecha) y, si hace falta, un botón. Manda {k, x, y, j: pulsaciones, h: pulsado, i: pulsaciones del segundo botón}
export function mandoCorre(c, k, btn, lab, extra = '', cruz = false, btn2 = '') {
  const { el, g, mg, send } = c;
  el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div>${extra}<div class="swaprow pqrow"><div id="pqjoy"></div>${btn2 ? `<div class="pq2"><button class="rnd pqj" id="pqbt">${btn}</button><button class="rnd pqj" id="pqb2" data-tecla="Enter KeyE ShiftLeft ShiftRight">${btn2}</button></div>` : btn ? `<button class="rnd pqj" id="pqbt">${btn}</button>` : ''}</div>`;
  Object.assign(g, { x: 0, y: 0, j: 1, i: 1, h: 0, sent: 0, tm: 0, sx: 0, sy: 0 });
  const out = (fast) => { g.sent = performance.now(); g.sx = g.x; g.sy = g.y; send({ g: mg.n, k, x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100, j: g.j, h: g.h, ...(btn2 ? { i: g.i } : {}) }, fast); };
  const push = (now) => { clearTimeout(g.tm); const w = 33 - (performance.now() - g.sent); if (now) out(true); else if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w); };
  const pon = (x, y) => { const sharp = (x === 0 && y === 0) || (g.sx === 0 && g.sy === 0) || Math.hypot(x - g.sx, y - g.sy) > 0.7; g.x = x; g.y = y; push(sharp); }; if (cruz) cruceta(el.querySelector('#pqjoy'), pon, cruz === 'h', lab); else dpad(el.querySelector('#pqjoy'), pon, lab);
  if (btn) holdBtn(el.querySelector('#pqbt'), () => { g.j++; g.h = 1; push(true); vibrate(12); }, () => { g.h = 0; push(true); });
  if (btn2) holdBtn(el.querySelector('#pqb2'), () => { g.i++; push(true); vibrate(12); }, () => {});
  c.onLeave(() => clearTimeout(g.tm)); out(false);
}
/** Dos flechas gigantes que ocupan todo el mando, para cuando no hay que hacer otra cosa que ir a izquierda y derecha. Manda lo mismo que mandoCorre (x: -1, 0 o 1). Con las dos pulsadas, gana la última. */
export function mandoLados(c, k, lab = '', extra = '') {
  const { el, g, mg, send } = c, q = [], FL = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27.500 4.500q4-1.600 4 2.300v26.400q0 3.900-4 2.300L5.800 21.600q-2.300-1.600 0-3.200z" fill="#fff" stroke="#1d1b3a" stroke-width="3.500" stroke-linejoin="round"/></svg>';
  el.innerHTML = `<div class="pqst" id="pqst">¡Mira la pantalla!</div>${extra}<div class="pqlr">${[-1, 1].map((d) => `<button type="button" data-d="${d}" data-tecla="${d < 0 ? 'ArrowLeft KeyA' : 'ArrowRight KeyD'}" aria-label="${d < 0 ? 'Izquierda' : 'Derecha'}">${FL}</button>`).join('')}</div>${lab ? `<div class="pqla">${lab}</div>` : ''}`;
  const di = () => send({ g: mg.n, k, x: q.length ? q[q.length - 1] : 0, y: 0, j: 1, h: 0 }, true);
  el.querySelectorAll('.pqlr button').forEach((b) => { const d = +b.dataset.d, fuera = () => { const i = q.indexOf(d); if (i >= 0) q.splice(i, 1); }; holdBtn(b, () => { fuera(); q.push(d); vibrate(10); di(); }, () => { fuera(); di(); }); }); di();
}
export const estado = (el, txt, cls = '') => { const st = el.querySelector('#pqst'); if (st.textContent !== txt) st.textContent = txt; st.className = `pqst ${cls}`; };
// Barrita de recarga dentro del botón: conBarra() la pone debajo de la palabra y carga() la va llenando; al llenarse, el botón avisa con un destello y un toque
export const conBarra = (txt) => `<span class="pqcw">${txt}<i class="pqcar"><b></b></i></span>`;
export function carga(el, g, k, no = false) { const b = el.querySelector('#pqbt'), f = b?.querySelector('.pqcar b'); if (!f) return; const v = Math.round(clamp(k, 0, 1) * 100), va = v < 100; if (g.car !== v) { f.style.width = `${v}%`; b.classList.toggle('carga', va); if (!va && g.car !== undefined) { b.classList.remove('lista'); void b.offsetWidth; b.classList.add('lista'); vibrate(18); } g.car = v; } b.classList.toggle('vac', va || no); }
// Fichas de los jugadores en el plano del malo
export const fichas = (mg, s, esc) => mg.tm[1].map((id) => { const p = s.pl.find((q) => q.id === id) || {}; return `<u data-r="${esc(id)}" style="background:${esc(p.co)};left:50%;top:50%">${esc((p.nm || '?')[0].toUpperCase())}</u>`; }).join('');
// Plano donde se arrastra el dedo (quien va solo, o quien apunta). cb.baja, cb.mueve y cb.suelta reciben x y z de -1 a 1
export function plano(map, cb) {
  let id = null; const at = (e) => { if (cb.en) return cb.en(e); const [u, v] = relXY(map, e); return [clamp(u, 0, 1) * 2 - 1, clamp(v, 0, 1) * 2 - 1]; };
  map.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (id !== null) return; id = e.pointerId; try { map.setPointerCapture(id); } catch { /* */ } cb.baja?.(...at(e)); });
  map.addEventListener('pointermove', (e) => { if (e.pointerId === id) cb.mueve?.(...at(e)); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) map.addEventListener(n, (e) => { if (e.pointerId !== id) return; id = null; cb.suelta?.(...at(e), n !== 'pointerup'); });
  map.addEventListener('contextmenu', (e) => e.preventDefault());
}
// Vidas en el mando y en el marcador
export const pips = (n, tot) => `<span class="pips">${Array.from({ length: tot }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
