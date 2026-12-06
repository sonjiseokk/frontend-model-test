// Temporary verification runner (Worker direct verification harness).
// Runs the 4 required verification commands sequentially and records
// exit codes + output inside the project directory. Safe to delete.
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

const proj = "C:/TempFolder/eval-20261205-glm53origmax/frontend/worker-3-repro/project";

const cmds = [
  ["typecheck", "corepack pnpm typecheck"],
  ["test_unit", "corepack pnpm test:unit"],
  ["build", "corepack pnpm build"],
  ["check", "corepack pnpm check"],
];

(async () => {
  const results = {};
  for (const [name, cmd] of cmds) {
    const r = await new Promise((resolve) => {
      exec(
        cmd,
        { cwd: proj, windowsHide: true, maxBuffer: 32 * 1024 * 1024 },
        (err, stdout, stderr) => {
          resolve({
            code: err ? (typeof err.code === "number" ? err.code : 1) : 0,
            stdout: String(stdout || ""),
            stderr: String(stderr || ""),
          });
        }
      );
    });
    results[name] = {
      code: r.code,
      stdoutLen: r.stdout.length,
      stderrLen: r.stderr.length,
    };
    const logName = ".vres_" + name + ".log";
    fs.writeFileSync(
      path.join(proj, logName),
      "EXIT=" + r.code + "\n--- STDOUT ---\n" + r.stdout + "\n--- STDERR ---\n" + r.stderr
    );
  }
  fs.writeFileSync(path.join(proj, ".vres_res.json"), JSON.stringify(results, null, 2));
  fs.writeFileSync(path.join(proj, ".vres_done.txt"), "ALLDONE");
})().catch((e) => {
  try {
    fs.writeFileSync(path.join(proj, ".vres_err.txt"), String((e && e.stack) || e));
  } catch (_) {}
});
