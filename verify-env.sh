#!/usr/bin/env bash
P="C:/TempFolder/eval-20261205-glm53nvfp4max/r2/frontend/worker-2/project"
mkdir -p "$P/tmp-verify"
LOG="$P/tmp-verify/env.log"
DONE="$P/tmp-verify/DONE"
rm -f "$DONE"
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
cd "$P" || { echo "CD_FAILED pwd=$(pwd)" > "$LOG"; touch "$DONE"; exit 1; }
{
  echo "=== pwd ==="; pwd
  echo "=== uname ==="; uname -a 2>&1
  echo "=== node ==="; command -v node; node --version 2>&1
  echo "=== corepack ==="; command -v corepack; corepack --version 2>&1
  echo "=== pnpm ==="; command -v pnpm; corepack pnpm --version 2>&1
  echo "=== PATH ==="; echo "$PATH"
  echo "=== install start: $(date) ==="
  corepack pnpm install
  INSTALL_EXIT=$?
  echo "=== install exit: $INSTALL_EXIT ==="
  if [ "$INSTALL_EXIT" -eq 0 ]; then
    echo "=== typecheck start: $(date) ==="
    corepack pnpm typecheck
    echo "=== typecheck exit: $? ==="
    echo "=== test:unit start: $(date) ==="
    corepack pnpm test:unit
    echo "=== test:unit exit: $? ==="
  else
    echo "=== skipping checks: install failed ==="
  fi
  echo "=== all end: $(date) ==="
} > "$LOG" 2>&1
touch "$DONE"
