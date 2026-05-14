@echo off
title KANEKI FULL SAAS LAUNCHER

echo ==========================
echo STARTING KANEKI FULL SAAS
echo ==========================

echo Backend...
cd backend
start cmd /k node server.js
cd ..

echo Bot...
cd bot
start cmd /k node index.js
cd ..

echo Dashboard...
cd dashboard
start cmd /k npm run dev
cd ..

timeout /t 6
start http://localhost:3000

echo ==========================
echo KANEKI FULL SAAS ONLINE
echo ==========================
pause
