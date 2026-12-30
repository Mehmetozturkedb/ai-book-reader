package org.mehmetozturk.aibookreader.sedapoc;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final int PICK_BERT = 1;
    private static final int PICK_ENCODER = 2;
    private static final int PICK_DECODER = 3;

    private TextView status;
    private File bertFile;
    private File encoderFile;
    private File decoderFile;
    private OrtEnvironment environment;
    private OrtSession bertSession;
    private OrtSession encoderSession;
    private OrtSession decoderSession;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        buildUi();
        status.setText("Üç AYSUN ONNX dosyasını seçin. Modeller uygulamaya gömülü değildir.\n\nBu deney yalnızca model oturumlarının Android'de açılabildiğini doğrular; henüz ses üretmez.");
    }

    private void buildUi() {
        ScrollView scroll = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(28, 28, 28, 28);
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText("AYSUN • Android ONNX denemesi");
        title.setTextSize(22);
        root.addView(title);

        addPicker(root, "1. BERT modelini seç", PICK_BERT);
        addPicker(root, "2. Encoder modelini seç", PICK_ENCODER);
        addPicker(root, "3. Decoder modelini seç", PICK_DECODER);

        Button load = new Button(this);
        load.setText("Üç modeli Android'de aç ve kontrol et");
        load.setOnClickListener(v -> loadModels());
        root.addView(load);

        status = new TextView(this);
        status.setTextSize(14);
        status.setTextIsSelectable(true);
        root.addView(status, new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        setContentView(scroll);
    }

    private void addPicker(LinearLayout root, String label, int requestCode) {
        Button button = new Button(this);
        button.setText(label);
        button.setOnClickListener(v -> {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.setType("*/*");
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(intent, requestCode);
        });
        root.addView(button);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        String name = requestCode == PICK_BERT ? "bert.onnx"
            : requestCode == PICK_ENCODER ? "encoder.onnx" : "decoder.onnx";
        try {
            File target = new File(getFilesDir(), name);
            try (InputStream input = getContentResolver().openInputStream(uri);
                 FileOutputStream output = new FileOutputStream(target)) {
                if (input == null) throw new IllegalStateException("Dosya okunamadı.");
                byte[] buffer = new byte[1024 * 1024];
                int count;
                while ((count = input.read(buffer)) != -1) output.write(buffer, 0, count);
            }
            if (requestCode == PICK_BERT) bertFile = target;
            else if (requestCode == PICK_ENCODER) encoderFile = target;
            else if (requestCode == PICK_DECODER) decoderFile = target;
            status.setText(name + " seçildi (" + target.length() / (1024 * 1024) + " MB).\nDosya uygulamanın özel alanına kopyalandı.");
        } catch (Exception error) {
            status.setText("Dosya kopyalanamadı: " + error.getMessage());
        }
    }

    private void loadModels() {
        if (bertFile == null || encoderFile == null || decoderFile == null) {
            status.setText("Önce üç model dosyasını da seçmelisiniz.");
            return;
        }
        status.setText("Modeller yükleniyor. Büyük dosyalarda ilk açılış biraz sürebilir…");
        new Thread(() -> {
            try {
                closeSessions();
                environment = OrtEnvironment.getEnvironment();
                OrtSession.SessionOptions options = new OrtSession.SessionOptions();
                options.setIntraOpNumThreads(1);
                options.setInterOpNumThreads(1);
                options.setExecutionMode(OrtSession.SessionOptions.ExecutionMode.SEQUENTIAL);
                bertSession = environment.createSession(bertFile.getAbsolutePath(), options);
                encoderSession = environment.createSession(encoderFile.getAbsolutePath(), options);
                decoderSession = environment.createSession(decoderFile.getAbsolutePath(), options);
                String report = "BAŞARILI: Üç ONNX oturumu da açıldı.\n\n"
                    + describe("BERT", bertSession) + "\n"
                    + describe("ENCODER", encoderSession) + "\n"
                    + describe("DECODER", decoderSession)
                    + "\nBu aşama yalnızca model yükleme kontrolüdür. Henüz tokenizer, tensör eşleştirme veya konuşma üretimi test edilmedi.";
                runOnUiThread(() -> status.setText(report));
                options.close();
            } catch (Throwable error) {
                String message = "MODEL YÜKLEME HATASI\n" + error.getClass().getSimpleName()
                    + ": " + error.getMessage();
                runOnUiThread(() -> status.setText(message));
                closeSessions();
            }
        }, "seda-model-loader").start();
    }

    private String describe(String label, OrtSession session) {
        Set<String> inputs = session.getInputNames();
        Set<String> outputs = session.getOutputNames();
        return label + "\nGirişler: " + inputs + "\nÇıkışlar: " + outputs;
    }

    private void closeSessions() {
        try { if (bertSession != null) bertSession.close(); } catch (Exception ignored) {}
        try { if (encoderSession != null) encoderSession.close(); } catch (Exception ignored) {}
        try { if (decoderSession != null) decoderSession.close(); } catch (Exception ignored) {}
        bertSession = null;
        encoderSession = null;
        decoderSession = null;
    }

    @Override
    protected void onDestroy() {
        closeSessions();
        super.onDestroy();
    }
}
