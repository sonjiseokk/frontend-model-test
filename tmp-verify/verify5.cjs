const fs = require("fs")
const path = require("path")
const { execSync } = require("child_process")

const P = process.cwd()
const D = path.join(P, "tmp-verify")
fs.mkdirSync(D, { recursive: true })

const steps = [
  ["biome-write", "corepack pnpm exec biome check --write tests/unit", "biome-write5.log"],
  ["typecheck", "set COREPACK_ENABLE_DOWNLOAD_PROMPT=0&& corepack pnpm typecheck", "typecheck5.log"],
  ["test", "set COREPACK_ENABLE_DOWNLOAD_PROMPT=0&& corepack pnpm test:unit", "test5.log"],
  ["biome-check", "corepack pnpm exec biome check tests/unit", "check5.log"],
  ["git", "git status --porcelain", "git5.txt"],
]

for (const [label, cmd, log] of steps) {
  const logPath = path.join(D, log)
  let status = 0
  let fd = -1
  try {
    fd = fs.openSync(logPath, "w")
    execSync(cmd, {
      cwd: P,
      stdio: ["ignore", fd, fd],
      windowsHide: true,
      maxBuffer: 33554432,
      timeout: 600000,
    })
  } catch (error) {
    status = typeof error.status === "number" ? error.status : -1
  } finally {
    if (fd !== -1) fs.closeSync(fd)
  }
  console.log(label + " EXIT=" + status)
}
