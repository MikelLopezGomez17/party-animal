// Solo trabaja cuando la dirección no es un archivo: las que acaban en «/» enseñan su index.html, las carpetas ganan la barra y lo demás es un 404.
// Los archivos salen directos, sin pasar por aquí.
export default {
  async fetch(pide, { WEB }) {
    const u = new URL(pide.url);
    if (pide.method !== 'GET' && pide.method !== 'HEAD') return new Response('', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const da = (ruta) => WEB.fetch(new Request(new URL(ruta, u.origin), pide));
    if (u.pathname.endsWith('/')) { const r = await da(u.pathname + 'index.html'); if (r.status !== 404) return r; }
    else if (!/\.[^/]*$/.test(u.pathname) && (await WEB.fetch(new URL(u.pathname + '/index.html', u.origin), { method: 'HEAD' })).ok) return new Response('', { status: 301, headers: { Location: u.pathname + '/' + u.search } });
    const r = await da('/404.html'); return new Response(r.body, { status: 404, headers: r.headers });
  },
};
