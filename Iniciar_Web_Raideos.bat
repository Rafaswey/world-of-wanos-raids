@echo off
setlocal
title World of Wanos - Web de Raideos
cd /d "%~dp0"

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] No se encontro Python en el sistema.
    echo Instala Python 3 desde https://www.python.org/ y vuelve a intentarlo.
    pause
    exit /b 1
)

echo ==============================================================
echo   World of Wanos - Portal de Raideos (WotLK 3.3.5a)
echo   Abriendo http://localhost:8080 en tu navegador...
echo   Deja esta ventana abierta mientras uses la web.
echo   Pulsa Ctrl+C o cierra esta ventana para detener el servidor.
echo ==============================================================
echo.

start "" /min cmd /c "timeout /t 1 /nobreak >nul & start http://localhost:8080"
python -m http.server 8080
pause
