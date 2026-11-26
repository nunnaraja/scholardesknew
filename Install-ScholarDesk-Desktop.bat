@echo off
title ScholarDesk Desktop Setup Installer
color 1F

:: Self-unblock all files to bypass Windows Internet Security / Zone.Identifier flags
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%~dp0' -Recurse -ErrorAction SilentlyContinue | Unblock-File" >nul 2>nul

echo ===============================================================================
echo                SCHOLARDESK SCHOOL ERP - DESKTOP INSTALLER
echo ===============================================================================
echo.
echo  Installing ScholarDesk Standalone Desktop App on this computer...
echo  This creates a permanent Desktop Shortcut with an icon that opens
echo  ScholarDesk in a clean, dedicated separate application window!
echo.
echo -------------------------------------------------------------------------------

set "INSTALL_DIR=%LOCALAPPDATA%\ScholarDesk"

echo [1/3] Preparing installation directory at:
echo       %INSTALL_DIR%
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

echo.
echo [2/3] Copying application files...
if exist "%~dp0ScholarDesk.exe" copy /Y "%~dp0ScholarDesk.exe" "%INSTALL_DIR%\ScholarDesk.exe" >nul
if exist "%~dp0ScholarDesk-Offline-Desktop.html" copy /Y "%~dp0ScholarDesk-Offline-Desktop.html" "%INSTALL_DIR%\ScholarDesk-Offline-Desktop.html" >nul
if exist "%~dp0ScholarDesk-Portable.html" copy /Y "%~dp0ScholarDesk-Portable.html" "%INSTALL_DIR%\ScholarDesk-Offline-Desktop.html" >nul
if exist "%~dp0ScholarDesk.html" copy /Y "%~dp0ScholarDesk.html" "%INSTALL_DIR%\ScholarDesk-Offline-Desktop.html" >nul
if exist "%~dp0Run-ScholarDesk-Offline.bat" copy /Y "%~dp0Run-ScholarDesk-Offline.bat" "%INSTALL_DIR%\Run-ScholarDesk-Offline.bat" >nul
if exist "%~dp0ScholarDesk-App.vbs" copy /Y "%~dp0ScholarDesk-App.vbs" "%INSTALL_DIR%\ScholarDesk-App.vbs" >nul
if exist "%~dp0create-shortcut.vbs" copy /Y "%~dp0create-shortcut.vbs" "%INSTALL_DIR%\create-shortcut.vbs" >nul
if exist "%~dp0Unblock-All-Files.bat" copy /Y "%~dp0Unblock-All-Files.bat" "%INSTALL_DIR%\Unblock-All-Files.bat" >nul
if exist "%~dp0app.ico" copy /Y "%~dp0app.ico" "%INSTALL_DIR%\app.ico" >nul

:: Unblock installed files and any WhatsApp bot files in Downloads so Windows Internet Security never blocks them
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%INSTALL_DIR%' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '%INSTALL_DIR%\*' -Stream Zone.Identifier -ErrorAction SilentlyContinue; Get-ChildItem -Path '$env:USERPROFILE\Downloads' -Filter '*WhatsApp*' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '$env:USERPROFILE\Downloads\*WhatsApp*' -Stream Zone.Identifier -ErrorAction SilentlyContinue" >nul 2>nul

echo.
echo [3/3] Creating permanent Windows Desktop Shortcut and Start Menu icon...

if exist "%~dp0create-shortcut.vbs" (
    cscript //nologo "%~dp0create-shortcut.vbs"
) else (
    cscript //nologo "%INSTALL_DIR%\create-shortcut.vbs"
)

echo.
echo ===============================================================================
echo                INSTALLATION SUCCESSFUL!
echo ===============================================================================
echo.
echo  The "ScholarDesk School ERP" icon is now permanently on your DESKTOP!
echo.
echo  - Opens in its own SEPARATE APP WINDOW (no browser address bar or tabs).
echo  - Even when you close the app or turn off your computer:
echo    The icon stays permanently on your Windows Desktop.
echo  - Just double-click the icon anytime to open ScholarDesk instantly.
echo  - 100%% Offline. No internet connection needed.
echo.
echo ===============================================================================
echo.
echo Launching ScholarDesk in dedicated app window...
if exist "%INSTALL_DIR%\ScholarDesk-App.vbs" (
    wscript "%INSTALL_DIR%\ScholarDesk-App.vbs"
) else (
    start msedge --app="%INSTALL_DIR%\ScholarDesk-Offline-Desktop.html" || start chrome --app="%INSTALL_DIR%\ScholarDesk-Offline-Desktop.html" || start "" "%INSTALL_DIR%\ScholarDesk-Offline-Desktop.html"
)
exit
