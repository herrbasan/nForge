const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const hostDir = process.env.NFORGE_TARGET_DIR || path.join(__dirname, '..', '..', 'host');
const resultFile = path.join(hostDir, 'ngdb_result.txt');
const electronBin = path.join(hostDir, 'node_modules', '.bin', process.platform === 'win32' ? 'electron.cmd' : 'electron');

if (fs.existsSync(resultFile)) fs.unlinkSync(resultFile);

const proc = spawn(electronBin, ['.', '--test-ngdb'], { cwd: hostDir, shell: process.platform === 'win32', windowsHide: true });

setTimeout(() => {
  proc.kill();
  if (!fs.existsSync(resultFile)) {
    console.error('ngdb_result.txt not found');
    process.exit(1);
  }
  const content = fs.readFileSync(resultFile, 'utf8');
  if (!content.includes('SUCCESS')) {
    console.error('nGDB result:', content);
    process.exit(1);
  }
  fs.unlinkSync(resultFile);
  console.log('nGDB OK');
  process.exit(0);
}, 5000);
