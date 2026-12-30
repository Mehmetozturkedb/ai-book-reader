package com.mehmetozturk.aibookreader;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.IBinder;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import androidx.core.app.NotificationCompat;
import androidx.media.app.NotificationCompat.MediaStyle;
import androidx.media.session.MediaSessionCompat;

import java.util.Locale;

public class NativeTtsService extends Service implements TextToSpeech.OnInitListener {
    public static final String ACTION_SPEAK = "com.mehmetozturk.aibookreader.SPEAK";
    public static final String ACTION_PAUSE = "com.mehmetozturk.aibookreader.PAUSE";
    public static final String ACTION_RESUME = "com.mehmetozturk.aibookreader.RESUME";
    public static final String ACTION_STOP = "com.mehmetozturk.aibookreader.STOP";
    public static final String EVENT_ACTION = "com.mehmetozturk.aibookreader.TTS_EVENT";
    private static final String CHANNEL_ID = "reader_playback";
    private static final int NOTIFICATION_ID = 4107;

    private TextToSpeech tts;
    private MediaSessionCompat mediaSession;
    private String currentText = "";
    private String language = "tr-TR";
    private float rate = 1.0f;
    private int resumeOffset = 0;
    private boolean ready = false;
    private boolean paused = false;
    private boolean stopAfterInit = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        mediaSession = new MediaSessionCompat(this, "AI Book Reader");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { resumeSpeech(); }
            @Override public void onPause() { pauseSpeech(); }
            @Override public void onStop() { stopSpeech(); }
        });
        mediaSession.setActive(true);
        tts = new TextToSpeech(this, this);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { broadcast("started"); }
            @Override public void onDone(String id) {
                if (!paused) {
                    broadcast("finished");
                    stopForegroundCompat();
                    stopSelf();
                }
            }
            @Override public void onError(String id) {
                broadcast("error");
                stopForegroundCompat();
                stopSelf();
            }
            @Override public void onError(String id, int errorCode) { onError(id); }
            @Override public void onRangeStart(String id, int start, int end, int frame) {
                resumeOffset = Math.max(resumeOffset, start);
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (ACTION_SPEAK.equals(action)) {
            currentText = intent.getStringExtra("text");
            rate = intent.getFloatExtra("rate", 1.0f);
            language = intent.getStringExtra("language");
            resumeOffset = 0;
            paused = false;
            startForegroundCompat();
            if (ready) speakFromOffset();
        } else if (ACTION_PAUSE.equals(action)) {
            pauseSpeech();
        } else if (ACTION_RESUME.equals(action)) {
            resumeSpeech();
        } else if (ACTION_STOP.equals(action)) {
            stopSpeech();
        }
        return START_NOT_STICKY;
    }

    @Override
    public void onInit(int status) {
        ready = status == TextToSpeech.SUCCESS;
        if (!ready) {
            broadcast("error");
            stopForegroundCompat();
            stopSelf();
            return;
        }
        if (tts != null) {
            tts.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build());
            tts.setSpeechRate(rate);
            tts.setLanguage(Locale.forLanguageTag(language == null ? "tr-TR" : language));
        }
        if (!currentText.isEmpty() && !paused && !stopAfterInit) speakFromOffset();
    }

    private void speakFromOffset() {
        if (!ready || tts == null || currentText.isEmpty()) return;
        String remaining = currentText.substring(Math.min(resumeOffset, currentText.length()));
        if (remaining.trim().isEmpty()) {
            broadcast("finished");
            stopForegroundCompat();
            stopSelf();
            return;
        }
        tts.setSpeechRate(rate);
        int languageResult = tts.setLanguage(Locale.forLanguageTag(language == null ? "tr-TR" : language));
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            tts.setLanguage(Locale.getDefault());
            broadcast("languageFallback");
        }
        paused = false;
        tts.speak(remaining, TextToSpeech.QUEUE_FLUSH, null, "reader-utterance");
        updateNotification();
    }

    private void pauseSpeech() {
        if (tts != null && !paused) {
            paused = true;
            tts.stop();
            broadcast("paused");
            updateNotification();
        }
    }

    private void resumeSpeech() {
        if (paused) {
            paused = false;
            speakFromOffset();
            broadcast("resumed");
        }
    }

    private void stopSpeech() {
        stopAfterInit = true;
        if (tts != null) tts.stop();
        broadcast("stopped");
        stopForegroundCompat();
        stopSelf();
    }

    private void startForegroundCompat() {
        Notification notification = buildNotification();
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
    }

    private void updateNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification());
    }

    private Notification buildNotification() {
        Intent pause = new Intent(this, NativeTtsService.class).setAction(paused ? ACTION_RESUME : ACTION_PAUSE);
        Intent stop = new Intent(this, NativeTtsService.class).setAction(ACTION_STOP);
        PendingIntent pausePending = PendingIntent.getService(this, 1, pause, pendingFlags());
        PendingIntent stopPending = PendingIntent.getService(this, 2, stop, pendingFlags());
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle("AI Book Reader")
            .setContentText(paused ? "Okuma duraklatıldı" : "Sesli okuma sürüyor")
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(!paused)
            .setOnlyAlertOnce(true)
            .addAction(new NotificationCompat.Action(
                paused ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause,
                paused ? "Devam et" : "Duraklat", pausePending))
            .addAction(new NotificationCompat.Action(android.R.drawable.ic_menu_close_clear_cancel, "Durdur", stopPending))
            .setStyle(new MediaStyle().setMediaSession(mediaSession.getSessionToken()).setShowActionsInCompactView(0, 1));
        return builder.build();
    }

    private int pendingFlags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Sesli okuma", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("AI Book Reader arka plan sesli okuma kontrolleri");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private void broadcast(String event) {
        Intent intent = new Intent(EVENT_ACTION);
        intent.setPackage(getPackageName());
        intent.putExtra("event", event);
        sendBroadcast(intent);
    }

    private void stopForegroundCompat() {
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE);
        else stopForeground(true);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }
}
