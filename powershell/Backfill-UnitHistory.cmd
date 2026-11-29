@echo off
rem Double-click ONCE (or after a long gap): send ALL CFMoto history to Supabase. Safe to repeat.
title Unit History Backfill
echo.
echo  Sending all CFMoto unit history...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Sync-UnitHistory.ps1" -Backfill
if %ERRORLEVEL% EQU 0 (echo. & echo  DONE) else (echo. & echo  FAILED - see the ERROR line above. Log: %~dp0unit_history.log)
echo.
pause
