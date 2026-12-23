package com.partyanimal.juego;

import static org.junit.Assert.*;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {28, 34})
public class ArchivosTest {
    private static final Uri A = Uri.parse("content://x/1"), B = Uri.parse("content://x/2");
    @Test public void variasCanciones() {
        ClipData c = ClipData.newRawUri("", A); c.addItem(new ClipData.Item(B));
        Intent i = new Intent(); i.setClipData(c);
        assertArrayEquals(new Uri[]{A, B}, MainActivity.elegidos(Activity.RESULT_OK, i));
    }
    @Test public void unaCancion() { assertArrayEquals(new Uri[]{A}, MainActivity.elegidos(Activity.RESULT_OK, new Intent().setData(A))); }
    @Test public void siSeCancelaNoHayNada() {
        assertNull(MainActivity.elegidos(Activity.RESULT_CANCELED, new Intent().setData(A)));
        assertNull(MainActivity.elegidos(Activity.RESULT_OK, null));
        assertNull(MainActivity.elegidos(Activity.RESULT_OK, new Intent()));
    }
}
