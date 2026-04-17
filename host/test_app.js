// Try to get electron API directly from bindings
const bindings = process._linkedBinding('electron_browser_bindings') || process._linkedBinding('electron_common_bindings');
if (bindings) {
  console.log('Got bindings:', Object.keys(bindings));
} else {
  console.log('No bindings found');
  console.log('process.type:', process.type);
  console.log('process.versions:', JSON.stringify(process.versions));
}

// Try alternative require
try {
  const electronAPI = require('electron');
  console.log('require(electron) type:', typeof electronAPI);
  if (typeof electronAPI === 'string') {
    // It's the path, try to load from the actual electron module
    const electronPath = electronAPI;
    console.log('Electron path:', electronPath);
  }
} catch(e) {
  console.log('Error:', e.message);
}

// Check if we can access app via global
if (global.app) console.log('global.app exists');
if (global.BrowserWindow) console.log('global.BrowserWindow exists');

process.exit(0);
