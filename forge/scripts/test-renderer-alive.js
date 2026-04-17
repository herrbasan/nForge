const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const hostDir = process.env.NFORGE_TARGET_DIR || path.join(__dirname, '..', '..', 'host');
const electronBin = path.join(hostDir, 'node_modules', '.bin', process.platform === 'win32' ? 'electron.cmd' : 'electron');

if (!fs.existsSync(electronBin)) {
  console.error('Electron not found');
  process.exit(1);
}

const proc = spawn(electronBin, ['.'], { cwd: hostDir, shell: process.platform === 'win32', windowsHide: true });

setTimeout(() => {
  try {
    process.kill(proc.pid, 0);
    proc.kill();
    console.log('Renderer alive OK');
    process.exit(0);
  } catch (e) {
    console.error('Renderer not alive:', e.message);
    process.exit(1);
  }
}, 3000);
