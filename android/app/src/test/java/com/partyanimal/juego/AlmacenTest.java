package com.partyanimal.juego;

import static org.junit.Assert.*;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 34})
public class AlmacenTest {
    private Context cx;
    private Almacen a;
    @Before public void antes() { cx = RuntimeEnvironment.getApplication(); a = new Almacen(cx); a.arranca(); }

    private static String lee(InputStream in) throws Exception { try (InputStream i = in) { return new String(i.readAllBytes(), StandardCharsets.UTF_8); } }
    private static byte[] b(String s) { return s.getBytes(StandardCharsets.UTF_8); }
    private void baja(Almacen x, int v) {
        x.empieza(v);
        assertTrue(x.pon(v, "index.html", b("juego " + v)));
        assertTrue(x.copia(v, "vendor/OutlineEffect.js"));
        assertTrue(x.pon(v, "version.json", b("{\"v\":" + v + ",\"archivos\":{\"index.html\":\"x\",\"vendor/OutlineEffect.js\":\"y\"}}")));
    }

    @Test public void traeElJuegoDentro() throws Exception {
        assertEquals(0, a.actual());
        assertTrue(lee(a.abre("index.html")).contains("Party Animal"));
        assertTrue(lee(a.abre("vendor/three.module.min.js")).length() > 600000);
        assertNull(a.abre("no-existe.js"));
    }

    @Test public void actualizaYSeQueda() throws Exception {
        baja(a, 900); assertTrue(a.activa(900));
        Almacen n = new Almacen(cx); n.arranca(); assertEquals(900, n.actual()); assertEquals("juego 900", lee(n.abre("index.html")));
        assertTrue(lee(n.abre("vendor/OutlineEffect.js")).contains("OutlineEffect"));
        n.listo();
        for (int i = 0; i < 5; i++) { n = new Almacen(cx); n.arranca(); assertEquals(900, n.actual()); n.listo(); }
        baja(n, 901); assertTrue(n.activa(901)); n.arranca(); n.listo(); assertEquals("juego 901", lee(n.abre("index.html")));
        assertFalse(new java.io.File(cx.getFilesDir(), "juego/900").exists());
    }

    @Test public void siNoArrancaVuelveALaAnterior() {
        baja(a, 900); a.activa(900); a.arranca(); a.listo();
        baja(a, 901); a.activa(901);
        a.arranca(); assertEquals(901, a.actual());            // falla
        a = new Almacen(cx); a.arranca(); assertEquals(901, a.actual());   // falla otra vez
        a = new Almacen(cx); a.arranca(); assertEquals(900, a.actual());
    }

    @Test public void siLaPrimeraNoArrancaVuelveALaDeDentro() {
        baja(a, 900); a.activa(900); a.arranca(); a.arranca(); a.arranca(); assertEquals(0, a.actual());
    }

    @Test public void incompletaNoSeActiva() {
        a.empieza(900); assertTrue(a.pon(900, "index.html", b("x"))); assertFalse(a.activa(900));
        assertTrue(a.pon(900, "version.json", b("{\"v\":900,\"archivos\":{\"index.html\":\"x\",\"falta.js\":\"y\"}}"))); assertFalse(a.activa(900)); assertEquals(0, a.actual());
    }

    @Test public void masViejaQueLaDeDentroNoSeUsa() { baja(a, 1); a.activa(1); a.arranca(); assertEquals(0, a.actual()); }

    @Test public void rutasPeligrosas() {
        for (String p : new String[]{"../x", "a/../../x", "/etc/x", "a//b", "", ".oculto", "a/.b", "a\\b", null}) { assertFalse(String.valueOf(p), Almacen.rutaBuena(p)); assertFalse(a.pon(900, p, b("x"))); assertNull(a.abre(p)); }
        assertTrue(Almacen.rutaBuena("vendor/three.module.min.js")); assertTrue(Almacen.rutaBuena("img/icon-192.png"));
    }

    @Test public void laPantallaSirveElJuego() throws Exception {
        MainActivity m = Robolectric.buildActivity(MainActivity.class).setup().get();
        WebResourceResponse r = m.sirve(Uri.parse(MainActivity.INICIO)); assertEquals(200, r.getStatusCode()); assertEquals("text/html", r.getMimeType());
        assertEquals("text/javascript", m.sirve(Uri.parse(MainActivity.INICIO + "main.js?x=1")).getMimeType());
        assertEquals(404, m.sirve(Uri.parse(MainActivity.INICIO + "nada.js")).getStatusCode());
        assertNull(m.sirve(Uri.parse("https://example.com/juego/index.html")));
    }
}
