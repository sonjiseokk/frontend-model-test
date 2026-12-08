@echo off
cd /d C:\TempFolder\eval-20261208-qwen4xhigh160-backend-worker1-4h\frontend\worker-3\project
echo SCRIPT_START > gate_status.log
set COREPACK_ENABLE_DOWNLOAD_PROMPT=0
call corepack pnpm typecheck > gate_typecheck.log 2>&1
echo TYPECHECK_EXIT=%ERRORLEVEL% >> gate_status.log
call corepack pnpm test:unit > gate_testunit.log 2>&1
echo TESTUNIT_EXIT=%ERRORLEVEL% >> gate_status.log
call corepack pnpm build > gate_build.log 2>&1
echo BUILD_EXIT=%ERRORLEVEL% >> gate_status.log
call corepack pnpm check > gate_check.log 2>&1
echo CHECK_EXIT=%ERRORLEVEL% >> gate_status.log
git status --short > gate_gitstatus.log 2>&1
echo ALL_DONE >> gate_status.log