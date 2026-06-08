@echo off
echo ========================================
echo   AI DIGITAL BOARD - SETUP TEST
echo ========================================
echo.

echo [1/3] Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found!
    echo Please install from: https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js is installed
node --version
echo.

echo [2/3] Checking dependencies...
if not exist "node_modules\" (
    echo [WARNING] Dependencies not installed
    echo Installing now... Please wait...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Installation failed!
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed
) else (
    echo [OK] Dependencies found
)
echo.

echo [3/3] Starting server...
echo.
echo ========================================
echo   SERVER STARTING...
echo   Open browser to: http://localhost:5000
echo   Press Ctrl+C to stop server
echo ========================================
echo.
node server.js
