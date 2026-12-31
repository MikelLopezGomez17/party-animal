// Para que el juego funcione en el navegador de las teles de 2022 en adelante (Samsung: Chromium 85, LG: 87), que son
// mucho más viejos que los de los móviles. Se carga antes que nada. En un navegador al día no hace nada.
// Con ?viejo en la dirección se fuerza todo lo de abajo, para probarlo en un ordenador.
const FORZADO = /[?&]viejo\b/.test(location.search);
const pon = (p, n, f) => { if (!(n in p)) Object.defineProperty(p, n, { value: f, configurable: true, writable: true }); };
const at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? i + this.length : i]; };
for (const C of [Array, String, Object.getPrototypeOf(Int8Array)]) pon(C.prototype, 'at', at);
pon(Object, 'hasOwn', (o, k) => Object.prototype.hasOwnProperty.call(o, k));
pon(Element.prototype, 'replaceChildren', function (...n) { while (this.firstChild) this.removeChild(this.firstChild); this.append(...n); });
for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D, window.Path2D]) if (C) pon(C.prototype, 'roundRect', function (x, y, w, h, r = 0) {
  const l = (Array.isArray(r) ? r : [r]).map((q) => Math.max(0, Math.min(Number(q) || 0, Math.abs(w) / 2, Math.abs(h) / 2))), [a = 0, b = a, c = a, d = b] = l;
  this.moveTo(x + a, y); this.lineTo(x + w - b, y); this.arcTo(x + w, y, x + w, y + b, b); this.lineTo(x + w, y + h - c); this.arcTo(x + w, y + h, x + w - c, y + h, c);
  this.lineTo(x + d, y + h); this.arcTo(x, y + h, x, y + h - d, d); this.lineTo(x, y + a); this.arcTo(x, y, x + a, y, a); this.closePath();
});

// ---------- Estilos ----------
// Lo que estas teles no entienden se cambia por algo parecido que sí: se lee cada hoja de estilos según llega y se reescribe
const no = (p, v) => FORZADO || !CSS.supports(p, v), V = { inset: no('inset', '0'), asp: no('aspect-ratio', '1'), dvh: no('height', '1dvh'), cq: no('width', '1cqw'), mix: no('color', 'color-mix(in srgb,red 50%,blue)'), safe: no('align-content', 'safe center') };
let has = true; if (!FORZADO) try { document.querySelector(':has(*)'); has = false; } catch { /* no lo entiende */ }
const TIENE = [], PROPS = [];   // [de quién, qué tiene que llevar dentro, clase] y [de quién, proporción, si manda el alto]
const CAJAS = [], SEGUN = [], MED = new WeakMap();   // lo que mide por su propia caja (container) y [de quién, condición, clase] de cada @container
// @container (condición){ reglas } → las mismas reglas con una clase que se pone cuando la caja cumple la condición. Vale también para el mando que se dibuja en la explicación
function cajas(t) {
  let o = '', i = 0; for (;;) {
    const a = t.indexOf('@container', i), b = a < 0 ? -1 : t.indexOf('{', a); if (b < 0) return o + t.slice(i); let n = 1, f = b + 1; for (; f < t.length && n; f++) { if (t[f] === '{') n++; else if (t[f] === '}') n--; }
    const cond = t.slice(a + 10, b).replace(/^\s*[\w-]*\s*(?=\()/, '').trim(), d = t.slice(b + 1, f - 1), q = /#cmg(?![\w-])/.test(d) ? '#cmg' : /\.pal(?![\w-])/.test(d) ? '.pal' : ''; o += t.slice(i, a); i = f;
    if (!q) { o += `@media ${cond}{${d}}`; continue; } let k = SEGUN.findIndex((x) => x[0] === q && x[1] === cond); if (k < 0) k = SEGUN.push([q, cond, `q-c${SEGUN.length}`]) - 1;
    const c = SEGUN[k][2], re = q === '#cmg' ? /#cmg(?![\w-])/g : /\.pal(?![\w-])/g; o += d.replace(/([^{}]+)(\{[^{}]*\})/g, (m, s, r) => s.split(',').map((x) => (x.search(re) < 0 ? `${q}.${c} ${x.trim()}` : x.replace(re, `${q}.${c}`))).join(',') + r);
  }
}
const cumple = (cond, w, h) => (cond.match(/\([^)]*\)/g) || []).every((x) => { const [p, v] = x.slice(1, -1).split(':').map((y) => y.trim()); if (p === 'orientation') return (v === 'portrait') === (h >= w); const [a, b = 1] = v.split('/').map(parseFloat), z = /aspect/.test(p) ? w / h : /width/.test(p) ? w : h; return /^min/.test(p) ? z >= a / b : z <= a / b; });
const parte = (s) => { const o = []; let n = 0, a = ''; for (const c of s) { if (c === '(') n++; else if (c === ')') n--; if (c === ' ' && !n) { if (a) o.push(a); a = ''; } else a += c; } if (a) o.push(a); return o; };
function baja(t) {
  if (V.inset) t = t.replace(/([;{\s])inset:([^;}!]+)(!important)?/g, (m, a, v, i = '') => { const [p, q = p, r = p, s = q] = parte(v.trim()); return `${a}top:${p}${i};right:${q}${i};bottom:${r}${i};left:${s}${i}`; });
  if (V.dvh) t = t.replace(/(\d)[dsl]v([hw])\b/g, '$1v$2');
  if (V.cq) t = cajas(t).replace(/(-?\d*\.?\d+)cq(w|h|i|b|min|max)\b/g, (m, a, u) => { u = { i: 'w', b: 'h' }[u] || u; return `calc(var(--cq${u},1v${u})*${a})`; }).replace(/([^{}]+)\{([^{}]*?)container(?:-type)?:[^;}]+;?([^{}]*)\}/g, (m, s, a, z) => { const q = s.replace(/\/\*[\s\S]*?\*\//g, '').trim(); if (!CAJAS.includes(q)) CAJAS.push(q); return `${s}{${a}${z}}`; });
  if (V.mix) t = t.replace(/color-mix\(in \w+,\s*((?:[^(),]|\([^()]*\))+?)(?:\s+[\d.]+%)?\s*,(?:[^()]|\([^()]*\))*\)/g, '$1');
  if (V.safe) t = t.replace(/:safe (center|start|end)/g, ':$1');
  if (has) t = t.replace(/([^\s,{}>~+]*?)(:not\()?:has\(((?:[^()]|\([^()]*\))*)\)/g, (m, x, neg, y) => {
    const base = x || '*'; let i = TIENE.findIndex((q) => q[0] === base && q[1] === y); if (i < 0) i = TIENE.push([base, y, `t-h${TIENE.length}`]) - 1;
    return `${x}${neg || ''}.${TIENE[i][2]}`;
  });
  if (V.asp) t = t.replace(/([^{}]*)\{([^{}]*?)aspect-ratio:\s*([\d.]+)(?:\s*\/\s*([\d.]+))?([^{}]*)\}/g, (m, s, a, n, d = 1, z) => {
    const c = a + z; if (!/^\s*(from|to|[\d.]+%)/.test(s)) PROPS.push([s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[\s\S]*;/, '').trim(), n / d, /(^|;|\s)height:/.test(c) && !/(^|;|\s)width:/.test(c)]);
    return `${s}{${a}${z}}`;
  });
  return t;
}
function repasa() {
  for (const s of CAJAS) { let l; try { l = document.querySelectorAll(s); } catch { continue; } for (const e of l) { const w = e.clientWidth, h = e.clientHeight, k = `${w}x${h}`; if (!w || !h || MED.get(e) === k) continue; MED.set(e, k); for (const [u, v] of [['w', w], ['h', h], ['min', Math.min(w, h)], ['max', Math.max(w, h)]]) e.style.setProperty(`--cq${u}`, `${v / 100}px`); } }
  for (const [s, c, k] of SEGUN) for (const e of document.querySelectorAll(s)) { const x = e.querySelector('.cmgb') || e, w = x.clientWidth, h = x.clientHeight; if (!w || !h) continue; const si = cumple(c, w, h); if (e.classList.contains(k) !== si) e.classList.toggle(k, si); }
  for (const [x, y, c] of TIENE) { let l; try { l = document.querySelectorAll(x); } catch { continue; } for (const e of l) { const si = [...e.querySelectorAll(y.replace(/^>\s*/, ':scope>'))].length > 0; if (e.classList.contains(c) !== si) e.classList.toggle(c, si); } }
  for (const [s, k, alto] of PROPS) { let l; try { l = document.querySelectorAll(s); } catch { continue; } for (const e of l) { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue; const w = e.offsetWidth, h = e.offsetHeight; if (alto) { if (h && Math.abs(w - h * k) > 1.5) e.style.width = `${Math.round(h * k)}px`; } else if (w && Math.abs(h - w / k) > 1.5) e.style.height = `${Math.round(w / k)}px`; } }
}
if (has || Object.values(V).some(Boolean)) {
  const hecho = new WeakSet(), hoja = (s) => { if (hecho.has(s) || !s.textContent) return; hecho.add(s); s.textContent = baja(s.textContent); };
  let pend = 0; const luego = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; repasa(); }); };
  document.querySelectorAll('style').forEach(hoja); repasa();
  new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.nodeName === 'STYLE') hoja(n); luego(); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  addEventListener('resize', luego); setInterval(luego, 500);
}
