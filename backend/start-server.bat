@echo off
REM Option 1: MongoDB Atlas (Cloud) - Replace with your actual connection string
REM set MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/civic-platform?retryWrites=true&w=majority

REM Option 2: Local MongoDB (if you have it installed)
set MONGODB_URI=mongodb://localhost:27017/civic-platform

REM Option 3: MongoDB in Docker (if you have Docker)
REM set MONGODB_URI=mongodb://localhost:27017/civic-platform

set NODE_ENV=development
set JWT_SECRET=your-secret-key-change-in-production-2024
set PORT=5000
set FRONTEND_URL=http://localhost:5173
set GOOGLE_API_KEY=your-google-api-key-here

echo ================================
echo Starting SIH2025 Backend Server
echo ================================
echo MongoDB URI: %MONGODB_URI%
echo Port: %PORT%
echo Environment: %NODE_ENV%
echo Frontend URL: %FRONTEND_URL%
echo ================================

node server.js
