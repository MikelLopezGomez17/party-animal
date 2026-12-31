package com.partyanimal.juego;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.Socket;
import java.net.URL;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

/** La sala sin internet: lo que da a los navegadores, quién entra y quién no, y que los mensajes llegan en los dos sentidos. */
public class RedTest {
    private final Map<String, String> juego = new HashMap<>();
    private final LinkedBlockingQueue<String> dicho = new LinkedBlockingQueue<>(), dichoB = new LinkedBlockingQueue<>();
    private Red a, b;
    private int p;

    private Red nueva(LinkedBlockingQueue<String> l) {
        final Red[] r = new Red[1];
        r[0] = new Red(q -> { String t = juego.get(q); return t == null ? null : (InputStream) new ByteArrayInputStream(t.getBytes(StandardCharsets.UTF_8)); }, x -> new Socket(), () -> { String t = r[0].recoge(); if (!t.isEmpty()) l.add(t); });
        return r[0];
    }
    @Before public void abre() {
        juego.put("version.json", "{\"v\": 54, \"nombre\": \"5.0\"}");
        juego.put("index.html", "<html><head><meta content=\"connect-src 'self' blob:\"></head></html>");
        juego.put("main.js", "// ñandú\n".repeat(200));
        a = nueva(dicho); b = nueva(dichoB);
        String e = a.pide("abre", "7\nC2D3F");
        p = Integer.parseInt(e.replaceAll("^\\{\"p\":(\\d+),.*", "$1"));
        assertTrue(e, p >= 8765 && p < 8775);
    }
    @After public void cierra() { a.apaga(); b.apaga(); }

    private static final class Pagina { int n; String t = ""; HttpURLConnection c; }
    private Pagina pide(String ruta, String... cab) throws Exception {
        Pagina r = new Pagina();
        r.c = (HttpURLConnection) new URL("http://127.0.0.1:" + p + ruta).openConnection(java.net.Proxy.NO_PROXY);
        for (int i = 0; i < cab.length; i += 2) r.c.setRequestProperty(cab[i], cab[i + 1]);
        r.n = r.c.getResponseCode();
        if (r.n == 200) r.t = new String(Red.todo(r.c.getInputStream()), StandardCharsets.UTF_8);
        return r;
    }
    /** Un móvil en su navegador: lo justo de un WebSocket. */
    private final class Movil {
        final LinkedBlockingQueue<String> oye = new LinkedBlockingQueue<>();
        final LinkedBlockingQueue<Integer> fin = new LinkedBlockingQueue<>();
        final Socket s = new Socket("127.0.0.1", p);
        private final java.io.DataInputStream in = new java.io.DataInputStream(new java.io.BufferedInputStream(s.getInputStream()));
        Movil(String cod, String yo) throws Exception {
            s.getOutputStream().write(("GET /ws/" + cod + "/" + yo + " HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
            StringBuilder c = new StringBuilder();
            while (c.indexOf("\r\n\r\n") < 0) c.append((char) in.readByte());
            assertTrue(c.toString(), c.indexOf("Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=") > 0);
            new Thread(this::escucha).start();
        }
        private void escucha() {
            int por = 1006;
            try {
                for (;;) {
                    int op = in.readByte() & 15; long n = in.readByte();
                    if (n == 126) n = in.readUnsignedShort(); else if (n == 127) n = in.readLong();
                    byte[] d = new byte[(int) n]; in.readFully(d);
                    if (op == 8) { por = (d[0] & 255) << 8 | d[1] & 255; break; }
                    oye.add(new String(d, StandardCharsets.UTF_8));
                }
            } catch (java.io.IOException e) { /* se ha cortado */ }
            fin.add(por);
        }
        private void manda(int op, byte[] d) throws Exception {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            java.io.DataOutputStream q = new java.io.DataOutputStream(o);
            q.writeByte(128 | op);
            if (d.length < 126) q.writeByte(128 | d.length); else if (d.length < 65536) { q.writeByte(254); q.writeShort(d.length); } else { q.writeByte(255); q.writeLong(d.length); }
            byte[] m = {5, 99, (byte) 200, 17}; q.write(m);
            for (int i = 0; i < d.length; i++) q.writeByte(d[i] ^ m[i & 3]);
            s.getOutputStream().write(o.toByteArray());
        }
        void di(String x) throws Exception { manda(1, x.getBytes(StandardCharsets.UTF_8)); }
        void cuelga() throws Exception { manda(8, new byte[]{3, (byte) 232}); }
        String oye() throws Exception { return oye.poll(4, TimeUnit.SECONDS); }
        Integer fin() throws Exception { return fin.poll(4, TimeUnit.SECONDS); }
    }
    private String dicho(LinkedBlockingQueue<String> l) throws Exception { return l.poll(5, TimeUnit.SECONDS); }

    @Test public void da_el_juego() throws Exception {
        Pagina r = pide("/C2D3F");
        assertEquals(200, r.n);
        assertTrue(r.t, r.t.contains("<head>\n<meta name=\"pa-red\" content=\"C2D3F\">") && r.t.contains("connect-src 'self' ws://127.0.0.1:" + p + " blob:"));
        assertEquals("text/html; charset=utf-8", r.c.getHeaderField("content-type"));
        r = pide("/main.js");
        assertEquals(juego.get("main.js"), r.t);
        String marca = r.c.getHeaderField("etag");
        assertEquals(304, pide("/main.js", "If-None-Match", marca).n);
        juego.put("main.js", "// otra versión");
        a.olvida();
        assertEquals("// otra versión", pide("/main.js", "If-None-Match", marca).t);
        assertEquals("gzip", pide("/main.js", "Accept-Encoding", "gzip").c.getHeaderField("content-encoding"));
    }
    @Test public void no_da_nada_mas() throws Exception {
        juego.put("../secreto", "x"); juego.put("a/../../secreto", "x"); juego.put("//secreto", "x"); juego.put(".secreto", "x");
        for (String r : new String[]{"/../secreto", "/a/../../secreto", "///secreto", "/.secreto", "/%2e%2e/secreto", "/no-hay.js"}) {
            try (Socket s = new Socket("127.0.0.1", p)) {
                s.getOutputStream().write(("GET " + r + " HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                assertTrue(r, new String(Red.todo(s.getInputStream()), StandardCharsets.UTF_8).startsWith("HTTP/1.1 404"));
            }
        }
        // Quien no sabe el código no sabe ni quién juega ni si hay sala
        a.pide("nota", "[{\"nm\":\"Ana\"}]");
        assertEquals(404, pide("/nota?c=C2D3G").n);
        assertEquals("[{\"nm\":\"Ana\"}]", pide("/nota?c=C2D3F").t);
        assertEquals("{\"coco\":54}", pide("/hola?c=C2D3F").t);
        // Un navegador que prueba primero con https: se le cuelga enseguida
        try (Socket s = new Socket("127.0.0.1", p)) { s.setSoTimeout(3000); s.getOutputStream().write(new byte[]{22, 3, 1, 0, 0}); assertEquals(-1, s.getInputStream().read()); }
    }
    @Test public void habla_con_los_moviles() throws Exception {
        Movil m = new Movil("C2D3F", "AAAAAAAAAA1"), n = new Movil("C2D3F", "BBBBBBBBBB2");
        assertEquals("+54", m.oye()); assertEquals("+54", n.oye());
        m.di("{\"t\":\"ñ \\\"hola\\\"\"}");
        assertEquals("[[\"m\",\"7\",\"AAAAAAAAAA1\\u000a{\\\"t\\\":\\\"ñ \\\\\\\"hola\\\\\\\"\\\"}\"]]", dicho(dicho));
        m.di("!12"); assertEquals("!12", m.oye());
        a.pide("di", "7\nAAAAAAAAAA1\nsolo a ti"); a.pide("di", "7\n*\na todos"); a.pide("di", "6\n*\nde otra sala");
        assertEquals("solo a ti", m.oye()); assertEquals("a todos", m.oye()); assertEquals("a todos", n.oye());
        String largo = "é".repeat(100000);
        a.pide("di", "7\n*\n" + largo); assertEquals(largo, m.oye());
        m.di(largo); assertTrue(dicho(dicho).contains(largo));
        n.cuelga(); assertEquals("[[\"-\",\"7\",\"BBBBBBBBBB2\"]]", dicho(dicho));
        a.pide("cierra", "7"); assertEquals(Integer.valueOf(1001), m.fin());
    }
    @Test public void quien_no_puede_entrar() throws Exception {
        assertEquals(Integer.valueOf(4404), new Movil("C2D3G", "AAAAAAAAAA1").fin());
        for (int i = 0; i < 12; i++) assertEquals("+54", new Movil("C2D3F", "MMMMMMMMMM" + (char) ('a' + i)).oye());
        assertEquals(Integer.valueOf(4409), new Movil("C2D3F", "MMMMMMMMMMz").fin());
        for (int i = 0; i < 45; i++) pide("/hola?c=C2D" + (char) ('A' + i % 26) + (2 + i / 26));
        assertEquals(Integer.valueOf(4429), new Movil("C2D3F", "AAAAAAAAAA1").fin());
    }
    @Test public void la_app_se_une_a_otra_pantalla() throws Exception {
        b.pide("une", "3\n127.0.0.1:" + p + "/C2D3F/CCCCCCCCCC3");
        assertEquals("[[\"c\",\"3\",\"+54\"]]", dicho(dichoB));
        b.pide("yo", "3\nhola"); assertEquals("[[\"m\",\"7\",\"CCCCCCCCCC3\\u000ahola\"]]", dicho(dicho));
        a.pide("di", "7\nCCCCCCCCCC3\nqué tal"); assertEquals("[[\"c\",\"3\",\"qué tal\"]]", dicho(dichoB));
        a.pide("cierra", "7"); assertEquals("[[\"x\",\"3\",\"1001\"]]", dicho(dichoB));
        b.pide("une", "4\n127.0.0.1:" + p + "/C2D3G/CCCCCCCCCC3"); assertEquals("[[\"x\",\"4\",\"4404\"]]", dicho(dichoB));
        b.pide("une", "5\n127.0.0.1:1/C2D3G/CCCCCCCCCC3"); assertEquals("[[\"x\",\"5\",\"1006\"]]", dicho(dichoB));
    }
    @Test public void solo_redes_de_casa() throws Exception {
        for (String d : new String[]{"192.168.1.34:8765", "10.0.0.2:8766", "172.16.4.4:8765", "169.254.3.3:8765"}) assertEquals(d, Red.deCasa(d).getAddress().getHostAddress() + ":" + Red.deCasa(d).getPort());
        for (String d : new String[]{"8.8.8.8:8765", "172.32.0.1:8765", "192.168.1.300:8765", "192.168.1.3:80", "casa.es:8765", "192.168.1.3", ""}) assertNull(d, Red.deCasa(d));
        InetAddress x = InetAddress.getByName("192.168.1.34");
        assertTrue(Red.vecinas(x, InetAddress.getByName("192.168.1.200"), 24));
        assertFalse(Red.vecinas(x, InetAddress.getByName("192.168.2.34"), 24));
        assertEquals("null", a.pide("abre", "8\nABCDE"));
    }
}
