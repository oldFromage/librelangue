@echo off
rem Debug launcher: uses python.exe so a console stays visible and
rem any error/traceback is shown. The Desktop shortcut uses pythonw.exe
rem instead (no console) - use this only for troubleshooting.
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
    echo ERROR: .venv\Scripts\python.exe not found. Run the venv setup in README first.
    pause
    exit /b 1
)

.venv\Scripts\python.exe app.py

if errorlevel 1 (
    echo.
    echo librelangue exited with an error - see above.
    pause
)
