@echo off
title Butcher Warehouse Analytics Dashboard
cd /d "%~dp0"

if not exist "node_modules" (
  echo Menginstal dependensi pertama kali...
  call npm install
)

echo Memulai Butcher Warehouse Dashboard di http://localhost:5173 ...
call npm run dev -- --port 5173 --open
pause
