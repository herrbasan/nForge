delete process.env.ELECTRON_RUN_AS_NODE;
const { spawn } = require('child_process');
const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(cmd, ['electron-forge', 'start'], { stdio: 'inherit', shell: true });
child.on('close', code => process.exit(code));
