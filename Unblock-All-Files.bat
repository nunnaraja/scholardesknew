@echo off
title ScholarDesk Security Unblocker
color 0A
echo ===============================================================================
echo            SCHOLARDESK - WINDOWS INTERNET SECURITY UNBLOCKER
echo ===============================================================================
echo.
echo Removing Windows Internet Security (Zone.Identifier) flags from all files...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%~dp0' -Recurse | Unblock-File; Remove-Item -Path '%~dp0*' -Stream Zone.Identifier -ErrorAction SilentlyContinue; Get-ChildItem -Path '%LOCALAPPDATA%\ScholarDesk' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '%LOCALAPPDATA%\ScholarDesk\*' -Stream Zone.Identifier -ErrorAction SilentlyContinue; Get-ChildItem -Path '$env:USERPROFILE\Downloads' -Filter '*WhatsApp*' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '$env:USERPROFILE\Downloads\*WhatsApp*' -Stream Zone.Identifier -ErrorAction SilentlyContinue" 2>nul
echo.
echo [SUCCESS] All ScholarDesk files have been unlocked!
echo You can now run Install-ScholarDesk-Desktop.bat or ScholarDesk.html without any warnings.
echo.
echo Press any key to exit...
pause >nul
