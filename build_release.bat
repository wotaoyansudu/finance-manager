@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "GRADLE_USER_HOME=F:/gradle-home-dsh"
if exist "C:\Program Files\Java\jdk-23\bin\java.exe" set "JAVA_HOME=C:\Program Files\Java\jdk-23"

echo ==========================================
echo   理财管家 · 正式版构建脚本
echo ==========================================

if not exist "keystore\keystore.properties" (
  echo [错误] 未找到 keystore\keystore.properties，无法使用固定签名构建。
  pause
  exit /b 1
)

echo [1/4] 构建前端资源...
call npm run build
if errorlevel 1 (
  echo [失败] 前端构建出错。
  pause
  exit /b 1
)

echo [2/4] 同步到 Android 工程...
call npx cap sync android
if errorlevel 1 (
  echo [失败] Capacitor 同步出错。
  pause
  exit /b 1
)

echo [3/4] 构建 Release APK...
pushd android
call gradlew.bat :app:assembleRelease
set "BUILD_ERR=%ERRORLEVEL%"
popd
if not "%BUILD_ERR%"=="0" (
  echo [失败] Gradle 构建出错。
  pause
  exit /b 1
)

echo [4/4] 导出 APK 并清理超长路径缓存...
powershell -NoProfile -Command "$gradle = Get-Content -LiteralPath 'android\app\build.gradle' -Raw; $ver = if ($gradle -match 'versionName\s+\"([^\"]+)\"') { $Matches[1] } else { 'unknown' }; $apk = 'android\app\build\outputs\apk\release\app-release.apk'; New-Item -ItemType Directory -Force -Path 'release-apk' | Out-Null; $dest = 'release-apk\FinanceManager-v' + $ver + '-release.apk'; Copy-Item -LiteralPath $apk -Destination $dest -Force; Write-Host ('已保存: ' + $dest); foreach ($d in @('android\.gradle','android\build','android\app\build','android\capacitor-cordova-android-plugins\build','node_modules\@capacitor\android\capacitor\build','node_modules\@capacitor\local-notifications\android\build','node_modules\@capacitor\status-bar\android\build')) { if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force } }"

echo.
echo 构建完成！正式版 APK 已保存到 release-apk 目录。
echo 请确认 android\app\build.gradle 中 versionCode 已递增以便覆盖安装。
pause
