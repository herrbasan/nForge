const fs = require('fs');
const path = require('path');
const os = require('os');

function createTempWorkspace(hostDir) {
  const tmpDir = path.join(os.tmpdir(), `nforge-build-${Date.now()}`);
  if (fs.existsSync(hostDir)) {
    fs.cpSync(hostDir, tmpDir, { recursive: true, force: true });
  } else {
    fs.mkdirSync(tmpDir, { recursive: true });
  }
  return tmpDir;
}

function syncToHost(tempDir, hostDir) {
  if (!fs.existsSync(hostDir)) {
    fs.mkdirSync(hostDir, { recursive: true });
  }
  fs.cpSync(tempDir, hostDir, { recursive: true, force: true });

  function mirror(hostPath, tempPath) {
    if (!fs.existsSync(hostPath)) return;
    const entries = fs.readdirSync(hostPath, { withFileTypes: true });
    for (const entry of entries) {
      const hostChild = path.join(hostPath, entry.name);
      const tempChild = path.join(tempPath, entry.name);
      if (!fs.existsSync(tempChild)) {
        fs.rmSync(hostChild, { recursive: true, force: true });
      } else if (entry.isDirectory()) {
        mirror(hostChild, tempChild);
      }
    }
  }
  mirror(hostDir, tempDir);
}

function cleanup(tempDir) {
  fs.rmSync(tempDir, { recursive: true, force: true });
}

module.exports = { createTempWorkspace, syncToHost, cleanup };
