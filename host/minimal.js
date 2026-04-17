const { app, BrowserWindow } = require('electron');
app.whenReady().then(() => {
  const w = new BrowserWindow({ width: 800, height: 600 });
  w.loadURL('data:text/html,<h1>Hello from Electron</h1>');
});
app.on('window-all-closed', () => app.quit());
