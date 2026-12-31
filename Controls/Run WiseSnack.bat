@echo off
rem Starts the Windows app, or the page in the browser while the app is not built yet
if exist "%~dp0..\WiseSnack.exe" (start "" "%~dp0..\WiseSnack.exe") else (start "" "%~dp0..\index.html")
