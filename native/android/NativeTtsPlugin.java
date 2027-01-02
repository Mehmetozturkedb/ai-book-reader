package com.mehmetozturk.aibookreader;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.JSArray;
import java.util.ArrayList;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativeTts")
public class NativeTtsPlugin extends Plugin {
    private BroadcastReceiver receiver;

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                String event = intent.getStringExtra("event");
                JSObject data = new JSObject();
                data.put("event", event == null ? "finished" : event);
                data.put("completedCount", intent.getIntExtra("completedCount", 0));
                data.put("rangeStart", intent.getIntExtra("rangeStart", 0));
                data.put("rangeEnd", intent.getIntExtra("rangeEnd", 0));
                notifyListeners("playbackEvent", data);
            }
        };
        IntentFilter filter = new IntentFilter(NativeTtsService.EVENT_ACTION);
        if (Build.VERSION.SDK_INT >= 33) {
            getContext().registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(receiver, filter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (receiver != null) {
            try { getContext().unregisterReceiver(receiver); } catch (Exception ignored) {}
            receiver = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void speakQueue(PluginCall call) {
        JSArray values = call.getArray("paragraphs");
        if (values == null || values.length() == 0) {
            call.reject("Okunacak paragraf listesi boş.");
            return;
        }
        ArrayList<String> paragraphs = new ArrayList<>();
        try {
            for (int i = 0; i < values.length(); i++) {
                String value = values.getString(i);
                if (value != null && !value.trim().isEmpty()) paragraphs.add(value);
            }
        } catch (Exception error) {
            call.reject("Paragraf listesi okunamadı.", error);
            return;
        }
        if (paragraphs.isEmpty()) {
            call.reject("Okunacak paragraf listesi boş.");
            return;
        }
        Intent intent = new Intent(getContext(), NativeTtsService.class);
        intent.setAction(NativeTtsService.ACTION_QUEUE);
        intent.putStringArrayListExtra("paragraphs", paragraphs);
        intent.putExtra("resetQueue", call.getBoolean("reset", false));
        intent.putExtra("rate", (float) Math.max(0.5, Math.min(2.0, call.getDouble("rate", 1.0))));
        intent.putExtra("language", call.getString("language", "tr-TR"));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(intent);
        else getContext().startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void finishQueue(PluginCall call) {
        send(NativeTtsService.ACTION_QUEUE_COMPLETE);
        call.resolve();
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        double rate = call.getDouble("rate", 1.0);
        String language = call.getString("language", "tr-TR");
        if (text.trim().isEmpty()) {
            call.reject("Okunacak metin boş.");
            return;
        }
        Intent intent = new Intent(getContext(), NativeTtsService.class);
        intent.setAction(NativeTtsService.ACTION_SPEAK);
        intent.putExtra("text", text);
        intent.putExtra("rate", (float) Math.max(0.5, Math.min(2.0, rate)));
        intent.putExtra("language", language);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(intent);
        else getContext().startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void pause(PluginCall call) {
        send(NativeTtsService.ACTION_PAUSE);
        call.resolve();
    }

    @PluginMethod
    public void resume(PluginCall call) {
        send(NativeTtsService.ACTION_RESUME);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        send(NativeTtsService.ACTION_STOP);
        call.resolve();
    }

    private void send(String action) {
        Intent intent = new Intent(getContext(), NativeTtsService.class);
        intent.setAction(action);
        getContext().startService(intent);
    }
}
