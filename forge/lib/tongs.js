const { spawn } = require('child_process');
const path = require('path');

function run(cmd, args = [], options = {}) {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const needsShell = isWin && (
      ['npm', 'npx', 'electron'].includes(path.basename(cmd, '.cmd')) ||
      cmd.endsWith('.cmd') ||
      cmd.endsWith('.bat')
    );
    const proc = spawn(cmd, args, {
      ...options,
      shell: needsShell || options.shell || false,
      windowsHide: true
    });
    let stdout = '';
    let stderr = '';
    if (proc.stdout) proc.stdout.on('data', d => { stdout += d; });
    if (proc.stderr) proc.stderr.on('data', d => { stderr += d; });
    proc.on('close', exitCode => {
      resolve({ exitCode, stdout, stderr });
    });
  });
}

module.exports = { run };
