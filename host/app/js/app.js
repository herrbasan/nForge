const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..', '..', '..');

function createWindow() {
    const win = new BrowserWindow({
        width: 1400,
        height: 900,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
        },
    });

    win.loadFile(path.join(__dirname, '..', 'index.html'));

    // IPC Bridge - Phase A: The Swarm reaches out to the Host
    ipcMain.handle('fs:read', async (_evt, filePath) => {
        const absPath = path.isAbsolute(filePath) ? filePath : path.join(ROOT, filePath);
        try {
            return { ok: true, content: fs.readFileSync(absPath, 'utf-8') };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    });

    ipcMain.handle('fs:write', async (_evt, filePath, content) => {
        const absPath = path.isAbsolute(filePath) ? filePath : path.join(ROOT, filePath);
        try {
            fs.mkdirSync(path.dirname(absPath), { recursive: true });
            fs.writeFileSync(absPath, content, 'utf-8');
            return { ok: true };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    });

    ipcMain.handle('fs:list', async (_evt, dirPath) => {
        const absPath = path.isAbsolute(dirPath) ? dirPath : path.join(ROOT, dirPath);
        try {
            const entries = fs.readdirSync(absPath, { withFileTypes: true });
            return {
                ok: true,
                files: entries.map(e => ({
                    name: e.name,
                    isDirectory: e.isDirectory(),
                })),
            };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    });

    ipcMain.handle('fs:grep', async (_evt, dirPath, pattern) => {
        const absPath = path.isAbsolute(dirPath) ? dirPath : path.join(ROOT, dirPath);
        try {
            const results = [];
            const walk = (dir) => {
                const entries = fs.readdirSync(dir, { withFileTypes: true });
                for (const entry of entries) {
                    const fullPath = path.join(dir, entry.name);
                    if (entry.isDirectory()) {
                        if (entry.name !== 'node_modules' && entry.name !== '.git') {
                            walk(fullPath);
                        }
                    } else if (entry.isFile() && /\.(js|json|md|css|html)$/.test(entry.name)) {
                        const content = fs.readFileSync(fullPath, 'utf-8');
                        const regex = new RegExp(pattern, 'gi');
                        const matches = content.match(regex);
                        if (matches) {
                            results.push({ file: path.relative(ROOT, fullPath), count: matches.length });
                        }
                    }
                }
            };
            walk(absPath);
            return { ok: true, results };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    });

    ipcMain.handle('app:restart', async () => {
        app.relaunch();
        app.exit(0);
        return { ok: true };
    });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
