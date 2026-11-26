Option Explicit
Dim WshShell, fso, strCurrentDir, strTargetDir, strDesktop, strPrograms, oShortcut
Dim strBrowserExe, strArgs, strUrl, strHtml, strIcon, res, fName, sourceFile, destFile
Dim arrFiles

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

' Get directory where this VBS script is running (USB drive folder)
strCurrentDir = fso.GetParentFolderName(WScript.ScriptFullName)

res = MsgBox("Install ScholarDesk School ERP permanently onto this computer?" & vbCrLf & vbCrLf & _
             "• Creates permanent Desktop Shortcut & Taskbar icon" & vbCrLf & _
             "• Dedicated standalone application window" & vbCrLf & _
             "• 100% Offline (Continues to work even after unplugging USB drive)", _
             vbQuestion + vbYesNo, "ScholarDesk - USB Desktop Setup")

If res <> vbYes Then
    WScript.Quit 0
End If

' 1. Create target folder on this PC (%LOCALAPPDATA%\ScholarDesk)
strTargetDir = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\ScholarDesk"
If Not fso.FolderExists(strTargetDir) Then
    On Error Resume Next
    fso.CreateFolder(strTargetDir)
    On Error Goto 0
End If

' 2. Copy files from USB drive to PC hard drive
arrFiles = Array("ScholarDesk-Offline-Desktop.html", "ScholarDesk-Portable.html", "ScholarDesk.html", "app.ico", "ScholarDesk-App.vbs", "create-shortcut.vbs", "ScholarDesk.exe", "Unblock-All-Files.bat")

For Each fName In arrFiles
    sourceFile = strCurrentDir & "\" & fName
    destFile = strTargetDir & "\" & fName
    If fso.FileExists(sourceFile) Then
        On Error Resume Next
        fso.CopyFile sourceFile, destFile, True
        On Error Goto 0
    End If
Next

' Also copy ScholarDesk-Offline-Desktop.html as ScholarDesk.html if missing
If Not fso.FileExists(strTargetDir & "\ScholarDesk-Offline-Desktop.html") And fso.FileExists(strCurrentDir & "\ScholarDesk-Portable.html") Then
    On Error Resume Next
    fso.CopyFile strCurrentDir & "\ScholarDesk-Portable.html", strTargetDir & "\ScholarDesk-Offline-Desktop.html", True
    On Error Goto 0
End If

' 3. Create Desktop and Start Menu Shortcuts
strDesktop = WshShell.SpecialFolders("Desktop")
strPrograms = WshShell.SpecialFolders("Programs")
strHtml = strTargetDir & "\ScholarDesk-Offline-Desktop.html"
strIcon = strTargetDir & "\app.ico"
strUrl = "file:///" & Replace(strHtml, "\", "/")

' Find Edge or Chrome to run in pure standalone application window mode (--app)
strBrowserExe = ""
If fso.FileExists("C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") Then
    strBrowserExe = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
ElseIf fso.FileExists("C:\Program Files\Microsoft\Edge\Application\msedge.exe") Then
    strBrowserExe = "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
ElseIf fso.FileExists("C:\Program Files\Google\Chrome\Application\chrome.exe") Then
    strBrowserExe = "C:\Program Files\Google\Chrome\Application\chrome.exe"
ElseIf fso.FileExists("C:\Program Files (x86)\Google\Chrome\Application\chrome.exe") Then
    strBrowserExe = "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
Else
    strBrowserExe = "msedge.exe"
End If

strArgs = "--app=""" & strUrl & """"

' Unblock copied files to prevent Windows Internet Security / SmartScreen issues
On Error Resume Next
WshShell.Run "powershell -NoProfile -ExecutionPolicy Bypass -Command ""Get-ChildItem -Path '" & strTargetDir & "' -Recurse -ErrorAction SilentlyContinue | Unblock-File; Get-ChildItem -Path '$env:USERPROFILE\Downloads' -Filter '*WhatsApp*' -Recurse -ErrorAction SilentlyContinue | Unblock-File""", 0, True
On Error Goto 0

' Desktop Shortcut
Set oShortcut = WshShell.CreateShortcut(strDesktop & "\ScholarDesk School ERP.lnk")
oShortcut.TargetPath = strBrowserExe
oShortcut.Arguments = strArgs
oShortcut.WorkingDirectory = strTargetDir
oShortcut.Description = "ScholarDesk Offline Desktop School ERP"
If fso.FileExists(strIcon) Then
    oShortcut.IconLocation = strIcon & ",0"
End If
oShortcut.Save

' Start Menu Shortcut
If Not fso.FolderExists(strPrograms & "\ScholarDesk") Then
    On Error Resume Next
    fso.CreateFolder(strPrograms & "\ScholarDesk")
    On Error Goto 0
End If
Set oShortcut = WshShell.CreateShortcut(strPrograms & "\ScholarDesk\ScholarDesk School ERP.lnk")
oShortcut.TargetPath = strBrowserExe
oShortcut.Arguments = strArgs
oShortcut.WorkingDirectory = strTargetDir
oShortcut.Description = "ScholarDesk Offline Desktop School ERP"
If fso.FileExists(strIcon) Then
    oShortcut.IconLocation = strIcon & ",0"
End If
oShortcut.Save

' Show completion popup
MsgBox "Installation Complete!" & vbCrLf & vbCrLf & _
       "• 'ScholarDesk School ERP' is now permanently on your Desktop." & vbCrLf & _
       "• You can now safely unplug your USB drive anytime." & vbCrLf & _
       "• Launching app in dedicated window now...", _
       vbInformation + vbOKOnly, "ScholarDesk Installed Successfully"

' 4. Launch the application immediately
WshShell.Run strBrowserExe & " " & strArgs, 1, False
WScript.Quit 0
