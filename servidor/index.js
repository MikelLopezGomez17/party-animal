// CoCo Party, servidor. Una sola puerta, /api/<qué>, a la que llaman la web y las apps con el pase de quien juega (el de su cuenta o el
// anónimo de su aparato), más tres avisos que llegan solos: devoluciones de Google Play, de Apple y el gasto del mes.
import { onRequest } from 'firebase-functions/v2/https';
import { onMessagePublished } from 'firebase-functions/v2/pubsub';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { setGlobalOptions } from 'firebase-functions/v2';
import { GoogleAuth } from 'google-auth-library';
import { EMU, REGION, ORIGENES, PAQUETE } from './lib/ajustes.js';
import { auth, No } from './lib/base.js';
import { carteraPon, compra } from './lib/cartera.js';
import { alta, borra } from './lib/cuentas.js';
import { pack, pase, sale, presta, anula } from './lib/pack.js';
import { cocos } from './lib/monedas.js';
import { avisoApple, idGoogle } from './lib/tiendas.js';
import { limpia, frena } from './lib/limpieza.js';

// En Google corre con su propio usuario, que solo puede lo justo (herramientas/monta.sh)
setGlobalOptions({ region: REGION, ...(EMU ? null : { serviceAccount: 'coco-servidor@' }), memory: '256MiB', timeoutSeconds: 30, maxInstances: 10 });

// [quién lo hace, veces por minuto y persona]
const HACE = { cartera: [carteraPon, 30], compra: [compra, 20], cocos: [cocos, 12], alta: [alta, 10], borra: [borra, 5], pack: [pack, 12], pase: [pase, 30], sale: [sale, 10], presta: [presta, 12] };
const veces = new Map();
function deprisa(quien, tope) {
  const m = Math.floor(Date.now() / 6e4), k = quien + '|' + m, n = (veces.get(k) || 0) + 1;
  if (veces.size > 5000) for (const x of veces.keys()) if (!x.endsWith('|' + m)) veces.delete(x);
  veces.set(k, n);
  return n > tope;
}
export const api = onRequest({ concurrency: 80, cors: false }, async (q, r) => {
  const o = q.get('origin');
  r.set({ 'Cache-Control': 'no-store', Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' });
  if (o && ORIGENES.has(o)) r.set({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' });
  if (q.method === 'OPTIONS') return void r.status(o && ORIGENES.has(o) ? 204 : 403).end();
  const que = q.path.replace(/^\/(api\/)?/, '');
  try {
    if (q.method !== 'POST') throw new No('metodo', 405);
    if (que === 'apple') {   // lo manda Apple, firmado: no lleva pase
      const a = await avisoApple(q.body?.signedPayload);
      if (a.compra && (a.tipo === 'REFUND' || a.tipo === 'REVOKE')) await anula(a.compra.id);
      return void r.json({ ok: true });
    }
    const h = Object.hasOwn(HACE, que) && HACE[que];
    if (!h) throw new No('nada', 404);
    const t = /^Bearer (.+)$/.exec(q.get('authorization') || '')?.[1];
    const quien = t && await auth.verifyIdToken(t, que === 'borra').catch(() => null);
    if (!quien) throw new No('sesion', 401);
    if (deprisa(quien.uid + que, h[1])) throw new No('muchos', 429);
    if (!q.body || typeof q.body !== 'object' || Array.isArray(q.body)) throw new No('datos');
    r.json(await h[0](quien.uid, q.body, quien));
  } catch (e) {
    if (!(e instanceof No)) console.error(que, e);
    r.status(e instanceof No ? e.st : 500).json({ e: e instanceof No ? e.c : 'fallo' });
  }
});

/** Google Play avisa de las devoluciones. */
export const comprasplay = onMessagePublished({ topic: 'compras-play', retry: true }, async (ev) => {
  const m = ev.data.message.json, v = m?.voidedPurchaseNotification;
  if (m?.packageName === PAQUETE.android && v?.purchaseToken) await anula(idGoogle(v.purchaseToken));
});
export const limpieza = onSchedule({ schedule: '20 5 * * *', timeZone: 'Europe/Madrid', timeoutSeconds: 300, maxInstances: 1 }, async () => { console.log('Limpieza', await limpia()); });
/** El freno: con el presupuesto del mes agotado, se quita la tarjeta del proyecto. */
export const gasto = onMessagePublished({ topic: 'gasto', maxInstances: 1 }, async (ev) => {
  await frena(ev.data.message.json, async () => {
    const t = await new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-billing' }).getAccessToken();
    const r = await fetch(`https://cloudbilling.googleapis.com/v1/projects/${process.env.GCLOUD_PROJECT}/billingInfo`, { method: 'PUT', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{"billingAccountName":""}' });
    if (!r.ok) throw new Error('No se ha podido cortar: ' + r.status + ' ' + (await r.text()).slice(0, 200));
  });
});
