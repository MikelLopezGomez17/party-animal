// CoCo Party: la ventana de las cuentas (entrar, crear cuenta, recuperar la contraseña y mi cuenta).
import { sale } from './pack.js';
import * as Q from './cuenta.js';
import { abre as legal } from './legal.js';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  a: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.05 12.54c-.03-2.75 2.25-4.07 2.35-4.13-1.28-1.87-3.27-2.13-3.98-2.16-1.69-.17-3.3 1-4.16 1-.86 0-2.18-.97-3.59-.95-1.85.03-3.55 1.07-4.5 2.73-1.92 3.33-.49 8.26 1.38 10.96.91 1.32 2 2.8 3.43 2.75 1.37-.06 1.89-.89 3.55-.89s2.13.89 3.58.86c1.48-.03 2.42-1.35 3.32-2.68 1.05-1.53 1.48-3.02 1.5-3.1-.03-.01-2.88-1.1-2.91-4.39M14.32 4.45c.76-.92 1.27-2.2 1.13-3.47-1.09.04-2.41.73-3.2 1.65-.7.81-1.32 2.11-1.15 3.36 1.22.09 2.46-.62 3.22-1.54"/></svg>',
  g: '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  tie: SVG('<path d="M4.200 3.500h15.600L21.500 9h-19z"/><path d="M2.500 9a2.375 2.375 0 0 0 4.750 0 2.375 2.375 0 0 0 4.750 0 2.375 2.375 0 0 0 4.750 0 2.375 2.375 0 0 0 4.750 0"/><path d="M4.500 13v7.500h15V13M9.500 20.500v-5h5v5"/>'),
  mis: SVG('<rect x="4.500" y="4.500" width="15" height="17" rx="2.500"/><path d="M9 2.800h6v3.400H9z"/><path d="M7.800 11.300l1.300 1.300 2.200-2.400M7.800 16.500l1.300 1.300 2.200-2.400M14 11.600h2.300M14 16.800h2.300"/>'),
  yo: SVG('<circle cx="12" cy="8" r="4"/><path d="M4 20c1.2-4 4.2-5.5 8-5.5s6.8 1.5 8 5.5"/>'),
  ver: SVG('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  no: SVG('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>'),
};
const CSS = `
#hTop{position:absolute;z-index:1;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));display:flex;gap:9px;max-width:calc(100% - 24px)}
#bCta{gap:7px;min-width:0;max-width:min(230px,56vw)}
#hTop .hic{position:relative;flex:none;width:46px;padding:0}#hTop .hic svg{display:block;width:25px;height:25px}
#bMis[data-n]:not([data-n=""])::after{content:attr(data-n);position:absolute;right:-7px;top:-8px;padding:2px 5px;border:2px solid var(--ink);border-radius:20px;background:var(--pink);color:#fff;font:900 11px/1.1 Nunito,sans-serif}#bMis[data-n="3/3"]::after{background:var(--green)}
#bCta i{display:block;width:22px;height:22px;flex:none}#bCta span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#bCta svg,.cfv svg{display:block;width:100%;height:100%}
#bCta.si{background:var(--yellow)}
@media (max-width:620px) and (orientation:portrait){#home{padding-top:72px}}
@media (max-height:560px) and (min-aspect-ratio:1/1){html:not([data-pc]) #hTop{right:auto;left:max(12px,env(safe-area-inset-left))}}
.ctab{width:min(480px,100%);max-height:100%;overflow:auto;text-align:left;scroll-padding:70px 0 20px}
.ctab form,.ctab .cdent{display:grid;gap:13px}
.ctab .hhead{position:sticky;top:calc(var(--op)*-1);z-index:2;background:var(--paper);margin:-12px 0 -6px;padding:12px 0 6px}
@media (max-height:560px){.cdent img{width:84px!important;height:84px!important}}
@media (max-height:420px){.ctab form,.ctab .cdent{gap:8px}.ctab .hhead{margin-bottom:-4px;padding-bottom:2px}.ctab .cf input{min-height:42px;padding-block:6px}}
.ctab p{margin:0}
.ctab .seg .chip.on{background:var(--yellow);color:var(--ink)}
.cf{display:grid;gap:4px;border:0;margin:0;padding:0}
.cf label,.cf legend{font:900 12px Nunito,sans-serif;padding:0}
.cf legend{margin-bottom:4px}
.cfi{position:relative;display:flex;gap:8px}
.cf input,.cf select{width:100%;min-height:46px;font:800 16px Nunito,sans-serif;padding:8px 12px;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);user-select:text;-webkit-user-select:text;margin:0}
.cf input::placeholder{color:#8a8ba6;font-weight:700}
.cf select{appearance:none;-webkit-appearance:none;padding-right:26px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1.5 1.5 6 6l4.5-4.5' fill='none' stroke='%231d1b3a' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") right 9px center/12px no-repeat;text-overflow:ellipsis}
.cf select:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.cfi.f3 select:nth-child(1){flex:0 0 27%}.cfi.f3 select:nth-child(3){flex:0 0 31%}
.cf input.cla{padding-right:56px}
.cfv{position:absolute;right:5px;top:50%;transform:translateY(-50%);width:44px;height:44px;padding:10px;border:0;background:none}
.cf.mal input,.cf.mal select{border-color:#c4153f;background-color:#fff1f4}
.cfe{font:800 12px/1.25 Nunito,sans-serif;color:#b01238}.cfe:empty{display:none}
.cfe.ok{color:#12703a}.cfe.nt{color:#56577a}
.cfe button,.clk{border:0;background:none;padding:6px 2px;font:900 13px Nunito,sans-serif;color:#1c5fd0;text-decoration:underline;text-underline-offset:3px;min-height:36px;text-align:inherit}
.clk{justify-self:center;min-height:40px}
.clis{list-style:none;margin:2px 0 0;padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;background:#eef0fb;border-radius:12px;font:800 11.5px/1.25 Nunito,sans-serif;color:#56577a}
.clis li{display:flex;gap:6px;align-items:flex-start}.clis li::before{content:"";flex:none;width:14px;height:14px;margin-top:1px;border-radius:50%;border:2px solid #8a8ba6;background:#fff}
.clis li.si{color:#12703a}.clis li.si::before{border-color:#12703a;background:#2fcf76}
.clis li.no{color:#b01238}.clis li.no::before{border-color:#b01238;background:#ffb3c4}
.cavi{padding:10px 12px;border-radius:12px;font:800 13px/1.3 Nunito,sans-serif;background:#ffd9e1;border:3px solid #c4153f;color:#7d0a26}.cavi:empty{display:none}.cavi.ok{background:#d3f8e1;border-color:#12703a;color:#0d4f29}
.cdent{justify-items:center;text-align:center}.cdent img{width:132px;height:132px;border-radius:26px;border:3px solid var(--ink);object-fit:cover}
.cdent b.us{font:400 30px/1.1 "Lilita One",sans-serif;overflow-wrap:anywhere}.cdent .btn{width:100%}

.cap{background:#000!important;color:#fff!important}.cgo{display:flex;gap:10px}.cgo i{width:22px;height:22px;flex:none}.cgo svg{display:block;width:100%;height:100%}
.cgv{width:100%;display:grid;gap:6px}.cgv small{font:700 12px/1.3 Nunito,sans-serif;color:#56577a}.cgsi{display:flex;align-items:center;justify-content:center;gap:9px;padding:9px 12px;border-radius:12px;background:#d3f8e1;border:3px solid #12703a;color:#0d4f29;font:800 13px/1.25 Nunito,sans-serif;overflow-wrap:anywhere}.cgsi svg{width:20px;height:20px;flex:none}
.cdiv{display:flex;align-items:center;gap:10px;font:800 12px Nunito,sans-serif;color:#56577a}.cdiv::before,.cdiv::after{content:"";flex:1;border-top:2px dashed #d5d6ea}
.clegal{font:700 12px/1.4 Nunito,sans-serif;color:#56577a;text-align:center}.clegal button{border:0;background:none;padding:4px 0;font:900 12px Nunito,sans-serif;color:#1c5fd0;text-decoration:underline;text-underline-offset:3px}.cmal{color:#b01238}.cbor{text-align:left;margin:0;padding:10px 12px 10px 30px;border-radius:12px;background:#fff1f4;font:800 13px/1.45 Nunito,sans-serif;width:100%}
.cdos{display:grid;grid-template-columns:1fr 1fr;gap:10px}.cdos .btn{padding-inline:8px}
.cnum{font:400 62px/1 "Lilita One",sans-serif;background:var(--yellow);border:3px solid var(--ink);border-radius:18px;padding:10px 26px}
@media (max-width:360px){.clis{grid-template-columns:1fr}.cfi.f3{gap:5px}.cf select{padding:8px 18px 8px 8px;background-position:right 6px center;background-size:10px;font-size:16px}}
`;

/** Prepara el botón del inicio y la ventana. `g` es lo que presta el juego: { esc, sfx, toast, retrato, perfil(), nuevo(usuario), adopta(p), entra(sala) }. */
export function monta(g) {
  if (!Q.hayCuentas()) return null;
  const st = document.createElement('style'); st.textContent = (self.PAz || String)(CSS, 1); document.head.append(st);
  const bt = document.createElement('button'); bt.className = 'btn small'; bt.id = 'bCta'; bt.type = 'button';
  // Arriba a la derecha del inicio: misiones, tienda y cuenta
  const top = document.createElement('div'); top.id = 'hTop';
  top.innerHTML = `<button class="btn small hic" id="bMis" type="button" aria-label="Misiones">${IC.mis}</button><button class="btn small hic" id="bTie" type="button" aria-label="Tienda">${IC.tie}</button>`;
  top.append(bt); document.getElementById('home').append(top);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'cta'; ov.dataset.sitio = 'cuenta';
  ov.innerHTML = '<div class="wrap panel optbox ctab" role="dialog" aria-modal="true" aria-labelledby="ctat"><div class="hhead"><h2 id="ctat"></h2><button class="btn small" id="ctaX" type="button">Cerrar</button></div><div class="seg" id="ctas"><button class="chip" type="button" data-v="entrar">Entrar</button><button class="chip" type="button" data-v="crear">Crear cuenta</button></div><div id="ctaB"></div></div>';
  document.body.append(ov);
  const $ = (id) => document.getElementById(id), caja = ov.firstElementChild, box = $('ctaB');
  let vista = '', correo = '', inv = null, esperaT = 0, ocupado = false, tocado = new Set(), nLibre = 0, tLibre = 0, quiereVin = false;

  const chip = () => { const s = Q.sesion(); bt.classList.toggle('si', !!s); bt.innerHTML = `<i>${IC.yo}</i><span>${s ? (s.falta ? 'Termina tu cuenta' : g.esc(s.usuario)) : 'Mi cuenta'}</span>`; bt.setAttribute('aria-label', s ? 'Mi cuenta' : 'Entrar o crear una cuenta'); };
  Q.alCambiar(chip); chip();

  // ---------- Los campos ----------
  const campo = (id, lab, attr, tras = '') => `<div class="cf" data-c="${id}"><label for="ct-${id}">${lab}</label><div class="cfi"><input id="ct-${id}" ${attr} aria-describedby="ct-${id}-e">${tras}</div><small class="cfe" id="ct-${id}-e" aria-live="polite"></small></div>`;
  const txt = 'autocapitalize="none" autocorrect="off" spellcheck="false"';
  const ojo = (id) => `<button class="cfv" type="button" data-ojo="${id}" aria-label="Ver la contraseña" aria-pressed="false">${IC.ver}</button>`;
  const F = {
    correo: () => campo('correo', 'Correo electrónico', `type="email" name="email" inputmode="email" autocomplete="username" ${txt} value="${g.esc(correo)}" placeholder="nombre@correo.com"`),
    usuario: () => campo('usuario', 'Usuario', `type="text" name="usuario" autocomplete="off" ${txt} placeholder="${Q.LIM.usuMin} a ${Q.LIM.usuMax} letras o números"`),
    clave: (nueva) => campo('clave', 'Contraseña', `class="cla" type="password" name="password" autocomplete="${nueva ? 'new-password' : 'current-password'}" ${txt}`, ojo('clave')),
    repite: () => campo('repite', 'Repite la contraseña', `class="cla" type="password" name="password2" autocomplete="new-password" ${txt}`, ojo('repite')),
    fecha: () => {
      const y = new Date().getFullYear(), op = (v, t) => `<option value="${v}">${t}</option>`;
      return `<fieldset class="cf" data-c="fecha"><legend>Fecha de nacimiento</legend><div class="cfi f3"><select id="ct-dia" aria-label="Día" autocomplete="bday-day" aria-describedby="ct-fecha-e">${op('', 'Día')}${Array.from({ length: 31 }, (_, i) => op(i + 1, i + 1)).join('')}</select><select id="ct-mes" aria-label="Mes" autocomplete="bday-month" aria-describedby="ct-fecha-e">${op('', 'Mes')}${MESES.map((m, i) => op(i + 1, m)).join('')}</select><select id="ct-ano" aria-label="Año" autocomplete="bday-year" aria-describedby="ct-fecha-e">${op('', 'Año')}${Array.from({ length: y - 1899 }, (_, i) => op(y - i, y - i)).join('')}</select></div><small class="cfe" id="ct-fecha-e" aria-live="polite"></small></fieldset>`;
    },
  };
  F.nombre = () => campo('nombre', 'Tu nombre', `type="text" name="nombre" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="${Q.NOM_MAX}" value="${g.esc(inv?.nm || '')}" placeholder="Hasta ${Q.NOM_MAX} letras"`);
  const conApple = () => (Q.hayApple() ? `<button class="btn cgo cap" type="button" data-apple><i>${IC.a}</i><span>Continuar con Apple</span></button>` : '');
  const conGoogle = (tras) => (Q.hayGoogle() ? `<button class="btn cgo" type="button" data-google><i>${IC.g}</i><span>Continuar con Google</span></button>${conApple()}${tras}` : '');
  const val = (id) => $('ct-' + id)?.value ?? '';
  const fecha = () => [val('dia'), val('mes'), val('ano')];
  const LEGAL = `<p class="clegal">Hay que tener ${Q.LIM.edad} años o más. Al crear la cuenta aceptas las <button type="button" data-legal="cond">condiciones</button> y la <button type="button" data-legal="priv">privacidad</button>.</p>`;
  const VISTAS = {
    entrar: { t: 'Tu cuenta', c: ['correo', 'clave'], b: 'Entrar', w: 'Entrando…', tras: '<button class="clk" type="button" data-v="olvido">He olvidado la contraseña</button>' },
    crear: { t: 'Tu cuenta', c: ['correo', 'usuario', 'clave', 'repite', 'fecha'], b: 'Crear cuenta', w: 'Creando la cuenta…', antes: LEGAL },
    falta: { t: 'Te queda un paso', c: ['usuario', 'fecha'], b: 'Terminar', w: 'Guardando…', antes: LEGAL, pre: '<p class="muted">Tu correo ya está. Elige tu usuario y pon tu fecha de nacimiento.</p>', tras: '<button class="clk" type="button" data-salir>Usar otra cuenta</button>' },
    olvido: { t: 'Contraseña nueva', c: ['correo'], b: 'Enviarme el correo', w: 'Enviando…', pre: '<p class="muted">Te mandamos un correo con un enlace para poner otra.</p>', tras: '<button class="clk" type="button" data-v="entrar">Volver</button>' },
  };
  // Jugar como invitado: solo el nombre. El animal y la ropa se eligen con una cuenta.
  VISTAS.invitado = { c: ['nombre'], w: 'Un momento…' };
  const MIRA = {
    nombre: () => Q.vNombre(val('nombre')),
    correo: () => Q.vCorreo(val('correo')),
    usuario: () => Q.vUsuario(val('usuario')),
    clave: () => (vista === 'entrar' ? (val('clave') ? '' : 'Escribe tu contraseña') : Q.vClave(val('clave'), { usuario: val('usuario'), correo: val('correo') })),
    repite: () => Q.vRepite(val('clave'), val('repite')),
    fecha: () => Q.vFecha(...fecha()),
  };
  function di(id, t, cls = '') {   // mensaje bajo un campo ('' = sin mensaje); cls '' = error, 'ok' y 'nt' = informa
    const c = box.querySelector(`[data-c="${id}"]`), e = $(`ct-${id}-e`); if (!c) return;
    const mal = !!t && !cls;
    c.classList.toggle('mal', mal); e.className = 'cfe ' + cls; if (e.textContent !== t) e.textContent = t;
    c.querySelectorAll('input,select').forEach((x) => (mal ? x.setAttribute('aria-invalid', 'true') : x.removeAttribute('aria-invalid')));
  }
  const avisa = (t, ok) => { const a = $('cavi'); if (!a) return; a.className = 'cavi' + (ok ? ' ok' : ''); a.textContent = t; if (t) a.scrollIntoView({ block: 'nearest' }); };
  function revisa(id) { const m = MIRA[id](); if (m) { di(id, m); return false; } di(id, ''); if (id === 'correo') propon(); if (id === 'usuario') mirarLibre(); return true; }
  function propon() {   // «¿Querías decir…?»
    if (vista !== 'crear') return;
    const s = Q.quisoDecir(val('correo')); if (!s) return;
    di('correo', '¿Querías decir ', 'nt');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = s + '?'; b.onclick = () => { $('ct-correo').value = s; correo = s; di('correo', ''); g.sfx.tap(); };
    $('ct-correo-e').append(b);
  }
  function mirarLibre() {
    clearTimeout(tLibre); const n = ++nLibre, u = Q.limpia(val('usuario'));
    if (Q.vUsuario(u)) return;
    tLibre = setTimeout(async () => {
      const r = await Q.libre(u);
      if (n !== nLibre || !$('ct-usuario') || r === null) return;
      if (r) di('usuario', 'Está libre', 'ok'); else di('usuario', Q.TEXTOS.usuario);
    }, 450);
  }
  function lista() {
    const l = $('clis'); if (!l) return;
    const v = val('clave');
    l.innerHTML = Q.reglasClave(v, { usuario: val('usuario'), correo: val('correo') }).map(([t, ok]) => `<li class="${ok ? 'si' : v && tocado.has('clave') ? 'no' : ''}">${t}</li>`).join('');
  }

  // ---------- La ventana ----------
  function pinta(v) {
    const s = Q.sesion();
    clearTimeout(esperaT);
    if (v !== 'espera' && v !== 'invitado' && !(v === 'borra' && s && !s.falta)) v = s ? (s.falta ? 'falta' : 'dentro') : v === 'falta' || v === 'dentro' ? 'entrar' : v || 'entrar';
    vista = v; tocado = new Set(); nLibre++; clearTimeout(tLibre);
    $('ctas').hidden = !(v === 'entrar' || v === 'crear');
    $('ctas').querySelectorAll('.chip').forEach((b) => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); });
    if (v === 'invitado') {
      VISTAS.invitado.b = inv.b || 'Guardar';
      $('ctat').textContent = inv.t || 'Jugar como invitado';
      box.innerHTML = `<form novalidate><p class="muted">${inv.solo ? 'Tu animal es al azar. Con una cuenta lo eliges tú y ganas Cocotazos con las misiones.' : 'Solo pones tu nombre y te toca un animal al azar en cada sala.'}</p>${F.nombre()}<div class="cavi" id="cavi" role="alert"></div><button class="btn pink" type="submit" id="ctok">${VISTAS.invitado.b}</button>${inv.solo ? '' : `<div class="cdiv">o con una cuenta</div><p class="muted">Eliges tu animal y su ropa, y se guardan.</p>${s ? '<button class="btn" type="button" data-v="falta">Terminar mi cuenta</button>' : `${conGoogle('')}<div class="cdos"><button class="btn" type="button" data-v="entrar">Entrar</button><button class="btn" type="button" data-v="crear">Crear cuenta</button></div>`}`}</form>`;
      box.querySelector('form').onsubmit = (e) => { e.preventDefault(); envia(); };
    } else if (v === 'espera') {
      const p = Q.googlePend(); if (!p) return pinta('entrar');
      $('ctat').textContent = 'Entra con Google';
      box.innerHTML = `<div class="cdent"><p>Te hemos abierto el navegador. Entra allí con Google y vuelve aquí.</p><b class="cnum">${p.num}</b><p class="muted">En el navegador tiene que salir este mismo número.</p><div class="cavi" id="cavi" role="alert"></div><button class="btn" type="button" data-otra>Abrir el navegador otra vez</button><button class="clk" type="button" data-cancela>Cancelar</button></div>`;
      espera();
    } else if (v === 'borra') {
      $('ctat').textContent = 'Borrar mi cuenta';
      box.innerHTML = `<div class="cdent"><p>Vas a borrar para siempre la cuenta de <b>${g.esc(s.usuario)}</b>. No se puede deshacer.</p><ul class="cbor"><li>Se borran tu correo, tu usuario y tu fecha de nacimiento.</li><li>Pierdes tu animal, lo que has comprado en la tienda, tus Cocotazos y tus misiones.</li><li>Tu usuario queda libre para otra persona.</li></ul><div class="cgv" id="cbq"><p class="muted">Un momento…</p></div><div class="cavi" id="cavi" role="alert"></div><button class="btn" type="button" data-v="dentro">No, volver</button></div>`;
      comoBorra();
    } else if (v === 'dentro') {
      const gv = Q.hayGoogle() ? '<div class="cgv" id="cgv"></div>' : '';
      const p = g.perfil(), im = g.retrato(p);
      $('ctat').textContent = 'Mi cuenta';
      box.innerHTML = `<div class="cdent">${im ? `<img src="${im}" alt="" style="background:${g.esc(p.co)}">` : ''}<b class="us">${g.esc(s.usuario)}</b><p class="muted" style="overflow-wrap:anywhere">${g.esc(s.correo)}</p><p>Tu animal y su ropa se guardan con la cuenta: entra en otro móvil y saldrán igual.</p><div class="cgv" id="ccf" hidden></div>${gv}<div class="cavi" id="cavi" role="alert"></div><button class="btn" type="button" data-salir>Cerrar sesión</button><button class="clk cmal" type="button" data-v="borra">Borrar mi cuenta</button></div>`;
      if (gv) mirarGoogle();
      mirarCorreo();
    } else {
      const d = v === 'falta' && s?.goo ? { ...VISTAS.falta, tras: '<p class="muted">¿Ya tenías una cuenta con otro correo?</p><button class="clk" type="button" data-salir>Entrar con ella y vincularla con Google</button>' } : VISTAS[v];
      $('ctat').textContent = d.t;
      box.innerHTML = `<form novalidate>${v === 'entrar' || v === 'crear' ? conGoogle('<div class="cdiv">o con tu correo</div>') : ''}${d.pre || ''}${d.c.map((c) => F[c](v === 'crear') + (c === 'clave' && v === 'crear' ? '<ul class="clis" id="clis" aria-label="Lo que tiene que llevar la contraseña"></ul>' : '')).join('')}<div class="cavi" id="cavi" role="alert"></div>${d.antes || ''}<button class="btn pink" type="submit" id="ctok">${d.b}</button>${d.tras || ''}</form>`;
      // La lista va dentro del campo, debajo de la casilla
      const l = $('clis'); if (l) { box.querySelector('[data-c="clave"]').append(l); lista(); }
      box.querySelector('form').onsubmit = (e) => { e.preventDefault(); envia(); };
    }
    caja.scrollTop = 0;
  }
  // En «Mi cuenta»: si falta confirmar el correo, se dice y se puede pedir otra vez
  async function mirarCorreo(tras) {
    let si = true;
    try { si = await Q.confirmado(); } catch { return; }
    const c = $('ccf'); if (!c || vista !== 'dentro') return;
    c.hidden = si;
    if (si) { if (tras) { avisa('¡Correo confirmado! Ya puedes comprar en la tienda.', true); g.sfx.good(); } return; }
    if (tras) { avisa('Todavía no está confirmado. Toca el enlace del correo y vuelve aquí.'); g.sfx.error(); }
    c.innerHTML = '<p><b>Falta confirmar tu correo.</b> Te hemos mandado un enlace: tócalo. Hace falta para comprar en la tienda.</p><button class="btn pink" type="button" data-conf="ya">Ya lo he confirmado</button><button class="clk" type="button" data-conf="otro">Mandar el correo otra vez</button>';
  }
  async function confirma(b, q) {
    ocupado = true; b.disabled = true; avisa('');
    try { if (q === 'ya') await mirarCorreo(true); else { await Q.pideConfirmar(); avisa('Enviado. Mira también en no deseado.', true); g.sfx.good(); } } catch (e) { avisa(Q.texto(e)); g.sfx.error(); } finally { ocupado = false; b.disabled = false; }
  }
  // En «Mi cuenta»: si Google ya está vinculado se dice, y si no, está el botón
  async function mirarGoogle() {
    let m = null;
    try { m = await Q.metodos(); } catch (e) { if (e.c === 'sesion' || e.c === 'cerrada') { if (vista === 'dentro') { pinta('entrar'); avisa(Q.texto(e)); } return; } }
    const c = $('cgv'); if (!c || vista !== 'dentro') return;
    c.innerHTML = (m?.apple ? `<div class="cgsi">${IC.a}<span>Entras con Apple</span></div>` : '') + (m?.google ? `<div class="cgsi">${IC.g}<span>${m.clave ? 'Vinculada con Google' : 'Entras con Google'} · ${g.esc(m.google)}</span></div>`
      : `<button class="btn cgo" type="button" data-vincula><i>${IC.g}</i><span>Vincular con Google</span></button><small>Podrás entrar en esta misma cuenta con Google, sin escribir tu correo ni tu contraseña.</small>`);
  }
  // Para borrar hay que confirmar que es su dueño: con la contraseña o entrando otra vez con Google
  async function comoBorra() {
    let cl = true, ya = false;
    try { const m = await Q.metodos(); cl = m.clave; if (!cl) ya = await Q.reciente(); } catch (e) { if (vista !== 'borra') return; if (e.c === 'sesion' || e.c === 'cerrada') { pinta('entrar'); return avisa(Q.texto(e)); } avisa(Q.texto(e)); $('cbq').innerHTML = '<button class="btn" type="button" data-v="borra">Probar otra vez</button>'; return; }
    const c = $('cbq'); if (!c || vista !== 'borra') return;
    const si = '<button class="btn pink" type="button" id="ctok" data-borra>Borrar mi cuenta para siempre</button>';
    const ap = !cl && (await Q.metodos().catch(() => null))?.apple;
    if (ap && Q.hayApple()) c.innerHTML = `<p>Para saber que eres tú, confírmalo con Apple.</p><button class="btn cgo cap" type="button" data-aborra><i>${IC.a}</i><span>Confirmar con Apple y borrar</span></button>`;
    else if (ap && !ya) c.innerHTML = '<p>Esta cuenta entra con Apple. Bórrala desde tu iPhone o tu iPad, o cierra la sesión, toca «He olvidado la contraseña» para ponerle una y vuelve aquí.</p>';
    else c.innerHTML = cl ? `<div style="text-align:left">${F.clave(false)}</div>${si}` : ya ? si : `<p>Para saber que eres tú, entra otra vez con Google. Después podrás borrarla.</p><button class="btn cgo" type="button" data-gborra><i>${IC.g}</i><span>Entrar con Google</span></button>`;
  }
  // ---------- Apple (lo pregunta el propio iPhone, sin salir del juego) ----------
  let apR = null;
  addEventListener('paapp', (ev) => { const d = ev.detail || {}; if (d.q === 'apple' && apR) { apR(d); apR = null; } });
  const pideApple = () => new Promise((ok) => { apR?.({}); apR = ok; window.PATienda.apple(); });
  async function apple(borrar = false) {
    if (ocupado) return;
    ocupado = true; g.sfx.tap(); avisa('');
    const uid = Q.sesion()?.uid, b = box.querySelector(borrar ? '[data-aborra]' : '[data-apple]'); if (b) b.disabled = true;
    const nada = (t) => { ocupado = false; if (b) b.disabled = false; if (t) { g.sfx.error(); avisa(t); } };
    const d = await pideApple();
    if (!d.token) return nada(d.est === 'cancelada' ? '' : Q.TEXTOS.apple);
    try {
      const f = await Q.appleFin(d);
      if (!borrar) { ocupado = false; return listo(f); }
      if (Q.sesion()?.uid !== uid) { ocupado = false; pinta('dentro'); return avisa('Ese Apple es de otra cuenta. Has entrado en ella y no se ha borrado nada.'); }
      await Q.appleOlvida(d.code); ocupado = false; borra();
    } catch (e) { if (!e.c) console.error(e); if (!Q.sesion()) pinta('entrar'); nada(Q.texto(e)); }
  }
  async function borra() {
    const con = !!$('ct-clave'), cl = val('clave');
    if (con && !cl) { di('clave', 'Escribe tu contraseña'); g.sfx.error(); return $('ct-clave').focus(); }
    ocupado = true; avisa(''); const b = $('ctok') || box.querySelector('[data-aborra]'); b.disabled = true; b.textContent = 'Borrando…'; document.activeElement?.blur?.();
    try { await Q.borraCuenta(con ? cl : ''); ocupado = false; quita(); g.sfx.leave(); g.toast('Tu cuenta se ha borrado'); } catch (e) {
      ocupado = false; if (!e.c) console.error(e); g.sfx.error();
      if (!Q.sesion()) { pinta('entrar'); return avisa(Q.texto(e)); }
      b.disabled = false; b.textContent = 'Borrar mi cuenta para siempre';
      if (e.c === 'datos' && con) di('clave', 'La contraseña no es correcta'); else if (e.c === 'sesion') { pinta('borra'); } else avisa(e.c === 'config' ? 'Ahora mismo no se puede borrar. No se ha tocado nada; prueba más tarde.' : Q.texto(e));
    }
  }
  // ---------- Google ----------
  // La app de Android y el juego en la pantalla de inicio del iPhone abren Google en un navegador aparte y se quedan esperando
  const FUERA = !!window.PAApp || navigator.standalone === true;
  async function google(vin = false) {
    if (ocupado) return;
    ocupado = true; g.sfx.tap(); avisa('');
    const b = box.querySelector(vin ? '[data-vincula]' : '[data-google],[data-gborra]'); if (b) b.disabled = true;
    try {
      const p = await Q.googlePide(inv?.sala || '', vin);
      if (FUERA) { ocupado = false; pinta('espera'); }
      location.href = p.url;
    } catch (e) { ocupado = false; if (!e.c) console.error(e); g.sfx.error(); if (b) b.disabled = false; avisa(Q.texto(e)); }
  }
  async function espera() {
    clearTimeout(esperaT);
    if (vista !== 'espera') return;
    if (!Q.googlePend() && Q.entroFuera()) return location.reload();   // ha terminado en la otra ventana
    if (!Q.googlePend()) { pinta('entrar'); return avisa(Q.TEXTOS.cancelado); }
    let v = '';
    if (!document.hidden && !window.PATienda) try { v = await Q.googleMira(); } catch { /* sin conexión: se vuelve a mirar */ }
    if (vista !== 'espera') return;
    if (!v) { esperaT = setTimeout(espera, 1500); return; }
    try { listo(await Q.googleFin(v)); } catch (e) { if (!e.c) console.error(e); g.sfx.error(); pinta('entrar'); avisa(Q.texto(e)); }
  }
  // Las apps de las tiendas reciben aquí la respuesta de Google (si no es la de lo que se pidió, googleFin no la acepta)
  async function llegaGoogle(q) {
    const p = Q.googlePend(); if (!p) return;
    if (vista !== 'espera') { if (p.sala) inv = { ok: () => g.entra(p.sala) }; pinta('espera'); ov.classList.add('on'); }
    clearTimeout(esperaT);
    try { listo(await Q.googleFin(Q.vuelve() + '?' + q)); } catch (e) { if (!e.c) console.error(e); g.sfx.error(); pinta('entrar'); avisa(Q.texto(e)); }
  }
  if (window.PATienda) window.paGoogle = (q) => { llegaGoogle(String(q)); return true; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && vista === 'espera') espera(); });
  addEventListener('pageshow', (e) => { if (e.persisted && ocupado) { ocupado = false; if (vista) pinta(vista); } });   // vuelve atrás desde Google sin entrar
  const vinculada = () => { ocupado = false; quiereVin = false; pinta('dentro'); ov.classList.add('on'); avisa('¡Listo! Ya puedes entrar en esta cuenta con Google.', true); g.sfx.good(); };
  const listo = (f) => { if (f?.vin) return vinculada(); if (Q.borraVuelve() && f) { ocupado = false; pinta('borra'); ov.classList.add('on'); return; } if (f && quiereVin && !inv) { ocupado = false; if (f.perfil) g.adopta(f.perfil); quiereVin = false; g.sfx.good(); pinta('dentro'); avisa('Ya estás dentro. Ahora toca «Vincular con Google».', true); return; } if (f) { if (f.perfil) g.adopta(f.perfil); fin(`¡Hola, ${f.usuario}!`); } else { ocupado = false; pinta(); if (!ov.classList.contains('on')) ov.classList.add('on'); } };
  function abre(v) { g.sfx.open(); pinta(v); ov.classList.add('on'); caja.scrollTop = 0; }
  const quita = () => { ov.classList.remove('on'); box.innerHTML = ''; vista = ''; clearTimeout(esperaT); };
  function cierra() { g.sfx.close(); if (vista === 'espera') Q.googleDeja(); quita(); const f = inv?.no; inv = null; f?.(); }
  bt.onclick = () => { inv = null; abre(); };
  // Sin cuenta no hay ni misiones ni tienda: se abre la ventana de la cuenta y se explica por qué
  const pide = (q, texto) => () => { if (g.ventana(q)) return; inv = null; abre(); avisa(texto, true); };
  $('bMis').onclick = pide('mis', 'Con una cuenta tienes misiones cada día y cada semana, y ganas Cocotazos al hacerlas.');
  $('bTie').onclick = pide('tie', 'Con una cuenta ganas Cocotazos y los cambias en la tienda por ropa, animales, auras y bailes.');
  $('ctaX').onclick = () => { if (!ocupado) cierra(); };

  ov.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || ocupado) return;
    if (b.dataset.legal) legal(b.dataset.legal, g.sfx); else if (b.dataset.conf) confirma(b, b.dataset.conf); else if ('borra' in b.dataset) borra(); else if ('gborra' in b.dataset) { Q.borraPide(); google(); } else if ('apple' in b.dataset) apple(); else if ('aborra' in b.dataset) apple(true); else if ('google' in b.dataset) google(); else if ('vincula' in b.dataset) google(true); else if ('otra' in b.dataset) { const p = Q.googlePend(); g.sfx.tap(); if (p) location.href = p.url; else pinta('entrar'); } else if ('cancela' in b.dataset) { g.sfx.close(); Q.googleDeja(); pinta(inv ? 'invitado' : 'entrar'); } else if (b.dataset.v) { g.sfx.tap(); pinta(b.dataset.v); } else if (b.dataset.ojo) {
      const i = $('ct-' + b.dataset.ojo), ver = i.type === 'password', a = i.selectionStart;
      i.type = ver ? 'text' : 'password'; b.innerHTML = ver ? IC.no : IC.ver; b.setAttribute('aria-pressed', ver); b.setAttribute('aria-label', ver ? 'Ocultar la contraseña' : 'Ver la contraseña'); g.sfx.tap();
      if (document.activeElement === i) try { i.setSelectionRange(a, a); } catch { /* */ }
    } else if ('salir' in b.dataset) { g.sfx.leave(); sale(); const era = vista; if (Q.sesion()?.goo && era === 'falta') { ocupado = true; b.disabled = true; Q.dejaVacia().then(() => { ocupado = false; quiereVin = true; pinta('entrar'); avisa('Entra con tu cuenta de siempre y la vinculas con Google en un toque.', true); }); return; } Q.salir(); if (era === 'dentro') { cierra(); g.toast('Has cerrado la sesión'); } else pinta('entrar'); }
  });
  const deQuien = (e) => e.target.closest('[data-c]')?.dataset.c;
  box.addEventListener('input', (e) => {
    const c = deQuien(e); if (!c) return;
    avisa('');
    if (c === 'correo') correo = Q.limpiaCorreo(val('correo'));
    if (c === 'fecha') {   // los días que tenga ese mes: ni 31 de abril ni 29 de febrero si no toca
      const n = Q.diasDe(Number(val('mes')), Number(val('ano'))), d = $('ct-dia'), v = Number(d.value);
      while (d.options.length - 1 > n) d.lastElementChild.remove();
      for (let i = d.options.length; i <= n; i++) d.add(new Option(i, i));
      if (v > n) d.value = '';
      if (tocado.has('fecha') || fecha().every(Boolean)) { tocado.add('fecha'); revisa('fecha'); }
      return;
    }
    if (tocado.has(c)) revisa(c); else if (c === 'usuario') { di(c, ''); mirarLibre(); } else if (c === 'correo') di(c, '');
    lista();
    if (c === 'clave' && tocado.has('repite')) revisa('repite');
    if ((c === 'correo' || c === 'usuario') && tocado.has('clave') && vista === 'crear') revisa('clave');
  });
  box.addEventListener('focusout', (e) => {
    const c = deQuien(e); if (!c || c === 'fecha' || e.target.tagName !== 'INPUT' || ocupado) return;
    if (c === 'correo' || c === 'usuario' || c === 'nombre') { const l = c === 'correo' ? Q.limpiaCorreo(e.target.value) : Q.limpia(e.target.value); if (l !== e.target.value) e.target.value = l; }
    if (!e.target.value) return;   // aún no ha escrito nada: no se le riñe
    tocado.add(c); revisa(c); if (c === 'clave') lista();
  });
  box.addEventListener('keydown', (e) => {   // «Intro» pasa al siguiente campo vacío; en el último, envía
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    const l = [...box.querySelectorAll('input,select')], s = l.slice(l.indexOf(e.target) + 1).find((x) => !x.value);
    if (s) { e.preventDefault(); s.focus(); }
  });
  // Con el teclado del móvil abierto, el campo que se está escribiendo se queda a la vista
  const encaja = () => { const v = window.visualViewport; if (!v) return; ov.style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + 'px'; };
  window.visualViewport?.addEventListener('resize', encaja); window.visualViewport?.addEventListener('scroll', encaja);
  box.addEventListener('focusin', (e) => { if (e.target.tagName === 'INPUT') setTimeout(() => { if (document.activeElement === e.target) e.target.closest('.cf').scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 280); });

  async function envia() {
    if (ocupado) return;
    const d = VISTAS[vista], v = vista;
    d.c.forEach((c) => tocado.add(c)); avisa('');
    const mal = d.c.filter((c) => !revisa(c)); lista();
    if (mal.length) { g.sfx.error(); (box.querySelector(`[data-c="${mal[0]}"] input, [data-c="${mal[0]}"] select`)).focus(); return; }
    if (v === 'invitado') { const f = inv.ok, nm = Q.limpia(val('nombre')); g.sfx.good(); quita(); inv = null; f?.(nm); return; }
    ocupado = true; nLibre++; clearTimeout(tLibre);
    const b = $('ctok'); b.disabled = true; b.textContent = d.w; document.activeElement?.blur?.();
    const mail = Q.limpiaCorreo(val('correo'));
    try {
      if (v === 'entrar') {
        listo(await Q.entrar(mail, val('clave')));
      } else if (v === 'olvido') {
        await Q.olvido(mail);
        avisa(`Si ${mail} tiene cuenta, en unos minutos te llega el correo. Mira también en no deseado.`, true); g.sfx.good();
      } else {
        const usuario = Q.limpia(val('usuario')), perfil = g.nuevo(usuario);
        const datos = { usuario, nacimiento: Q.fechaIso(...fecha()), perfil };
        const f = await (v === 'crear' ? Q.crear({ correo: mail, clave: val('clave'), ...datos }) : Q.completa(datos));
        if (f.perfil) g.adopta(f.perfil);
        fin(`¡Cuenta creada! Hola, ${f.usuario}.${v === 'crear' ? ' Te hemos mandado un correo para confirmarla.' : ''}`);
      }
    } catch (e) {
      ocupado = false;
      if (!e.c) console.error(e);
      g.sfx.error();
      // La cuenta ya existe pero le falta la ficha: se sigue desde ahí, sin repetir el correo ni la contraseña
      if (v === 'crear' && Q.sesion()?.falta) { const u = val('usuario'), f = fecha(); pinta(); $('ct-usuario').value = u; ['dia', 'mes', 'ano'].forEach((k, i) => { $('ct-' + k).value = f[i]; }); }
      if (e.c === 'sesion') pinta('entrar');
      const en = { existe: 'correo', correo: 'correo', usuario: 'usuario', clave: 'clave' }[e.c];
      if (en && $('ct-' + en)) {
        di(en, Q.texto(e)); box.querySelector(`[data-c="${en}"]`).scrollIntoView({ block: 'center' });
        if (e.c === 'existe') { const x = document.createElement('button'); x.type = 'button'; x.textContent = 'Entrar con él'; x.onclick = () => { correo = mail; pinta('entrar'); $('ct-clave').focus(); }; $('ct-correo-e').append(' ', x); }
      } else avisa(Q.texto(e));
    } finally {
      ocupado = false;
      const x = $('ctok'); if (x) { x.disabled = false; x.textContent = VISTAS[vista].b; }
    }
  }
  // Ya está dentro. Si estaba entrando en una partida, sigue por donde iba
  function fin(t) { ocupado = false; g.sfx.good(); quita(); g.toast(t); const f = inv?.ok; inv = null; f?.(null); }

  // Al abrir el juego se comprueba la sesión y se trae el animal por si se cambió en otro móvil
  let nPerf = 0, vez = 0;   // nPerf: cambios hechos aquí; si llega lo de la cuenta después de cambiar algo, vale lo de aquí
  const repasa = () => { if (!Q.sesion()) return; const n = nPerf; vez = Date.now(); Q.repasa(g.perfil()).then((p) => { if (p && n === nPerf) g.adopta(p); }, (e) => { if (e.c === 'sesion' || e.c === 'cerrada') g.toast(Q.texto(e)); }); };
  const de = Q.deVuelta(), pend = Q.googlePend();
  if (de?.vin) vinculada();   // Google ya está vinculado a su cuenta
  else if (de && Q.borraVuelve()) { pinta('borra'); ov.classList.add('on'); }   // ha vuelto de Google para borrar la cuenta
  else if (de) {   // acaba de volver de Google
    if (de.sala) inv = { ok: () => g.entra(de.sala) };
    const s = Q.sesion();
    if (s?.falta) Q.repasa(g.perfil()).then((p) => { if (Q.sesion()?.falta) return listo(null); if (p) g.adopta(p); fin(`¡Hola, ${Q.sesion().usuario}!`); }, () => listo(null));
    else if (s) Q.repasa(g.perfil()).catch(() => null).then((p) => { if (p) g.adopta(p); fin(`¡Hola, ${s.usuario}!`); });
  } else if (window.PATienda && /[?&]state=/.test(location.search)) {   // Android había cerrado la app mientras tanto
    const q = location.search.slice(1); history.replaceState(null, '', location.pathname); llegaGoogle(q);
  } else {
    repasa();
    if (pend && FUERA) { if (pend.sala) inv = { ok: () => g.entra(pend.sala) }; pinta('espera'); ov.classList.add('on'); }   // la app se cerró mientras se entraba en el navegador
  }
  addEventListener('online', repasa);
  /** Pregunta quién va a jugar. o = { t: título, b: texto del botón, nm: nombre, solo: sin cuentas, sala, ok(nombre | null si ha entrado con su cuenta), no() }. */
  const invitado = (o) => { inv = o; abre('invitado'); };
  return { abre, invitado, perfil: (p) => { nPerf++; return Q.guardaPerfil(p).catch(() => {}); },
    /** Al volver al inicio: por si se ha cambiado el animal con el otro aparato. */
    repasa: () => { if (Date.now() - vez > 8e3 && navigator.onLine !== false) repasa(); } };
}
