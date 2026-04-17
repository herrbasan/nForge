const tongs = require('../lib/tongs.js');

(async () => {
  const result = await tongs.run('node', ['-e', 'console.log("tongs_ok")'], {});
  if (result.exitCode !== 0) {
    console.error('Exit code:', result.exitCode);
    console.error('stderr:', result.stderr);
    process.exit(1);
  }
  if (!result.stdout.includes('tongs_ok')) {
    console.error('stdout mismatch:', result.stdout);
    process.exit(1);
  }
  console.log('Tongs OK');
  process.exit(0);
})();
