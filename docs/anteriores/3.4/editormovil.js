// CoCo Party: el editor del animal en el móvil. Arriba, el animal en 3D (se gira y se acerca con los dedos); debajo, una lista con cada parte:
// se cambia con las flechas o deslizando el dedo por encima, y la cámara va sola a lo que se está cambiando.
import { cosa, partesPo, juntaPo, RAREZA } from './catalogo.js';
import { titulo } from './logros.js';
import { marco } from './marcos.js';
import { paleta } from './paleta.js';
import { icon } from './iconos.js';
import { CAMARA, camara } from './movil.js';

const CSS = `
#edm{padding:8px}#edm .edmb{display:grid;grid-template-rows:auto minmax(150px,42%) minmax(0,1fr) auto;gap:10px;width:min(620px,100%);height:100%;padding:12px 14px 14px;box-sizing:border-box;overflow:hidden;text-align:left}
#edm .hhead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0}#edm .hhead h2{margin:0;font-size:24px}
#edm .mvpv{min-height:0;background:radial-gradient(circle at 50% 42%,#fff 5%,#cdeeff)}
.edhu{position:absolute;left:9px;top:9px;display:flex;align-items:center;gap:9px;max-width:calc(100% - 18px);pointer-events:none}.edhu span{min-width:0;display:grid;gap:2px;background:rgba(255,255,255,.76);border-radius:10px;padding:4px 9px}.edhu b{font:400 17px/1.05 "Lilita One",sans-serif;overflow-wrap:anywhere}.edhu small{font:900 12px/1.1 Nunito,sans-serif;color:#a8321a}
.edhu>img{flex:none;width:62px;height:62px;box-sizing:border-box;border:3px solid var(--ink);border-radius:16px;object-fit:cover;--mg:5px;transition:width .25s,height .25s,border-radius .25s}
.mvpv.fr .edhu{inset:0;max-width:none;justify-content:center}.mvpv.fr .edhu span{display:none}.mvpv.fr .edhu>img{width:auto;height:78%;aspect-ratio:1;border-radius:38px;--mg:clamp(13px,2.6vmin,20px)}.mvpv.fr canvas,.mvpv.fr .mvcam,.mvpv.fr .mvay{visibility:hidden}
.edli{min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-auto-rows:max-content;align-content:start;gap:8px;margin:0 -14px;padding:2px 14px 12px;-webkit-overflow-scrolling:touch}
.edli h3{margin:6px 2px 0;font:900 12.5px/1.1 Nunito,sans-serif;letter-spacing:.03em;color:#56577a}.edli h3:first-child{margin-top:0}
.ednb{display:flex;align-items:center;gap:10px;padding:5px 6px 5px 13px;border:3px solid var(--ink);border-radius:16px;background:#fff}.ednb label{display:flex;align-items:center;gap:8px;font:900 13px/1 Nunito,sans-serif;color:#4a4b6e}.ednb .icn{width:20px;height:20px}.ednb input{flex:1;min-width:0;height:40px;padding:0 10px;border:2px solid #c9cbe2;border-radius:11px;background:#f5f6ff;font:400 17px/1 "Lilita One",sans-serif;color:var(--ink)}
.edf{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;align-items:stretch;border:3px solid var(--ink);border-radius:16px;background:#fff;overflow:hidden;touch-action:pan-y;-webkit-user-select:none;user-select:none}.edf.on{background:#fff3c0;box-shadow:0 3px 0 var(--ink)}
.edf .fl{display:grid;place-items:center;min-height:56px;padding:0;border:0;background:#e9ebf8;color:var(--ink)}.edf .fl:first-child{border-right:3px solid var(--ink)}.edf .fl:nth-child(3){border-left:3px solid var(--ink)}.edf.on .fl{background:var(--yellow)}.edf .fl:active{background:var(--pink);color:#fff}.edf .fl .icn{width:25px;height:25px}.edf .fl[disabled]{color:#b9bbd6;background:#f1f2fa}
.edf .me{display:grid;justify-items:center;align-content:center;gap:3px;min-width:0;padding:5px 6px;border:0;background:none;color:var(--ink);text-align:center;overflow:hidden}
.edf .k{display:flex;align-items:center;gap:5px;font:900 12.5px/1 Nunito,sans-serif;color:#4a4b6e}.edf .k .icn{width:17px;height:17px}.edf .k em{font-style:normal;color:#7d7f9e}
.edf .v{display:flex;align-items:center;justify-content:center;gap:8px;max-width:100%;font:400 17.5px/1.1 "Lilita One",sans-serif;overflow-wrap:anywhere}.edf .v i{flex:none;width:24px;height:24px;box-sizing:border-box;border:3px solid var(--ink);border-radius:50%}.edf .v i.r{width:13px;height:13px;border-width:2px}.edf .v .icn{width:18px;height:18px}
.edf .v.s1{animation:edsig .2s ease-out}.edf .v.s-1{animation:edant .2s ease-out}@keyframes edsig{from{transform:translateX(34px);opacity:0}}@keyframes edant{from{transform:translateX(-34px);opacity:0}}
.edf small{font:800 12px/1.15 Nunito,sans-serif;color:#7a5410}
.edpa{display:grid;height:250px;padding:8px;border:3px solid var(--ink);border-radius:16px;background:#fff}
.edpie{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px}.edpie .btn{min-height:50px}.edpie .icn{width:24px;height:24px}
.edli>p{margin:2px;font:800 12.5px/1.35 Nunito,sans-serif;color:#56577a}
@media (max-height:480px) and (min-width:540px){#edm .edmb{width:100%;grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:14px;padding:10px 12px}#edm .mvpv{grid-row:1/4}#edm .hhead,#edm .edli,#edm .edpie{grid-column:2}#edm .hhead h2{font-size:21px}.edli{gap:7px;margin:0 -6px;padding:2px 6px 8px}.edf .fl{min-height:50px}.edpa{height:176px}}`;
const NOM = { nm: 'Nombre', an: 'Animal', co: 'Color', ro: 'Ropa', h: 'Cabeza', e: 'Gafas', n: 'Cuello', au: 'Aura', ma: 'Marco', ba: 'Baile', pb: 'Podio', pc: 'Color del podio', pa: 'Adorno del podio', ti: 'Título' };
const GRUPOS = [['Tu animal', ['nm', 'an', 'co']], ['Ropa y complementos', ['ro', 'h', 'e', 'n']], ['Efectos', ['au', 'ma']], ['Baile y podio', ['ba', 'pb', 'pc', 'pa']], ['Título', ['ti']]];
const SIN = ['nm', 'an', 'co', 'h', 'e', 'n'];   // lo que se puede cambiar sin cuenta
const PO = { pb: 'pb', pc: 'c', pa: 'pa' };
// Hacia dónde mira la cámara: [cuánto se acerca, cuánto sube]
const VE = { h: [0.68, 0.45], e: [0.56, 0.32], n: [0.62, 0.08], ro: [0.8, -0.14], au: [1.12, 0], ba: [1.08, 0] };

/** g: { esc, sfx, toca(), Preview, retrato(p, w), limpia(p), lista(k), cuenta(), colores, nombres, azar(lista), colorAzar() } → { abre(p, título, ok, no) } */
export function monta(g) {
  const st = document.createElement('style'); st.textContent = (self.PAz || String)(CSS); document.head.append(st);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'edm';
  ov.innerHTML = `<div class="wrap panel edmb" role="dialog" aria-modal="true" aria-labelledby="edmt"><div class="hhead"><h2 id="edmt"></h2><button class="btn small" type="button" data-no>Cancelar</button></div>
    <div class="mvpv"><canvas aria-label="Vista previa del animal"></canvas><div class="edhu"><img alt=""><span><b translate="no"></b><small></small></span></div>${CAMARA}</div>
    <div class="edli"></div><div class="edpie"><button class="btn" type="button" data-azar>${icon('azar')}Al azar</button><button class="btn pink" type="button" data-ok>Guardar</button></div></div>`;
  document.body.append(ov);
  const li = ov.querySelector('.edli'), pv = ov.querySelector('.mvpv'), hu = ov.querySelector('.edhu');
  let otro = false;   // se edita a otro jugador (un bot), no el animal propio
  let P = null, si = null, no = null, k1 = 'an', abierta = '', previa = null, tr = 0, tc = 0;
  camara(pv, () => previa);

  const c8 = () => g.colores.map((c, i) => ({ id: c, nm: g.nombres[i], c }));
  const vale = (k) => (k === 'pc' ? partesPo(P.po).c : PO[k] ? partesPo(P.po)[PO[k]] : P[k] || 'no');
  /** Lo que se puede poner en cada parte, con lo que lleva ahora aunque no sea de las suyas. */
  function lista(k) {
    if (k === 'co') { const l = c8(); if (!l.some((o) => o.id === P.co)) l.unshift({ id: P.co, nm: 'A tu gusto', c: P.co }); return l; }
    if (k === 'pc') { const v = partesPo(P.po).c, l = [{ id: 'x', nm: 'Como tu animal', c: P.co }, ...c8().map((o, i) => ({ ...o, id: String(i) }))]; if (v.length === 6) l.splice(1, 0, { id: v, nm: 'A tu gusto', c: '#' + v }); return l; }
    const l = g.lista(k), v = vale(k); return l.some((o) => o.id === v) ? l : [...l, { id: v, nm: cosa(v)?.nm || v }];
  }
  const pon = (k, v) => { if (PO[k]) P.po = juntaPo({ ...partesPo(P.po), [PO[k]]: v }); else P[k] = v; };
  function fila(k) {
    if (k === 'nm') return `<div class="ednb"><label for="edmn">${icon('lapiz')}Nombre</label><input type="text" id="edmn" maxlength="14" autocomplete="off" spellcheck="false" translate="no" value="${g.esc(P.nm || '')}"></div>`;
    const l = lista(k), i = l.findIndex((o) => o.id === vale(k)), o = l[i] || l[0], uno = l.length < 2;
    const pal = k === 'co' || k === 'pc', v = `${pal ? `<i style="background:${g.esc(o.c)}"></i>` : o.r ? `<i class="r" style="background:${RAREZA[o.r].co}"></i>` : ''}<span>${g.esc(o.nm)}</span>${pal ? icon('lapiz') : ''}`;   // lo de la tienda lleva un punto del color de su rareza
    return `<div class="edf${k === k1 ? ' on' : ''}" data-k="${k}"><button class="fl" type="button" data-d="-1" aria-label="Anterior"${uno ? ' disabled' : ''}>${icon('ant')}</button><button class="me" type="button"><span class="k">${icon(k === 'pc' ? 'co' : k)}${NOM[k]}${uno ? '' : `<em>${i + 1} / ${l.length}</em>`}</span><span class="v">${v}</span>${uno && k !== 'an' ? `<small>${k === 'ti' ? 'Cada logro da un título' : 'Consigue más en la tienda'}</small>` : ''}</button><button class="fl" type="button" data-d="1" aria-label="Siguiente"${uno ? ' disabled' : ''}>${icon('sig')}</button></div>`;
  }
  function pinta() {
    const cu = g.cuenta();
    li.innerHTML = GRUPOS.map(([t, ks]) => { const l = cu ? ks : ks.filter((k) => SIN.includes(k)); return l.length ? `<h3>${otro && t === 'Tu animal' ? 'Animal' : t}</h3>${l.map(fila).join('')}` : ''; }).join('') + (cu ? '<p>Consigue más cosas en la tienda y con los logros de tu Perfil.</p>' : '<p>Con una cuenta también tienes ropa, auras, marcos, bailes y tu propio podio.</p>');
    abierta = '';
  }
  /** Cambia solo la fila k, con el texto entrando por el lado que toca. */
  function refila(k, d = 0) {
    const e = li.querySelector(`[data-k="${k}"]`); if (!e) return;
    const t = document.createElement('div'); t.innerHTML = fila(k); const n = t.firstElementChild; if (d) n.querySelector('.v').classList.add('s' + d); e.replaceWith(n);
  }
  function elige(k) {
    if (k1 === k) return;
    k1 = k; li.querySelectorAll('.edf').forEach((e) => e.classList.toggle('on', e.dataset.k === k)); if (abierta && abierta !== k) cierraPal();
    mira(true);
  }
  function retrata() { clearTimeout(tr); tr = setTimeout(() => { if (!P) return; const im = hu.firstElementChild, m = marco(P), u = g.retrato(P); if (u) im.src = u; im.className = m.c; im.style.cssText = m.s; }, 60); }
  /** Pone en el dibujo lo que lleva ahora. mueve: además, lleva la cámara a la parte elegida. */
  function mira(mueve) {
    const pod = !!PO[k1], ba = k1 === 'ba';
    pv.classList.toggle('fr', k1 === 'ma');
    hu.querySelector('b').textContent = P.nm || ''; hu.querySelector('small').textContent = titulo(P.ti) || '';
    retrata();
    if (!previa) return;
    previa.setProfile(pod ? { ...P, po: P.po || 'clasico_x_no' } : P); previa.modo(ba ? P.ba : '', pod);
    previa.cheer = ba && !cosa(P.ba) ? 1.5 : 0;
    if (mueve) previa.encuadra(VE[k1] || [1, 0]);
  }
  function anda(k, d) {
    const l = lista(k); if (l.length < 2) return;
    const i = l.findIndex((o) => o.id === vale(k)); pon(k, l[(i + d + l.length) % l.length].id);
    g.sfx.tap(); g.toca(); if (abierta) cierraPal(); elige(k); refila(k, d); if (k === 'co') refila('pc'); mira();
  }
  function cierraPal() { li.querySelector('.edpa')?.remove(); abierta = ''; }
  /** El color, además de las flechas, tiene la paleta entera: se abre tocando su nombre. */
  function abrePal(k) {
    if (abierta === k) { cierraPal(); return; }
    cierraPal(); const c = document.createElement('div'); c.className = 'edpa'; li.querySelector(`[data-k="${k}"]`).after(c); abierta = k;
    const o = lista(k).find((x) => x.id === vale(k)); let t = 0;
    paleta(c, { color: o.c, vivos: c8().map((x) => [x.c, x.nm]), cambia(x, fin) {
      pon(k, k === 'pc' ? x.slice(1) : x); refila(k); clearTimeout(tc); const pasa = 90 - (performance.now() - t), ya = () => { t = performance.now(); if (P) mira(); };
      if (fin || pasa <= 0) ya(); else tc = setTimeout(ya, pasa); if (fin) { g.sfx.tap(); if (k === 'co') refila('pc'); }
    } });
    c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  // Deslizar una fila con el dedo hace lo mismo que sus flechas
  let ds = null, comido = 0;
  li.addEventListener('pointerdown', (e) => { const f = e.target.closest('.edf'); ds = f && { f, x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0 }; });
  li.addEventListener('pointermove', (e) => { if (!ds || e.pointerId !== ds.id) return; const dx = e.clientX - ds.x; if (Math.abs(dx) < 9 || Math.abs(e.clientY - ds.y) > Math.abs(dx) * 1.4) return; ds.dx = dx; const v = ds.f.querySelector('.v'); if (v) { v.classList.remove('s1', 's-1'); v.style.transform = `translateX(${Math.max(-60, Math.min(60, dx * 0.6))}px)`; v.style.opacity = 1 - Math.min(0.6, Math.abs(dx) / 160); } });
  const suelta = (e) => { if (!ds || e.pointerId !== ds.id) return; const { f, dx } = ds; ds = null; const v = f.querySelector('.v'); if (v) { v.style.transform = ''; v.style.opacity = ''; } if (Math.abs(dx) > 9) comido = performance.now(); if (e.type === 'pointerup' && Math.abs(dx) > 32) anda(f.dataset.k, dx < 0 ? 1 : -1); };
  li.addEventListener('pointerup', suelta); li.addEventListener('pointercancel', suelta);
  li.addEventListener('click', (e) => {
    if (performance.now() - comido < 350) return;
    const f = e.target.closest('.edf'); if (!f) return; const k = f.dataset.k, b = e.target.closest('[data-d]');
    if (b) return anda(k, Number(b.dataset.d));
    g.sfx.tap(); elige(k); if (k === 'co' || k === 'pc') abrePal(k);
  });
  li.addEventListener('input', (e) => { if (e.target.id === 'edmn') { P.nm = e.target.value; hu.querySelector('b').textContent = P.nm; } });

  function cierra() { ov.classList.remove('on'); clearTimeout(tr); clearTimeout(tc); P = null; try { previa?.dispose(); } catch { /* */ } previa = null; const c = pv.querySelector('canvas'); c.replaceWith(c.cloneNode(false)); li.innerHTML = ''; }
  ov.querySelector('[data-no]').onclick = () => { g.sfx.close(); cierra(); no?.(); };
  ov.querySelector('[data-ok]').onclick = () => { const p = g.limpia({ ...P, nm: li.querySelector('#edmn')?.value ?? P.nm }); cierra(); g.sfx.good(); si?.(p); };
  ov.querySelector('[data-azar]').onclick = () => {
    const cu = g.cuenta();
    for (const [, ks] of GRUPOS) for (const k of ks) { if (k === 'nm' || k === 'ti' || (!cu && !SIN.includes(k))) continue; if (k === 'co') P.co = g.colorAzar(); else pon(k, k === 'pc' ? 'x' : g.azar(g.lista(k)).id); }
    g.sfx.pop(); g.toca(); const y = li.scrollTop; pinta(); li.scrollTop = y; mira(); if (previa) previa.cheer = 1;
  };
  return {
    abre(p, t, ok, nope) { otro = t === 'Editar jugador';
      P = g.limpia(p); si = ok; no = nope; k1 = 'an'; ov.querySelector('#edmt').textContent = t; pv.classList.remove('ya', 'fr'); ov.classList.add('on'); pinta(); li.scrollTop = 0;
      try { previa = new g.Preview(pv.querySelector('canvas')).mano(); } catch (e) { console.error(e); }
      mira(true);
    },
  };
}
