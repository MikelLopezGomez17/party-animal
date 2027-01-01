// El preregistro: guarda el correo en la base de datos del juego (preregistro/<número anónimo>) para avisar el día del estreno.
// Cada aparato solo puede leer, cambiar y borrar lo suyo: lo deciden las reglas (herramientas/reglas-firebase.json). La lista se saca con herramientas/preregistro.mjs.
import { $, $$, calma, centro, chispas, cohete, espera, monedas, uno } from './web.js';
// Las mismas direcciones y la misma clave que en net.js. El número anónimo es otro, aparte del de las salas: el de las salas nunca se une a un correo.
const KEY = 'AIzaSyD-o4eC2pL2-cS54Vkp1ozFBaLZgHfUKLQ', CUENTAS = 'https://identitytoolkit.googleapis.com/v1/accounts:', PASE = 'https://securetoken.googleapis.com/v1/token', BD = 'https://party-animal-23df5-default-rtdb.europe-west1.firebasedatabase.app/preregistro/';
const CORREO = /^[^\s@<>"(),:;\\[\]]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/i, G = 'web.pre';
const lee = () => { try { return JSON.parse(localStorage.getItem(G)) || {}; } catch (e) { return {}; } };
let yo = lee(), pase = null;
const guarda = (o) => { yo = o; try { if (o.r) localStorage.setItem(G, JSON.stringify(o)); else localStorage.removeItem(G); } catch (e) { /* sin guardado: queda apuntado igual */ } };

async function pide(url, m, cuerpo, tipo = 'application/json') {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000); let r;
  try { r = await fetch(url, { method: m, body: cuerpo, headers: cuerpo ? { 'Content-Type': tipo } : {}, signal: ac.signal, cache: 'no-store', referrerPolicy: 'strict-origin-when-cross-origin' }); } catch (e) { throw new Error('red'); } finally { clearTimeout(t); }
  const j = await r.json().catch(() => null); if (!r.ok) { const e = new Error(r.status === 429 || r.status >= 500 ? 'red' : 'no'); e.que = j; throw e; } return j;
}
async function identidad() {
  if (pase) return pase;
  if (yo.r) try { const j = await pide(`${PASE}?key=${KEY}`, 'POST', new URLSearchParams({ grant_type: 'refresh_token', refresh_token: yo.r }).toString(), 'application/x-www-form-urlencoded'); guarda({ ...yo, u: j.user_id, r: j.refresh_token }); return (pase = j.id_token); } catch (e) { if (e.message === 'red') throw e; }
  const j = await pide(`${CUENTAS}signUp?key=${KEY}`, 'POST', '{"returnSecureToken":true}'); guarda({ u: j.localId, r: j.refreshToken }); return (pase = j.idToken);
}
async function borra() {
  const t = await identidad(); await pide(`${BD}${yo.u}.json?auth=${t}`, 'DELETE');
  await pide(`${CUENTAS}delete?key=${KEY}`, 'POST', JSON.stringify({ idToken: t })).catch(() => {}); pase = null; guarda({});
}

export function monta() {
  const f = $('#apunta'), bil = $('#billete'), hecho = $('#hecho'), av = $('#apunta-aviso'), av2 = $('#hecho-aviso'), barco = $('#barco'), pjs = $$('.pj', barco), i = f.correo, casilla = f.si.closest('label');
  const ua = navigator.userAgent, en = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : /Android/.test(ua) ? 'android' : 'web'; f.en.value = en;
  const salta = (p) => { if (calma || p.classList.contains('salta')) return; p.classList.add('salta'); setTimeout(() => p.classList.remove('salta'), 640); };
  pjs.forEach((p) => { p.onclick = () => { salta(p); const r = p.getBoundingClientRect(); monedas(1, r.left + r.width / 2, r.top + r.height * 0.2); }; });
  if (!calma) setInterval(() => { if (!document.hidden && $('#preregistro').classList.contains('viva')) salta(uno(pjs)); }, 2600);
  const ensena = (si) => {
    bil.classList.toggle('listo', si); f.hidden = si; hecho.hidden = !si; if (!si) return;
    $('#hecho-t').textContent = `Te escribiremos a ${yo.c} el día que salga.`; av2.textContent = '';
  };
  const di = (t, campo) => { av.textContent = t; i.toggleAttribute('aria-invalid', false); if (campo === i) i.setAttribute('aria-invalid', 'true'); casilla.classList.toggle('falta', campo === f.si); if (campo) campo.focus(); };
  f.onsubmit = async (e) => {
    e.preventDefault(); if (f.getAttribute('aria-busy') === 'true') return; const correo = i.value.trim().toLowerCase(); i.value = correo;
    if (!CORREO.test(correo)) return di('Ese correo no está bien escrito. Míralo otra vez.', i);
    if (!f.si.checked) return di('Falta marcar la primera casilla: sin ella no podemos escribirte.', f.si);
    di(''); f.setAttribute('aria-busy', 'true');
    try {
      const d = { correo, en: f.en.value, idioma: window.CCi ? CCi.lang : 'es', prueba: f.prueba.checked, t: { '.sv': 'timestamp' } }, t = await identidad();
      await pide(`${BD}${yo.u}.json?auth=${t}&print=silent`, 'PUT', JSON.stringify(d)); guarda({ ...yo, c: correo }); ensena(true); bil.classList.add('recien'); hecho.focus({ preventScroll: true });
      await espera(calma ? 0 : 360); const [x, y] = centro($('.sello', bil)); chispas(x, y, { n: 30, v: 9 }); monedas(5, x, y); pjs.forEach((p, k) => setTimeout(() => salta(p), 120 * k)); if (!calma) for (let k = 0; k < 4; k++) { await espera(260); const [bx, by] = centro(barco); cohete(bx + (k - 1.5) * 110, Math.max(90, by - 170 - (k % 2) * 60)); }
    } catch (x) { if (x.que) console.warn('Preregistro:', x.que); di(x.message === 'red' ? 'No hay conexión con la lista. Prueba otra vez en un momento.' : 'No se ha podido guardar. Prueba más tarde o escríbenos a cocopartygame@gmail.com.'); } finally { f.removeAttribute('aria-busy'); }
  };
  i.oninput = () => { if (av.textContent) di(''); }; f.si.onchange = () => { if (av.textContent) di(''); };
  $('#comparte').onclick = async () => {
    const url = new URL('../', location.href).href, t = window.CCi ? CCi.tr('CoCo Party sale a mediados de enero. Apúntate y jugamos.') : 'CoCo Party sale a mediados de enero. Apúntate y jugamos.';
    try { if (navigator.share) await navigator.share({ title: 'CoCo Party', text: t, url }); else { await navigator.clipboard.writeText(`${t} ${url}`); av2.textContent = 'Enlace copiado: pégalo en el grupo.'; } } catch (e) { if (e.name !== 'AbortError') av2.textContent = url; }
  };
  $('#quita').onclick = async () => { const b = $('#quita'); b.disabled = true; av2.textContent = ''; try { await borra(); bil.classList.remove('recien'); ensena(false); di('Hecho: ya no estás en la lista.'); f.si.checked = false; i.value = ''; } catch (x) { av2.textContent = 'No se ha podido quitar. Prueba otra vez en un momento.'; } finally { b.disabled = false; } };
  if (yo.c) ensena(true);
}
