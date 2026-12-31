// El palco: a quien eliminan en un minijuego se sube a un balcón en una esquina de la pantalla y desde su móvil sigue
// bailando, saludando y mandando emojis y frases. Es igual en todos los minijuegos: cada juego solo dice quién está fuera
// (info.fuera = () => [ids]) y con qué figura (info.figura = (id) => su muñeco, para que no salga dos veces) y el palco hace lo demás. Se dibuja aparte, encima del juego, con la misma tarjeta gráfica.
import * as THREE from './vendor/three.module.min.js';
import { animateAnimal, buildAnimal, freeObject, mesh, toon, G, BoardView } from './scene.js';
import { REACTS, PHRASES, EMOTES, EMO_IC, gestoOk } from './gestos.js';
import { sfx, haptic } from './sfx.js';
import { esc, clamp, rand, ease } from './mgkit.js';
import { performance, setTimeout, clearTimeout } from './reloj.js';

const SEP = 1.75, ALTO = 3.7, CALMA = 1300, PAUSA = 900;   // hueco por animal, alto de la vista, ms desde la caída hasta subir al palco y ms entre gestos
function css() {
  if (document.getElementById('plcss')) return;
  const s = document.createElement('style'); s.id = 'plcss';
  s.textContent = (self.PAz || String)(`
.mgx .pal{position:absolute;pointer-events:none;z-index:4}
.mgx .pal u{position:absolute;bottom:3%;transform:translateX(-50%);text-decoration:none;max-width:98%;box-sizing:border-box;padding:0 .5em;border:2.5px solid #1d1b3a;border-radius:.6em;color:#fff;font:400 1em/1.35 "Lilita One",sans-serif;-webkit-text-stroke:.2em #1d1b3a;paint-order:stroke fill;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mgx .pal b{position:absolute;transform:translate(-50%,-100%);display:block;white-space:nowrap;background:#fff;color:#1d1b3a;border:3px solid #1d1b3a;border-radius:.9em;padding:.15em .6em;font:400 1.25em/1.2 "Lilita One",sans-serif;box-shadow:0 3px 0 #1d1b3a;transform-origin:50% 100%;animation:palb 2.2s both}
.mgx .pal b.e{background:none;border:0;box-shadow:none;padding:0;font-size:2.6em;line-height:1;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif}
@keyframes palb{0%{transform:translate(-50%,-70%) scale(.2);opacity:0}12%{transform:translate(-50%,-106%) scale(1.12);opacity:1}20%,84%{transform:translate(-50%,-100%);opacity:1}100%{transform:translate(-50%,-125%);opacity:0}}
#cmg .cmani{position:absolute;left:0;right:0;bottom:0;z-index:6;display:grid;align-content:safe center;gap:min(1.6cqh,12px);padding:10px max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));overflow:hidden auto;touch-action:pan-y;background:linear-gradient(#5b3fd0,#2b2560);text-align:center;animation:cmani .35s cubic-bezier(.3,1.4,.5,1)}
@keyframes cmani{from{transform:translateY(40%);opacity:0}}
#cmg .cmani p{justify-self:center}
#cmg .cmani>div{display:grid;gap:8px;grid-template-columns:repeat(4,1fr);width:100%;max-width:560px;justify-self:center}
#cmg .cmani button{border:3px solid #1d1b3a;border-radius:14px;background:#fff;color:#1d1b3a;box-shadow:0 3px 0 #1d1b3a;padding:6px 2px;min-width:0;min-height:46px;display:grid;justify-items:center;align-content:center;gap:1px;font:800 11px/1.15 Nunito,sans-serif;touch-action:pan-y}
#cmg .cmani button:active{transform:translateY(2px);box-shadow:0 1px 0 #1d1b3a}
#cmg .cmani button svg{width:26px;height:26px}
#cmg .cmani .em button{font:28px/1 "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;background:#f3f4fb}
#cmg .cmani .ba button{background:#ffd23f}
#cmg .cmani.ya button{opacity:.55}#cmg .cmani button.pop{opacity:1;animation:cmanb .4s}
@keyframes cmanb{40%{transform:scale(1.14)}}
@media (max-width:359px){#cmg .cmani button{font-size:11.5px}}
@container cmg (min-aspect-ratio:1.2/1){#cmg .cmani{grid-template-columns:1fr 1fr;grid-template-rows:auto auto auto;column-gap:16px}#cmg .cmani h2,#cmg .cmani p{grid-column:1/-1}#cmg .cmani p{display:none}#cmg .cmani .ba{grid-column:1;grid-row:3}#cmg .cmani .em{grid-column:1;grid-row:4}#cmg .cmani .fr{grid-column:2;grid-row:3/5;grid-template-columns:repeat(3,1fr)}#cmg .cmani button{min-height:40px}}`);
  document.head.appendChild(s);
}

// ---------- Pantalla que aloja ----------
// alCambiar: avisa a los móviles de quién está en el palco
export function palco(stage, info, alCambiar) {
  const P = { ids: [], dentro: [], visto: new Map(), sube: 0, fin: false, lado: info.palco === 'd' ? -1 : 1 };   // lado: 1 esquina de abajo a la izquierda, -1 a la derecha. info.palco = 'a': arriba a la izquierda, bajo el marcador; una función: dentro del trozo de pantalla [x, y, ancho, alto] que devuelva
  let S = null, cam, base, el = null, t = 0;
  function monta() {
    css();
    S = new THREE.Scene(); cam = new THREE.PerspectiveCamera(20, 1, 0.1, 60);
    S.add(new THREE.HemisphereLight('#ffffff', '#8a90b8', 1.7)); const sun = new THREE.DirectionalLight('#fff3dc', 2.1); sun.position.set(-4, 9, 10); S.add(sun);
    base = new THREE.Group(); S.add(base); el = document.createElement('div'); el.className = 'pal';
    if (typeof info.palco === 'function') { el.style.zIndex = 'auto'; stage.el.insertBefore(el, stage.bigEl); } else stage.el.appendChild(el);   // en medio de la pantalla, por debajo de los letreros grandes
  }
  // Balcón de tablas con barandilla: se rehace al entrar alguien, tan ancho como haga falta
  function balcon() {
    freeObject(base); base.clear(); const n = P.dentro.length, w = n * SEP + 0.25, M = toon('#a86a3a'), C = toon('#c98a4e'), A = toon('#ffd23f');
    base.add(mesh(G.box, M, [0, -0.12, 0], [w, 0.24, 1.5]));
    for (const y of [0.16, 0.5]) base.add(mesh(G.box, C, [0, y, 0.78], [w, 0.24, 0.1]));
    base.add(mesh(G.box, A, [0, 0.78, 0.78], [w + 0.14, 0.13, 0.2]));
    for (let i = 0; i <= n; i++) base.add(mesh(G.box, M, [(i - n / 2) * SEP, 0.34, 0.78], [0.16, 0.92, 0.2]));
    el.innerHTML = P.dentro.map((q, i) => `<u style="left:${((i + 0.5) / n) * 100}%;background:${esc(q.p.co)}">${esc(q.p.nm)}</u>`).join('');
    P.dentro.forEach((q, i) => { q.x = (i - (n - 1) / 2) * SEP; if (q.t < 0.1) q.g.position.x = q.x; q.b = null; });
  }
  function entra(id) {
    const p = info.pl.find((q) => q.id === id); if (!p || P.dentro.some((q) => q.p === p)) return;
    if (!S) monta();
    const a = buildAnimal(p), g = new THREE.Group(); g.add(a); S.add(g);
    P.dentro.push({ p, a, g, t: 0, x: 0, emo: null, mood: 0, moodT: 0, at: 0, bot: rand(1.5, 3.5) });
    P.ids = P.dentro.map((q) => q.p.id); balcon(); sfx.react(); alCambiar?.();
  }
  // Su muñeco del juego se esconde mientras está arriba (el juego lo pinta cada vez; por eso se esconde cada vez)
  const esconde = (id, si) => { const r = info.figura?.(id); if (r) for (const k of ['a', 'tag', 'sh', 'ring', 'hp', 'blob']) if (r[k]?.isObject3D) r[k].visible = !si; };
  function vacia() {
    if (!P.dentro.length) return;
    for (const q of P.dentro) { esconde(q.p.id, false); S.remove(q.g); freeObject(q.g); } P.dentro = []; P.ids = []; P.sube = 0; if (el) el.innerHTML = ''; alCambiar?.();
  }
  P.esta = (id) => P.ids.includes(id);
  // Un gesto de alguien del palco. Devuelve true si se ha hecho
  P.gesto = (id, re) => {
    const q = P.dentro.find((x) => x.p.id === id), ya = performance.now(); if (!q || ya - q.at < 350 || !gestoOk(re)) return false;
    if (q.t < 0.5) { q.pend = re; return true; }   // aún está subiendo: se hace al llegar
    q.at = ya; const i = P.dentro.indexOf(q);
    if (EMOTES.some((x) => x.k === re.e)) { q.emo = { k: re.e, t: 0, b: q.p.ba }; return true; }
    q.b?.remove(); const b = document.createElement('b'), f = Number.isInteger(re.f) && PHRASES[re.f]; b.textContent = f || REACTS[re.i]; if (!f) b.className = 'e';
    b.style.left = `${((i + 0.5) / P.dentro.length) * 100}%`; b.style.top = P.dentro.some((o) => o !== q && o.b && Math.abs(o.x - q.x) < SEP * 1.5 && !o.alto) ? '-6%' : '16%'; q.alto = b.style.top !== '16%'; el.appendChild(b); q.b = b; b.onanimationend = () => { b.remove(); if (q.b === b) q.b = null; };
    const W = b.offsetWidth, X = b.offsetLeft + el.offsetLeft, izq = 6 + W / 2 - X, der = stage.w - 6 - W / 2 - X; b.style.marginLeft = `${izq > 0 ? izq : der < 0 ? der : 0}px`;   // que la frase no se salga de la pantalla
    q.mood = f ? 1 : { '😡': -1, '😭': -1, '😮': 2 }[REACTS[re.i]] ?? 1; q.moodT = 1.5; return true;
  };
  function mira() {
    if (P.fin || !info.fuera) return; const ya = performance.now(), l = info.prac ? [] : info.fuera();
    if (P.dentro.some((q) => !l.includes(q.p.id))) { vacia(); P.visto.clear(); }   // partida nueva (se acabó el ensayo) o ha vuelto a entrar
    for (const id of l) if (!P.visto.has(id)) P.visto.set(id, ya);
    for (const id of [...P.visto.keys()]) if (!l.includes(id)) P.visto.delete(id);
    // Cuando ya solo queda un equipo en pie el juego se acaba enseguida: no hace falta subir a nadie más
    const vivos = info.mg.tm.filter((x) => x.some((id) => !l.includes(id))).length; if (vivos < (info.sigue ? 1 : 2)) return;
    for (const [id, v] of P.visto) if (ya - v > CALMA) entra(id);
  }
  let cada = 0;
  // El movimiento va aparte del dibujo: así no se queda a medias si una imagen no se pinta
  P.paso = (dt) => {
    if ((cada -= dt) <= 0) { cada = 0.15; mira(); }
    if (!P.dentro.length) return;
    t += dt; P.sube = Math.min(1, P.sube + dt * 2.2);
    for (const q of P.dentro) {
      if (q.pend && q.t >= 0.5) { const re = q.pend; q.pend = null; P.gesto(q.p.id, re); }
      esconde(q.p.id, true); const cara = P.lado * 0.22; q.t += dt; q.moodT = Math.max(0, q.moodT - dt); q.g.position.x += (q.x - q.g.position.x) * Math.min(1, dt * 8);
      const e = Math.min(1, q.t / 0.55); q.g.position.y = -2.4 * (1 - e) * (1 - e) + Math.sin(e * Math.PI) * 0.7;
      q.a.rotation.y = cara + Math.sin(t * 0.9 + q.x) * 0.16; animateAnimal(q.a, t, 0, q.moodT > 0 ? q.mood : 0);
      if (q.emo) { const tk = { a: q.a, face: cara, emo: q.emo }; BoardView.prototype.emoteStep.call(P, tk, dt); q.emo = tk.emo; }
      // Los bots también animan desde el palco
      if (q.p.bot && (q.bot -= dt) < 0) { q.bot = rand(3.5, 8); const c = Math.random(), g = c < 0.55 ? { e: EMOTES[Math.floor(rand(0, 4))].k } : c < 0.8 ? { i: Math.floor(rand(0, REACTS.length)) } : { f: [0, 3, 7, 8, 9, 10][Math.floor(rand(0, 6))] }; P.gesto(q.p.id, g); }
    }
  };
  P.dibuja = () => {
    const n = P.dentro.length; if (!n || !stage.w) return;
    const W = stage.w, H = stage.h, sw = clamp(Math.min(H * 0.15, W * 0.12), 56, 150), w = Math.round(sw * n + sw * 0.16), h = Math.round((sw * ALTO) / SEP), arr = info.palco === 'a', cj = typeof info.palco === 'function' ? info.palco() : null, s = 1 - ease(P.sube), x = cj ? Math.round(cj[0] + (cj[2] - w) / 2) : arr ? 8 - Math.round(s * (w + 8)) : P.lado > 0 ? 8 : W - w - 8, y = cj ? Math.round(H - cj[1] - cj[3] + 6 - s * h) : arr ? H - h - Math.max(64, stage.hud.offsetHeight + 34) : -Math.round(s * h);
    const k = `${w},${h},${x},${y},${W},${H}`; if (k !== P.k) { P.k = k; Object.assign(el.style, { left: `${x}px`, top: `${(stage.topNow || 0) + H - h - y}px`, width: `${w}px`, height: `${h}px`, fontSize: `${clamp(sw * 0.15, 11, 19)}px` }); } if (cj) el.style.opacity = P.sube < 1 ? 0 : 1;
    const asp = w / h, d = ALTO / 2 / Math.tan((cam.fov * Math.PI) / 360) + 0.8; cam.aspect = asp; cam.position.set(0, ALTO / 2 - 0.42, d); cam.lookAt(0, ALTO / 2 - 0.42, 0); cam.updateProjectionMatrix();
    const r = stage.renderer, ef = stage.effect, ac = r.autoClear, eac = ef.autoClear; r.autoClear = ef.autoClear = false;
    r.setScissorTest(true); r.setViewport(x, y, w, h); const y0 = cj ? Math.max(0, H - cj[1] - cj[3]) : 0; r.setScissor(Math.max(0, x), Math.max(y0, y), Math.max(1, w + Math.min(0, x)), Math.max(1, h + Math.min(0, y - y0))); r.clearDepth();
    if (stage.q.lvl >= 3) r.render(S, cam); else ef.render(S, cam);
    r.autoClear = ac; ef.autoClear = eac; if (!stage.draw) { r.setScissorTest(false); r.setViewport(0, 0, W, H); }
  };
  P.cierra = () => { if (P.fin) return; P.fin = true; vacia(); if (S) { freeObject(S); S = null; } el?.remove(); };
  return P;
}

// ---------- Móvil ----------
// Tapa el mando mientras se está en el palco. manda(re): { n, i | f | e }
export function mandoPalco(caja, bajo, on, manda) {
  let o = caja.querySelector('.cmani');
  if (!on) { o?.remove(); return; }
  if (!o) {
    css(); o = document.createElement('div'); o.className = 'cmani';
    o.innerHTML = `<h2>¡Estás en el palco!</h2><p>Sigue de fiesta: lo que hagas aquí se ve en la pantalla.</p><div class="ba">${EMOTES.map((e) => `<button data-e="${e.k}" data-sitio="gesto">${EMO_IC[e.k]}${esc(e.nm)}</button>`).join('')}</div><div class="em">${REACTS.map((e, i) => `<button data-i="${i}" aria-label="Emoji ${i + 1}">${e}</button>`).join('')}</div><div class="fr">${PHRASES.map((f, i) => `<button data-f="${i}">${esc(f)}</button>`).join('')}</div>`;
    caja.appendChild(o); haptic([40, 40, 80]); let at = 0, tm = 0;
    o.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'), ya = performance.now(); if (!b || ya - at < PAUSA) return; at = ya; haptic(15); sfx.react();
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); o.classList.add('ya'); clearTimeout(tm); tm = setTimeout(() => o.classList.remove('ya'), PAUSA);
      const d = b.dataset; o._m?.({ n: Date.now(), ...(d.e ? { e: d.e } : d.i ? { i: +d.i } : { f: +d.f }) });
    });
  }
  o._m = manda; o.style.top = `${bajo.offsetTop}px`;
}
