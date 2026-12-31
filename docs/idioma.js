/* Los idiomas de CoCo Party: español, inglés, italiano, francés y portugués.
   El juego está escrito en español. Este archivo se carga antes que nada y, si el idioma elegido es otro, cambia cada texto justo antes de que se vea:
   los de la página (también lo que llega de otros aparatos, así que cada uno lee en su idioma aunque jueguen juntos) y los carteles pintados en 3D.
   Las frases están en idiomas/xx.js: { 'texto en español': 'traducción' }. En las frases, {0}, {1}… son huecos (números, nombres) y
   {0#moneda|monedas} pone una palabra u otra según el número. 'Entrar@cuenta' vale solo dentro de un elemento con data-sitio="cuenta". Al cambiar o añadir textos: node herramientas/idiomas.mjs dice cuáles faltan. */
(function () {
  const LS = ['es', 'en', 'it', 'fr', 'pt'], LOC = { es: 'es-ES', en: 'en-GB', it: 'it-IT', fr: 'fr-FR', pt: 'pt-BR' }, Y = { en: 'and', it: 'e', fr: 'et', pt: 'e' };
  const elegido = () => { try { const x = JSON.parse(localStorage.getItem('pa.lang')); return LS.includes(x) ? x : null; } catch (e) { return null; } };
  function primero() {   // el que se haya elegido; si no, el del aparato; y si no es ninguno de los cinco, inglés
    const q = /[?&]lang=(\w\w)\b/.exec(location.search); if (q && LS.includes(q[1])) return q[1];
    const e = elegido(); if (e) return e;
    for (const l of navigator.languages || [navigator.language || '']) { const c = String(l).slice(0, 2).toLowerCase(); if (LS.includes(c)) return c; if (['ca', 'gl', 'eu', 'an'].includes(c) || /^ast/i.test(l)) return 'es'; }
    return 'en';
  }
  let SITIO = new Set(), lang = primero(), D = null, MAY = null, PRE, SUF, GEN, quien = () => [], nombres = [];
  const cache = new Map(), ORIG = new WeakMap(), FALTAN = /[?&]faltan\b/.test(location.search) ? new Set() : null;
  const norm = (s) => s.replace(/[\s\u00a0]+/g, ' ').trim(), HAY = /[A-Za-z\u00c0-\u024f¡]|\d[.,ºª]\d?/, LETRA = /[A-Za-z\u00c0-\u024f]/, FRASES = /[.!?…:] +[A-Z\u00c0-\u00de¡¿]/;

  // ---------- Las frases ----------
  function monta(dic) {
    D = new Map(); MAY = new Map(); PRE = new Map(); SUF = new Map(); GEN = []; SITIO = new Set(); cache.clear();
    const mete = (M, k, x) => { if (!M.has(k)) M.set(k, []); M.get(k).push(x); };
    for (const k of Object.keys(dic)) {
      if (!/\{\d\}/.test(k)) { D.set(k, dic[k]); if (/@\w+$/.test(k)) SITIO.add(k.replace(/@\w+$/, '')); if (!MAY.has(k.toLowerCase())) MAY.set(k.toLowerCase(), dic[k]); continue; }
      const p = k.split(/\{\d\}/), a = p[0], z = p[p.length - 1], x = { k, t: dic[k], n: k.replace(/\{\d\}/g, '').replace(/[^A-Za-z\u00c0-\u024f]/g, '').length, re: null };
      if (a.length > 1) mete(PRE, a.slice(0, 2), x); else if (z.length > 1) mete(SUF, z.slice(-2), x); else GEN.push(x);
    }
    const ord = (l) => l.sort((q, w) => w.n - q.n || w.k.length - q.k.length); PRE.forEach(ord); SUF.forEach(ord); ord(GEN);
  }
  // «{0} gana {1}» → la expresión que la reconoce, con los huecos en su orden
  function regla(x) {
    const ord = []; x.re = new RegExp('^' + x.k.split(/(\{\d\})/).map((p) => { const m = /^\{(\d)\}$/.exec(p); if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const i = ord.indexOf(m[1]); if (i >= 0) return '\\' + (i + 1); ord.push(m[1]); return '([\\s\\S]*?)'; }).join('') + '$'); x.ord = ord; const d = /\{(\d)\} \{(\d)\}/.exec(x.k); x.dos = d ? ord.indexOf(d[1]) : -1;
  }
  const puesto = (s) => (/\d\.?[ºª]/.test(s) && (lang === 'en' || lang === 'fr') ? s.replace(/(\d+)\.?[ºª]/g, (m, n) => n + (lang === 'fr' ? (n === '1' ? 'er' : 'e') : n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')) : s);   // 1º → 1st, 1er
  const num = (s) => puesto(cifra(s)), cifra = (s) => lang === 'en' ? s.replace(/\d+(?:[.,]\d+)+/g, (m) => /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(m) ? m.replace(/[.,]/g, (c) => (c === '.' ? ',' : '.')) : m.replace(',', '.')) : lang === 'fr' ? s.replace(/\b\d{1,3}(?:\.\d{3})+\b/g, (m) => m.replace(/\./g, '\u202f')) : s;
  function exacto(k) {
    let r = D.get(k); if (r != null) return r; if (!LETRA.test(k)) return null;
    if (k.length > 1 && k === k.toUpperCase()) { r = MAY.get(k.toLowerCase()); if (r != null) return r.toUpperCase(); }
    const a = k[0], b = a === a.toUpperCase() ? a.toLowerCase() : a.toUpperCase(); if (a !== b) { r = D.get(b + k.slice(1)); if (r != null) return (a === a.toUpperCase() ? r[0].toUpperCase() : r[0].toLowerCase()) + r.slice(1); }
    return null;
  }
  const esNum = (c) => /^[-+−]?[\d.,:/ ]*[%s]?$/.test(c) || /^\d+\.?[ºª]$/.test(c) || !LETRA.test(c);
  function plantilla(k, h) {
    for (const l of [PRE.get(k.slice(0, 2)), SUF.get(k.slice(-2)), GEN]) if (l) for (const x of l) {
      if (!x.re) regla(x); const m = x.re.exec(k); if (!m) continue; const v = {};
      const c = x.ord.map((i, j) => (v[i] = m[j + 1]));
      if (c.some((q) => FRASES.test(q))) continue;   // un hueco no se come dos frases
      if (x.dos >= 0) { const j = x.dos, q = c[j] + ' ' + c[j + 1], w = nombres.find((n) => q.endsWith(' ' + n)); if (w) { v[x.ord[j]] = c[j] = q.slice(0, -w.length - 1); v[x.ord[j + 1]] = c[j + 1] = w; } }   // «{0} {1}» seguidos: el segundo es el nombre
      if (x.n < 10 && !c.every((q) => esNum(q) || nombres.includes(q) || lista(q) != null || suma(q) || exacto(q) != null || (h < 3 && x.n > 1 && plantilla(q, h + 1) != null))) continue;   // «{0} de {1}» solo si se entiende lo de dentro
      for (const i in v) v[i] = LETRA.test(v[i]) && !nombres.includes(v[i]) ? (h < 4 ? busca(v[i], h + 1) : v[i]) : num(v[i]);
      return x.t.replace(/\{(\d)(?:#([^|{}]*)\|([^{}]*))?\}/g, (q, i, uno, mas) => { if (uno == null) return v[i]; const n = parseFloat(String(c[x.ord.indexOf(i)]).replace(/\./g, '').replace(',', '.')); return n === 1 || (lang === 'fr' && n === 0) ? uno : mas; });
    }
    return null;
  }
  const suma = (k) => k.split(' · ').every((q) => { const m = /^(.+) [+\-−]\d+$/.exec(q); return !!m && nombres.includes(m[1]); });   // «Ana +10 · Leo +6»
  const lista = (k) => (k.includes(' y ') || k.includes(', ')) && k.split(/, | y /).every((q) => nombres.includes(q)) ? k.replace(/ y /g, ` ${Y[lang]} `) : null;
  const SEP = [' · ', ' | ', ' — ', ': ', ', ', ' y ', ' + ', ' / '];
  const cuantos = (k) => { const q = /^([+\-−]?\d[\d.,]*) (.+)$/.exec(k), r = q && exacto(q[2]); return r != null ? num(q[1]) + ' ' + r : null; };
  function trozos(k, h) {   // frases montadas con pedazos: se traduce cada pedazo
    if (h > 5) return null;
{ const r = lista(k); if (r != null) return r; }   // «Ana, Leo y Eva»
    { const r = cuantos(k); if (r != null) return r; }   // «12 golpes»
    { const q = /^(.+?) ([+\-−]\d[\d.,]*)$/.exec(k), r = q && (exacto(q[1]) || plantilla(q[1], h + 1)); if (r != null) return r + ' ' + num(q[2]); }   // «¡Tiburón! −8»
    for (const n of nombres) if (k.endsWith(' ' + n)) { const r = exacto(k.slice(0, -n.length - 1)); if (r != null) return r + ' ' + n; }   // «Un tiburón muerde Ana»
    let m = /^(.+?)([.:;,!…]+)$/.exec(k); if (m) { const r = exacto(m[1]) || plantilla(m[1], h + 1); if (r != null) return r + (lang === 'fr' && /[:;!]/.test(m[2][0]) ? '\u00a0' : '') + m[2]; }
    m = /^([^A-Za-z\u00c0-\u024f¡¿\d]+)(.+)$/.exec(k); if (m) { const r = exacto(m[2]) || plantilla(m[2], h + 1); if (r != null) return m[1] + r; }
    m = k.replace(/([.!?…]»?) +(?=[A-Z\u00c0-\u00de¡¿«])/g, '$1\n').split('\n'); if (m.length > 1) return m.map((p) => busca(p, h + 1)).join(' ');   // frase a frase
    for (const s of SEP) if (k.includes(s)) { const p = k.split(s), l = p.map((q) => ({ q, r: nombres.includes(q) || !LETRA.test(q) ? null : exacto(q) || plantilla(q, h + 1) || cuantos(q) })); if (l.some((o) => o.r != null)) return l.map((o) => (o.r != null ? o.r : LETRA.test(o.q) && !nombres.includes(o.q) ? busca(o.q, h + 1) : num(o.q))).join(s === ' y ' ? ` ${Y[lang]} ` : lang === 'fr' && s === ': ' ? '\u00a0: ' : s); }
    return null;
  }
  function busca(k, h) {
    if (k[0] === '¡' && !LETRA.test(k)) return num(k.slice(1)).replace(/!$/, lang === 'fr' ? '\u00a0!' : '!');   // «¡15!»: el ¡ solo es del español
    if (nombres.includes(k)) return k; let r = exacto(k); if (r == null) r = plantilla(k, h); if (r == null) r = trozos(k, h);
    if (r == null) { if (FALTAN && LETRA.test(k) && !/^[+\d.,/ ]+(s|m|ms|min|MB|K)$/.test(k) && !/^©|@/.test(k) && !/^(.|CoCo|Party|CoCo Party|VS|Firebase|GitHub|Three\.js|Nunito|Bot ?\d|K\.O\.|MVP|XP|OK|[xX]\d+!?|≈ .{1,8})$/.test(k)) FALTAN.add(k); return num(k); } return r;
  }
  /** Un texto en español, en el idioma elegido. */
  function tr(s) {
    if (!D || typeof s !== 'string' || !HAY.test(s)) return s; const c = cache.get(s); if (c !== undefined && !nombres.includes(s)) return c;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), k = norm(m[2]); mira(); if (nombres.includes(k)) return s; const r = busca(k, 0), o = r === k ? s : m[1] + r + m[3]; if (cache.size > 6000) cache.clear(); cache.set(s, o); return o;
  }

  // ---------- La página ----------
  const FUERA = { STYLE: 1, SCRIPT: 1, TEXTAREA: 1 }, AT = ['aria-label', 'placeholder', 'title', 'alt'], ASEL = AT.map((a) => `[${a}]`).join();
  function texto(n) {
    const v = n.data; if (!HAY.test(v)) return; const p = n.parentNode; if (p && (FUERA[p.nodeName] || (p.getAttribute && p.getAttribute('translate') === 'no'))) return;
    const o = ORIG.get(n); if (o && o.out === v) return; let r = tr(v); if (SITIO.size && SITIO.has(norm(v))) { const c = p && p.closest && p.closest('[data-sitio]'), x = c && D.get(norm(v) + '@' + c.dataset.sitio); if (x) r = x; } if (r !== v) { ORIG.set(n, { es: v, out: r }); n.data = r; } else if (o) ORIG.delete(n);
  }
  function atributo(e, a) {
    const v = e.getAttribute(a); if (!v || !HAY.test(v) || e.getAttribute('translate') === 'no') return; let o = ORIG.get(e); if (o && o[a] && o[a].out === v) return;
    const r = tr(v); if (r !== v) { if (!o) ORIG.set(e, o = {}); o[a] = { es: v, out: r }; e.setAttribute(a, r); }
  }
  const atributos = (e) => { for (const a of AT) if (e.hasAttribute(a)) atributo(e, a); };
  function nodo(n) {
    if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1 && n.nodeType !== 9 && n.nodeType !== 11) return; if (FUERA[n.nodeName]) return;
    const w = document.createTreeWalker(n, 4); let t; while ((t = w.nextNode())) texto(t);
    if (n.nodeType === 1) atributos(n); n.querySelectorAll(ASEL).forEach(atributos);
  }
  const mira = () => { try { nombres = quien().filter(Boolean); } catch (e) { /* aún no hay nombres */ } };
  const obs = new MutationObserver((l) => {
    mira(); for (const m of l) { if (m.type === 'childList') m.addedNodes.forEach(nodo); else if (m.type === 'characterData') texto(m.target); else atributo(m.target, m.attributeName); }
    obs.takeRecords();   // lo que se acaba de cambiar aquí no hay que volver a mirarlo
  });
  let listo = false;
  function pon(l, dic) {   // llega el diccionario de un idioma (lo llama idiomas/xx.js)
    if (l !== lang) return; monta(dic); if (!listo) parchea(); listo = true;
    obs.observe(document, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: AT }); mira(); nodo(document); obs.takeRecords();
  }
  function parchea() {
    // El juego compara a veces lo que hay escrito con lo que quiere escribir: tiene que leer el español
    const d = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
    Object.defineProperty(Node.prototype, 'textContent', { ...d, get() { const c = this.firstChild; if (c && c.nodeType === 3 && !c.nextSibling) { const o = ORIG.get(c); if (o && o.out === c.data) return o.es; } return d.get.call(this); } });
    // Los carteles pintados en 3D
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) if (C) for (const f of ['fillText', 'strokeText', 'measureText']) { const v = C.prototype[f]; C.prototype[f] = function (t, ...a) { return v.call(this, tr(typeof t === 'string' ? t : String(t)), ...a); }; }
  }
  function espanol() {   // vuelve a dejar lo escrito como estaba
    obs.disconnect(); const w = document.createTreeWalker(document, 4); let t; while ((t = w.nextNode())) { const o = ORIG.get(t); if (o && o.out === t.data) t.data = o.es; ORIG.delete(t); }
    document.querySelectorAll(ASEL).forEach((e) => { const o = ORIG.get(e); if (!o) return; for (const a of AT) if (o[a] && o[a].out === e.getAttribute(a)) e.setAttribute(a, o[a].es); ORIG.delete(e); }); D = null; cache.clear();
  }
  const ruta = (l) => './idiomas/' + l + '.js';
  function cambia(l) {
    if (!LS.includes(l) || l === lang) return; try { localStorage.setItem('pa.lang', JSON.stringify(l)); } catch (e) { /* sin memoria */ }
    if (lang !== 'es') espanol(); lang = l; document.documentElement.lang = l; if (l !== 'es') { const s = document.createElement('script'); s.src = ruta(l); document.head.append(s); }
    dispatchEvent(new CustomEvent('cc-idioma', { detail: l }));
  }
  document.documentElement.lang = lang;
  window.CCi = { LS, NM: { es: 'Español', en: 'English', it: 'Italiano', fr: 'Français', pt: 'Português' }, get lang() { return lang; }, get loc() { return LOC[lang]; }, tr, pon, cambia, suf: (n) => puesto(n + 'º').slice(String(n).length), set quien(f) { quien = f; mira(); }, faltan: FALTAN };
  if (lang !== 'es') document.write('<script src="' + ruta(lang) + '"><\/script>');   // se espera a tenerlo: así no se ve nada en español primero
})();
