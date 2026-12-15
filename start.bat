@echo off
cd /d "%~dp0"
set PY=
where py >nul 2>nul && set PY=py
if not defined PY (python --version >nul 2>nul && set PY=python)
if not defined PY (
  echo Python not found. Opening index.html directly instead.
  echo Install Python from https://www.python.org/downloads/ to use the local server.
  start "" "%~dp0index.html"
  pause
  exit /b
)
echo Serving on http://localhost:8000/  (close this window to stop)
start "" http://localhost:8000/
%PY% -m http.server 8000
pause
