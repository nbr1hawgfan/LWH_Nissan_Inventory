@echo off
rem ============================================================
rem  Double-click to copy tbl_Nissan_ToKeep (birdseye) into
rem  Supabase so the Nissan app can show Chassis.
rem  Safe to run any time; it replaces the whole map at once.
rem ============================================================
title Nissan Part Map Sync
echo.
echo  Syncing Nissan part map (Chassis) to Supabase...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Sync-NissanPartMap.ps1"
if %ERRORLEVEL% EQU 0 (
  echo.
  echo  DONE - Chassis will show in the Nissan app now.
) else (
  echo.
  echo  FAILED - see the ERROR line above.
  echo  Full log: %~dp0nissan_part_map.log
)
echo.
pause
