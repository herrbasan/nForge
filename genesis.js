const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

const ROOT = __dirname;
const HOST = path.join(ROOT, 'host');
const MODS = path.join(ROOT, 'modules');
const GATEWAY = 'http://192.168.0.100:3400';

// ============================================================================
// PHASE 0: THE SEED
// ============================================================================
function initSeed() {
    log('GENESIS PROTOCOL v1.0\n');
    if (!fs.existsSync(MODS)) fatal('/modules not found. The Swarm has no body.');
    if (!fs.existsSync(HOST)) {
        fs.mkdirSync(HOST);
        log('[+] Created /host');
    }
}

// ============================================================================
// PHASE 1: SURVEY & CONTRACT VALIDATION
// ============================================================================
function validatePrimitive(name, files) {
    const dir = path.join(MODS, name);
    if (!fs.existsSync(dir)) fatal(`Primitive '${name}' missing entirely.`);
    for (const f of files) {
        const fp = path.join(dir, f);
        if (!fs.existsSync(fp)) fatal(`Primitive '${name}' missing contract file: ${f}`);
        const st = fs.statSync(fp);
        if (st.size < 20) fatal(`Primitive '${name}' corrupted: ${f} is a stub.`);
    }
    return { dir, files };
}

function runSurvey() {
    log('--- PHASE 1: SURVEY ---');
    const c = {};
    const defs = [
        { name: 'electron_blank', files: ['package.json', 'app/js/app.js'] },
        { name: 'nui_wc2', files: ['NUI/nui.js', 'NUI/css/nui-theme.css'] },
        { name: 'LLM-Gateway-Chat', files: ['chat/js/client-sdk.js'] },
        { name: 'nGDB', files: ['package.json'] },
        { name: 'nIndexer', files: ['package.json'] },
    ];
    for (const d of defs) {
        c[d.name] = validatePrimitive(d.name, d.files);
        log(`  [OK] ${d.name}`);
    }
    log('  All primitives verified.\n');
    return c;
}

async function verifyBrain() {
    log('--- PHASE 1: BRAIN CHECK ---');
    try {
        const res = await fetch(`${GATEWAY}/health`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const models = await (await fetch(`${GATEWAY}/v1/models`)).json();
        const ids = models.data.map(m => m.id);
        const preferred = ['qwen-chat', 'kimi-chat', 'glm5-chat', 'minimax-chat'];
        const matched = preferred.filter(m => ids.includes(m));
        log(`  [OK] Gateway alive. Models: ${matched.join(', ')}\n`);
        return { ids, matched };
    } catch (e) {
        fatal(`Cannot reach LLM Gateway at ${GATEWAY}. The Swarm is deaf.`);
    }
}

// ============================================================================
// PHASE 2: THE INCREMENTAL CRUCIBLE
// ============================================================================
function cp(src, dst) {
    fs.cpSync(src, dst, { recursive: true, force: true });
}

function writeFile(p, content) {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
}

function assemble(contracts) {
    log('--- PHASE 2: ASSEMBLY ---');

    // 2.1 THE BODY - Electron shell
    log('  [2.1] Shell...');
    const shell = contracts.electron_blank.dir;
    cp(path.join(shell, 'app'), path.join(HOST, 'app'));
    fs.copyFileSync(path.join(shell, 'package.json'), path.join(HOST, 'package.json'));
    // Write minimal forge config (original references missing icons/config.json)
    writeFile(path.join(HOST, 'forge.config.js'), `module.exports = {
  packagerConfig: { asar: true },
  rebuildConfig: {},
  makers: [{ name: '@electron-forge/maker-squirrel', config: {} }],
};
`);
    // Write start.js to clear ELECTRON_RUN_AS_NODE (prevents Node-only mode)
    writeFile(path.join(HOST, 'start.js'), `delete process.env.ELECTRON_RUN_AS_NODE;
const { spawn } = require('child_process');
const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(cmd, ['electron-forge', 'start'], { stdio: 'inherit', shell: true });
child.on('close', code => process.exit(code));
`);
    // Patch package.json to use start.js
    const pkg = JSON.parse(fs.readFileSync(path.join(HOST, 'package.json'), 'utf-8'));
    pkg.scripts.start = 'node start.js';
    fs.writeFileSync(path.join(HOST, 'package.json'), JSON.stringify(pkg, null, 2));

    // 2.2 THE FACE - NUI Web Components
    log('  [2.2] Face...');
    const nuiSrc = path.join(contracts.nui_wc2.dir, 'NUI');
    const nuiDst = path.join(HOST, 'app', 'nui');
    cp(nuiSrc, nuiDst);

    // 2.3 THE BRAIN - Gateway Client SDK
    log('  [2.3] Brain...');
    const sdkSrc = path.join(contracts['LLM-Gateway-Chat'].dir, 'chat', 'js');
    const sdkDst = path.join(HOST, 'app', 'sdk');
    cp(sdkSrc, sdkDst);

    // 2.4 THE MATRIX - nForge Orchestrator UI
    log('  [2.4] Matrix...');
    writeMatrixUI();

    // 2.5 THE BRIDGE - IPC skeleton for Phase B
    log('  [2.5] Bridge...');
    writeMainProcess();

    log('  Assembly complete.\n');
}

// ============================================================================
// PHASE 2.4: THE MATRIX UI
// ============================================================================
function writeMatrixUI() {
    const appDir = path.join(HOST, 'app');

    // index.html - The Matrix entry point
    writeFile(path.join(appDir, 'index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>nForge</title>
    <link rel="stylesheet" href="nui/css/nui-theme.css">
    <link rel="stylesheet" href="css/matrix.css">
</head>
<body>
    <nui-app id="matrix">
        <nui-app-header>
            <header>
                <div class="header-left">
                    <nui-icon name="settings_input_component"></nui-icon>
                    <span class="app-title">nForge</span>
                    <span id="status-indicator" class="status-dot offline"></span>
                    <span id="status-text" class="status-text">Offline</span>
                </div>
                <div class="header-right">
                    <span id="model-badge" class="model-badge">qwen-chat</span>
                </div>
            </header>
        </nui-app-header>

        <nui-sidebar position="left" behavior="primary">
            <nui-link-list id="workspace-tree"></nui-link-list>
        </nui-sidebar>

        <nui-content>
            <main id="orchestrator-panel">
                <div id="chat-stream" class="chat-stream"></div>
                <div id="input-bar" class="input-bar">
                    <textarea id="command-input" placeholder="Set intent..." rows="1"></textarea>
                    <nui-button id="btn-send">
                        <button type="button"><nui-icon name="send"></nui-icon></button>
                    </nui-button>
                    <nui-button id="btn-abort">
                        <button type="button"><nui-icon name="stop"></nui-icon></button>
                    </nui-button>
                </div>
            </main>
        </nui-content>

        <nui-app-footer>
            <footer>
                <span id="footer-tokens">Tokens: 0</span>
                <span id="footer-latency">Latency: --</span>
                <span id="footer-state">Idle</span>
            </footer>
        </nui-app-footer>
    </nui-app>

    <script src="nui/nui.js" type="module"></script>
    <script src="js/orchestrator.js" type="module"></script>
</body>
</html>`);

    // CSS - Matrix theme
    writeFile(path.join(appDir, 'css', 'matrix.css'), `
:root {
    --matrix-bg: var(--color-shade9, #0a0a0a);
    --matrix-surface: var(--color-shade8, #141414);
    --matrix-border: var(--border-shade1, #2a2a2a);
    --matrix-accent: var(--color-base, #4a9eff);
    --matrix-text: var(--color-shade1, #e0e0e0);
    --matrix-muted: var(--color-shade4, #888);
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
    width: 100%; height: 100%;
    background: var(--matrix-bg);
    color: var(--matrix-text);
    font-family: 'Segoe UI', system-ui, sans-serif;
    overflow: hidden;
}

nui-app { --nui-vars-sidebar_force-breakpoint: none; }

.header-left { display: flex; align-items: center; gap: 0.75rem; }
.app-title { font-weight: 600; font-size: 1rem; letter-spacing: 0.05em; }

.status-dot {
    width: 8px; height: 8px; border-radius: 50%;
    background: #666; transition: background 0.3s;
}
.status-dot.online { background: #4caf50; box-shadow: 0 0 6px #4caf50; }
.status-dot.offline { background: #f44336; }

.status-text { font-size: 0.75rem; color: var(--matrix-muted); }
.model-badge {
    font-size: 0.7rem; padding: 0.2rem 0.5rem;
    background: var(--matrix-border); border-radius: 4px;
    font-family: monospace;
}

#orchestrator-panel {
    display: flex; flex-direction: column;
    height: 100%; width: 100%;
    background: var(--matrix-bg);
}

.chat-stream {
    flex: 1; overflow-y: auto; padding: 1rem;
    display: flex; flex-direction: column; gap: 0.75rem;
}

.msg {
    max-width: 85%; padding: 0.75rem 1rem;
    border-radius: 8px; line-height: 1.5;
    font-size: 0.9rem; white-space: pre-wrap;
    word-break: break-word;
}
.msg.human {
    align-self: flex-end;
    background: var(--matrix-accent);
    color: #fff;
}
.msg.swarm {
    align-self: flex-start;
    background: var(--matrix-surface);
    border: 1px solid var(--matrix-border);
}
.msg.system {
    align-self: center;
    font-size: 0.75rem;
    color: var(--matrix-muted);
    font-family: monospace;
    text-align: center;
    padding: 0.25rem 0.5rem;
}
.msg.error {
    align-self: flex-start;
    background: rgba(244, 67, 54, 0.15);
    border: 1px solid #f44336;
    color: #f44336;
}

.input-bar {
    display: flex; align-items: flex-end; gap: 0.5rem;
    padding: 0.75rem 1rem;
    background: var(--matrix-surface);
    border-top: 1px solid var(--matrix-border);
}

#command-input {
    flex: 1; resize: none; border: 1px solid var(--matrix-border);
    background: var(--matrix-bg); color: var(--matrix-text);
    padding: 0.5rem 0.75rem; border-radius: 6px;
    font-family: inherit; font-size: 0.9rem;
    max-height: 150px; line-height: 1.4;
}
#command-input:focus { outline: 1px solid var(--matrix-accent); }
#command-input:disabled { opacity: 0.5; }

.input-bar nui-button button {
    background: var(--matrix-border); border: none;
    color: var(--matrix-text); padding: 0.5rem;
    border-radius: 6px; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
}
.input-bar nui-button button:hover { background: var(--matrix-accent); }

#btn-abort button { background: rgba(244, 67, 54, 0.3); }
#btn-abort button:hover { background: #f44336; }

nui-app-footer footer {
    display: flex; gap: 1.5rem; padding: 0.25rem 1rem;
    font-size: 0.7rem; color: var(--matrix-muted);
    font-family: monospace;
}

nui-sidebar { background: var(--matrix-surface); }
nui-link-list { --color-base: var(--matrix-accent); }
`);

    // Orchestrator renderer logic
    writeFile(path.join(appDir, 'js', 'orchestrator.js'), `
import { GatewayClient } from '../sdk/client-sdk.js';

const state = {
    connected: false,
    streaming: false,
    tokens: 0,
    startTime: 0,
    history: [],
};

const els = {
    chat: document.getElementById('chat-stream'),
    input: document.getElementById('command-input'),
    send: document.getElementById('btn-send'),
    abort: document.getElementById('btn-abort'),
    statusDot: document.getElementById('status-indicator'),
    statusText: document.getElementById('status-text'),
    footerTokens: document.getElementById('footer-tokens'),
    footerLatency: document.getElementById('footer-latency'),
    footerState: document.getElementById('footer-state'),
};

function setStatus(online, text) {
    state.connected = online;
    els.statusDot.className = 'status-dot ' + (online ? 'online' : 'offline');
    els.statusText.textContent = text;
    els.footerState.textContent = text;
}

function appendMsg(role, text) {
    const div = document.createElement('div');
    div.className = 'msg ' + role;
    div.textContent = text;
    els.chat.appendChild(div);
    els.chat.scrollTop = els.chat.scrollHeight;
    return div;
}

function createStreamingBubble() {
    const div = document.createElement('div');
    div.className = 'msg swarm';
    els.chat.appendChild(div);
    els.chat.scrollTop = els.chat.scrollHeight;
    let content = '';
    return {
        el: div,
        append(chunk) {
            content += chunk;
            div.textContent = content;
            els.chat.scrollTop = els.chat.scrollHeight;
        },
        finish() {
            state.streaming = false;
            els.input.disabled = false;
            const elapsed = Date.now() - state.startTime;
            els.footerLatency.textContent = 'Latency: ' + elapsed + 'ms';
        }
    };
}

async function connectGateway() {
    try {
        const client = new GatewayClient({ baseUrl: '${GATEWAY}' });
        await client.connect();
        setStatus(true, 'Connected');
        appendMsg('system', 'Gateway connected. Orchestrator online.');
        return client;
    } catch (e) {
        setStatus(false, 'Gateway unreachable');
        appendMsg('system', 'Gateway connection failed: ' + e.message);
        return null;
    }
}

async function sendIntent(client, text) {
    if (!text.trim() || state.streaming) return;

    state.history.push({ role: 'user', content: text });
    appendMsg('human', text);
    els.input.value = '';
    els.input.disabled = true;
    state.streaming = true;
    state.startTime = Date.now();

    const bubble = createStreamingBubble();

    try {
        for await (const chunk of client.streamChatIterable({
            model: 'qwen-chat',
            messages: state.history,
            temperature: 0.2,
            max_tokens: 4096,
        })) {
            if (chunk.type === 'delta') {
                bubble.append(chunk.content);
            } else if (chunk.type === 'done') {
                if (chunk.usage) {
                    state.tokens += chunk.usage.total_tokens || 0;
                    els.footerTokens.textContent = 'Tokens: ' + state.tokens;
                }
                // Save assistant response to history
                const fullText = bubble.el.textContent;
                state.history.push({ role: 'assistant', content: fullText });
                bubble.finish();
            } else if (chunk.type === 'error') {
                bubble.el.className = 'msg error';
                bubble.el.textContent = 'Error: ' + chunk.error;
                bubble.finish();
            }
        }
    } catch (e) {
        bubble.el.className = 'msg error';
        bubble.el.textContent = 'Stream error: ' + e.message;
        bubble.finish();
    }
}

// Initialize
(async () => {
    // Wait for NUI to be ready
    await new Promise(r => {
        if (document.readyState === 'complete') r();
        else window.addEventListener('load', r);
    });

    appendMsg('system', 'nForge Matrix initializing...');

    const client = await connectGateway();

    if (client) {
        els.send.querySelector('button').addEventListener('click', () => {
            sendIntent(client, els.input.value);
        });

        els.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendIntent(client, els.input.value);
            }
        });

        els.abort.querySelector('button').addEventListener('click', () => {
            if (state.streaming && client._currentIterableStream) {
                client._currentIterableStream.cancel();
                state.streaming = false;
                els.input.disabled = false;
                appendMsg('system', 'Stream aborted.');
            }
        });

        els.input.focus();
    }
})();
`);
}

// ============================================================================
// PHASE 2.5: MAIN PROCESS (IPC BRIDGE)
// ============================================================================
function writeMainProcess() {
    const appJs = path.join(HOST, 'app', 'js', 'app.js');
    writeFile(appJs, `const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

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

    // IPC Bridge - Phase A placeholder, Phase B internalization target
    ipcMain.handle('gateway:send', async (_evt, payload) => {
        return { status: 'phase_a_placeholder' };
    });

    ipcMain.handle('fs:read', async (_evt, filePath) => {
        const fs = require('fs');
        try {
            return { ok: true, content: fs.readFileSync(filePath, 'utf-8') };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    });

    ipcMain.handle('fs:write', async (_evt, filePath, content) => {
        const fs = require('fs');
        try {
            fs.mkdirSync(path.dirname(filePath), { recursive: true });
            fs.writeFileSync(filePath, content, 'utf-8');
            return { ok: true };
        } catch (e) {
            return { ok: false, error: e.message };
        }
    });

    ipcMain.handle('fs:list', async (_evt, dirPath) => {
        const fs = require('fs');
        try {
            const entries = fs.readdirSync(dirPath, { withFileTypes: true });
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
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
`);
}

// ============================================================================
// PHASE 2.6: DEPENDENCIES
// ============================================================================
async function installDeps() {
    log('--- PHASE 2.6: DEPS ---');
    log('  Installing...');
    return new Promise((resolve, reject) => {
        const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const proc = spawn(npm, ['install'], { cwd: HOST, stdio: 'inherit', shell: true });
        proc.on('close', code => {
            if (code !== 0) reject(new Error(`npm install failed (${code})`));
            else { log('  Done.\n'); resolve(); }
        });
    });
}

// ============================================================================
// PHASE 3: METAMORPHOSIS
// ============================================================================
function persistState(brain) {
    log('--- PHASE 3: STATE ---');
    let commit = 'unknown';
    try { commit = execSync('git rev-parse HEAD', { encoding: 'utf-8' }).trim(); } catch {}

    const state = {
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        gateway: { url: GATEWAY, phase: 'A', models: brain?.ids || [] },
        commit,
    };
    fs.writeFileSync(path.join(HOST, 'genesis.state.json'), JSON.stringify(state, null, 2));
    log('  Persisted.\n');
}

function igniteHost() {
    log('--- PHASE 3: IGNITION ---');
    log('nForge Assembly Complete.\n');
    log('Seed terminates in 3 seconds. Watch the Matrix load.\n');

    setTimeout(() => {
        const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const host = spawn(npm, ['start'], {
            cwd: HOST,
            detached: true,
            stdio: 'ignore',
            shell: true,
        });
        host.unref();
        log(`nForge alive. PID: ${host.pid}`);
        log('Farewell, Seed.');
        process.exit(0);
    }, 3000);
}

// ============================================================================
// BOOTSTRAP
// ============================================================================
function log(m) { console.log(m); }
function fatal(m) { console.error(`[FATAL] ${m}`); process.exit(1); }

async function bootstrap() {
    try {
        initSeed();
        const contracts = runSurvey();
        const brain = await verifyBrain();
        assemble(contracts);
        await installDeps();
        persistState(brain);
        igniteHost();
    } catch (e) {
        fatal(e.message);
    }
}

bootstrap();
