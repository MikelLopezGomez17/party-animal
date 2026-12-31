// Prueba la app en un Android simulado, sin internet (la llama .github/workflows/android.yml):
//  1) la app aloja la sala y dos móviles entran desde el navegador con lo que da la propia app
//  2) la app hace de móvil y se une a otra pantalla (el banco de pruebas): con el QR, escribiendo solo el código y con un enlace
//   node red.cjs <carpeta de docs> <carpeta para las fotos> [abre]     (abre: solo mira que la app instalada arranque)
const { _android, chromium } = require('playwright-core'), cp = require('child_process'), fs = require('fs'), path = require('path');
const [, , DOCS, FOTOS, SOLO] = process.argv, PK = 'com.partyanimal.juego', w = (ms) => new Promise((r) => setTimeout(r, ms)), T0 = Date.now();
const adb = (...a) => cp.execFileSync('adb', a, { maxBuffer: 1e8 }), sh = (c) => adb('shell', c).toString(), di = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + ' s ·', ...a);
const foto = (n) => fs.writeFileSync(path.join(FOTOS, n + '.png'), adb('exec-out', 'screencap', '-p'));
const espera = async (f, ms, que) => { const t = Date.now(); for (;;) { const v = await f().catch(() => null); if (v) return v; if (Date.now() - t > ms) throw new Error('no llega: ' + que); await w(150); } };
const perfil = (nm, an) => ({ nm, an, co: '#ff3d7f', h: 'no', e: 'no', n: 'no' }), errs = [];
const mira = (p, n) => { p.on('pageerror', (e) => errs.push(n + ': ' + e.message)); return p; };
const guarda = (p) => p.evaluate((q) => { for (const [k, v] of Object.entries(q)) localStorage.setItem(k, v); }, { 'pa.lang': '"es"', 'pa.cal': '{"n":"bajo","m":1,"v":4}', 'pa.guia': '{"v":["x"],"fin":1}', 'pa.prof': JSON.stringify(perfil('Pablo', 'gato')), 'pa.inv': JSON.stringify(perfil('Pablo', 'gato')) });

(async () => {
  const [d] = await _android.devices(); sh('settings put secure immersive_mode_confirmations confirmed'); sh(`am start -W -n ${PK}/.MainActivity`);
  const app = async () => mira(await (await d.webView({ pkg: PK })).page(), 'app');
  let a = await app(); await a.waitForSelector('#bPlay', { state: 'visible', timeout: 60000 }); di('la app abre', a.url(), await a.evaluate(() => navigator.userAgent.match(/Chrome\/\d+/)[0] + ' · app ' + PAApp.version() + ' · sabe jugar sin internet: ' + (typeof PAApp.red === 'function')));
  if (SOLO) { foto('8-firmada'); console.log('TODO OK'); process.exit(0); }
  await guarda(a); const casa = a.url().split('?')[0]; await a.goto(casa + '?dbg&gl3'); await a.waitForSelector('#bPlay', { state: 'visible', timeout: 60000 }); foto('1-inicio');

  // ---------- 1) La app aloja ----------
  await a.click('#bPlay'); await a.click('#mjCrea'); await a.click('#mcTab');
  const cod = await espera(() => a.evaluate(() => { const c = document.getElementById('code').textContent; return /^[A-Z0-9]{5}$/.test(c) && c; }), 30000, 'el código');
  await espera(() => a.evaluate(() => /misma wifi/.test(document.getElementById('hstatus').innerText)), 40000, 'el aviso de que no hay internet'); await w(1500); foto('2-sala');
  const qr = await a.evaluate(() => document.getElementById('lobqr').dataset.c); di('sala', cod, '· QR', qr);
  const pu = /:(\d+)\//.exec(qr)[1]; adb('forward', 'tcp:18765', 'tcp:' + pu);
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const movil = async (nom, an) => {
    const cx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-ES', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' });
    await cx.route('**/*', (r) => (/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.request().url()) ? r.continue() : r.abort('internetdisconnected')));
    const p = mira(await cx.newPage(), nom), t = Date.now(); await p.goto(`http://127.0.0.1:18765/${cod}?dbg#yo=${encodeURIComponent(JSON.stringify(perfil(nom, an)))}`, { waitUntil: 'load' }); const ms = Date.now() - t;
    await espera(() => a.evaluate((n) => __pa.S.lob.some((q) => q.nm === n), nom), 25000, nom + ' en la sala'); di(nom, 'dentro: la página tarda', ms, 'ms en cargar'); return p;
  };
  const m = await movil('Lola', 'rana'), n = await movil('Mario', 'pato'); await w(2500); foto('3-dentro');
  await m.click('#crdy'); await n.click('#crdy'); await espera(() => a.evaluate(() => !document.getElementById('bStart').disabled), 15000, 'listos'); await a.evaluate(() => document.getElementById('bStart').click());
  await espera(() => m.evaluate(() => __pa.C.host && __pa.C.host.s && __pa.C.host.s.ph), 40000, 'la partida en el móvil'); await w(8000); foto('4-partida');
  di('partida en marcha · ping', await m.evaluate(() => document.getElementById('cping').innerText), '·', await n.evaluate(() => document.getElementById('cping').innerText));
  // La app se va a segundo plano un rato y vuelve
  sh('input keyevent KEYCODE_HOME'); await w(12000); di('app en segundo plano: el móvil', await m.evaluate(() => [__pa.C.live, __pa.C.bad].join())); sh(`am start -W -n ${PK}/.MainActivity`);
  await espera(() => m.evaluate(() => __pa.C.live && !__pa.C.bad), 25000, 'que el móvil vuelva a ver la pantalla'); di('de vuelta, sigue la partida:', await a.evaluate(() => __pa.S.st.pl.map((q) => q.nm + (q.off ? ' fuera' : '')).join()));
  // Se recarga el juego de la app a mitad de partida
  await a.reload(); await espera(() => a.evaluate(() => __pa.S.mode === 'game' && __pa.S.st), 60000, 'la partida tras recargar'); await espera(() => n.evaluate(() => __pa.C.live && !__pa.C.bad), 30000, 'que los móviles sigan'); await espera(() => a.evaluate(() => !!(__pa.board() && __pa.board().st)), 60000, 'el tablero'); await w(3000); di('recargada, sigue la partida'); foto('5-recargada');
  await a.evaluate(() => { localStorage.removeItem('pa.save'); sessionStorage.clear(); }); await b.close();

  // ---------- 2) La app hace de móvil ----------
  const J = fs.mkdtempSync('/tmp/banco-'); cp.execFileSync('javac', ['-d', J, path.join(__dirname, '../app/src/main/java/com/partyanimal/juego/Red.java'), path.join(__dirname, 'Banco.java')], { stdio: 'inherit' });
  const banco = cp.spawn('java', ['-cp', J, 'com.partyanimal.juego.Banco', DOCS, '8790'], { stdio: 'ignore' }); process.on('exit', () => banco.kill()); await w(1500);
  const b2 = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), cx = await b2.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true, locale: 'es-ES', userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 Chrome/130 Safari/537.36' });
  await cx.route('**/*', (r) => (/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.request().url()) ? r.continue() : r.abort('internetdisconnected')));
  await cx.addInitScript(() => { localStorage.setItem('pa.lang', '"es"'); const B = 'http://127.0.0.1:8790'; window.PAApp = { version: () => 8, listo() {}, empieza() {}, copia: () => false, pon: () => false, activa: () => false, recarga() {}, salir() {}, red(q, x) { const r = new XMLHttpRequest(); r.open('POST', B + '/pide', false); r.send(q + '\n' + x); return r.responseText; } }; new EventSource(B + '/oye').onmessage = (e) => { window.paRed && window.paRed(JSON.parse(e.data)); }; });
  const t = mira(await cx.newPage(), 'pantalla'); await t.goto('http://127.0.0.1:8790/index.html?dbg&gl3', { waitUntil: 'load' }); await t.waitForSelector('#bPlay', { state: 'visible', timeout: 30000 }); await t.click('#bPlay'); await t.click('#mjCrea'); await t.click('#mcTab');
  const c2 = await espera(() => t.evaluate(() => { const c = document.getElementById('code').textContent; return /^[A-Z0-9]{5}$/.test(c) && c; }), 20000, 'el código'); const p2 = await espera(() => t.evaluate(() => PAApp.red('ips', '').match(/"p":(\d+)/)[1]), 5000, 'el puerto');
  const esta = () => t.evaluate(() => __pa.S.lob.some((q) => q.nm === 'Pablo')), sale = async () => { await a.evaluate(() => { document.getElementById('cexit').click(); const s = document.getElementById('csalsi'); if (s) s.click(); }); await espera(async () => !(await esta()), 15000, 'que salga'); await w(500); };
  let x = Date.now(); await a.goto(casa + '?dbg'); await a.waitForSelector('#bPlay', { state: 'visible', timeout: 60000 }); await a.evaluate(([c, r]) => window.paSala(c, r), [c2, '10.0.2.2:' + p2]); await espera(esta, 20000, 'la app en la sala (QR)'); di('con el QR: dentro a los', Date.now() - x, 'ms'); await w(2500); foto('6-mando'); di('ping de la app', await a.evaluate(() => document.getElementById('cping').innerText)); await sale();
  if (p2 === '8765') { await a.evaluate(() => localStorage.removeItem('pa.ctrl')); x = Date.now(); await a.evaluate((c) => window.paSala(c), c2); await espera(esta, 40000, 'la app en la sala (código)'); di('solo con el código: dentro a los', Date.now() - x, 'ms'); await sale(); }
  sh(`am force-stop ${PK}`); x = Date.now(); sh(`am start -W -a android.intent.action.VIEW -d "partyanimal://casa/10.0.2.2:${p2}/${c2}"`); await espera(esta, 60000, 'la app en la sala (enlace)'); di('con el enlace y la app cerrada: dentro a los', Date.now() - x, 'ms'); await w(1500); foto('7-enlace');
  await b2.close();
  const mal = cp.execSync(`adb logcat -d -b crash | grep -A12 "${PK}" | head -40 || true`).toString(); if (mal.trim()) errs.push('la app se ha caído:\n' + mal);
  console.log(errs.length ? 'ERRORES\n' + [...new Set(errs)].join('\n') : 'TODO OK'); process.exit(errs.length ? 1 : 0);
})().catch((e) => { console.log('FALLO', e.message); try { foto('fallo'); console.log(cp.execSync(`adb logcat -d -t 400 | grep -iE "chromium|${PK}|AndroidRuntime" | tail -40`).toString()); } catch { /* */ } process.exit(1); });
setTimeout(() => { console.log('TIEMPO'); try { foto('tiempo'); } catch { /* */ } process.exit(2); }, 9 * 60e3).unref();
