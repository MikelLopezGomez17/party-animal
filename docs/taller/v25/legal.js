// CoCo Party: privacidad, condiciones y licencias. Lo enseñan las Opciones, la ventana de las cuentas y privacidad.html.
import { SERVIDOR } from './sitio.js';   // sin servidor no hay ni compras ni anuncios
// El correo de contacto del juego. Si se deja vacío, se dice que el juego está en pruebas.
export const CONTACTO = 'cocopartygame@gmail.com';
export const FECHA = '27 de diciembre de 2026';
const escribe = () => (CONTACTO ? `escribe a <a href="mailto:${CONTACTO}">${CONTACTO}</a>` : 'habla con el creador del juego');
const S = (t, ...p) => `<h3>${t}</h3>${p.map((x) => (Array.isArray(x) ? `<ul>${x.map((y) => `<li>${y}</li>`).join('')}</ul>` : `<p>${x}</p>`)).join('')}`;
const fuera = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`;

export const TEXTOS = {
  priv: () => [
    SERVIDOR ? S('En pocas palabras', ['Puedes jugar sin cuenta y sin dar ningún dato tuyo.', 'Si creas una cuenta, guardamos lo mínimo para que funcione.', 'No vendemos tus datos. Las apps gratis llevan algún anuncio entre partidas y, en las largas, entre rondas; con el pack, ninguno.', 'Puedes borrar tu cuenta cuando quieras desde «Mi cuenta».'])
      : S('En pocas palabras', ['Puedes jugar sin cuenta y sin dar ningún dato tuyo.', 'Si creas una cuenta, guardamos lo mínimo para que funcione.', 'No hay anuncios, no te seguimos y no vendemos ni cedemos tus datos.', 'Puedes borrar tu cuenta cuando quieras desde «Mi cuenta».']),
    S('Quién es el responsable', CONTACTO ? `El creador de CoCo Party. Para cualquier duda, ${escribe()}.` : 'El creador de CoCo Party. Ahora mismo es una versión de pruebas entre amigos: antes de abrirla al público, aquí habrá un correo para escribirle.'),
    S('Qué guardamos si creas una cuenta', ['Tu correo, para que puedas entrar, recuperar la contraseña y confirmar que es tuyo.', 'Tu usuario, tu animal, su color y su ropa, para que salgan en cualquier móvil.', 'Tus Cocotazos, lo que compras con ellos en la tienda, tus misiones y cuentas de tus partidas (por ejemplo, cuántos minijuegos has ganado), para que las misiones funcionen.', 'Tu fecha de nacimiento, para comprobar que tienes 14 años o más.', 'Si entras con Google, su servicio de cuentas recibe también el nombre y la foto de tu cuenta de Google. El juego no los usa ni los enseña.'], 'La contraseña la guarda cifrada el servicio de cuentas de Google (Firebase): nosotros no podemos verla.'),
    S('Qué pasa mientras juegas', ['Lo que se envía entre los móviles y la pantalla (nombre, animal y movimientos) va cifrado y se borra al salir de la sala.', 'Para entrar en una sala, Firebase da a tu aparato un número anónimo. No lleva tu nombre ni tu correo ni se une a tu cuenta: solo sirve para que nadie pueda hacerse pasar por ti en la sala y para frenar a quien pruebe códigos sin parar.', 'La cámara solo se usa para leer el código QR. No se graba ni se envía nada.', 'Los sensores de movimiento solo se usan en los minijuegos que los necesitan.', 'Las canciones que añades se quedan en tu aparato: no se suben a ningún sitio.', 'Tus ajustes se guardan en tu aparato, no en internet.']),
    SERVIDOR ? S('Las compras y los anuncios (solo en las apps)', ['El pago lo hace Google Play o App Store: nosotros no vemos ni tu tarjeta ni tu nombre. Guardamos el número de la compra y en qué aparatos usas el pack (si es móvil o tablet y cuándo fue la última vez), para que funcione y para atender las devoluciones.', 'Los anuncios los pone Google (AdMob), solo en la pantalla que aloja, entre una partida y otra o, en las largas, entre dos rondas. Para eso recibe datos de ese aparato: su dirección de internet, su modelo, qué anuncio ha salido y, en Android, su identificador de publicidad.', 'Donde la ley lo pide, se te pregunta antes de poner ninguno. Lo que contestes se puede cambiar en Opciones, en «Permiso de los anuncios».', 'Nunca se manda a los anuncios tu correo, tu usuario ni lo que haces en el juego.']) : '',
    SERVIDOR ? S('Quién nos ayuda a que funcione', ['Google (Firebase): cuentas, salas, la página del juego y el servidor que lleva los Cocotazos y el pack. Los datos de tu ficha están en Bélgica, en la Unión Europea. Su servicio de cuentas puede tratar datos en Estados Unidos, con las garantías que pide la ley europea.', 'Google Play y App Store: las compras. AdMob, de Google: los anuncios.', 'Apple: si entras con su botón, solo nos da tu correo o uno inventado que te reenvía los mensajes, lo que tú elijas.'], `Ven tu dirección de internet (IP) para poder conectarte y para evitar abusos. Aquí explican qué hacen: ${fuera('https://firebase.google.com/support/privacy', 'Firebase')}, ${fuera('https://policies.google.com/technologies/partner-sites', 'los anuncios de Google')} y ${fuera('https://www.apple.com/legal/privacy/', 'Apple')}.`)
      : S('Quién nos ayuda a que funcione', ['Google (Firebase): cuentas y salas. Los datos de tu ficha están en Bélgica, en la Unión Europea. Su servicio de cuentas puede tratar datos en Estados Unidos, con las garantías que pide la ley europea.', 'GitHub: donde está alojada la página del juego.'], `Los dos ven tu dirección de internet (IP) para poder conectarte y para evitar abusos. Aquí explican qué hacen: ${fuera('https://firebase.google.com/support/privacy', 'Firebase')} y ${fuera('https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement', 'GitHub')}.`),
    SERVIDOR ? S('Por qué podemos usarlos y cuánto tiempo', 'Usamos tus datos para darte la cuenta y el pack que has pedido, y los de los anuncios, con tu permiso. Los guardamos hasta que borras la cuenta. De una compra nos quedamos solo con su número, sin nada tuyo, para que no se pueda usar dos veces. Al borrarla desaparecen en el momento de nuestra base de datos; Google puede tardar unos días más en quitarlos de sus copias de seguridad.')
      : S('Por qué podemos usarlos y cuánto tiempo', 'Usamos esos datos solo para darte la cuenta que has pedido. Los guardamos hasta que la borras. Al borrarla desaparecen en el momento de nuestra base de datos; Google puede tardar unos días más en quitarlos de sus copias de seguridad.'),
    S('Tus derechos', `Puedes ver, corregir, llevarte o borrar tus datos, y oponerte a que los usemos. Tu animal y tu ropa se cambian en «Perfil» y la cuenta se borra en «Mi cuenta». Para lo demás, ${escribe()}. Si crees que no lo hacemos bien, puedes reclamar en la ${fuera('https://www.aepd.es', 'Agencia Española de Protección de Datos')}.`),
    S('Menores', 'Para crear una cuenta hay que tener 14 años. Los más pequeños pueden jugar sin cuenta, con un adulto cerca. Si nos enteramos de que una cuenta es de alguien menor de 14, la borramos.'),
    S('Si algo cambia', 'Lo diremos en el juego antes de que empiece a valer.'),
  ].join(''),
  cond: () => [
    S('Qué es', 'CoCo Party es un juego de fiesta para jugar con amigos. Usarlo significa que estás de acuerdo con esto.'),
    S('Tu cuenta', ['Hay que tener 14 años o más. Para jugar sin cuenta no hay edad mínima.', 'Pon un correo tuyo y no compartas tu contraseña.', 'El usuario no puede insultar a nadie ni hacerse pasar por otra persona o marca.', 'Podemos cerrar una cuenta que haga trampas o moleste a los demás.']),
    SERVIDOR ? S('El pack y los Cocotazos', ['El pack «Sin anuncios y todos los minijuegos» se paga una vez, dentro de la app, y no caduca. El precio que ves lleva los impuestos incluidos.', 'Con tu cuenta vale en dos aparatos a la vez. Si lo tiene alguien de la sala, jugáis todos.', 'Las devoluciones se piden en la tienda donde lo compraste, Google Play o App Store. Si se devuelve, el pack deja de funcionar.', 'Si eres menor, pide permiso a tu padre, tu madre o quien te cuide antes de comprar.', 'Los Cocotazos se ganan jugando. No se compran ni se cambian por dinero.']) : S('Los Cocotazos', 'Los Cocotazos se ganan jugando. No se compran ni se cambian por dinero.'),
    S('Juega con cuidado', ['Hay minijuegos en los que mueves el móvil: agárralo bien y deja sitio a tu alrededor.', 'Hay luces y destellos. Si te molestan o tienes epilepsia fotosensible, mejor no juegues.']),
    S('Tus canciones', 'Añade solo canciones tuyas o que tengas permiso para usar. Suenan en tu aparato y no se comparten con nadie. Tú respondes de las que añades.'),
    S('De quién es el juego', 'El nombre CoCo Party, su logo, sus personajes, sus dibujos, su música y su código son de su creador. Todos los derechos reservados. Puedes jugar, grabarte jugando y enseñarlo; no puedes copiarlo, venderlo ni publicarlo como tuyo.'),
    S('Tal como está', 'El juego sigue creciendo: puede fallar, cambiar o estar parado un rato. Nada de esto te quita los derechos que te da la ley como consumidor. Se aplica la ley española.'),
  ].join(''),
  lic: () => {
    const MIT = 'Se permite a cualquiera, gratis, usar, copiar, modificar, unir, publicar, distribuir, sublicenciar y vender copias de estos programas, siempre que se incluyan este aviso y el del autor. Se ofrecen «tal cual», sin garantía de ningún tipo.';
    const L = (n, q, c, l, u) => `<li><b>${n}</b> · ${q}<br><small>${c} · ${fuera(u, l)}</small></li>`;
    return [
      S('El juego', `© ${new Date().getFullYear() > 2026 ? '2026-' + new Date().getFullYear() : 2026} CoCo Party. Todos los derechos reservados.`),
      '<h3>Hecho con la ayuda de</h3><p>Estos programas y letras son de otras personas, que dejan usarlos con su licencia:</p><ul class="lgl">',
      L('Three.js', 'los dibujos en 3D', '© 2010-2024 three.js authors', 'Licencia MIT', 'https://github.com/mrdoob/three.js/blob/dev/LICENSE'),
      L('Firebase', 'cuentas y salas', '© 2017-2022 Google LLC', 'Licencia Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'),
      L('QR Code Generator', 'dibujar el código QR', '© 2009 Kazuhiko Arase', 'Licencia MIT', 'https://github.com/kazuhikoarase/qrcode-generator/blob/master/LICENSE'),
      L('qr', 'leer el código QR', '© 2023 Paul Miller', 'Licencia MIT', 'https://github.com/paulmillr/qr/blob/main/LICENSE-MIT'),
      L('Lilita One', 'letra de los títulos', '© 2011 Juan Montoreano, «Lilita» es un nombre reservado', 'SIL Open Font License 1.1', 'https://openfontlicense.org'),
      L('Nunito', 'letra de los textos', '© 2014 The Nunito Project Authors', 'SIL Open Font License 1.1', 'https://openfontlicense.org'),
      `</ul><h3>Qué dice la licencia MIT</h3><p>${MIT}</p><p lang="en"><small>Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.</small></p>`,
    ].join('');
  },
};
const TIT = { priv: 'Privacidad', cond: 'Condiciones', lic: 'Licencias' };
export const CSS = `.lgt h3{font:400 18px/1.15 "Lilita One",sans-serif;margin:18px 0 6px}.lgt h3:first-child{margin-top:4px}.lgt p,.lgt li{font:700 13.5px/1.45 Nunito,sans-serif;margin:0 0 8px;user-select:text;-webkit-user-select:text}.lgt ul{margin:0 0 8px;padding-left:20px}.lgt li{margin-bottom:5px}.lgt small{font-size:11px;color:#56577a}.lgt a{color:#1c5fd0;text-underline-offset:3px;overflow-wrap:anywhere}.lgt .lgl{list-style:none;padding:0}.lgt .lgl li{background:#eef0fb;border-radius:12px;padding:9px 12px}.lgt .lgf{color:#56577a;font-size:11.5px;margin-top:14px}`;
export const cuerpo = (q) => `${TEXTOS[q]()}${q === 'lic' ? '' : `<p class="lgf">Última actualización: ${FECHA}</p>`}`;

let ov = null;
/** Abre la ventana por «priv», «cond» o «lic». */
export function abre(q = 'priv', sfx) {
  if (!ov) {
    const st = document.createElement('style');
    st.textContent = (self.PAz || String)(`${CSS}#legal{z-index:60}#legal>.optbox{display:flex;flex-direction:column;overflow:hidden;gap:0;width:min(620px,100%);height:100%;max-height:820px;padding-right:0;padding-bottom:0;text-align:left}#legal .hhead{flex:none;padding:0 24px 12px 0;margin:0}#legal .seg{flex:none;margin:0 24px 10px 0}#legal .seg .chip{flex:1 1 auto;min-width:0;padding-inline:8px}#legal .seg .chip.on{background:var(--yellow);color:var(--ink)}#legal .lgt{flex:1;overflow:auto;padding:0 24px 24px 0;overscroll-behavior:contain}@media (max-width:420px){#legal .hhead,#legal .seg,#legal .lgt{padding-right:14px;margin-right:0}#legal .seg{padding-right:0;margin-right:14px}#legal .seg .chip{font-size:12px}}@media (max-width:350px){#legal .seg{gap:6px}#legal .seg .chip{font-size:11px;padding-inline:2px}}`);
    document.head.append(st);
    ov = document.createElement('div'); ov.className = 'over'; ov.id = 'legal';
    ov.innerHTML = `<div class="wrap panel optbox" role="dialog" aria-modal="true" aria-labelledby="lgtt"><div class="hhead"><h2 id="lgtt"></h2><button class="btn small" id="lgX" type="button">Cerrar</button></div><div class="seg">${Object.entries(TIT).map(([k, t]) => `<button class="chip" type="button" data-lg="${k}">${t}</button>`).join('')}</div><div class="lgt" id="lgb" tabindex="0"></div></div>`;
    document.body.append(ov);
    ov.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'lgX') { sfx?.close?.(); ov.classList.remove('on'); } else { sfx?.tap?.(); pon(b.dataset.lg); } });
  }
  sfx?.open?.(); pon(q); ov.classList.add('on');
}
function pon(q) {
  ov.querySelector('#lgtt').textContent = TIT[q];
  ov.querySelectorAll('[data-lg]').forEach((b) => { b.classList.toggle('on', b.dataset.lg === q); b.setAttribute('aria-pressed', b.dataset.lg === q); });
  const c = ov.querySelector('#lgb'); c.innerHTML = cuerpo(q); c.scrollTop = 0;
}
