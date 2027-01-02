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
import android.graphics.Color;
import android.view.View;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeTtsPlugin.class);
        registerPlugin(CoverSharePlugin.class);\n        registerPlugin(NativeFolderImportPlugin.class);
        super.onCreate(savedInstanceState);
        // Keep Android's clock, battery and signal icons visible over a transparent status bar.
        // The launch screen is drawn behind this area; use dark icons for its light wood background.
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
        );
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


// Android 12+ system splash: use a real transparent drawable instead of the app icon.
const transparentSplashPath = path.join(drawableDir, "splash_transparent.xml");
await writeFile(transparentSplashPath, [
  '<?xml version="1.0" encoding="utf-8"?>',
  '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="1dp" android:height="1dp" android:viewportWidth="1" android:viewportHeight="1">',
  '  <path android:fillColor="#00000000" android:pathData="M0,0h1v1h-1z" />',
  '</vector>',
  ""
].join("\n"));

const stylesPath = path.join(valuesDir, "styles.xml");
let styles = "";
try { styles = await readFile(stylesPath, "utf8"); } catch (_) {}
if (!styles) throw new Error("Android launch theme styles.xml was not generated.");
let launchIndex = styles.indexOf("NoActionBarLaunch");
if (launchIndex < 0) launchIndex = styles.indexOf("LaunchTheme");
if (launchIndex < 0) throw new Error("Could not locate the Android launch theme.");
const styleStart = styles.lastIndexOf("<style", launchIndex);
const styleEnd = styles.indexOf("</style>", launchIndex);
if (styleStart < 0 || styleEnd < 0) throw new Error("Android launch theme style is malformed.");
let launchStyle = styles.slice(styleStart, styleEnd);
for (const itemName of ["windowBackground", "windowSplashScreenAnimatedIcon", "windowSplashScreenIconBackgroundColor", "windowSplashScreenBackground"]) {
  // Android 12+ theme attributes belong to the android namespace.
  const itemPattern = new RegExp('<item\\s+name="(?:android:)?' + itemName + '"[^>]*>[\\s\\S]*?<\\/item>', "g");
  launchStyle = launchStyle.replace(itemPattern, "");
}
launchStyle += [
  // Android 10 and earlier use the launch theme window background; keep it plain white with no app icon.
  '<item name="android:windowBackground">@android:color/white</item>',
  // Android 12+ draws this transparent vector instead of the app launcher icon.
  '<item name="android:windowSplashScreenAnimatedIcon">@drawable/splash_transparent</item>',
  '<item name="android:windowSplashScreenIconBackgroundColor">@android:color/transparent</item>',
  '<item name="android:windowSplashScreenBackground">#FFFFFF</item>'
].join("\n");
styles = styles.slice(0, styleStart) + launchStyle + styles.slice(styleEnd);
await writeFile(stylesPath, styles);
console.log("Installed native plugins, preserved the app launcher icon, and configured a plain white Android system splash with no logo.");
