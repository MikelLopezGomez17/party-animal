// CoCo Party, servidor: lo que cambia de un sitio a otro. Nada de esto es secreto: las llaves las pone Google Cloud solo.
const E = process.env;
export const EMU = E.FUNCTIONS_EMULATOR === 'true';
export const REGION = 'europe-west1';
export const PAQUETE = { android: E.PAQUETE_ANDROID || 'com.cocoparty.juego', ios: E.PAQUETE_IOS || 'com.cocoparty.juego' };
export const APPLE_ID = Number(E.APPLE_APP_ID) || 0;   // el número de la app en App Store Connect (0 = aún no existe)
export const PRODUCTO = 'juego_completo';
// Desde qué páginas se puede llamar: la web y las dos apps
export const ORIGENES = new Set([
  'https://cocopartygame.com', 'https://www.cocopartygame.com', 'https://party-animal-23df5.web.app', 'https://appassets.androidplatform.net', 'cocojuego://localhost',
  ...(E.ORIGENES || '').split(',').filter(Boolean), ...(EMU ? ['http://localhost:8774', 'http://127.0.0.1:8774'] : []),
]);
// Aparatos con la misma cuenta a la vez
export const APARATOS = 2;
