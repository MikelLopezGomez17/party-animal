// CoCo Party: qué se le dice a quien abre el juego en un aparato que no puede dibujar en tres dimensiones. En un ordenador suele ser que el
// navegador tiene apagada la aceleración de gráficos, y se arregla en un momento; en lo demás, el aparato vale igual como mando.
import { PC } from './calidad.js';

let dicho = false;
/** Se llama cuando no se ha podido crear el motor gráfico. Sale una vez. */
export function avisa3d() {
  if (dicho) return; dicho = true;
  const o = document.createElement('div'); o.className = 'over on'; o.id = 'no3d';
  o.innerHTML = `<div class="wrap panel" style="padding:20px 22px;display:grid;gap:12px;max-width:480px">
    <h2 style="margin:0">${PC ? 'Falta encender los gráficos' : 'Aquí no se puede ver la isla'}</h2>
    <p style="margin:0">${PC ? 'Este navegador tiene apagada la aceleración de gráficos y por eso no se ven la isla ni los minijuegos. Se arregla así:' : 'Este dispositivo no puede dibujar la isla ni los minijuegos, pero sí sirve como mando para unirte a una partida.'}</p>
    ${PC ? `<ol style="margin:0;padding-left:1.3em;display:grid;gap:6px"><li>Abre los ajustes del navegador y busca «aceleración».</li><li>Activa la aceleración por hardware (o de gráficos).</li><li>Cierra el navegador del todo y vuelve a entrar en el juego.</li></ol>` : ''}
    <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap"><button class="btn small" data-c>Cerrar</button><button class="btn small pink" data-r>Volver a probar</button></div></div>`;
  o.querySelector('[data-c]').onclick = () => o.remove(); o.querySelector('[data-r]').onclick = () => location.reload();
  document.body.appendChild(o);
}
