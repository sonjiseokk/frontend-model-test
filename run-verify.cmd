@echo off
cd /d C:/TempFolder/eval-20261205-glm53origmax/frontend/build-3/project
echo TYPECHECK_START > verify-progress.log
call npm run typecheck > typecheck.log 2>&1
echo TYPECHECK_EXIT=%ERRORLEVEL% >> verify-progress.log
echo TEST_START >> verify-progress.log
call npm run test:unit > test-unit.log 2>&1
echo TEST_EXIT=%ERRORLEVEL% >> verify-progress.log
echo ALL_DONE >> verify-progress.log
