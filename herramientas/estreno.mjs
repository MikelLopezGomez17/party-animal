// El día del estreno: la web pasa de «Preregístrate» a «Jugar en la web», con la app y las tiendas.
//   node herramientas/estreno.mjs        → el juego ha salido
//   node herramientas/estreno.mjs antes  → vuelve a solo preregistro
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../docs/web/index.html', import.meta.url), fase = process.argv[2] === 'antes' ? 'antes' : 'ya', s = readFileSync(F, 'utf8'), n = s.replace(/<html lang="es" data-fase="\w+">/, `<html lang="es" data-fase="${fase}">`);
if (!n.includes(`data-fase="${fase}"`)) throw new Error('No encuentro data-fase en docs/web/index.html');
writeFileSync(F, n); console.log(fase === 'ya' ? 'La web ya deja jugar. Cuando estén en las tiendas, pon también «en: true» y la dirección en PLAY y APPLE (docs/sitio.js) y cambia el apartado «Pronto en Google Play y App Store».' : 'La web vuelve a enseñar solo el preregistro.');
