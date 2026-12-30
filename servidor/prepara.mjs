// Copia al servidor lo que comparte con el juego (misiones, catálogo, comprobaciones): así las cuentas son siempre las mismas en los dos sitios.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const de = new URL('../docs/', import.meta.url), a = new URL('./comun/', import.meta.url);
rmSync(a, { recursive: true, force: true }); mkdirSync(a);
for (const f of ['misiones.js', 'logros.js', 'catalogo.js', 'validar.js', 'nombres.js', 'packs.js']) cpSync(new URL(f, de), new URL(f, a));
console.log('Servidor: copiado lo que comparte con el juego');
