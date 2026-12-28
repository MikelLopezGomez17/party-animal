// CoCo Party: lo que hace google.html
import * as Q from './cuenta.js';
// Aquí vuelve Google. Si se pidió en este mismo navegador, se termina de entrar; si lo pidió la app, se le pasa el recado.
const $ = (i) => document.getElementById(i), url = location.href, q = new URLSearchParams(location.search), st = q.get('state');
const di = (t, p, no = 'Volver al juego') => { $('t').textContent = t; $('p').textContent = p; $('no').hidden = !no; $('no').textContent = no; $('num').hidden = $('si').hidden = true; };
history.replaceState(null, '', location.pathname);   // el código de Google no se queda en la dirección
(async () => {
  if (!st || !Q.hayCuentas()) return location.replace('./index.html');
  const p = Q.googlePend();
  if (p && p.st === st) {
    try { const r = await Q.googleFin(url); Q.vengo({ sala: p.sala || '', vin: r?.vin || '' }); location.replace('./index.html'); } catch (e) { di(p.vin ? 'No se ha podido vincular' : 'No se ha podido entrar', Q.texto(e)); }
    return;
  }
  if (q.has('error') || !q.get('code')) return di('No has entrado', 'No has terminado de entrar con Google. Vuelve a CoCo Party y prueba otra vez.');
  di('¿Eres tú?', 'Vas a entrar en la app de CoCo Party. Sigue solo si lo acabas de pedir tú y en la app sale este mismo número:', 'No he sido yo');
  $('num').textContent = await Q.numero(st); $('num').hidden = $('si').hidden = false;
  $('si').onclick = async () => {
    $('si').disabled = true;
    try {
      await Q.googleManda(url);
      di('¡Listo!', 'Vuelve a la app de CoCo Party: ya estás dentro.', /Android/.test(navigator.userAgent) ? 'Abrir CoCo Party' : '');
      $('no').href = 'intent://sala/0#Intent;scheme=partyanimal;package=com.partyanimal.juego;end';
    } catch (e) { $('si').disabled = false; $('p').textContent = Q.texto(e); }
  };
  $('no').onclick = (e) => { if ($('si').hidden) return; e.preventDefault(); di('Cancelado', 'No se ha entrado en ningún sitio. Puedes cerrar esta página.', ''); };
})();
