// CoCo Party: la portada y la mudanza de la web de GitHub a la nuestra. Va antes que todo lo demás.
// En la web de antes: lleva a la nueva con el perfil y las opciones de este aparato (la cuenta no viaja: se vuelve a entrar).
// En la nueva: si aquí aún no hay perfil, se queda con lo que llega. Se puede quitar cuando ya nadie use la dirección vieja.
(function () {
  var LISTA = false;   // true cuando cocopartygame.com ya funcione (herramientas/dominio.mjs): hasta entonces la web de GitHub sigue como siempre
  var CASA = 'https://cocopartygame.com/', CLAVES = ['pa.prof', 'pa.lang', 'pa.audio', 'pa.mute', 'pa.mus', 'pa.gfx', 'pa.cal', 'pa.fps', 'pa.glvl', 'pa.ktq', 'pa.bsz', 'pa.op', 'pa.goal', 'pa.guia', 'pa.rec', 'pa.reto'];
  var P = window.PA_MUDANZA || { vieja: LISTA && /(^|\.)github\.io$/.test(location.hostname), casa: CASA };
  if (window.PAApp || window.top !== window || location.pathname.indexOf('/anteriores/') >= 0 || location.pathname.indexOf('/taller/') >= 0) return;
  if (P.vieja) {
    var o = {};
    CLAVES.forEach(function (k) { var v = null; try { v = localStorage.getItem(k); } catch (e) { /* sin guardado */ } if (v && v.length < 3000) o[k] = v; });
    var a = P.casa + 'index.html' + location.search + '#m=' + encodeURIComponent(JSON.stringify(o));
    // Puesta en la pantalla de inicio del iPhone no se puede cambiar de sitio sola: se explica
    if (navigator.standalone === true) document.addEventListener('DOMContentLoaded', function () {
      var d = document.createElement('div'); d.className = 'over on'; d.style.zIndex = 9999;
      d.innerHTML = '<div class="wrap panel byeb"><h2>CoCo Party se ha mudado</h2><p class="g"><b translate="no">cocopartygame.com</b></p><p>Abre la dirección nueva en Safari y ponla otra vez en la pantalla de inicio. Este icono ya lo puedes quitar.</p><a class="btn">Abrir la web nueva</a></div>';
      d.querySelector('a').href = a; document.body.appendChild(d);
    }); else { document.documentElement.style.visibility = 'hidden'; location.replace(a); }
    return;
  }
  // La portada: quien abre la dirección a secas en un navegador ve primero la web (web/), y de ahí entra a jugar.
  // «index.html» es siempre el juego. También se va directo al juego con el QR, si está instalado, en una tele, sin internet o al recargar.
  var CON = window.PA_PORTADA || /(^|\.)github\.io$|^(www\.)?cocopartygame\.com$|^party-animal-23df5\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
  if (CON && /\/$/.test(location.pathname)) {
    var DIRECTO = location.hash.indexOf('#m=') === 0 || /[?&](sala|app|dbg|jugar|tele|faltan)\b/.test(location.search);
    var F = window.performance || {}, N = F.getEntriesByType ? F.getEntriesByType('navigation')[0] : null, LLEGA = N ? N.type === 'navigate' : !(F.navigation && F.navigation.type);
    var PUESTO = navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; });
    var TELE = /SMART-?TV|Smart ?TV|Tizen(?!.*Mobile)|Web0S|webOS|NetCast|HbbTV|BRAVIA|Google ?TV|Android ?TV|\bAFT[A-Z]+\b|CrKey|VIDAA|Hisense|\bTV Bro\b/i.test(navigator.userAgent);   // la misma lista que tele.js
    if (!DIRECTO && LLEGA && !document.wasDiscarded && !PUESTO && !TELE && navigator.onLine !== false) {
      var s = document.createElement('style'); s.textContent = 'html{background:#58bdfb}body{display:none!important}'; document.head.appendChild(s);
      location.replace('./web/' + location.search + location.hash);
      return;
    }
    history.replaceState(null, '', './index.html' + location.search + location.hash);   // ya está en el juego: si el navegador vuelve a abrir la página (a mitad de una partida, por ejemplo), que siga en él
  }
  if (location.hash.indexOf('#m=') !== 0) return;
  try {
    var j = JSON.parse(decodeURIComponent(location.hash.slice(3)));
    if (!localStorage.getItem('pa.prof')) CLAVES.forEach(function (k) { if (typeof j[k] === 'string' && j[k].length < 3000) { JSON.parse(j[k]); localStorage.setItem(k, j[k]); } });
  } catch (e) { /* no era nuestro */ }
  history.replaceState(null, '', location.pathname + location.search);
})();
