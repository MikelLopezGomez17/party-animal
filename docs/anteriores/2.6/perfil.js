// CoCo Party: el Perfil de una cuenta (tu animal, tus Cocotazos y las misiones) y el resumen al acabar la partida.
import { cocos, misDia, misSem, saldo, diasSeguidos, VALE } from './misiones.js';
import { cartera, cambia, queda, enCuenta, dePartida, alMover } from './cartera.js';

// El Cocotazo: un coco brillante con el borde dorado
const DIB = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><radialGradient id='a' cx='.36' cy='.28' r='.85'><stop offset='0' stop-color='#e0a063'/><stop offset='.45' stop-color='#a5642f'/><stop offset='1' stop-color='#5e3114'/></radialGradient><linearGradient id='b' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#fff2a8'/><stop offset='.5' stop-color='#ffd23f'/><stop offset='1' stop-color='#f09a13'/></linearGradient></defs><circle cx='32' cy='33' r='28.5' fill='url(#b)' stroke='#1d1b3a' stroke-width='3'/><circle cx='32' cy='33' r='21.5' fill='url(#a)' stroke='#7a4319' stroke-width='1.6'/><g fill='none' stroke='#7b431b' stroke-width='1.7' stroke-linecap='round' opacity='.75'><path d='M15 40c5 7 12 11 20 11'/><path d='M13.500 32c2 3 4 5 7 7'/><path d='M50 41c-3 5-7 8-11 9'/><path d='M52 31c-1 3-3 6-6 8'/></g><g fill='#33180a'><ellipse cx='30' cy='30' rx='3.600' ry='4.300'/><ellipse cx='41' cy='30.500' rx='3.300' ry='4'/><ellipse cx='35.300' cy='39.500' rx='3.400' ry='4'/></g><path d='M17.500 27c2-6 6-10 12-11.500' fill='none' stroke='#fff' stroke-width='4.200' stroke-linecap='round' opacity='.92'/><path d='M53 3l2.300 6.700L62 12l-6.700 2.300L53 21l-2.300-6.700L44 12l6.700-2.300z' fill='#fff' stroke='#1d1b3a' stroke-width='1.800' stroke-linejoin='round'/><path d='M10 47l1.500 4.500L16 53l-4.500 1.500L10 59l-1.500-4.500L4 53l4.500-1.500z' fill='#fff' stroke='#1d1b3a' stroke-width='1.500' stroke-linejoin='round'/></svg>`;
const CSS = `
.coco{display:inline-block;width:1.3em;height:1.3em;vertical-align:-.3em;background:url("data:image/svg+xml,${encodeURIComponent(DIB)}") center/contain no-repeat}
.pflb{width:min(520px,100%);max-height:100%;overflow:auto;text-align:left}
.pflb p{margin:0}.pflb .hhead{position:sticky;top:-24px;z-index:2;background:var(--paper);margin:-12px 0 -4px;padding:12px 0 6px}
@media (max-width:620px){.pflb .hhead{top:-18px}}@media (max-width:380px){.pfyo{gap:9px;flex-wrap:wrap}.pfyo>span:nth-child(2){flex:1 1 calc(100% - 70px)!important}.pfco{width:100%;justify-content:center}.pfyo img,.pfyo .dot{width:54px!important;height:54px!important;border-radius:15px!important}.pfyo b{font-size:19px!important}.pfco{padding:5px 10px 5px 6px!important;font-size:19px!important}.pfco .coco{width:26px!important;height:26px!important}.pfh{flex-wrap:wrap;gap:0 10px}.pfh small{text-align:left!important}}@media (max-height:560px){.pflb .hhead{top:-12px}}
.pfyo{display:flex;align-items:center;gap:12px;min-width:0}.pfyo img,.pfyo .dot{width:76px;height:76px;flex:none;border-radius:20px;border:3px solid var(--ink);object-fit:cover}
.pfyo b{display:block;font:400 25px/1.1 "Lilita One",sans-serif;overflow-wrap:anywhere}.pfyo>span:nth-child(2){flex:1;min-width:0}
.pfco{flex:none;display:flex;align-items:center;gap:7px;padding:7px 13px 7px 9px;border:3px solid var(--ink);border-radius:999px;background:#fff3c9;font:400 23px/1 "Lilita One",sans-serif}.pfco .coco{width:32px;height:32px}
.pfh{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:4px}.pfh h3{margin:0;font:400 21px "Lilita One",sans-serif}.pfh small{font:800 13.5px Nunito,sans-serif;color:#56577a;text-align:right}
.pfl{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.pfm{display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 12px;padding:10px 12px;border:3px solid var(--ink);border-radius:14px;background:#f5f6ff}
.pfm.si{background:#d3f8e1;border-color:#12703a}.pfm>b{font:800 16px/1.25 Nunito,sans-serif}
.pfm .pr{font:400 18px/1 "Lilita One",sans-serif;white-space:nowrap;text-align:right}.pfm.si .pr{color:#0d4f29}
.pfm .ba{grid-column:1/3;display:flex;align-items:center;gap:10px;font:900 13.5px/1 Nunito,sans-serif;color:#56577a}
.pfm .ba i{flex:1;height:11px;border:2px solid var(--ink);border-radius:9px;background:#fff;overflow:hidden}.pfm .ba i::before{content:"";display:block;height:100%;width:var(--p);background:var(--blue)}
.pfm.nu .ba i::before{background:var(--pink)}.pfm.si .ba i::before{background:var(--green)}.pfm.si .ba{color:#0d4f29}
.pfm button{grid-column:1/3;justify-self:start;border:0;background:none;padding:4px 0;min-height:34px;font:900 14.5px Nunito,sans-serif;color:#1c5fd0;text-decoration:underline;text-underline-offset:3px}.pfm button.ya{color:#b01238}
.pfm.cof{background:#fff3c9;border-style:dashed}.pfm.cof.si{background:#d3f8e1;border-style:solid}
.pfr{display:grid;gap:7px;padding:10px 12px;border-radius:14px;background:#eef0fb}.pfr>b{font:800 15.5px/1.3 Nunito,sans-serif}
.pfr div{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}.pfr span{display:grid;place-items:center;height:34px;border-radius:9px;border:2px solid #b9bbd6;background:#fff;font:900 13px/1 Nunito,sans-serif;color:#56577a}.pfr span.on{background:var(--yellow);border-color:var(--ink);color:var(--ink)}.pfr span .coco{width:16px;height:16px;vertical-align:-3px}
.pfn{font:700 14px/1.35 Nunito,sans-serif;color:#56577a}.pfn.av{padding:9px 12px;border-radius:12px;background:#fff3c9;color:var(--ink)}
.pfin{width:100%;display:grid;gap:8px;text-align:left}.pfin .tot{display:flex;align-items:center;justify-content:center;gap:9px;padding:9px;border:3px solid var(--ink);border-radius:14px;background:var(--yellow);font:400 24px/1.1 "Lilita One",sans-serif}.pfin .tot .coco{width:36px;height:36px}
.pfin p{margin:0}.pfin .pfm{padding:8px 11px}.pfin .pfm.si .ba{display:none}.pfin .pfm>b{font-size:14.5px}.pfin .pfm .pr{font-size:16px}
.pfgo{display:flex;align-items:center;justify-content:center;gap:8px;width:100%}
`;
export const COCO = '<span class="coco" aria-hidden="true"></span>';
const falta = (q) => (q.h ? `${q.h} h ${q.m ? q.m + ' min' : ''}` : `${Math.max(1, q.m)} min`).trim();
const plural = (n, a, b) => (n === 1 ? a : b);

/** g: { esc, sfx, retrato(p), perfil(), usuario(), edita(vuelve) }. Devuelve { abre, linea, resumen, boton }. */
export function monta(g) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'pfl';
  ov.innerHTML = '<div class="wrap panel optbox pflb" role="dialog" aria-modal="true" aria-labelledby="pflt"><div class="hhead"><h2 id="pflt">Perfil</h2><button class="btn small" type="button" data-x>Cerrar</button></div><div id="pflc" style="display:grid;gap:12px"></div></div>';
  document.body.append(ov);
  const caja = ov.querySelector('#pflc');
  let jugando = false, seguro = -1, luego = 0;

  const fila = (m, o = {}) => `<li class="pfm${m.ok ? ' si' : ''}${o.nueva ? ' nu' : ''}"><b>${g.esc(m.x)}</b><span class="pr">${m.ok ? '✓ ' : ''}+${m.v} ${COCO}</span><span class="ba" role="img" aria-label="${m.ok ? 'Hecha' : `Llevas ${m.c} de ${m.n}`}"><i style="--p:${Math.round(100 * m.c / m.n)}%"></i>${m.ok ? '¡Hecha!' : `${m.c} de ${m.n}`}</span>${o.boton || ''}</li>`;
  function pinta() {
    const c = cartera(); if (!c) { cierra(true); return; }
    const p = g.perfil(), im = g.retrato(p), q = queda(), hoy = misDia(c), sem = misSem(c), hechas = hoy.filter((m) => m.ok).length, r = diasSeguidos(c), en = r ? ((r - 1) % 7) + 1 : 0;
    const cof = { x: 'Cofre del día: haz las tres', v: VALE.cofre, n: 3, c: hechas, ok: hechas === 3 };
    const h = `<div class="pfyo">${im ? `<img src="${im}" alt="" style="background:${g.esc(p.co)}">` : `<span class="dot" style="background:${g.esc(p.co)}"></span>`}<span><b>${g.esc(p.nm)}</b>${g.usuario() === p.nm ? '' : `<small class="pfn">${g.esc(g.usuario())}</small>`}</span><span class="pfco" role="img" aria-label="Tienes ${cocos(saldo(c))}">${COCO}${saldo(c).toLocaleString('es-ES')}</span></div>
      ${jugando ? '' : '<button class="btn pink" type="button" data-edita>Cambiar mi animal</button>'}
      <div class="pfh"><h3>Misiones de hoy</h3><small>Nuevas en ${falta(q)}</small></div>
      <ul class="pfl">${hoy.map((m, i) => fila(m, { boton: !m.ok && c.p.s < 0 ? `<button type="button" data-cambia="${i}"${seguro === i ? ' class="ya"' : ''}>${seguro === i ? '¿Seguro? Solo una al día. Toca otra vez' : 'Cambiar por otra'}</button>` : '' })).join('')}${fila(cof).replace('class="pfm', 'class="pfm cof')}</ul>
      <div class="pfr"><b>${r ? `Llevas ${r} ${plural(r, 'día seguido', 'días seguidos')}` : 'Haz una misión cada día y suma días seguidos'}</b><div role="img" aria-label="Premio el día 3 y el día 7">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span class="${n <= en ? 'on' : ''}">${n === 3 ? `+${VALE.racha3}` : n === 7 ? `+${VALE.racha7}` : n}</span>`).join('')}</div></div>
      <div class="pfh"><h3>Misiones de la semana</h3><small>${q.dias === 1 ? 'Último día' : `Quedan ${q.dias} días`}</small></div>
      <ul class="pfl">${sem.map((m) => fila(m)).join('')}</ul>
      <p class="pfn">Se cobran solas. Cuentan al acabar cada ronda, también si juegas con bots. En el entrenamiento, no.</p>
      ${enCuenta() ? '' : '<p class="pfn av">De momento esto se guarda solo en este móvil. Pasará a tu cuenta en cuanto se pueda.</p>'}`;
    if (caja.dataset.h !== h) { caja.dataset.h = h; caja.innerHTML = h; }
  }
  const abierto = () => ov.classList.contains('on');
  function cierra(calla) { if (!abierto()) return; if (calla !== true) g.sfx.close(); ov.classList.remove('on'); clearInterval(luego); seguro = -1; }
  function abre(juego = false) {
    if (!cartera()) return false;
    jugando = juego; seguro = -1; pinta(); ov.classList.add('on'); ov.firstElementChild.scrollTop = 0;
    clearInterval(luego); luego = setInterval(pinta, 20e3);
    return true;
  }
  ov.onclick = (e) => {
    if (e.target === ov || e.target.closest('[data-x]')) return cierra();
    if (e.target.closest('[data-edita]')) { g.sfx.tap(); cierra(true); g.edita(() => abre()); return; }
    const b = e.target.closest('[data-cambia]'); if (!b) return;
    const i = Number(b.dataset.cambia);
    if (seguro !== i) { seguro = i; g.sfx.tap(); } else { seguro = -1; g.sfx.pop(); cambia(i); }
    pinta();
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  alMover(() => { if (abierto()) pinta(); });

  return {
    abre,
    /** Lo que va debajo de «Perfil» en el inicio. */
    linea: () => { const c = cartera(); return c ? `${saldo(c).toLocaleString('es-ES')} ${COCO} · ${misDia(c).filter((m) => m.ok).length}/3 hoy` : ''; },
    boton: () => { const c = cartera(); if (!c) return ''; return `<button class="btn small pfgo" type="button" data-mis>${COCO}Misiones de hoy: ${misDia(c).filter((m) => m.ok).length} de 3</button>`; },
    /** El resumen del final de la partida: lo ganado y lo que falta. */
    resumen: (gid) => {
      const c = cartera(), d = c && dePartida(gid); if (!d) return '';
      const v = d.gana.reduce((a, x) => a + x.v, 0), an = d.antes;
      const suma = (l, a, vale) => l.map((m, i) => ({ m, mas: vale ? m.c - Math.min(m.n, a[i]) : 0 }));
      const l = [...suma(misDia(c), an.di, an.d === c.p.d && an.s === c.p.s), ...suma(misSem(c), an.se, an.w === c.p.w)];
      const hechas = l.filter((x) => x.m.ok && x.mas > 0), quedan = l.filter((x) => !x.m.ok);
      const extra = d.gana.filter((x) => x.q === 'cofre' || x.q === 'racha').map((x) => (x.q === 'cofre' ? `Cofre del día +${x.v}` : `${x.x} +${x.v}`));
      return `<div class="pfin"><div class="tot">${v ? `${COCO}+${cocos(v)}` : 'Vas sumando misiones'}</div>${extra.length ? `<p class="pfn" style="text-align:center">${g.esc(extra.join(' · '))}</p>` : ''}${hechas.length ? `<ul class="pfl">${hechas.map((x) => fila(x.m)).join('')}</ul>` : ''}${quedan.length ? `<p class="pfn" style="margin:2px 0 0">Te ${plural(quedan.length, 'falta', 'faltan')}:</p><ul class="pfl">${quedan.map((x) => fila(x.m, { nueva: x.mas > 0 })).join('')}</ul>` : '<p class="pfn" style="text-align:center">¡Las tienes todas!</p>'}</div>`;
    },
  };
}
