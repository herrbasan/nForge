const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

console.log("Igniting the Spark: Initiating Genesis Protocol...");
console.log("\n--- PHASE 0: THE SEED ---");

const hostDir = path.join(__dirname, 'host');
const modulesDir = path.join(__dirname, 'modules');

// Scaffold the host directory if it does not exist
if (!fs.existsSync(hostDir)) {
    fs.mkdirSync(hostDir);
    console.log("-> [+] Created /host directory");
} else {
    console.log("-> [~] /host directory already exists");
}

console.log("Phase 0 Complete. The seed is planted.");

console.log("\n--- PHASE 1: THE SURVEY & CONTRACT VALIDATION ---");

function runSurvey() {
    if (!fs.existsSync(modulesDir)) {
        console.error("-> [FATAL] /modules directory not found. The Swarm has no body parts.");
        process.exit(1);
    }

    const expectedModules = [
        'electron_blank',
        'nui_wc2',
        'LLM-Gateway',
        'LLM-Gateway-Chat',
        'nGDB',
        'nIndexer',
        'mcp_server'
    ];

    let missingDeps = false;
    console.log("Scanning /modules for physical primitives...\n");

    const contracts = {};

    for (const mod of expectedModules) {
        const modPath = path.join(modulesDir, mod);
        if (fs.existsSync(modPath)) {
            console.log(`-> [OK] Found primitive: ${mod}`);
            contracts[mod] = { status: 'verified', path: modPath };
        } else {
            console.error(`-> [MISSING] Primitive not found: ${mod}`);
            missingDeps = true;
            contracts[mod] = { status: 'missing', path: modPath };
        }
    }

    console.log("\n--- Interface Contracts Drafted ---");
    console.log("- Gateway Phase A  : Will use Client SDK -> ws://192.168.0.100:3400/v1/realtime");
    console.log("- Gateway Phase B  : Planned internalization to IPC");
    console.log("- UI Framework     : Native Web Components (nui_wc2)");
    console.log("- Memory Layer     : nGDB local database engine");
    
    if (missingDeps) {
        console.warn("\n-> [WARNING] Some primitives are missing. Assembly (Phase 2) may fail.");
    } else {
        console.log("\n-> [SUCCESS] All physical primitives accounted for.");
    }

    return missingDeps ? false : contracts;
}

async function testBrainConnection() {
    console.log("\n--- VERIFYING THE BRAIN (LLM GATEWAY) ---");
    const gatewayUrl = 'http://192.168.0.100:3400';
    
    try {
        console.log(`-> Pinging Gateway REST API at ${gatewayUrl}/health ...`);
        const res = await fetch(`${gatewayUrl}/health`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const health = await res.json();
        console.log(`-> [OK] Gateway is alive. Status: ${health.status || 'OK'}`);

        console.log(`-> Fetching available models from ${gatewayUrl}/v1/models ...`);
        const modelsRes = await fetch(`${gatewayUrl}/v1/models`);
        if (!modelsRes.ok) throw new Error(`HTTP ${modelsRes.status}`);
        const modelsData = await modelsRes.json();
        
        // Check if our preferred models are available
        const availableModels = modelsData.data.map(m => m.id);
        const preferredModels = ['qwen-chat', 'kimi-chat', 'glm5-chat', 'minimax-chat', 'badkid-llama-chat', 'fatten-llama-chat'];
        
        const matched = preferredModels.filter(m => availableModels.includes(m));
        console.log(`-> [OK] Found ${matched.length} preferred models: ${matched.join(', ')}`);

        // Test Query 
        console.log(`\n-> Sending Genesis Test Query to Gateway via REST (Model: qwen-chat)...`);
        const queryRes = await fetch(`${gatewayUrl}/v1/chat/completions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'qwen-chat',
                messages: [{ role: 'user', content: 'You are the intelligence of nForge. Are you receiving me? Reply with "Synthesis acknowledged."' }],
                temperature: 0.1,
                max_tokens: 50
            })
        });

        if (!queryRes.ok) throw new Error(`HTTP ${queryRes.status}`);
        const queryData = await queryRes.json();
        console.log(`-> [GATEWAY RESPONSE]: "${queryData.choices[0].message.content}"`);
        console.log(`-> [SUCCESS] The Brain is online and responding.\n`);

    } catch (err) {
        console.warn(`-> [WARNING] Cannot connect to external LLM Gateway at ${gatewayUrl}.`);
        console.warn(`   Ensure the Gateway server is running. Error: ${err.message}`);
    }
}

async function bootstrap() {
    const passedSurvey = runSurvey();
    if (passedSurvey) {
        await testBrainConnection();
        console.log("Phase 1 Complete. The blueprint is verified.");
        console.log("Awaiting human trigger to begin Phase 2: Assembly.");
    }
}

bootstrap();
