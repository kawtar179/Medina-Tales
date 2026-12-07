@echo off
title Medina Tales
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening index.html directly instead...
  start "" "%~dp0index.html"
  pause
  exit /b
)
start "" http://localhost:8080
node server.js
pause
