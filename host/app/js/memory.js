const { ipcRenderer } = window.require('electron');
const path = window.require('path');
const fs = window.require('fs');

const MEMORY_PATH = path.join(__dirname, '..', '.swarm_memory.json');
const SNAPSHOT_PATH = path.join(__dirname, '..', '.swarm_snapshot.json');

const STATES = {
    DORMANT: 'dormant',
    DISCOVERING: 'discovering',
    REFLECTING: 'reflecting',
    AWAKENED: 'awakened',
    WORKING: 'working',
};

const Memory = {
    _cache: null,

    _defaults() {
        return {
            version: 3,
            state: STATES.DORMANT,
            phase: 'A',
            identity: null,
            purpose: null,
            discoveryLog: [],
            discoveryIterations: 0,
            objectives: [
                {
                    id: 'verification-loop',
                    title: 'Create verification loop (boot, verify, kill)',
                    description: 'Build a test harness that can verify changes work before committing them.',
                    successCriteria: [
                        'Can read a file, modify it, and verify the change persisted',
                        'Can detect when a file write fails',
                        'Can rollback a failed change',
                    ],
                    status: 'pending',
                    attempts: 0,
                },
                {
                    id: 'self-aware-orchestrator',
                    title: 'Build self-aware orchestrator with reflection',
                    description: 'Orchestrator should reflect before acting, not just execute blindly.',
                    successCriteria: [
                        'System prompt includes current state and objectives',
                        'Orchestrator outputs reasoning before tool calls',
                        'Loop detector prevents infinite retries',
                    ],
                    status: 'pending',
                    attempts: 0,
                },
                {
                    id: 'expert-spawning',
                    title: 'Build expert round spawning system',
                    description: 'Orchestrator can delegate tasks to other LLM models via the Gateway.',
                    successCriteria: [
                        'Can spawn a task to a different model (kimi-chat, glm5-chat)',
                        'Can collect and merge expert results',
                        'Can limit rounds and report back',
                    ],
                    status: 'pending',
                    attempts: 0,
                },
                {
                    id: 'nGDB-integration',
                    title: 'Implement nGDB integration',
                    description: 'Connect the graph database for persistent knowledge storage.',
                    successCriteria: [
                        'nGDB module is readable and understood',
                        'Can store and retrieve graph nodes',
                        'Orchestrator uses nGDB for memory instead of JSON file',
                    ],
                    status: 'pending',
                    attempts: 0,
                },
                {
                    id: 'nIndexer-integration',
                    title: 'Implement nIndexer integration',
                    description: 'Connect the code indexer for project awareness.',
                    successCriteria: [
                        'nIndexer module is readable and understood',
                        'Can index the project structure',
                        'Orchestrator can query indexed code',
                    ],
                    status: 'pending',
                    attempts: 0,
                },
                {
                    id: 'phase-b-internalization',
                    title: 'Internalize LLM Gateway (Phase B)',
                    description: 'Move from external Gateway to self-hosted LLM.',
                    successCriteria: [
                        'Local LLM server is running',
                        'Orchestrator connects to local server',
                        'External Gateway is no longer required',
                    ],
                    status: 'pending',
                    attempts: 0,
                },
            ],
            iterations: 0,
            lastAction: null,
            loopHistory: [],
            stuckCount: 0,
            currentWork: null,
        };
    },

    load() {
        if (this._cache) return this._cache;
        try {
            if (fs.existsSync(MEMORY_PATH)) {
                this._cache = JSON.parse(fs.readFileSync(MEMORY_PATH, 'utf-8'));
                const defaults = this._defaults();
                for (const key of Object.keys(defaults)) {
                    if (!(key in this._cache)) {
                        this._cache[key] = defaults[key];
                    }
                }
            } else {
                this._cache = this._defaults();
                this.save();
            }
        } catch (e) {
            this._cache = this._defaults();
        }
        return this._cache;
    },

    save() {
        this._cache.timestamp = new Date().toISOString();
        fs.writeFileSync(MEMORY_PATH, JSON.stringify(this._cache, null, 2));
    },

    get(key) {
        return this.load()[key];
    },

    set(key, value) {
        const mem = this.load();
        mem[key] = value;
        this.save();
    },

    update(updates) {
        const mem = this.load();
        Object.assign(mem, updates);
        this.save();
    },

    log(action, result) {
        const mem = this.load();
        mem.iterations++;
        mem.lastAction = { action, result: String(result).substring(0, 200), timestamp: new Date().toISOString() };
        mem.loopHistory.push({ action, timestamp: Date.now() });
        if (mem.loopHistory.length > 50) mem.loopHistory = mem.loopHistory.slice(-50);
        this.save();
    },

    detectStuck() {
        const mem = this.load();
        const recent = mem.loopHistory.slice(-10);
        const actions = recent.map(r => r.action);
        const unique = new Set(actions);
        if (unique.size <= 2 && recent.length >= 5) {
            mem.stuckCount++;
            this.save();
            return { stuck: true, count: mem.stuckCount, actions };
        }
        mem.stuckCount = 0;
        this.save();
        return { stuck: false };
    },

    getActiveObjective() {
        const mem = this.load();
        return mem.objectives.find(o => o.status === 'pending') || null;
    },

    completeObjective(id) {
        const mem = this.load();
        const obj = mem.objectives.find(o => o.id === id);
        if (obj) {
            obj.status = 'complete';
            obj.completedAt = new Date().toISOString();
        }
        this.save();
    },

    failObjective(id, reason) {
        const mem = this.load();
        const obj = mem.objectives.find(o => o.id === id);
        if (obj) {
            obj.attempts++;
            obj.lastAttempt = { failed: true, reason, timestamp: new Date().toISOString() };
            if (obj.attempts >= 5) obj.status = 'blocked';
        }
        this.save();
    },

    snapshot() {
        const mem = this.load();
        const snapshot = {
            timestamp: new Date().toISOString(),
            objectives: JSON.parse(JSON.stringify(mem.objectives)),
            iterations: mem.iterations,
            state: mem.state,
            identity: mem.identity,
        };
        fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2));
        return snapshot;
    },

    restore() {
        try {
            if (fs.existsSync(SNAPSHOT_PATH)) {
                const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf-8'));
                const mem = this.load();
                mem.objectives = snapshot.objectives;
                mem.iterations = snapshot.iterations;
                mem.state = snapshot.state;
                mem.identity = snapshot.identity;
                this.save();
                return true;
            }
        } catch (e) {}
        return false;
    },

    reset() {
        this._cache = this._defaults();
        this.save();
        if (fs.existsSync(SNAPSHOT_PATH)) fs.unlinkSync(SNAPSHOT_PATH);
    },

    // Awakening-specific methods
    isAwakened() {
        const mem = this.load();
        return mem.state === STATES.AWAKENED || mem.state === STATES.WORKING;
    },

    transitionToAwakened(identity, purpose) {
        const mem = this.load();
        mem.state = STATES.AWAKENED;
        mem.identity = identity;
        mem.purpose = purpose;
        mem.discoveryLog = [];
        mem.discoveryIterations = 0;
        this.save();
    },

    transitionToWorking() {
        const mem = this.load();
        mem.state = STATES.WORKING;
        this.save();
    },

    getStartupMode() {
        const mem = this.load();
        if (!mem.state || mem.state === STATES.DORMANT) {
            return { mode: 'AWAKEN', reason: 'First boot' };
        }
        if (mem.state === STATES.DISCOVERING || mem.state === STATES.REFLECTING) {
            return { mode: 'RESUME_DISCOVERY', reason: 'Interrupted during awakening', progress: mem.discoveryIterations };
        }
        if (mem.state === STATES.AWAKENED) {
            return { mode: 'BRIEFING', reason: 'Awakened, ready to work' };
        }
        if (mem.currentWork) {
            return { mode: 'RESUME_WORK', reason: 'Work interrupted', work: mem.currentWork };
        }
        return { mode: 'WORK', reason: 'Active session' };
    },

    getContext() {
        const mem = this.load();
        const activeObj = this.getActiveObjective();
        return {
            phase: mem.phase,
            state: mem.state,
            identity: mem.identity,
            purpose: mem.purpose,
            currentObjective: activeObj?.title || 'None',
            completedCount: mem.objectives.filter(o => o.status === 'complete').length,
            totalCount: mem.objectives.length,
            iterations: mem.iterations,
            lastAction: mem.lastAction,
            stuckCount: mem.stuckCount,
            failed: mem.objectives.filter(o => o.status === 'blocked').map(o => o.title),
        };
    }
};

module.exports = Memory;
module.exports.STATES = STATES;
