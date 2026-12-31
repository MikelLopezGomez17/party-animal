package com.partyanimal.juego;
import com.sun.net.httpserver.*;
import java.io.*; import java.net.*; import java.nio.charset.StandardCharsets; import java.nio.file.*; import java.util.*;
/** Solo para pruebas: hace de app en este ordenador. java Banco carpeta puerto [puertoRed]. La página (en 127.0.0.1:puerto) usa /pide y /oye. */
public class Banco {
    public static void main(String[] a) throws Exception {
        Path d = Paths.get(a[0]).toAbsolutePath(); int p = Integer.parseInt(a[1]);
        final Object lock = new Object(); final Red[] r = new Red[1];
        r[0] = new Red(q -> { Path f = d.resolve(q).normalize(); try { return f.startsWith(d) && Files.isRegularFile(f) ? new ByteArrayInputStream(Files.readAllBytes(f)) : null; } catch (IOException e) { return null; } }, x -> new Socket(), () -> { synchronized (lock) { lock.notifyAll(); } });
        HttpServer h = HttpServer.create(new InetSocketAddress("127.0.0.1", p), 50);
        h.createContext("/pide", x -> { String[] q = new String(Red.todo(x.getRequestBody()), StandardCharsets.UTF_8).split("\n", 2); byte[] b = r[0].pide(q[0], q.length > 1 ? q[1] : "").getBytes(StandardCharsets.UTF_8); x.getResponseHeaders().set("Content-Type", "text/plain; charset=utf-8"); x.getResponseHeaders().set("Access-Control-Allow-Origin", "*"); x.sendResponseHeaders(200, b.length == 0 ? -1 : b.length); if (b.length > 0) x.getResponseBody().write(b); x.close(); });
        h.createContext("/oye", x -> { x.getResponseHeaders().set("Content-Type", "text/event-stream"); x.getResponseHeaders().set("Access-Control-Allow-Origin", "*"); x.sendResponseHeaders(200, 0); OutputStream o = x.getResponseBody(); try { for (;;) { String t; synchronized (lock) { t = r[0].recoge(); if (t.isEmpty()) { lock.wait(5000); t = r[0].recoge(); } } o.write((t.isEmpty() ? ": ok\n\n" : "data: " + t + "\n\n").getBytes(StandardCharsets.UTF_8)); o.flush(); } } catch (Exception e) { /* se ha ido */ } finally { x.close(); } });
        h.createContext("/", x -> { String q = x.getRequestURI().getPath().substring(1); if (q.isEmpty()) q = "index.html"; Path f = d.resolve(q).normalize(); if (!f.startsWith(d) || !Files.isRegularFile(f)) { x.sendResponseHeaders(404, -1); x.close(); return; } byte[] b = Files.readAllBytes(f); x.getResponseHeaders().set("Content-Type", Red.tipo(q)); x.getResponseHeaders().set("Cache-Control", "no-store"); x.sendResponseHeaders(200, b.length); x.getResponseBody().write(b); x.close(); });
        h.setExecutor(java.util.concurrent.Executors.newCachedThreadPool()); h.start(); System.out.println("banco " + p);
    }
}
