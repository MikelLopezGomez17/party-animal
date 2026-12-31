// CoCo Party: el pack «Sin anuncios y todos los minijuegos». Se compra una vez, dentro de las apps (Google Play y App Store).
// Quién lo tiene lo sabe el servidor (servidor/lib/pack.js); aquí se pregunta y se recuerda, para poder jugar sin conexión unos días.
// Con que lo tenga la pantalla que aloja, juegan todos: si quien lo tiene entra con su móvil, se lo presta a la pantalla de la sala.
//
// Lo que hacen las apps de las tiendas va con window.PATienda: tienda('precio' | 'compra' | 'recupera' | 'mira'), prepara() y anuncio().
// hayAnuncio() dice si hay uno listo, y anuncio() avisa al acabar: { q: 'anuncio', est: 'cerrado' | 'nada' }. Las compras contestan con
// el aviso «paapp»: { q: 'precio', precio, antes } · { q: 'recibo', tienda, recibo, nuevo } · { q: 'compra', est: 'cancelada' | 'pendiente' | 'nada' | 'mal' }
import { MINIGAMES, cabe } from './rules.js';
import { sesion, alCambiar, servidor, hayCuentas } from './cuenta.js';

// Los que se pueden jugar sin el pack: tres de cada modo (todos contra todos · 1 contra 1 · 2 contra 2 · uno contra todos)
const GRATIS = new Set('ya comba lava · mates globos saco · remo sierra tarta · chef museo pulpo'.split(' '));
const VENTA_WEB = false;   // true cuando ya se pueda comprar en las tiendas: desde entonces la web también tiene candados
const APP = window.PATienda || null, vende = !!APP;
const TODOS = MINIGAMES.filter((m) => !m.wip), FUERA = TODOS.filter((m) => !GRATIS.has(m.id) && !m.md.includes('jefe')).map((m) => m.id);
const hay = () => hayCuentas() && (vende || VENTA_WEB || globalThis.PA_PACK === 1);

const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const pon = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* */ } };
const DIA = 864e5, K = 'pa.pack', oyen = new Set();
const conCuenta = () => { const s = sesion(); return !!s && !s.falta; }, quien = () => (conCuenta() ? sesion().uid : '');
let est = lee(K);   // { u: de qué cuenta, de: 'cuenta' | 'prestado', h: hasta cuándo se da por bueno, fuera }
/** ¿Se puede jugar aquí a todo y sin anuncios? */
export const tiene = () => !hay() || !!(est && est.de && est.h > Date.now() && (est.de === 'prestado' || est.u === quien()));
export const alMover = (f) => { oyen.add(f); return () => oyen.delete(f); };
/** Los minijuegos con candado ahora mismo. */
export const cerrados = () => (tiene() ? [] : FUERA);
/** Los ajustes con los que se empieza una partida: lo que se haya quitado y lo que tenga candado. */
export function conPack(op, n = 4) { const c = cerrados(), off = [...new Set([...op.off, ...c])]; return { ...op, off: TODOS.filter((m) => !off.includes(m.id) && cabe(m, n)).length < 3 ? [...c] : off }; }
function guarda(v) { const antes = tiene(); est = v; pon(K, v); if (tiene() !== antes) for (const f of oyen) f(tiene()); pinta(); }

let ap = lee('pa.ap'); if (typeof ap !== 'string' || !/^[a-z0-9]{8,24}$/.test(ap)) { ap = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => (x % 36).toString(36)).join(''); pon('pa.ap', ap); }
const pide = (que, x) => servidor(que, x, !conCuenta());
const aparato = () => { const u = navigator.userAgent; return /iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android' : 'Tablet Android') : 'Web'; };
let va = null;
/** Le pregunta al servidor si este aparato lo tiene. `entra`: que cuente como uno de los dos de la cuenta aunque haya que quitar otro. */
export function pregunta(entra = false) {
  if (!hay()) return Promise.resolve(true);
  return va ||= (async () => {
    const u = quien();
    try {
      const r = await pide('pase', { ap, nm: aparato(), entra });
      if (u !== quien()) return tiene();
      guarda(r.pack ? { u, de: r.de, h: r.de === 'prestado' ? r.hasta : Date.now() + 7 * DIA } : { u, fuera: r.fuera ? 1 : 0 });
      if (!r.pack && !r.fuera && vende) APP.tienda('mira');   // puede que en esta tienda ya esté comprado
    } catch (e) { console.warn('Pack:', e.message); }
    return tiene();
  })().finally(() => { va = null; });
}
/** El móvil de quien lo tiene se lo deja a la pantalla de la sala. */
export async function presta(a) {
  if (!hay() || !a || !tiene() || est?.de !== 'cuenta') return false;
  try { return !!(await pide('presta', { a })).ok; } catch { return false; }
}
/** Al cerrar la sesión, este aparato deja su sitio. */
export const sale = () => { if (hay() && conCuenta()) pide('sale', { ap }).catch(() => {}); };
// Los anuncios salen solo en la pantalla que aloja y nunca a mitad de nada: entre una partida y otra y, en las largas, al acabar una ronda
// cuando ha pasado un cuarto de hora (en una de 50 minutos, tres). Entre dos seguidos pasan al menos ocho minutos.
const CADA = 15 * 60e3, ENTRE = 8 * 60e3;
let desde = 0, ultimo = 0, vuelve = null;
const puede = () => vende && !tiene() && !!APP.hayAnuncio();
/** Empieza una partida: el cuarto de hora se cuenta desde aquí. */
export const empieza = () => { desde = Date.now(); };
/** ¿Toca uno dentro de la partida? */
export const toca = () => vende && Date.now() - Math.max(desde, ultimo) >= CADA && puede();
export const anuncio = () => { if (Date.now() - ultimo >= ENTRE && puede()) { ultimo = Date.now(); APP.anuncio(); } };
/** El de dentro de la partida, que está en pausa: fin() cuando se cierra. */
export function pausa(fin) { vuelve = fin; ultimo = Date.now(); APP.anuncio(); }
/** Al abrir una sala sin el pack: que la app pregunte por el permiso de los anuncios (donde la ley lo pide) y prepare uno. */
export const prepara = () => { if (vende) pregunta().then((si) => { if (!si) APP.prepara(); }); };
/** Donde la ley lo pide, se puede cambiar lo que se contestó sobre los anuncios. */
export const permiso = { hay: () => vende && !tiene() && APP.cambiaPermiso(), abre: () => APP.permiso() };

// ---------- Comprar ----------
let g = null, ov = null, precio = null, dice = '', pagando = false, pend = null, reT = 0;
const mano = () => pagando === 'recupera';
async function llega(d) {
  const suyo = !!d.nuevo || mano();   // lo ha pedido quien juega; si no, la app solo avisa de que aquí hay una compra
  if (!suyo && est?.de === 'cuenta' && tiene()) return;
  try {
    const r = await pide('pack', { tienda: d.tienda, recibo: d.recibo, callado: !suyo });
    pagando = false; pend = null;
    if (r.pendiente) { dice = 'El pago está pendiente. En cuanto se complete, el pack se activa solo.'; return pinta(); }
    dice = ''; guarda({ u: quien(), de: 'cuenta', h: Date.now() + 7 * DIA });
    pregunta(true);
    if (g) { g.sfx.win(); g.toast('¡Pack activado! Sin anuncios y con todos los minijuegos'); if (ov?.classList.contains('on')) cierra(); }
  } catch (e) {
    pagando = false;
    if (e.c === 'red') { pend = d; clearTimeout(reT); reT = setTimeout(() => pend && llega(pend), 30e3); if (suyo) dice = 'La compra está hecha, pero ahora no hay conexión con el juego. Se activará sola en cuanto vuelva.'; } else if (suyo) {
      dice = e.c === 'otra' ? 'Esa compra ya está en otra cuenta de CoCo Party. Entra con esa cuenta o prueba dentro de una semana.' : e.c === 'anulada' ? 'Esa compra se devolvió, así que ya no vale.' : 'No se ha podido comprobar la compra. Prueba otra vez en un momento.';
    }
    pinta();
  }
}
addEventListener('paapp', (ev) => {
  const d = ev.detail || {};
  if (d.q === 'anuncio') { if (d.est === 'cerrado') ultimo = Date.now(); const f = vuelve; vuelve = null; f?.(); }
  else if (d.q === 'precio') { precio = d.precio ? { ya: String(d.precio), antes: d.antes ? String(d.antes) : '' } : null; pinta(); }
  else if (d.q === 'recibo' && d.recibo) { if (!d.cocos) llega(d); }   // (los de los Cocotazos los lleva monedero.js)
  else if (d.q === 'compra' && (pagando || ov?.classList.contains('on'))) {
    const m = mano(); pagando = false;
    dice = d.est === 'pendiente' ? 'El pago está pendiente. En cuanto se complete, el pack se activa solo.' : d.est === 'nada' && m ? 'No hay ninguna compra del pack en esta tienda.' : d.est === 'mal' ? 'La tienda no contesta ahora mismo. Prueba otra vez en un momento.' : '';
    pinta();
  }
});

const css = `#pack{z-index:58}#pack .pkb{gap:14px;text-align:center}#pack h2{font-size:30px}#pack p{margin:0}
#pack ul{margin:0;padding:0;list-style:none;display:grid;gap:9px;text-align:left;font-weight:800}#pack li{display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center}#pack li svg{width:26px;height:26px;display:block}
#pack .pkm{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}#pack .pkm img{width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border:2px solid var(--ink);border-radius:9px;display:block}
#pack .pkp{font-size:13px}#pack .pkp b{font:400 19px/1.2 "Lilita One",sans-serif}#pack .pkd{font-weight:800}
.mgc.cer img{filter:none;opacity:1}.mgc.cer{background:#fff!important;box-shadow:0 4px 0 var(--ink)!important}.mgc.cer b,.mgc.cer small{opacity:1!important}
.mgc.cer i{background:var(--yellow,#ffd23f) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231d1b3a' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='5' y='11' width='14' height='9' rx='2.500'/%3E%3Cpath d='M8 11V8a4 4 0 0 1 8 0v3'/%3E%3C/svg%3E") center/24px no-repeat!important}
@media(max-width:480px){#pack .pkm{grid-template-columns:repeat(4,1fr)}}`;
const LI = (ic, t) => `<li>${ic}<span>${t}</span></li>`;
const sv = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  mas: sv('<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>'), no: sv('<circle cx="12" cy="12" r="9"/><path d="M5.700 5.700l12.600 12.600"/>'),
  gente: sv('<circle cx="8.500" cy="8" r="3.500"/><path d="M2.500 20a6 6 0 0 1 12 0"/><path d="M16 5a3.500 3.500 0 0 1 0 6.500M17.500 14.500a6 6 0 0 1 4 5.500"/>'), dos: sv('<rect x="3" y="4" width="11" height="16" rx="2"/><rect x="16.500" y="9" width="5" height="11" rx="1.500"/>'), uno: sv('<path d="M4 12.500l5 5 11-11.500"/>'),
};
function cierra() { ov?.classList.remove('on'); dice = ''; }
function pinta() {
  if (!g) return;
  const b = document.getElementById('bPack'); if (b) { b.hidden = !hay(); b.innerHTML = tiene() ? 'Pack completo<span class="sub">Lo tienes: sin anuncios y todos los minijuegos</span>' : 'Pack completo<span class="sub">Sin anuncios y todos los minijuegos</span>'; }
  if (!ov?.classList.contains('on')) return;
  const si = tiene(), fuera = !si && est?.fuera;
  ov.firstElementChild.innerHTML = `<div class="hhead"><h2>Pack completo</h2><button class="btn small" type="button" data-pk="x">Cerrar</button></div>
    <ul>${LI(IC.mas, `Los ${TODOS.length} minijuegos: ${FUERA.length} más`)}${LI(IC.no, 'Sin anuncios')}${LI(IC.gente, 'Si lo tiene alguien de la sala, jugáis todos')}${LI(IC.dos, 'Vale en dos aparatos con tu cuenta')}${LI(IC.uno, 'Se paga una vez. No es una suscripción')}</ul>
    <div class="pkm">${FUERA.map((id) => `<img src="./img/mini/${id}.png" alt="${g.esc(TODOS.find((m) => m.id === id).nm)}" width="320" height="200" loading="lazy">`).join('')}</div>
    ${si ? `<p class="pkd">${est?.de === 'prestado' ? 'Lo tienes ahora porque alguien de la sala lo ha comprado.' : 'Ya lo tienes. ¡Gracias por apoyar el juego!'}</p>`
    : fuera ? '<p class="pkd">Ya usas el pack en otros dos aparatos con esta cuenta. Si lo usas aquí, se quita del que lleve más tiempo sin jugar.</p><button class="btn green" type="button" data-pk="aqui">Usarlo aquí</button>'
      : vende ? `${precio?.antes ? `<p class="pkp"><b>Precio de lanzamiento: ${g.esc(precio.ya)}</b><br>Después, ${g.esc(precio.antes)}</p>` : ''}
      <button class="btn green" type="button" data-pk="compra"${precio && !pagando ? '' : ' disabled'}>${pagando === 'compra' ? 'Un momento…' : precio ? `Comprar por ${g.esc(precio.ya)}` : 'Mirando el precio…'}</button>
      <button class="btn small" type="button" data-pk="recupera"${pagando ? ' disabled' : ''}>Recuperar mi compra</button>${conCuenta() ? '' : '<p class="muted pkp">Sin cuenta, el pack se queda en este aparato. Si después entras con la tuya, pasa a tu cuenta.</p>'}`
        : '<p class="pkd">Se compra en la app de CoCo Party. Si ya lo tienes, entra aquí con tu cuenta y listo.</p>'}
    ${dice ? `<p class="pkd" role="alert">${dice}</p>` : ''}`;
}
/** Abre la ventana del pack. */
export function abre() { if (!g) return; dice = ''; ov.classList.add('on'); pinta(); if (vende && !tiene() && !precio) APP.tienda('precio'); }
/** g: { esc, sfx, toast } */
export function monta(q) {
  g = q;
  const st = document.createElement('style'); st.textContent = (self.PAz || String)(css, 1); document.head.append(st);
  ov = document.createElement('div'); ov.className = 'over'; ov.id = 'pack'; ov.innerHTML = '<div class="wrap panel optbox pkb" role="dialog" aria-modal="true"></div>'; document.body.append(ov);
  ov.onclick = (e) => {
    const b = e.target.closest('[data-pk]'), k = b?.dataset.pk;
    if (e.target === ov || k === 'x') { g.sfx.close(); cierra(); } else if (k === 'aqui') { g.sfx.tap(); b.disabled = true; pregunta(true).then((ok) => { if (ok) g.sfx.good(); else pinta(); }); } else if (k) { g.sfx.tap(); dice = ''; pagando = k; pinta(); APP.tienda(k); }
  };
  if (!hay()) return;
  pinta(); setTimeout(() => pregunta(), 2500);
  let antes = quien();
  alCambiar(() => { const u = quien(); if (u === antes) return; antes = u; guarda(est); if (va) va.then(() => pregunta(!!u)); else pregunta(!!u); });
  let mirado = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - mirado > 6 * 36e5) { mirado = Date.now(); pregunta(); } });
}
