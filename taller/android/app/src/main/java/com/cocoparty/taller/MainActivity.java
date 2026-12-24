package com.cocoparty.taller;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

/** CoCo Taller: abre la página del Taller. Lo que enseña está en internet y se pone al día solo; sin conexión sale lo último que se vio. */
public class MainActivity extends Activity {
    static final String SITIO = "mikellopezgomez17.github.io", RUTA = "/party-animal/taller/", INICIO = "https://" + SITIO + RUTA;
    private FrameLayout caja;
    private WebView web;
    private long atras;
    private boolean guardado, tumbado;   // guardado: no hay internet y se tira de lo que hay en el móvil

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        caja = new FrameLayout(this);
        caja.setBackgroundColor(Color.parseColor("#FFFDF7"));
        setContentView(caja);
        // Sitio para las barras del móvil, la cámara y el teclado. Con un minijuego en marcha, a pantalla completa
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            caja.setOnApplyWindowInsetsListener((v, in) -> {
                Insets i = in.getInsets((tumbado ? 0 : WindowInsets.Type.systemBars()) | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        abre();
    }

    static boolean esMia(Uri u) { return "https".equals(u.getScheme()) && SITIO.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(RUTA) && !u.getPath().endsWith(".apk"); }

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    private void abre() {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#FFF3D6"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setCacheMode(guardado ? WebSettings.LOAD_CACHE_ELSE_NETWORK : WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Puente(), "TallerApp");
        web.setWebViewClient(new Cliente());
        caja.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(INICIO);
    }

    private void cierra() { if (web == null) return; caja.removeView(web); web.destroy(); web = null; }

    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { cierra(); super.onDestroy(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        // Primero cierra lo que haya abierto en la página; si no hay nada, dos veces para salir
        web.evaluateJavascript("!!(window.atras&&atras())", r -> {
            if ("true".equals(r)) return;
            long t = SystemClock.elapsedRealtime();
            if (t - atras < 2500) { finish(); return; }
            atras = t;
            Toast.makeText(this, "Pulsa otra vez para salir", Toast.LENGTH_SHORT).show();
        });
    }

    private class Cliente extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (esMia(u)) return false;
            // Lo de fuera (y la descarga de la app nueva) va al navegador
            if ("https".equals(u.getScheme()) || "mailto".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
            return true;
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame() || v != web) return;
            if (!guardado) { guardado = true; v.post(() -> { cierra(); abre(); }); return; }
            guardado = false;
            v.loadDataWithBaseURL(null, "<!doctype html><meta name=viewport content='width=device-width'><body style='margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;box-sizing:border-box;background:#fff3d6;color:#1d1b3a;font:700 18px sans-serif;text-align:center'>No hay conexión.<br>Conéctate a internet y prueba otra vez.<a href='" + INICIO + "' style='padding:12px 20px;border:3px solid #1d1b3a;border-radius:14px;background:#ff8a3d;color:#1d1b3a;text-decoration:none'>Probar otra vez</a>", "text/html", "utf-8", null);
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == web) { cierra(); abre(); } return true; }
    }

    /** Lo que la página puede pedirle a la app (ver taller/pagina/taller.js). */
    private class Puente {
        @JavascriptInterface public int version() { return BuildConfig.VERSION_CODE; }
        @JavascriptInterface public void copia(String t) { runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Cambios del Taller", t))); }
        @JavascriptInterface public void comparte(String t) { runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t), "Enviar mis cambios"))); }
        @JavascriptInterface public void gira(boolean si) { runOnUiThread(() -> pon(si)); }
    }

    /** Minijuego en marcha: tumbado y sin barras. Al cerrarlo, todo como estaba. */
    private void pon(boolean si) {
        tumbado = si;
        setRequestedOrientation(si ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_FULL_USER);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); if (si) c.hide(WindowInsets.Type.systemBars()); else c.show(WindowInsets.Type.systemBars()); }
            caja.requestApplyInsets();
        }
    }
}
