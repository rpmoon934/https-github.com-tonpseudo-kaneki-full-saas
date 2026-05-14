@echo off
title KANEKI FULL START
start "KANEKI BACKEND" "%~dp0start-backend.bat"
timeout /t 3 >nul
start "KANEKI BOT" "%~dp0start-bot.bat"
timeout /t 3 >nul
start "KANEKI DASHBOARD" "%~dp0start-dashboard.bat"
