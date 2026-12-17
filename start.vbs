' Paper Web Notepad - one-click local launcher (silent, no console window)
' Usage: double-click this file. It starts Vite in the background if needed,
' then opens the app in your default browser.
Option Explicit

Const HOST = "127.0.0.1"
Const PORT = 5173
Const PAGE_URL = "http://127.0.0.1:5173/"

Dim fso, shell, root, vite, cmd, i
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

root = fso.GetParentFolderName(WScript.ScriptFullName)
vite = root & "\node_modules\vite\bin\vite.js"

' Returns True when the dev server answers on HOST:PORT
Function IsUp()
  Dim xhr
  IsUp = False
  On Error Resume Next
  Set xhr = CreateObject("MSXML2.XMLHTTP")
  xhr.Open "GET", "http://" & HOST & ":" & PORT & "/", False
  xhr.Send
  If Err.Number = 0 Then
    If xhr.Status >= 200 And xhr.Status < 500 Then IsUp = True
  End If
  Err.Clear
  On Error GoTo 0
End Function

If Not fso.FileExists(vite) Then
  MsgBox "Dependencies not found. Please run 'npm install' in the project folder first.", 48, "Paper Notepad"
  WScript.Quit 1
End If

If Not IsUp() Then
  shell.CurrentDirectory = root
  ' 0 = hidden window, False = do not wait for the process to exit
  cmd = "cmd /c node """ & vite & """ --host " & HOST & " --port " & PORT & " --strictPort"
  shell.Run cmd, 0, False

  ' Wait up to ~30 seconds for the server to answer
  For i = 1 To 60
    WScript.Sleep 500
    If IsUp() Then Exit For
  Next
End If

' Open the app in the default browser
shell.Run PAGE_URL, 1, False
