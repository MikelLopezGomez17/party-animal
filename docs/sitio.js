// CoCo Party: dónde vive el juego. Las direcciones están solo aquí (y en la protección de index.html y google.html).
export const CASA = 'https://cocoparty.app/';
// Desde dentro de una app el juego no sabe su dirección de internet; en la web, es la de la página
export const SITE = window.PAApp ? CASA : location.origin + location.pathname.replace(/[^/]*$/, '');
/** La puerta del servidor (servidor/index.js). */
export const API = globalThis.PA_API || (/^(cocoparty\.app|party-animal-23df5\.(web\.app|firebaseapp\.com)|localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.PAApp ? location.origin + '/api/' : CASA + 'api/');
/** Las apps de las tiendas. `en`: true cuando ya la puede descargar cualquiera (hasta entonces no se ofrece). */
export const PLAY = { en: false, url: 'https://play.google.com/store/apps/details?id=com.cocoparty.juego' };
export const APPLE = { en: false, url: '' };
/** El enlace que abre la app de Android en una sala; si no está instalada, el navegador va a `si no`. */
export const abreApp = (sala, no) => `intent://sala/${sala}#Intent;scheme=cocoparty;package=com.cocoparty.juego;S.browser_fallback_url=${encodeURIComponent(no)};end`;
