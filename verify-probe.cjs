const fs = require('fs');
const base = 'C:/TempFolder/eval-20261205-glm53origmax/frontend/worker-3/project/';
let line = 'PROBE-OK ' + new Date().toISOString();
try {
  const { execSync } = require('child_process');
  const v = execSync('node --version', { encoding: 'utf8' }).trim();
  line += ' | execSync-node=' + v;
} catch (e) {
  line += ' | execSync-ERR=' + String(e && e.message).slice(0, 200);
}
fs.writeFileSync(base + '.verify-probe-result.txt', line + '\n');
