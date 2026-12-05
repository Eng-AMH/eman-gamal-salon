@echo off
call npm install
call npx wrangler login
call npx wrangler deploy
pause
