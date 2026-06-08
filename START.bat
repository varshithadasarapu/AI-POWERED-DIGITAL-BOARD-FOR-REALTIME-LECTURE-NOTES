@echo off
cls
echo.
echo ╔════════════════════════════════════════╗
echo ║  AI DIGITAL BOARD - STARTING SERVER   ║
echo ╚════════════════════════════════════════╝
echo.

node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js NOT installed!
    echo.
    echo Install from: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js found
echo.
echo 📦 Installing dependencies...
call npm install >nul 2>&1
echo ✅ Dependencies ready
echo.
echo 🚀 Starting server...
echo.
echo ╔════════════════════════════════════════╗
echo ║  Open browser to:                      ║
echo ║  http://localhost:5000                 ║
echo ║                                        ║
echo ║  KEEP THIS WINDOW OPEN!                ║
echo ╚════════════════════════════════════════╝
echo.

node server.js
pause
