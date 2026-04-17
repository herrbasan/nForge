const fs = require('fs');
const path = require('path');
const os = require('os');
const anvil = require('../lib/anvil.js');

const tmp = path.join(os.tmpdir(), `nforge-test-anvil-${Date.now()}`);
const src = path.join(__dirname, '..', '..', '_Archive', 'modules', 'electron_blank');

try {
  anvil.copyLocal(src, tmp);
  if (!fs.existsSync(path.join(tmp, 'package.json'))) {
    throw new Error('package.json not found in copied electron_blank');
  }
  console.log('Anvil OK');
  process.exit(0);
} catch (e) {
  console.error(e.message);
  process.exit(1);
} finally {
  if (fs.existsSync(tmp)) {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
