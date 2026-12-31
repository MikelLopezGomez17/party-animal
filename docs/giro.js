// CoCo Party: el candado del giro, en los móviles y las tablets.
// Con el candado cerrado la pantalla se queda como está aunque se gire el aparato. Donde el navegador lo deja (la app instalada, a pantalla completa) se
// bloquea el giro de verdad. Donde no lo deja (los iPhone, una pestaña normal), el aparato gira y la página se da la vuelta sola para quedarse como estaba:
// el cuerpo entero se coloca girado, y todo lo que mira el tamaño de la pantalla (innerWidth, @media, vw y vh) o dónde se toca (clientX,
// getBoundingClientRect) responde como si no hubiera girado nada. Así el resto del juego no tiene que saberlo.
//  · Un minijuego que se juega tumbado (o de pie) lo pide con PAgiro.pide('h' o 'v') al empezar: con el candado cerrado, el mando sale ya en esa postura.
//  · Mientras se escribe, la página sigue al aparato: el teclado es suyo y sale siempre como él.
//  · Los botones llevan data-cand (PAgiro.boton) y el dibujo, abierto o cerrado, lo elige <html data-cand>. Al tocar uno salta el aviso «pa-cand».
// self.PAgiro = { cerrado, pose, pon(si), pide(pose), boton(clases) } · En los demás aparatos no existe.
(function () {
  var W = window, D = document, R = D.documentElement;
  if (!/^(movil|tablet)$/.test(R.getAttribute('data-ap'))) return;

  // Las medidas de verdad de la pantalla
  function lee(n) { for (var o = W; o; o = Object.getPrototypeOf(o)) { var d = Object.getOwnPropertyDescriptor(o, n); if (d) return d; } return null; }
  var dW = lee('innerWidth'), dH = lee('innerHeight');
  if (!dW || !dW.get || !dH || !dH.get) return;
  function ancho() { return dW.get.call(W); }
  function alto() { return dH.get.call(W); }
  function pose() { var t = W.screen && screen.orientation && screen.orientation.type; return t ? (/^land/.test(t) ? 'h' : 'v') : typeof W.orientation === 'number' ? (Math.abs(W.orientation) === 90 ? 'h' : 'v') : ancho() > alto() ? 'h' : 'v'; }
  function angulo() { var a = typeof W.orientation === 'number' ? W.orientation : W.screen && screen.orientation ? screen.orientation.angle : 0; return ((a || 0) + 360) % 360; }

  // ---------- El candado ----------
  // Cerrado o abierto se recuerda siempre; en qué postura, solo mientras el juego está abierto: al volver a abrirlo se queda como se tenga el aparato
  var K = 'pa.giro', fijo = null, pide = null, base = 0, giro = 0, w0 = 0, h0 = 0;
  function guarda(si) { try { localStorage.setItem(K, si ? '1' : '0'); if (si) sessionStorage.setItem(K, fijo); else sessionStorage.removeItem(K); } catch (e) { /* sin almacenamiento */ } }
  function escribe() { var a = D.activeElement; return !!a && (a.isContentEditable || a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit|color|file)$/.test(a.type))); }
  /** Cuánto hay que girar la página para que se quede como estaba: 0, 90 o -90 grados. */
  function cuanto() {
    var q = fijo && (pide || fijo);
    if (!q || escribe()) return 0;
    if (pose() === q) { base = angulo(); return 0; }
    var g = (base - angulo() + 360) % 360;
    return g === 90 ? 90 : g === 270 ? -90 : q === 'h' ? 90 : -90;
  }

  // ---------- La página girada ----------
  var OTRO = { width: 'height', height: 'width', portrait: 'landscape', landscape: 'portrait', min: 'max', max: 'min' };
  function medio(t) {
    return t.replace(/\b(width|height|portrait|landscape)\b/g, function (m) { return OTRO[m]; })
      .replace(/\b(?:(min|max)-)?aspect-ratio\s*:\s*(\d+)\s*\/\s*(\d+)/g, function (m, p, a, b) { return (p ? OTRO[p] + '-' : '') + 'aspect-ratio: ' + b + '/' + a; });
  }
  function medida(t) { return t.replace(/(\d)([dsl]?)v([wh])\b/g, function (m, n, d, q) { return n + d + 'v' + (q === 'w' ? 'h' : 'w'); }); }
  var hojas = new WeakMap(), puestas = new Set();
  // De cada hoja de estilos se apuntan una vez las reglas que dependen de la pantalla, con su texto de siempre y el girado
  function mira1(reglas, l) {
    for (var i = 0; i < reglas.length; i++) {
      var r = reglas[i], t;
      if (r.media && r.media.mediaText && r.cssRules) { t = r.media.mediaText; if (medio(t) !== t) l.push([r.media, 'mediaText', t, medio(t)]); }
      if (r.style && /\dd?s?l?v[wh]\b/.test(t = r.style.cssText)) l.push([r.style, 'cssText', t, medida(t)]);
      if (r.cssRules && r.cssRules.length) mira1(r.cssRules, l);
    }
  }
  function hoja(s, si) {
    var l = hojas.get(s);
    if (!l) { if (!si) return; l = []; try { mira1(s.cssRules, l); } catch (e) { /* de otra dirección: no se puede leer */ } hojas.set(s, l); }
    for (var i = 0; i < l.length; i++) l[i][0][l[i][1]] = l[i][si ? 3 : 2];
    if (si) puestas.add(s); else puestas.delete(s);
  }
  function estilos(si) { [].forEach.call(D.styleSheets, function (s) { if (puestas.has(s) !== si) hoja(s, si); }); }
  // Lo que se toca y lo que se mide, contado en la página girada
  function dentro(x, y) { return giro === 90 ? [y, w0 - x] : [h0 - y, x]; }
  var listo = false;
  function instala() {
    if (listo) return; listo = true;
    function cambia(o, n, f) { var d = Object.getOwnPropertyDescriptor(o, n); if (d && d.get && d.configurable) Object.defineProperty(o, n, { configurable: true, enumerable: d.enumerable, set: d.set, get: function () { return f.call(this, d.get); } }); }
    Object.defineProperty(W, 'innerWidth', { configurable: true, enumerable: true, set: dW.set, get: function () { return giro ? alto() : ancho(); } });
    Object.defineProperty(W, 'innerHeight', { configurable: true, enumerable: true, set: dH.set, get: function () { return giro ? ancho() : alto(); } });
    [W.MouseEvent, W.Touch].forEach(function (C) {
      if (!C) return;
      var X = lee1(C, 'clientX'), Y = lee1(C, 'clientY');
      if (!X || !Y) return;
      ['clientX', 'pageX', 'x'].forEach(function (n) { cambia(C.prototype, n, function (g) { return giro ? dentro(X.call(this), Y.call(this))[0] : g.call(this); }); });
      ['clientY', 'pageY', 'y'].forEach(function (n) { cambia(C.prototype, n, function (g) { return giro ? dentro(X.call(this), Y.call(this))[1] : g.call(this); }); });
    });
    var caja = Element.prototype.getBoundingClientRect, mm = W.matchMedia, punto = D.elementFromPoint;
    Element.prototype.getBoundingClientRect = function () {
      var r = caja.call(this);
      return !giro ? r : giro === 90 ? new W.DOMRect(r.top, w0 - r.right, r.height, r.width) : new W.DOMRect(h0 - r.bottom, r.left, r.height, r.width);
    };
    D.elementFromPoint = function (x, y) { return !giro ? punto.call(D, x, y) : giro === 90 ? punto.call(D, w0 - y, x) : punto.call(D, y, h0 - x); };
    W.matchMedia = function (q) { return mm.call(W, giro ? medio(String(q)) : q); };
    // Los estilos que lleguen con la página ya girada (los de cada minijuego se añaden al empezarlo)
    new MutationObserver(function (l) { if (giro && l.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeName === 'STYLE' || (n.querySelector && n.querySelector('style')); }); })) estilos(true); }).observe(R, { childList: true, subtree: true });
    var s = D.createElement('style');
    s.textContent = 'html[data-girada]{overflow:hidden}html[data-girada] body{position:fixed!important;left:0!important;top:0!important;width:var(--gw)!important;height:var(--gh)!important;margin:0!important;transform-origin:0 0!important;transform:var(--gt)!important}';
    D.head.appendChild(s);
  }
  function lee1(C, n) { var d = Object.getOwnPropertyDescriptor(C.prototype, n); return d && d.get; }

  function mira(e) {
    var g = cuanto(), w = ancho(), h = alto();
    if (g === giro && (!g || (w === w0 && h === h0))) return;
    var antes = giro;
    w0 = w; h0 = h; giro = g;
    if (g) {
      instala();
      R.style.setProperty('--gw', h + 'px'); R.style.setProperty('--gh', w + 'px');
      R.style.setProperty('--gt', g === 90 ? 'translate(' + w + 'px,0px) rotate(90deg)' : 'translate(0px,' + h + 'px) rotate(-90deg)');
      R.setAttribute('data-girada', '');
    } else R.removeAttribute('data-girada');
    if (!antes !== !g) estilos(!!g);
    if (!e || e.type !== 'resize') W.dispatchEvent(new Event('resize'));   // (si ya es un cambio de tamaño, los demás se enteran por él)
  }
  // El bloqueo de verdad, donde se puede; donde no, se queda el de arriba
  function nativo() {
    var o = W.screen && screen.orientation;
    if (!o || !o.lock) return;
    try {
      if (!fijo) { o.unlock(); return; }
      var p = o.lock((pide || fijo) === 'h' ? 'landscape' : 'portrait');
      if (p && p.then) p.then(function () { mira(); }, function () { /* este navegador no lo deja aquí */ });
    } catch (e) { /* tampoco */ }
  }
  function pinta() {
    if (fijo) R.setAttribute('data-cand', fijo); else R.removeAttribute('data-cand');
    [].forEach.call(D.querySelectorAll('[data-cand]'), function (b) { if (b !== R) b.setAttribute('aria-pressed', fijo ? 'true' : 'false'); });
  }
  function pon(si) { fijo = si ? (giro ? pide || fijo : pose()) : null; if (si && !giro) base = angulo(); guarda(si); pinta(); nativo(); mira(); }
  var DIB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="cab" d="M7.600 11V7.300a4.400 4.400 0 0 1 8.500-1.500"/><path class="cce" d="M7.600 11V7.400a4.400 4.400 0 0 1 8.800 0V11"/><rect x="4.500" y="11" width="15" height="9.800" rx="2.400"/><path d="M12 15v2"/></svg>';

  W.PAgiro = {
    get cerrado() { return !!fijo; },
    get pose() { return fijo; },
    pon: pon,
    pide: function (p) { p = p === 'h' || p === 'v' ? p : null; if (p === pide) return; pide = p; if (fijo) { nativo(); mira(); } },
    boton: function (c, id) { return '<button class="' + (c || '') + ' cdl" type="button"' + (id ? ' id="' + id + '"' : '') + ' data-cand aria-pressed="' + (fijo ? 'true' : 'false') + '" aria-label="Candado del giro de la pantalla">' + DIB + '</button>'; },
  };
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-cand]');
    if (!b) return;
    pon(!fijo);
    W.dispatchEvent(new CustomEvent('pa-cand', { detail: { on: !!fijo, pose: fijo } }));
  });
  ['resize', 'orientationchange', 'pageshow', 'focusin', 'focusout'].forEach(function (n) { W.addEventListener(n, function (e) { if (fijo || giro) { mira(e); if (n === 'orientationchange') { setTimeout(mira, 90); setTimeout(mira, 420); } } }); });
  if (W.screen && screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', function () { if (fijo || giro) mira(); });
  D.addEventListener('fullscreenchange', function () { if (fijo) nativo(); });
  D.addEventListener('DOMContentLoaded', function () { pinta(); if (fijo) { nativo(); mira(); } });

  try { if (localStorage.getItem(K) === '1') { var p = sessionStorage.getItem(K); fijo = p === 'h' || p === 'v' ? p : pose(); base = pose() === fijo ? angulo() : 0; guarda(true); pinta(); } } catch (e) { /* sin almacenamiento */ }
})();
