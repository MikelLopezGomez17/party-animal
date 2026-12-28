// CoCo Party: el tamaño de toda la interfaz se gradúa aquí. Los estilos se escriben en su medida de diseño y PAz los encoge
// antes de usarlos: botones, letras, cajas, iconos e imágenes. Hay un número para los móviles y otro para las pantallas grandes.
//  · Las letras nunca bajan de 11 px y los bordes de 3 px o menos se quedan como están.
//  · No cambia las condiciones de @media y @container, ni los porcentajes, ni las medidas de pantalla que sirven para colocar
//    (80vw o más, o sueltas). Lo que lleve la marca /*fijo*/ se queda tal cual (el QR en grande, por ejemplo).
// Va justo detrás de los estilos de index.html; los de cada módulo pasan por (self.PAz || String)(`…`).
(function () {
  var D = window.screen || {}, W = window, LADO = Math.min(D.width || W.innerWidth, D.height || W.innerHeight);
  var Z = W.PA_Z || (LADO < 600 ? 0.86 : 0.9);   // móviles · tabletas, ordenadores y teles
  var NUM = /(^|[^\w.#-])(-?(?:\d+\.?\d*|\.\d+))(px|[dsl]?vh|[dsl]?vw|vmin|vmax|cqw|cqh|cqmin|cqmax)\b/g;
  var SUELTAS = /^(font|font-size|gap|row-gap|column-gap|border-radius)$|^(padding|margin)/, FUERA = /^(stroke|grid-area|content)/;
  function r(n) { return Math.round(n * 100) / 100; }
  // dentro: ¿esa medida está dentro de clamp(), min() o max()?
  function dentro(v, i) {
    var p = 0, m;
    for (; i >= 0; i--) {
      var c = v.charAt(i);
      if (c === ')') p++;
      else if (c === '(') { if (p) p--; else { m = /(clamp|min|max)$/.test(v.slice(0, i)); if (m) return true; } }
    }
    return false;
  }
  function valor(prop, v) {
    if (FUERA.test(prop) || v.indexOf('/*fijo*/') >= 0) return v;
    var letra = prop === 'font' || prop === 'font-size', suelta = SUELTAS.test(prop);
    return v.replace(NUM, function (todo, antes, num, u, i) {
      var n = +num, a = Math.abs(n), q;
      if (u === 'px') {
        if (a <= 3) return todo;
        q = Math.round(a * Z * 4) / 4;
        if (letra) q = Math.max(q, Math.min(a, 11));
        return antes + (n < 0 ? -q : q) + 'px';
      }
      if (a >= 80 || !(suelta || dentro(v, i))) return todo;
      return antes + r(n * Z) + u;
    });
  }
  // Una declaración: «propiedad:valor». Lo que va entre comillas no se toca
  function decl(d) {
    var i = d.indexOf(':');
    if (i < 0) return d;
    var prop = d.slice(0, i).replace(/\/\*[\s\S]*?\*\//g, '').trim(), v = d.slice(i + 1);
    if (!/^[\w-]+$/.test(prop) || !/\d(px|v|cq)/.test(v)) return d;
    if (v.indexOf('"') < 0 && v.indexOf("'") < 0) return d.slice(0, i + 1) + valor(prop, v);
    return d.slice(0, i + 1) + v.split(/("[^"]*"|'[^']*')/).map(function (t) { return /^["']/.test(t) ? t : valor(prop, t); }).join('');
  }
  W.PAz = function (css) {
    if (Z === 1) return css;
    var out = '', ini = 0, par = 0, q = 0, i = 0, n = css.length, c;
    for (; i < n; i++) {
      c = css.charCodeAt(i);
      if (q) { if (c === q) q = 0; continue; }
      if (c === 34 || c === 39) q = c;                                                          // comillas
      else if (c === 47 && css.charCodeAt(i + 1) === 42) { i = css.indexOf('*/', i + 2) + 1; if (!i) break; }   // comentario
      else if (c === 40) par++;
      else if (c === 41) { if (par) par--; }
      else if (par) continue;
      else if (c === 123) { out += css.slice(ini, i + 1); ini = i + 1; }                         // { : lo de antes era un selector o una condición
      else if (c === 59 || c === 125) { out += decl(css.slice(ini, i)) + css.charAt(i); ini = i + 1; }   // ; o } : una declaración
    }
    return out + css.slice(ini);
  };
  W.PAz.k = Z;                                                       // para las medidas que calcula el código
  W.PAz.v = function (v) { return Z === 1 ? v : valor('font-size', v); };   // para un tamaño suelto: 'clamp(26px,4vw,60px)'
  var e = document.querySelector('style');
  if (e) e.textContent = W.PAz(e.textContent);
})();
