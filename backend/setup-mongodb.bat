@echo off
echo ================================
echo MongoDB Setup for SIH2025 Project
echo ================================

echo.
echo Option 1: Download and Install MongoDB Community Server
echo Visit: https://www.mongodb.com/try/download/community
echo.

echo Option 2: Use MongoDB with Docker
echo Run: docker run --name mongodb -p 27017:27017 -d mongo:latest
echo.

echo Option 3: Use MongoDB Atlas (Cloud)
echo 1. Go to https://www.mongodb.com/atlas
echo 2. Create a free account
echo 3. Create a new cluster
echo 4. Get your connection string
echo 5. Update the MONGODB_URI in start-server.bat
echo.

echo After setting up MongoDB, run: start-server.bat
echo.

pause
