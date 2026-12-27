// CoCo Party: la mudanza de la web de GitHub a la nuestra. Va antes que todo lo demás.
// En la web de antes: lleva a la nueva con el perfil y las opciones de este aparato (la cuenta no viaja: se vuelve a entrar).
// En la nueva: si aquí aún no hay perfil, se queda con lo que llega. Se puede quitar cuando ya nadie use la dirección vieja.
(function () {
  var LISTA = false;   // true cuando cocoparty.app ya funcione: hasta entonces la web de GitHub sigue como siempre
  var CASA = 'https://cocoparty.app/', CLAVES = ['pa.prof', 'pa.lang', 'pa.audio', 'pa.mute', 'pa.mus', 'pa.gfx', 'pa.glvl', 'pa.ktq', 'pa.bsz', 'pa.op', 'pa.goal', 'pa.guia'];
  var P = window.PA_MUDANZA || { vieja: LISTA && /(^|\.)github\.io$/.test(location.hostname), casa: CASA };
  if (window.PAApp || window.top !== window || location.pathname.indexOf('/anteriores/') >= 0 || location.pathname.indexOf('/taller/') >= 0) return;
  if (P.vieja) {
    var o = {};
    CLAVES.forEach(function (k) { var v = null; try { v = localStorage.getItem(k); } catch (e) { /* sin guardado */ } if (v && v.length < 3000) o[k] = v; });
    var a = P.casa + 'index.html' + location.search + '#m=' + encodeURIComponent(JSON.stringify(o));
    // Puesta en la pantalla de inicio del iPhone no se puede cambiar de sitio sola: se explica
    if (navigator.standalone === true) document.addEventListener('DOMContentLoaded', function () {
      var d = document.createElement('div'); d.className = 'over on'; d.style.zIndex = 9999;
      d.innerHTML = '<div class="wrap panel byeb"><h2>CoCo Party se ha mudado</h2><p class="g"><b translate="no">cocoparty.app</b></p><p>Abre la dirección nueva en Safari y ponla otra vez en la pantalla de inicio. Este icono ya lo puedes quitar.</p><a class="btn">Abrir la web nueva</a></div>';
      d.querySelector('a').href = a; document.body.appendChild(d);
    }); else { document.documentElement.style.visibility = 'hidden'; location.replace(a); }
    return;
  }
  if (location.hash.indexOf('#m=') !== 0) return;
  try {
    var j = JSON.parse(decodeURIComponent(location.hash.slice(3)));
    if (!localStorage.getItem('pa.prof')) CLAVES.forEach(function (k) { if (typeof j[k] === 'string' && j[k].length < 3000) { JSON.parse(j[k]); localStorage.setItem(k, j[k]); } });
  } catch (e) { /* no era nuestro */ }
  history.replaceState(null, '', location.pathname + location.search);
})();
