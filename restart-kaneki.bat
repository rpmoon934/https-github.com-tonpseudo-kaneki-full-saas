@echo off
title KANEKI FULL RESTART

echo =========================
echo RESTART BACKEND
echo =========================
start cmd /k "cd /d C:\Users\tyron\Documents\bot final\kaneki-full-saas\backend && node server.js"

timeout /t 2 >nul

echo =========================
echo RESTART BOT
echo =========================
start cmd /k "cd /d C:\Users\tyron\Documents\bot final\kaneki-full-saas\bot && node index.js"

timeout /t 2 >nul

echo =========================
echo RESTART DASHBOARD
echo =========================
start cmd /k "cd /d C:\Users\tyron\Documents\bot final\kaneki-full-saas\dashboard && npm run dev"

echo.
echo =========================
echo KANEKI STARTED
echo =========================
pause