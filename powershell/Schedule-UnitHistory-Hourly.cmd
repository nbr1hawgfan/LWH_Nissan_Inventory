@echo off
rem Double-click ONCE: run the unit history sync every hour (Task Scheduler, runs as you).
rem To stop it: Task Scheduler > "LWH Unit History" > Delete.
title Schedule Unit History Sync
schtasks /Create /F /SC HOURLY /MO 1 /ST 00:20 /TN "LWH Unit History" ^
  /TR "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"%~dp0Sync-UnitHistory.ps1\""
if %ERRORLEVEL% EQU 0 (echo. & echo  Scheduled: every hour at 20 past.) else (echo. & echo  Could not create the task - see the message above.)
echo.
pause
