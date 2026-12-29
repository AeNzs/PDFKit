@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0\.."

set "VENV_PY=.venv\Scripts\python.exe"
set "VENV_PYI=.venv\Scripts\pyinstaller.exe"
if not exist "%VENV_PYI%" (
    if exist "C:\Users\User\.gemini\antigravity\scratch\pdf_tool_build_venv\Scripts\pyinstaller.exe" (
        set "VENV_PY=C:\Users\User\.gemini\antigravity\scratch\pdf_tool_build_venv\Scripts\python.exe"
        set "VENV_PYI=C:\Users\User\.gemini\antigravity\scratch\pdf_tool_build_venv\Scripts\pyinstaller.exe"
    ) else (
        echo Creating virtual environment and installing dependencies...
        python -m venv .venv
        ".venv\Scripts\pip.exe" install -r requirements.txt
    )
)

echo [1/3] Building Python backend sidecar executable...
if not exist "src-tauri\binaries" mkdir "src-tauri\binaries"
"%VENV_PYI%" ^
  --noconfirm ^
  --clean ^
  --onefile ^
  --console ^
  --paths "." ^
  --name "pdfkit-backend-x86_64-pc-windows-msvc" ^
  --distpath "src-tauri\binaries" ^
  --collect-data certifi ^
  --hidden-import truststore ^
  --exclude-module PySide6 ^
  --exclude-module tkinter ^
  --exclude-module numpy ^
  --exclude-module PIL ^
  backend\sidecar_server.py

echo [2/3] Installing npm dependencies if missing...
if not exist "node_modules" call npm install

echo [3/3] Building Tauri desktop bundle and installer...
if "%TAURI_SIGNING_PRIVATE_KEY%"=="" (
    if exist "C:\Users\User\.tauri\waresuite.key" (
        set "TAURI_SIGNING_PRIVATE_KEY=C:\Users\User\.tauri\waresuite.key"
        set "TAURI_SIGNING_PRIVATE_KEY_PASSWORD="
    )
)
call npm run tauri build
if errorlevel 1 exit /b 1
if exist "src-tauri\target\release\bundle\nsis\Waresuite_*_x64-setup.exe.sig" (
    "%VENV_PY%" packaging\generate_latest_json.py
)
endlocal
