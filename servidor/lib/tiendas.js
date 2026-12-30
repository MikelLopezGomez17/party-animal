// CoCo Party, servidor: preguntar a Google Play y a Apple si una compra es de verdad. El juego trae el recibo; aquí no se cree nada que no
// confirme la tienda. Cada compra se guarda por la huella de su recibo.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { GoogleAuth } from 'google-auth-library';
import { SignedDataVerifier, Environment, VerificationStatus } from '@apple/app-store-server-library';
import { EMU, PAQUETE, PRODUCTO, APPLE_ID } from './ajustes.js';
import { No } from './base.js';
import { packDe } from '../comun/packs.js';

const huella = (t, x) => t + createHash('sha256').update(x).digest('hex').slice(0, 40);
export const idGoogle = (recibo) => huella('g', recibo);
const idApple = (orig) => huella('a', orig);
const nuestro = (p) => p === PRODUCTO || !!packDe(p);   // el juego completo o un pack de Cocotazos

// ---------- Google Play ----------
// La cuenta del propio servidor tiene permiso en Play Console: no hay ninguna llave guardada.
const G = (EMU && process.env.PLAY_PRUEBA) || 'https://androidpublisher.googleapis.com';
let ga;
async function play(prod, ruta, metodo = 'GET') {
  const h = {};
  if (!(EMU && process.env.PLAY_PRUEBA)) { ga ||= new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/androidpublisher' }); h.Authorization = 'Bearer ' + await ga.getAccessToken(); }
  const r = await fetch(`${G}/androidpublisher/v3/applications/${PAQUETE.android}/purchases/products/${prod}/tokens/${ruta}`, { method: metodo, headers: h, signal: AbortSignal.timeout(12000) }).catch(() => null);
  if (!r) throw new No('tienda', 503);
  if (r.status === 400 || r.status === 404 || r.status === 410) throw new No('recibo');
  if (!r.ok) { console.error('Google Play contesta', r.status, (await r.text()).slice(0, 300)); throw new No('tienda', 503); }
  return metodo === 'GET' ? r.json() : null;
}
/** `prod`: qué dice el juego que es. Si el recibo es de otra cosa, Google contesta que no. */
export async function deGoogle(recibo, prod = PRODUCTO) {
  if (typeof recibo !== 'string' || !/^[A-Za-z0-9._-]{20,1000}$/.test(recibo) || !nuestro(prod)) throw new No('recibo');
  const p = await play(prod, recibo);
  if (p.productId && p.productId !== prod) throw new No('recibo');
  return {
    id: idGoogle(recibo), prod, ti: 'g', ped: String(p.orderId || ''), n: p.quantity, es: p.purchaseState === 0 ? 'ok' : p.purchaseState === 2 ? 'pendiente' : 'anulada', pr: p.purchaseType === 0,
    // Si no se confirma en 3 días, Google devuelve el dinero solo. Los Cocotazos además se gastan, para poder comprar otra vez el mismo pack
    confirma: prod !== PRODUCTO ? (p.consumptionState === 1 ? null : () => play(prod, recibo + ':consume', 'POST')) : p.acknowledgementState === 1 ? null : () => play(prod, recibo + ':acknowledge', 'POST'),
  };
}

// ---------- App Store ----------
const raices = () => (EMU && process.env.APPLE_PRUEBA ? [readFileSync(process.env.APPLE_PRUEBA)] : [readFileSync(new URL('../certificados/AppleRootCA-G3.cer', import.meta.url))]);
const V = {};
// Quien revisa las apps en Apple compra «de prueba»: hay que admitir las dos clases de recibo
const lector = (e) => V[e] ||= new SignedDataVerifier(raices(), !EMU, e, PAQUETE.ios, e === Environment.PRODUCTION ? APPLE_ID : undefined);
async function abre(f) {
  for (const e of APPLE_ID ? [Environment.PRODUCTION, Environment.SANDBOX] : [Environment.SANDBOX]) try { return await f(lector(e)); } catch (x) {
    if (!(x && 'status' in x)) throw x;
    if (x.status === VerificationStatus.RETRYABLE_VERIFICATION_FAILURE) throw new No('tienda', 503);   // Apple no contesta: que lo intente luego
  }
  throw new No('recibo');
}
const mira = (t) => {
  const ped = t.productId === PRODUCTO ? t.originalTransactionId : t.transactionId;   // de un pack, cada compra es la suya
  if (!nuestro(t.productId) || t.bundleId !== PAQUETE.ios || !ped) throw new No('recibo');
  return { id: idApple(ped), prod: t.productId, ti: 'a', ped, n: t.quantity, es: t.revocationDate ? 'anulada' : 'ok', pr: t.environment !== 'Production', confirma: null };
};
export async function deApple(jws) {
  if (typeof jws !== 'string' || jws.length > 20000) throw new No('recibo');
  return mira(await abre((v) => v.verifyAndDecodeTransaction(jws)));
}
/** Un aviso de Apple (devoluciones): { tipo, compra }. */
export async function avisoApple(firmado) {
  if (typeof firmado !== 'string' || firmado.length > 60000) throw new No('recibo');
  return abre(async (v) => {
    const n = await v.verifyAndDecodeNotification(firmado), t = n.data?.signedTransactionInfo;
    return { tipo: n.notificationType, compra: t ? mira(await v.verifyAndDecodeTransaction(t)) : null };
  });
}
