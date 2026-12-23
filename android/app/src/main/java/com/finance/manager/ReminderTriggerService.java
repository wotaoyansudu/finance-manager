package com.finance.manager;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/**
 * 由 AlarmManager.setAlarmClock + PendingIntent.getForegroundService 直接唤醒的短时服务。
 * 无需用户开启「自启动」或「忽略电池优化」，即可绕过 Android 14/15 后台缓存冻结，
 * 唤醒后立即发出高优先级提醒通知并自我结束（耗时 < 50ms，零后台常驻）。
 */
public class ReminderTriggerService extends Service {

    public static final String ACTION_REMINDER_TRIGGER = "com.finance.manager.ACTION_REMINDER_TRIGGER";
    public static final String EXTRA_ID = "reminder_id";
    public static final String EXTRA_TITLE = "reminder_title";
    public static final String EXTRA_BODY = "reminder_body";
    public static final String EXTRA_CHANNEL_ID = "reminder_channel_id";

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        PowerManager.WakeLock wakeLock = null;
        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "FinanceManager:ReminderTrigger");
                wakeLock.acquire(5000L);
            }

            int id = intent != null ? intent.getIntExtra(EXTRA_ID, (int) (System.currentTimeMillis() & 0x7FFFFFFF)) : 999999;
            String title = intent != null ? intent.getStringExtra(EXTRA_TITLE) : null;
            String body = intent != null ? intent.getStringExtra(EXTRA_BODY) : null;
            String channelId = intent != null ? intent.getStringExtra(EXTRA_CHANNEL_ID) : null;

            if (title == null || title.isEmpty()) {
                title = "理财到期提醒";
            }
            if (body == null || body.isEmpty()) {
                body = "您有一笔理财产品即将到期，请及时查看。";
            }
            if (channelId == null || channelId.isEmpty()) {
                channelId = "maturity";
            }

            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel existing = nm.getNotificationChannel(channelId);
                if (existing == null) {
                    NotificationChannel ch = new NotificationChannel(channelId, "到期提醒", NotificationManager.IMPORTANCE_HIGH);
                    ch.setDescription("理财产品到期通知");
                    ch.enableVibration(true);
                    ch.enableLights(true);
                    ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                    nm.createNotificationChannel(ch);
                }
            }

            Intent launchIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
            PendingIntent contentIntent = null;
            if (launchIntent != null) {
                launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    piFlags |= PendingIntent.FLAG_IMMUTABLE;
                }
                contentIntent = PendingIntent.getActivity(this, id, launchIntent, piFlags);
            }

            int smallIcon = getResources().getIdentifier("ic_stat_notify", "drawable", getPackageName());
            if (smallIcon == 0) {
                smallIcon = android.R.drawable.ic_dialog_info;
            }

            NotificationCompat.Builder builder = new NotificationCompat.Builder(this, channelId)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setSmallIcon(smallIcon)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(Notification.DEFAULT_ALL)
                .setAutoCancel(true)
                .setOngoing(false)
                .setWhen(System.currentTimeMillis());

            if (contentIntent != null) {
                builder.setContentIntent(contentIntent);
            }

            Notification notification = builder.build();

            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    ServiceCompat.startForeground(this, id, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE);
                } else {
                    startForeground(id, notification);
                }
                // 立即脱离前台服务绑定，使通知成为可滑动消除的普通高优先级通知
                ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH);
            } catch (Exception ignored) {
                // 部分 ROM 若限制 FGS，直接回退普通 notify
            }

            if (nm != null) {
                nm.notify(id, notification);
            }
        } finally {
            if (wakeLock != null && wakeLock.isHeld()) {
                try {
                    wakeLock.release();
                } catch (Exception ignored) {}
            }
            stopSelf(startId);
        }
        return START_NOT_STICKY;
    }
}
