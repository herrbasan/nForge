const { run } = require('./tongs.js');

async function verify(verifyCmds, cwd, options = {}) {
  for (const cmdStr of verifyCmds) {
    const parts = cmdStr.split(/\s+/);
    const cmd = parts[0];
    const args = parts.slice(1);
    const result = await run(cmd, args, { cwd, ...options });
    if (result.exitCode !== 0) {
      console.error(`Verification failed: ${cmdStr}`);
      if (result.stdout) console.error('stdout:', result.stdout);
      if (result.stderr) console.error('stderr:', result.stderr);
      return false;
    }
  }
  return true;
}

module.exports = { verify };
