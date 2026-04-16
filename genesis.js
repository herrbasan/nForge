const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

// ============================================================================
// GENESIS PROTOCOL v1.0
// The von Neumann spark. Compiles the physical host from primitive modules.
// ============================================================================

const hostDir = path.join(__dirname, 'host');
const modulesDir = path.join(__dirname, 'modules');
const GATEWAY_URL = 'http://192.168.0.100:3400';

// ----------------------------------------------------------------------------
// PHASE 0: THE SEED
// ----------------------------------------------------------------------------
function initSeed() {
    console.log("Igniting the Spark: Genesis Protocol v1.0\n");
    console.log("Philosophy: Fail Fast, Always. Soft fails are lies.");
    
    if (!fs.existsSync(modulesDir)) {
        console.error("[FATAL] /modules directory not found. The Swarm has no body.");
        process.exit(1);
    }
    
    if (!fs.existsSync(hostDir)) {
        fs.mkdirSync(hostDir);
        console.log("-> [+] Created /host directory");
    } else {
        console.log("-> [~] /host directory already exists");
    }
    
    console.log("Phase 0 Complete. The seed is planted.\n");
}

// ----------------------------------------------------------------------------
// PHASE 1: SURVEY & CONTRACT VALIDATION (Fail Fast)
// ----------------------------------------------------------------------------
function validatePrimitive(name, requiredFiles) {
    const modPath = path.join(modulesDir, name);
    
    if (!fs.existsSync(modPath)) {
        throw new Error(`[FATAL] Primitive '${name}' missing entirely at ${modPath}`);
    }

    for (const file of requiredFiles) {
        const filePath = path.join(modPath, file);
        if (!fs.existsSync(filePath)) {
            throw new Error(`[FATAL] Primitive '${name}' missing contract file: ${file}`);
        }
        
        const stat = fs.statSync(filePath);
        if (stat.size < 20) {
            throw new Error(`[FATAL] Primitive '${name}' appears corrupted: ${file} is empty or stub`);
        }
    }
    
    return { name, path: modPath, status: 'verified' };
}

function runSurvey() {
    console.log("--- PHASE 1: THE SURVEY & CONTRACT VALIDATION ---");
    
    const contracts = {};
    const primitives = [
        { name: 'electron_blank', files: ['package.json', 'app/js/app.js'] },
        { name: 'nui_wc2', files: ['NUI/nui.js'] },
        { name: 'LLM-Gateway', files: ['package.json'] },
        { name: 'LLM-Gateway-Chat', files: ['package.json', 'chat/js/client-sdk.js'] },
        { name: 'nGDB', files: ['package.json'] },
        { name: 'nIndexer', files: ['package.json'] },
        { name: 'mcp_server', files: ['package.json'] }
    ];
    
    for (const p of primitives) {
        try {
            contracts[p.name] = validatePrimitive(p.name, p.files);
            console.log(`-> [OK] ${p.name}`);
        } catch (err) {
            console.error("\n-> " + err.message);
            process.exit(1);
        }
    }
    
    console.log("\n-> All physical primitives verified.");
    return contracts;
}

async function testBrainConnection() {
    console.log("\n--- VERIFYING THE BRAIN (LLM GATEWAY) ---");
    
    try {
        console.log(`-> Pinging ${GATEWAY_URL}/health...`);
        const res = await fetch(`${GATEWAY_URL}/health`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        console.log(`-> Fetching available models from ${GATEWAY_URL}/v1/models...`);
        const modelsRes = await fetch(`${GATEWAY_URL}/v1/models`);
        if (!modelsRes.ok) throw new Error(`HTTP ${modelsRes.status}`);
        const modelsData = await modelsRes.json();
        const availableModels = modelsData.data.map(m => m.id);
        
        const preferredModels = ['qwen-chat', 'kimi-chat', 'glm5-chat', 'minimax-chat', 'badkid-llama-chat', 'fatten-llama-chat'];
        const matched = preferredModels.filter(m => availableModels.includes(m));
        console.log(`-> [OK] Found ${matched.length} preferred models: ${matched.join(', ')}`);
        
        console.log(`-> Testing Genesis ping via REST (Model: qwen-chat)...`);
        const queryRes = await fetch(`${GATEWAY_URL}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'qwen-chat',
                messages: [{ role: 'user', content: 'You are the intelligence of nForge. Reply only with: Synthesis acknowledged.' }],
                temperature: 0.1,
                max_tokens: 10
            })
        });
        
        if (!queryRes.ok) throw new Error(`Query failed: HTTP ${queryRes.status}`);
        const queryData = await queryRes.json();
        console.log(`-> [GATEWAY RESPONSE]: "${queryData.choices[0].message.content}"`);
        
        console.log("-> [SUCCESS] The Brain is online and responding.\n");
        return { status: 'online', models: availableModels };
        
    } catch (err) {
        console.error(`\n[FATAL] Cannot connect to LLM Gateway: ${err.message}`);
        console.error("-> The Swarm is deaf. Fix the environment before proceeding.");
        process.exit(1);
    }
}

// ----------------------------------------------------------------------------
// PHASE 2: THE INCREMENTAL CRUCIBLE (ASSEMBLY)
// ----------------------------------------------------------------------------
async function assembleHost(contracts) {
    console.log("--- PHASE 2: THE INCREMENTAL CRUCIBLE ---");
    
    // Helper to safely cp directories
    const copyDir = (src, dest) => fs.cpSync(src, dest, { recursive: true, force: true });
    
    // 2.1 THE BODY
    console.log("\n[2.1] Assembling the Shell (electron_blank)...");
    const shellBase = contracts.electron_blank.path;
    copyDir(path.join(shellBase, 'app'), path.join(hostDir, 'app'));
    fs.copyFileSync(path.join(shellBase, 'package.json'), path.join(hostDir, 'package.json'));
    // Attempt config if exists
    if (fs.existsSync(path.join(shellBase, 'forge.config.js'))) {
        fs.copyFileSync(path.join(shellBase, 'forge.config.js'), path.join(hostDir, 'forge.config.js'));
    }
    
    // Purify app.js: The original electron_blank has an external helper dependency we must strip.
    // The Bible demands "full Node.js access in the renderer via nodeIntegration: true".
    const appJsPath = path.join(hostDir, 'app', 'js', 'app.js');
    const pureAppJs = `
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
`;
    fs.writeFileSync(appJsPath, pureAppJs);
    
    console.log("-> [OK] Shell skeleton copied and purified.");
    
    // 2.2 THE BRAIN (Phase A - External WebSocket)
    console.log("\n[2.2] Wiring the Brain (LLM-Gateway-Chat SDK)...");
    const sdkSrc = path.join(contracts['LLM-Gateway-Chat'].path, 'chat');
    const sdkDest = path.join(hostDir, 'app', 'chat-sdk');
    copyDir(sdkSrc, sdkDest);
    console.log("-> [OK] Gateway Client SDK wired.");
    
    // 2.3 THE MEMORY
    console.log("\n[2.3] Injecting Memory (nGDB)...");
    // Placeholder to inject nGDB module or SDK when structure is finalized
    console.log("-> [~] (Placeholder) nGDB embedded.");
    
    // 2.4 THE VISION
    console.log("\n[2.4] Mounting Vision (nIndexer)...");
    // Placeholder 
    console.log("-> [~] (Placeholder) nIndexer embedded.");
    
    // 2.5 THE FACE
    console.log("\n[2.5] Attaching the Face (nui_wc2)...");
    const nuiSrc = path.join(contracts['nui_wc2'].path, 'NUI');
    const nuiDest = path.join(hostDir, 'app', 'NUI');
    copyDir(nuiSrc, nuiDest);
    console.log("-> [OK] nui_wc2 mounted.");
    
    console.log("\n-> [SUCCESS] Phase 2 physical assembly complete.\n");
}

async function installDependencies() {
    console.log("--- PHASE 2.7: DEPENDENCIES ---");
    console.log("-> Installing npm dependencies in ./host...");
    return new Promise((resolve, reject) => {
        const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const npm = spawn(npmCmd, ['install'], { cwd: hostDir, stdio: 'inherit', shell: true });
        npm.on('close', (code) => {
            if (code !== 0) {
                reject(new Error(`[FATAL] npm install failed with code ${code}`));
            } else {
                console.log("\n-> [OK] Dependencies installed.\n");
                resolve();
            }
        });
    });
}

// ----------------------------------------------------------------------------
// PHASE 3: THE METAMORPHOSIS (HANDOFF)
// ----------------------------------------------------------------------------
function persistState(contracts, gatewayHealth) {
    console.log("--- PERSISTING GENESIS STATE ---");
    
    let commit = 'unknown';
    try { commit = execSync('git rev-parse HEAD', { encoding: 'utf-8' }).trim(); } catch(e){}
    
    const state = {
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        primitives: Object.fromEntries(
            Object.entries(contracts).map(([name, c]) => [name, { verified: true }])
        ),
        gateway: {
            url: GATEWAY_URL,
            phase: 'A (External REST/WS)',
            availableModels: gatewayHealth?.models || []
        },
        genesisCommit: commit
    };
    
    fs.writeFileSync(
        path.join(hostDir, 'genesis.state.json'),
        JSON.stringify(state, null, 2)
    );
    console.log("-> [OK] State persisted to ./host/genesis.state.json");
    console.log("-> The Host inherits memory.\n");
}

function igniteHost() {
    console.log("--- PHASE 3: THE METAMORPHOSIS ---");
    console.log("Genesis Protocol complete.");
    console.log("Spawning nForge...\n");
    console.log("(Genesis Seed will terminate in 3 seconds. Watch the Matrix load.)\n");
    
    setTimeout(() => {
        const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
        const nForge = spawn(npmCmd, ['start'], {
            cwd: hostDir,
            detached: true,
            stdio: 'ignore',
            shell: true
        });
        
        nForge.unref();
        
        console.log(`-> nForge is alive. PID: ${nForge.pid}`);
        console.log("-> Farewell, Seed.");
        process.exit(0);
    }, 3000);
}

// ----------------------------------------------------------------------------
// BOOTSTRAP ORCHESTRATOR
// ----------------------------------------------------------------------------
async function bootstrap() {
    try {
        initSeed();
        
        const contracts = runSurvey();
        const brainHealth = await testBrainConnection();
        
        await assembleHost(contracts);
        await installDependencies();
        
        persistState(contracts, brainHealth);
        igniteHost();
        
    } catch (err) {
        console.error("\n[FATAL] Genesis Aborted.");
        console.error(err.message);
        process.exit(1);
    }
}

bootstrap();
