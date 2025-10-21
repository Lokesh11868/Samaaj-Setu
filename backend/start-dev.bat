@echo off
echo ================================
echo SIH2025 Backend - Development Mode
echo ================================

REM Don't set MONGODB_URI to use mock database
set NODE_ENV=development
set JWT_SECRET=dev-secret-key-2024-sih
set PORT=5000
set FRONTEND_URL=http://localhost:5173

echo 🚀 Starting backend server in development mode...
echo 📍 Port: %PORT%
echo 🌍 Environment: %NODE_ENV%
echo 🔗 Frontend URL: %FRONTEND_URL%
echo 💾 Database: Mock (File-based)
echo ================================

node server.js
