const furnace = require('../lib/kimi-runner.js');

(async () => {
  try {
    const result = await furnace.runKimi('Respond with exactly: FURNACE_OK', process.cwd(), 30_000);
    if (result.exitCode !== 0 && !result.stdout.includes('FURNACE_OK')) {
      console.error('Kimi exited', result.exitCode);
      console.error('stderr:', result.stderr);
      process.exit(1);
    }
    if (!result.stdout.includes('FURNACE_OK')) {
      console.error('stdout mismatch:', result.stdout);
      process.exit(1);
    }
    console.log('Furnace OK');
    process.exit(0);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
})();
