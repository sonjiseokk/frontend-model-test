Set-Location "C:\TempFolder\eval-20261207-qwen38low160\frontend\build-3\project"

Write-Host "=== TYPECHECK ==="
corepack pnpm typecheck 2>&1 | Tee-Object -FilePath ".typecheck.log"
Write-Host "Typecheck exit code: $LASTEXITCODE"

Write-Host "=== TEST UNIT ==="
corepack pnpm test:unit 2>&1 | Tee-Object -FilePath ".test.log"
Write-Host "Test exit code: $LASTEXITCODE"

Write-Host "=== BUILD ==="
corepack pnpm build 2>&1 | Tee-Object -FilePath ".build.log"
Write-Host "Build exit code: $LASTEXITCODE"

Write-Host "=== DONE ==="