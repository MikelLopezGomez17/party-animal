package com.partyanimal.juego;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.net.Uri;
import java.util.Locale;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class TiendaTest {
    private static String sala(String u) { return MainActivity.codigo(Uri.parse(u)); }
    private static String goo(String u) { return MainActivity.deGoogle(Uri.parse(u)); }

    @Test public void salas() {
        assertEquals("C2D3F", sala("cocoparty://sala/C2D3F"));
        assertEquals("C2D3F", sala("https://cocopartygame.com/?sala=C2D3F"));
        assertEquals("", sala("cocoparty://google/C2D3F"));
        assertEquals("", sala("cocoparty://sala/C2D3F');alert(1"));
        assertEquals("", sala("cocoparty://sala/c2d3f"));
        assertEquals("", MainActivity.codigo(null));
    }

    @Test public void vueltaDeGoogle() {
        assertEquals("state=abc&code=4%2F0A-_x", goo("cocoparty://google?state=abc&code=4%2F0A-_x"));
        assertEquals("", goo("cocoparty://sala?state=abc"));
        assertEquals("", goo("https://google/?state=abc"));
        assertEquals("", goo("cocoparty://google?state=a'b"));   // nada que pueda salirse de las comillas
        assertEquals("", goo("cocoparty://google"));
    }

    @Test public void precios() {
        Locale.setDefault(new Locale("es", "ES"));
        assertEquals("5,99", Extras.dinero(5_990_000L, "EUR").replaceAll("[^0-9,]", ""));
        assertTrue(Extras.dinero(5_990_000L, "EUR").contains("€"));
    }

    @Test public void esLaDeLaTienda() {
        assertEquals("com.cocoparty.juego", BuildConfig.APPLICATION_ID);
        assertEquals("cocoparty", BuildConfig.ESQUEMA);
    }
}
