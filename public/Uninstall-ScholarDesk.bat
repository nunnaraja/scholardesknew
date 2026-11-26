@echo off
setlocal
title ScholarDesk Desktop Uninstaller
echo ===============================================================================
echo                SCHOLARDESK SCHOOL ERP - UNINSTALLER
echo ===============================================================================
echo.
echo Removing Desktop shortcut and application files...
echo.

set "INSTALL_DIR=%LOCALAPPDATA%\ScholarDesk"
set "DESKTOP_LNK=%USERPROFILE%\Desktop\ScholarDesk School ERP.lnk"
set "STARTMENU_DIR=%APPDATA%\Microsoft\Windows\Start Menu\Programs\ScholarDesk"

echo.
echo [1/3] Removing Desktop shortcuts...
if exist "%DESKTOP_LNK%" (
    del /F /Q "%DESKTOP_LNK%"
    echo       Removed: %DESKTOP_LNK%
)

echo [2/3] Removing Start Menu entries...
if exist "%STARTMENU_DIR%" (
    rmdir /S /Q "%STARTMENU_DIR%"
    echo       Removed: %STARTMENU_DIR%
)

echo [3/3] Removing local application installation folder...
if exist "%INSTALL_DIR%" (
    rmdir /S /Q "%INSTALL_DIR%"
    echo       Removed: %INSTALL_DIR%
)

echo.
echo ===============================================================================
echo            SCHOLARDESK UNINSTALLATION COMPLETED SUCCESSFULLY
echo ===============================================================================
echo.
echo Desktop shortcuts and local files have been completely removed.
echo.
echo To also wipe previous browser license and offline data:
echo   1. In ScholarDesk Login screen, click "Clear Previous Installation"
echo      OR in Settings, click "Wipe & Reset Complete Installation".
echo   2. Or in your browser, press F12 - Application - Clear Site Data.
echo.
pause
exit
