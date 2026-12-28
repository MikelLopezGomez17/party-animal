// CoCo Party: lo que hace google-app.html. Aquí vuelve Google cuando se ha entrado desde la app: se le pasa la respuesta y ya está.
// Va directa a nuestra app, y solo le sirve a la que lo pidió (comprueba que es su petición y tiene un resguardo que no sale de ella).
(function () {
  var q = location.search.slice(1), v = document.getElementById('v');
  history.replaceState(null, '', location.pathname);   // el código de Google no se queda en la dirección
  if (!q) { location.replace('./index.html'); return; }
  var a = /Android/.test(navigator.userAgent) ? 'intent://google?' + q + '#Intent;scheme=cocoparty;package=com.cocoparty.juego;end' : 'cocoparty://google?' + q;
  v.href = a;
  location.replace(a);
})();
