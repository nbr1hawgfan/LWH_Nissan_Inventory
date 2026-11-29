@echo off
rem ============================================================
rem  Double-click ONCE to run the Nissan part map sync every day
rem  at 5:15 AM (Windows Task Scheduler, runs as you).
rem  To stop it later: Task Scheduler > "LWH Nissan Part Map" > Delete.
rem ============================================================
title Schedule Nissan Part Map Sync
schtasks /Create /F /SC DAILY /ST 05:15 /TN "LWH Nissan Part Map" ^
  /TR "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"%~dp0Sync-NissanPartMap.ps1\""
if %ERRORLEVEL% EQU 0 (
  echo.
  echo  Scheduled: every day at 5:15 AM.
) else (
  echo.
  echo  Could not create the task - see the message above.
)
echo.
pause
