const { execSync } = require('child_process');

function snapshot(label) {
  execSync('git add -A', { stdio: 'ignore' });
  try {
    execSync(`git commit -m "genesis-snapshot-${label}" --no-verify`, { stdio: 'ignore' });
  } catch (e) {
    execSync(`git commit --allow-empty -m "genesis-snapshot-${label}" --no-verify`, { stdio: 'ignore' });
  }
  return execSync('git rev-parse HEAD').toString().trim();
}

function rollback(commitHash) {
  execSync(`git reset --hard ${commitHash}`, { stdio: 'ignore' });
  execSync('git clean -fd', { stdio: 'ignore' });
}

function commitAndTag(tag) {
  execSync('git add -A', { stdio: 'ignore' });
  try {
    execSync(`git commit -m "${tag}" --no-verify`, { stdio: 'ignore' });
  } catch (e) {
    execSync(`git commit --allow-empty -m "${tag}" --no-verify`, { stdio: 'ignore' });
  }
  execSync(`git tag ${tag}`, { stdio: 'ignore' });
}

function getLastCompletedMilestone() {
  try {
    const tag = execSync('git describe --tags --match="milestone-*" --abbrev=0', { stdio: ['pipe', 'pipe', 'ignore'] }).toString().trim();
    return tag.replace('milestone-', '');
  } catch {
    return null;
  }
}

module.exports = { snapshot, rollback, commitAndTag, getLastCompletedMilestone };
