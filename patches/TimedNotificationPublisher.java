package com.capacitorjs.plugins.localnotifications;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import java.text.SimpleDateFormat;
import java.util.Date;

/**
 * Class used to create notification from timer event
 * Note: Class is being registered in Android manifest as broadcast receiver
 */
public class TimedNotificationPublisher extends BroadcastReceiver {

    public static String NOTIFICATION_KEY = "NotificationPublisher.notification";
    public static String CRON_KEY = "NotificationPublisher.cron";
    public static String TITLE_KEY = "NotificationPublisher.title";
    public static String BODY_KEY = "NotificationPublisher.body";
    public static String CHANNEL_KEY = "NotificationPublisher.channel";

    /**
     * Restore and present notification
     */
    @Override
    public void onReceive(Context context, Intent intent) {
        NotificationManager notificationManager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);

        Notification notification = null;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                notification = intent.getParcelableExtra(NOTIFICATION_KEY, Notification.class);
            } else {
                notification = getParcelableExtraLegacy(intent, NOTIFICATION_KEY);
            }
        } catch (Exception e) {
            Logger.warn("Capacitor/LocalNotification", "Failed to unparcel notification, rebuilding from extras: " + e.getMessage());
        }

        int id = intent.getIntExtra(LocalNotificationManager.NOTIFICATION_INTENT_KEY, Integer.MIN_VALUE);
        if (id == Integer.MIN_VALUE) {
            Logger.error(Logger.tags("LN"), "No valid id supplied", null);
        }

        if (notification == null) {
            String channelId = intent.getStringExtra(CHANNEL_KEY);
            if (channelId == null || channelId.isEmpty()) {
                channelId = LocalNotificationManager.DEFAULT_NOTIFICATION_CHANNEL_ID;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && notificationManager.getNotificationChannel(channelId) == null) {
                NotificationChannel ch = new NotificationChannel(channelId, "到期提醒", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("理财产品到期通知");
                ch.enableVibration(true);
                notificationManager.createNotificationChannel(ch);
            }
            String title = intent.getStringExtra(TITLE_KEY);
            String body = intent.getStringExtra(BODY_KEY);
            int smallIcon = context.getResources().getIdentifier("ic_stat_notify", "drawable", context.getPackageName());
            if (smallIcon == 0) {
                smallIcon = android.R.drawable.ic_dialog_info;
            }
            NotificationCompat.Builder fallback = new NotificationCompat.Builder(context, channelId)
                .setContentTitle(title != null ? title : "理财到期提醒")
                .setContentText(body != null ? body : "您有一笔理财产品即将到期")
                .setSmallIcon(smallIcon)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(Notification.DEFAULT_ALL)
                .setAutoCancel(true);
            PendingIntent showIntent = createAlarmShowIntent(context);
            if (showIntent != null) {
                fallback.setContentIntent(showIntent);
            }
            notification = fallback.build();
        }

        notification.when = System.currentTimeMillis();
        NotificationStorage storage = new NotificationStorage(context);
        JSObject notificationJson = storage.getSavedNotificationAsJSObject(Integer.toString(id));
        LocalNotificationsPlugin.fireReceived(notificationJson);
        notificationManager.notify(id, notification);
        if (!rescheduleNotificationIfNeeded(context, intent, id)) {
            storage.deleteNotification(Integer.toString(id));
        }
    }

    @SuppressWarnings("deprecation")
    private Notification getParcelableExtraLegacy(Intent intent, String string) {
        return intent.getParcelableExtra(NOTIFICATION_KEY);
    }

    private PendingIntent createAlarmShowIntent(Context context) {
        Intent launchIntent = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launchIntent == null) {
            return null;
        }
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags = flags | PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, 0, launchIntent, flags);
    }

    private boolean rescheduleNotificationIfNeeded(Context context, Intent intent, int id) {
        String dateString = intent.getStringExtra(CRON_KEY);

        if (dateString != null) {
            DateMatch date = DateMatch.fromMatchString(dateString);
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);

            long trigger = date.nextTrigger(new Date());
            Intent clone = (Intent) intent.clone();
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (android.os.Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags = flags | PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingIntent = PendingIntent.getBroadcast(context, id, clone, flags);
            boolean canExact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager.canScheduleExactAlarms();
            if (canExact) {
                try {
                    AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(trigger, createAlarmShowIntent(context));
                    alarmManager.setAlarmClock(clockInfo, pendingIntent);
                } catch (Exception e) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pendingIntent);
                }
            } else {
                alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pendingIntent);
            }
            SimpleDateFormat sdf = new SimpleDateFormat("yyyy/MM/dd HH:mm:ss");
            Logger.debug(Logger.tags("LN"), "notification " + id + " will next fire at " + sdf.format(new Date(trigger)));
            return true;
        }

        return false;
    }
}
