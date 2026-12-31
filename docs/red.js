// CoCo Party: la red de casa, para jugar sin internet.
// La app de la pantalla que aloja hace de servidor en su wifi (Red.java en Android, Red.swift en el iPhone): les da el juego a los móviles
// que entran con el QR y pasa los mensajes. Vale cualquier red en la que estén todos, tenga internet o no.
//   · El juego de una app habla con su propia app (PAApp.red para pedir, paRed para enterarse), sea la que aloja o la que se une.
//   · Un móvil sin la app abre la página que le da la pantalla y habla con ella por un WebSocket.
const G = globalThis, now = () => performance.now(), PUERTO = 8765;

const meta = G.document?.querySelector('meta[name="pa-red"]');
/** Si esta página la ha dado la pantalla de otro aparato: { c: el código de su sala, d: dónde está }. Si no, null. */
export const DE_PANTALLA = meta ? { c: meta.content || '', d: location.host } : null;
/** ¿La app de este aparato sabe jugar sin internet? */
export const sabeRed = () => !!G.PAApp && typeof G.PAApp.red === 'function';
const pide = (q, a = '') => { try { const t = G.PAApp.red(q, String(a)); return t ? JSON.parse(t) : null; } catch (e) { console.warn('red:', q, e); return null; } };

// Lo que cuenta la app, cada cosa con el número de quien la espera
const oyen = new Map();
let num = Date.now() % 1e9;
G.paRed = (l) => { for (const [k, n, t] of l) { try { oyen.get(n)?.(k, t); } catch (e) { console.error(e); } } };

/** En qué direcciones de la red de casa está esta pantalla: { p: puerto, ip: [...] }. */
export const misSitios = () => (sabeRed() ? pide('ips') : null) || { p: 0, ip: [] };
/** Los personajes que ya han jugado en esta pantalla, para que en los móviles sin la app se elija quién es cada cual. */
export const daNota = (l) => { if (sabeRed()) pide('nota', JSON.stringify(l)); };
export const pideNota = () => fetch('nota?c=' + DE_PANTALLA.c).then((r) => (r.ok ? r.json() : []), () => []);

// La dirección va en el QR de internet en 8 letras (y una cifra más si el puerto no es el de siempre): así quien tiene la app va por la red de casa
const NUM = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{4,5})$/;
const deCasa = (a, b) => a === 10 || (a === 192 && b === 168) || (a === 172 && b > 15 && b < 32) || (a === 169 && b === 254) || a === 127;
/** 'ip:puerto' si es una dirección de una red de casa; si no, ''. */
export function sitioVale(t) {
  const m = NUM.exec(String(t || '')), n = m ? m.slice(1).map(Number) : [];
  return m && n.slice(0, 4).every((x) => x < 256) && n[4] < 65536 && deCasa(n[0], n[1]) ? n.slice(0, 4).join('.') + ':' + n[4] : '';
}
export const sitioCorto = (ip, p) => ip.split('.').map((x) => Number(x).toString(16).padStart(2, '0')).join('') + (p === PUERTO ? '' : p - PUERTO);
export const sitioLargo = (t) => (/^[0-9a-f]{8}\d?$/.test(t || '') ? sitioVale([0, 2, 4, 6].map((i) => parseInt(t.slice(i, i + 2), 16)).join('.') + ':' + (PUERTO + Number(t[8] || 0))) : '');

/** Busca en la red de casa la pantalla que tiene abierta esa sala: 'ip:puerto', o '' si no aparece. */
export const buscaSitio = (cod) => new Promise((ok) => {
  const n = String(++num), fin = (d) => { clearTimeout(t); oyen.delete(n); ok(sitioVale(d)); }, t = setTimeout(fin, 9000, '');
  oyen.set(n, (k, d) => { if (k === 'b') fin(d); });
  if (sabeRed()) pide('busca', n + '\n' + cod); else fin('');
});

const DESPEDIDA = { 4404: 'noexiste', 4429: 'muchos', 4409: 'llena' }, ESPERA = [250, 700, 1500, 2500, 4000];
/** El cable de casa. Se usa igual que la vía de internet (Relay, en net.js): ok, ms, pub, check y close. */
export class Cable {
  constructor(role, cod, me, dir, on) {
    this.role = role; this.cod = cod; this.me = me; this.dir = dir; this.on = on;
    this.ok = false; this.ms = null; this.dead = false;
    this.no = ''; this.v = 0;   // no: por qué no deja entrar · v: la versión del juego de la pantalla
    this.n = ''; this.w = null; this.t = 0; this.fallos = 0; this.ping = 0; this.pingAt = 0;
  }
  abre() {
    if (this.dead) return;
    const n = this.n = String(++num);
    this.ping = 0; this.pingAt = now();
    if (this.role === 'h') {
      oyen.set(n, (k, t) => { if (k === '-') this.on.gone(t); else { const i = t.indexOf('\n'); if (i > 0) this.on.msg(t.slice(i + 1), t.slice(0, i)); } });
      const e = pide('abre', n + '\n' + this.cod);
      this.ok = !!(e && e.p); this.ms = 0;
      this.on.state();
    } else if (sabeRed()) {
      oyen.set(n, (k, t) => (k === 'c' ? this.llega(t) : this.corta(Number(t))));
      pide('une', `${n}\n${this.dir}/${this.cod}/${this.me}`);
    } else {
      const w = this.w = new WebSocket(`ws://${this.dir}/ws/${this.cod}/${this.me}`);
      w.onmessage = (e) => { if (w === this.w) this.llega(String(e.data)); };
      w.onclose = (e) => { if (w === this.w) this.corta(e.code); };
    }
  }
  llega(t) {
    const c = t[0];
    if (c === '!') { const ms = now() - Number(t.slice(1)); this.ping = 0; this.ms = Math.round(this.ms === null ? ms : this.ms * 0.7 + ms * 0.3); } else if (c === '+') { this.v = Number(t.slice(1)) || 0; this.fallos = 0; this.no = ''; this.ok = true; this.on.state(); } else if (c === '-') this.on.gone(''); else this.on.msg(t, '');
  }
  suelta() {
    oyen.delete(this.n);
    if (this.role === 'h') pide('cierra', this.n); else if (this.w) { const w = this.w; this.w = null; w.onmessage = w.onclose = null; try { w.close(); } catch { /* */ } } else if (this.n) pide('deja', this.n);
    this.n = '';
  }
  // Se ha cortado o no se ha podido entrar: se vuelve a llamar enseguida, y cada vez con más calma
  corta(por) {
    this.suelta();
    if (this.dead) return;
    this.no = DESPEDIDA[por] || '';
    this.ok = false;
    this.on.state();
    clearTimeout(this.t);
    this.t = setTimeout(() => this.abre(), this.no === 'muchos' ? 60e3 : this.no ? 3000 : ESPERA[Math.min(this.fallos++, ESPERA.length - 1)]);
  }
  pub(text, to = '*') {
    if (!this.ok || this.dead) return false;
    if (this.role === 'h') pide('di', `${this.n}\n${to}\n${text}`); else if (!this.w) pide('yo', this.n + '\n' + text); else if (this.w.readyState === 1) this.w.send(text); else return false;
    return true;
  }
  // La pantalla contesta a cada «!»: si un rato después no ha contestado, ese cable está cortado aunque no lo parezca y se tiende otro
  check(limit = 5000) {
    if (this.role === 'h' || !this.ok) return;
    const t = now();
    if (this.ping) { if (t - this.ping > limit) this.corta(0); } else if (t - this.pingAt > 1500) { this.pingAt = this.ping = t; this.pub('!' + Math.round(t)); }
  }
  close() { if (this.dead) return; this.dead = true; this.ok = false; clearTimeout(this.t); this.suelta(); }
}
