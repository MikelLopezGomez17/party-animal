/* Aviso para navegadores tan antiguos que no pueden abrir el juego (teles de 2021 o anteriores). Escrito a la antigua a propósito. */
(function () {
  if (window.CCnuevo && window.WebGL2RenderingContext) return;
  var d = document.createElement('div');
  d.setAttribute('style', 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:9999;background:#7fd0ff;color:#1d1b3a;text-align:center;font:700 26px/1.4 Arial,sans-serif;padding:14vh 8vw 0;box-sizing:border-box');
  var T = { es: ['Este navegador es demasiado antiguo', 'CoCo Party no puede funcionar aquí. Ábrelo en una tablet, un ordenador o un móvil y, si quieres verlo en grande, pásalo a la tele con un cable HDMI o con la opción de enviar la pantalla.'],
    en: ['This browser is too old', 'CoCo Party can’t run here. Open it on a tablet, computer or phone and, if you want to see it big, put it on the TV with an HDMI cable or by casting your screen.'],
    it: ['Questo browser è troppo vecchio', 'CoCo Party non può funzionare qui. Aprilo su un tablet, un computer o un telefono e, se vuoi vederlo in grande, collegalo alla TV con un cavo HDMI o trasmettendo lo schermo.'],
    fr: ['Ce navigateur est trop ancien', 'CoCo Party ne peut pas fonctionner ici. Ouvre-le sur une tablette, un ordinateur ou un téléphone et, pour le voir en grand, branche-le à la télé avec un câble HDMI ou en diffusant ton écran.'],
    pt: ['Este navegador é antigo demais', 'O CoCo Party não funciona aqui. Abra em um tablet, computador ou celular e, se quiser ver em tamanho grande, passe para a TV com um cabo HDMI ou espelhando a tela.'] };
  var l = String(navigator.language || 'es').slice(0, 2).toLowerCase(), t = T[l] || (/^(ca|gl|eu)$/.test(l) ? T.es : T.en); d.setAttribute('translate', 'no');
  d.innerHTML = '<div style="background:#fff;border:5px solid #1d1b3a;border-radius:28px;max-width:900px;margin:0 auto;padding:34px"><div style="font-size:42px;margin-bottom:14px">' + t[0] + '</div>' + t[1] + '</div>';
  document.body.appendChild(d);
})();
