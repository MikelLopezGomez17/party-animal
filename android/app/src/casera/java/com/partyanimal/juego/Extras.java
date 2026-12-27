package com.partyanimal.juego;

import android.app.Activity;
import android.net.Uri;
import android.webkit.WebView;

/** La app casera no vende nada ni lleva anuncios. */
class Extras {
    Extras(Activity a) { }
    void pon(WebView w) { }
    boolean abre(Uri u) { return false; }
}
