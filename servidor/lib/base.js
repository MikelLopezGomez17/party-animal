// CoCo Party, servidor: la base de datos y las cuentas, con todos los permisos. Lo que pasa por aquí ya viene comprobado.
import { initializeApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { getAuth } from 'firebase-admin/auth';
initializeApp();
export const db = getDatabase(), auth = getAuth();
export const lee = async (ruta) => (await db.ref(ruta).get()).val();
/** Un «no» que se le puede contar al juego: c es la clave que entiende. */
export class No extends Error { constructor(c, st = 400) { super(c); this.c = c; this.st = st; } }
export const esUid = (u) => typeof u === 'string' && /^[A-Za-z0-9]{10,64}$/.test(u);
