package com.partyanimal.juego;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.net.Uri;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.browser.customtabs.CustomTabsIntent;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Currency;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Lo que solo tiene la app de Google Play: comprar el juego completo y los packs de Cocotazos, y los anuncios. El juego lo pide con
 * window.PATienda y la respuesta le llega con el aviso «paapp» (ver docs/pack.js y docs/monedero.js). Aquí no se da nada: el recibo lo
 * comprueba nuestro servidor con Google.
 */
class Extras {
    private static final long DESCANSO = 4 * 60_000;   // entre un anuncio y otro, como poco
    private final Activity a;
    private final BillingClient tienda;
    private WebView web;
    private static final String COCOS = "cocos_";   // así empiezan los packs de Cocotazos (docs/packs.js)
    private final Map<String, ProductDetails> cosas = new HashMap<>();   // lo que Google ha dicho que se vende
    private String va = BuildConfig.PRODUCTO;   // lo que se está comprando
    private volatile InterstitialAd anuncio;
    private static final long CADUCA = 55 * 60_000;   // un anuncio guardado vale una hora
    private volatile long cargado;
    private boolean pedido, cargando;   // pedido: ya se ha preguntado por el permiso de los anuncios
    private volatile long ultimo;

    Extras(Activity a) {
        this.a = a;
        tienda = BillingClient.newBuilder(a).setListener(this::comprado).enableAutoServiceReconnection()
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
    }

    void pon(WebView w) {
        web = w;
        if (w != null) w.addJavascriptInterface(new Puente(), "PATienda");
    }

    /** Las páginas de fuera (entrar con Google) se abren encima del juego, en una pestaña del navegador de verdad. */
    boolean abre(Uri u) {
        try { new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(a, u); return true; } catch (ActivityNotFoundException e) { return false; }
    }

    private void di(String q, String... kv) {
        a.runOnUiThread(() -> {
            if (web == null) return;
            try {
                JSONObject o = new JSONObject().put("q", q);
                for (int i = 0; i + 1 < kv.length; i += 2) o.put(kv[i], "true".equals(kv[i + 1]) ? (Object) true : kv[i + 1]);
                web.evaluateJavascript("dispatchEvent(new CustomEvent('paapp',{detail:" + o + "}))", null);
            } catch (JSONException e) { /* no pasa: son textos */ }
        });
    }

    private class Puente {
        @JavascriptInterface public void tienda(String q) {
            a.runOnUiThread(() -> con(() -> {
                switch (q) {
                    case "precio": busca(null, BuildConfig.PRODUCTO); break;
                    case "compra": busca(() -> paga(BuildConfig.PRODUCTO), BuildConfig.PRODUCTO); break;
                    case "recupera": mira(true, BuildConfig.PRODUCTO); break;
                    case "mira": mira(false, BuildConfig.PRODUCTO); break;
                    case "pendientes": mira(false, COCOS); break;
                    default:
                        if (q.startsWith("precios:")) busca(null, q.substring(8).split(","));
                        else if (q.startsWith("hecho:")) gasta(q.substring(6));
                        else if (q.startsWith(COCOS)) busca(() -> paga(q), q);
                }
            }, q));
        }
        @JavascriptInterface public void prepara() { a.runOnUiThread(Extras.this::permiso); }
        /** ¿Hay uno listo para salir? Si no, se pide otro para la próxima vez. */
        @JavascriptInterface public boolean hayAnuncio() { boolean si = fresco() && toca(); if (!si) a.runOnUiThread(() -> { if (pedido) carga(); }); return si; }
        @JavascriptInterface public void anuncio() { a.runOnUiThread(Extras.this::ensena); }
        /** ¿Hay que ofrecer cambiar lo que se contestó sobre los anuncios? */
        @JavascriptInterface public boolean cambiaPermiso() { return UserMessagingPlatform.getConsentInformation(a).getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED; }
        @JavascriptInterface public void permiso() { a.runOnUiThread(() -> UserMessagingPlatform.showPrivacyOptionsForm(a, e -> { })); }
    }

    // ---------- Google Play ----------
    /** Hace algo con la tienda, conectándose antes si hace falta. */
    private void con(Runnable si, String q) {
        if (tienda.isReady()) { si.run(); return; }
        tienda.startConnection(new BillingClientStateListener() {
            private boolean ya;
            @Override public void onBillingSetupFinished(BillingResult r) {
                if (ya) return;
                ya = true;
                if (r.getResponseCode() == BillingResponseCode.OK) a.runOnUiThread(si); else if (!q.equals("mira") && !q.equals("pendientes") && !q.startsWith("hecho:")) di("compra", "est", "mal");
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    /** Lo que cuesta cada cosa en el país de quien juega. Con la oferta de salida, Google dice también el precio de siempre. */
    private void busca(Runnable luego, String... ids) {
        List<QueryProductDetailsParams.Product> q = new ArrayList<>();
        for (String id : ids) q.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
        tienda.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(q).build(), (r, res) -> {
            for (String id : ids) cosas.remove(id);
            boolean hay = false;
            if (r.getResponseCode() == BillingResponseCode.OK) for (ProductDetails p : res.getProductDetailsList()) {
                ProductDetails.OneTimePurchaseOfferDetails o = oferta(p);
                if (o == null) continue;
                hay = true;
                cosas.put(p.getProductId(), p);
                Long antes = o.getFullPriceMicros();
                if (p.getProductId().startsWith(COCOS)) di("cocos", "id", p.getProductId(), "precio", o.getFormattedPrice());
                else di("precio", "precio", o.getFormattedPrice(), "antes", antes == null || antes <= o.getPriceAmountMicros() ? "" : dinero(antes, o.getPriceCurrencyCode()));
            }
            if (!hay) di("compra", "est", "mal"); else if (luego != null) a.runOnUiThread(luego);
        });
    }

    /** La oferta más barata que tiene ahora. */
    private static ProductDetails.OneTimePurchaseOfferDetails oferta(ProductDetails p) {
        ProductDetails.OneTimePurchaseOfferDetails x = null;
        if (p != null && p.getOneTimePurchaseOfferDetailsList() != null)
            for (ProductDetails.OneTimePurchaseOfferDetails o : p.getOneTimePurchaseOfferDetailsList()) if (x == null || o.getPriceAmountMicros() < x.getPriceAmountMicros()) x = o;
        return x;
    }

    static String dinero(long micros, String moneda) {
        NumberFormat f = NumberFormat.getCurrencyInstance();
        f.setCurrency(Currency.getInstance(moneda));
        return f.format(micros / 1e6);
    }

    private void paga(String id) {
        ProductDetails x = cosas.get(id);
        ProductDetails.OneTimePurchaseOfferDetails oferta = oferta(x);
        if (oferta == null) { di("compra", "est", "mal"); return; }
        va = id;
        BillingFlowParams.ProductDetailsParams.Builder p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(x);
        if (oferta.getOfferToken() != null) p.setOfferToken(oferta.getOfferToken());
        BillingResult r = tienda.launchBillingFlow(a, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(p.build())).build());
        if (r.getResponseCode() != BillingResponseCode.OK) comprado(r, null);
    }

    private void comprado(BillingResult r, List<Purchase> l) {
        int c = r.getResponseCode();
        if (c == BillingResponseCode.OK && l != null) entrega(l, true, "");
        else if (c == BillingResponseCode.ITEM_ALREADY_OWNED) mira(true, va.startsWith(COCOS) ? COCOS : va);
        else di("compra", "est", c == BillingResponseCode.USER_CANCELED ? "cancelada" : "mal");
    }

    /** Los Cocotazos de una compra ya están en la cuenta: se gasta, para poder comprar otra vez el mismo pack. (El servidor también lo hace; así este aparato se entera ya.) */
    private void gasta(String recibo) { tienda.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(recibo).build(), (r, x) -> { }); }

    /** Lo que ya está comprado con la cuenta de Google de este aparato. `que`: el juego completo o los packs que no han llegado a entrar. */
    private void mira(boolean pedido, String que) {
        tienda.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r, l) -> {
            if (r.getResponseCode() != BillingResponseCode.OK) { if (pedido) di("compra", "est", "mal"); } else if (!entrega(l, pedido, que) && pedido) di("compra", "est", "nada");
        });
    }

    private boolean entrega(List<Purchase> l, boolean nuevo, String que) {
        boolean hay = false;
        for (Purchase p : l) for (String id : p.getProducts()) if (id.startsWith(que)) {
            hay = true;
            String t = p.getPurchaseToken();
            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) di("recibo", "tienda", "google", "recibo", t, "nuevo", nuevo ? "true" : "", "cocos", id.startsWith(COCOS) ? id : "", "fin", t);
            else if (nuevo) di("compra", "est", "pendiente");
        }
        return hay;
    }

    // ---------- Anuncios ----------
    /** Pregunta por el permiso de los anuncios (donde la ley lo pide) y deja uno preparado. Solo lo pide la pantalla que aloja y sin el pack. */
    private void permiso() {
        if (pedido) { carga(); return; }
        pedido = true;
        ConsentInformation i = UserMessagingPlatform.getConsentInformation(a);
        i.requestConsentInfoUpdate(a, new ConsentRequestParameters.Builder().build(),
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(a, e -> empieza(i)), e -> empieza(i));
    }

    private void empieza(ConsentInformation i) {
        if (!i.canRequestAds()) { pedido = false; return; }
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder().setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G).build());
        new Thread(() -> MobileAds.initialize(a, s -> a.runOnUiThread(this::carga))).start();
    }

    private boolean fresco() { return anuncio != null && SystemClock.elapsedRealtime() - cargado < CADUCA; }
    private boolean toca() { return ultimo == 0 || SystemClock.elapsedRealtime() - ultimo >= DESCANSO; }
    private void carga() {
        if (fresco() || cargando || a.isDestroyed() || !UserMessagingPlatform.getConsentInformation(a).canRequestAds()) return;
        cargando = true;
        InterstitialAd.load(a, BuildConfig.ANUNCIO, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override public void onAdLoaded(InterstitialAd x) { cargando = false; cargado = SystemClock.elapsedRealtime(); anuncio = x; }
            @Override public void onAdFailedToLoad(LoadAdError e) { cargando = false; }
        });
    }

    private void ensena() {
        InterstitialAd x = anuncio;
        if (x == null || !fresco() || !toca()) { di("anuncio", "est", "nada"); if (pedido) carga(); return; }
        anuncio = null;
        ultimo = SystemClock.elapsedRealtime();
        x.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdDismissedFullScreenContent() { di("anuncio", "est", "cerrado"); carga(); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) { di("anuncio", "est", "nada"); carga(); }
        });
        x.show(a);
    }
}
