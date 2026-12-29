// CoCo Party: la paleta. Se arrastra el dedo por los colores y se elige el que se quiera.
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const esColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
/** De tono (0-360), viveza y claridad (0-1) a #rrggbb, y al revés. */
export function deHsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
export function aHsl(c) { const [r, g, b] = rgb(c), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; }
const lab = (c) => { const [r, g, b] = rgb(c).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)), L = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), M = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), S = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * L + 0.7936 * M - 0.0041 * S, 1.978 * L - 2.4286 * M + 0.4506 * S, 0.0259 * L + 0.7828 * M - 0.8087 * S]; };
/** ¿Se confunden dos colores a simple vista? (para que dos personas no lleven el mismo en la partida) */
export const parecido = (a, b) => { const A = lab(a), B = lab(b); return Math.hypot((A[0] - B[0]) * 0.8, A[1] - B[1], A[2] - B[2]) < 0.085; };
/** Un color cualquiera, siempre vivo. */
export const colorAzar = () => deHsl(Math.random() * 360, 0.7 + Math.random() * 0.3, 0.42 + Math.random() * 0.24);

const CSS = `.pal{grid-column:1/-1;container-type:size;min-height:min(300px,100%);display:grid;grid-template-rows:minmax(56px,1fr) auto auto auto;gap:11px;padding:3px}
.pal [role=slider]{position:relative;border:3px solid var(--ink);border-radius:16px;touch-action:none;cursor:pointer;-webkit-user-select:none;user-select:none}
.pal [role=slider]:focus-visible{outline:4px solid var(--blue);outline-offset:2px}
.palg{background:linear-gradient(#fff,transparent 50%,#0000 50%,#000),linear-gradient(90deg,#f00,#ff0 16.67%,#0f0 33.33%,#0ff 50%,#00f 66.67%,#f0f 83.33%,#f00)}
.palg::before{content:"";position:absolute;inset:0;border-radius:12px;background:linear-gradient(#fff,#000);opacity:var(--ap,0)}
.palv{height:30px;margin:0 15px;background:linear-gradient(90deg,var(--gr),var(--vi))}
.pal i{position:absolute;width:38px;height:38px;margin:-19px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 0 3px var(--ink),0 4px 9px #0006;background:var(--el);pointer-events:none;transition:width .12s,height .12s,margin .12s}
.pal .va i{width:56px;height:56px;margin:-28px}.pal .palv i{width:30px;height:30px;margin:-15px;top:50%}.pal .palv.va i{width:40px;height:40px;margin:-20px}
.pal small{display:flex;justify-content:space-between;margin:-7px 3px 0;font:800 11px Nunito,sans-serif;color:#56577a}
.palr{display:grid;grid-template-columns:repeat(8,1fr);gap:7px}.palr button{height:38px;width:100%;border:3px solid var(--ink);border-radius:12px;box-shadow:0 3px 0 var(--ink);padding:0}.palr button.on{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--ink)}
@container (max-height:240px){.pal small{display:none}.palg,.palv{border-radius:13px}.palv{height:24px}.palr button{height:30px}}
@container (max-height:150px){.palr{display:none}}`;
let hecho = false;
/**
 * Pone la paleta dentro de caja. o: { color, vivos: [[color, nombre]…], cambia(color, final) }. cambia se llama mientras se arrastra (final = false) y al soltar.
 * Devuelve { pon(color) } para moverla desde fuera.
 */
export function paleta(caja, o) {
  if (!hecho) { hecho = true; const s = document.createElement('style'); s.textContent = (self.PAz || String)(CSS, 1); document.head.append(s); }
  const e = document.createElement('div'); e.className = 'pal';
  e.innerHTML = `<div class="palg" role="slider" tabindex="0" aria-label="Color. Flechas a los lados: tono. Arriba y abajo: más claro o más oscuro" aria-valuemin="0" aria-valuemax="360"><i></i></div><div class="palv" role="slider" tabindex="0" aria-label="Viveza del color" aria-valuemin="0" aria-valuemax="100"><i></i></div><small><span>Apagado</span><span>Vivo</span></small><div class="palr">${o.vivos.map(([c, n]) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${n}"></button>`).join('')}</div>`;
  caja.append(e);
  const [g, v] = e.querySelectorAll('[role=slider]'), pg = g.firstElementChild, pv = v.firstElementChild; let h = 0, s = 1, l = 0.5, mia = false;   // mia: la viveza la ha elegido a mano (si no, la paleta da siempre colores vivos)
  const color = () => deHsl(h, s, l);
  function pinta() {
    const c = color(); pg.style.left = h / 3.6 + '%'; pg.style.top = (1 - l) * 100 + '%'; pv.style.left = s * 100 + '%';
    for (const [k, x] of [['--el', c], ['--gr', deHsl(h, 0, l)], ['--vi', deHsl(h, 1, l)]]) e.style.setProperty(k, x);
    e.style.setProperty('--ap', mia ? 1 - s : 0);
    g.setAttribute('aria-valuenow', Math.round(h)); g.setAttribute('aria-valuetext', c); v.setAttribute('aria-valuenow', Math.round(s * 100));
    for (const b of e.querySelectorAll('[data-c]')) b.classList.toggle('on', b.dataset.c === c);
  }
  const pon = (c) => { if (esColor(c)) { [h, s, l] = aHsl(c); mia = false; pinta(); } };
  const manda = (fin) => { pinta(); o.cambia(color(), fin); };
  function arrastra(b, f) {
    b.onpointerdown = (ev) => { b.setPointerCapture(ev.pointerId); b.classList.add('va'); mueve(ev); ev.preventDefault(); b.focus({ preventScroll: true }); };
    const mueve = (ev) => { const r = b.getBoundingClientRect(); f(lim((ev.clientX - r.left) / r.width), lim((ev.clientY - r.top) / r.height)); manda(false); };
    b.onpointermove = (ev) => { if (b.hasPointerCapture(ev.pointerId)) mueve(ev); };
    b.onpointerup = b.onpointercancel = () => { if (b.classList.contains('va')) { b.classList.remove('va'); manda(true); } };
  }
  arrastra(g, (x, y) => { h = Math.min(359.9, x * 360); l = lim(1 - y, 0.05, 0.97); if (!mia) s = 1; });
  arrastra(v, (x) => { s = x; mia = true; });
  e.onkeydown = (ev) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key]; if (!d || !ev.target.matches('[role=slider]')) return; ev.preventDefault();
    if (ev.target === v) { s = lim(s + (d[0] + d[1]) * 0.04); mia = true; } else { if (!mia) s = 1; h = (h + d[0] * 6 + 360) % 360; l = lim(l + d[1] * 0.03, 0.05, 0.97); } manda(true);
  };
  e.onclick = (ev) => { const b = ev.target.closest('[data-c]'); if (b) { pon(b.dataset.c); manda(true); } };
  pon(o.color);
  return { pon };
}
