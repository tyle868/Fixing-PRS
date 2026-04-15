@echo off
setlocal EnableExtensions EnableDelayedExpansion
title PRS System launcher

echo.
echo  PRS launcher starting...
echo.

pushd "%~dp0"
if not exist "package.json" (
  echo ERROR: package.json not found. Run this file from inside your project folder.
  pause
  popd
  exit /b 1
)

if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LocalAppData%\Programs\node\node.exe" set "PATH=%LocalAppData%\Programs\node;%PATH%"

where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: node.exe not found. Install Node.js LTS from https://nodejs.org
  pause
  popd
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo ERROR: npm not found.
  pause
  popd
  exit /b 1
)

if not exist "node_modules\" (
  echo First run: npm install...
  call npm install
  if errorlevel 1 (
    pause
    popd
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo Building web app - first time or after clean...
  call npm run build
  if errorlevel 1 (
    echo Build failed.
    pause
    popd
    exit /b 1
  )
)

echo Starting server minimized - check taskbar for window PRS-System-Server
start "PRS-System-Server" /D "%CD%" /MIN cmd /k "call npm start"

echo Waiting for port 5175...
set /a __w=0
:__waitport
set /a __w+=1
if !__w! gtr 50 goto __openbrowser

where powershell >nul 2>&1
if errorlevel 1 (
  ping 127.0.0.1 -n 8 >nul
  goto __openbrowser
)

powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $t = New-Object Net.Sockets.TcpClient; $t.Connect('127.0.0.1', 5175); $t.Close(); exit 0 } catch { exit 1 }" >nul 2>&1
if errorlevel 1 (
  ping 127.0.0.1 -n 2 >nul
  goto __waitport
)

:__openbrowser
start "" "http://localhost:5175/"

echo.
echo  Browser should open: http://localhost:5175/
echo  If the page fails: open the minimized PRS-System-Server window and read errors - MySQL, DATABASE_URL, or port 5175 in use.
echo  To stop the app: close that server window or press Ctrl+C there.
echo.
echo  This window closes in 8 seconds...
timeout /t 8 /nobreak >nul
popd
endlocal
exit /b 0
