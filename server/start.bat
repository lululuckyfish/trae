@echo off
echo ========================================
echo   GitHub API Proxy & Cache Service
echo ========================================
echo.

if not exist ".env" (
    echo [1/3] Creating .env file...
    copy .env.example .env >nul
)

echo [2/3] Starting Redis...
echo.
echo Please ensure Redis is running on localhost:6379
echo If you don't have Redis, you can:
echo   1. Download from: https://github.com/microsoftarchive/redis/releases
echo   2. Or use Docker: docker run -p 6379:6379 redis:7-alpine
echo.
pause

echo.
echo [3/3] Starting FastAPI server...
echo.
uvicorn main:app --reload --host 0.0.0.0 --port 8000
