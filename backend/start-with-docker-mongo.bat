@echo off
echo ================================
echo Starting MongoDB with Docker
echo ================================

echo Checking if Docker is available...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Docker is not installed or not in PATH
    echo Please install Docker Desktop from https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)

echo Starting MongoDB container...
docker run --name civic-mongodb -p 27017:27017 -d mongo:latest

echo Waiting for MongoDB to start...
timeout /t 5 /nobreak >nul

echo Starting backend server...
set MONGODB_URI=mongodb://localhost:27017/civic-platform
set NODE_ENV=development
set JWT_SECRET=your-secret-key-change-in-production-2024
set PORT=5000
set FRONTEND_URL=http://localhost:5173
set GOOGLE_API_KEY=your-google-api-key-here

node server.js
