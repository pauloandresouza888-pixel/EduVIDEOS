@echo off
rem Sobe o Mare e abre no navegador padrao (Windows)
cd /d "%~dp0"
start "" cmd /c "python -m http.server 4173 --bind 127.0.0.1 --directory . >nul 2>&1"
timeout /t 1 >nul
start "" "http://localhost:4173/"
