@echo off
rem Double-click: send the last 7 days of CFMoto inbound / outbound events to Supabase.
title Unit History Sync
echo.
echo  Syncing unit history (last 7 days)...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Sync-UnitHistory.ps1"
if %ERRORLEVEL% EQU 0 (echo. & echo  DONE) else (echo. & echo  FAILED - see the ERROR line above. Log: %~dp0unit_history.log)
echo.
pause
