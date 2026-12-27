// CoCo Party: nombres que no se pueden usar (insultos, odio y sexo) en los cinco idiomas del juego. Lo usan el juego y el servidor.
// Las listas van con las letras cambiadas (ROT13) para no tenerlas escritas a la vista.
const abre = (t) => t.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)).split(' ');
// en cualquier parte del nombre · solo si es la palabra entera · palabras buenas que llevan una mala dentro
const DENTRO = abre('chgn chgb chgvg chgba chgnva chggna cbyyn wbqre sbyyne zvreqn zreqn zreqr pnoeba tvyvcbyy znevpba znevpn fhoabezny zbatbyb artengn fhqnpn anmv uvgyre ivbynqbe crar intvan frzra grgnf phyb pubpub iretn craqrwb puvatn avtre avttre avttn snttbg shpx shx fuvg ovgpu phag qvpxurnq pbpxfhpx chffl fyhg juber cbea encvfg cravf frkb crqbsvy crqbcuvy cnrqb xxx fhvpvq ergneq jnax onfgneq nffubyr nefrubyr zbgures qvyqb uragnv urvy pnmmb fgebam gebvn insnaphy inssnaphy zvapuvn sebpvb obppuva pbtyvba cbepbqvb qvbpnar evppuvba chgr fnybcr pbaneq pbaaneq pbaanffr raphyr pbhvyyr avdhrgnzrer avdhre gncrggr obhtabhy lbhcva ongneq pnenyub cbeen sbqre sbqn ohprgn ivnqb cvebpn obdhrgr neebzonq phmnb chaurgn znznq');
const SUELTA = new Set(abre('gvgf nany phz snt svpn svtn ph frk fcvp pbba encr nff vfvf666'));
const BIEN = abre('frzram qvchgnq pbzchgn qvfchgn erchgn vzchgn nzchgn pbzchgr qvfchgr erchgr qrchgr pnyphyb pvephyb negvphyb ivaphyb evqvphyb zhfphyb znfphyb iruvphyb rfcrpgnphyb bofgnphyb bphyb bchfphyb benphyb gragnphyb iretnen avtrevn avtrevna gurencvfg fuvgnxr fuvvgnxr fphagubecr vtanmvb fjnax crarqrf crarybcr crardhr bcrarb cbyyne qvfchgb erchgb vzchgb pnpuvatn cbeenmb cbeenqn cbeeba znznqren znepncbeen ncrar nycrar frkgba chghznlb fjnaxl pncrar');
const NUM = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
/** ¿Lleva algo feo? Mira también con números por letras (h0la) y con letras repetidas (hoooola). */
export function feo(v) {
  const s = String(v ?? '').normalize('NFKC').toLowerCase();
  if (/c[o0]+ñ+[o0]|ñordo/.test(s)) return true;
  const l = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), c = l.replace(/[0134578@$!|]/g, (x) => NUM[x] || x);
  if (/14\s*88|\b1488\b/.test(l)) return true;
  for (const t of new Set([l, c])) {
    if (t.split(/[^a-z]+/).some((p) => SUELTA.has(p))) return true;
    const junto = t.replace(/[^a-z]/g, '');
    for (const j of new Set([junto, junto.replace(/(.)\1{2,}/g, '$1'), junto.replace(/(.)\1{2,}/g, '$1$1')])) {
      const q = BIEN.reduce((a, b) => a.split(b).join('-'), j);
      if (DENTRO.some((x) => q.includes(x))) return true;
    }
  }
  return false;
}
