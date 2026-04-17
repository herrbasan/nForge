const { spawn } = require('child_process');

function runKimi(prompt, workDir, timeoutMs = 10 * 60 * 1000) {
  return new Promise((resolve, reject) => {
    const isWin = process.platform === 'win32';
    const proc = spawn('kimi', ['--print', '--yolo'], {
      cwd: workDir,
      shell: isWin,
      windowsHide: true
    });

    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', d => { stdout += d; });
    proc.stderr.on('data', d => { stderr += d; });

    const timer = setTimeout(() => {
      proc.kill('SIGTERM');
      reject(new Error('Kimi timed out after ' + timeoutMs + 'ms'));
    }, timeoutMs);

    proc.on('close', exitCode => {
      clearTimeout(timer);
      resolve({ exitCode, stdout, stderr });
    });

    proc.on('error', err => {
      clearTimeout(timer);
      reject(err);
    });

    proc.stdin.write(prompt);
    proc.stdin.end();
  });
}

module.exports = { runKimi };
