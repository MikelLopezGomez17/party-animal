// CoCo Party: piezas que comparten las pantallas del móvil (el Perfil, la tienda y el editor del animal): iconos, el botón rojo y los
// mandos de la cámara de la vista previa. En los demás aparatos no se usa.
import { MANO } from './calidad.js';
import { icon } from './iconos.js';

const CSS = `.icn{display:inline-grid;place-items:center;flex:none;width:24px;height:24px}.icn svg{width:100%;height:100%;display:block}
.btn.rojo{background:#ef3b3b;color:#fff}.btn.volv{min-width:54px;padding:0 11px}.btn.volv .icn{width:27px;height:27px}
.mvpv{position:relative;border:3px solid var(--ink);border-radius:20px;overflow:hidden;background:#e8f1ff;-webkit-user-select:none;user-select:none}
.mvpv canvas{width:100%;height:100%;display:block;touch-action:none}
.mvcam{position:absolute;right:9px;bottom:9px;display:grid;gap:7px}.mvcam button{width:46px;height:46px;padding:0;display:grid;place-items:center;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);box-shadow:0 3px 0 var(--ink)}
.mvcam button:active{transform:translateY(3px);box-shadow:none}.mvcam .icn{width:22px;height:22px}
.mvay{position:absolute;left:9px;max-width:calc(100% - 76px);box-sizing:border-box;bottom:9px;padding:3px 8px;background:rgba(255,255,255,.76);border-radius:10px;font:900 12px/1.3 Nunito,sans-serif;color:var(--ink);text-align:left;pointer-events:none;transition:opacity .35s}.mvpv.ya .mvay{opacity:0}
@media (max-height:480px){.mvcam{gap:5px}.mvcam button{width:42px;height:42px}}`;
if (MANO) { const s = document.createElement('style'); s.textContent = (self.PAz || String)(CSS, 1); document.head.append(s); }

/** Los botones de acercar, alejar y volver al principio, y la ayuda que se quita al tocar. Van dentro de una caja .mvpv junto al lienzo. */
export const CAMARA = `<div class="mvcam"><button type="button" data-cam="1" aria-label="Acercar">${icon('mas')}</button><button type="button" data-cam="-1" aria-label="Alejar">${icon('menos')}</button><button type="button" data-cam="0" aria-label="Centrar">${icon('centra')}</button></div><span class="mvay">Arrastra para girar<br>Pellizca para acercar</span>`;
/** Conecta una caja .mvpv con su vista previa (previa() devuelve la de ahora mismo). */
export function camara(caja, previa) {
  caja.addEventListener('pointerdown', () => caja.classList.add('ya'));
  caja.addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (!b) return; const p = previa(), k = Number(b.dataset.cam); if (!p) return; if (k) p.acerca(k > 0 ? 0.8 : 1.25); else p.recoloca(); });
}
