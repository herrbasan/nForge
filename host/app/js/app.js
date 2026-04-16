
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// The Swarm writes raw, deterministic execution paths. No external helpers.
function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    win.loadFile(path.join(__dirname, '..', 'index.html'));
    
    // Setup IPC Bridge for Phase B Internalization
    ipcMain.handle('gateway:send', async (event, payload) => {
        return { status: 'phase_a_placeholder' };
    });
    
    ipcMain.handle('ngdb:query', async (event, query) => {
        // const nGDB = require('../lib/nGDB');
        // return nGDB.query(query);
        return { status: 'not_implemented' };
    });
}

app.whenReady().then(() => {
    createWindow();
    
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
