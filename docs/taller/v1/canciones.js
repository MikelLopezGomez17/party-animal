// Música personalizada: canciones MP3 o WAV que añade quien juega, desde Opciones, y que suenan en «Bailarín profesional».
// Se guardan solo en este aparato (IndexedDB) y no se mandan a ningún sitio: ni a los móviles, ni a la sala, ni a la web.
// De cada canción se saca una vez su «dibujo» de golpes (86 medidas por segundo, todos los sonidos y solo los graves) y su
// ritmo. Con eso, en cada partida se elige un trozo con marcha y se colocan las flechas encima de los golpes.
export const MAX_MB = 30, MAX_WAV = 80, MIN_S = 30, MAX_S = 600;
const SR = 22050, HOP = 256, WIN = 1024, FPS = SR / HOP;
const LEAD = 0.033;                                     // s entre el comienzo de la ventana en la que salta un golpe y el golpe (medido con golpes de prueba)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Ajuste: música original o personalizada ----------
const KEY = 'pa.musica';
export const ownMusic = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return mem.own; } };
export function setOwnMusic(on) { mem.own = !!on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* sin almacenamiento */ } }

// ---------- Almacén ----------
// Dos cajones: «fichas» (nombre, ritmo y golpes) y «datos» (el archivo). Si el navegador no deja guardar, se queda en memoria.
const mem = { own: false, on: false, fichas: new Map(), datos: new Map() };
let dbP = null;
const abre = () => (dbP ||= new Promise((res) => {
  try {
    const r = indexedDB.open('pa-musica', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fichas', { keyPath: 'id' }); r.result.createObjectStore('datos'); };
    r.onsuccess = () => res(r.result);
    r.onerror = r.onblocked = () => { mem.on = true; res(null); };
  } catch { mem.on = true; res(null); }
}));
export const soloMemoria = () => mem.on;
const hecho = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error || new Error('almacén')); });
const pide = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
export async function lista() {
  const db = await abre();
  const l = db ? await pide(db.transaction('fichas').objectStore('fichas').getAll()).catch(() => []) : [...mem.fichas.values()];
  return l.sort((a, b) => a.ts - b.ts);
}
async function guarda(f, datos) {
  const db = await abre();
  if (!db) { mem.fichas.set(f.id, f); mem.datos.set(f.id, datos); return; }
  const tx = db.transaction(['fichas', 'datos'], 'readwrite');
  tx.objectStore('fichas').put(f); tx.objectStore('datos').put(datos, f.id);
  await hecho(tx);
}
export async function borra(id) {
  const db = await abre();
  if (!db) { mem.fichas.delete(id); mem.datos.delete(id); return; }
  const tx = db.transaction(['fichas', 'datos'], 'readwrite');
  tx.objectStore('fichas').delete(id); tx.objectStore('datos').delete(id);
  await hecho(tx);
}
async function datosDe(id) {
  const db = await abre();
  return db ? pide(db.transaction('datos').objectStore('datos').get(id)) : mem.datos.get(id);
}

// ---------- Añadir ----------
// «Toma_-_Justin_Quiles.mp3» → «Toma - Justin Quiles»
export const nombre = (f) => {
  const n = String(f).replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_+/g, ' ').replace(/[([][^)\]]*(official|oficial|video|vídeo|audio|lyric|letra|kbps|\bhd\b|\b4k\b|prod)[^)\]]*[)\]]/gi, '')
    .replace(/^\d{1,2}\s*[.\-)]\s*/, '').replace(/\s+/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  return (n || 'Canción').slice(0, 60);
};
const decodifica = (buf, sr) => new Promise((res, rej) => {
  const c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, sr);
  const p = c.decodeAudioData(buf, res, rej);   // los Safari antiguos solo entienden la forma con dos funciones
  p?.then?.(res, rej);
});
// Lo que dura, sin abrir el archivo entero (uno larguísimo llenaría la memoria)
const duracion = (blob) => new Promise((res) => {
  const a = document.createElement('audio'), u = URL.createObjectURL(blob);
  const fin = (d) => { clearTimeout(t); URL.revokeObjectURL(u); a.removeAttribute('src'); res(d); };
  const t = setTimeout(() => fin(0), 5000);
  a.preload = 'metadata'; a.onloadedmetadata = () => fin(Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => fin(0);
  a.src = u;
});
const esMp3 = (f, b) => /\.mp3$/i.test(f.name || '') || /^audio\/(x-)?(mpeg|mp3)$/i.test(f.type || '') || (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2);
// ---------- WAV ----------
// Un WAV va sin comprimir: se lee aquí, a trozos, en vez de abrirlo entero (uno de 80 MB ocuparía cientos de megas de memoria).
// Devuelve cómo está grabado, false si es un WAV comprimido (no se sabe leer) o null si no es un WAV.
async function cabWav(bl) {
  const lee = async (a, n) => new DataView(await bl.slice(a, a + n).arrayBuffer()), id = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  let d = await lee(0, 12), w = null;
  if (d.byteLength < 12 || id(d, 0) !== 'RIFF' || id(d, 8) !== 'WAVE') return null;
  for (let p = 12, k = 0; p + 8 <= bl.size && k < 200; k++) {
    d = await lee(p, 48);
    const q = id(d, 0), n = d.getUint32(4, true);
    if (q === 'fmt ' && d.byteLength >= 24) {
      let f = d.getUint16(8, true);
      if (f === 0xfffe && d.byteLength >= 34) f = d.getUint16(32, true);   // formato «extendido»: el de verdad va más adelante
      w = { f, ch: d.getUint16(10, true), sr: d.getUint32(12, true), bl: d.getUint16(20, true), bits: d.getUint16(22, true) };
    } else if (q === 'data') {
      if (!w || !w.ch || !(w.sr >= 4000 && w.sr <= 400000) || !(w.f === 1 ? [8, 16, 24, 32] : w.f === 3 ? [32, 64] : []).includes(w.bits) || w.bl !== (w.ch * w.bits) / 8) return false;
      w.a = p + 8;
      w.n = Math.floor(Math.min(n || Infinity, bl.size - w.a) / w.bl);   // (algunos programas dejan el tamaño a cero o al máximo)
      return w;
    }
    p += 8 + n + (n & 1);
  }
  return false;
}
// Un bloque de sonido tal cual viene en el archivo → números de -1 a 1 (salta de canal en canal, de «ch» en «ch»)
function aFloat(buf, w, c, m) {
  const o = new Float32Array(m), ch = w.ch;
  if (w.bits === 16) { const v = new Int16Array(buf); for (let i = 0, k = c; i < m; i++, k += ch) o[i] = v[k] / 32768; } else if (w.bits === 24) {
    const v = new Uint8Array(buf), s = ch * 3; for (let i = 0, k = c * 3; i < m; i++, k += s) o[i] = ((v[k] << 8 | v[k + 1] << 16 | v[k + 2] << 24) >> 8) / 8388608;
  } else if (w.bits === 8) { const v = new Uint8Array(buf); for (let i = 0, k = c; i < m; i++, k += ch) o[i] = (v[k] - 128) / 128; } else {
    const v = w.f === 1 ? new Int32Array(buf) : w.bits === 64 ? new Float64Array(buf) : new Float32Array(buf), e = w.f === 1 ? 1 / 2147483648 : 1;
    for (let i = 0, k = c; i < m; i++, k += ch) o[i] = v[k] * e;
  }
  return o;
}
// Lee n muestras desde la «a» y las deja en «cana» canales a otra velocidad, haciendo la media de las que caen en cada una
async function leeWav(bl, w, a, n, cana, sr, avance = () => {}) {
  const r = w.sr / sr, N = Math.floor(n / r), out = Array.from({ length: cana }, () => new Float32Array(N)), paso = Math.max(1, Math.floor(4194304 / w.bl));
  const est = out.map(() => ({ j: 0, pos: 0, ac: 0 }));
  const trozo = (k) => (k < n ? bl.slice(w.a + (a + k) * w.bl, w.a + (a + Math.min(n, k + paso)) * w.bl).arrayBuffer() : null);
  let sig = trozo(0);
  for (let k = 0; k < n; k += paso) {
    const m = Math.min(paso, n - k), buf = await sig;
    if (buf.byteLength < m * w.bl) throw new Error('A medias');
    sig = trozo(k + paso);   // mientras se trabaja con uno, se va leyendo el siguiente
    const x = [aFloat(buf, w, 0, m)];
    if (w.ch > 1) x.push(aFloat(buf, w, 1, m));
    if (cana < 2 && x[1]) { const p = x[0], q = x[1]; for (let i = 0; i < m; i++) p[i] = (p[i] + q[i]) / 2; }
    for (let c = 0; c < cana; c++) {
      const d = x[c] || x[0], o = out[c];
      if (r === 1) { o.set(d.subarray(0, Math.min(m, N - k)), k); continue; }
      let { j, pos, ac } = est[c], B = (j + 1) * r;
      for (let i = 0; i < m && j < N; i++) {
        const f = k + i + 1, v = d[i];
        while (B <= f && j < N) { o[j] = (ac + v * (B - pos)) / r; ac = 0; pos = B; j++; B = (j + 1) * r; }
        ac += v * (f - pos); pos = f;
      }
      est[c] = { j, pos, ac };
    }
    avance(k / n);
  }
  return out;
}
// Añade un archivo. Devuelve la ficha o lanza un Error con el motivo escrito para quien juega.
export async function agrega(file, avance = () => {}) {
  const mb = file.size / 1048576;
  let w, datos;
  try {
    w = await cabWav(file);
    if (!w && !esMp3(file, new Uint8Array(await file.slice(0, 4).arrayBuffer()))) w = w === false || /\.wav$/i.test(file.name || '') ? 'mal' : 'no';
  } catch { throw new Error('No se ha podido leer el archivo'); }
  if (w === 'no') throw new Error('No es un MP3 ni un WAV');
  if (w === 'mal') throw new Error('Este WAV no se puede abrir: guárdalo como WAV normal o como MP3');
  const tope = w ? MAX_WAV : MAX_MB;
  if (mb > tope) throw new Error(`Pesa ${Math.ceil(mb)} MB y el máximo de un ${w ? 'WAV' : 'MP3'} son ${tope} MB`);
  const nm = nombre(file.name || '');
  if ((await lista()).some((f) => f.nm === nm && f.sz === file.size)) throw new Error('Ya la tenías');
  let ab = null;
  if (!w) {
    try { datos = await file.arrayBuffer(); } catch { throw new Error('No se ha podido leer el archivo'); }
    const d0 = await duracion(new Blob([datos], { type: 'audio/mpeg' }));
    if (d0 > MAX_S) throw new Error(`Dura demasiado (máximo ${MAX_S / 60} minutos)`);
    avance(0.05);
    try { ab = await decodifica(datos.slice(0), SR); } catch { throw new Error('No se ha podido abrir: puede que esté dañado'); }
  }
  const dur = w ? w.n / w.sr : ab.duration;
  if (dur < MIN_S) throw new Error(`Es muy corta (mínimo ${MIN_S} segundos)`);
  if (dur > MAX_S + 5) throw new Error(`Dura demasiado (máximo ${MAX_S / 60} minutos)`);
  let x;
  if (w) {
    try { x = (await leeWav(file, w, 0, w.n, 1, SR, (k) => avance(0.2 * k)))[0]; } catch { throw new Error('No se ha podido leer el archivo'); }
    datos = file.slice(0, file.size, 'audio/wav');
  } else x = mono(ab);
  ab = null; avance(0.2);
  const e = await golpes(x, (k) => avance(0.2 + 0.6 * k));
  x = null;
  const r = await ritmo(e.al, e.lo, (k) => avance(0.8 + 0.2 * k));
  const f = { id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, ts: Date.now(), nm, sz: file.size, dur, bpm: r.bpm, al: e.al, lo: e.lo, ...(w ? { wav: w } : {}) };
  try {
    // (algún navegador no deja guardar el archivo tal cual: entonces se guarda su contenido)
    try { await guarda(f, datos); } catch (err) { if (!w) throw err; await guarda(f, await file.arrayBuffer()); }
  } catch { throw new Error('No queda sitio en este aparato'); }
  try { navigator.storage?.persist?.(); } catch { /* da igual */ }
  return f;
}
function mono(ab) {
  const a = ab.getChannelData(0);
  if (ab.numberOfChannels < 2) return a;
  const b = ab.getChannelData(1), o = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = (a[i] + b[i]) / 2;
  return o;
}

// ---------- Golpes ----------
const respira = () => new Promise((r) => setTimeout(r, 0));
// Cuánto sube el sonido de una medida a la siguiente: en todas las frecuencias (al) y solo en los graves (lo), de 0 a 255.
export async function golpes(x, avance = () => {}) {
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP)), M = WIN / 2;
  const al = new Float32Array(n), lo = new Float32Array(n), w = new Float32Array(WIN), cs = new Float32Array(M), sn = new Float32Array(M), rv = new Uint16Array(WIN);
  for (let i = 0; i < WIN; i++) { w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (WIN - 1)); let r = 0; for (let b = 1, k = i; b < WIN; b <<= 1, k >>= 1) r = (r << 1) | (k & 1); rv[i] = r; }
  for (let i = 0; i < M; i++) { cs[i] = Math.cos((2 * Math.PI * i) / WIN); sn[i] = -Math.sin((2 * Math.PI * i) / WIN); }
  const re = new Float32Array(WIN), im = new Float32Array(WIN), pr = new Float32Array(M);
  let t0 = Date.now();
  // Dos medidas por transformada: una en la parte real y otra en la imaginaria
  for (let f = 0; f < n; f += 2) {
    const a = f * HOP, b = a + HOP;
    for (let i = 0; i < WIN; i++) { const j = rv[i]; re[j] = x[a + i] * w[i]; im[j] = (x[b + i] || 0) * w[i]; }
    for (let s = 2; s <= WIN; s <<= 1) {
      const h = s >> 1, st = WIN / s;
      for (let i = 0; i < WIN; i += s) for (let k = 0, q = 0; k < h; k++, q += st) {
        const u = i + k, v = u + h, xr = re[v] * cs[q] - im[v] * sn[q], xi = re[v] * sn[q] + im[v] * cs[q];
        re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi;
      }
    }
    let A = 0, L = 0, A2 = 0, L2 = 0;
    for (let k = 1; k < M; k++) {
      const q = WIN - k, ar = (re[k] + re[q]) / 2, ai = (im[k] - im[q]) / 2, br = (im[k] + im[q]) / 2, bi = (re[q] - re[k]) / 2;
      const m1 = Math.log1p(20 * Math.sqrt(ar * ar + ai * ai)), m2 = Math.log1p(20 * Math.sqrt(br * br + bi * bi)), d1 = m1 - pr[k], d2 = m2 - m1;
      if (d1 > 0) { A += d1; if (k < 8) L += d1; }
      if (d2 > 0) { A2 += d2; if (k < 8) L2 += d2; }
      pr[k] = m2;
    }
    if (f) { al[f] = A; lo[f] = L; }
    if (f + 1 < n) { al[f + 1] = A2; lo[f + 1] = L2; }
    if (Date.now() - t0 > 24) { avance(f / n); await respira(); t0 = Date.now(); }
  }
  return { al: aBytes(al), lo: aBytes(lo) };
}
// Quita el nivel de fondo (la media del segundo de alrededor) y lo deja en 0–255
function aBytes(e) {
  const n = e.length, R = Math.round(FPS / 2), o = new Float32Array(n), out = new Uint8Array(n);
  let s = 0, c = 0;
  for (let i = 0; i < Math.min(R, n); i++) { s += e[i]; c++; }
  for (let i = 0; i < n; i++) {
    if (i + R < n) { s += e[i + R]; c++; }
    if (i - R - 1 >= 0) { s -= e[i - R - 1]; c--; }
    o[i] = Math.max(0, e[i] - s / c);
  }
  const q = Float32Array.from(o).sort(), top = q[Math.floor(n * 0.995)] || 1;
  for (let i = 0; i < n; i++) out[i] = Math.min(255, Math.round((o[i] / top) * 255));
  return out;
}

// ---------- Ritmo ----------
// Peine: con cada velocidad y cada comienzo, cuánto golpe cae justo en los pulsos. Los graves mandan para saber dónde cae el
// pulso (en el reguetón, la caja va a contratiempo y suena más que el bombo).
const junta = (al, lo) => { const m = new Float32Array(al.length); for (let i = 0; i < m.length; i++) m[i] = al[i] + 0.8 * lo[i]; return m; };
function peine(e, p, a, b, paso) {
  let mx = -1, ph = 0;
  for (let o = 0; o < p; o += paso) {
    let s = 0, c = 0;
    for (let i = a + o; i < b - 1; i += p) { const k = i | 0, r = i - k; s += e[k] * (1 - r) + e[k + 1] * r; c++; }
    if (c && s / c > mx) { mx = s / c; ph = o; }
  }
  return [mx, ph];
}
export async function ritmo(al, lo, avance = () => {}) {
  const e = junta(al, lo), n = e.length;
  let best = [-1, 120], t0 = Date.now();
  for (let b = 75; b < 180; b += 0.1) {
    const [m] = peine(e, (60 / b) * FPS, 0, n, 2.5), v = m * (b < 82 || b > 165 ? 0.94 : 1);
    if (v > best[0]) best = [v, b];
    if (Date.now() - t0 > 24) { avance(((b - 75) / 105) * 0.9); await respira(); t0 = Date.now(); }
  }
  let fine = [-1, best[1]];
  for (let b = best[1] - 0.12; b <= best[1] + 0.12; b += 0.01) { const [m] = peine(e, (60 / b) * FPS, 0, n, 1); if (m > fine[0]) fine = [m, b]; }
  return { bpm: Math.round(fine[1] * 100) / 100 };
}

// ---------- Trozo y flechas ----------
// Elige un trozo de `largo` segundos (de los que tienen más marcha, uno al azar) y ajusta ahí el pulso: así, aunque la
// canción no lleve un ritmo de máquina, las flechas van con lo que suena. Devuelve { t0: s del primer pulso, q: s de un cuarto de pulso }.
export function trozo(f, largo, R = Math.random) {
  const { al, lo } = f, e = junta(al, lo), beat = 60 / f.bpm, cola = 3, ult = Math.max(0, f.dur - largo - cola);
  const ac = new Float64Array(e.length + 1);
  for (let i = 0; i < e.length; i++) ac[i + 1] = ac[i] + e[i];
  const media = (a, b) => { const i = clamp(Math.round(a * FPS), 0, e.length), j = clamp(Math.round(b * FPS), 0, e.length); return j > i ? (ac[j] - ac[i]) / (j - i) : 0; };
  const L = [];
  for (let t = 0; t <= ult; t += beat * 4) L.push([t, media(t, t + largo * 0.35) * 0.7 + media(t + largo * 0.35, t + largo) + Math.min(media(t, t + 5), media(t + largo - 6, t + largo)) * 0.3]);
  L.sort((a, b) => b[1] - a[1]);
  const top = L.filter((q) => q[1] >= L[0][1] * 0.93), t = (top.length ? top[Math.floor(R() * top.length) % top.length] : [0])[0];
  // Ajuste fino del pulso en ese trozo
  const a = Math.max(0, Math.round(t * FPS)), b = Math.min(e.length, Math.round((t + largo + 1) * FPS));
  let best = [-1, 0, beat * FPS];
  for (let k = -0.004; k <= 0.00401; k += 0.0002) { const p = beat * FPS * (1 + k), [m, ph] = peine(e, p, a, b, 1), v = m * (1 - Math.abs(k) * 4); if (v > best[0]) best = [v, ph, p]; }
  return { t0: (a + best[1]) / FPS + LEAD, q: best[2] / FPS / 4 };
}
// Flechas sobre una rejilla de cuartos de pulso: busca la combinación que mejor cae en los golpes fuertes de la canción sin
// apartarse del ritmo de juego de cada parte (primero sueltas, luego seguidas, al final rápidas). vel: velocidad a la que suena.
// Devuelve los cuartos de pulso donde va cada flecha.
export function flechas(f, tz, largo, vel = 1, rapido = false) {
  const { al, lo } = f, q = tz.q / vel, N = Math.floor(largo / tz.q), s = new Float32Array(N + 1);
  for (let j = 0; j <= N; j++) {
    const c = Math.round((tz.t0 + j * tz.q - LEAD) * FPS); let m = 0;
    for (let i = c - 2; i <= c + 2; i++) if (i >= 0 && i < al.length) m = Math.max(m, al[i] + 0.4 * lo[i]);
    s[j] = m;
  }
  const o = Float32Array.from(s).sort(), top = o[Math.floor(N * 0.9)] || 1;
  for (let j = 0; j <= N; j++) s[j] = Math.min(1, s[j] / top);
  // En las canciones lentas, el final va también entre pulso y pulso: si no, se haría pesado
  const lenta = q * 4 > 0.62, lugar = (j, parte) => (j % 4 === 0 ? (lenta && parte ? 0.24 : 0.45) : j % 2 === 0 ? 0.2 : lenta && parte ? 0.2 : 0);
  const min = rapido ? 0.43 : 0.5, OBJ = rapido ? [0.85, 0.58, 0.5] : [1.08, 0.72, lenta ? 0.56 : 0.6];
  const j0 = Math.ceil(3.7 / q / 4) * 4, j1 = Math.floor(N / 16) * 16, S = new Float64Array(j1 + 1).fill(-1e9), de = new Int32Array(j1 + 1).fill(-1);
  S[j0] = 0;
  for (let j = j0 + 1; j <= j1; j++) {
    const p = (j - j0) / (j1 - j0), parte = p < 0.3 ? 0 : p < 0.64 ? 1 : 2, ob = OBJ[parte];
    if (parte === 0 && j % 4) continue;
    for (let i = Math.max(j0, j - Math.ceil((ob * 2.3) / q)); i < j; i++) {
      const g = (j - i) * q;
      if (g < min || S[i] < -1e8) continue;
      const v = S[i] + s[j] + lugar(j, parte) - 1 - 2.2 * ((g - ob) / ob) ** 2;   // el −1 hace que no compense meter flechas de más
      if (v > S[j]) { S[j] = v; de[j] = i; }
    }
  }
  const out = [];
  for (let j = j1; j >= 0; j = de[j]) out.push(j);
  return out.reverse();
}
// Ensayo: flechas lentas, en pulsos
export function flechasEnsayo(q) {
  const b = Math.max(1, Math.ceil(1 / (q * 4))) * 4, out = [];
  for (let j = Math.ceil(2.1 / q / 4) * 4; j * q < 9.3; j += b) out.push(j);
  return out;
}

// ---------- Para la partida ----------
// Prepara una canción (distinta de la última). Devuelve null si toca la música original o no se puede.
export async function preparaCancion(rapido = false) {
  if (!ownMusic()) return null;
  const l = await lista();
  if (!l.length) return null;
  let ult = ''; try { ult = localStorage.getItem('pa.ultcan') || ''; } catch { /* */ }
  const op = l.length > 1 ? l.filter((f) => f.id !== ult) : l, f = op[Math.floor(Math.random() * op.length)];
  try { localStorage.setItem('pa.ultcan', f.id); } catch { /* */ }
  const vel = rapido ? 1.12 : 1, largo = Math.min(50 * vel, f.dur - 4), tz = trozo(f, largo);
  const datos = await datosDe(f.id);
  if (!datos) return null;
  let pcm = [], sr, n, pot = 0;
  if (f.wav) {
    // De un WAV se lee solo el trozo que va a sonar
    const w = f.wav, a = clamp(Math.round(tz.t0 * w.sr), 0, w.n - 1), m = Math.min(w.n - a, Math.round((largo + 4) * w.sr));
    sr = w.sr / Math.ceil(w.sr / 48000);
    pcm = await leeWav(datos instanceof Blob ? datos : new Blob([datos]), w, a, m, Math.min(2, w.ch), sr);
    n = pcm[0].length;
  } else {
    // Se abre entera y se guarda solo el trozo: una canción abierta ocupa casi cien megas de memoria
    const ab = await decodifica(datos.slice(0), f.dur > 300 ? 32000 : 44100);
    sr = ab.sampleRate;
    const a = clamp(Math.round(tz.t0 * sr), 0, ab.length - 1);
    n = Math.min(ab.length - a, Math.round((largo + 4) * sr));
    for (let c = 0; c < Math.min(2, ab.numberOfChannels); c++) pcm.push(ab.getChannelData(c).slice(a, a + n));
  }
  for (const d of pcm) for (let i = 0; i < n; i += 7) pot += d[i] * d[i];
  const rms = Math.sqrt(pot / ((n / 7) * pcm.length)) || 0.1;
  return { nm: f.nm, bpm: (60 / (tz.q * 4)) * vel, q: tz.q / vel, vel, sl: flechas(f, tz, largo, vel, rapido), en: flechasEnsayo(tz.q / vel), pcm, sr, vol: clamp(0.17 / rms, 0.3, 1.6), t0: tz.t0 };
}
