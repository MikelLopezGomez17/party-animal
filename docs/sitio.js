// CoCo Party: dónde vive el juego. Las direcciones están solo aquí (y en la protección de index.html y google.html).
/** true cuando cocopartygame.com ya enseñe el juego (lo enciende herramientas/dominio.mjs, junto con LISTA en mudanza.js). Hasta entonces, GitHub. */
export const DOMINIO = false;
/** true cuando esté montado el servidor (servidor/LEEME.md). Hasta entonces, de las cuentas y los Cocotazos se encarga el propio juego (directo.js),
    con las reglas de siempre. No depende del dominio: la web puede estar ya en él sin que haya servidor. */
const MONTADO = false;
const NUBE = 'https://party-animal-23df5.web.app/';   // el servidor está siempre aquí, esté donde esté la web
const propia = /^(party-animal-23df5\.(web\.app|firebaseapp\.com)|localhost|127\.0\.0\.1)$/.test(location.hostname) && !window.PAApp;
export const CASA = DOMINIO || window.PATienda ? 'https://cocopartygame.com/' : 'https://mikellopezgomez17.github.io/party-animal/';
// Desde dentro de una app el juego no sabe su dirección de internet; en la web, es la de la página
export const SITE = window.PAApp ? CASA : location.origin + location.pathname.replace(/[^/]*$/, '');
/** ¿Hay servidor? (en las pruebas se puede apagar con PA_DIRECTO) */
export const SERVIDOR = globalThis.PA_DIRECTO !== 1 && (MONTADO || !!window.PATienda || !!globalThis.PA_API || propia);
/** La puerta del servidor (servidor/index.js). */
export const API = globalThis.PA_API || (propia ? location.origin + '/api/' : NUBE + 'api/');
/** Las apps de las tiendas. `en`: true cuando ya la puede descargar cualquiera (hasta entonces no se ofrece). */
export const PLAY = { en: false, url: 'https://play.google.com/store/apps/details?id=com.cocoparty.juego' };
export const APPLE = { en: false, url: '' };
/** El enlace que abre la app de Android en una sala; si no está instalada, el navegador va a `si no`. */
export const abreApp = (sala, no) => `intent://sala/${sala}#Intent;scheme=cocoparty;package=com.cocoparty.juego;S.browser_fallback_url=${encodeURIComponent(no)};end`;
