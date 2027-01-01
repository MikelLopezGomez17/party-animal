export default { fetch(pide) { const u = new URL(pide.url); u.protocol = 'https:'; u.hostname = u.hostname.replace(/^www\./, ''); return Response.redirect(u.href, 301); } };
