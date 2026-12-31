import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const app = path.join(root, "android", "app");
const manifestPath = path.join(app, "src", "main", "AndroidManifest.xml");
const manifest = await readFile(manifestPath, "utf8");
const permissionBlock = [
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />'
].join("\n    ");
let updated = manifest.replace("<application", permissionBlock + "\n    <application");
updated = updated.replace("</application>", [
  '        <service android:name=".NativeTtsService" android:exported="false" android:foregroundServiceType="mediaPlayback" />',
  "    </application>"
].join("\n"));
if (!updated.includes("android.intent.action.SEND")) {
  updated = updated.replace(/(<activity[^>]*android:name="[^"]*MainActivity"[^>]*>[\s\S]*?<\/activity>)/, (activity) =>
    activity.replace("</activity>", [
      "            <intent-filter>",
      '                <action android:name="android.intent.action.SEND" />',
      '                <category android:name="android.intent.category.DEFAULT" />',
      '                <data android:mimeType="image/*" />',
      "            </intent-filter>",
      "        </activity>"
    ].join("\n"))
  );
}
await writeFile(manifestPath, updated);

const javaRoot = path.join(app, "src", "main", "java", "com", "mehmetozturk", "aibookreader");
await mkdir(javaRoot, { recursive: true });
for (const name of ["NativeTtsPlugin.java", "NativeTtsService.java", "CoverSharePlugin.java", "NativeFolderImportPlugin.java"]) {
  await copyFile(path.join(root, "native", "android", name), path.join(javaRoot, name));
}
const mainJava = path.join(javaRoot, "MainActivity.java");
await writeFile(mainJava, `package com.mehmetozturk.aibookreader;

import android.os.Bundle;
import android.content.Intent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeTtsPlugin.class);
        registerPlugin(CoverSharePlugin.class);\n        registerPlugin(NativeFolderImportPlugin.class);
        super.onCreate(savedInstanceState);
        CoverSharePlugin.captureIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        CoverSharePlugin.captureIntent(intent);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (getBridge() != null && getBridge().getWebView() != null && getBridge().getWebView().canGoBack()) {
            getBridge().getWebView().goBack();
            return;
        }
        super.onBackPressed();
    }
}
`);

const gradlePath = path.join(app, "build.gradle");
let gradle = await readFile(gradlePath, "utf8");
gradle = gradle.replace('namespace "com.getcapacitor.myapp"', 'namespace "com.mehmetozturk.aibookreader"');
gradle = gradle.replace('applicationId "com.getcapacitor.app"', 'applicationId "com.mehmetozturk.aibookreader"');
if (!gradle.includes("androidx.media:media")) {
  gradle = gradle.replace(/dependencies\s*\{/, 'dependencies {\n    implementation "androidx.media:media:1.7.0"');
}
await writeFile(gradlePath, gradle);

const resRoot = path.join(app, "src", "main", "res");
const drawableDir = path.join(resRoot, "drawable");
const adaptiveDir = path.join(resRoot, "mipmap-anydpi-v26");
const valuesDir = path.join(resRoot, "values");
await mkdir(drawableDir, { recursive: true });
await mkdir(adaptiveDir, { recursive: true });
await mkdir(valuesDir, { recursive: true });
await copyFile(path.join(root, "native", "android", "ai-book-reader-icon.xml"), path.join(drawableDir, "ai_book_reader_icon.xml"));
const adaptiveIcon = await readFile(path.join(root, "native", "android", "ai-book-reader-adaptive-icon.xml"), "utf8");
await writeFile(path.join(adaptiveDir, "ic_launcher.xml"), adaptiveIcon);
await writeFile(path.join(adaptiveDir, "ic_launcher_round.xml"), adaptiveIcon);
const colorsPath = path.join(valuesDir, "colors.xml");
let colors = "";
try { colors = await readFile(colorsPath, "utf8"); } catch (_) { colors = '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n'; }
if (!colors.includes('name="ai_book_reader_icon_background"')) {
  colors = colors.replace("</resources>", '    <color name="ai_book_reader_icon_background">#EAF4FF</color>\n</resources>');
}
await writeFile(colorsPath, colors);

console.log("Installed Native TTS, Chrome image-share plugins, and the new AI Book Reader launcher icon.");
