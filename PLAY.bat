@echo off
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 22 or newer and try again.
 pause
 exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
 call npm.cmd ci
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
call npm.cmd run dev -- --open
if errorlevel 1 pause
