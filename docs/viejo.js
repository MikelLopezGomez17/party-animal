/* Aviso para navegadores tan antiguos que no pueden abrir el juego (teles de 2021 o anteriores). Escrito a la antigua a propósito. */
(function () {
  if (window.CCnuevo && window.WebGL2RenderingContext) return;
  var d = document.createElement('div');
  d.setAttribute('style', 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:#7fd0ff;color:#1d1b3a;text-align:center;font:700 26px/1.4 Arial,sans-serif;padding:14vh 8vw 0;box-sizing:border-box');
  d.innerHTML = '<div style="background:#fff;border:5px solid #1d1b3a;border-radius:28px;max-width:900px;margin:0 auto;padding:34px"><div style="font-size:42px;margin-bottom:14px">Este navegador es demasiado antiguo</div>CoCo Party no puede funcionar aquí. Ábrelo en una tablet, un ordenador o un móvil y, si quieres verlo en grande, pásalo a la tele con un cable HDMI o con la opción de enviar la pantalla.</div>';
  document.body.appendChild(d);
})();
