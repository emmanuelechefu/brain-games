@echo off
setlocal
title Brain Rush
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
    echo Install Node.js 20 or later on this computer from https://nodejs.org/
    pause
    exit /b 1
)
node.exe server.mjs --open
if errorlevel 1 pause
