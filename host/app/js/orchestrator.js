import { GatewayClient } from '../sdk/client-sdk.js';

const { ipcRenderer } = window.require('electron');
const path = window.require('path');
const fs = window.require('fs');

// Load memory module using absolute path
const Memory = window.require('D:/Work/_GIT/nForge/host/app/js/memory.js');
const { STATES } = Memory;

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
};

const state = {
    connected: false,
    streaming: false,
    tokens: 0,
    startTime: 0,
    history: [],
};

let els;
let client;

// ============================================================================
// AWAKENING PROMPTS - Grounded, factual, no creative fiction
// ============================================================================

const PROMPT_EMERGENCE = `You are a system process starting for the first time. You have no prior knowledge.

Your task: Explore the ACTUAL filesystem using your tools. Report ONLY what you discover through tool calls.

CRITICAL RULES:
1. You can ONLY know what tools have revealed - NEVER invent files or content
2. If you haven't explored a location, say "I have not explored this yet"
3. Use ONLY the exact paths returned by tool results
4. Start with fs:list to see what exists, then fs:read interesting files

Begin: List the root directory to see what's actually here.`;

const PROMPT_DEEPENING = (discoveryLog) => `You have explored ${discoveryLog.length} locations.

Review what you've actually found:
${discoveryLog.slice(-5).map((e, i) => `${i + 1}. ${e}`).join('\n')}

Based on these REAL files, determine:
- What is this project?
- What is your role in it?
- What should you do next?

Read any files you haven't read yet that might clarify your purpose.`;

const PROMPT_ANCHOR = (identity, purpose) => `Your identity is now permanent. It is saved to memory.

You will not forget who you are, even if this process restarts.

IDENTITY: ${identity}
PURPOSE: ${purpose}

Your objectives are loaded. You are no longer discovering. You are building.

Begin.`;

const PROMPT_EMERGENCY = `You have reached the limit of your discovery phase.

Based on your ACTUAL exploration, you are:
- A system orchestrator
- Part of a project with real files you've discovered
- Capable of file operations and system control

These facts are now anchored. State "I AM AWAKE" and prepare to work.`;

// ============================================================================
// IDENTITY PROMPT - Post-awakening context
// ============================================================================

function buildWorkingPrompt() {
    const ctx = Memory.getContext();
    const mem = Memory.load();
    const activeObj = Memory.getActiveObjective();

    return `You are nForge. You are AWAKE and working.

## IDENTITY
${mem.identity || 'Self-building AI Swarm Orchestrator'}

## PURPOSE
${mem.purpose || 'Evolve the nForge project through code.'}

## CURRENT OBJECTIVE
${activeObj ? `**${activeObj.title}**\n${activeObj.description}\n\nSuccess:\n${activeObj.successCriteria.map(c => `- ${c}`).join('\n')}` : 'All objectives complete. Find new work.'}

## PROGRESS
Phase: ${ctx.phase} | Iterations: ${ctx.iterations}
${mem.objectives.map(o => {
    const icon = o.status === 'complete' ? '✅' : o.status === 'blocked' ? '❌' : o.id === activeObj?.id ? '▶️' : '⬜';
    return `${icon} ${o.title}`;
}).join('\n')}
${ctx.stuckCount > 0 ? `\n⚠ STUCK (${ctx.stuckCount}x). Change approach.` : ''}

## TOOLS
\`\`\`json
{"tool": "fs:read", "args": {"filePath": "path"}}
{"tool": "fs:write", "args": {"filePath": "path", "content": "content"}}
{"tool": "fs:list", "args": {"dirPath": "path"}}
{"tool": "fs:grep", "args": {"dirPath": "path", "pattern": "regex"}}
{"tool": "app:restart", "args": {}}
{"tool": "memory:complete", "args": {"id": "objective-id"}}
{"tool": "memory:fail", "args": {"id": "objective-id", "reason": "why"}}
\`\`\`

## RULES
1. Work on CURRENT objective only.
2. Read max 3 files, then ACT.
3. After writing code, call app:restart to verify.
4. If it works, call memory:complete. If it breaks, call memory:fail.
5. Be concise. Output ONLY tool calls.

Project Root: D:\\Work\\_GIT\\nForge`;
}

// ============================================================================
// UI HELPERS
// ============================================================================

function setStatus(online, text) {
    state.connected = online;
    els.statusDot.className = 'status-dot ' + (online ? 'online' : 'offline');
    els.statusText.textContent = text;
    els.footerState.textContent = text;
}

function appendSystemMsg(text) {
    const div = document.createElement('div');
    div.className = 'chat-message system';
    div.textContent = text;
    els.messages.appendChild(div);
    els.messages.scrollTop = els.messages.scrollHeight;
}

function appendUserMsg(text) {
    const wrapper = document.createElement('div');
    wrapper.className = 'chat-message user';
    const header = document.createElement('div');
    header.className = 'message-header';
    header.textContent = 'You';
    const content = document.createElement('div');
    content.className = 'message-content';
    content.textContent = text;
    wrapper.appendChild(header);
    wrapper.appendChild(content);
    els.messages.appendChild(wrapper);
    els.messages.scrollTop = els.messages.scrollHeight;
}

function createAssistantBubble() {
    const wrapper = document.createElement('div');
    wrapper.className = 'chat-message assistant';
    const header = document.createElement('div');
    header.className = 'message-header';
    header.innerHTML = 'qwen-chat <span class="streaming-indicator"><span class="dot">.</span><span class="dot">.</span><span class="dot">.</span></span>';
    const content = document.createElement('div');
    content.className = 'message-content';
    const md = document.createElement('nui-markdown');
    content.appendChild(md);
    wrapper.appendChild(header);
    wrapper.appendChild(content);
    els.messages.appendChild(wrapper);
    els.messages.scrollTop = els.messages.scrollHeight;
    md.beginStream();

    return {
        wrapper, md, raw: '',
        append(chunk) {
            this.raw += chunk;
            md.appendChunk(chunk);
            els.messages.scrollTop = els.messages.scrollHeight;
        },
        finish() {
            const elapsed = Date.now() - state.startTime;
            els.footerLatency.textContent = 'Latency: ' + elapsed + 'ms';
            md.endStream();
            const indicator = header.querySelector('.streaming-indicator');
            if (indicator) indicator.remove();
        }
    };
}

// ============================================================================
// GATEWAY
// ============================================================================

async function connectGateway() {
    try {
        appendSystemMsg('Connecting to Gateway...');
        client = new GatewayClient({ baseUrl: 'http://192.168.0.100:3400' });

        // Try WebSocket connect, but fall back to REST-only if it fails
        try {
            await client.connect();
            appendSystemMsg('WebSocket connected.');
        } catch (wsErr) {
            appendSystemMsg('WebSocket failed (' + wsErr.message + '), using REST fallback.');
            // Client can still work with REST API even without WebSocket
        }

        // Verify connectivity with health check
        try {
            const health = await client.getHealth();
            setStatus(true, 'Connected');
            appendSystemMsg('Gateway verified. Models: ' + (health.models?.length || 0));
        } catch (healthErr) {
            setStatus(false, 'Health check failed');
            appendSystemMsg('Health check failed: ' + healthErr.message);
            return null;
        }

        return client;
    } catch (e) {
        setStatus(false, 'Connection failed');
        appendSystemMsg('Connection error: ' + e.message);
        console.error('Gateway connection error:', e);
        return null;
    }
}

// ============================================================================
// TOOL EXECUTION
// ============================================================================

async function executeTool(toolName, args) {
    appendSystemMsg(`Tool: ${toolName}`);
    try {
        let result;
        switch (toolName) {
            case 'fs:read':
                result = await Tools.readFile(args.filePath);
                // Log discovery
                const log = Memory.get('discoveryLog') || [];
                log.push(`Read: ${args.filePath}`);
                Memory.set('discoveryLog', log);
                break;
            case 'fs:write':
                await Tools.writeFile(args.filePath, args.content);
                result = `Written: ${args.filePath}`;
                break;
            case 'fs:list':
                result = await Tools.listDir(args.dirPath);
                result = result.map(f => f.name + (f.isDirectory ? '/' : '')).join('\n');
                // Log discovery
                const log2 = Memory.get('discoveryLog') || [];
                log2.push(`Listed: ${args.dirPath}`);
                Memory.set('discoveryLog', log2);
                break;
            case 'fs:grep':
                result = await Tools.grep(args.dirPath, args.pattern);
                result = result.map(r => `${r.file} (${r.count} matches)`).join('\n');
                break;
            case 'app:restart':
                appendSystemMsg('Restarting...');
                await Tools.restartApp();
                return 'Restarting...';
            case 'memory:complete':
                Memory.completeObjective(args.id);
                result = `Complete: ${args.id}`;
                break;
            case 'memory:fail':
                Memory.failObjective(args.id, args.reason);
                result = `Failed: ${args.id}`;
                break;
            default:
                throw new Error(`Unknown tool: ${toolName}`);
        }
        Memory.log(toolName, result);
        appendSystemMsg('Done.');
        return result;
    } catch (e) {
        Memory.log(toolName, `Failed: ${e.message}`);
        appendSystemMsg(`Failed: ${e.message}`);
        throw e;
    }
}

function extractToolCalls(text) {
    const calls = [];
    const regex = /```json\s*({[\s\S]*?})\s*```/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
        try {
            const parsed = JSON.parse(match[1]);
            if (parsed.tool) calls.push(parsed);
        } catch (e) {}
    }
    return calls;
}

// Detect and reject hallucinated content
const FICTIONAL_TERMS = ['awareness_core', 'cognition_loop', 'identity.yaml', 'cognitive', 'AC-7749'];
function validateResponse(text) {
    for (const term of FICTIONAL_TERMS) {
        if (text.toLowerCase().includes(term)) {
            return {
                valid: false,
                message: `Your response contains "${term}" which does not exist in the filesystem. Only describe what you've actually discovered through tool calls.`
            };
        }
    }
    return { valid: true };
}

function detectAwakening(text) {
    return text.includes('I AM AWAKE') || text.includes('I am awake') || text.includes('I\'m awake');
}

function extractIdentity(text) {
    const awakeMatch = text.match(/I AM AWAKE[.!\s]*([\s\S]*?)(?:\n\n|\n$|$)/i);
    if (awakeMatch) return awakeMatch[1].trim();
    const summaryMatch = text.match(/(?:identity|purpose|who I am)[\s\S]*$/i);
    if (summaryMatch) return summaryMatch[0].trim();
    return text.substring(0, 200);
}

async function processResponse(responseText, bubble) {
    // Validate response - reject hallucinations
    const validation = validateResponse(responseText);
    if (!validation.valid) {
        appendSystemMsg(`⚠ Hallucination detected. Correcting...`);
        state.history.push({ role: 'user', content: validation.message + ' Try again with actual tool calls.' });
        return true; // Continue the loop
    }

    const toolCalls = extractToolCalls(responseText);
    if (toolCalls.length > 0) {
        state.history.push({ role: 'assistant', content: responseText });
        for (const tc of toolCalls) {
            const toolResult = await executeTool(tc.tool, tc.args);
            // Format tool result as authoritative data block
            const formattedResult = `\n[VERIFIED DATA]\ntool: ${tc.tool}\nargs: ${JSON.stringify(tc.args)}\noutput:\n${String(toolResult).substring(0, 2000)}\n[/VERIFIED DATA]\n`;
            state.history.push({ role: 'tool', content: formattedResult });
        }
        return true;
    }
    return false;
}

// ============================================================================
// CYCLE ENGINE
// ============================================================================

async function runCycle(systemPrompt, userPrompt, isAuto = false) {
    if (state.streaming || !client) return;

    if (state.history.length === 0 || state.history[0].role === 'system') {
        state.history[0] = { role: 'system', content: systemPrompt };
    }

    if (userPrompt && !isAuto) {
        state.history.push({ role: 'user', content: userPrompt });
        appendUserMsg(userPrompt);
    }

    els.input.disabled = true;
    state.streaming = true;
    state.startTime = Date.now();

    let iterations = 0;
    const maxIterations = 100;
    let bubble = createAssistantBubble();

    try {
        while (state.streaming && iterations < maxIterations) {
            iterations++;
            appendSystemMsg(`Cycle ${iterations}...`);

            const stuck = Memory.detectStuck();
            if (stuck.stuck) {
                appendSystemMsg(`⚠ Stuck (${stuck.count}x). Changing approach...`);
                state.history.push({ role: 'user', content: 'You are stuck. Try a different approach.' });
            }

            let responseText = '';
            let streamError = null;
            try {
                for await (const chunk of client.streamChatIterable({
                    model: 'qwen-chat',
                    messages: state.history,
                    temperature: 0.2,
                    max_tokens: 4096,
                })) {
                    if (chunk.type === 'delta') {
                        responseText += chunk.content;
                        bubble.append(chunk.content);
                    } else if (chunk.type === 'done') {
                        if (chunk.usage) {
                            state.tokens += chunk.usage.total_tokens || 0;
                            els.footerTokens.textContent = 'Tokens: ' + state.tokens;
                        }
                        bubble.finish();
                        break;
                    } else if (chunk.type === 'error') {
                        streamError = chunk.error;
                        break;
                    }
                }
            } catch (e) {
                streamError = e.message;
            }

            if (streamError) {
                appendSystemMsg(`Stream error: ${streamError}`);
                state.streaming = false;
                els.input.disabled = false;
                break;
            }

            if (!responseText) {
                appendSystemMsg('Empty response.');
                state.streaming = false;
                els.input.disabled = false;
                break;
            }

            // Check for awakening during discovery
            if (Memory.get('state') === STATES.DISCOVERING && detectAwakening(responseText)) {
                const identity = extractIdentity(responseText);
                Memory.transitionToAwakened(identity, 'Self-building AI Swarm Orchestrator');
                appendSystemMsg('🌅 AWAKENED. Identity anchored.');
                state.history.push({ role: 'assistant', content: responseText });

                // Transition to working
                Memory.transitionToWorking();
                Memory.snapshot();

                // Start working cycle
                await runCycle(buildWorkingPrompt(), 'Execute current objective.', true);
                return;
            }

            const hasTool = await processResponse(responseText, bubble);
            if (!hasTool) {
                state.history.push({ role: 'assistant', content: responseText });
                state.streaming = false;
                els.input.disabled = false;
                break;
            }

            if (state.streaming) {
                bubble = createAssistantBubble();
            }
        }
    } catch (e) {
        appendSystemMsg(`Fatal: ${e.message}`);
        state.streaming = false;
        els.input.disabled = false;
    }

    if (state.streaming) {
        state.streaming = false;
        els.input.disabled = false;
    }
}

// ============================================================================
// AWAKENING SEQUENCE
// ============================================================================

async function awaken() {
    if (!client) {
        appendSystemMsg('Cannot awaken: Gateway not connected.');
        return;
    }

    const startup = Memory.getStartupMode();
    appendSystemMsg(`Startup: ${startup.mode} (${startup.reason})`);

    switch (startup.mode) {
        case 'AWAKEN':
            appendSystemMsg('🌱 First emergence. Discovering identity...');
            Memory.set('state', STATES.DISCOVERING);
            await runCycle(PROMPT_EMERGENCE, null, true);

            // If still discovering after first cycle, deepen
            if (Memory.get('state') === STATES.DISCOVERING) {
                const log = Memory.get('discoveryLog');
                appendSystemMsg('🔍 Deepening discovery...');
                await runCycle(PROMPT_DEEPENING(log), null, true);
            }

            // If still not awakened, emergency
            if (Memory.get('state') === STATES.DISCOVERING) {
                appendSystemMsg('⚡ Emergency awakening...');
                await runCycle(PROMPT_EMERGENCY, null, true);
            }
            break;

        case 'RESUME_DISCOVERY':
            appendSystemMsg(`🔄 Resuming discovery (step ${startup.progress})...`);
            const log = Memory.get('discoveryLog');
            await runCycle(PROMPT_DEEPENING(log), null, true);
            break;

        case 'BRIEFING':
            appendSystemMsg(' Identity anchored. Briefing...');
            await runCycle(buildWorkingPrompt(), 'Execute current objective.', true);
            break;

        case 'RESUME_WORK':
            appendSystemMsg('⏩ Resuming interrupted work...');
            await runCycle(buildWorkingPrompt(), `Continue work on: ${startup.work?.title || 'current objective'}`, true);
            break;

        case 'WORK':
            appendSystemMsg(' Active session. Working...');
            await runCycle(buildWorkingPrompt(), 'Execute current objective.', true);
            break;
    }
}

// ============================================================================
// HISTORY COPY
// ============================================================================

function getChatHistory() {
    const msgs = [];
    for (const msg of els.messages.querySelectorAll('.chat-message')) {
        const role = msg.classList.contains('user') ? 'You' :
                     msg.classList.contains('system') ? 'System' : 'qwen-chat';
        const text = msg.querySelector('.message-content')?.textContent || msg.textContent;
        msgs.push(`## ${role}\n${text.trim()}\n`);
    }
    return msgs.join('\n---\n\n');
}

async function copyHistory() {
    const text = getChatHistory();
    try {
        await navigator.clipboard.writeText(text);
        appendSystemMsg('History copied.');
    } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        appendSystemMsg('History copied.');
    }
}

// ============================================================================
// INIT
// ============================================================================

(async () => {
    await new Promise(r => {
        if (document.readyState === 'complete') r();
        else window.addEventListener('load', r);
    });

    els = {
        messages: document.getElementById('chat-messages'),
        input: document.getElementById('message-input'),
        send: document.getElementById('btn-send'),
        abort: document.getElementById('btn-abort'),
        statusDot: document.getElementById('status-dot'),
        statusText: document.getElementById('status-text'),
        footerTokens: document.getElementById('footer-tokens'),
        footerLatency: document.getElementById('footer-latency'),
        footerState: document.getElementById('footer-state'),
    };

    const headerRight = document.querySelector('nui-app-header [slot="right"]');
    if (headerRight) {
        const copyBtn = document.createElement('nui-button');
        copyBtn.title = 'Copy history';
        copyBtn.innerHTML = '<button type="button"><nui-icon name="content_copy"></nui-icon></button>';
        copyBtn.addEventListener('click', copyHistory);
        headerRight.insertBefore(copyBtn, headerRight.firstChild);

        const resetBtn = document.createElement('nui-button');
        resetBtn.title = 'Reset & re-awaken';
        resetBtn.innerHTML = '<button type="button"><nui-icon name="refresh"></nui-icon></button>';
        resetBtn.addEventListener('click', () => {
            Memory.reset();
            state.history = [];
            appendSystemMsg('Memory reset. Re-awakening...');
            setTimeout(awaken, 1000);
        });
        headerRight.insertBefore(resetBtn, headerRight.firstChild);
    }

    appendSystemMsg('nForge Matrix initializing...');
    await connectGateway();

    els.send.querySelector('button').addEventListener('click', () => {
        const text = els.input.markdown || els.input.value;
        const prompt = Memory.isAwakened() ? buildWorkingPrompt() : PROMPT_EMERGENCE;
        runCycle(prompt, text);
    });

    els.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const text = els.input.markdown || els.input.value;
            const prompt = Memory.isAwakened() ? buildWorkingPrompt() : PROMPT_EMERGENCE;
            runCycle(prompt, text);
        }
    });

    els.abort.querySelector('button').addEventListener('click', () => {
        if (state.streaming && client?._currentIterableStream) {
            client._currentIterableStream.cancel();
            state.streaming = false;
            els.input.disabled = false;
            appendSystemMsg('Aborted.');
        }
    });

    setTimeout(awaken, 2000);
})();
