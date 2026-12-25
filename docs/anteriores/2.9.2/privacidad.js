// CoCo Party: lo que hace privacidad.html
import { CSS, cuerpo } from './legal.js';
const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
for (const [id, q, t] of [['privacidad', 'priv', 'Privacidad'], ['condiciones', 'cond', 'Condiciones'], ['licencias', 'lic', 'Licencias']]) document.getElementById(id).innerHTML = `<h2>${t}</h2>${cuerpo(q)}`;
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
