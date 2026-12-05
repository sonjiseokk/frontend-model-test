@echo off
cd /d C:\TempFolder\eval-20261205-glm53nvfp4max\r2\frontend\worker-3\project
set COREPACK_ENABLE_DOWNLOAD_PROMPT=0
echo === TYPECHECK === > verify-w3.log
call corepack pnpm typecheck >> verify-w3.log 2>&1
echo TYPECHECK_EXIT=%ERRORLEVEL% >> verify-w3.log
echo === TESTUNIT === >> verify-w3.log
call corepack pnpm test:unit >> verify-w3.log 2>&1
echo TESTUNIT_EXIT=%ERRORLEVEL% >> verify-w3.log
echo === BUILD === >> verify-w3.log
call corepack pnpm build >> verify-w3.log 2>&1
echo BUILD_EXIT=%ERRORLEVEL% >> verify-w3.log
echo ALL_DONE >> verify-w3.log
