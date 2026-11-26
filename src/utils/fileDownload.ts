import JSZip from 'jszip';

const README_GUIDE = `===============================================================================
    SCHOLARDESK OFFLINE DESKTOP SCHOOL ERP (USB DRIVE CARRYING & SETUP PACK)
===============================================================================

No Internet Required * Zero Setup Hassle * Permanent Desktop Icon

HOW TO USE THIS USB DRIVE PACK:
-------------------------------
You can copy this folder to any USB Pendrive and carry it to any Windows PC!

OPTION 1 (RECOMMENDED): INSTALL PERMANENT DESKTOP APP ONTO THIS PC
------------------------------------------------------------------
Double-click:
👉 "Install-ScholarDesk-Desktop.bat"  (or "Install-From-USB.vbs")

1. Click "Yes" on the confirmation prompt.
2. The installer automatically:
   - Copies ScholarDesk into the PC's local storage.
   - Places the "ScholarDesk School ERP" icon permanently on the PC Desktop.
   - Puts ScholarDesk in the Windows Start Menu.
   - Opens the application in a dedicated standalone app window.
3. Once installed, YOU CAN SAFELY UNPLUG AND REMOVE THE USB DRIVE!
   The software will stay permanently on that computer and work 100% offline.


OPTION 2: RUN DIRECTLY FROM USB (WITHOUT INSTALLING ANYTHING)
-------------------------------------------------------------
If you just want to plug in the USB and run ScholarDesk on any computer:
👉 Double-click "ScholarDesk-Offline-Desktop.html" (or "Run-ScholarDesk-Offline.bat")!
- Launches instantly in Microsoft Edge or Google Chrome.
- No installation or admin permissions required.
- 100% Offline. All data saves automatically to local browser cache.


LICENSE KEY ACTIVATION (ON FIRST INSTALL):
-------------------------------------------
Enter your software License Key upon initial launch.
Default trial license grants 10 Working Days: LICENSE-10D-TRIAL
(Or click "Use Default (10 Days)" on the License Entry screen)

DEFAULT USER LOGINS:
--------------------
- Administrator: admin / adminpassword123
- Teacher: teacher / teacherpassword123
(Both Admin and Teacher can change/reset their password inside the app or from the login screen)

WHATSAPP AUTOMATED SENDER:
--------------------------
To send WhatsApp messages to parents:
1. Open WhatsApp Desktop or WhatsApp Web on your PC.
2. Run the downloaded WhatsApp .bat bot or use Direct In-App Auto-Pilot in ScholarDesk.
3. The multi-pulse engine delivers each message and never leaves text as a draft.

===============================================================================
`;

const INSTALL_BAT = `@echo off
title ScholarDesk Desktop Setup Installer
color 1F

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

set "INSTALL_DIR=%LOCALAPPDATA%\\ScholarDesk"

echo [1/3] Preparing installation directory at:
echo       %INSTALL_DIR%
if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"

echo.
echo [2/3] Copying application files...
if exist "%~dp0ScholarDesk-Offline-Desktop.html" copy /Y "%~dp0ScholarDesk-Offline-Desktop.html" "%INSTALL_DIR%\\ScholarDesk-Offline-Desktop.html" >nul
if exist "%~dp0ScholarDesk-Portable.html" copy /Y "%~dp0ScholarDesk-Portable.html" "%INSTALL_DIR%\\ScholarDesk-Offline-Desktop.html" >nul
if exist "%~dp0ScholarDesk.html" copy /Y "%~dp0ScholarDesk.html" "%INSTALL_DIR%\\ScholarDesk-Offline-Desktop.html" >nul
if exist "%~dp0Run-ScholarDesk-Offline.bat" copy /Y "%~dp0Run-ScholarDesk-Offline.bat" "%INSTALL_DIR%\\Run-ScholarDesk-Offline.bat" >nul
if exist "%~dp0ScholarDesk-App.vbs" copy /Y "%~dp0ScholarDesk-App.vbs" "%INSTALL_DIR%\\ScholarDesk-App.vbs" >nul
if exist "%~dp0create-shortcut.vbs" copy /Y "%~dp0create-shortcut.vbs" "%INSTALL_DIR%\\create-shortcut.vbs" >nul
if exist "%~dp0Unblock-All-Files.bat" copy /Y "%~dp0Unblock-All-Files.bat" "%INSTALL_DIR%\\Unblock-All-Files.bat" >nul
if exist "%~dp0app.ico" copy /Y "%~dp0app.ico" "%INSTALL_DIR%\\app.ico" >nul

powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%INSTALL_DIR%' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '%INSTALL_DIR%\\*' -Stream Zone.Identifier -ErrorAction SilentlyContinue; Get-ChildItem -Path '$env:USERPROFILE\\Downloads' -Filter '*WhatsApp*' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '$env:USERPROFILE\\Downloads\\*WhatsApp*' -Stream Zone.Identifier -ErrorAction SilentlyContinue" >nul 2>nul

echo.
echo [3/3] Creating permanent Windows Desktop Shortcut and Start Menu icon...

if exist "%~dp0create-shortcut.vbs" (
    cscript //nologo "%~dp0create-shortcut.vbs"
) else (
    cscript //nologo "%INSTALL_DIR%\\create-shortcut.vbs"
)

echo.
echo ===============================================================================
echo                INSTALLATION SUCCESSFUL!
echo ===============================================================================
echo.
echo  The "ScholarDesk School ERP" icon is now permanently on your DESKTOP!
echo.
echo  - Opens in its own SEPARATE APP WINDOW (no browser address bar or tabs).
echo  - Just double-click the icon anytime to open ScholarDesk instantly.
echo  - 100%% Offline. No internet connection needed.
echo.
echo Launching ScholarDesk in dedicated app window...
if exist "%INSTALL_DIR%\\ScholarDesk-App.vbs" (
    wscript "%INSTALL_DIR%\\ScholarDesk-App.vbs"
) else (
    start msedge --app="%INSTALL_DIR%\\ScholarDesk-Offline-Desktop.html" || start chrome --app="%INSTALL_DIR%\\ScholarDesk-Offline-Desktop.html" || start "" "%INSTALL_DIR%\\ScholarDesk-Offline-Desktop.html"
)
exit
`;

const RUN_BAT = `@echo off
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

powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%~dp0' -Recurse -ErrorAction SilentlyContinue | Unblock-File" >nul 2>nul

set "HTML_TARGET="
if exist "%~dp0ScholarDesk-Offline-Desktop.html" set "HTML_TARGET=%~dp0ScholarDesk-Offline-Desktop.html"
if not defined HTML_TARGET if exist "%~dp0ScholarDesk-Portable.html" set "HTML_TARGET=%~dp0ScholarDesk-Portable.html"
if not defined HTML_TARGET if exist "%~dp0ScholarDesk.html" set "HTML_TARGET=%~dp0ScholarDesk.html"

if defined HTML_TARGET (
    echo [OK] Found offline application file: %HTML_TARGET%
    echo Opening in standalone application mode...
    start msedge --app="file:///%HTML_TARGET:\\=/%" 2>nul || start chrome --app="file:///%HTML_TARGET:\\=/%" 2>nul || start "" "%HTML_TARGET%"
    timeout /t 3 >nul
    exit /b 0
)

echo [Error] Could not find ScholarDesk-Offline-Desktop.html in this folder.
pause
`;

const UNBLOCK_BAT = `@echo off
title ScholarDesk Security Unblocker
color 0A
echo ===============================================================================
echo            SCHOLARDESK - WINDOWS INTERNET SECURITY UNBLOCKER
echo ===============================================================================
echo.
echo Removing Windows Internet Security (Zone.Identifier) flags from all files...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem -Path '%~dp0' -Recurse | Unblock-File; Remove-Item -Path '%~dp0*' -Stream Zone.Identifier -ErrorAction SilentlyContinue; Get-ChildItem -Path '%LOCALAPPDATA%\\ScholarDesk' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '%LOCALAPPDATA%\\ScholarDesk\\*' -Stream Zone.Identifier -ErrorAction SilentlyContinue; Get-ChildItem -Path '$env:USERPROFILE\\Downloads' -Filter '*WhatsApp*' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Remove-Item -Path '$env:USERPROFILE\\Downloads\\*WhatsApp*' -Stream Zone.Identifier -ErrorAction SilentlyContinue" 2>nul
echo.
echo [SUCCESS] All ScholarDesk files have been unlocked!
echo You can now run Install-ScholarDesk-Desktop.bat or ScholarDesk.html without any warnings.
echo.
pause
`;

const SHORTCUT_VBS = `Option Explicit
Dim WshShell, fso, strLocalAppData, strTargetDir, strDesktop, strPrograms, oShortcut, strIcon, strHtml
Dim strBrowserExe, strArgs, strUrl

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

strLocalAppData = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%")
strTargetDir = strLocalAppData & "\\ScholarDesk"
strDesktop = WshShell.SpecialFolders("Desktop")
strPrograms = WshShell.SpecialFolders("Programs")
strHtml = strTargetDir & "\\ScholarDesk-Offline-Desktop.html"
strIcon = strTargetDir & "\\app.ico"

strUrl = "file:///" & Replace(strHtml, "\\", "/")

strBrowserExe = "msedge.exe"
If fso.FileExists("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe") Then
    strBrowserExe = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
ElseIf fso.FileExists("C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe") Then
    strBrowserExe = "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"
ElseIf fso.FileExists("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe") Then
    strBrowserExe = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
ElseIf fso.FileExists("C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe") Then
    strBrowserExe = "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
End If

strArgs = "--app=""" & strUrl & """"

If Not fso.FolderExists(strPrograms & "\\ScholarDesk") Then
    On Error Resume Next
    fso.CreateFolder(strPrograms & "\\ScholarDesk")
    On Error Goto 0
End If

Set oShortcut = WshShell.CreateShortcut(strDesktop & "\\ScholarDesk School ERP.lnk")
oShortcut.TargetPath = strBrowserExe
oShortcut.Arguments = strArgs
oShortcut.WorkingDirectory = strTargetDir
oShortcut.Description = "ScholarDesk Offline Desktop School ERP"
If fso.FileExists(strIcon) Then
    oShortcut.IconLocation = strIcon & ",0"
End If
oShortcut.Save

Set oShortcut = WshShell.CreateShortcut(strPrograms & "\\ScholarDesk\\ScholarDesk School ERP.lnk")
oShortcut.TargetPath = strBrowserExe
oShortcut.Arguments = strArgs
oShortcut.WorkingDirectory = strTargetDir
oShortcut.Description = "ScholarDesk Offline Desktop School ERP"
If fso.FileExists(strIcon) Then
    oShortcut.IconLocation = strIcon & ",0"
End If
oShortcut.Save

WScript.Quit 0
`;

const APP_VBS = `Option Explicit
Dim WshShell, fso, strDir, strHtml, strExe, strUrl

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

strDir = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\\ScholarDesk"
strHtml = strDir & "\\ScholarDesk-Offline-Desktop.html"
strUrl = "file:///" & Replace(strHtml, "\\", "/")

strExe = "msedge.exe"
If fso.FileExists("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe") Then
    strExe = """C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"""
ElseIf fso.FileExists("C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe") Then
    strExe = """C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"""
ElseIf fso.FileExists("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe") Then
    strExe = """C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"""
ElseIf fso.FileExists("C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe") Then
    strExe = """C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"""
End If

WshShell.Run strExe & " --app=""" & strUrl & """", 1, False
WScript.Quit 0
`;

/**
 * Helper to download an in-memory Blob to the user's computer
 */
const saveBlobLocally = (blob: Blob, filename: string): boolean => {
  try {
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      window.URL.revokeObjectURL(blobUrl);
    }, 4000);
    return true;
  } catch (err) {
    console.error('[fileDownload] Failed to save blob locally:', err);
    return false;
  }
};

/**
 * Builds an offline package ZIP completely in-browser using JSZip,
 * guaranteeing the downloaded ZIP file is NEVER empty.
 */
export const buildClientSideOfflineZip = async (
  filename = 'ScholarDesk-Desktop-Offline-Package.zip'
): Promise<boolean> => {
  try {
    const zip = new JSZip();

    // 1. Add README manuals
    zip.file('README-INSTALL.txt', README_GUIDE);
    zip.file('README-USB-GUIDE.txt', README_GUIDE);

    // 2. Add Windows Setup & Unblock batch scripts
    zip.file('Install-ScholarDesk-Desktop.bat', INSTALL_BAT);
    zip.file('Run-ScholarDesk-Offline.bat', RUN_BAT);
    zip.file('Unblock-All-Files.bat', UNBLOCK_BAT);
    zip.file('create-shortcut.vbs', SHORTCUT_VBS);
    zip.file('ScholarDesk-App.vbs', APP_VBS);

    // 3. Fetch or synthesize the standalone HTML app
    let htmlContent = '';
    const htmlEndpoints = [
      '/ScholarDesk-Offline-Desktop.html',
      '/download/offline-html',
      '/ScholarDesk-Portable.html',
      '/ScholarDesk.html',
      '/index.html',
    ];

    for (const ep of htmlEndpoints) {
      try {
        const res = await fetch(ep, { cache: 'no-cache' });
        if (res.ok) {
          const text = await res.text();
          if (text && text.length > 2000) {
            htmlContent = text;
            break;
          }
        }
      } catch {
        // try next endpoint
      }
    }

    if (!htmlContent) {
      htmlContent = document.documentElement.outerHTML;
    }

    // Add standalone HTML to zip under multiple common names
    zip.file('ScholarDesk-Offline-Desktop.html', htmlContent);
    zip.file('ScholarDesk-Portable.html', htmlContent);
    zip.file('ScholarDesk.html', htmlContent);

    // 4. Generate compressed ZIP Blob
    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    if (zipBlob.size > 1000) {
      return saveBlobLocally(zipBlob, filename);
    }
    return false;
  } catch (err) {
    console.error('[fileDownload] JSZip client generation failed:', err);
    return false;
  }
};

/**
 * Triggers a direct browser download for files, with validation
 * ensuring the returned Blob has real content (> 5KB) and is not an empty or HTML 404 response.
 * If server fetch fails, it automatically falls back to client-side JSZip generation.
 */
export const triggerBrowserDownload = async (
  url: string,
  filename: string,
  fallbackUrls?: string[]
): Promise<boolean> => {
  const isZip = filename.toLowerCase().endsWith('.zip');
  const candidateUrls = [url, ...(fallbackUrls || [])];

  for (const candidate of candidateUrls) {
    try {
      const res = await fetch(candidate, { cache: 'no-cache' });
      if (!res.ok) continue;

      const contentType = res.headers.get('content-type') || '';
      // If we are downloading a zip, ensure the response isn't an HTML 404 page
      if (isZip && contentType.includes('text/html')) {
        continue;
      }

      const blob = await res.blob();
      // Crucial verification: file must be non-empty (at least 5KB for zip/html)
      if (blob && blob.size > 5000) {
        return saveBlobLocally(blob, filename);
      }
    } catch {
      // Try next candidate endpoint
    }
  }

  // If server-side endpoints failed or returned empty files, and this is a ZIP:
  if (isZip) {
    console.log('[fileDownload] Server endpoints returned empty or failed, building ZIP in browser with JSZip...');
    const clientSuccess = await buildClientSideOfflineZip(filename);
    if (clientSuccess) return true;
  }

  // Fallback for HTML single-file
  if (filename.toLowerCase().endsWith('.html')) {
    const htmlContent = document.documentElement.outerHTML;
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    return saveBlobLocally(blob, filename);
  }

  return false;
};
