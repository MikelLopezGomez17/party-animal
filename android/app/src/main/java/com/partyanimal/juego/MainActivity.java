package com.partyanimal.juego;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Base64;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.Collections;
import java.util.Map;

/** Party Animal: el juego web a pantalla completa, servido desde el propio móvil. */
public class MainActivity extends Activity {
    static final String SITIO = "appassets.androidplatform.net", INICIO = "https://" + SITIO + "/juego/";
    private Almacen almacen;
    private FrameLayout caja;
    private WebView web;
    private long atras;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        almacen = new Almacen(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        caja = new FrameLayout(this);
        caja.setBackgroundColor(Color.parseColor("#1D1B3A"));
        setContentView(caja);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        // Hueco para la cámara de la pantalla y para el teclado (nombre y código de la sala)
        caja.setOnApplyWindowInsetsListener((v, in) -> {
            int l = 0, t = 0, r = 0, abajo = 0;
            if (Build.VERSION.SDK_INT >= 28) { DisplayCutout c = in.getDisplayCutout(); if (c != null) { l = c.getSafeInsetLeft(); t = c.getSafeInsetTop(); r = c.getSafeInsetRight(); abajo = c.getSafeInsetBottom(); } }
            if (Build.VERSION.SDK_INT >= 30) abajo = Math.max(abajo, in.getInsets(WindowInsets.Type.ime()).bottom);
            v.setPadding(l, t, r, abajo);
            return in;
        });
        abre();
        completa();
    }

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    private void abre() {
        almacen.arranca();
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#7FD0FF"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Puente(), "PAApp");
        web.setWebViewClient(new Cliente());
        caja.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(INICIO);
    }

    private void cierra() {
        if (web == null) return;
        caja.removeView(web);
        web.destroy();
        web = null;
    }

    @SuppressWarnings("deprecation")
    private void completa() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) completa(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { cierra(); super.onDestroy(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        long t = SystemClock.elapsedRealtime();
        if (t - atras < 2500) { super.onBackPressed(); return; }
        atras = t;
        Toast.makeText(this, "Pulsa otra vez para salir del juego", Toast.LENGTH_SHORT).show();
    }

    static String tipo(String p) {
        String e = p.substring(p.lastIndexOf('.') + 1);
        switch (e) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            case "txt": return "text/plain";
            default: return "application/octet-stream";
        }
    }

    /** Responde a lo que pide el juego con los archivos guardados. Lo demás (internet) sigue su camino. */
    WebResourceResponse sirve(Uri u) {
        if (!SITIO.equals(u.getHost())) return null;
        String p = u.getPath() == null ? "" : u.getPath();
        p = p.startsWith("/juego/") ? p.substring(7) : "";
        if (p.isEmpty()) p = "index.html";
        Map<String, String> h = Collections.singletonMap("Cache-Control", "no-store");
        InputStream in = almacen.abre(p);
        String t = tipo(p), c = t.startsWith("text/") || t.endsWith("json") ? "utf-8" : null;
        return in != null ? new WebResourceResponse(t, c, 200, "OK", h, in) : new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
    }

    private class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return sirve(r.getUrl()); }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (SITIO.equals(u.getHost())) return false;
            // Los enlaces de fuera se abren en el navegador, nunca dentro del juego
            if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == web) { cierra(); abre(); } return true; }
    }

    /** Lo que el juego puede pedirle a la app (ver docs/app.js). */
    private class Puente {
        @JavascriptInterface public int version() { return BuildConfig.VERSION_CODE; }
        @JavascriptInterface public void empieza(int v) { almacen.empieza(v); }
        @JavascriptInterface public boolean copia(int v, String p) { return almacen.copia(v, p); }
        @JavascriptInterface public boolean pon(int v, String p, String b64) { try { return almacen.pon(v, p, Base64.decode(b64, Base64.DEFAULT)); } catch (IllegalArgumentException e) { return false; } }
        @JavascriptInterface public boolean activa(int v) { return almacen.activa(v); }
        @JavascriptInterface public void listo() { almacen.listo(); }
        @JavascriptInterface public void salir() { runOnUiThread(MainActivity.this::finishAndRemoveTask); }
        @JavascriptInterface public void recarga() { runOnUiThread(() -> { cierra(); abre(); completa(); }); }
    }
}
