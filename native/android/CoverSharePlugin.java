package com.mehmetozturk.aibookreader;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

@CapacitorPlugin(name = "CoverShare")
public class CoverSharePlugin extends Plugin {
    private static volatile Uri pendingImage;

    public static void captureIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;
        String type = intent.getType();
        if (type == null || !type.startsWith("image/")) return;
        Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null && intent.getClipData() != null && intent.getClipData().getItemCount() > 0)
            uri = intent.getClipData().getItemAt(0).getUri();
        if (uri != null) pendingImage = uri;
    }

    @PluginMethod
    public void openImageSearch(PluginCall call) {
        String query = call.getString("query", "").trim();
        if (query.isEmpty()) { call.reject("Kitap adı bulunamadı."); return; }
        Uri search = Uri.parse("https://www.google.com/search?tbm=isch&q=" + Uri.encode(query));
        Intent intent = new Intent(Intent.ACTION_VIEW, search);
        intent.setPackage("com.android.chrome");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getContext().startActivity(intent); }
        catch (Exception noChrome) {
            try {
                Intent fallback = new Intent(Intent.ACTION_VIEW, search);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
            } catch (Exception error) { call.reject("Tarayıcı açılamadı.", error); return; }
        }
        call.resolve();
    }

    @PluginMethod
    public void getPendingImage(PluginCall call) {
        Uri uri = pendingImage;
        if (uri == null) { call.resolve(new JSObject()); return; }
        try {
            String mime = getContext().getContentResolver().getType(uri);
            if (mime == null || !mime.startsWith("image/")) mime = "image/jpeg";
            try (InputStream input = getContext().getContentResolver().openInputStream(uri);
                 ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                if (input == null) throw new IllegalStateException("Paylaşılan görsel okunamadı.");
                byte[] buffer = new byte[8192]; int count;
                while ((count = input.read(buffer)) != -1) {
                    if (output.size() + count > 12 * 1024 * 1024)
                        throw new IllegalArgumentException("Kapak görseli 12 MB sınırını aşıyor.");
                    output.write(buffer, 0, count);
                }
                JSObject result = new JSObject();
                result.put("dataUrl", "data:" + mime + ";base64," + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP));
                result.put("mimeType", mime);
                pendingImage = null;
                call.resolve(result);
            }
        } catch (Exception error) { call.reject("Paylaşılan kapak görseli alınamadı: " + error.getMessage(), error); }
    }
}
