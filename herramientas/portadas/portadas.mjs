// Portadas de los reels de CoCo Party (1080×1920).
//   node herramientas/portadas/portadas.mjs              todas          → salida/<id>-<es|en>.jpg
//   node herramientas/portadas/portadas.mjs lava karts   solo esas
// Las hechas se suben a la rama «reels» con ese mismo nombre, sin tocar el «v» de reels.json (si cambia, el Taller pone el vídeo por revisar).
// Además deja salida/_cuadricula.jpg: cómo quedan juntas en el perfil de TikTok (recorte 3:4), para revisarlas de un vistazo.
//
// Un reel nuevo: guarda su foto en fotos/<id>.jpg y añade una línea a portadas.json con los dos titulares:
//   "globos": {"es": ["Nombre del juego", "Línea blanca", "Línea amarilla"], "en": ["Game name", "White line", "Yellow line"]}
//   Si una línea es larga se puede partir añadiendo otra más; de la segunda en adelante van en amarillo.
// Opcional, para encuadrar:
//   "cara": [x, y, alto]   centro y altura de la cabeza en la foto, en píxeles: la acerca y la pone siempre en el mismo sitio
//   "alto": 620            cuánto mide la cabeza en la portada
//   "luz": 1.2             aclara la foto · "foto": "otra.jpg" (o "foto-en", solo para el inglés) · "encima": "adornos/x.png" (1080×1920 con transparencia)
// Si a la foto le falta imagen por algún lado, se alarga su borde: nunca queda una franja vacía.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), en = (...f) => path.join(AQUI, ...f);
const trae = () => { for (const d of [import.meta.url, '/opt/node22/lib/node_modules/', '/opt/']) try { return createRequire(d)('playwright'); } catch { /* */ } throw new Error('Falta Playwright: npm i playwright'); };
const MIMO = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ttf': 'font/ttf' };
const b64 = (f) => `data:${MIMO[path.extname(f).toLowerCase()]};base64,${fs.readFileSync(f).toString('base64')}`;
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

const CARA_Y = 635, CARA_ALTO = 620;          // dónde queda la cabeza
const TITULAR = { ancho: 960, alto: 455, abajo: 1555, max: 250 };   // el titular acaba antes del contador de visitas de TikTok

const datos = JSON.parse(fs.readFileSync(en('portadas.json'), 'utf8')), pide = process.argv.slice(2), ids = Object.keys(datos).filter((i) => !pide.length || pide.includes(i));
for (const i of pide) if (!datos[i]) throw new Error(`«${i}» no está en portadas.json`);
fs.mkdirSync(en('salida'), { recursive: true });
const b = await trae().chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.setContent(`<style>@font-face{font-family:L;src:url(${b64(en('adornos/LilitaOne.ttf'))})}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;position:relative;font-family:L;background:#211a3a}
#f,#e,#s{position:absolute;inset:0;width:1080px;height:1920px}#s{background:linear-gradient(to top,rgba(24,14,50,.82),rgba(24,14,50,.5) 20%,rgba(24,14,50,.26) 38%,rgba(24,14,50,0) 52%)}
#t{position:absolute;left:0;width:1080px;text-align:center;transform:rotate(-3deg)}
#j{display:inline-block;font-size:56px;line-height:1.1;color:#241a45;background:#ffd23f;border:8px solid #241a45;border-radius:60px;padding:8px 40px 12px;margin-bottom:12px;position:relative;z-index:1}
.l{display:block;width:max-content;margin:0 auto;line-height:.96;color:#fff;-webkit-text-stroke:.125em #241a45;paint-order:stroke fill;filter:drop-shadow(0 .045em 0 #241a45)}.l.z{color:#ffd23f}</style>
<canvas id=f width=1080 height=1920></canvas><img id=e><div id=s></div><div id=t><span id=j></span></div>`);
await p.evaluate(() => document.fonts.load('100px L'));

const aviso = [];
for (const id of ids) {
  const d = datos[id]; let puesta = '';
  const pinta = (foto) => p.evaluate(async ({ foto, encima, cara, alto, luz, CARA_Y }) => {
    const W = 1080, H = 1920, im = new Image(); im.src = foto; await im.decode();
    const cubre = Math.max(W / im.width, H / im.height), k = cara ? alto / cara[2] : cubre;
    let x = cara ? W / 2 - cara[0] * k : (W - im.width * k) / 2, y = cara ? CARA_Y - cara[1] * k : (H - im.height * k) / 2;
    const w = im.width * k, h = im.height * k;
    if (w >= W) x = Math.min(0, Math.max(W - w, x)); if (h >= H && y > 0 && y < 40) y = 0;
    const lona = (a, c) => { const q = document.createElement('canvas'); q.width = a; q.height = c; const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; return [q, g]; };
    // De cada píxel de la portada, qué punto de la foto le toca. En los lados donde falta, el borde se estira poco a poco
    const mapa = (n, ini, largo) => {
      const a = Math.max(0, ini), z = Math.max(0, n - ini - largo), banda = (falta) => Math.min(largo * 0.2, Math.max(90, falta * 0.9));
      const tira = (u, falta) => { const B = banda(falta), T = B + falta, e = Math.min(2, 0.92 * T / falta); return T * u - falta * u ** e; };   // u: 0 donde la foto ya va normal, 1 en el filo
      return (o) => {
        if (a && o < a + banda(a)) return banda(a) - tira(1 - o / (a + banda(a)), a);
        if (z && o > n - z - banda(z)) return largo - banda(z) + tira(1 - (n - o) / (z + banda(z)), z);
        return o - ini;
      };
    };
    const [q0, g0] = lona(Math.round(w), Math.round(h)); g0.drawImage(im, 0, 0, q0.width, q0.height);
    const [q1, g1] = lona(q0.width, H), my = mapa(H, y, h); for (let o = 0; o < H; o++) { const s = my(o), t = my(o + 1); g1.drawImage(q0, 0, Math.min(h - 1, Math.max(0, s)), q0.width, Math.max(0.2, Math.min(t, h) - s), 0, o, q0.width, 1); }
    const f = document.getElementById('f'), g = f.getContext('2d'), mx = mapa(W, x, w); g.clearRect(0, 0, W, H);
    for (let o = 0; o < W; o++) { const s = mx(o), t = mx(o + 1); g.drawImage(q1, Math.min(w - 1, Math.max(0, s)), 0, Math.max(0.2, Math.min(t, w) - s), H, o, 0, 1, H); }
    if (k > 1.2) {   // la foto ampliada se queda blanda: se le devuelve el filo
      const [q2, g2] = lona(W, H); g2.filter = `blur(${(k * 1.1).toFixed(1)}px)`; g2.drawImage(f, 0, 0); const A = g.getImageData(0, 0, W, H), B = g2.getImageData(0, 0, W, H).data, D = A.data;
      for (let i = 0; i < D.length; i++) if (i % 4 < 3) D[i] += (D[i] - B[i]) * 0.7; g.putImageData(A, 0, 0);
    }
    f.style.filter = `saturate(1.15) contrast(1.05) brightness(${luz})`;
    const e = document.getElementById('e'); e.hidden = !encima; if (encima) { e.src = encima; await e.decode(); }
  }, { foto: b64(en('fotos', foto)), encima: d.encima && b64(en(d.encima)), cara: d.cara, alto: d.alto || CARA_ALTO, luz: d.luz || 1, CARA_Y });
  for (const l of ['es', 'en']) {
    if (!d[l]) continue;
    const foto = d['foto-' + l] || d.foto || id + '.jpg'; if (foto !== puesta) { await pinta(foto); puesta = foto; }
    const r = await p.evaluate(({ tx, T }) => {
      const t = document.getElementById('t'); document.getElementById('j').innerHTML = tx[0]; document.querySelectorAll('.l').forEach((e) => e.remove());
      const ls = tx.slice(1).map((_, i) => { const e = document.createElement('span'); e.className = i ? 'l z' : 'l'; t.append(e); return e; });
      const tam = ls.map((e, i) => { e.innerHTML = tx[i + 1]; e.style.fontSize = '100px'; return Math.min(T.max, 100 * T.ancho / (e.offsetWidth + 12)); });
      const pone = (k) => ls.forEach((e, i) => { e.style.fontSize = tam[i] * k + 'px'; }); pone(1);
      const alto = ls.reduce((s, e) => s + e.offsetHeight, 0); if (alto > T.alto) pone(T.alto / alto);
      t.style.top = T.abajo - t.offsetHeight + 'px'; const R = t.getBoundingClientRect(); return { y0: Math.round(R.top), y1: Math.round(R.bottom), px: ls.map((e) => Math.round(parseFloat(e.style.fontSize))) };
    }, { tx: d[l].map(esc), T: TITULAR });
    if (r.y0 < 240 || r.y1 > 1680) aviso.push(`${id}-${l}: el titular se sale del 3:4`);
    await p.screenshot({ path: en('salida', `${id}-${l}.jpg`), type: 'jpeg', quality: 90 });
    console.log(`${id}-${l}`.padEnd(12), 'titular', r.y0, '-', r.y1, ' letra', r.px.join(' / '));
  }
}
// La cuadrícula del perfil: tres por fila, con el recorte 3:4
const q = await b.newPage({ viewport: { width: 1500, height: 900 } }), todas = Object.keys(datos), tabla = (l) => `<div class=g>${todas.filter((i) => fs.existsSync(en('salida', `${i}-${l}.jpg`))).map((i) => `<img src="${b64(en('salida', `${i}-${l}.jpg`))}">`).join('')}</div>`;
await q.setContent(`<style>body{margin:0;background:#fff;display:flex;gap:30px;width:max-content;padding:15px}.g{display:grid;grid-template-columns:repeat(3,240px);gap:3px;align-content:start}img{width:240px;height:320px;object-fit:cover;display:block}</style>${tabla('es')}${tabla('en')}`);
await q.screenshot({ path: en('salida', '_cuadricula.jpg'), type: 'jpeg', quality: 90, fullPage: true });
await b.close(); for (const a of aviso) console.log('OJO:', a);
