@echo off
REM Usage: scripts\backup.bat <database-name>   (see names with: npx wrangler d1 list)
if "%1"=="" (echo Usage: scripts\backup.bat database-name & exit /b 1)
if not exist backups mkdir backups
set STAMP=%date:~-4%%date:~4,2%%date:~7,2%-%time:~0,2%%time:~3,2%%time:~6,2%
set STAMP=%STAMP: =0%
call npx wrangler d1 export %1 --remote --output backups\salon-%STAMP%.sql
echo Saved backups\salon-%STAMP%.sql
