package com.partyanimal.juego;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;
import org.json.JSONObject;

/**
 * Guarda las versiones del juego. La app trae una dentro (assets/juego) y las que se descargan van a files/juego/N.
 * Una versión recién activada está a prueba: si el juego no llega a arrancar dos veces seguidas, se vuelve a la anterior.
 */
class Almacen {
    private static final Pattern RUTA = Pattern.compile("[A-Za-z0-9_][A-Za-z0-9_-]*(\\.[A-Za-z0-9_-]+)*(/[A-Za-z0-9_][A-Za-z0-9_-]*(\\.[A-Za-z0-9_-]+)*)*");
    private final Context cx;
    private final SharedPreferences pf;
    private final File base;
    private volatile int actual;   // 0 = la que viene en la app

    Almacen(Context cx) {
        this.cx = cx;
        pf = cx.getSharedPreferences("juego", Context.MODE_PRIVATE);
        base = new File(cx.getFilesDir(), "juego");
        actual = pf.getInt("actual", 0);
    }

    static boolean rutaBuena(String p) { return p != null && p.length() < 200 && RUTA.matcher(p).matches(); }

    private File dir(int v) { return new File(base, String.valueOf(v)); }

    int actual() { return actual; }

    /** Elige con qué versión se arranca. Se llama antes de cada carga del juego. */
    synchronized void arranca() {
        int dentro = versionDentro(), prueba = pf.getInt("prueba", 0), v = actual;
        if (v > 0 && (v <= dentro || !completa(v))) v = 0;                          // la app nueva ya trae una igual o mejor
        else if (v > 0 && prueba >= 2) { int a = pf.getInt("antes", 0); v = a > dentro && a != v && completa(a) ? a : 0; }   // no arrancaba
        if (v != actual) prueba = 0;
        actual = v;
        pf.edit().putInt("actual", v).putInt("prueba", v > 0 ? prueba + 1 : 0).commit();
    }

    /** El juego ha arrancado bien: la versión es buena y las demás sobran. */
    synchronized void listo() {
        pf.edit().putInt("prueba", 0).putInt("antes", actual).commit();
        File[] l = base.listFiles();
        if (l != null) for (File f : l) if (!f.getName().equals(String.valueOf(actual))) borra(f);
    }

    synchronized void empieza(int v) { if (v > 0 && v != actual) { borra(dir(v)); dir(v).mkdirs(); } }

    boolean copia(int v, String p) {
        if (!rutaBuena(p) || v <= 0 || v == actual) return false;
        try (InputStream in = abre(p)) { return in != null && escribe(v, p, in); } catch (IOException e) { return false; }
    }

    boolean pon(int v, String p, byte[] datos) {
        if (!rutaBuena(p) || v <= 0 || v == actual) return false;
        try (InputStream in = new java.io.ByteArrayInputStream(datos)) { return escribe(v, p, in); } catch (IOException e) { return false; }
    }

    synchronized boolean activa(int v) {
        if (v <= 0 || v == actual || !completa(v)) return false;
        return pf.edit().putInt("antes", actual).putInt("actual", v).putInt("prueba", 0).commit() && (actual = v) == v;
    }

    /** Un archivo del juego, de la versión activa; null si no existe. */
    InputStream abre(String p) {
        if (!rutaBuena(p)) return null;
        try {
            int v = actual;
            File f = new File(dir(v), p);
            // Las canciones no se descargan con las actualizaciones: valen las que trae la app
            return v > 0 && (f.isFile() || !p.startsWith("canciones/")) ? new FileInputStream(f) : cx.getAssets().open("juego/" + p);
        } catch (IOException e) { return null; }
    }

    private boolean completa(int v) {
        File d = dir(v), j = new File(d, "version.json");
        try (InputStream in = new FileInputStream(j)) {
            JSONObject o = new JSONObject(lee(in)), a = o.getJSONObject("archivos");
            if (o.getInt("v") != v) return false;
            for (java.util.Iterator<String> i = a.keys(); i.hasNext();) if (!new File(d, i.next()).isFile()) return false;
            return a.has("index.html");
        } catch (Exception e) { return false; }
    }

    private int versionDentro() {
        try (InputStream in = cx.getAssets().open("juego/version.json")) { return new JSONObject(lee(in)).getInt("v"); } catch (Exception e) { return 0; }
    }

    private boolean escribe(int v, String p, InputStream in) throws IOException {
        File f = new File(dir(v), p), t = new File(f.getPath() + ".parte");
        File d = f.getParentFile();
        if (d == null || (!d.isDirectory() && !d.mkdirs() && !d.isDirectory())) return false;
        try (OutputStream out = new FileOutputStream(t)) { pasa(in, out); }
        return t.renameTo(f);
    }

    private static String lee(InputStream in) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); pasa(in, o); return new String(o.toByteArray(), StandardCharsets.UTF_8); }

    private static void pasa(InputStream in, OutputStream out) throws IOException { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0;) out.write(b, 0, n); }

    private static void borra(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) borra(x); f.delete(); }
}
