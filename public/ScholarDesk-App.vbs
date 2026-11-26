Option Explicit
Dim WshShell, fso, strDir, strHtml, strExe, strUrl

Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

strDir = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\ScholarDesk"
strHtml = strDir & "\ScholarDesk-Offline-Desktop.html"
strUrl = "file:///" & Replace(strHtml, "\", "/")

strExe = "msedge.exe"
If fso.FileExists("C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") Then
    strExe = """C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"""
ElseIf fso.FileExists("C:\Program Files\Microsoft\Edge\Application\msedge.exe") Then
    strExe = """C:\Program Files\Microsoft\Edge\Application\msedge.exe"""
ElseIf fso.FileExists("C:\Program Files\Google\Chrome\Application\chrome.exe") Then
    strExe = """C:\Program Files\Google\Chrome\Application\chrome.exe"""
ElseIf fso.FileExists("C:\Program Files (x86)\Google\Chrome\Application\chrome.exe") Then
    strExe = """C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"""
End If

WshShell.Run strExe & " --app=""" & strUrl & """", 1, False
WScript.Quit 0
