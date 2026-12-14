@echo off
cd /d "%~dp0"
set "npm_config_cache=%CD%\.cache\npm"
if not exist node_modules (call npm ci || goto failed)
call npm run build || goto failed
call npm start
:failed
pause
