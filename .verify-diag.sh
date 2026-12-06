#!/usr/bin/env bash
cd 'C:/TempFolder/eval-20261205-glm53origmax/frontend/worker-3/project' || exit 1
{
  echo "=== COREPACK_HOME=$COREPACK_HOME"
  echo "=== corepack cache v1 contents:"
  ls 'C:/TempFolder/eval-20261205-glm53origmax/profile/cache/node/corepack/v1/' 2>&1
  echo "=== which pnpm:"
  which pnpm 2>&1
  echo "=== pnpm --version:"
  pnpm --version 2>&1
  echo "=== node_modules/.bin sample:"
  ls node_modules/.bin/ 2>&1 | head -20
  echo "=== packageManager field:"
  grep packageManager package.json 2>&1
} > .verify-diag.log 2>&1

