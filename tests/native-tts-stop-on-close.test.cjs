"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const service = fs.readFileSync("native/android/NativeTtsService.java", "utf8");
const installer = fs.readFileSync("scripts/install-native-android.mjs", "utf8");

test("dismissing the Android app task stops native speech and clears its queue", () => {
  assert.match(service, /public void onTaskRemoved\(Intent rootIntent\)\s*\{\s*stopSpeech\(\);/);
  assert.match(service, /private void stopSpeech\(\)[\s\S]*?queue\.clear\(\);/);
  assert.match(service, /private void finishPlayback\(\)[\s\S]*?stopForegroundCompat\(\);\s*stopSelf\(\);/);
});

test("explicitly finishing the app activity sends the native stop action", () => {
  assert.match(installer, /protected void onDestroy\(\)[\s\S]*?if \(isFinishing\(\)\)[\s\S]*?NativeTtsService\.ACTION_STOP/);
});
