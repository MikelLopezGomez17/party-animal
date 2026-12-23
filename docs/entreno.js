// Entrenamiento: probar cualquier minijuego con bots, sin tablero ni esperas. Se elige el papel (malo, bueno, en pareja…),
// la dificultad de los bots y la versión. Se juega en este mismo aparato (el juego a un lado y el mando al otro) o con el
// móvil de mando, igual que en una partida.
import { MINIGAMES, trainGame } from './rules.js';
import { ctrlMinigame, ponAqui } from './minigames.js';

const CSS = `
#train{flex-direction:column;align-items:center;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 12px 24px;background:linear-gradient(#7fd0ff,#dff6ff 70%)}
.trbox{width:min(1040px,100%);display:grid;gap:14px;padding:16px}
.trh{display:flex;align-items:center;gap:12px}.trh h2{margin:0;flex:1;font-size:clamp(22px,5vw,30px)}
.trm{display:grid;gap:8px}.trm .seg .chip.on,.trr .chip.on{background:var(--yellow);color:var(--ink)}.trm h3,.trr h3{margin:0;font:400 17px "Lilita One",sans-serif}
.trsala{display:flex;align-items:center;gap:14px;padding:10px 12px;border:3px solid var(--ink);border-radius:16px;background:#fff}.trsala[hidden]{display:none}
.trsala .qrbox{width:104px;flex:none}.trsala>div{display:grid;gap:3px;min-width:0}.trsala b{font:400 30px/1 "Lilita One",sans-serif;letter-spacing:3px}.trsala small{font:800 13px/1.3 Nunito,sans-serif;color:#4a4870}
#train .mgc i{display:none}
#trd .trdb{width:min(620px,100%);display:grid;gap:12px;align-content:start}
.trt{display:grid;grid-template-columns:minmax(120px,200px) 1fr;gap:12px;align-items:center}.trt img{width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border:3px solid var(--ink);border-radius:14px;display:block}
.trt p{margin:0;font:700 14px/1.35 Nunito,sans-serif}
.trr{display:grid;gap:8px}.trr .mode{grid-template-columns:1fr}.trr .mode b{font-size:17px}.trr .modes.uno{grid-template-columns:1fr}
.trres{display:grid;justify-items:center;gap:2px;padding:10px 12px;border:3px solid var(--ink);border-radius:16px;background:#e4e6f2;text-align:center}.trres.si{background:var(--yellow)}.trres[hidden]{display:none}
.trres b{font:400 26px/1.1 "Lilita One",sans-serif}.trres small{font:800 14px Nunito,sans-serif}
.trdos{display:grid;grid-template-columns:1fr 1fr;gap:10px}.trdos .btn{padding-inline:8px}
#trsal{position:fixed;z-index:45;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));display:none;min-height:34px;padding:2px 12px;border:3px solid var(--ink);border-radius:12px;background:#fff;font:400 15px "Lilita One",sans-serif;color:var(--ink);box-shadow:0 3px 0 var(--ink)}
body.entre #trsal{display:block}
body.entre #ginfo,body.entre #gcorner,body.entre #rside,body.entre #msg,body.entre #cinefx{display:none!important}
/* Un solo aparato: el juego y el mando se reparten la pantalla */
body.aqui{--mdo:44%}
body.aqui .mgx{bottom:var(--mdo)}
body.aqui #cmg{top:calc(100% - var(--mdo));border-top:4px solid #1d1b3a}
body.aqui #cmg .cmgt{padding:3px 8px 3px 102px!important;min-height:42px}body.aqui #cmrot,body.aqui #cmg .pingv{display:none}
body.aqui .mgx .help{white-space:normal;width:max-content;max-width:94%;text-align:center;font-size:12px;line-height:1.2;bottom:6px}
body.aqui #trsal{top:calc(100% - var(--mdo) + 7px);left:8px;min-height:30px;font-size:14px;border-width:2px;box-shadow:0 2px 0 var(--ink)}
@media (orientation:landscape){
  body.aqui{--mdo:clamp(250px,38vw,460px)}
  body.aqui .mgx{bottom:0;right:var(--mdo)}
  body.aqui #cmg{top:0;left:auto;width:var(--mdo);border-top:0;border-left:4px solid #1d1b3a}
  body.aqui #trsal{top:7px;left:auto;right:calc(var(--mdo) - 98px)}
}
@media (max-width:760px),(max-height:520px){body.aqui .mgx .hud{zoom:.74}}
body.aqui .mgx .cnsg .cnbd{font-size:clamp(11px,1.6vw,20px)}
@media (max-width:370px){.trr .seg{gap:6px}.trr .seg .chip{padding-inline:3px;font-size:13px}}
@media (max-width:560px){.trt{grid-template-columns:112px 1fr}.trt p{font-size:13px}.trsala .qrbox{width:84px}}
`;
const LV = ['Fáciles', 'Normales', 'Difíciles'];

export function monta(g) {
  const { $, esc, S, sfx, store } = g;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const sec = document.createElement('section'); sec.id = 'train'; sec.className = 'screen';
  sec.innerHTML = `<div class="trbox panel"><div class="trh"><button class="btn small" id="trx" aria-label="Volver">← Volver</button><h2>Entrenamiento</h2></div>
    <div class="trm"><h3>¿Con qué juegas?</h3><div class="seg"><button class="chip" data-mv="0">Esta pantalla<br><small>Juego y mando juntos</small></button><button class="chip" data-mv="1">Mi móvil<br><small>Hace de mando</small></button></div>
    <div class="trsala" id="trsala" hidden><button class="qrbox" id="trqr" aria-label="Código QR para unirse" hidden></button><div><small id="trcomo"></small><b id="trcod"></b><div class="status" id="trst"><i></i><span></span></div><small id="trquien"></small></div></div></div>
    <h3 style="margin:0">Elige un minijuego</h3><div class="mgcards" id="trl"></div></div>`;
  document.body.append(sec);
  const ov = document.createElement('div'); ov.className = 'over'; ov.id = 'trd';
  ov.innerHTML = '<div class="wrap panel optbox trdb" role="dialog" aria-modal="true" aria-labelledby="trnm"></div>';
  const sal = document.createElement('button'); sal.id = 'trsal'; sal.type = 'button'; sal.textContent = '← Dejarlo';
  document.body.append(ov, sal);
  const box = ov.firstElementChild, L = MINIGAMES.filter((m) => !m.wip);
  const sv = store.get('pa.tr') || {}, T = { mv: sv.mv === 1 ? 1 : 0, lv: [0, 1, 2].includes(sv.lv) ? sv.lv : 1, vr: 0, id: '', rol: '', res: null, pub: null, yo: '', q: 0, n: 0, ya: false };
  const guarda = () => store.set('pa.tr', { mv: T.mv, lv: T.lv });
  $('trl').innerHTML = L.map((m) => `<button class="mgc on" data-tr="${m.id}"><img src="./img/mini/${m.id}.png" alt="" width="320" height="200" loading="lazy"><b>${esc(m.nm)}</b><small>${esc(m.br)}</small><span class="mgmd">${m.md.map((x) => `<em class="m${x}">${g.MD_NM[x]}</em>`).join('')}</span></button>`).join('');

  // Quién juega: tú en este aparato, o los móviles que estén conectados
  const quien = () => (T.mv ? S.lob.filter((p) => p.ty === 'remote' && g.online(p.cid)) : [{ ...g.yo(), id: 'yo', ty: 'aqui' }]);
  // Los papeles que se pueden elegir en cada minijuego
  function papeles(m, h) {
    const l = [], n = h.length, solo = n < 2, mas = (k) => (k ? ` y ${k === 1 ? 'un bot' : `${k} bots`}` : '');
    if (m.md.includes('todos')) l.push(['todos', 'Todos contra todos', solo ? 'Tú contra 3 bots' : n < 4 ? `Vosotros${mas(4 - n)}` : 'Los cuatro']);
    if (m.md.includes('2v2')) {
      if (n > 2) l.push(['par', 'Por parejas', n === 3 ? 'Vosotros y un bot' : 'Dos contra dos']);
      else { l.push(['par', solo ? 'En pareja' : 'Juntos', solo ? 'Tú y un bot contra dos bots' : 'Vosotros dos contra dos bots']); if (!solo) l.push(['riv', 'Rivales', 'Cada uno con un bot de pareja']); }
    }
    if (m.md.includes('1vN')) {
      const [malo, bueno] = m.ro || ['el malo', 'de los buenos'];
      if (solo) l.push([h[0]?.id || 'yo', 'Ser el malo', `Haces de ${malo.replace(/^el /, '')}, tú solo contra 3 bots`], ['bueno', 'Ser de los buenos', `Haces de ${bueno}, con 2 bots contra ${malo}`]);
      else { for (const p of h) l.push([p.id, `${p.nm} es el malo`, `Hace de ${malo.replace(/^el /, '')}`]); if (n < 4) l.push(['bueno', 'El malo es un bot', 'Vais todos juntos contra él']); }
    }
    return l;
  }
  const M = () => L.find((m) => m.id === T.id);

  function pinta() {
    sec.querySelectorAll('[data-mv]').forEach((b) => { const y = +b.dataset.mv === T.mv; b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); });
    $('trsala').hidden = !T.mv;
    if (T.mv) {
      $('trcod').textContent = S.code; g.qr();
      $('trcomo').textContent = g.conQr() ? 'Escanea el QR con el móvil o escribe el código en «Unirme a una partida»' : 'En el móvil: «Jugar», «Unirme a una partida» y este código';
      const q = quien(); $('trquien').textContent = q.length ? `Dentro: ${q.map((p) => p.nm).join(', ')}` : 'Esperando tu móvil…';
    }
    if (ov.classList.contains('on')) ficha();
  }
  function ficha() {
    const m = M(), h = quien(), l = papeles(m, h), r = T.res;
    if (!l.some((x) => x[0] === T.rol)) T.rol = l[0][0];
    box.innerHTML = `<div class="hhead"><h2 id="trnm">${esc(m.nm)}</h2><button class="btn small" data-x>Cerrar</button></div>
      <div class="trres${r?.si ? ' si' : ''}"${r ? '' : ' hidden'}><b>${esc(r?.t)}</b><small>${esc(r?.s)}</small></div>
      <div class="trt"><img src="./img/mini/${m.id}.png" alt=""><p>${esc(m.ph)}</p></div>
      <div class="trr"><h3>Tu papel</h3><div class="modes${l.length < 2 ? ' uno' : ''}">${l.map(([k, a, b]) => `<button class="mode${k === T.rol ? ' on' : ''}" data-rol="${esc(k)}" aria-pressed="${k === T.rol}"><b>${esc(a)}</b><small>${esc(b)}</small></button>`).join('')}</div></div>
      <div class="trr"><h3>Bots</h3><div class="seg">${LV.map((x, i) => `<button class="chip${i === T.lv ? ' on' : ''}" data-lv="${i}" aria-pressed="${i === T.lv}">${x}</button>`).join('')}</div></div>
      ${m.vr ? `<div class="trr"><h3>Versión</h3><div class="seg"><button class="chip${T.vr ? '' : ' on'}" data-vr="0" aria-pressed="${!T.vr}">Normal</button><button class="chip${T.vr ? ' on' : ''}" data-vr="1" aria-pressed="${!!T.vr}">Sorpresa: ${esc(m.vr.nm)}</button></div></div>` : ''}
      <button class="btn pink" id="trgo"${h.length ? '' : ' disabled'}>${h.length ? (r ? 'Jugar otra vez' : '¡Empezar!') : 'Une tu móvil para empezar'}</button>
      ${r ? '<div class="trdos"><button class="btn" data-x>Elegir otro</button><button class="btn" data-sig>Siguiente</button></div>' : ''}`;
  }
  const elige = (id) => { T.id = id; T.rol = ''; T.vr = 0; T.res = null; ficha(); ov.classList.add('on'); box.scrollTop = 0; };

  function abre() {
    S.lob = []; S.st = null; T.res = null;
    g.show('train'); g.setMusic('sala'); g.keepAwake();
    if (T.mv) g.abreSala();
    pinta(); sec.scrollTop = 0;
  }
  function cierra() { ov.classList.remove('on'); g.cierraSala(); g.renderHome(true); }
  function empieza() {
    const h = quien(); if (!h.length || T.ya) return;
    T.ya = true; sfx.start(); g.keepAwake();
    const pl = h.slice(0, 4).map((p) => ({ ...p })), nb = g.nombres.filter((n) => !pl.some((p) => p.nm === n));
    while (pl.length < 4) pl.push({ ...g.bot(nb.shift(), pl.map((p) => p.co)), id: 'b' + pl.length, ty: 'bot' });
    const s = trainGame(pl, { id: T.id, rol: T.rol, vr: T.vr, lv: T.lv, n: (T.n = Math.max(T.n + 1, Math.floor(Date.now() / 1000) % 1e7)) });
    g.wipe(() => {
      S.st = s; S.re = null; T.yo = T.mv ? '' : 'yo'; T.ya = false;
      ponAqui(!T.mv); T.pub = JSON.parse(JSON.stringify(g.publicState(s)));
      ov.classList.remove('on'); document.body.classList.add('entre'); document.body.classList.toggle('aqui', !T.mv);
      g.show('game'); g.presencia(); g.bucle();
      g.corre(); live();
    });
  }
  // El mando en esta misma pantalla. Las pulsaciones llegan al juego directamente, sin pasar por la sala.
  const manda = (mi) => { const x = { ...mi, sq: ++T.q }; queueMicrotask(() => { if (S.st?.tr && x.g === S.st.mg.n) g.mg()?.input(T.yo, x); }); };
  function live() {
    if (!S.st?.tr || !T.yo || !g.mg()) return;
    try { ctrlMinigame(T.pub, T.pub.pl.find((p) => p.id === T.yo), S.mgl ? JSON.parse(JSON.stringify(S.mgl)) : null, manda, () => g.mg()?.skip(T.yo)); } catch (e) { console.warn(e); }
  }
  // Se acabó (o se ha dejado a medias: rank = null). La cortina está echada: se vuelve a la ficha del minijuego con el resultado.
  function fin(s, rank) {
    if (S.st !== s) return;
    ctrlMinigame(null); ponAqui(false); document.body.classList.remove('entre', 'aqui');
    g.limpia(); T.yo = ''; T.pub = null;
    T.res = rank ? resultado(s, rank) : null;
    g.show('train'); g.setMusic('sala'); g.presencia(); pinta(); ficha(); ov.classList.add('on'); box.scrollTop = 0;
    if (T.res) setTimeout(() => (T.res?.si ? sfx.win() : sfx.good()), 500);
  }
  function resultado(s, rank) {
    const tm = s.mg.tm, nm = (ids) => ids.map((id) => s.pl.find((p) => p.id === id)?.nm || '?').join(', ').replace(/, ([^,]*)$/, ' y $1'), pos = Array.isArray(rank.pos) ? rank.pos : rank.map((_, i) => i + 1);
    const h = s.pl.filter((p) => p.ty !== 'bot'), gana = rank.filter((_, i) => pos[i] === 1), i = rank.findIndex((t) => tm[t].includes(h[0].id)), mio = pos[i], emp = gana.length > 1, g1 = emp ? `Empatan ${nm(gana.flatMap((t) => tm[t]))}` : tm[gana[0]].length > 1 ? `Ganan ${nm(tm[gana[0]])}` : `Gana ${nm(tm[gana[0]])}`;
    if (h.length > 1) return { si: gana.some((t) => tm[t].some((id) => h.some((p) => p.id === id))), t: g1, s: 'Aquí las monedas no cuentan' };
    if (mio === 1) return { si: true, t: emp ? '¡Empate!' : '¡Has ganado!', s: emp ? g1 : 'Aquí las monedas no cuentan' };
    return { si: false, t: tm.length > 2 ? `Has quedado ${mio}.º de ${tm.length}` : 'Has perdido', s: g1 };
  }

  sec.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'trx') { sfx.close(); cierra(); } else if (b.dataset.tr) { sfx.open(); elige(b.dataset.tr); } else if (b.dataset.mv && +b.dataset.mv !== T.mv) {
      T.mv = +b.dataset.mv; sfx.toggle(!!T.mv); guarda(); if (T.mv) g.abreSala(); else g.cierraSala(); pinta();
    }
  };
  ov.onclick = (e) => {
    if (T.ya) return;
    const b = e.target.closest('button'), quita = () => { sfx.close(); T.res = null; ov.classList.remove('on'); };
    if (!b) { if (e.target === ov) quita(); return; }
    if ('x' in b.dataset) quita(); else if ('sig' in b.dataset) { sfx.tap(); elige(L[(L.indexOf(M()) + 1) % L.length].id); } else if (b.id === 'trgo') empieza();
    else if (b.dataset.rol) { T.rol = b.dataset.rol; sfx.toggle(true); ficha(); } else if (b.dataset.lv) { T.lv = +b.dataset.lv; guarda(); sfx.toggle(true); ficha(); } else if (b.dataset.vr) { T.vr = +b.dataset.vr; sfx.toggle(!!T.vr); ficha(); }
  };
  sal.onclick = () => { if (!S.st?.tr || T.ya) return; T.ya = true; sfx.close(); g.wipe(() => { T.ya = false; const m = g.mg(); if (m) m.stop(); else if (S.st?.tr) fin(S.st, null); }); };
  return { abre, cierra, pinta, live, fin };
}
