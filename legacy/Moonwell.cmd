@echo off
setlocal
set "MW7_CLASSIC=1"
pushd "%~dp0" || exit /b 1
set "DOTNET_ROOT=%CD%\runtime"
set "DOTNET_ROOT_X64=%DOTNET_ROOT%"
set "MOONWELL_EDITOR_HOME=%CD%\Profil"
set "DOTNET_MULTILEVEL_LOOKUP=0"
set "DOTNET_HOST_TRACE=1"
set "DOTNET_HOST_TRACE_VERBOSITY=2"
set "DOTNET_HOST_TRACEFILE=%CD%\Host.log"
if exist "WebView2Fixed\msedgewebview2.exe" set "WEBVIEW2_BROWSER_EXECUTABLE_FOLDER=%CD%\WebView2Fixed"
echo Moonwell 0.4.1 Win7 > Win7.log
ver >> Win7.log
if exist "%SystemRoot%\System32\ucrtbase.dll" echo UCRT present >> Win7.log
echo Starting Moonwell Editor. Keep this window open.
"runtime\dotnet.exe" MoonwellEditor.dll %* >> Win7.log 2>&1
set "rc=%ERRORLEVEL%"
echo Exit code %rc% >> Win7.log
if not "%rc%"=="0" (
 type Win7.log
 echo Check Win7.log and Host.log in the App folder.
 pause
)
popd
exit /b %rc%
