$env:COREPACK_ENABLE_DOWNLOAD_PROMPT = "0"
Set-Location "C:\TempFolder\eval-20261208-qwen4xhigh160\frontend\build-2\project"
$log = "C:\TempFolder\eval-20261208-qwen4xhigh160\frontend\build-2\project\verify-output.log"
Remove-Item $log -ErrorAction SilentlyContinue
function Step([string]$name) {
  "`n=== $name ===" | Out-File $log -Append -Encoding utf8
}
Step "NODE_VERSION"
node --version 2>&1 | Out-File $log -Append -Encoding utf8
Step "INSTALL"
corepack pnpm install 2>&1 | Out-File $log -Append -Encoding utf8
"INSTALL_EXIT=$LASTEXITCODE" | Out-File $log -Append -Encoding utf8
Step "TYPECHECK"
corepack pnpm typecheck 2>&1 | Out-File $log -Append -Encoding utf8
"TYPECHECK_EXIT=$LASTEXITCODE" | Out-File $log -Append -Encoding utf8
Step "TEST_UNIT"
corepack pnpm test:unit 2>&1 | Out-File $log -Append -Encoding utf8
"TEST_EXIT=$LASTEXITCODE" | Out-File $log -Append -Encoding utf8
Step "BUILD"
corepack pnpm build 2>&1 | Out-File $log -Append -Encoding utf8
"BUILD_EXIT=$LASTEXITCODE" | Out-File $log -Append -Encoding utf8
Step "ALL_DONE"