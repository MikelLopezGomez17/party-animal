// CoCo Party: dónde vive el juego. Las direcciones están solo aquí (y en la protección de index.html y google.html).
/** true cuando estén montados el servidor y cocoparty.app. Hasta entonces la web y la app de siempre siguen en GitHub, y de las cuentas y los
    Cocotazos se encarga el propio juego (directo.js), con las reglas de siempre. Al encenderlo, también LISTA en mudanza.js. */
const MONTADO = false;
const propia = /^(cocoparty\.app|party-animal-23df5\.(web\.app|firebaseapp\.com)|localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.PAApp;
export const CASA = MONTADO || window.PATienda ? 'https://cocoparty.app/' : 'https://mikellopezgomez17.github.io/party-animal/';
// Desde dentro de una app el juego no sabe su dirección de internet; en la web, es la de la página
export const SITE = window.PAApp ? CASA : location.origin + location.pathname.replace(/[^/]*$/, '');
/** ¿Hay servidor? (en las pruebas se puede apagar con PA_DIRECTO) */
export const SERVIDOR = globalThis.PA_DIRECTO !== 1 && (MONTADO || !!window.PATienda || !!globalThis.PA_API || propia);
/** La puerta del servidor (servidor/index.js). */
export const API = globalThis.PA_API || (propia ? location.origin + '/api/' : CASA + 'api/');
/** Las apps de las tiendas. `en`: true cuando ya la puede descargar cualquiera (hasta entonces no se ofrece). */
export const PLAY = { en: false, url: 'https://play.google.com/store/apps/details?id=com.cocoparty.juego' };
export const APPLE = { en: false, url: '' };
/** El enlace que abre la app de Android en una sala; si no está instalada, el navegador va a `si no`. */
export const abreApp = (sala, no) => `intent://sala/${sala}#Intent;scheme=cocoparty;package=com.cocoparty.juego;S.browser_fallback_url=${encodeURIComponent(no)};end`;
