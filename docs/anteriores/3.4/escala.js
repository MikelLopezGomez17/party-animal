// CoCo Party: el tamaño de toda la interfaz se gradúa aquí. Los estilos se escriben en su medida de diseño y PAz los encoge
// antes de usarlos: botones, letras, cajas, iconos e imágenes. Hay un número para los móviles y otro para las pantallas grandes.
//  · Las letras nunca bajan de 11 px y los bordes de 3 px o menos se quedan como están.
//  · No cambia las condiciones de @media y @container, ni los porcentajes, ni las medidas de pantalla que sirven para colocar
//    (80vw o más, o sueltas). Lo que lleve la marca /*fijo*/ se queda tal cual (el QR en grande, por ejemplo).
//  · En los móviles, además, cada tamaño de letra suma lo que diga --mas. La partida (el mando y sus ventanas) pone 1 px; los menús, nada.
// Va justo detrás de los estilos de index.html; los de cada módulo pasan por (self.PAz || String)(`…`).
// También dice aquí qué clase de aparato es (PA_AP y <html data-ap>), porque cada clase tiene sus pantallas.
(function () {
  var D = window.screen || {}, W = window, LADO = Math.min(D.width || W.innerWidth, D.height || W.innerHeight), LARGO = Math.max(D.width || W.innerWidth, D.height || W.innerHeight);

  // ---------- Las cinco clases de aparato ----------
  // movil: el lado corto de la pantalla mide menos de 600 puntos · tablet: más grande y se maneja con el dedo · portatil y monitor:
  // con ratón, según lo larga que sea la pantalla · tele: por el nombre del navegador. Dentro de cada clase, cada pantalla se adapta
  // sola a su tamaño. Con ?ap=tablet (o la que sea) se elige a mano, para las pruebas.
  var UA = navigator.userAgent, Q = W.location.search, TELE = /SMART-?TV|Smart ?TV|Tizen(?!.*Mobile)|Web0S|webOS|NetCast|HbbTV|BRAVIA|Google ?TV|Android ?TV|\bAFT[A-Z]+\b|CrKey|VIDAA|Hisense|\bTV Bro\b/i;
  var AP = (/[?&]ap=(movil|tablet|portatil|monitor|tele)\b/.exec(Q) || [])[1];
  function es(q) { return !!(W.matchMedia && W.matchMedia(q).matches); }
  if (!AP) AP = /[?&]tele\b/.test(Q) || TELE.test(UA) ? 'tele' : LADO < 600 ? 'movil' : es('(pointer:coarse)') || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1) ? 'tablet' : LARGO <= 1680 ? 'portatil' : 'monitor';
  W.PA_AP = AP;
  document.documentElement.setAttribute('data-ap', AP);

  // ---------- Fotogramas por segundo ----------
  // En los móviles se eligen en Opciones (30, 60 o 120). Todo lo que se dibuja pide su turno con requestAnimationFrame: aquí se le da
  // como mucho esas veces por segundo. Con 120, lo que dé la pantalla.
  W.PA_FPS = 0;
  if (AP === 'movil' && W.requestAnimationFrame) (function () {
    var pide = W.requestAnimationFrame.bind(W), quita = W.cancelAnimationFrame.bind(W), cola = [], van = [], n = 0, puesto = 0, ult = 0, v = 0;
    try { v = Number(W.localStorage.getItem('pa.fps')); } catch (e) { /* sin almacenamiento */ }
    W.PA_FPS = v === 30 || v === 120 ? v : 60;
    function tic(t) {
      puesto = 0;
      var paso = 1000 / W.PA_FPS;
      if (W.PA_FPS < 120 && t - ult < paso - 3) { puesto = pide(tic); return; }
      ult = Math.max(Math.min(ult + paso, t), t - paso);
      van = cola; cola = [];
      for (var i = 0; i < van.length; i++) if (van[i]) try { van[i][1](t); } catch (e) { falla(e); }
      van = [];
    }
    function falla(e) { setTimeout(function () { throw e; }); }
    W.requestAnimationFrame = function (f) { cola.push([++n, f]); if (!puesto) puesto = pide(tic); return n; };
    W.cancelAnimationFrame = function (id) { [cola, van].forEach(function (l) { for (var i = 0; i < l.length; i++) if (l[i] && l[i][0] === id) l[i] = null; }); if (!cola.length && puesto) { quita(puesto); puesto = 0; } };
  })();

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
  // 'font:400 17px/1.1 …' → 'font:400 calc(17px + var(--mas,0px))/1.1 …'. Los tamaños en em o % ya van detrás del de su caja
  var LETRA = /^(?:(?:clamp|min|max|calc)\(|-?(?:\d+\.?\d*|\.\d+)(?:px|[dsl]?v[wh]|vmin|vmax|cqw|cqh|cqmin|cqmax))/;
  function mas(v) {
    for (var i = 0, n = v.length, ini, p, c; i < n; i++) {
      while (v.charAt(i) === ' ') i++;
      for (ini = i, p = 0; i < n; i++) {
        c = v.charAt(i);
        if (c === '(') p++;
        else if (c === ')') p--;
        else if (!p && /[\s\/!,]/.test(c)) break;
      }
      if (LETRA.test(v.slice(ini, i))) return v.slice(0, ini) + 'calc(' + v.slice(ini, i) + ' + var(--mas,0px))' + v.slice(i);
    }
    return v;
  }
  // Una declaración: «propiedad:valor». Lo que va entre comillas no se toca
  function decl(d) {
    var x = gradua(d);
    return AP === 'movil' && /^\s*(?:\/\*[\s\S]*?\*\/\s*)*font(?:-size)?\s*:/.test(x) ? x.slice(0, x.indexOf(':') + 1) + mas(x.slice(x.indexOf(':') + 1)) : x;
  }
  function gradua(d) {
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
