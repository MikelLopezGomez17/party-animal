// Entrenamiento: probar cualquier minijuego con bots, sin tablero ni esperas. Se elige el papel (malo, bueno, en pareja…),
// la dificultad de los bots y la versión. Arriba está siempre el QR pequeño (se toca para verlo en grande), con el código debajo y
// al lado quienes van entrando. En los móviles y las tablets, si no entra nadie se juega en el mismo aparato; en los ordenadores
// y las teles, lo primero es decir para qué se usa: juego y mando juntos, solo mando, o solo juego con el mando en otro.
// Antes de cada minijuego sale la explicación de las partidas (demo.js); al repetirlo, ya no.
import { MANO } from './calidad.js';
import { MINIGAMES, trainGame, modoNm, guiaMs } from './rules.js';
import { ctrlMinigame, ponAqui } from './minigames.js';
import { guiaCartas } from './guiamg.js';

const CSS = `
#train{flex-direction:column;align-items:center;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 12px 24px;background:linear-gradient(#7fd0ff,#dff6ff 70%)}
.trbox{width:min(1040px,100%);display:grid;gap:14px;padding:16px}
.trh{display:flex;align-items:center;gap:12px}.trh h2{margin:0;flex:1;font-size:clamp(20px,5vw - 2px,28px)}
.trbox{margin:auto 0}.trbox.peq{width:min(540px,100%)}.trbox [hidden]{display:none!important}
.trr .chip.on{background:var(--yellow);color:var(--ink)}.trbox h3,.trr h3{margin:0;font:400 15px "Lilita One",sans-serif}
.trmo{display:grid;gap:14px}.trmo .btn{min-height:78px;padding:10px 16px;line-height:1.15;text-wrap:balance}.trmo .btn .sub{margin-top:4px;line-height:1.25}
.trsl{display:flex;gap:14px;padding:11px 13px;border:3px solid var(--ink);border-radius:18px;background:#fff6df;box-shadow:0 4px 0 var(--ink)}
.trqc{flex:none;display:grid;justify-items:center;align-content:center;gap:7px}.trqc .qrbox{width:clamp(88px,16vmin,164px);padding:4px;cursor:zoom-in}
.trqc b{font:400 clamp(21px,3.2vmin,30px)/1 "Lilita One",sans-serif;letter-spacing:.08em;margin-right:-.08em}
.trge{flex:1;min-width:0;display:grid;align-content:center;gap:9px}.trge p{margin:0;font:700 12.5px/1.35 Nunito,sans-serif;color:#4a4870}.trge .status{justify-self:start}.trge .status.ok{display:none}
.trpe{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.trp{min-width:0;min-height:58px;display:grid;grid-template-columns:auto minmax(0,1fr);align-content:center;align-items:center;gap:3px 8px;padding:5px 8px;border:3px solid var(--ink);border-radius:14px;background:#fff}
.trp img{grid-row:1/3;width:42px;height:42px;border:2px solid var(--ink);border-radius:50%;background:var(--c);object-fit:cover}.trp>b{align-self:end;font:400 14px/1.15 "Lilita One",sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.trp>small{align-self:start;font:800 11px/1.2 Nunito,sans-serif;color:#4a4870}.trp .ech{justify-self:start;border:2px solid var(--ink);background:#fff;cursor:pointer}.trp.off{background:#e4e6f2}.trp.off img{opacity:.45}
.trp.lib{display:grid;grid-template-columns:1fr;place-items:center;border-style:dashed;border-color:#9b9cbd;background:none}.trp.lib b{align-self:center;color:#6a6b92}
.trl{display:grid;gap:14px}
#train .mgc>i{display:none}
.mgc .mgrc{display:flex;align-items:baseline;justify-content:center;gap:5px;margin-top:2px;font-size:14px;color:#8a4a00}.mgrc>small{font:800 11px Nunito,sans-serif!important;color:inherit!important;padding:0!important}.mgrc>b{font-size:15px!important;padding:0!important}
.trdia{display:grid;grid-template-columns:minmax(96px,170px) 1fr auto;align-items:center;gap:4px 14px;padding:10px 14px 10px 10px;border:3px solid var(--ink);border-radius:18px;background:var(--yellow);color:var(--ink);text-align:left;box-shadow:0 4px 0 var(--ink);cursor:pointer}.trdia.ya{background:#d3f8e1}
.trdia img{width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border:3px solid var(--ink);border-radius:12px;display:block}.trdia>div{display:grid;gap:3px;min-width:0}.trdia small{font:900 12px/1.25 Nunito,sans-serif}.trdia b.nm{font:400 20px/1.1 "Lilita One",sans-serif;text-wrap:balance}.trdia .mrc{justify-content:flex-start;font-size:18px}
.trpr{display:flex;align-items:center;gap:6px;padding:5px 11px 5px 7px;border:3px solid var(--ink);border-radius:999px;background:#fff;font:400 18px/1 "Lilita One",sans-serif;white-space:nowrap}.trpr.ok{background:var(--green);padding:6px 12px;font-size:14px}
.trreto{display:grid;justify-items:center;gap:5px;padding:12px;border:3px solid var(--ink);border-radius:16px;background:#fff3c9;text-align:center}.trreto .mrc{font-size:25px}.trreto h3{font-size:16px}.trreto p{margin:0;font:700 12.5px/1.35 Nunito,sans-serif;text-wrap:balance}
.trmr{display:flex;align-items:baseline;justify-content:center;gap:7px;padding:7px 12px;border:3px dashed #b9bbd6;border-radius:14px;font-size:18px}.trmr>small{font:800 12.5px Nunito,sans-serif}
.trres .mrc{font-size:19px}.trnr{font:400 17px/1.1 "Lilita One",sans-serif;font-style:normal;color:#b01250}
@media (orientation:landscape) and (max-height:480px){#trd.dia .trdb{width:min(820px,100%);grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px 18px}#trd.dia .hhead,#trd.dia .trres{grid-column:1/-1}#trd.dia .tra{display:grid;gap:9px;align-content:start}#trd.dia .trt{grid-template-columns:120px 1fr}}
@media (max-width:560px){.trdia{grid-template-columns:92px 1fr;gap:4px 10px}.trdia .trpr{grid-column:2;justify-self:start}.trdia b.nm{font-size:17px}.trdia .mrc{font-size:16px}}
#trd .trdb{width:min(620px,100%);display:grid;gap:12px;align-content:start}.tra{display:contents}
.trt{display:grid;grid-template-columns:minmax(120px,200px) 1fr;gap:12px;align-items:center}.trt img{width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border:3px solid var(--ink);border-radius:14px;display:block}
.trt p{margin:0;font:700 clamp(13px,1.8vmin - 2px,17px)/1.35 Nunito,sans-serif}
.trbox .gmc p{font-size:clamp(11px,1.7vmin - 2px,16px)}
.trr{display:grid;gap:8px}.trr .mode{grid-template-columns:1fr}.trr .mode b{font-size:15px}.trr .modes.uno{grid-template-columns:1fr}
.trres{display:grid;justify-items:center;gap:2px;padding:10px 12px;border:3px solid var(--ink);border-radius:16px;background:#e4e6f2;text-align:center}.trres.si{background:var(--yellow)}.trres[hidden]{display:none}
.trres b{font:400 24px/1.1 "Lilita One",sans-serif}.trres small{font:800 12px Nunito,sans-serif}
.trdos{display:grid;grid-template-columns:1fr 1fr;gap:10px}.trdos .btn{padding-inline:8px}
#trsal{position:fixed;z-index:45;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));display:none;min-height:34px;padding:2px 12px;border:3px solid var(--ink);border-radius:12px;background:#fff;font:400 13px "Lilita One",sans-serif;color:var(--ink);box-shadow:0 3px 0 var(--ink)}
body.entre #trsal{display:block}#trsal i{display:inline-block;width:11px;height:12px;margin-right:6px;vertical-align:-1px;border:solid var(--ink);border-width:0 4px}
body.entre #ginfo,body.entre #gcorner,body.entre #rside,body.entre #msg,body.entre #cinefx{display:none!important}
/* Un solo aparato: el juego y el mando se reparten la pantalla */
body.aqui{--mdo:44%}
body.aqui .mgx:not(.esp){bottom:var(--mdo)}
body.aqui #cmg{top:calc(100% - var(--mdo));border-top:4px solid #1d1b3a}
body.aqui #cmg .cmgt{padding:3px 8px 3px 102px!important;min-height:42px}body.aqui #cmrot,body.aqui #cmg .pingv{display:none}
body.aqui .mgx .help{white-space:normal;width:max-content;max-width:94%;text-align:center;font-size:11px;line-height:1.2;bottom:6px}
body.aqui #trsal{top:calc(100% - var(--mdo) + 7px);left:8px;min-height:30px;font-size:12px;border-width:2px;box-shadow:0 2px 0 var(--ink)}
@media (orientation:landscape){
  body.aqui{--mdo:clamp(250px,38vw,460px)}
  body.aqui .mgx:not(.esp){bottom:0;right:var(--mdo)}
  body.aqui #cmg{top:0;left:auto;width:var(--mdo);border-top:0;border-left:4px solid #1d1b3a}
  body.aqui #trsal{top:7px;left:auto;right:calc(var(--mdo) - 98px)}
  /* Con el móvil tumbado el mando es estrecho: los botones en una línea y el nombre del juego, entero, en la de abajo (con el modo al lado solo si cabe) */
  @container cmg (max-width:340px){body.aqui #cmg .cmgt{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:33px auto;gap:1px 8px;padding-bottom:5px!important}body.aqui #cmg .cmgt .rotb{grid-row:1;justify-self:start}body.aqui #cmg .cmgt .tt{grid-row:2;grid-column:1/-1;margin-left:-94px;display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;height:19px;line-height:19px;overflow:hidden}}
}
/* Solo el juego en un móvil de pie: «Pausa» va abajo para no tapar el marcador */
@media (max-width:760px) and (orientation:portrait){
  body.entre:not(.aqui) #trsal{top:auto;bottom:max(8px,env(safe-area-inset-bottom))}
  body.entre:not(.aqui) .mgx .help{white-space:normal;width:max-content;max-width:94%;text-align:center;font-size:11px;line-height:1.2;bottom:56px}
}
/* Durante la explicación, «Pausa» tiene su hueco: a la izquierda del nombre o, con el móvil de pie, de la barra del tiempo */
body.expl #trsal{left:calc(max(8px,env(safe-area-inset-left)) + 12px);top:calc(max(8px,env(safe-area-inset-top)) + 12px)}
@media (orientation:landscape){body.expl #mgi .wrap #mgname{padding-left:102px}[data-pc] body.expl #mgi .wrap #mgname{padding-left:calc(100*var(--um))}}   /* (en un ordenador, a la medida del botón) */
@media (max-height:480px){body.expl #trsal{top:calc(max(4px,env(safe-area-inset-top)) + 6px);left:calc(max(4px,env(safe-area-inset-left)) + 8px);min-height:30px;font-size:12px}body.expl #mgi .wrap #mgname{padding-left:88px}}
@media (max-width:760px) and (orientation:portrait){body.expl #trsal{top:auto;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 13px)}body.expl #mgi .gmb{padding-left:94px}}
body.aqui .mgx .cnsg .cnbd{font-size:clamp(11px,1.6vw - 2px,18px)}
@media (max-width:370px){.trr .seg{gap:6px}.trr .seg .chip{padding-inline:3px;font-size:11px}}
@media (max-width:560px){.trt{grid-template-columns:112px 1fr}.trt p{font-size:11px}}
@media (max-height:520px) and (orientation:landscape){
  .trbox.peq{width:min(720px,100%);padding:12px 16px;gap:10px}.trmo{gap:9px}.trmo .btn{min-height:58px;padding:6px 14px}
}
@media (max-width:1000px) and (orientation:portrait){.trpe{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){.trsl{gap:11px;padding:10px}.trpe{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.trp{min-height:50px;padding:4px 6px;gap:2px 6px}.trp img{width:32px;height:32px}.trp>b{font-size:12.5px}.trge p{font-size:11.5px}
.trp.con img{grid-row:1;width:28px;height:28px}.trp.con>b{align-self:center}.trp.con .ech{grid-column:1/-1;justify-self:stretch;justify-content:center;padding:1px 4px}}
`;
const LV = ['Fáciles', 'Normales', 'Difíciles'];

export function monta(g) {
  const { $, esc, S, sfx, store } = g;
  const st = document.createElement('style'); st.textContent = (self.PAz || String)(CSS, 1); document.head.append(st);
  const sec = document.createElement('section'); sec.id = 'train'; sec.className = 'screen';
  sec.innerHTML = `<div class="trbox panel" id="trbox"><div class="trh"><button class="btn small" id="trx" aria-label="Volver">← Volver</button><h2>Entrenamiento</h2></div>
    <div class="trmo" id="trmo"><button class="btn pink" data-us="aqui">Utilizar este dispositivo como juego y mando juntos<span class="sub">Todo en la misma pantalla</span></button>
      <button class="btn blue" data-us="mando">Utilizar este dispositivo como mando<span class="sub">Escanea el QR o escribe el código del otro dispositivo</span></button>
      <button class="btn yellow" data-us="juego">Utilizar este dispositivo como juego<span class="sub">(Mando: otro dispositivo)</span></button></div>
    <div class="trl" id="trli"><div class="trsl" id="trsl"><div class="trqc"><button class="qrbox" id="trqr" aria-label="Ver el código QR en grande" hidden></button><b id="trcod" translate="no"></b></div>
      <div class="trge"><div class="trpe" id="trpe"></div><p id="trin"></p><div class="status" id="trst"><i></i><span></span></div></div></div>
      <button class="trdia" id="trdia"></button>
      <h3>Elige un minijuego</h3><div class="mgcards" id="trl"></div></div></div>`;
  document.body.append(sec);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'trd';
  ov.innerHTML = '<div class="wrap panel optbox trdb" role="dialog" aria-modal="true" aria-labelledby="trnm"></div>';
  const sal = document.createElement('button'); sal.id = 'trsal'; sal.type = 'button'; sal.innerHTML = '<i></i>Pausa';
  document.body.append(ov, sal);
  const box = ov.firstElementChild, L = MINIGAMES.filter((m) => !m.wip);
  const sv = store.get('pa.tr') || {}, MR = g.marcas, T = { reto: 0, paso: 'modo', mv: 0, cod: '', ab: false, lv: [0, 1, 2].includes(sv.lv) ? sv.lv : 1, vr: 0, id: '', rol: '', res: null, pub: null, yo: '', q: 0, n: 0, ya: false, aq: false, vis: '' };
  const guarda = () => store.set('pa.tr', { lv: T.lv });
  $('trl').innerHTML = L.map((m) => `<button class="mgc on" data-tr="${m.id}"><img src="./img/mini/${m.id}.png" alt="" width="320" height="200" loading="lazy"><b>${esc(m.nm)}</b><small>${esc(m.br)}</small><span class="mgmd">${m.md.map((x) => `<em class="m${x}">${modoNm(x)}</em>`).join('')}</span><span class="mgrc" hidden></span></button>`).join('');

  // Quién juega: los móviles que hayan entrado y, si no hay ninguno, tú en este mismo aparato (en ordenadores y teles, solo si se ha elegido eso)
  const movs = () => S.lob.filter((p) => p.ty === 'remote'), yoAqui = () => [{ ...g.yo(), id: 'yo', ty: 'aqui' }];
  const quien = () => (T.mv && (!MANO || movs().length) ? movs().filter((p) => g.online(p.cid)) : yoAqui()), aqui = () => quien()[0]?.id === 'yo';
  // Los papeles que se pueden elegir en cada minijuego
  function papeles(m, h) {
    const l = [], n = h.length, solo = n < 2, mas = (k) => (k ? ` y ${k === 1 ? 'un bot' : `${k} bots`}` : '');
    if (m.md.includes('todos')) l.push(['todos', 'Todos contra todos', solo ? 'Tú contra 3 bots' : n === 3 ? 'Los tres' : n < 4 ? `Vosotros${mas(4 - n)}` : 'Los cuatro']);
    if (m.md.includes('jefe')) l.push(['jefe', 'Contra el cangrejo', solo ? 'Tú y 3 bots contra él' : n < 4 ? `Vosotros${mas(4 - n)}` : 'Los cuatro']);
    if (m.md.includes('1v1') && n < 3) l.push(['uno', '1 contra 1', solo ? 'Tú contra un bot' : 'Vosotros dos']);
    if (m.md.includes('2v2')) {
      if (n > 2) l.push(['par', 'Por parejas', n === 3 ? 'Vosotros y un bot' : 'Dos contra dos']);
      else { l.push(['par', solo ? 'En pareja' : 'Juntos', solo ? 'Tú y un bot contra dos bots' : 'Vosotros dos contra dos bots']); if (!solo) l.push(['riv', 'Rivales', 'Cada uno con un bot de pareja']); }
    }
    if (m.md.includes('1vN')) {
      const [malo, bueno] = m.ro || ['el malo', 'de los buenos'];
      if (solo) l.push([h[0]?.id || 'yo', 'Ser el malo', `Haces de ${malo.replace(/^el /, '')}, tú solo contra 3 bots`], ['bueno', 'Ser de los buenos', `Haces de ${bueno}, con 2 bots contra ${malo}`]);
      else if (m.sec) l.push(['azar', 'Al azar', 'Solo quien sea el topo lo sabrá, en su móvil']);
      else { for (const p of h) l.push([p.id, `${p.nm} es el malo`, n === 3 ? `Hace de ${malo.replace(/^el /, '')}, 1 contra 2` : `Hace de ${malo.replace(/^el /, '')}`]); if (n < 4) l.push(['bueno', 'El malo es un bot', 'Vais todos juntos contra él']); }
    }
    // Los que solo son 1 contra 1, con tres o cuatro móviles: se elige quiénes juegan y los demás miran
    if (!l.length) h.forEach((a, i) => h.slice(i + 1).forEach((b) => l.push([`${a.id}|${b.id}`, `${a.nm} contra ${b.nm}`, 'Los demás miráis'])));
    return l;
  }
  const M = () => L.find((m) => m.id === T.id);

  // El QR, el código y quienes han entrado, cada cual con su «Echar». Si no hay nadie, en los móviles y las tablets sales tú
  function gente() {
    $('trcod').textContent = S.code; g.qr();
    const l = movs(), yo = !l.length && MANO ? yoAqui() : [], b = $('trpe');
    const h = l.map((p) => { const on = g.online(p.cid); return `<div class="trp con${on ? '' : ' off'}" style="--c:${esc(p.co)}">${g.face(p)}<b translate="no">${esc(p.nm)}</b><button class="ech" data-echa="${esc(p.cid)}" aria-label="Echar a ${esc(p.nm)}"><span class="ic">${g.ICONS.x}</span><span>Echar</span></button></div>`; }).join('')
      + yo.map((p) => `<div class="trp" style="--c:${esc(p.co)}">${g.face(p)}<b translate="no">${esc(p.nm)}</b><small>En este dispositivo</small></div>`).join('') + '<div class="trp lib"><b>Libre</b></div>'.repeat(4 - (l.length || yo.length));
    if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
    $('trin').hidden = !!l.length;
    $('trin').textContent = g.conQr() ? 'Para entrar desde otro móvil: toca Jugar, luego «Unirse a una partida» y escanea este QR o escribe el código.' : 'Para entrar desde otro móvil: toca Jugar, luego «Unirse a una partida» y escribe este código.';
  }
  // Dos pasos: para qué se usa este dispositivo ('modo', solo en ordenadores y teles) y elegir minijuego ('lista').
  function pinta() {
    const q = quien(), p = T.paso; $('trmo').hidden = p !== 'modo'; $('trli').hidden = p !== 'lista'; $('trsl').hidden = !T.mv;
    $('trbox').classList.toggle('peq', p !== 'lista');
    if (T.mv) gente();
    $('trl').querySelectorAll('.m1vN').forEach((e) => { e.textContent = modoNm('1vN', q.length); });
    if (p === 'lista') {   // el reto de hoy arriba y, en cada minijuego, tu récord (si juegas en este aparato)
      dia(); $('trl').querySelectorAll('[data-tr]').forEach((b) => { const e = b.querySelector('.mgrc'), r = aqui() ? MR.mejor(b.dataset.tr) : null, h = r === null ? '' : `<b translate="no">${MR.escrita(b.dataset.tr, r)}</b>`; e.hidden = !h; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h && `<small>Récord</small>${h}`; } });
    }
    if (T.ab && p === 'lista') ficha();
    capa();
  }
  const hoyR = () => MR.retoHoy(g.pack?.cerrados() || []), premio = () => (g.cuentas() ? `<span class="trpr"><span class="coco"></span>+${MR.PREMIO}</span>` : '');
  function dia() {
    const r = hoyR(), m = L.find((x) => x.id === r.id), ya = r.ok && aqui(), b = $('trdia'); b.classList.toggle('ya', ya);
    b.innerHTML = `<img src="./img/mini/${m.id}.png" alt="" width="320" height="200"><div><small>Reto del día</small><b class="nm">${esc(m.nm)}</b>${MR.vista(m.id, r.v)}</div>${ya ? '<span class="trpr ok">Conseguido</span>' : premio()}`;
  }
  const capa = () => ov.classList.toggle('on', T.ab && T.paso === 'lista');
  function ficha() {
    const m = M(), h = quien(), l = papeles(m, h), r = T.res;
    $('trd').classList.toggle('dia', !!T.reto);
    if (T.reto) { fichaReto(m, h, r); return; }
    if (!l.some((x) => x[0] === T.rol)) T.rol = l[0][0];
    box.innerHTML = `<div class="hhead"><h2 id="trnm">${esc(m.nm)}</h2><button class="btn small" data-x>Cerrar</button></div>
      <div class="trres${r?.si ? ' si' : ''}"${r ? '' : ' hidden'}><b>${esc(r?.t)}</b>${r?.m || ''}<small>${esc(r?.s)}</small></div>
      <div class="tra"><div class="trt"><img src="./img/mini/${m.id}.png" alt=""><p>${esc((T.vr && m.vr?.br) || m.br)}</p></div>${guiaCartas(m, undefined, T.vr)}</div>
      <div class="tra">${aqui() && !T.vr && MR.miRecord(m.id) ? `<div class="trmr"><small>Tu récord</small>${MR.miRecord(m.id)}</div>` : ''}<div class="trr"><h3>Tu papel</h3><div class="modes${l.length < 2 ? ' uno' : ''}">${l.map(([k, a, b]) => `<button class="mode${k === T.rol ? ' on' : ''}" data-rol="${esc(k)}" aria-pressed="${k === T.rol}"><b>${esc(a)}</b><small>${esc(b)}</small></button>`).join('')}</div></div>
      <div class="trr"><h3>Bots</h3><div class="seg">${LV.map((x, i) => `<button class="chip${i === T.lv ? ' on' : ''}" data-lv="${i}" aria-pressed="${i === T.lv}">${x}</button>`).join('')}</div></div>
      ${m.vr ? `<div class="trr"><h3>Versión</h3><div class="seg"><button class="chip${T.vr ? '' : ' on'}" data-vr="0" aria-pressed="${!T.vr}">Normal</button><button class="chip${T.vr ? ' on' : ''}" data-vr="1" aria-pressed="${!!T.vr}">Sorpresa: ${esc(m.vr.nm)}</button></div></div>` : ''}
      <button class="btn pink" id="trgo"${h.length ? '' : ' disabled'}>${h.length ? (r ? 'Jugar otra vez' : '¡Empezar!') : 'Une tu móvil para empezar'}</button>
      ${r ? '<div class="trdos"><button class="btn" data-x>Elegir otro</button><button class="btn" data-sig>Siguiente</button></div>' : ''}</div>`;
  }
  // El reto del día: el mismo para todos, con bots normales y sin versión sorpresa. Se puede repetir hasta conseguirlo
  function fichaReto(m, h, r) {
    const R = hoyR(), ya = R.ok && aqui();
    box.innerHTML = `<div class="hhead"><h2 id="trnm">Reto del día</h2><button class="btn small" data-x>Cerrar</button></div>
      <div class="trres${r?.si ? ' si' : ''}"${r ? '' : ' hidden'}><b>${esc(r?.t)}</b>${r?.m || ''}<small>${esc(r?.s)}</small></div>
      <div class="tra"><div class="trt"><img src="./img/mini/${m.id}.png" alt=""><p><b>${esc(m.nm)}</b><br>${esc(m.br)}</p></div>${guiaCartas(m)}</div>
      <div class="tra"><div class="trreto"><h3>${ya ? 'Reto conseguido' : 'Marca que hay que superar'}</h3>${MR.vista(m.id, R.v)}${!ya && MR.MARCAS[m.id].u ? '<p>También vale quedar en primer lugar.</p>' : ''}${ya ? '' : premio()}<p>${ya ? 'Mañana hay otro distinto.' : !g.cuentas() ? 'Mañana hay otro distinto.' : !aqui() || g.conCuenta() ? 'Los Cocotazos se ganan una vez al día. Mañana hay otro distinto.' : 'Para llevarte los Cocotazos hace falta entrar con tu cuenta.'}</p></div>
      ${aqui() && MR.miRecord(m.id) ? `<div class="trmr"><small>Tu récord</small>${MR.miRecord(m.id)}</div>` : ''}
      <button class="btn pink" id="trgo"${h.length ? '' : ' disabled'}>${h.length ? (r ? 'Jugar otra vez' : '¡Empezar!') : 'Une tu móvil para empezar'}</button></div>`;
  }
  const elige = (id, reto = 0) => { T.reto = reto; T.id = id; T.rol = ''; T.vr = 0; T.res = null; T.vis = ''; T.ab = true; ficha(); capa(); box.scrollTop = 0; };

  function abre() {
    S.lob = []; S.st = null; Object.assign(T, { res: null, ab: false, paso: 'modo', mv: 0, cod: '' });
    g.show('train'); g.setMusic('sala'); g.keepAwake();
    if (MANO) { espera(); return; }   // en los móviles y las tablets se va directo a elegir, con el QR y el código arriba
    pinta(); sec.scrollTop = 0;
  }
  const espera = () => { T.mv = 1; T.paso = 'lista'; T.ab = false; T.res = null; g.abreSala(T.cod); T.cod = S.code; pinta(); sec.scrollTop = 0; };
  function cierra() { T.ab = false; capa(); g.cierraSala(); g.renderHome(MANO ? 'crear' : true); }
  // Para qué se usa este dispositivo. Si se vuelve atrás y se elige otra vez «juego», se conserva el código: el mando entra solo.
  function usa(us) {
    if (us === 'mando') { sfx.tap(); g.mando(); return; }
    sfx.open(); if (T.mv) g.cierraSala();
    T.mv = us === 'juego' ? 1 : 0; T.paso = 'lista';
    if (T.mv) { g.abreSala(T.cod); T.cod = S.code; }
    pinta(); sec.scrollTop = 0;
  }
  function atras() {
    sfx.close(); if (T.paso === 'modo' || MANO) { cierra(); return; }
    if (T.mv) g.cierraSala();
    T.mv = 0; T.paso = 'modo'; T.ab = false; T.res = null; pinta(); sec.scrollTop = 0;
  }
  function empieza() {
    const h = quien(); if (!h.length || T.ya) return;
    T.ya = true; T.aq = h[0].id === 'yo'; sfx.start(); g.keepAwake();
    const pl = h.slice(0, 4).map((p) => ({ ...p })), nb = g.nombres.filter((n) => !pl.some((p) => p.nm === n));
    // Siendo tres se juega entre los tres (todos contra todos o 1 contra 2), sin bot: los bots entran solo si hacen falta
    const sitios = pl.length === 3 && !['par', 'riv', 'bueno'].includes(T.rol) ? 3 : 4;
    while (pl.length < sitios) pl.push({ ...g.bot(nb.shift(), pl.map((p) => p.co)), id: 'b' + pl.length, ty: 'bot' });
    const s = trainGame(pl, { id: T.id, rol: T.reto ? papeles(M(), h)[0][0] : T.rol, vr: T.vr, lv: T.reto ? 1 : T.lv, n: (T.n = Math.max(T.n + 1, Math.floor(Date.now() / 1000) % 1e7)) });
    if (T.reto) s.rt = s.mg.rt = T.reto;
    // Al elegir un minijuego (o su versión sorpresa) sale antes la explicación, entera; al repetirlo se va directo a jugar
    const ex = T.vis !== T.id + T.vr; T.vis = T.id + T.vr;
    if (ex) { s.ph = 'mgintro'; s.mg.gu = 1; }
    g.wipe(() => {
      S.st = s; S.re = null; T.yo = T.aq ? 'yo' : ''; T.ya = false;
      ov.classList.remove('on'); document.body.classList.add('entre');
      g.show('game'); if (ex) { s.until = Date.now() + guiaMs(s.mg); g.setMusic(null); document.body.classList.add('expl'); g.intro(s); } else reparte();
      g.presencia(); g.bucle();
      if (!ex) { g.corre(); live(); }
    });
  }
  // La pantalla se reparte entre el juego y el mando (si se juega aquí): con la cortina echada, justo antes del minijuego
  const reparte = () => { document.body.classList.remove('expl'); ponAqui(T.aq); T.pub = JSON.parse(JSON.stringify(g.publicState(S.st))); document.body.classList.toggle('aqui', T.aq); };
  /** Se ha acabado la explicación (o la han saltado): a jugar. */
  function arranca() { const s = S.st; if (!s?.tr || s.ph !== 'mgintro') return; s.ph = 'mg'; g.presencia(); g.corre(); }
  // El mando en esta misma pantalla. Las pulsaciones llegan al juego directamente, sin pasar por la sala.
  const manda = (mi) => { const x = { ...mi, sq: ++T.q }; queueMicrotask(() => { if (S.st?.tr && x.g === S.st.mg.n) g.mg()?.input(T.yo, x); }); };
  function live() {
    if (S.st?.tr && S.mgl?.rec) T.rec = S.mgl.rec;
    if (!S.st?.tr || !T.yo || !g.mg()) return;
    try { ctrlMinigame(T.pub, T.pub.pl.find((p) => p.id === T.yo), S.mgl ? JSON.parse(JSON.stringify(S.mgl)) : null, manda, () => g.mg()?.skip(T.yo), (re) => { if (g.mg()?.gesto(T.yo, re)) sfx.react(); }); } catch (e) { console.warn(e); }
  }
  // Se acabó (o se ha dejado a medias: rank = null). La cortina está echada: se vuelve a la ficha del minijuego con el resultado.
  function fin(s, rank) {
    if (S.st !== s) return;
    ctrlMinigame(null); ponAqui(false); document.body.classList.remove('entre', 'aqui', 'expl');
    g.limpia(); T.yo = ''; T.pub = null;
    T.res = rank ? (s.rt ? delReto(s) : resultado(s, rank)) : null; T.rec = null;
    g.show('train'); g.setMusic('sala'); g.presencia(); T.ab = true; pinta(); box.scrollTop = 0;
    if (T.res) setTimeout(() => (T.res?.si ? sfx.win() : sfx.good()), 500);
  }
  // El reto: la marca de quien juega y si llega a la de hoy
  function delReto(s) {
    const R = hoyR(), h = s.pl.filter((p) => p.ty !== 'bot'), v = h.map((p) => T.rec?.[p.id]).filter((x) => typeof x === 'number').sort((a, b) => (MR.MARCAS[R.id].m ? a - b : b - a))[0], si = h.some((p) => MR.llega(R.id, T.rec?.[p.id], T.rec?.g?.includes(p.id))), u = MR.ultima, gan = T.aq && u?.n === s.mg.n && u.reto;
    return { si, t: si ? '¡Reto conseguido!' : 'Esta vez no ha podido ser', m: v === undefined ? '' : MR.vista(R.id, v), s: gan ? `+${gan} Cocotazos` : si ? (!T.aq && g.cuentas() ? 'Los Cocotazos llegan al móvil de quien juega' : 'Mañana hay otro distinto') : 'Puedes repetirlo las veces que quieras' };
  }
  function resultado(s, rank) { const u = MR.ultima, r = resultado0(s, rank); if (T.aq && u && u.n === s.mg.n && T.rec) { r.m = (u.si ? '<i class="trnr">¡Nuevo récord!</i>' : '') + MR.vista(u.id, u.v); if (MR.MARCAS[u.id].r && u.v < 2) r.m = ''; } return r; }
  function resultado0(s, rank) {
    if (s.mg.mode === 'jefe') return { si: !!rank.ok, t: rank.ok ? '¡Cangrejo vencido!' : '¡El cangrejo se escapa!', s: 'Aquí las monedas no cuentan' };
    const tm = s.mg.tm, nm = (ids) => ids.map((id) => s.pl.find((p) => p.id === id)?.nm || '?').join(', ').replace(/, ([^,]*)$/, ' y $1'), pos = Array.isArray(rank.pos) ? rank.pos : rank.map((_, i) => i + 1);
    const h = s.pl.filter((p) => p.ty !== 'bot'), gana = rank.filter((_, i) => pos[i] === 1), i = Math.max(0, rank.findIndex((t) => tm[t].includes(h[0].id))), mio = pos[i], emp = gana.length > 1, g1 = emp ? `Empatan ${nm(gana.flatMap((t) => tm[t]))}` : tm[gana[0]].length > 1 ? `Ganan ${nm(tm[gana[0]])}` : `Gana ${nm(tm[gana[0]])}`;
    if (h.length > 1) return { si: gana.some((t) => tm[t].some((id) => h.some((p) => p.id === id))), t: g1, s: 'Aquí las monedas no cuentan' };
    if (mio === 1) return { si: true, t: emp ? '¡Empate!' : '¡Has ganado!', s: emp ? g1 : 'Aquí las monedas no cuentan' };
    return { si: false, t: tm.length > 2 ? `Has quedado ${mio}.º de ${tm.length}` : 'Has perdido', s: g1 };
  }

  sec.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'trx') atras(); else if (b.dataset.us) usa(b.dataset.us); else if (b.id === 'trdia') { sfx.open(); const r = hoyR(); elige(r.id, r.d); } else if (b.dataset.tr) { sfx.open(); if (b.classList.contains('cer')) g.pack.abre(); else elige(b.dataset.tr); } else if (b.id === 'trqr') g.qrGrande(); else if (b.dataset.echa) { const p = movs().find((x) => x.cid === b.dataset.echa); if (p) g.echar(p); }
  };
  ov.onclick = (e) => {
    if (T.ya) return;
    const b = e.target.closest('button'), quita = () => { sfx.close(); T.res = null; T.ab = false; capa(); };
    if (!b) { if (e.target === ov) quita(); return; }
    if ('x' in b.dataset) quita(); else if ('sig' in b.dataset) { sfx.tap(); elige(L[(L.indexOf(M()) + 1) % L.length].id); } else if (b.id === 'trgo') empieza();
    else if (b.dataset.rol) { T.rol = b.dataset.rol; sfx.toggle(true); ficha(); } else if (b.dataset.lv) { T.lv = +b.dataset.lv; guarda(); sfx.toggle(true); ficha(); } else if (b.dataset.vr) { T.vr = +b.dataset.vr; sfx.toggle(!!T.vr); ficha(); }
  };
  sal.onclick = () => { if (S.st?.tr && !T.ya) { g.unlockAudio(); g.pausa(); } };
  /** Dejarlo a medias (desde el menú de pausa). */
  const deja = () => { if (!S.st?.tr || T.ya) return; T.ya = true; sfx.close(); g.wipe(() => { T.ya = false; const m = g.mg(); if (m) m.stop(); else if (S.st?.tr) fin(S.st, null); }); };
  const candados = () => { const c = g.pack?.cerrados() || []; $('trl').querySelectorAll('[data-tr]').forEach((b) => b.classList.toggle('cer', c.includes(b.dataset.tr))); };
  candados();
  /** Directo al reto del día, para jugarlo en este mismo aparato (desde las misiones). */
  function reto() { S.lob = []; S.st = null; Object.assign(T, { mv: 0, paso: 'lista', cod: '' }); g.show('train'); g.setMusic('sala'); g.keepAwake(); if (MANO) espera(); const r = hoyR(); elige(r.id, r.d); pinta(); sec.scrollTop = 0; }
  return { abre, cierra, pinta, live, fin, deja, candados, reto, arranca, reparte, lejos: () => sec.scrollTop > 90 };
}
