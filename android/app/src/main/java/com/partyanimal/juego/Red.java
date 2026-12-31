package com.partyanimal.juego;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;
import java.util.zip.CRC32;
import java.util.zip.GZIPOutputStream;

/**
 * Jugar sin internet. La pantalla que aloja hace de servidor en su propia wifi: les da el juego a los móviles que entran con el QR
 * (http://192.168.1.34:8765/C2D3F) y pasa los mensajes entre ellos y el juego de esta pantalla. Nada de esto sale de esa red.
 *
 *   /C2D3F         el juego, para el navegador de un móvil
 *   /hola, /nota   ¿está aquí esa sala? · los personajes que ya han jugado en esta pantalla
 *   /ws/C2D3F/…    un móvil que se une (tiene que saber el código)
 *
 * El juego de este aparato no pasa por la red: habla con esta clase directamente (pide y recoge), también cuando es él quien se une
 * a la pantalla de otro. No usa nada de Android, así se puede probar en cualquier ordenador. La otra mitad es docs/net.js, y Red.swift
 * hace lo mismo en el iPhone.
 */
final class Red {
    interface Archivos { InputStream abre(String p); }
    /** Un enchufe que llegue a esa dirección de casa: en Android tiene que salir por la wifi aunque no tenga internet. */
    interface Enchufes { Socket para(InetAddress a) throws IOException; }
    /** Hay algo que contarle al juego: que llame a recoge() en cuanto pueda. */
    interface Aviso { void hay(); }

    static final int PUERTO = 8765, MOVILES = 12;
    private static final Pattern SALA = Pattern.compile("(?=.*\\d)(?=.*[A-Z])[2-9A-Z]{5}"), YO = Pattern.compile("[A-Za-z0-9]{8,64}"), RUTA = Pattern.compile("[A-Za-z0-9_-][A-Za-z0-9_./-]{0,120}"), ANFITRION = Pattern.compile("[A-Za-z0-9.:\\[\\]-]{3,60}");
    private static final int NO_HAY = 4404, MUCHOS = 4429, LLENA = 4409;

    private final Archivos archivos;
    private final Enchufes enchufes;
    private final Aviso aviso;
    private final ExecutorService hilos = Executors.newCachedThreadPool(r -> { Thread t = new Thread(r, "red"); t.setDaemon(true); return t; });
    private final Semaphore sitio = new Semaphore(120);
    private final Map<String, Cable> moviles = new ConcurrentHashMap<>();
    private final Map<String, Hecho> hechos = new ConcurrentHashMap<>();
    private final Map<String, int[]> fallos = new ConcurrentHashMap<>();
    private final AtomicInteger guardado = new AtomicInteger();
    private volatile ServerSocket puerta;
    private volatile String sala = "", manda = "", nota = "[]";   // manda: el número de la sala que tiene abierta el juego de esta pantalla
    private final Map<String, Cable> fuera = new ConcurrentHashMap<>();   // las pantallas de otros a las que se ha unido el juego de este aparato
    private final java.util.Set<String> dejadas = ConcurrentHashMap.newKeySet();   // las que se han dejado antes de llegar a entrar
    private StringBuilder porContar = new StringBuilder();
    private final AtomicInteger busqueda = new AtomicInteger();

    Red(Archivos a, Enchufes e, Aviso v) { archivos = a; enchufes = e; aviso = v; }

    // ---------- Con el juego de este aparato (window.PAApp.red y window.paRed) ----------
    /**
     * Lo que pide el juego. Casi todo empieza con un número que se inventa él, para no confundir una sala con la anterior.
     *   abre «n código» · cierra «n» · di «n para texto» (para: un móvil, o * para todos) · nota «personajes» · ips
     *   une «n ip:puerto/código/quién» · yo «n texto» · deja «n» · busca «n código»
     */
    String pide(String q, String a) {
        int i = a.indexOf('\n');
        String n = i < 0 ? a : a.substring(0, i), x = i < 0 ? "" : a.substring(i + 1);
        switch (q) {
            case "abre":
                if (!SALA.matcher(x).matches() || !enciende()) return "null";
                if (!x.equals(sala)) echa();
                sala = x;
                manda = n;
                // Quien siguiera conectado (al recargarse el juego de la pantalla) vuelve a presentarse
                for (Cable c : moviles.values()) { c.manda("-"); c.manda("+" + version()); }
                return estado();
            case "ips": return estado();
            case "cierra": if (n.equals(manda)) { sala = manda = ""; echa(); } return "";
            case "di": {
                int j = x.indexOf('\n');
                if (j < 1 || !n.equals(manda)) return "";
                String para = x.substring(0, j), t = x.substring(j + 1);
                if (para.equals("*")) { byte[] m = marco(1, t.getBytes(StandardCharsets.UTF_8)); for (Cable c : moviles.values()) c.pon(m); }
                else { Cable c = moviles.get(para); if (c != null) c.manda(t); }
                return "";
            }
            case "nota": if (a.length() < 60000) nota = a; return "";
            case "une": hilos.execute(() -> uneA(n, x)); return "";
            case "yo": { Cable c = fuera.get(n); if (c != null) c.manda(x); return ""; }
            case "deja": { dejadas.add(n); Cable c = fuera.remove(n); if (c != null) c.corta(1000); return ""; }
            case "busca": busca(n, x); return "";
            default: return "null";
        }
    }

    /** Algo que contarle al juego: ["m", número, texto]. */
    private void cuenta(String k, String n, String t) {
        if (n.isEmpty()) return;
        boolean primero;
        synchronized (this.cerrojo) {
            primero = porContar.length() == 0;
            if (porContar.length() > 8 << 20) return;   // el juego no está escuchando
            comillas(porContar.append(primero ? "[[\"" : ",[\"").append(k).append("\","), n);
            comillas(porContar.append(','), t);
            porContar.append(']');
        }
        if (primero) aviso.hay();
    }
    private final Object cerrojo = new Object();
    /** Todo lo que haya que contarle al juego, en una lista de JSON; vacío si no hay nada. */
    String recoge() {
        synchronized (cerrojo) {
            if (porContar.length() == 0) return "";
            String t = porContar.append(']').toString();
            porContar = new StringBuilder();
            return t;
        }
    }
    static void comillas(StringBuilder s, String t) {
        s.append('"');
        for (int i = 0, n = t.length(); i < n; i++) {
            char c = t.charAt(i);
            if (c == '"' || c == '\\') s.append('\\').append(c);
            else if (c < 32 || c == 0x2028 || c == 0x2029) { s.append("\\u"); for (int k = 12; k >= 0; k -= 4) s.append("0123456789abcdef".charAt(c >> k & 15)); }
            else s.append(c);
        }
        s.append('"');
    }

    /** {"p": puerto, "ip": [las direcciones de este aparato en la red de casa, la mejor primero]} */
    private String estado() {
        ServerSocket p = puerta;
        StringBuilder s = new StringBuilder("{\"p\":").append(p == null ? 0 : p.getLocalPort()).append(",\"ip\":[");
        int n = 0;
        for (String x : ips()) s.append(n++ > 0 ? "," : "").append('"').append(x).append('"');
        return s.append("]}").toString();
    }

    /** El juego guardado ha cambiado de versión: lo que estaba preparado para mandar ya no vale. */
    void olvida() { hechos.clear(); guardado.set(0); version = ""; }

    synchronized void apaga() {
        sala = manda = "";
        busqueda.incrementAndGet();
        echa();
        for (Cable c : fuera.values()) c.corta(1001);
        fuera.clear();
        ServerSocket p = puerta;
        puerta = null;
        cierra(p);
    }

    private void echa() {
        for (Cable c : moviles.values()) c.corta(1001);
        moviles.clear();
    }

    private synchronized boolean enciende() {
        if (puerta != null && !puerta.isClosed()) return true;
        for (int k = 0; k < 10; k++) {
            ServerSocket p = null;
            try {
                p = new ServerSocket();
                p.setReuseAddress(true);
                p.bind(new InetSocketAddress(PUERTO + k), 50);
                puerta = p;
                final ServerSocket q = p;
                hilos.execute(() -> escucha(q));
                return true;
            } catch (IOException e) { cierra(p); }   // otra app usa ese número: se prueba con el siguiente
        }
        return false;
    }

    private static void cierra(java.io.Closeable c) { try { if (c != null) c.close(); } catch (IOException e) { /* ya estaba */ } }

    private void escucha(ServerSocket p) {
        while (!p.isClosed()) {
            try {
                Socket s = p.accept();
                if (!sitio.tryAcquire()) { cierra(s); continue; }
                hilos.execute(() -> { try { atiende(s); } catch (IOException | RuntimeException e) { /* se ha ido */ } finally { cierra(s); sitio.release(); } });
            } catch (IOException e) { if (p.isClosed()) return; }
        }
    }

    // ---------- Páginas ----------
    private static final class Peticion {
        String modo, ruta, pregunta = "";
        final Map<String, String> cab = new HashMap<>();
        String de(String k) { String v = cab.get(k); return v == null ? "" : v; }

        /** Lee una petición, o null si ya no hay más o no es una página (algunos navegadores prueban antes con https: se les cuelga enseguida). */
        static Peticion lee(InputStream in) throws IOException {
            int c = in.read();
            if (c < 'A' || c > 'Z') return null;
            StringBuilder t = new StringBuilder().append((char) c);
            Peticion p = new Peticion();
            for (int n = 1; n < 12000; n++) {
                c = in.read();
                if (c < 0) return null;
                if (c != '\n') { if (c != '\r') t.append((char) c); continue; }
                String l = t.toString();
                t.setLength(0);
                if (p.modo == null) {
                    String[] x = l.split(" ");
                    if (x.length != 3 || !x[1].startsWith("/")) return null;
                    p.modo = x[0];
                    int i = x[1].indexOf('?');
                    p.ruta = i < 0 ? x[1] : x[1].substring(0, i);
                    if (i >= 0) p.pregunta = x[1].substring(i + 1);
                } else if (l.isEmpty()) return p;
                else { int i = l.indexOf(':'); if (i > 0) p.cab.put(l.substring(0, i).trim().toLowerCase(Locale.ROOT), l.substring(i + 1).trim()); }
            }
            return null;
        }
        String sala() { return pregunta.startsWith("c=") ? pregunta.substring(2) : ""; }
    }

    private void atiende(Socket s) throws IOException {
        s.setTcpNoDelay(true);
        s.setSoTimeout(20000);
        InputStream in = new BufferedInputStream(s.getInputStream(), 16384);
        OutputStream out = s.getOutputStream();
        for (int n = 0; n < 1000; n++) {
            Peticion p = Peticion.lee(in);
            if (p == null) return;
            if ("websocket".equalsIgnoreCase(p.de("upgrade"))) { enchufa(p, s, in, out); return; }
            boolean cabeza = "HEAD".equals(p.modo);
            if (!cabeza && !"GET".equals(p.modo)) { responde(out, 405, "text/plain", null, false, new byte[0], false); return; }
            pagina(p, s, out, cabeza);
            if ("close".equalsIgnoreCase(p.de("connection"))) return;
        }
    }

    private static final class Hecho { byte[] b; boolean gz; String tipo, marca; }

    private void pagina(Peticion p, Socket s, OutputStream out, boolean cabeza) throws IOException {
        String r = p.ruta.substring(1);
        if (r.equals("hola") || r.equals("nota")) {
            boolean si = acierta(p.sala(), s);
            responde(out, si ? 200 : 404, "application/json; charset=utf-8", null, false, (si ? r.equals("hola") ? "{\"coco\":" + version() + "}" : nota : "{}").getBytes(StandardCharsets.UTF_8), cabeza);
            return;
        }
        boolean indice = r.isEmpty() || r.equals("index.html") || r.matches("[0-9A-Za-z]{5}");
        boolean gz = p.de("accept-encoding").contains("gzip");
        Hecho h = null;
        if (indice) h = portada(r.length() == 5 ? r.toUpperCase(Locale.ROOT) : "", p.de("host"), gz);
        else if (RUTA.matcher(r).matches() && !r.contains("..") && !r.contains("//")) h = archivo(r, gz);
        if (h == null) { responde(out, 404, "text/plain", null, false, new byte[0], cabeza); return; }
        if (h.marca.equals(p.de("if-none-match"))) { responde(out, 304, h.tipo, h.marca, false, new byte[0], true); return; }
        responde(out, 200, h.tipo, h.marca, h.gz, h.b, cabeza);
    }

    /** La portada, con el código de la sala apuntado y permiso para hablar con esta pantalla (y solo con ella). */
    private Hecho portada(String cod, String anfitrion, boolean gz) throws IOException {
        InputStream in = archivos.abre("index.html");
        if (in == null) return null;
        String t = new String(todo(in), StandardCharsets.UTF_8), a = ANFITRION.matcher(anfitrion).matches() ? anfitrion : "127.0.0.1";
        t = t.replaceFirst("connect-src 'self'", "connect-src 'self' ws://" + a).replaceFirst("<head>", "<head>\n<meta name=\"pa-red\" content=\"" + (SALA.matcher(cod).matches() ? cod : "") + "\">");
        return haz(t.getBytes(StandardCharsets.UTF_8), "text/html; charset=utf-8", gz);
    }

    private Hecho archivo(String r, boolean gz) throws IOException {
        String k = (gz ? "z:" : "n:") + r;
        Hecho h = hechos.get(k);
        if (h != null) return h;
        InputStream in = archivos.abre(r);
        if (in == null) return null;
        String t = tipo(r);
        h = haz(todo(in), t, gz && (t.startsWith("text/") || t.startsWith("application/json") || t.startsWith("image/svg")));
        if (guardado.get() < 24 << 20) { guardado.addAndGet(h.b.length); hechos.put(k, h); }
        return h;
    }

    private static Hecho haz(byte[] b, String tipo, boolean gz) throws IOException {
        Hecho h = new Hecho();
        CRC32 c = new CRC32();
        c.update(b);
        h.marca = "\"" + Long.toHexString(c.getValue()) + "-" + Integer.toHexString(b.length) + (gz ? "z" : "") + "\"";
        h.tipo = tipo;
        h.gz = gz;
        if (gz) { ByteArrayOutputStream o = new ByteArrayOutputStream(b.length / 3 + 64); try (GZIPOutputStream z = new GZIPOutputStream(o, 16384)) { z.write(b); } b = o.toByteArray(); }
        h.b = b;
        return h;
    }

    static byte[] todo(InputStream in) throws IOException {
        try (InputStream q = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(65536);
            byte[] b = new byte[32768];
            for (int n; (n = q.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    static String tipo(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1)) {
            case "html": return "text/html; charset=utf-8";
            case "js": return "text/javascript; charset=utf-8";
            case "css": return "text/css; charset=utf-8";
            case "txt": return "text/plain; charset=utf-8";
            case "json": return "application/json; charset=utf-8";
            case "svg": return "image/svg+xml";
            case "png": return "image/png";
            case "jpg": return "image/jpeg";
            case "webp": return "image/webp";
            case "woff2": return "font/woff2";
            case "mp3": return "audio/mpeg";
            default: return "application/octet-stream";
        }
    }

    private static void responde(OutputStream out, int n, String tipo, String marca, boolean gz, byte[] b, boolean cabeza) throws IOException {
        String t = "HTTP/1.1 " + n + (n == 200 ? " OK" : n == 304 ? " Not Modified" : n == 405 ? " Method Not Allowed" : " Not Found") + "\r\nContent-Type: " + tipo
            + (n == 304 ? "" : "\r\nContent-Length: " + b.length) + (gz ? "\r\nContent-Encoding: gzip" : "") + (marca != null ? "\r\nETag: " + marca : "")
            + "\r\nVary: Accept-Encoding\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: keep-alive\r\n\r\n";
        byte[] c = t.getBytes(StandardCharsets.US_ASCII);
        if (cabeza || b.length == 0) out.write(c);
        else if (b.length < 65536) { byte[] j = new byte[c.length + b.length]; System.arraycopy(c, 0, j, 0, c.length); System.arraycopy(b, 0, j, c.length, b.length); out.write(j); } else { out.write(c); out.write(b); }
        out.flush();
    }

    // ---------- Mensajes ----------
    /** ¿Es el código de esta sala? Quien prueba muchos distintos tiene que esperar (repetir el mismo no cuenta: es que vuelve a mirar). */
    private boolean acierta(String c, Socket s) {
        if (!sala.isEmpty() && sala.equals(c)) return true;
        if (fallos.size() > 500) fallos.clear();
        int[] f = fallos.computeIfAbsent(String.valueOf(s.getInetAddress()), k -> new int[3]);
        synchronized (f) {
            int h = (int) (System.nanoTime() / 60_000_000_000L);
            if (h - f[1] >= 10) { f[0] = 0; f[1] = h; }
            if (f[2] != c.hashCode()) f[0]++;
            f[2] = c.hashCode();
        }
        return false;
    }
    private boolean abusa(Socket s) { int[] f = fallos.get(String.valueOf(s.getInetAddress())); return f != null && f[0] > 40; }

    private void enchufa(Peticion p, Socket s, InputStream in, OutputStream out) throws IOException {
        String k = p.de("sec-websocket-key");
        String[] r = p.ruta.split("/");   // "", ws, código, quién
        if (k.isEmpty() || k.length() > 60 || r.length != 4 || !"ws".equals(r[1]) || !YO.matcher(r[3]).matches()) return;
        try {
            byte[] h = MessageDigest.getInstance("SHA-1").digest((k + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(StandardCharsets.US_ASCII));
            out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + b64(h) + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
            out.flush();
        } catch (java.security.NoSuchAlgorithmException e) { return; }
        Cable c = new Cable(s, in, out);
        if (abusa(s)) c.corta(MUCHOS); else if (!acierta(r[2], s)) c.corta(NO_HAY); else unido(c, r[3]);
        c.espera();
    }

    static String b64(byte[] b) {
        final String l = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < b.length; i += 3) {
            int n = (b[i] & 255) << 16 | (i + 1 < b.length ? (b[i + 1] & 255) << 8 : 0) | (i + 2 < b.length ? b[i + 2] & 255 : 0);
            s.append(l.charAt(n >> 18)).append(l.charAt(n >> 12 & 63)).append(i + 1 < b.length ? l.charAt(n >> 6 & 63) : '=').append(i + 2 < b.length ? l.charAt(n & 63) : '=');
        }
        return s.toString();
    }

    private void unido(Cable c, String yo) throws IOException {
        Cable antes = moviles.get(yo);
        // Es el mismo móvil, que vuelve tras un corte. Desde otro aparato no se le puede quitar el sitio a nadie
        if (antes != null && !antes.s.getInetAddress().equals(c.s.getInetAddress()) || antes == null && moviles.size() >= MOVILES) { c.corta(LLENA); return; }
        moviles.put(yo, c);
        if (antes != null) antes.corta(1000);
        try {
            c.manda("+" + version());
            for (String t; (t = c.lee(256 << 10)) != null; ) if (t.startsWith("!")) c.manda(t); else cuenta("m", manda, yo + "\n" + t);
        } finally {
            if (moviles.remove(yo, c)) cuenta("-", manda, yo);
            c.corta(1000);
        }
    }

    /** El número de versión del juego que reparte esta pantalla. */
    private String version() {
        String v = version;
        if (!v.isEmpty()) return v;
        InputStream in = archivos.abre("version.json");
        if (in == null) return "0";
        try (InputStream q = in) {
            byte[] b = new byte[200];
            int n = q.read(b);
            java.util.regex.Matcher m = Pattern.compile("\"v\"\\s*:\\s*(\\d+)").matcher(new String(b, 0, Math.max(0, n), StandardCharsets.UTF_8));
            return version = m.find() ? m.group(1) : "0";
        } catch (IOException e) { return "0"; }
    }
    private volatile String version = "";

    private static byte[] marco(int op, byte[] d) {
        int n = d.length, c = n < 126 ? 2 : n < 65536 ? 4 : 10;
        byte[] m = new byte[c + n];
        m[0] = (byte) (128 | op);
        if (c == 2) m[1] = (byte) n;
        else if (c == 4) { m[1] = 126; m[2] = (byte) (n >> 8); m[3] = (byte) n; }
        else { m[1] = 127; for (int i = 0; i < 4; i++) m[6 + i] = (byte) (n >> (24 - 8 * i)); }
        System.arraycopy(d, 0, m, c, n);
        return m;
    }

    /** Una conexión de mensajes (WebSocket). Lo que se manda va en cola y lo escribe su propio hilo: un móvil lento no hace esperar a los demás. */
    private final class Cable {
        final Socket s;
        private final InputStream in;
        private final OutputStream out;
        private final LinkedBlockingQueue<byte[]> cola = new LinkedBlockingQueue<>();
        private final AtomicInteger lleva = new AtomicInteger();
        private final CountDownLatch acabado = new CountDownLatch(1);
        private volatile boolean fin;
        volatile int por = 1006;   // con qué número se ha despedido el otro lado

        Cable(Socket s, InputStream in, OutputStream out) { this.s = s; this.in = in; this.out = out; hilos.execute(this::escribe); }

        void manda(String t) { pon(marco(1, t.getBytes(StandardCharsets.UTF_8))); }
        void pon(byte[] m) {
            if (fin) return;
            if (lleva.addAndGet(m.length) > 3 << 20) { fin = true; cierra(s); return; }   // no da abasto: que vuelva a entrar y reciba todo de nuevo
            cola.add(m);
        }
        /** Se despide y cuelga. */
        void corta(int por) { if (!fin) { lleva.addAndGet(4); cola.add(marco(8, new byte[]{(byte) (por >> 8), (byte) por})); fin = true; } }

        private void escribe() {
            ByteArrayOutputStream j = new ByteArrayOutputStream(8192);
            try {
                for (boolean ultimo = false; !ultimo; ) {
                    byte[] m = cola.poll(20, TimeUnit.SECONDS);
                    if (m == null) { if (fin || s.isClosed()) break; continue; }
                    j.reset();   // lo que haya junto en la cola sale de una vez
                    do { j.write(m); ultimo = (m[0] & 15) == 8; } while (!ultimo && j.size() < 65536 && (m = cola.poll()) != null);
                    out.write(j.toByteArray());
                    out.flush();
                    lleva.addAndGet(-j.size());
                    if (ultimo) Thread.sleep(120);
                }
            } catch (IOException | InterruptedException e) { /* se ha ido */ } finally { fin = true; cierra(s); acabado.countDown(); }
        }
        /** Deja salir la despedida antes de colgar. */
        void espera() { try { acabado.await(3, TimeUnit.SECONDS); } catch (InterruptedException e) { /* da igual */ } }

        private int uno() throws IOException { int c = in.read(); if (c < 0) throw new IOException("se ha ido"); return c; }
        /** El siguiente mensaje de texto, o null si se ha despedido o manda algo que no toca. */
        String lee(int tope) throws IOException {
            ByteArrayOutputStream junta = null;
            for (;;) {
                int a = in.read();
                if (a < 0) return null;
                int b = uno(), op = a & 15;
                long n = b & 127;
                if (n == 126) n = (long) uno() << 8 | uno(); else if (n == 127) { n = 0; for (int i = 0; i < 8; i++) n = n << 8 | uno(); }
                if (n < 0 || n > tope) return null;
                boolean tapado = (b & 128) != 0;   // los navegadores siempre lo tapan; nuestra app no
                byte[] m = tapado ? new byte[]{(byte) uno(), (byte) uno(), (byte) uno(), (byte) uno()} : null, d = new byte[(int) n];
                for (int i = 0; i < d.length; ) { int l = in.read(d, i, d.length - i); if (l < 0) return null; i += l; }
                if (tapado) for (int i = 0; i < d.length; i++) d[i] ^= m[i & 3];
                if (op == 9) { pon(marco(10, d)); continue; }
                if (op == 10) continue;
                if (op > 1) { if (op == 8 && d.length > 1) por = (d[0] & 255) << 8 | d[1] & 255; return null; }
                boolean ultimo = (a & 128) != 0;
                if (junta == null && ultimo) return new String(d, StandardCharsets.UTF_8);
                if (junta == null) junta = new ByteArrayOutputStream();
                junta.write(d);
                if (junta.size() > tope) return null;
                if (ultimo) return new String(junta.toByteArray(), StandardCharsets.UTF_8);
            }
        }
    }

    // ---------- Hacia otra pantalla ----------
    /** Solo direcciones de una red de casa, nunca de internet: "192.168.1.34:8765". */
    static InetSocketAddress deCasa(String d) {
        java.util.regex.Matcher m = Pattern.compile("(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3}):(\\d{2,5})").matcher(d);
        if (!m.matches()) return null;
        byte[] b = new byte[4];
        for (int i = 0; i < 4; i++) { int n = Integer.parseInt(m.group(i + 1)); if (n > 255) return null; b[i] = (byte) n; }
        int p = Integer.parseInt(m.group(5));
        try {
            InetAddress a = InetAddress.getByAddress(b);
            return p > 1023 && p < 65536 && (a.isSiteLocalAddress() || a.isLinkLocalAddress() || a.isLoopbackAddress()) ? new InetSocketAddress(a, p) : null;
        } catch (java.net.UnknownHostException e) { return null; }
    }

    /** El juego de este aparato se une a la pantalla de otro. Lo que llega se cuenta con «c», y al cortarse, con «x» y por qué. */
    private void uneA(String n, String x) {
        int i = x.indexOf('/');
        InetSocketAddress a = i < 0 ? null : deCasa(x.substring(0, i));
        int por = 1006;
        if (a != null && x.substring(i + 1).matches("[0-9A-Z]{5}/[A-Za-z0-9]{8,64}")) try (Socket s = enchufes.para(a.getAddress())) {
            s.connect(a, 4000);
            s.setTcpNoDelay(true);
            s.setSoTimeout(5000);
            byte[] k = new byte[16];
            new SecureRandom().nextBytes(k);
            OutputStream out = s.getOutputStream();
            out.write(("GET /ws" + x.substring(i) + " HTTP/1.1\r\nHost: " + x.substring(0, i) + "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: " + b64(k) + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
            out.flush();
            InputStream in = new BufferedInputStream(s.getInputStream(), 16384);
            StringBuilder c = new StringBuilder();
            for (int b; c.length() < 2000 && c.indexOf("\r\n\r\n") < 0 && (b = in.read()) >= 0; ) c.append((char) b);
            if (c.indexOf("HTTP/1.1 101") == 0) {
                Cable q = new Cable(s, in, out), otro = fuera.put(n, q);
                if (otro != null) otro.corta(1000);
                if (dejadas.contains(n)) q.corta(1000);
                s.setSoTimeout(12000);   // la pantalla contesta cada poco: tanto silencio es que se ha cortado
                for (String t; (t = q.lee(4 << 20)) != null; ) cuenta("c", n, t);
                por = q.por;
                q.corta(1000);
            }
        } catch (IOException | RuntimeException e) { /* no se llega, o se ha cortado */ }
        fuera.remove(n);
        if (dejadas.remove(n)) return;
        cuenta("x", n, String.valueOf(por));
    }

    // ---------- La red ----------
    /** ¿Están esas dos direcciones en la misma red? */
    static boolean vecinas(InetAddress a, InetAddress b, int bits) {
        byte[] x = a.getAddress(), y = b.getAddress();
        if (x.length != 4 || y.length != 4 || bits < 8 || bits > 32) return false;
        for (int i = 0; i < bits; i++) if (((x[i >> 3] ^ y[i >> 3]) >> (7 - (i & 7)) & 1) != 0) return false;
        return true;
    }
    /** Lo buena que es una red para jugar: primero la wifi; la de los datos del móvil no vale. */
    private static int gana(String n) {
        n = n.toLowerCase(Locale.ROOT);
        if (n.matches("(rmnet|ccmni|pdp|v4-|clat|tun|ppp|dummy|wwan|usb_rmnet|r_rmnet|seth|nm).*")) return -1;
        return n.startsWith("wlan") || n.startsWith("wlp") ? 0 : n.matches("(swlan|ap|softap|wigig|wifi).*") ? 1 : n.matches("(eth|en|bridge).*") ? 2 : 3;
    }
    private static List<InterfaceAddress> redes() {
        List<Object[]> l = new ArrayList<>();
        try {
            for (NetworkInterface i : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                int g = gana(i.getName());
                if (g < 0 || !i.isUp() || i.isLoopback()) continue;
                for (InterfaceAddress a : i.getInterfaceAddresses()) if (a.getAddress() instanceof Inet4Address && (a.getAddress().isSiteLocalAddress() || a.getAddress().isLinkLocalAddress())) l.add(new Object[]{g, a});
            }
        } catch (SocketException | NullPointerException e) { /* sin redes */ }
        Collections.sort(l, (x, y) -> (Integer) x[0] - (Integer) y[0]);
        List<InterfaceAddress> r = new ArrayList<>();
        for (Object[] x : l) r.add((InterfaceAddress) x[1]);
        return r;
    }
    static List<String> ips() {
        List<String> r = new ArrayList<>();
        for (InterfaceAddress a : redes()) r.add(a.getAddress().getHostAddress());
        return r;
    }

    /** Pregunta en la red de casa quién tiene abierta esa sala (para entrar escribiendo el código, sin QR). Contesta con «b» y dónde está, o nada. */
    private void busca(String n, String cod) {
        final int yo = busqueda.incrementAndGet();
        final LinkedBlockingQueue<InetAddress> l = new LinkedBlockingQueue<>();
        if (SALA.matcher(cod).matches()) for (InterfaceAddress ia : redes()) {
            byte[] b = ia.getAddress().getAddress();
            int bits = Math.max(24, ia.getNetworkPrefixLength()), hay = 1 << (32 - Math.min(30, bits)), mio = b[3] & 255, base = mio & -hay;
            for (int i = 1; i < hay - 1; i++) {
                byte[] c = b.clone();
                c[3] = (byte) (base + i);
                try { l.add(InetAddress.getByAddress(c)); } catch (java.net.UnknownHostException e) { /* no pasa */ }
            }
        }
        final java.util.concurrent.atomic.AtomicBoolean ya = new java.util.concurrent.atomic.AtomicBoolean();
        final int cuantos = Math.min(72, l.size());
        final AtomicInteger quedan = new AtomicInteger(cuantos);
        if (cuantos == 0) { cuenta("b", n, ""); return; }
        for (int h = 0; h < cuantos; h++) hilos.execute(() -> {
            for (InetAddress a; yo == busqueda.get() && !ya.get() && (a = l.poll()) != null; ) if (saluda(a, cod) && ya.compareAndSet(false, true)) cuenta("b", n, a.getHostAddress() + ":" + PUERTO);
            if (quedan.decrementAndGet() == 0 && ya.compareAndSet(false, true)) cuenta("b", n, "");
        });
    }
    private boolean saluda(InetAddress a, String cod) {
        try (Socket s = enchufes.para(a)) {
            s.connect(new InetSocketAddress(a, PUERTO), 650);
            s.setSoTimeout(1500);
            s.getOutputStream().write(("GET /hola?c=" + cod + " HTTP/1.1\r\nHost: " + a.getHostAddress() + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
            byte[] b = new byte[12];
            int n = 0;
            for (int k; n < 12 && (k = s.getInputStream().read(b, n, 12 - n)) > 0; ) n += k;
            return n == 12 && new String(b, StandardCharsets.US_ASCII).endsWith("200");
        } catch (IOException e) { return false; }
    }
}
