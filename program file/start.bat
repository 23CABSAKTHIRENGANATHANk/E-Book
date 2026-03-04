@echo off
setlocal
title LexiVault - Launcher
color 0A

echo.
echo  ============================================
echo    L E X I V A U L T   B I O M E T R I C
echo  ============================================
echo.

:: ── Step 1: Clear ports ──────────────────────────────────────────────────────
echo  [1/4]  Clearing ports 3001 and 5000...
for /f "tokens=5" %%i in ('netstat -ano 2^>nul ^| findstr ":5000 " ^| findstr "LISTENING"') do (
    taskkill /PID %%i /F >nul 2>&1
)
for /f "tokens=5" %%i in ('netstat -ano 2^>nul ^| findstr ":3001 " ^| findstr "LISTENING"') do (
    taskkill /PID %%i /F >nul 2>&1
)
echo         Ports cleared.
echo.

:: ── Step 2: Install Python deps ──────────────────────────────────────────────
echo  [2/4]  Checking Python packages...
python --version >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Python not found. Please install Python 3.8+ and add to PATH.
    pause & exit /b 1
)
pip install -q flask flask-cors flask-sqlalchemy numpy
echo         Python packages ready.
echo.

:: ── Step 3: Install Node deps ─────────────────────────────────────────────────
echo  [3/4]  Checking Node packages...
node --version >nul 2>&1
if errorlevel 1 (
    echo  [ERROR] Node.js not found. Please install Node.js 18+ from nodejs.org.
    pause & exit /b 1
)
if not exist "node_modules\concurrently" (
    echo         Installing root packages...
    call npm install --silent
)
if not exist "backend\node_modules\express" (
    echo         Installing backend packages...
    cd backend && call npm install --silent && cd ..
)
if not exist "frontend\node_modules\vite" (
    echo         Installing frontend packages...
    cd frontend && call npm install --silent && cd ..
)
echo         Node packages ready.
echo.

:: ── Step 4: Launch all servers ───────────────────────────────────────────────
echo  [4/4]  Starting all servers...
echo.
echo  ============================================
echo   Frontend  :  http://localhost:5173
echo   Python API:  http://localhost:5000
echo   Node API  :  http://localhost:3001
echo  ============================================
echo.
echo  Opening browser in 4 seconds...
echo  Press Ctrl+C to stop all servers.
echo.

:: Launch Python backend in a new window
start "Python Backend :5000" cmd /c "python python_backend/app.py & pause"

:: Launch Node.js backend in a new window
start "Node Backend :3001" cmd /c "node backend/server.js & pause"

:: Wait 4 seconds for backends to warm up, then open browser
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

:: Launch Vite frontend in foreground (this window)
cd frontend
call npm run dev

cd ..
pause
