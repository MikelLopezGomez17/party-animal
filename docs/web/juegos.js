// Los minijuegos: la ruleta que elige uno, los filtros por modo, las tarjetas y la ficha de cada uno con su guía animada (la misma del juego)
import { MINIGAMES } from '../rules.js';
import { guiaCartas } from '../guiamg.js';
import { $, $$, azar, calma, centro, chispas, monedas, queSalgan, uno } from './web.js';
const COL = { r: '#ff3d7f', b: '#3f8cff', y: '#ffd23f', g: '#2fcf76', c: '#ff5a36' };
// Cada modo, con bolitas: quién va contra quién
const MODOS = { todos: ['Todos contra todos', 'r b y g'], '1v1': ['1 contra 1', 'r - b'], '2v2': ['2 contra 2', 'r r - b b'], '1vN': ['Uno contra todos', 'r - b b b'], jefe: ['Todos contra el cangrejo', 'r b y g - c'] };
const gente = (m) => `<span class="gente" aria-hidden="true">${MODOS[m][1].split(' ').map((c) => (c === '-' ? '<i class="s"></i>' : `<i style="--g:${COL[c]}"></i>`)).join('')}</span>`;
const mini = (id) => `../img/mini/${id}.png`;
// Los que tienen un trozo de partida grabado (docs/web/clips/<id>.mp4). Se bajan enteros antes de ponerlos: así van igual en todos los alojamientos y navegadores
const CON_VIDEO = ['karts', 'voley', 'cangrejo', 'equilibrio', 'balsa', 'baile', 'canoas', 'bomba', 'lava', 'parkour'], bajado = {};
const video = (id) => bajado[id] ||= fetch(new URL(`clips/${id}.mp4`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => URL.createObjectURL(b)).catch((e) => { delete bajado[id]; throw e; });
/** En la ficha, el dibujo se cambia por el trozo de partida cuando ya se puede ver. */
function pelicula(g) {
  if (calma || !CON_VIDEO.includes(g.id)) return;
  video(g.id).then((u) => {
    const im = $('.fj-ar img', dia); if (orden[actual] !== g || !im) return; const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, src: u }); v.setAttribute('aria-hidden', 'true'); v.style.cssText = 'position:absolute;left:0;top:0;opacity:0';
    v.onplaying = () => { v.style.cssText = ''; im.remove(); }; im.after(v); v.play().catch(() => v.remove());
  }).catch(() => { /* se queda el dibujo */ });
}
let modo = '', orden = MINIGAMES.slice(), actual = 0, abierta = false;
const caja = $('#lista'), dia = $('#dialogo');

/* ---------- Tarjetas ---------- */
function lista() {
  orden = MINIGAMES.filter((g) => !modo || g.md.includes(modo));
  caja.innerHTML = orden.map((g, i) => `<button class="juego" type="button" data-i="${i}"><img src="${mini(g.id)}" alt="" loading="lazy" width="480" height="300"><b>${g.nm}</b><small>${g.br}</small><span class="gente">${g.md.map((m) => gente(m)).join('<i class="s"></i>')}</span></button>`).join('');
  $$('.juego', caja).forEach((b) => { b.onclick = () => abre(+b.dataset.i); }); caja.scrollLeft = 0; caja.classList.toggle('corta', !abierta && orden.length > 12);
  if (!calma) $$('.juego', caja).slice(0, 14).forEach((b, i) => b.animate([{ transform: 'translateY(30px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 330, delay: i * 28, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }));
}
function filtros() {
  const f = $('#filtros'); f.innerHTML = `<button type="button" data-m="" aria-pressed="true"><span>Ver todos</span></button>${Object.keys(MODOS).map((m) => `<button type="button" data-m="${m}" aria-pressed="false">${gente(m)}<span>${MODOS[m][0]}</span></button>`).join('')}`;
  $$('button', f).forEach((b) => { b.onclick = () => { modo = b.dataset.m; $$('button', f).forEach((o) => o.setAttribute('aria-pressed', o === b)); lista(); rueda(); }; });
}

/* ---------- Ficha ---------- */
function abre(i) {
  actual = (i + orden.length) % orden.length; const g = orden[actual];
  dia.innerHTML = `<button class="btn fj-x" type="button" aria-label="Cerrar"><svg class="ic"><use href="#i-x"/></svg></button><div class="fj-ar"><img src="${mini(g.id)}" alt=""></div><div class="fj"><h3 id="dj-nm">${g.nm}</h3><div>${g.md.map((m) => `<span class="gente">${gente(m).replace('class="gente"', 'class="gente" style="margin:0 5px 0 0"')}<span>${MODOS[m][0]}</span></span>`).join(' ')}</div>${guiaCartas(g)}<h4>Cómo se juega</h4><p>${g.txt}</p>${g.vr ? `<div class="sorpresa"><h4>${g.vr.nm}</h4><p>${g.vr.txt}</p></div>` : ''}<div class="pasa"><button class="btn" type="button" data-d="-1"><span>Anterior</span></button><button class="btn amarillo" type="button" data-d="1"><span>Siguiente</span></button></div></div>`;
  pelicula(g); $('.fj-x', dia).onclick = cierra; $$('.pasa .btn', dia).forEach((b) => { b.onclick = () => { abre(actual + +b.dataset.d); dia.scrollTop = 0; }; });
  if (!dia.open) { if (dia.showModal) dia.showModal(); else dia.setAttribute('open', ''); document.body.classList.add('tapado'); }
}
const cierra = () => { if (dia.close) dia.close(); else dia.removeAttribute('open'); document.body.classList.remove('tapado'); };
dia.addEventListener('close', () => document.body.classList.remove('tapado')); dia.addEventListener('click', (e) => { if (e.target === dia) cierra(); });
dia.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') abre(actual + 1); if (e.key === 'ArrowLeft') abre(actual - 1); });

/* ---------- Ruleta ---------- */
const N = 12, R = 186, SEC = ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ff8a1f', '#9b5cff']; let gajos = [], giro = 0, ocupada = false;
const pol = (r, a) => { const t = (a - 90) * Math.PI / 180; return [200 + r * Math.cos(t), 200 + r * Math.sin(t)].map((v) => v.toFixed(1)); };
function rueda() {
  if (ocupada) return; const l = orden.slice().sort(() => Math.random() - 0.5); gajos = Array.from({ length: N }, (_, i) => l[i % l.length]); const p = 360 / N; giro = 0;
  $('#ruleta .gira').style.transition = 'none'; $('#ruleta .gira').style.transform = '';
  $('#ruleta .gira').innerHTML = `<circle cx="200" cy="200" r="${R + 5}" fill="#fff" stroke="#1d1b3a" stroke-width="5"/>${gajos.map((g, i) => { const a = i * p - p / 2, [x, y] = pol(R, a), [u, v] = pol(R, a + p), [cx, cy] = pol(136, i * p); return `<path d="M200 200 ${x} ${y}A${R} ${R} 0 0 1 ${u} ${v}z" fill="${SEC[i % SEC.length]}" stroke="#1d1b3a" stroke-width="3.500" stroke-linejoin="round"/><g transform="translate(${cx} ${cy}) rotate(${i * p})"><circle r="33" fill="#fff" stroke="#1d1b3a" stroke-width="3.500"/><image href="${mini(g.id)}" x="-50" y="-31" width="100" height="62" preserveAspectRatio="xMidYMid slice" clip-path="url(#rl)"/></g>`; }).join('')}${Array.from({ length: 24 }, (_, i) => { const [x, y] = pol(R + 5, i * 15); return `<circle cx="${x}" cy="${y}" r="5" fill="${i % 2 ? '#fff' : '#ffd23f'}" stroke="#1d1b3a" stroke-width="2.500"/>`; }).join('')}<circle cx="200" cy="200" r="44" fill="#fff" stroke="#1d1b3a" stroke-width="5"/><image href="../img/moneda.png" x="162" y="162" width="76" height="76"/>`;
}
function gira() {
  if (ocupada) return; ocupada = true; const k = Math.floor(Math.random() * N), g = gajos[k], d = $('#ruleta .gira'), p = 360 / N, dur = calma ? 0 : 3300;
  giro += 360 * 5 + ((360 - k * p - (giro % 360)) + 360) % 360 + azar(-9, 9); d.style.transition = `transform ${dur}ms cubic-bezier(.12,.68,.1,1)`; d.style.transform = `rotate(${giro}deg)`;
  // El pico va dando con los clavos, cada vez más despacio
  const pico = $('#ruleta .pico'); if (!calma) for (let t = 0, h = 60; t < dur - 200; t += h, h *= 1.11) setTimeout(() => pico.animate([{ transform: 'rotate(-20deg)' }, { transform: 'none' }], { duration: Math.min(160, h) }), t);
  setTimeout(() => { giro %= 360; d.style.transition = 'none'; d.style.transform = `rotate(${giro}deg)`; const [x, y] = centro($('#ruleta .rueda')); chispas(x, y - 120, { n: 26, v: 9 }); monedas(2, x, y - 120); setTimeout(() => { ocupada = false; const i = orden.indexOf(g); if (i >= 0) abre(i); }, calma ? 0 : 520); }, dur + 40);
}
document.addEventListener('ver-juego', (e) => { const l = MINIGAMES.filter((g) => g.md.includes(e.detail)); if (modo) { modo = ''; filtros(); lista(); } abre(orden.indexOf(uno(l))); });
/* ---------- El vídeo ---------- */
function peli() {
  const p = $('#peli'), v = $('video', p), b = $('#peli-nm'), pa = $('.para', p), bo = $('.bolitas', p); let k = 0, quiere = !calma && !navigator.connection?.saveData, puesto = -1; v.muted = true;
  bo.innerHTML = CON_VIDEO.map(() => '<i></i>').join('');
  const g = () => MINIGAMES.find((x) => x.id === CON_VIDEO[k]), ve = () => { const r = p.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && !document.hidden && !dia.open; };
  const rotula = () => { $('span', b).textContent = g().nm; $$('i', bo).forEach((i, j) => i.classList.toggle('on', j === k)); b.classList.remove('nuevo'); void b.offsetWidth; b.classList.add('nuevo'); };
  const estado = () => { p.classList.toggle('parado', !quiere); pa.setAttribute('aria-label', quiere ? 'Parar el vídeo' : 'Poner el vídeo'); };
  async function sigue() {
    if (!quiere || !ve()) { v.pause(); return; }
    try { const de = k; if (puesto !== de) { const u = await video(CON_VIDEO[de]); if (de !== k || puesto === de) return; v.src = u; puesto = de; rotula(); } await v.play(); p.classList.add('va'); video(CON_VIDEO[(k + 1) % CON_VIDEO.length]).catch(() => {}); } catch (e) { if (e.name !== 'AbortError') { quiere = false; estado(); } }
  }
  v.onended = () => { k = (k + 1) % CON_VIDEO.length; sigue(); };
  pa.onclick = () => { quiere = !quiere; estado(); sigue(); };
  b.onclick = () => { const x = g(); let i = orden.indexOf(x); if (i < 0) { modo = ''; filtros(); lista(); i = orden.indexOf(x); } abre(i); };
  new IntersectionObserver(sigue, { threshold: [0, 0.25] }).observe(p); document.addEventListener('visibilitychange', sigue); new MutationObserver(sigue).observe(dia, { attributes: true, attributeFilter: ['open'] });
  rotula(); estado();
}
export function monta() {
  $('#cuantos').textContent = MINIGAMES.length; peli();
  $('#ruleta').innerHTML = `<button class="rueda" type="button" aria-label="Girar la ruleta"><svg viewBox="0 0 400 400"><defs><clipPath id="rl"><circle r="31"/></clipPath></defs><g class="gira"></g><g class="pico" style="transform-origin:200px 4px"><path d="M200 46 178 4a24 14 0 0 1 44 0z" fill="#ff3d7f" stroke="#1d1b3a" stroke-width="5" stroke-linejoin="round"/></g></svg></button><button class="btn amarillo grande" type="button"><svg class="ic"><use href="#i-girar"/></svg><span>Girar la ruleta</span></button>`;
  $$('#ruleta button').forEach((b) => { b.onclick = gira; }); $('#todos').onclick = () => { abierta = true; caja.classList.remove('corta'); if (!calma) $$('.juego', caja).slice(8).forEach((b, i) => b.animate([{ transform: 'translateY(40px) scale(.92)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, delay: i * 30, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' })); };
  filtros(); lista(); rueda(); queSalgan($('#juegos'));
}
