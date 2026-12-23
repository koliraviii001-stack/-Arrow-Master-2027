@echo off
setlocal EnableDelayedExpansion
title Arrow Master 2027 - Android Studio Setup

echo ========================================================
echo   ARROW MASTER 2027 - Windows Capacitor Android Setup
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed.
  echo Please install Node.js 20 LTS or newer from https://nodejs.org/
  pause
  exit /b 1
)

echo [1/4] Installing project dependencies...
call npm install
if errorlevel 1 (
  echo [ERROR] npm install failed. Check your internet connection and retry.
  pause
  exit /b 1
)

echo.
echo [2/4] Building production web bundle (dist/)...
call npm run build
if errorlevel 1 (
  echo [ERROR] Vite build failed.
  pause
  exit /b 1
)

echo.
echo [3/4] Installing Capacitor Android and AdMob packages...
if not exist "node_modules\@capacitor\android" (
  call npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/app @capacitor-community/admob
  if errorlevel 1 (
    echo [ERROR] Failed to install Capacitor packages.
    pause
    exit /b 1
  )
) else (
  echo Capacitor Android packages already installed.
)

echo.
echo [4/4] Setting up / syncing Android project...
if not exist "android" (
  call npx cap add android
  if errorlevel 1 (
    echo [ERROR] npx cap add android failed.
    pause
    exit /b 1
  )
)

call npx cap sync android
if errorlevel 1 (
  echo [ERROR] npx cap sync android failed.
  pause
  exit /b 1
)

echo.
echo ========================================================
echo   SUCCESS! Android project is ready.
echo ========================================================
echo Next steps (see PLAY_STORE_GUIDE.md for details):
echo   1. Add the AdMob APPLICATION_ID meta-data to:
echo      android\app\src\main\AndroidManifest.xml
echo      (Test ID: ca-app-pub-3940256099942544~3347511713)
echo   2. Open Android Studio with: npm run open:android
echo   3. Build signed AAB: Build ^> Generate Signed Bundle / APK
echo ========================================================
pause
