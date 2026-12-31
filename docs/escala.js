// CoCo Party: el tamaño de toda la interfaz se gradúa aquí. Los estilos se escriben en su medida de diseño y PAz los encoge
// antes de usarlos: botones, letras, cajas, iconos e imágenes. Hay un número para los móviles, otro para las pantallas grandes y otro,
// algo mayor, para los menús y el mando de las tablets: llevan las mismas pantallas que el móvil y ahí hay más sitio.
//  · Las letras nunca bajan de 11 px (12,5 en los menús y el mando de las tablets) y los bordes de 3 px o menos se quedan como están.
//  · No cambia las condiciones de @media y @container, ni los porcentajes, ni las medidas de pantalla que sirven para colocar
//    (80vw o más, o sueltas). Lo que lleve la marca /*fijo*/ se queda tal cual (el QR en grande, por ejemplo).
//  · En los móviles y las tablets, además, cada tamaño de letra suma lo que diga --mas. La partida (el mando y sus ventanas) pone 1 px; los menús, nada.
// Va justo detrás de los estilos de index.html; los de cada módulo pasan por (self.PAz || String)(`…`), y los de los menús, por (…)(`…`, 1).
// También dice aquí qué clase de aparato es (PA_AP y <html data-ap>), porque cada clase tiene sus pantallas. El móvil, la tablet y el ordenador
// comparten los mismos menús y el mismo mando: <html data-mano>. La tele tiene los suyos.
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
  var PC = AP === 'portatil' || AP === 'monitor', DEDO = AP !== 'tele';   // DEDO: los que llevan los menús y el mando del móvil
  if (DEDO) document.documentElement.setAttribute('data-mano', '');

  // ---------- Fotogramas por segundo ----------
  // Se eligen en Opciones (30, 60 o 120), menos en las teles. Todo lo que se dibuja pide su turno con requestAnimationFrame: aquí se le da
  // como mucho esas veces por segundo. Con 120, lo que dé la pantalla.
  W.PA_FPS = 0;
  if (DEDO && W.requestAnimationFrame) (function () {
    var pide = W.requestAnimationFrame.bind(W), quita = W.cancelAnimationFrame.bind(W), cola = [], van = [], n = 0, puesto = 0, ult = 0, v = 0;
    try { v = Number(W.localStorage.getItem('pa.fps')); } catch (e) { /* sin almacenamiento */ }
    W.PA_FPS = v === 30 || v === 60 || v === 120 ? v : PC ? 120 : 60;   // en un ordenador, de entrada, lo que dé su pantalla
    function tic(t) {
      puesto = 0;
      var tope = W.PA_TOPE || W.PA_FPS, paso = 1000 / tope;   // (PA_TOPE: calidad.js)
      if (tope < 120 && t - ult < paso - 3) { puesto = pide(tic); return; }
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
  var M = W.PA_Z || (AP === 'tablet' ? 1.06 : PC ? Math.max(1, Math.min(1.7, 1.06 * Math.min(W.innerWidth / 1280, W.innerHeight / 700))) : Z), K = Z;
  // M: los menús y el mando (en un ordenador, según lo grande que sea la ventana). K: el que toca en cada regla
  // En los estilos de index.html: lo que se ve en la pantalla que aloja mientras se juega (marcadores, ruletas, carteles, el final) va con Z
  var JUEGO = /#(cine|cineord|turnfx|fly|mgi|mggu|mghow|msg|dicepop|roul|roulv|wheel|carr|overs|rnd|awd|prompt|game|mpau|toast|rside|ginfo|gcorner)\b|\.(ocard|vs|vcard|vteam|rside|corner|info|pin|rank|rk|pchip|ptag|evt|q(tit|ban|tir|car|fle|nom)|w(row|pos|face|mid|bar|aws|med|mo|rank|btn|crown|head)|gm[a-z]+)\b/;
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
        q = Math.round(a * K * 4) / 4;
        if (letra) q = Math.max(q, K > 1 ? 12.5 : Math.min(a, 11));
        return antes + (n < 0 ? -q : q) + 'px';
      }
      if (a >= 80 || !(suelta || dentro(v, i))) return todo;
      return antes + r(n * K) + u;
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
    return DEDO && /^\s*(?:\/\*[\s\S]*?\*\/\s*)*font(?:-size)?\s*:/.test(x) ? x.slice(0, x.indexOf(':') + 1) + mas(x.slice(x.indexOf(':') + 1)) : x;
  }
  function gradua(d) {
    var i = d.indexOf(':');
    if (i < 0) return d;
    var prop = d.slice(0, i).replace(/\/\*[\s\S]*?\*\//g, '').trim(), v = d.slice(i + 1);
    if (!/^[\w-]+$/.test(prop) || !/\d(px|v|cq)/.test(v)) return d;
    if (v.indexOf('"') < 0 && v.indexOf("'") < 0) return d.slice(0, i + 1) + valor(prop, v);
    return d.slice(0, i + 1) + v.split(/("[^"]*"|'[^']*')/).map(function (t) { return /^["']/.test(t) ? t : valor(prop, t); }).join('');
  }
  // Los estilos del mando, como en un móvil, solo para el que se dibuja en la explicación (demo.js): lo de #cmg, dentro de .dmf
  var guarda = [], MOV = 0.86;
  function soloMando(css) {
    var out = '', i = 0, n = css.length, ini, c, com, par, p, sel, cue;
    css = css.replace(/\/\*(?!fijo)[\s\S]*?\*\//g, ''); n = css.length;
    while (i < n) {
      for (ini = i, com = par = 0; i < n; i++) { c = css.charAt(i); if (com) { if (c === com) com = 0; } else if (c === '"' || c === "'") com = c; else if (c === '(') par++; else if (c === ')') par--; else if (!par && (c === '{' || c === ';')) break; }
      if (i >= n) break;
      if (css.charAt(i) === ';') { i++; continue; }
      sel = css.slice(ini, i).trim(); ini = ++i;
      for (p = 1, com = 0; i < n && p; i++) { c = css.charAt(i); if (com) { if (c === com) com = 0; } else if (c === '"' || c === "'") com = c; else if (c === '{') p++; else if (c === '}') p--; }
      cue = css.slice(ini, i - 1);
      if (sel.charAt(0) === '@') { if (/^@(media|container|supports)/.test(sel) && (cue = soloMando(cue))) out += sel + '{' + cue + '}'; continue; }
      sel = trozos(sel).filter(function (s) { return s.indexOf('#cmg') >= 0 && !/\.aqui|body>/.test(s); }).map(function (s) { return s.replace('#cmg', '.dmf #cmg'); });
      if (sel.length) { K = MOV; out += sel.join(',') + '{' + cue.split(/;(?![^(]*\))/).map(decl).join(';') + '}'; }
    }
    return out;
  }
  // Una lista de selectores, por las comas de fuera de los paréntesis
  function trozos(s) { var l = [], p = 0, a = 0, i = 0; for (; i < s.length; i++) { var c = s.charAt(i); if (c === '(') p++; else if (c === ')') p--; else if (c === ',' && !p) { l.push(s.slice(a, i)); a = i + 1; } } l.push(s.slice(a)); return l.map(function (x) { return x.trim(); }); }
  // q: 1 si son estilos de los menús. Dentro de los minijuegos, lo del mando (#cmg) lleva también la medida de los menús
  W.PAz = function (css, q) {
    if (Z === 1 && M === 1) return css;
    if (M !== Z && css.indexOf('#cmg') >= 0) guarda.push(css);
    K = q ? M : Z;
    var out = '', ini = 0, par = 0, com = 0, i = 0, n = css.length, c, sel;
    for (; i < n; i++) {
      c = css.charCodeAt(i);
      if (com) { if (c === com) com = 0; continue; }
      if (c === 34 || c === 39) com = c;                                                          // comillas
      else if (c === 47 && css.charCodeAt(i + 1) === 42) { i = css.indexOf('*/', i + 2) + 1; if (!i) break; }   // comentario
      else if (c === 40) par++;
      else if (c === 41) { if (par) par--; }
      else if (par) continue;
      else if (c === 123) {                                                                     // { : lo de antes era un selector o una condición
        sel = css.slice(ini, i); out += sel + '{'; ini = i + 1;
        if (M !== Z && (sel = sel.replace(/\/\*[\s\S]*?\*\//g, '')).indexOf('@') < 0) K = sel.indexOf('#cmg') >= 0 ? M : q && !JUEGO.test(sel) ? M : Z;
      }
      else if (c === 59 || c === 125) { out += decl(css.slice(ini, i)) + css.charAt(i); ini = i + 1; }   // ; o } : una declaración
    }
    return out + css.slice(ini);
  };
  W.PAz.k = Z;                                                       // para las medidas que calcula el código en la pantalla que aloja
  W.PAz.m = M;                                                       // … y en los menús y el mando
  W.PAz.movil = function () { var l = guarda; guarda = []; var t = l.map(soloMando).join('\n'); K = Z; return t; };   // lo que haya nuevo desde la última vez
  W.PAz.mm = M === Z ? M : MOV;                                       // la medida del mando dibujado
  W.PAz.v = function (v) { K = Z; return Z === 1 ? v : valor('font-size', v); };   // para un tamaño suelto: 'clamp(26px,4vw,60px)'
  var e = document.querySelector('style');
  if (e) e.textContent = W.PAz(e.textContent, 1);
})();
