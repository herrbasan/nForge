const http = require('http');

const req = http.get('http://192.168.0.100:3400/health', (res) => {
  if (res.statusCode !== 200) {
    console.error('HTTP', res.statusCode);
    process.exit(1);
  }
  console.log('Gateway OK');
  process.exit(0);
});

req.on('error', (err) => {
  console.error(err.message);
  process.exit(1);
});
