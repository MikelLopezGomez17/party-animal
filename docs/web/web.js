// La página de CoCo Party: barra, camino de casillas, portada, monedas, chispas y lo que pasa al bajar.
// Los apartados grandes (minijuegos, personajes, tablero y dispositivos) están en su archivo y se cargan al acercarse a ellos.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const azar = (a, b) => a + Math.random() * (b - a);
export const uno = (l) => l[Math.floor(Math.random() * l.length)];
export const pon = (v, a, b) => Math.min(b, Math.max(a, v));
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
export const vivo = (id) => { const e = document.getElementById(id); return !!e && e.classList.contains('viva') && !document.hidden; };
export const SITIO = new URL('../', location.href).href;   // la dirección que se escanea y se comparte: la de la propia web
/** «antes»: solo preregistro. «ya»: el juego ha salido. Está en la primera línea de index.html. */
export const FASE = document.documentElement.dataset.fase || 'ya', ANTES = FASE === 'antes';
// Tu animal: empieza siendo la cabra y, si vistes a otro, es el que sale en el camino, en el mapa y en el podio
export const mio = { src: 'img/a/cabra.webp', nm: 'Tu animal', suyo: false };
document.documentElement.classList.add('js');

/* ---------- Idioma ---------- */
const sel = $('#idioma');
if (window.CCi) {
  sel.innerHTML = CCi.LS.map((l) => `<option value="${l}" translate="no">${CCi.NM[l]}</option>`).join(''); sel.value = CCi.lang; sel.onchange = () => CCi.cambia(sel.value);
} else sel.hidden = true;
// Las capturas de la partida también están en cada idioma
export const cap = (n) => `img/cap/${window.CCi && CCi.lang !== 'es' ? CCi.lang + '/' : ''}${n}.webp`;
const capturas = () => $$('img[src*="img/cap/"],image[href*="img/cap/"]').forEach((i) => { const a = i.tagName === 'IMG' ? 'src' : 'href', v = i.getAttribute(a), s = cap(/([\w-]+)\.webp/.exec(v)[1]); if (s !== v) i.setAttribute(a, s); });
capturas(); addEventListener('cc-idioma', capturas);

/* ---------- Chispas: un solo lienzo para todo lo que salta por los aires ---------- */
const cv = $('#chispas'), cx = cv.getContext('2d'), FIESTA = ['#ff3d7f', '#ffd23f', '#3f8cff', '#2fcf76', '#ffffff'];
let P = [], pr = 1, girando = false;
function medida() { pr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * pr; cv.height = innerHeight * pr; }
export function chispas(x, y, o = {}) {
  if (calma || document.hidden) return; const { n = 14, col = FIESTA, v = 6.5, g = 0.32, r = 5, vida = 46, sube = 3.5, ancho = 1, cae = 0.985 } = o;
  for (let i = 0; i < n && P.length < 420; i++) { const a = Math.random() * 7, k = v * (0.35 + Math.random() * 0.75); P.push({ x, y, vx: Math.cos(a) * k * ancho, vy: Math.sin(a) * k - sube, g, r: r * azar(0.6, 1.3), c: uno(col), t: 0, vida: vida * azar(0.7, 1.25), cae }); }
  if (!girando) { girando = true; medida(); cv.style.display = 'block'; requestAnimationFrame(baila); }
}
let ant = 0;
function baila(t) {
  const d = pon((t - (ant || t - 16)) / 16.7, 0.3, 3); ant = t; cx.setTransform(pr, 0, 0, pr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight); cx.lineWidth = 2; cx.strokeStyle = '#1d1b3a';
  P = P.filter((p) => (p.t += d) < p.vida);
  for (const p of P) { p.vy += p.g * d; p.vx *= p.cae ** d; p.vy *= p.cae ** d; p.x += p.vx * d; p.y += p.vy * d; const k = p.r * Math.min(1, (p.vida - p.t) / (p.vida * 0.4)); if (k < 0.4) continue; cx.beginPath(); cx.arc(p.x, p.y, k, 0, 7); cx.fillStyle = p.c; cx.fill(); if (k > 2.4) cx.stroke(); }
  if (P.length) requestAnimationFrame(baila); else { girando = false; ant = 0; cv.style.display = 'none'; }
}
export const centro = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* ---------- Monedas: vuelan hasta el bolsillo de arriba ---------- */
const bolsa = $('.bolsillo'), cuenta = $('#cuenta'); let llevas = 0;
try { llevas = pon(parseInt(sessionStorage.getItem('web.monedas'), 10) || 0, 0, 9999); } catch (e) { /* sin memoria */ }
const apunta = (k) => { llevas = Math.max(0, llevas + k); cuenta.textContent = llevas; try { sessionStorage.setItem('web.monedas', llevas); } catch (e) { /* sin memoria */ } botin(); };
cuenta.textContent = llevas;
export function monedas(k, x, y) {
  if (k <= 0) { if (k) { apunta(k); chispas(...centro(bolsa), { n: 8, col: ['#ffd23f', '#ff9d1f'] }); } return; }
  if (calma || x === undefined || !document.body.animate) { apunta(k); return; }
  const [bx, by] = centro(bolsa), f = Math.min(k, 8), de = Math.floor(k / f); chispas(x, y, { n: 7, col: ['#ffd23f', '#fff'], v: 4 });
  for (let i = 0; i < f; i++) {
    const m = new Image(); m.src = '../img/moneda.png'; m.alt = ''; m.style.cssText = 'position:fixed;z-index:80;left:-17px;top:-17px;width:34px;height:34px;pointer-events:none;will-change:transform'; document.body.append(m);
    const ax = x + azar(-50, 50), ay = y - azar(30, 90), an = m.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${ax}px,${ay}px) scale(1.15) rotate(180deg)`, offset: 0.32, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: `translate(${bx}px,${by}px) scale(.8) rotate(540deg)` }], { duration: 720 + i * 60, delay: i * 45, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'backwards' });
    const fin = () => { m.remove(); apunta(i === f - 1 ? k - de * (f - 1) : de); bolsa.classList.remove('sube'); void bolsa.offsetWidth; bolsa.classList.add('sube'); };
    an.onfinish = fin; an.oncancel = fin;
  }
}
function botin() { const b = $('#botin'); if (b && llevas > 4) b.textContent = `Ya llevas ${llevas} Monedas Doradas y todavía no has empezado. Junta a tu gente, abre la partida en la pantalla más grande que tengas y que empiece la fiesta.`; }

/* ---------- Los cocos con cara: miran al dedo y parpadean ---------- */
const CARA = '<g class="oj"><circle cx="35" cy="47" r="14" fill="#fff" stroke="#1d1b3a" stroke-width="6"/><circle cx="66" cy="47" r="14" fill="#fff" stroke="#1d1b3a" stroke-width="6"/><g class="ni"><circle cx="35" cy="47" r="6.500" fill="#1d1b3a"/><circle cx="66" cy="47" r="6.500" fill="#1d1b3a"/></g></g><path d="M38 68q12 13 25 0" fill="#ff6f8f" stroke="#1d1b3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>';
const caras = $$('.cocoface').map((s) => { $('.ojos', s).innerHTML = CARA; return { s, n: $('.ni', s) }; }); let mira = null;
function miran() { for (const c of caras) { const r = c.s.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50 || !r.width) continue; const dx = mira.x - r.left - r.width / 2, dy = mira.y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(6.5, d / 14); c.n.setAttribute('transform', `translate(${(dx / d * k).toFixed(1)} ${(dy / d * k).toFixed(1)})`); } mira.pide = false; }
addEventListener('pointermove', (e) => { if (mira && mira.pide) { mira.x = e.clientX; mira.y = e.clientY; return; } mira = { x: e.clientX, y: e.clientY, pide: true }; requestAnimationFrame(miran); }, { passive: true });
if (!calma) setInterval(() => { if (document.hidden || matchMedia('(hover:hover)').matches) return; mira = { x: azar(0, innerWidth), y: azar(0, innerHeight) }; miran(); }, 1900);

/* ---------- Lo que se ve, vive; lo demás, quieto ---------- */
const tramos = $$('[data-tramo]');
const ve = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('viva', e.isIntersecting)), { rootMargin: '60px' }); tramos.forEach((t) => ve.observe(t));
const salen = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ya'); salen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
export const queSalgan = (r = document) => $$('.sale:not(.ya)', r).forEach((e) => salen.observe(e));
queSalgan();

/* ---------- Camino: tu ficha salta de casilla en casilla según bajas ---------- */
const camino = $('.camino'), casas = $$('.camino a').filter((a) => !a.classList.contains(ANTES ? 'solo-ya' : 'solo-antes')), ficha = $('.ficha'), rotulo = $('.rotulo'); let topes = [], sitios = [], aqui = -1, quita = 0;
const PAR = $$('[data-par]').map((e) => ({ e, k: +e.dataset.par, s: e.closest('[data-tramo]'), t: 0, y: 0 }));
function mide() {
  for (const p of PAR) { const r = p.e.getBoundingClientRect(); p.y = r.top + r.height / 2 + scrollY - p.t; }
  topes = casas.map((a) => { const s = $(a.getAttribute('href')); return s.getBoundingClientRect().top + scrollY; }); topes.push(document.documentElement.scrollHeight);
  const c = camino.getBoundingClientRect(); sitios = casas.map((a) => { const r = a.firstElementChild.getBoundingClientRect(); return [r.left - c.left + r.width / 2 - 3, r.top - c.top + r.height * 0.42]; });
}
const suave = (k) => k * k * (3 - 2 * k);
let pedido = false; export const repinta = () => { if (!pedido) { pedido = true; requestAnimationFrame(pinta); } };
function pinta() {
  pedido = false; const y = scrollY + innerHeight * 0.46, fin = scrollY + innerHeight > topes[topes.length - 1] - 60; let i = 0; while (i < casas.length - 1 && topes[i + 1] <= y) i++; if (fin) i = casas.length - 1;
  const k = i < casas.length - 1 ? pon(((y - topes[i]) / (topes[i + 1] - topes[i]) - 0.8) / 0.2, 0, 1) : 0, s = suave(k), a = sitios[i], b = sitios[i + 1] || a;
  const px = a[0] + (b[0] - a[0]) * s, py = a[1] + (b[1] - a[1]) * s - Math.sin(Math.PI * k) * 24; ficha.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) rotate(${(Math.sin(Math.PI * 2 * k) * 9).toFixed(1)}deg)`;
  const ya = k > 0.5 ? i + 1 : i;
  if (ya !== aqui) { const primera = aqui < 0; aqui = ya; casas.forEach((c, j) => (j === ya ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'))); if (!primera) { rotulo.textContent = $('span', casas[ya]).textContent; const an = rotulo.offsetWidth; rotulo.style.transform = `translate3d(${pon(sitios[ya][0] - an / 2, 0, camino.clientWidth - an).toFixed(0)}px,0,0)`; rotulo.classList.add('ver'); clearTimeout(quita); quita = setTimeout(() => rotulo.classList.remove('ver'), 1600); } }
  if (!calma) for (const p of PAR) if (p.s.classList.contains('viva')) { p.t = pon(p.y - scrollY - innerHeight / 2, -1400, 1400) * p.k; p.e.style.transform = `translate3d(0,${p.t.toFixed(1)}px,0)`; }
  cine();
}
addEventListener('scroll', repinta, { passive: true });
const todo = () => { mide(); repinta(); };
addEventListener('resize', todo); new ResizeObserver(todo).observe($('main'));

/* ---------- Cómo se juega: la tele y el móvil van enseñando la partida ---------- */
const tele = $('#tele'), mando = $('#mando'), pasos = $$('.paso'), movil = $('.movil'); let paso = -1; tele.classList.add('puesta'); mando.classList.add('puesta');
function cine() {
  const r0 = pasos[0].getBoundingClientRect(); if (paso >= 0 && (r0.top > innerHeight * 2 || pasos[4].getBoundingClientRect().bottom < -innerHeight)) return;
  const m = innerHeight * (innerWidth <= 860 ? 0.72 : 0.5); let k = 0; pasos.forEach((p, i) => { if (p.getBoundingClientRect().top < m) k = i; });
  if (k === paso) return; const v = paso; paso = k; pasos.forEach((p, i) => p.classList.toggle('on', i === k));
  for (const c of [tele, mando]) { const f = $$('img', c); f.forEach((g, i) => { g.classList.remove('on'); g.classList.toggle('fue', i === v); }); void f[k].offsetWidth; f[k].classList.add('on'); f[k].loading = 'eager'; if (f[k + 1]) f[k + 1].loading = 'eager'; }
  movil.classList.toggle('gira', k === 3);
}

/* ---------- Portada ---------- */
const hero = $('#inicio'), bichos = $$('.bicho');
export function brinca(b, conMoneda) {
  if (b.classList.contains('salta')) return; const im = $('.an', b), a = b.dataset.a; b.classList.add('salta'); im.src = `img/a/${a}-y.webp`;
  setTimeout(() => b.classList.remove('salta'), 640); setTimeout(() => { im.src = `img/a/${a}.webp`; }, 1050);
  if (conMoneda) { const r = b.getBoundingClientRect(); monedas(1, r.left + r.width / 2, r.top + r.height * 0.1); }
}
bichos.forEach((b) => { b.onclick = () => brinca(b, true); });
const alto = () => { bichos.forEach((b) => { new Image().src = `img/a/${b.dataset.a}-y.webp`; }); }; (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(alto);
if (!calma) setInterval(() => { if (vivo('inicio')) brinca(uno(bichos)); }, 2300);
// Los cocos de la palmera caen, rebotan en la arena y dejan monedas
$$('.cocoteo').forEach((c) => {
  c.onclick = () => {
    const r = c.getBoundingClientRect(), t = document.createElement('div'); c.classList.add('no'); setTimeout(() => c.classList.remove('no'), 5200);
    if (calma) { monedas(2); return; }
    t.className = 'coco-suelto'; t.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%"><use href="#coco"/></svg>'; t.style.width = t.style.height = `${r.width}px`; document.body.append(t);
    const s0 = scrollY; let x = r.left, y = r.top, vy = -2, vx = -azar(1, 3), a = 0, bota = 0, u = 0; const suelo = () => hero.getBoundingClientRect().bottom - hero.clientHeight * 0.13 - r.height;
    const cae = (h) => {
      const d = pon((h - (u || h - 16)) / 16.7, 0.3, 3); u = h; vy += 0.62 * d; x += vx * d; y += vy * d; a += vx * 3 * d; const yy = y - (scrollY - s0);
      if (yy > suelo() && vy > 0) { bota++; y = suelo() + (scrollY - s0); vy *= -0.5; vx *= 1.1; chispas(x + r.width / 2, suelo() + r.height, { n: 9, col: ['#ffe2a0', '#e9bd66'], v: 4.5, r: 4 }); }
      if (bota > 2) { const px = x + r.width / 2, py = suelo() + r.height / 2; chispas(px, py, { n: 16, col: ['#9c5c36', '#7d4527', '#fff'], v: 7 }); monedas(2, px, py); t.remove(); return; }
      t.style.transform = `translate3d(${x}px,${yy}px,0) rotate(${a}deg)`; requestAnimationFrame(cae);
    }; requestAnimationFrame(cae);
  };
});
// El volcán
const monte = $('.monte'); let apagado = 0;
$('.crater').onclick = () => {
  const h = Date.now(); if (h < apagado) return; apagado = h + 2600; const r = $('img', monte).getBoundingClientRect(), x = r.left + r.width * 0.5, y = r.top + r.height * 0.13;
  monte.classList.add('tiembla'); setTimeout(() => monte.classList.remove('tiembla'), 520);
  for (let i = 0; i < 9; i++) setTimeout(() => chispas(x + azar(-14, 14), y, { n: 15, col: ['#ff6a1f', '#ffd23f', '#ff3d2e', '#5b3a52'], v: 7.5, r: 7, g: 0.3, sube: 10, vida: 80, ancho: 0.8 }), i * 95);
  setTimeout(() => monedas(3, x, y), 260); bichos.forEach((b, i) => setTimeout(() => brinca(b), 250 + i * 90));
};
$$('.l.o').forEach((o) => { o.onclick = () => { o.classList.remove('salto'); void o.offsetWidth; o.style.animation = 'none'; void o.offsetWidth; o.style.animation = ''; o.classList.add('salto'); const [x, y] = centro(o); chispas(x, y, { n: 10 }); monedas(1, x, y); }; });

/* ---------- El cangrejo de la playa: si te acercas, se va ---------- */
const can = $('.cangrejo'); let cx0 = 0, corre = 0;
const huye = (premio) => { const h = Date.now(); if (premio) { const [x, y] = centro(can); monedas(1, x, y); } if (h < corre && !premio) return; corre = h + 1400; const r = can.getBoundingClientRect(), ini = r.left - cx0, a = -ini + 14, b = innerWidth - ini - r.width - 14; let n = azar(a, b); if (Math.abs(n - cx0) < 160) n = pon(cx0 + (cx0 > (a + b) / 2 ? -220 : 220), a, b); cx0 = n; can.style.transform = `translate3d(${n}px,0,0)`; };
can.onclick = () => huye(true); can.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') huye(); });

/* ---------- La fiesta de noche ---------- */
const bom = $('.bombillas'); if (bom) { let h = ''; for (let i = 0; i < 21; i++) { const x = (i + 0.5) / 21, k = (x * 4) % 1, y = Math.sin(Math.PI * k) * (x < 0.25 || x > 0.75 ? 0.5 : 0.34) + 0.24; h += `<i style="left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(0)}%;--c:${FIESTA[i % 4]};animation-delay:${-(i % 5) * 0.31}s"></i>`; } bom.innerHTML = h; }
export function cohete(x, y) { const c = uno([['#ff3d7f', '#ffb3cd'], ['#ffd23f', '#fff'], ['#3f8cff', '#bcd4ff'], ['#2fcf76', '#c9ffdf'], ['#9b5cff', '#fff']]); chispas(x, y, { n: 44, col: c, v: 9, g: 0.09, r: 5, vida: 62, sube: 1, cae: 0.955 }); }
const noche = $('#jugar'); if (!calma) setInterval(() => { if (!vivo('jugar')) return; const q = $('h2', noche).getBoundingClientRect(); if (q.top < 90 || q.top > innerHeight * 0.85) return; cohete(azar(0.06, 0.94) * innerWidth, q.top - azar(10, Math.min(150, q.top - 40))); }, 1500);
noche.addEventListener('click', (e) => { if (!e.target.closest('a,button')) cohete(e.clientX, e.clientY); });
$$('.escalon').forEach((e, i) => { e.onclick = () => { const [x, y] = centro(e), t = e.getBoundingClientRect().top - 60; chispas(x, t, { n: 24, v: 8 }); monedas(3 - i > 0 ? [2, 3, 1][i] : 1, x, t); }; });
document.addEventListener('mi-animal', (e) => { Object.assign(mio, e.detail, { suyo: true }); ficha.classList.add('cuadro'); $('.ficha img').src = mio.src; const p = $('.e1'), im = $('img', p); im.src = mio.src; im.hidden = false; $('.baila', p).hidden = true; });

/* ---------- Cada apartado grande llega cuando te acercas ---------- */
const TROZOS = { ...(ANTES ? { preregistro: ['./preregistro.js'] } : {}), juegos: ['./juegos.js', './trileros.js'], personajes: ['./personaje.js'], tablero: ['./isla.js'], aparatos: ['./aparatos.js'], jugar: ['./aparatos.js'] };
const hechos = {}, trae = (id) => Promise.all((TROZOS[id] || []).map((f) => { const k = `${f}#${id}`; if (!hechos[k]) hechos[k] = import(f).then((m) => m.monta(id)).catch((e) => { console.error(f, e); }); return hechos[k]; }));
const cerca = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { cerca.unobserve(e.target); trae(e.target.id); } }), { rootMargin: '1100px 0px' });
Object.keys(TROZOS).forEach((id) => cerca.observe(document.getElementById(id)));

/* ---------- Ir a un apartado ---------- */
// Primero se montan los de antes (si no, la página crece por el camino y te quedas corto) y al llegar se afina
let viaje = 0; for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { viaje++; }, { passive: true });
async function lleva(id, ya) {
  if (id === 'preregistro' && !ANTES) id = 'jugar';   // un enlace de antes del estreno
  const d = document.getElementById(id); if (!d) return; const m = ++viaje, y = () => d.getBoundingClientRect().top; await Promise.race([Promise.all(Object.keys(TROZOS).filter((k) => document.getElementById(k).offsetTop <= d.offsetTop).map(trae)), espera(800)]); if (m !== viaje) return;
  d.scrollIntoView({ behavior: ya || calma ? 'auto' : 'smooth', block: 'start' }); d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); let a = -1, quieto = 0; const t0 = performance.now();
  const mira = () => { if (m !== viaje || performance.now() - t0 > 4000) return; if (Math.abs(scrollY - a) < 1) { if (++quieto > 10) { if (Math.abs(y()) > 5) d.scrollIntoView({ behavior: 'auto', block: 'start' }); if (performance.now() - t0 > 1600) return; quieto = 0; } } else quieto = 0; a = scrollY; requestAnimationFrame(mira); }; requestAnimationFrame(mira);
}
document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); try { history.replaceState(null, '', a.hash); } catch (x) { /* sin historial */ } lleva(a.hash.slice(1)); });
if (location.hash.length > 1) lleva(decodeURIComponent(location.hash.slice(1)), true);
botin(); todo(); if (document.fonts) document.fonts.ready.then(todo);
