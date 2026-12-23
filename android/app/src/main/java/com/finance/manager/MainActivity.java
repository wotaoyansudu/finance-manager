package com.finance.manager;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppSettingsPlugin.class);
        super.onCreate(savedInstanceState);
        applySystemBarInsets();
    }

    private void applySystemBarInsets() {
        int bgColor = Color.parseColor("#F6F2EA");
        getWindow().getDecorView().setBackgroundColor(bgColor);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        }

        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackgroundColor(bgColor);
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                Insets systemBars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
                int bottom = Math.max(systemBars.bottom, ime.bottom);
                v.setPadding(systemBars.left, systemBars.top, systemBars.right, bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(contentView);
        }
    }

    @CapacitorPlugin(name = "AppSettings")
    public static class AppSettingsPlugin extends Plugin {
        @PluginMethod
        public void openNotificationSettings(PluginCall call) {
            try {
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
                } else {
                    intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception e) {
                call.reject("无法打开系统通知设置", e);
            }
        }

        @PluginMethod
        public void openExactAlarmSettings(PluginCall call) {
            try {
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    intent.setAction(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                    intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
                } else {
                    intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    fallback.setData(Uri.fromParts("package", getContext().getPackageName(), null));
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(fallback);
                    call.resolve();
                } catch (Exception ex) {
                    call.reject("无法打开精确闹钟设置", ex);
                }
            }
        }

        @PluginMethod
        public void openChannelSettings(PluginCall call) {
            String channelId = call.getString("channelId", "maturity");
            try {
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent.setAction(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
                    intent.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
                    intent.putExtra(Settings.EXTRA_CHANNEL_ID, channelId);
                } else {
                    intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception e) {
                openNotificationSettings(call);
            }
        }

        @PluginMethod
        public void getNotificationDiagnostics(PluginCall call) {
            Context ctx = getContext();
            JSObject ret = new JSObject();
            ret.put("sdkInt", Build.VERSION.SDK_INT);
            ret.put("notificationsEnabled", NotificationManagerCompat.from(ctx).areNotificationsEnabled());

            boolean canExact = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                canExact = am != null && am.canScheduleExactAlarms();
            }
            ret.put("canScheduleExactAlarms", canExact);

            int channelImportance = -1;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    NotificationChannel ch = nm.getNotificationChannel("maturity");
                    if (ch != null) {
                        channelImportance = ch.getImportance();
                    }
                }
            }
            ret.put("channelImportance", channelImportance);
            call.resolve(ret);
        }

        @PluginMethod
        public void getAppVersion(PluginCall call) {
            try {
                Context ctx = getContext();
                PackageInfo info = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
                JSObject ret = new JSObject();
                ret.put("versionName", info.versionName != null ? info.versionName : "1.0");
                long versionCode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                    ? info.getLongVersionCode()
                    : info.versionCode;
                ret.put("versionCode", versionCode);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("无法获取应用版本信息", e);
            }
        }

        @PluginMethod
        public void openExternalUrl(PluginCall call) {
            String url = call.getString("url", "");
            if (url == null || url.isEmpty()) {
                call.reject("缺少链接地址");
                return;
            }
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                call.resolve();
            } catch (Exception e) {
                call.reject("无法打开外部链接", e);
            }
        }

        @PluginMethod
        public void downloadAndInstallApk(PluginCall call) {
            String urlStr = call.getString("url", "");
            String fileName = call.getString("fileName", "FinanceManager-update.apk");
            if (urlStr == null || urlStr.isEmpty()) {
                call.reject("缺少安装包下载地址");
                return;
            }

            Context ctx = getContext();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !ctx.getPackageManager().canRequestPackageInstalls()) {
                try {
                    Intent permIntent = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                    permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(permIntent);
                } catch (Exception ignored) {}
                JSObject ret = new JSObject();
                ret.put("status", "need_install_permission");
                call.resolve(ret);
                return;
            }

            final String safeName = fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
            new Thread(() -> {
                HttpURLConnection conn = null;
                try {
                    File updateDir = new File(ctx.getCacheDir(), "updates");
                    if (!updateDir.exists()) {
                        updateDir.mkdirs();
                    }
                    File outFile = new File(updateDir, safeName);
                    if (outFile.exists()) {
                        outFile.delete();
                    }

                    String currentUrl = urlStr;
                    int redirects = 0;
                    while (redirects < 6) {
                        URL url = new URL(currentUrl);
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "FinanceManager-Android");
                        int code = conn.getResponseCode();
                        if (code == HttpURLConnection.HTTP_MOVED_PERM
                            || code == HttpURLConnection.HTTP_MOVED_TEMP
                            || code == HttpURLConnection.HTTP_SEE_OTHER
                            || code == 307
                            || code == 308) {
                            String location = conn.getHeaderField("Location");
                            conn.disconnect();
                            if (location == null || location.isEmpty()) {
                                throw new Exception("重定向地址为空");
                            }
                            currentUrl = location;
                            redirects++;
                            continue;
                        }
                        if (code < 200 || code >= 300) {
                            throw new Exception("HTTP " + code);
                        }
                        break;
                    }

                    long total = conn.getContentLengthLong();
                    long downloaded = 0;
                    int lastPercent = -1;
                    try (InputStream in = conn.getInputStream(); FileOutputStream out = new FileOutputStream(outFile)) {
                        byte[] buf = new byte[16384];
                        int read;
                        while ((read = in.read(buf)) != -1) {
                            out.write(buf, 0, read);
                            downloaded += read;
                            if (total > 0) {
                                int percent = (int) Math.min(100, (downloaded * 100L) / total);
                                if (percent != lastPercent) {
                                    lastPercent = percent;
                                    JSObject progressObj = new JSObject();
                                    progressObj.put("progress", percent);
                                    progressObj.put("downloaded", downloaded);
                                    progressObj.put("total", total);
                                    notifyListeners("updateDownloadProgress", progressObj);
                                }
                            }
                        }
                        out.flush();
                    }

                    Uri apkUri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", outFile);
                    Intent installIntent = new Intent(Intent.ACTION_VIEW);
                    installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                    installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(installIntent);

                    JSObject ret = new JSObject();
                    ret.put("status", "installing");
                    call.resolve(ret);
                } catch (Exception e) {
                    call.reject("下载安装包失败：" + (e.getMessage() != null ? e.getMessage() : "网络异常"), e);
                } finally {
                    if (conn != null) {
                        conn.disconnect();
                    }
                }
            }).start();
        }
    }
}
