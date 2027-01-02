@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "wwwroot\assets\index-50WIg8lw.js" goto wrong
if not exist "runtime\dotnet.exe" goto wrong
if not exist "Moonwell.cmd" goto wrong
if "%LOCALAPPDATA%"=="" goto wrong
set "DOTNET_ROOT=%CD%\runtime"
set "DOTNET_ROOT_X64=%DOTNET_ROOT%"
set "DOTNET_MULTILEVEL_LOOKUP=0"
set "ROOT=%LOCALAPPDATA%\MoonwellEditor"
"runtime\dotnet.exe" RestoreTree.dll "%ROOT%" >RestoreTree.log 2>&1
set "RESTORECODE=%ERRORLEVEL%"
type RestoreTree.log
if not "%RESTORECODE%"=="0" goto failed
findstr /B /C:"Verified storage copy" /C:"Using existing recovered profile" RestoreTree.log >nul || goto failed
set "WEBVIEW2_USER_DATA_FOLDER=%ROOT%\Win7-050-v38-Restored\WebView2"
call Moonwell.cmd %*
popd
exit /b
:wrong
echo Extract beside Moonwell.cmd in v38 with runtime installed.
goto stop
:failed
echo Close all Moonwell windows and retry. Keep RestoreTree.log if this persists.
:stop
pause
popd
exit /b 1
