package com.finance.manager;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TimeZone;
import org.json.JSONObject;

/**
 * 基于 Android 原生系统日历（CalendarContract）的离线提醒引擎。
 * 不使用 AlarmManager / 闹钟，仅写入带 METHOD_ALERT 的日历日程，
 * 由手机系统日历进程在后台/清进程/重启后准时发送系统通知。
 */
@CapacitorPlugin(
    name = "CalendarReminder",
    permissions = {
        @Permission(
            strings = { Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR },
            alias = CalendarReminderPlugin.CALENDAR_ALIAS
        )
    }
)
public class CalendarReminderPlugin extends Plugin {

    static final String CALENDAR_ALIAS = "calendar";
    private static final String PREFS_NAME = "finance_manager_calendar_events";
    private static final String KEY_PREFIX_PRODUCT = "product_";
    private static final String KEY_TEST_EVENT = "test_event";

    @PluginMethod
    public void checkCalendarPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", getPermissionStateString());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestCalendarPermission(PluginCall call) {
        if (getPermissionState(CALENDAR_ALIAS) == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("status", "granted");
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias(CALENDAR_ALIAS, call, "calendarPermissionCallback");
    }

    @PermissionCallback
    private void calendarPermissionCallback(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", getPermissionStateString());
        call.resolve(ret);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("无法打开应用权限设置", e);
        }
    }

    @PluginMethod
    public void syncProductReminders(PluginCall call) {
        if (getPermissionState(CALENDAR_ALIAS) != PermissionState.GRANTED) {
            call.reject("未授予日历权限");
            return;
        }
        Integer productId = call.getInt("productId");
        JSArray events = call.getArray("events");
        if (productId == null) {
            call.reject("缺少 productId");
            return;
        }

        try {
            String key = KEY_PREFIX_PRODUCT + productId;
            deleteEventsByKey(key);

            if (events == null || events.length() == 0) {
                JSObject ret = new JSObject();
                ret.put("count", 0);
                call.resolve(ret);
                return;
            }

            long calendarId = findOrCreateCalendarId();
            if (calendarId < 0) {
                call.reject("未找到可用的系统日历账户");
                return;
            }

            Set<String> insertedIds = new HashSet<>();
            for (int i = 0; i < events.length(); i++) {
                JSONObject item = events.getJSONObject(i);
                String title = item.optString("title", "理财到期提醒");
                String description = item.optString("description", "");
                long startMs = item.optLong("startTimeMs", 0L);
                if (startMs <= 0L) continue;

                long eventId = insertCalendarNotificationEvent(calendarId, title, description, startMs);
                if (eventId > 0) {
                    insertedIds.add(String.valueOf(eventId));
                }
            }

            saveEventIds(key, insertedIds);
            JSObject ret = new JSObject();
            ret.put("count", insertedIds.size());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("写入系统日历失败：" + (e.getMessage() != null ? e.getMessage() : "未知错误"), e);
        }
    }

    @PluginMethod
    public void deleteProductReminders(PluginCall call) {
        if (getPermissionState(CALENDAR_ALIAS) != PermissionState.GRANTED) {
            call.resolve();
            return;
        }
        JSArray productIds = call.getArray("productIds");
        if (productIds != null) {
            for (int i = 0; i < productIds.length(); i++) {
                int pid = productIds.optInt(i, -1);
                if (pid >= 0) {
                    deleteEventsByKey(KEY_PREFIX_PRODUCT + pid);
                }
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void clearAllReminders(PluginCall call) {
        if (getPermissionState(CALENDAR_ALIAS) != PermissionState.GRANTED) {
            getPrefs().edit().clear().apply();
            call.resolve();
            return;
        }
        SharedPreferences prefs = getPrefs();
        Map<String, ?> all = prefs.getAll();
        for (String key : all.keySet()) {
            deleteEventsByKey(key);
        }
        prefs.edit().clear().apply();
        call.resolve();
    }

    @PluginMethod
    public void scheduleTestReminder(PluginCall call) {
        if (getPermissionState(CALENDAR_ALIAS) != PermissionState.GRANTED) {
            call.reject("no_permission");
            return;
        }
        int delayMinutes = call.getInt("delayMinutes", 1);
        if (delayMinutes < 1) delayMinutes = 1;

        try {
            deleteEventsByKey(KEY_TEST_EVENT);
            long calendarId = findOrCreateCalendarId();
            if (calendarId < 0) {
                call.reject("no_calendar");
                return;
            }

            // 向上对齐到下一个整分钟 + delayMinutes（系统日历以分钟为最小触发粒度）
            long now = System.currentTimeMillis();
            long nextMinute = ((now / 60000L) + delayMinutes) * 60000L;
            if (nextMinute - now < 20000L) {
                nextMinute += 60000L;
            }

            long eventId = insertCalendarNotificationEvent(
                calendarId,
                "理财管家 · 到期提醒测试",
                "系统日历提醒通道工作正常，即使退出软件或清理后台，理财到期时也会准时收到通知。",
                nextMinute
            );
            if (eventId <= 0) {
                call.reject("insert_failed");
                return;
            }

            Set<String> ids = new HashSet<>();
            ids.add(String.valueOf(eventId));
            saveEventIds(KEY_TEST_EVENT, ids);

            SimpleDateFormat sdf = new SimpleDateFormat("HH:mm", Locale.getDefault());
            JSObject ret = new JSObject();
            ret.put("eventId", eventId);
            ret.put("triggerTimeMs", nextMinute);
            ret.put("triggerTimeText", sdf.format(new Date(nextMinute)));
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "schedule_failed", e);
        }
    }

    private String getPermissionStateString() {
        PermissionState state = getPermissionState(CALENDAR_ALIAS);
        if (state == PermissionState.GRANTED) return "granted";
        if (state == PermissionState.DENIED) return "denied";
        return "prompt";
    }

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private void saveEventIds(String key, Set<String> ids) {
        SharedPreferences.Editor editor = getPrefs().edit();
        if (ids == null || ids.isEmpty()) {
            editor.remove(key);
        } else {
            editor.putStringSet(key, new HashSet<>(ids));
        }
        editor.apply();
    }

    private void deleteEventsByKey(String key) {
        SharedPreferences prefs = getPrefs();
        Set<String> ids = prefs.getStringSet(key, null);
        if (ids != null && !ids.isEmpty()) {
            ContentResolver cr = getContext().getContentResolver();
            for (String idStr : ids) {
                try {
                    long eventId = Long.parseLong(idStr);
                    Uri deleteUri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, eventId);
                    cr.delete(deleteUri, null, null);
                } catch (Exception ignored) {}
            }
        }
        prefs.edit().remove(key).apply();
    }

    private long insertCalendarNotificationEvent(long calendarId, String title, String description, long startMs) {
        ContentResolver cr = getContext().getContentResolver();
        ContentValues eventValues = new ContentValues();
        eventValues.put(CalendarContract.Events.CALENDAR_ID, calendarId);
        eventValues.put(CalendarContract.Events.TITLE, title);
        eventValues.put(CalendarContract.Events.DESCRIPTION, description);
        eventValues.put(CalendarContract.Events.DTSTART, startMs);
        eventValues.put(CalendarContract.Events.DTEND, startMs + 15 * 60 * 1000L);
        eventValues.put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
        eventValues.put(CalendarContract.Events.HAS_ALARM, 1);

        Uri eventUri = cr.insert(CalendarContract.Events.CONTENT_URI, eventValues);
        if (eventUri == null) return -1L;

        long eventId = ContentUris.parseId(eventUri);

        // METHOD_ALERT = 系统日历到点发送标准通知（不是系统闹钟）
        ContentValues reminderValues = new ContentValues();
        reminderValues.put(CalendarContract.Reminders.EVENT_ID, eventId);
        reminderValues.put(CalendarContract.Reminders.MINUTES, 0);
        reminderValues.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT);
        cr.insert(CalendarContract.Reminders.CONTENT_URI, reminderValues);

        return eventId;
    }

    private long findOrCreateCalendarId() {
        ContentResolver cr = getContext().getContentResolver();
        String[] projection = new String[] {
            CalendarContract.Calendars._ID,
            CalendarContract.Calendars.IS_PRIMARY,
            CalendarContract.Calendars.ACCOUNT_TYPE,
            CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL,
            CalendarContract.Calendars.VISIBLE,
        };

        long primaryId = -1L;
        long localId = -1L;
        long firstWritableId = -1L;

        try (Cursor cursor = cr.query(CalendarContract.Calendars.CONTENT_URI, projection, null, null, null)) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    long id = cursor.getLong(0);
                    int isPrimary = cursor.getInt(1);
                    String accountType = cursor.getString(2);
                    int accessLevel = cursor.getInt(3);
                    int visible = cursor.getInt(4);

                    if (accessLevel < CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) {
                        continue;
                    }
                    if (visible == 1 && isPrimary == 1 && primaryId < 0) {
                        primaryId = id;
                    }
                    if (visible == 1 && CalendarContract.ACCOUNT_TYPE_LOCAL.equals(accountType) && localId < 0) {
                        localId = id;
                    }
                    if (visible == 1 && firstWritableId < 0) {
                        firstWritableId = id;
                    }
                }
            }
        } catch (Exception ignored) {}

        if (primaryId > 0) return primaryId;
        if (localId > 0) return localId;
        if (firstWritableId > 0) return firstWritableId;

        // 极端情况下（如全新模拟器无默认日历），创建一个本地日历账户
        try {
            Uri syncUri = CalendarContract.Calendars.CONTENT_URI
                .buildUpon()
                .appendQueryParameter(CalendarContract.CALLER_IS_SYNCADAPTER, "true")
                .appendQueryParameter(CalendarContract.Calendars.ACCOUNT_NAME, "理财管家")
                .appendQueryParameter(CalendarContract.Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL)
                .build();

            ContentValues calValues = new ContentValues();
            calValues.put(CalendarContract.Calendars.ACCOUNT_NAME, "理财管家");
            calValues.put(CalendarContract.Calendars.ACCOUNT_TYPE, CalendarContract.ACCOUNT_TYPE_LOCAL);
            calValues.put(CalendarContract.Calendars.NAME, "finance_manager_local");
            calValues.put(CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, "理财管家");
            calValues.put(CalendarContract.Calendars.CALENDAR_COLOR, 0xFF1B4332);
            calValues.put(CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL, CalendarContract.Calendars.CAL_ACCESS_OWNER);
            calValues.put(CalendarContract.Calendars.OWNER_ACCOUNT, "理财管家");
            calValues.put(CalendarContract.Calendars.VISIBLE, 1);
            calValues.put(CalendarContract.Calendars.SYNC_EVENTS, 1);
            calValues.put(CalendarContract.Calendars.CALENDAR_TIME_ZONE, TimeZone.getDefault().getID());

            Uri created = cr.insert(syncUri, calValues);
            if (created != null) {
                return ContentUris.parseId(created);
            }
        } catch (Exception ignored) {}

        return -1L;
    }
}
