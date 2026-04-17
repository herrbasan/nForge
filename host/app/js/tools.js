// Use window.require for Electron APIs in ES module context
const { ipcRenderer } = window.require('electron');

const Tools = {
    async readFile(filePath) {
        const res = await ipcRenderer.invoke('fs:read', filePath);
        if (!res.ok) throw new Error(res.error);
        return res.content;
    },

    async writeFile(filePath, content) {
        const res = await ipcRenderer.invoke('fs:write', filePath, content);
        if (!res.ok) throw new Error(res.error);
        return true;
    },

    async listDir(dirPath) {
        const res = await ipcRenderer.invoke('fs:list', dirPath);
        if (!res.ok) throw new Error(res.error);
        return res.files;
    },

    async grep(dirPath, pattern) {
        const res = await ipcRenderer.invoke('fs:grep', dirPath, pattern);
        if (!res.ok) throw new Error(res.error);
        return res.results;
    },

    async restartApp() {
        const res = await ipcRenderer.invoke('app:restart');
        if (!res.ok) throw new Error('Restart failed');
        return true;
    },

    async getProjectTree(dir = '.', prefix = '', isLast = true, result = []) {
        const files = await this.listDir(dir);
        const sorted = files.sort((a, b) => {
            if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
            return a.name.localeCompare(b.name);
        });

        for (let i = 0; i < sorted.length; i++) {
            const file = sorted[i];
            const isLastItem = i === sorted.length - 1;
            const currentPrefix = prefix + (isLast ? '└── ' : '├── ');
            result.push(currentPrefix + file.name + (file.isDirectory ? '/' : ''));

            if (file.isDirectory) {
                const newPrefix = prefix + (isLast ? '    ' : '│   ');
                await this.getProjectTree(`${dir}/${file.name}`, newPrefix, isLastItem, result);
            }
        }
        return result.join('\n');
    }
};

export default Tools;
