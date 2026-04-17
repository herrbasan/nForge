const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');
const quench = require('../lib/git-snapshot.js');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quench-test-'));
process.chdir(tmpDir);
execSync('git init', { stdio: 'ignore' });
execSync('git config user.email "test@test.com"', { stdio: 'ignore' });
execSync('git config user.name "Test"', { stdio: 'ignore' });

const marker = path.join(tmpDir, 'marker.txt');
fs.writeFileSync(marker, 'before');

try {
  const preCommit = quench.snapshot('quench-test');
  fs.writeFileSync(marker, 'after');
  quench.rollback(preCommit);
  const content = fs.readFileSync(marker, 'utf8');
  if (content !== 'before') {
    throw new Error(`Rollback failed. Expected "before", got: ${content}`);
  }
  console.log('Quench OK');
  process.exit(0);
} catch (e) {
  console.error(e.message);
  process.exit(1);
} finally {
  process.chdir(path.join(__dirname, '..', '..'));
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
