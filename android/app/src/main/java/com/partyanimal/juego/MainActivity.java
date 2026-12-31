package com.partyanimal.juego;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.Uri;
import android.net.wifi.WifiManager;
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
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.Socket;
import java.util.Collections;
import java.util.Map;

/** CoCo Party: el juego web a pantalla completa, servido desde el propio móvil. */
public class MainActivity extends Activity {
    static final String SITIO = "appassets.androidplatform.net", INICIO = "https://" + SITIO + "/juego/";
    private Almacen almacen;
    private FrameLayout caja;
    private WebView web;
    private long atras;
    private static final int PIDE_ARCHIVOS = 7, PIDE_CAMARA = 8;
    private PermissionRequest camara;   // el escáner del QR, mientras se contesta si puede usar la cámara
    private String sala = "";   // la del QR con el que se ha abierto la app
    private String google = "";   // la dirección con la que ha vuelto Google
    private ValueCallback<Uri[]> espera;   // la página que está esperando los archivos elegidos
    private Red red;   // jugar sin internet, por la red de casa
    private WifiManager.WifiLock wifi;   // para que la wifi conteste sin pereza mientras se juega
    private String sitio = "";   // dónde está la pantalla del QR, si es de la red de casa
    private Extras extras;   // lo que solo tiene la app de la tienda: compras y anuncios

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        almacen = new Almacen(this);
        extras = new Extras(this);
        red = new Red(almacen::abre, this::enchufe, () -> runOnUiThread(() -> {
            String t = red.recoge();
            if (web != null && !t.isEmpty()) web.evaluateJavascript("window.paRed&&paRed(" + t + ")", null);
        }));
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
        // (al volver desde la lista de apps recientes, Android repite el último aviso: ese ya no cuenta)
        if (b == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) { sala = codigo(getIntent().getData()); sitio = casa(getIntent().getData()); google = deGoogle(getIntent().getData()); }
        abre();
        completa();
    }

    /** El código de la sala o el pase de 5 números que da el navegador: partyanimal://sala/12345 (la app casera hasta la 6 solo admite números). Cualquier otra cosa no vale. */
    static String codigo(Uri u) {
        if (u == null || !u.isHierarchical()) return "";
        boolean mio = BuildConfig.ESQUEMA.equals(u.getScheme());
        if (mio && !"sala".equals(u.getHost()) && casa(u).isEmpty()) return "";
        String c = mio ? u.getLastPathSegment() : u.getQueryParameter("sala");
        return c != null && c.matches("[0-9A-Z]{5}") ? c : "";
    }

    /** Dónde está la pantalla, si el QR es de una red de casa: partyanimal://casa/192.168.1.34:8765/C2D3F. O "". */
    static String casa(Uri u) {
        if (u == null || !u.isHierarchical() || !BuildConfig.ESQUEMA.equals(u.getScheme()) || !"casa".equals(u.getHost()) || u.getPathSegments().size() != 2) return "";
        String d = u.getPathSegments().get(0);
        return Red.deCasa(d) != null ? d : "";
    }

    /** Un enchufe que llegue a un aparato de la red de casa. Cuando la wifi no tiene internet, Android lo saca todo por los datos del móvil: hay que pedirle esa red. */
    private Socket enchufe(InetAddress a) throws IOException {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        for (Network n : cm.getAllNetworks()) {
            LinkProperties lp = cm.getLinkProperties(n);
            if (lp != null) for (LinkAddress l : lp.getLinkAddresses()) if (Red.vecinas(l.getAddress(), a, l.getPrefixLength())) return n.getSocketFactory().createSocket();
        }
        return new Socket();   // (el móvil que comparte su red llega sin más)
    }

    @SuppressWarnings("deprecation")
    private synchronized void despierta(boolean si) {
        if (wifi == null) {
            wifi = ((WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE)).createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "coco:juego");
            wifi.setReferenceCounted(false);
        }
        if (si) wifi.acquire(); else if (wifi.isHeld()) wifi.release();
    }

    /** Lo que trae Google al volver, tal cual (state, code…), o "". Solo sirve si lo ha pedido este mismo juego: lo mira cuenta.js. */
    static String deGoogle(Uri u) {
        String q = u != null && u.isHierarchical() && BuildConfig.ESQUEMA.equals(u.getScheme()) && "google".equals(u.getHost()) ? u.getEncodedQuery() : null;
        return q != null && q.length() < 4000 && q.matches("[A-Za-z0-9%&=._~+/:,-]+") ? q : "";
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String g = deGoogle(i.getData());
        if (!g.isEmpty() && web != null) { web.evaluateJavascript("!!(window.paGoogle&&paGoogle('" + g + "'))", r -> { if (!"true".equals(r) && web != null) web.loadUrl(INICIO + "?" + g); }); return; }
        String c = codigo(i.getData()), d = casa(i.getData());
        if (c.isEmpty() || web == null) return;
        // Si el juego aún no ha arrancado y no contesta, se abre ya en esa sala
        web.evaluateJavascript("!!(window.paSala&&paSala('" + c + "','" + d + "'))", r -> { if (!"true".equals(r) && web != null) web.loadUrl(INICIO + "?sala=" + c + "&r=" + d); });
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
        s.setAllowContentAccess(true);   // los archivos que se eligen llegan como content://
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Puente(), "PAApp");
        extras.pon(web);
        web.setWebViewClient(new Cliente());
        web.setWebChromeClient(new Ventanas());
        caja.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(!google.isEmpty() ? INICIO + "?" + google : sala.isEmpty() ? INICIO : INICIO + "?sala=" + sala + "&r=" + sitio);
        sala = google = sitio = "";
    }

    private void cierra() {
        entrega(null);
        camara = null;
        extras.pon(null);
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
    @Override protected void onDestroy() { cierra(); red.apaga(); despierta(false); super.onDestroy(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        long t = SystemClock.elapsedRealtime();
        if (t - atras < 2500) { super.onBackPressed(); return; }
        atras = t;
        Toast.makeText(this, R.string.salir, Toast.LENGTH_SHORT).show();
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
            if ("https".equals(u.getScheme()) && !extras.abre(u)) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sin navegador */ }
            return true;
        }

        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v == web) { cierra(); abre(); } return true; }
    }

    /** Elegir archivos: las canciones de «Música personalizada». Solo se leen los que toca quien juega. */
    private class Ventanas extends WebChromeClient {
        // La cámara, solo para escanear el QR de la sala y solo si lo pide el propio juego
        @Override public void onPermissionRequest(PermissionRequest r) {
            if (!SITIO.equals(r.getOrigin().getHost()) || !java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) { r.deny(); return; }
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return; }
            if (camara != null) camara.deny();
            camara = r;
            requestPermissions(new String[]{Manifest.permission.CAMERA}, PIDE_CAMARA);
        }

        @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (r == camara) camara = null; }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            entrega(null);
            espera = cb;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("audio/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(Intent.createChooser(i, getString(R.string.canciones)), PIDE_ARCHIVOS); } catch (ActivityNotFoundException e) { entrega(null); }
            return true;
        }
    }

    @Override public void onRequestPermissionsResult(int req, String[] p, int[] res) {
        super.onRequestPermissionsResult(req, p, res);
        PermissionRequest r = camara;
        if (req != PIDE_CAMARA || r == null) return;
        camara = null;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else r.deny();
    }

    private void entrega(Uri[] u) {
        ValueCallback<Uri[]> cb = espera;
        espera = null;
        if (cb != null) cb.onReceiveValue(u);
    }

    static Uri[] elegidos(int res, Intent d) {
        if (res != RESULT_OK || d == null) return null;
        ClipData c = d.getClipData();
        if (c != null && c.getItemCount() > 0) {
            Uri[] u = new Uri[c.getItemCount()];
            for (int k = 0; k < u.length; k++) u[k] = c.getItemAt(k).getUri();
            return u;
        }
        return d.getData() == null ? null : new Uri[]{d.getData()};
    }

    @SuppressWarnings("deprecation")
    @Override protected void onActivityResult(int req, int res, Intent d) {
        if (req == PIDE_ARCHIVOS) entrega(elegidos(res, d)); else super.onActivityResult(req, res, d);
    }

    /** Lo que el juego puede pedirle a la app (ver docs/app.js). */
    private class Puente {
        @JavascriptInterface public int version() { return BuildConfig.VERSION_CODE; }
        @JavascriptInterface public void empieza(int v) { almacen.empieza(v); }
        @JavascriptInterface public boolean copia(int v, String p) { return almacen.copia(v, p); }
        @JavascriptInterface public boolean pon(int v, String p, String b64) { try { return almacen.pon(v, p, Base64.decode(b64, Base64.DEFAULT)); } catch (IllegalArgumentException e) { return false; } }
        @JavascriptInterface public boolean activa(int v) { boolean si = almacen.activa(v); red.olvida(); return si; }
        @JavascriptInterface public void listo() { almacen.listo(); }
        /** Jugar sin internet (ver docs/red.js). */
        @JavascriptInterface public String red(String q, String a) {
            if (q.equals("abre") || q.equals("une")) despierta(true); else if (q.equals("cierra") || q.equals("deja")) despierta(false);
            return red.pide(q, a);
        }
        @JavascriptInterface public void salir() { runOnUiThread(MainActivity.this::finishAndRemoveTask); }
        @JavascriptInterface public void recarga() { runOnUiThread(() -> { cierra(); abre(); completa(); }); }
    }
}
