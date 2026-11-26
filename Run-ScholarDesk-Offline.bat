@echo off
setlocal
title ScholarDesk Offline Desktop Launcher
color 0B
echo ===================================================
echo     ScholarDesk Offline Desktop School ERP
echo ===================================================
echo.
echo Launching local offline desktop school management system...
echo 100%% Offline * No internet connection required!
echo.

:: Automatically unblock files if downloaded from internet
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%~dp0' -Recurse -ErrorAction SilentlyContinue | Unblock-File" >nul 2>nul

set "HTML_TARGET="
if exist "%~dp0ScholarDesk-Offline-Desktop.html" set "HTML_TARGET=%~dp0ScholarDesk-Offline-Desktop.html"
if not defined HTML_TARGET if exist "%~dp0ScholarDesk-Portable.html" set "HTML_TARGET=%~dp0ScholarDesk-Portable.html"
if not defined HTML_TARGET if exist "%~dp0ScholarDesk.html" set "HTML_TARGET=%~dp0ScholarDesk.html"
if not defined HTML_TARGET if exist "%~dp0dist\ScholarDesk-Offline-Desktop.html" set "HTML_TARGET=%~dp0dist\ScholarDesk-Offline-Desktop.html"

if defined HTML_TARGET (
    echo [OK] Found offline application file:
    echo      %HTML_TARGET%
    echo.
    echo Opening in standalone application mode...
    start msedge --app="file:///%HTML_TARGET:\=/%" 2>nul || start chrome --app="file:///%HTML_TARGET:\=/%" 2>nul || start "" "%HTML_TARGET%"
    echo.
    echo ScholarDesk is now open. You may safely close this window.
    timeout /t 3 >nul
    exit /b 0
)

:: If running in dev repo with node
where node >nul 2>nul
if %errorlevel% equ 0 (
    if exist "%~dp0server.ts" (
        echo [OK] Starting local node server...
        start /b "" node "%~dp0server.ts"
        timeout /t 2 /nobreak >nul
        start msedge --app=http://localhost:3000 2>nul || start chrome --app=http://localhost:3000 2>nul || start http://localhost:3000
        exit /b 0
    )
)

echo [Error] Could not find ScholarDesk-Offline-Desktop.html in this folder.
pause

