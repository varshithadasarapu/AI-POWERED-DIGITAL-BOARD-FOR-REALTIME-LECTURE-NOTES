@echo off
cls
echo ========================================
echo   AI DIGITAL BOARD - STARTING
echo ========================================
echo.

echo Step 1: Checking Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo [X] ERROR: Node.js NOT installed!
    echo.
    echo Please install Node.js:
    echo 1. Go to: https://nodejs.org/
    echo 2. Download LTS version
    echo 3. Install and restart computer
    echo.
    pause
    exit /b 1
)
echo [OK] Node.js found
echo.

echo Step 2: Installing dependencies...
if not exist "node_modules\" (
    echo Installing packages... Please wait...
    call npm install
    if errorlevel 1 (
        echo [X] Installation failed!
        pause
        exit /b 1
    )
    echo [OK] Packages installed
) else (
    echo [OK] Packages already installed
)
echo.

echo Step 3: Starting server...
echo.
echo ========================================
echo   SERVER IS STARTING...
echo.
echo   Open your browser to:
echo   http://localhost:5000
echo.
echo   KEEP THIS WINDOW OPEN!
echo   Press Ctrl+C to stop server
echo ========================================
echo.

node server.js

pause
