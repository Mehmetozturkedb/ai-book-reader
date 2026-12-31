package com.mehmetozturk.aibookreader;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import androidx.core.app.NotificationCompat;
import androidx.media.app.NotificationCompat.MediaStyle;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Locale;

public class NativeTtsService extends Service implements TextToSpeech.OnInitListener {
    public static final String ACTION_SPEAK = "com.mehmetozturk.aibookreader.SPEAK";
    public static final String ACTION_QUEUE = "com.mehmetozturk.aibookreader.QUEUE";
    public static final String ACTION_QUEUE_COMPLETE = "com.mehmetozturk.aibookreader.QUEUE_COMPLETE";
    public static final String ACTION_PAUSE = "com.mehmetozturk.aibookreader.PAUSE";
    public static final String ACTION_RESUME = "com.mehmetozturk.aibookreader.RESUME";
    public static final String ACTION_STOP = "com.mehmetozturk.aibookreader.STOP";
    public static final String EVENT_ACTION = "com.mehmetozturk.aibookreader.TTS_EVENT";
    private static final String CHANNEL_ID = "reader_playback";
    private static final int NOTIFICATION_ID = 4107;

    private final ArrayDeque<String> queue = new ArrayDeque<>();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable finishWhenQueueEmpty = this::finishIfQueueEmpty;

    private TextToSpeech tts;
    private MediaSessionCompat mediaSession;
    private String currentText = "";
    private String language = "tr-TR";
    private String activeUtteranceId = "";
    private float rate = 1.0f;
    private int resumeOffset = 0;
    private int chunkStart = 0;
    private int chunkEnd = 0;
    private int completedCount = 0;
    private boolean ready = false;
    private boolean paused = false;
    private boolean stopAfterInit = false;
    private boolean queueComplete = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
        mediaSession = new MediaSessionCompat(this, "AI Book Reader");
        mediaSession.setFlags(MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS | MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS);
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override public void onPlay() { resumeSpeech(); }
            @Override public void onPause() { pauseSpeech(); }
            @Override public void onStop() { stopSpeech(); }
        });
        mediaSession.setActive(true);
        tts = new TextToSpeech(this, this);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) {
                if (id.equals(activeUtteranceId)) {
                    updatePlaybackState(true);
                    broadcast("started", completedCount);
                }
            }
            @Override public void onDone(String id) {
                if (!id.equals(activeUtteranceId) || paused) return;
                resumeOffset = chunkEnd;
                if (resumeOffset < currentText.length()) {
                    speakFromOffset();
                } else {
                    completedCount++;
                    broadcast("paragraphFinished", completedCount);
                    currentText = "";
                    beginNext();
                }
            }
            @Override public void onError(String id) {
                if (!id.equals(activeUtteranceId) || paused) return;
                broadcast("error", completedCount);
                finishPlayback();
            }
            @Override public void onError(String id, int errorCode) { onError(id); }
            @Override public void onRangeStart(String id, int start, int end, int frame) {
                if (id.equals(activeUtteranceId)) {
                    resumeOffset = Math.max(resumeOffset, chunkStart + start);
                    broadcastRange("range", completedCount, chunkStart + start, chunkStart + end);
                }
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (ACTION_SPEAK.equals(action)) {
            queue.clear();
            currentText = intent.getStringExtra("text");
            completedCount = 0;
            resumeOffset = 0;
            paused = false;
            rate = intent.getFloatExtra("rate", 1.0f);
            language = intent.getStringExtra("language");
            handler.removeCallbacks(finishWhenQueueEmpty);
            startForegroundCompat();
            if (ready) speakFromOffset();
        } else if (ACTION_QUEUE.equals(action)) {
            if (intent.getBooleanExtra("resetQueue", false)) {
                if (tts != null) tts.stop();
                queue.clear();
                currentText = "";
                completedCount = 0;
                resumeOffset = 0;
                paused = false;
            }
            queueComplete = false;
            ArrayList<String> incoming = intent.getStringArrayListExtra("paragraphs");
            if (incoming != null) {
                for (String paragraph : incoming) if (paragraph != null && !paragraph.trim().isEmpty()) queue.addLast(paragraph);
            }
            rate = intent.getFloatExtra("rate", rate);
            language = intent.getStringExtra("language");
            handler.removeCallbacks(finishWhenQueueEmpty);
            startForegroundCompat();
            if (ready && currentText.isEmpty() && !paused) beginNext();
        } else if (ACTION_QUEUE_COMPLETE.equals(action)) {
            queueComplete = true;
            handler.removeCallbacks(finishWhenQueueEmpty);
            if (currentText.isEmpty() && queue.isEmpty()) finishPlayback();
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
            broadcast("error", completedCount);
            finishPlayback();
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
        if (!stopAfterInit && !paused) {
            if (!currentText.isEmpty()) speakFromOffset();
            else beginNext();
        }
    }

    private void finishIfQueueEmpty() {
        if (queue.isEmpty() && currentText.isEmpty()) finishPlayback();
    }

    private void beginNext() {
        if (!ready || paused || !currentText.isEmpty()) return;
        if (!queue.isEmpty()) {
            currentText = queue.removeFirst();
            resumeOffset = 0;
            speakFromOffset();
        } else if (queueComplete) {
            handler.removeCallbacks(finishWhenQueueEmpty);
            finishPlayback();
        } else {
            handler.removeCallbacks(finishWhenQueueEmpty);
            handler.postDelayed(finishWhenQueueEmpty, 5000);
        }
    }

    private void speakFromOffset() {
        if (!ready || tts == null || currentText.isEmpty() || paused) return;
        int start = Math.min(resumeOffset, currentText.length());
        if (start >= currentText.length()) {
            currentText = "";
            beginNext();
            return;
        }
        int maxLength = Math.max(500, TextToSpeech.getMaxSpeechInputLength() - 80);
        chunkStart = start;
        chunkEnd = Math.min(currentText.length(), start + maxLength);
        if (chunkEnd < currentText.length()) {
            int boundary = currentText.lastIndexOf(' ', chunkEnd);
            if (boundary > chunkStart + 100) chunkEnd = boundary;
        }
        String segment = currentText.substring(chunkStart, chunkEnd);
        int languageResult = tts.setLanguage(Locale.forLanguageTag(language == null ? "tr-TR" : language));
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            tts.setLanguage(Locale.getDefault());
            broadcast("languageFallback", completedCount);
        }
        tts.setSpeechRate(rate);
        activeUtteranceId = "reader-" + System.nanoTime();
        tts.speak(segment, TextToSpeech.QUEUE_FLUSH, null, activeUtteranceId);
        updateNotification();
        updatePlaybackState(true);
    }

    private void pauseSpeech() {
        if (tts != null && !paused && (!currentText.isEmpty() || !queue.isEmpty())) {
            paused = true;
            tts.stop();
            broadcast("paused", completedCount);
            updateNotification();
            updatePlaybackState(false);
        }
    }

    private void resumeSpeech() {
        if (paused) {
            paused = false;
            if (currentText.isEmpty()) beginNext();
            else speakFromOffset();
            broadcast("resumed", completedCount);
            updateNotification();
            updatePlaybackState(true);
        }
    }

    private void stopSpeech() {
        stopAfterInit = true;
        paused = false;
        queue.clear();
        currentText = "";
        handler.removeCallbacks(finishWhenQueueEmpty);
        if (tts != null) tts.stop();
        broadcast("stopped", completedCount);
        finishPlayback();
    }

    private void finishPlayback() {
        handler.removeCallbacks(finishWhenQueueEmpty);
        broadcast("finished", completedCount);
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

    private void updatePlaybackState(boolean playing) {
        if (mediaSession == null) return;
        int state = playing ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED;
        long actions = PlaybackStateCompat.ACTION_PLAY | PlaybackStateCompat.ACTION_PAUSE | PlaybackStateCompat.ACTION_STOP;
        mediaSession.setPlaybackState(new PlaybackStateCompat.Builder().setActions(actions).setState(state, PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, 1f).build());
    }

    private Notification buildNotification() {
        Intent pause = new Intent(this, NativeTtsService.class).setAction(paused ? ACTION_RESUME : ACTION_PAUSE);
        Intent stop = new Intent(this, NativeTtsService.class).setAction(ACTION_STOP);
        PendingIntent pausePending = PendingIntent.getService(this, 1, pause, pendingFlags());
        PendingIntent stopPending = PendingIntent.getService(this, 2, stop, pendingFlags());
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle("AI Book Reader")
            .setContentText(paused ? "Okuma duraklatıldı" : "Sesli okuma sürüyor")
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(new NotificationCompat.Action(
                paused ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause,
                paused ? "Devam et" : "Duraklat", pausePending))
            .addAction(new NotificationCompat.Action(android.R.drawable.ic_menu_close_clear_cancel, "Durdur", stopPending))
            .setStyle(new MediaStyle().setMediaSession(mediaSession.getSessionToken()).setShowActionsInCompactView(0, 1))
            .build();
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

    private void broadcastRange(String event, int count, int start, int end) {
        Intent intent = new Intent(EVENT_ACTION);
        intent.setPackage(getPackageName());
        intent.putExtra("event", event);
        intent.putExtra("completedCount", count);
        intent.putExtra("rangeStart", start);
        intent.putExtra("rangeEnd", end);
        sendBroadcast(intent);
    }

    private void broadcast(String event, int count) {
        Intent intent = new Intent(EVENT_ACTION);
        intent.setPackage(getPackageName());
        intent.putExtra("event", event);
        intent.putExtra("completedCount", count);
        sendBroadcast(intent);
    }

    private void stopForegroundCompat() {
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE);
        else stopForeground(true);
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    /**
     * Android calls this when the user removes the app task from Recents.
     * Screen-off and ordinary backgrounding do not remove the task, so
     * playback continues normally in those cases.
     */
    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopSpeech();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(finishWhenQueueEmpty);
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
