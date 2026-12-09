@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在啟動「小六數學大冒險 1-30題」伺服器...
start "" http://localhost:3030
node server.js
pause
