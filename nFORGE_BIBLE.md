# nForge: The Bible

This document is the absolute source of truth for the nForge project. It details the philosophy, the architectural primitives, the swarm dynamics, and the exact steps to bootstrap the system. 

> *Everything else is ephemeral. Anything outdated belongs in `_Archive`.*

## Prologue: The Logical Progression (How We Arrived Here)
The inception of nForge stems from a single, critical realization: **A text editor is no place for an autonomous swarm.** 
Initially conceived as a VS Code extension, the project hit a philosophical and technical wall. VS Code is optimized for *humans* reading and typing text. Sandbox restrictions, webview iframes, and extension host lifecycles are actively hostile to a self-modifying, multi-agent system. To build a true foundry, we had to leave the jewelry store.

We pivoted to a standalone architecture forged entirely from our existing, zero-dependency local repositories (`electron_blank`, `nui_wc2`, `nDB`, etc.). However, manually assembling this host would betray our core thesis. If we truly believe the biological limits of the human brain are obsolete, and that generated code is merely an ephemeral compilation artifact, then **the Swarm must build its own body.** 

Thus, the *Genesis Protocol* was born�a von Neumann machine for software, where the human only provides the Matrix (this document) and the Seed (`genesis.js`), allowing the Swarm to autonomously compile, test, and link its own permanent physical host.

---

## Book I: The Philosophy

### 1. The Deterministic Mind
Software development is exponentially slower today despite more manpower because we spend most of our time managing human coordination and cognitive ceilings. Almost every major software engineering paradigm (SOLID, DRY, Clean Code) is not a fundamental law of computer science, but a coping mechanism for human biological working memory limits.

An AI Swarm equipped with massive context windows does not suffer from these limits. It can hold an entire system state in its head simultaneously. Therefore, the Swarm does not need code structured for human digestion. It writes raw, deterministic, machine-optimized execution paths.
*   **Code is the Primary Truth:** Explanations and documentation drift. Code executes. Make the code self-explanatory.
*   **Fail Fast, Always:** No defensive programming. No silent fallbacks, no swallowed exceptions, no mock data just to keep the UI from crashing. When state is invalid, the system halts. We design failures away by preventing invalid states, not by patching over them.
*   **Functional Purity & Explicit Dependencies:** Isolate impurity (I/O, state, randomness) at the boundaries. Keep the core pure. Pass dependencies explicitly instead of relying on hidden globals or registries.
*   **Immutability by Default:** Mutation creates temporal dependencies. We start immutable, changing to mutation only when measurement (not intuition) proves a performance bottleneck.

### 2. Virtue-Driven Development (VDD)
Software teams fail when they pretend they aren't making trade-offs. You cannot have it fast, reliable, beautiful, flexible, and maintainable all at once. VDD forces us to choose our virtues and accept the costs.
*   **Our Goal:** To build an autonomous software foundry capable of self-modification and unbound complex graph-mapping.
*   **Our Sharp Virtues:** 
    *   *Correctness over speed-to-market.*
    *   *Platform-native performance over framework convenience.*
    *   *Radical Ephemerality over conventional maintainability* (We do not write code for junior developers to read; we write code for the Swarm to parse and rewrite).

---

## Book II: The Architecture (The Standalone Host)

The foundation relies exclusively on user-owned, zero-dependency, local repositories. We construct a standalone Electron application using pure IPC to bypass network fragility.

> **Proof of Work:** It must be noted that all of these primitive tools in the [herrbasan GitHub repository](https://github.com/herrbasan?tab=repositories) have *already* been built adhering strictly to these Deterministic Mind principles, and they were written entirely by LLMs.

### The Primitives (The Elements)
1. **The Shell (`electron_blank`):** Our Deterministic Mind-aligned Electron boilerplate. Vanilla JS everywhere, main process only bootstraps, full Node.js access in the renderer via `nodeIntegration: true`.
2. **The Face (`nui_wc2`):** Our native Web Components UI framework.
3. **The Intelligence (`LLM Gateway`):** Embedded directly into the host via an IPC event emitter, bypassing WebSocket overhead, port conflicts, and loopback restrictions.
4. **The Memory (`nDB` / `nVDB` / `nGDB`):** Embedded document and vector database engines for session history, prompt caches, and long-term architectural memory.
5. **The Vision (`nIndexer`):** A blazing-fast local workspace indexing engine embedded in the host to parse target projects.

### True Self-Modification (Autopoiesis)
Because the host is our own application with native filesystem access, the Swarm can generate patches for its own renderer UI, server logic, and main process. The Swarm evolves its own runtime. Failed patches are rolled back via git; successful patches become the new baseline.

---

## Book III: DOM-First & The Face

Modern web development frameworks (React, Vue, Angular) are built on untested assumptions�chiefly, the myth that the DOM is inherently slow and requires a Virtual DOM.
* **The Reality:** Virtual DOM diffing adds unnecessary CPU overhead and 2-3x memory bloat for the vast majority of applications. Modern browsers already batch DOM operations automatically.
* **The Swarm's Approach:** We use absolute zero frontend frameworks. We use raw vanilla JS and native Web Components (`nui_wc2`).
* **Element-Centric Logic:** Behavior is encapsulated within the DOM elements themselves. 
* **Event-Driven Communication:** Elements communicate exclusively through native standard DOM events.
* **Manual Explicit State Management:** Predictable, debuggable, and performant. Changes are explicit and traceable.

The AI Swarm easily manages the boilerplate of native APIs because it understands the full DOM graph perfectly.

---

## Book IV: The Swarm Dynamics

The system leverages multiple LLM endpoints but operates under a radical prompt philosophy: **LLMs are most creative when they are not restricted by heavy system prompts.**

### 1. The Orchestrator
The Orchestrator is the sole bearer of human intent. It holds the project goals and Deterministic Mind philosophy as a task description, not a rigid system prompt.
*   It creates, edits, and deletes files.
*   It crafts dynamic, context-specific prompts for the Experts.
*   It holds execution authority, deciding autonomously when a task is "done" and when to trigger a human Milestone Meeting.

### 2. The Expert Group
A pool of 2+ LLM endpoints operating without global system prompts. They iterate on tasks assigned by the Orchestrator, providing suggestions, critiquing each other, and diverging or collapsing onto a consensus.

### 3. The Deliberation Loop & Rollback Strategy
1. **Task Assignment ? Expert Deliberation ? Orchestrator Review**
2. **Recovery-First Philosophy:** If logic drifts or output is flawed, **Rollback is preferred over fixing.** Fixing introduces defensive patterns and band-aids. Discard the failure (via Git checkout), craft a new context, and try again from a clean slate.

---

## Book V: The Genesis Protocol

The process by which a bare-metal Node script (`genesis.js`) instantiates the full stand-alone Electron architecture. Executed by the Orchestrator.

### Phase 0: The Seed
We start in an empty directory with the bare minimum: `genesis.js` (The Spark), `package.json` (minimal deps), and `/docs` (This Bible/The Matrix).
The human runs: `node genesis.js`

### Phase 1: The Survey & Contract Validation
The Orchestrator crawls the physical directories for `electron_blank`, `nui_wc2`, `LLM Gateway`, `nGDB`, and `nIndexer`. It generates **Interface Contracts** detailing initialization sequences and IPC boundaries. The Human Architect approves the plan.

### Phase 2: The Incremental Crucible (Assembly)
The Orchestrator writes the permanent physical host application by chaining incremental, verifiable milestones in the `./host` directory:
1. **The Body:** Scaffold `electron_blank`. *Boot, verify Electron process life, kill.*
2. **The Brain:** Inject `LLM Gateway` via IPC. *Generate a test script, send ping, verify return, kill.*
3. **The Memory:** Inject `nDB`/`nVDB`. *Initialize, perform local CRUD, verify state, kill.*
4. **The Vision:** Inject `nIndexer`. *Setup dummy workspace, index, retrieve, verify, kill.*
5. **The Face:** Mount `nui_wc2`. *Load DOM, wire web components to IPC, verify render, kill.*

### Phase 3: The Metamorphosis
Once all isolated verification loops pass, the Swarm writes final validation scripts and runs `npm test`. If passed, `genesis.js` relinquishes command:
```javascript
const { spawn } = require('child_process');
const nForge = spawn('npm', ['start'], { cwd: './host' });
writeStateToNDB(currentState);
process.exit(0); // The Seed is exhausted.
```
A native desktop window opens. **nForge is alive.**
