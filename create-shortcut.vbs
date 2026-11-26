Option Explicit
Dim WshShell, fso, strLocalAppData, strTargetDir, strDesktop, strPrograms, oShortcut, strIcon, strHtml
Dim strBrowserExe, strArgs, strUrl

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

strLocalAppData = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%")
strTargetDir = strLocalAppData & "\ScholarDesk"
strDesktop = WshShell.SpecialFolders("Desktop")
strPrograms = WshShell.SpecialFolders("Programs")
strHtml = strTargetDir & "\ScholarDesk-Offline-Desktop.html"
strIcon = strTargetDir & "\app.ico"

' Convert Windows file path to file:/// URL format for accurate browser icon mapping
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

' --app creates a standalone window without browser address bar or tabs
' Uses default user profile so local files and downloads run with full trusted permissions
strArgs = "--app=""" & strUrl & """"

If Not fso.FolderExists(strPrograms & "\ScholarDesk") Then
    On Error Resume Next
    fso.CreateFolder(strPrograms & "\ScholarDesk")
    On Error Goto 0
End If

' 1. Create Desktop Shortcut (Dedicated Standalone App Window with Custom School Icon)
Set oShortcut = WshShell.CreateShortcut(strDesktop & "\ScholarDesk School ERP.lnk")
oShortcut.TargetPath = strBrowserExe
oShortcut.Arguments = strArgs
oShortcut.WorkingDirectory = strTargetDir
oShortcut.Description = "ScholarDesk Offline Desktop School ERP"
If fso.FileExists(strIcon) Then
    oShortcut.IconLocation = strIcon & ",0"
End If
oShortcut.Save

' 2. Create Start Menu Shortcut (Dedicated Standalone App Window with Custom School Icon)
Set oShortcut = WshShell.CreateShortcut(strPrograms & "\ScholarDesk\ScholarDesk School ERP.lnk")
oShortcut.TargetPath = strBrowserExe
oShortcut.Arguments = strArgs
oShortcut.WorkingDirectory = strTargetDir
oShortcut.Description = "ScholarDesk Offline Desktop School ERP"
If fso.FileExists(strIcon) Then
    oShortcut.IconLocation = strIcon & ",0"
End If
oShortcut.Save

WScript.Quit 0
