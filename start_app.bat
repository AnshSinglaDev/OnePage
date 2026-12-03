@echo off
title OnePage (Tauri Desktop App)
cd /d "%~dp0"
echo ========================================================================
echo   ONEPAGE -- NATIVE TAURI + RUST DESKTOP APP
echo ========================================================================
echo.
echo Launching native Windows Desktop Window via Tauri...
npm run tauri dev
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Tauri launch failed or window closed. Falling back to Web Dev server...
    start http://localhost:1420
    npm run dev
)
pause
