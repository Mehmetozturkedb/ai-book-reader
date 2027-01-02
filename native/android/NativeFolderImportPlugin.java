package com.mehmetozturk.aibookreader;

import android.content.Intent;
import androidx.activity.result.ActivityResult;
import android.net.Uri;
import android.database.Cursor;
import android.provider.DocumentsContract;
import android.util.Base64;
import android.webkit.MimeTypeMap;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@CapacitorPlugin(name = "NativeFolderImport")
public class NativeFolderImportPlugin extends Plugin {
    @PluginMethod
    public void pickFolder(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "folderPicked");
    }

    @com.getcapacitor.annotation.ActivityCallback
    private void folderPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != android.app.Activity.RESULT_OK || data == null || data.getData() == null) {
            call.resolve(new JSObject()); return;
        }
        Uri tree = data.getData();
        try {
            getContext().getContentResolver().takePersistableUriPermission(tree, data.getFlags() & (Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION));
            String rootId = DocumentsContract.getTreeDocumentId(tree);
            String rootName = getDocumentName(tree, rootId);
            String rootPrefix = rootName.isEmpty() ? "" : rootName + "/";
            List<JSObject> found = new ArrayList<>();
            walk(tree, rootId, rootPrefix, found, new HashSet<String>());
            JSArray array = new JSArray();
            for (JSObject item : found) array.put(item);
            JSObject out = new JSObject(); out.put("files", array); call.resolve(out);
        } catch (Exception error) { call.reject("Klasör okunamadı: " + error.getMessage(), error); }
    }

    private String getDocumentName(Uri tree, String documentId) {
        Uri document = DocumentsContract.buildDocumentUriUsingTree(tree, documentId);
        String[] columns = { DocumentsContract.Document.COLUMN_DISPLAY_NAME };
        try (Cursor cursor = getContext().getContentResolver().query(document, columns, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String name = cursor.getString(0);
                if (name != null && !name.trim().isEmpty()) return name.trim();
            }
        } catch (Exception error) {
            android.util.Log.w("NativeFolderImport", "Seçilen ana klasörün adı okunamadı", error);
        }
        int separator = documentId.lastIndexOf('/');
        String fallback = separator >= 0 ? documentId.substring(separator + 1) : documentId;
        int colon = fallback.lastIndexOf(':');
        if (colon >= 0) fallback = fallback.substring(colon + 1);
        return fallback.trim();
    }

    private void walk(Uri tree, String parentId, String prefix, List<JSObject> out, Set<String> visited) throws Exception {
        // Some document providers may expose repeated document IDs. Track visited
        // directories to avoid cycles without silently truncating deep folder trees.
        if (!visited.add(parentId)) return;
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId);
        String[] columns = { DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_LAST_MODIFIED, DocumentsContract.Document.COLUMN_SIZE };
        try (Cursor cursor = getContext().getContentResolver().query(children, columns, null, null, null)) {
            if (cursor == null) return;
            while (cursor.moveToNext()) {
                String id = cursor.getString(0), name = cursor.getString(1), mime = cursor.getString(2);
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    walk(tree, id, prefix + name + "/", out, visited);
                } else if (name != null && name.matches("(?i).*\\.(pdf|epub|txt)$")) {
                    JSObject item = new JSObject();
                    item.put("uri", DocumentsContract.buildDocumentUriUsingTree(tree, id).toString());
                    item.put("name", name); item.put("relativePath", prefix + name);
                    item.put("mimeType", mime == null ? "application/octet-stream" : mime);
                    item.put("lastModified", cursor.getLong(3)); item.put("size", cursor.isNull(4) ? 0L : cursor.getLong(4)); out.add(item);
                }
            }
        }
    }

    @PluginMethod
    public void readFile(PluginCall call) {
        String value = call.getString("uri");
        if (value == null) { call.reject("Dosya yolu eksik."); return; }
        try (InputStream in = getContext().getContentResolver().openInputStream(Uri.parse(value));
             ByteArrayOutputStream encoded = new ByteArrayOutputStream()) {
            if (in == null) throw new IllegalStateException("Dosya açılamadı.");
            // Encode while reading so we do not also retain a second full-size
            // raw byte array via ByteArrayOutputStream.toByteArray().
            android.util.Base64OutputStream base64 = new android.util.Base64OutputStream(encoded, Base64.NO_WRAP);
            byte[] buffer = new byte[65536];
            int n;
            long totalBytes = 0;
            try {
                while ((n = in.read(buffer)) != -1) {
                    totalBytes += n;
                    if (totalBytes > 100L * 1024L * 1024L) {
                        throw new IllegalArgumentException("Dosya 100 MB sınırını aşıyor.");
                    }
                    base64.write(buffer, 0, n);
                }
            } finally {
                base64.close();
            }
            JSObject result = new JSObject();
            result.put("base64", encoded.toString("US-ASCII"));
            call.resolve(result);
        } catch (Exception error) { call.reject("Dosya okunamadı: " + error.getMessage(), error); }
    }
}