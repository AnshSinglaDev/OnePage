@echo off
title OnePage (Web Mode)
cd /d "%~dp0"
start http://localhost:1420
npm run dev
pause

