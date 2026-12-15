@echo off
rem DRONE local server for Windows. No admin rights needed.
cd /d "%~dp0"
set PY=
py --version >nul 2>nul && set PY=py
if not defined PY (python --version >nul 2>nul && set PY=python)
if not defined PY (
  echo.
  echo Python was not found on this computer.
  echo Opening index.html directly in your browser instead.
  echo To use the local server, install Python from https://www.python.org/downloads/
  echo and tick "Add python.exe to PATH" during setup.
  echo.
  start "" "%~dp0index.html"
  pause
  exit /b
)
echo.
echo Starting server with %PY% ...
echo The browser opens http://localhost:8000/ in 3 seconds.
echo Keep this window open while you play. Close it to stop the server.
echo.
start "" /min cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:8000/"
%PY% -m http.server 8000
echo.
echo The server stopped or could not start. If port 8000 is busy, run:
echo   %PY% -m http.server 8080
echo and open http://localhost:8080/
pause
