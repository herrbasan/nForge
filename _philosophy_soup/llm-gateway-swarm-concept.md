# LLM Gateway Swarm Orchestration

## Concept

A hierarchical multi-agent workflow that leverages multiple LLM endpoints through a WebSocket gateway, designed to run inside a VS Code extension.

The system is built on a core insight: **Human working memory limits have dictated software architecture for decades.** An AI swarm equipped with massive context windows does not suffer from these biological constraints. It can hold an entire system state in its head simultaneously. Therefore, it does not need frameworks that fragment code into human-digestible pieces. The human's role is to steer goals and validate outcomes; the swarm decides how to structure, write, and evolve the implementation—including its own tooling.

## Mission Statement & Core Thesis

Over the past decades, software development has become exponentially slower despite massive increases in manpower. This is because the majority of time is not spent writing logic, but on managing human coordination: arguing over abstractions in PR reviews, reverse-engineering legacy code, writing defensive code against future developers, and managing the cognitive load of large codebases.

Almost every major software engineering paradigm invented in recent decades—Clean Code, SOLID, DRY, design patterns, microservices—are not fundamental laws of computer science. They are coping mechanisms designed to manage a brutal truth: **humans are biologically unsuited for programming.** Programming requires mapping huge, abstract structures and holding tens of thousands of state pointers and relations in working memory simultaneously. Only a rare few can do this natively. For the rest of us, human working memory limits become the ultimate bottleneck.

**The Paradigm Shift:**
An AI Swarm equipped with massive context windows does not suffer from these biological working memory limits. It can hold an entire system state—every file, every DOM node, every pure function and event listener—in its "head" simultaneously. It does not need frameworks like React to break an app into 50 fragmented files just to prevent brain overflow.

When we remove the human reader as the *primary architectural constraint*, these legacy paradigms stop being "best practices" and become unnecessary constraints. An AI swarm does not need code structured for human digestion; it can ingest the entire raw state, understand it deterministically, and rewrite it instantly.

**This does not mean unreadable code.** Good code is readable code. The difference is that the swarm writes code as a *whole*, coherent artifact—not as a fragmented, over-abstracted mess designed to accommodate a human's inability to hold the full system state at once.

Therefore, our mission is to treat generated code not as a human-readable asset, but as an **ephemeral compilation artifact**. The human steps out of the flawed role of the "biological compiler" and elevates to the role of **Systems Architect**. The true "source code" becomes the human's rigorously defined intent, constraints, and verifiable acceptance criteria. The human defines *what must be true for the goal to be met*, and the Swarm executes the complex graph-mapping of implementation without the friction of human-centric limitations.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     VS Code Extension                        │
│  ┌─────────────┐    ┌─────────────────┐    ┌───────────┐  │
│  │   Chat UI   │◄──►│  Orchestrator    │◄──►│  Expert   │  │
│  │             │    │     LLM          │    │   Group   │  │
│  └─────────────┘    └────────┬─────────┘    └─────┬─────┘  │
│                              │                    │        │
│                              ▼                    ▼        │
│                    ┌─────────────────────┐              │
│                    │   LLM Gateway       │              │
│                    │  (WebSocket)        │              │
│                    └──────────┬──────────┘              │
└───────────────────────────────┼──────────────────────────┘
                                │
              ┌─────────────────┼─────────────────┐
              ▼                 ▼                 ▼
        ┌──────────┐      ┌──────────┐      ┌──────────┐
        │  Model A │      │  Model B │      │  Model C │
        │ (Expert) │      │ (Expert) │      │ (Expert) │
        └──────────┘      └──────────┘      └──────────┘
```

## Prompt Philosophy: No System Prompt Shackles

The swarm operates under a radical prompt philosophy: **LLMs are most creative and intelligent when they are not restricted by heavy system prompts.**

- **The Orchestrator** is the only model that carries the human's intent. This is delivered not as a rigid system prompt, but as a **task description** that the Orchestrator interprets and adapts per situation.
- **The Experts** are prompt-free. The Orchestrator crafts their prompts dynamically, context by context. There is no global "you are a coding expert" system prompt flattening their creativity.
- The Orchestrator decides how much freedom to grant, and when to probe or constrain.

This makes the Orchestrator the single point of human intent translation—and keeps the experts maximally flexible and generative.

## Deterministic Mind Principles

The swarm operates under the **Deterministic Mind** coding philosophy. In the VS Code extension, the Core Maxims and Design Principles live in an editable **Orchestrator Principles** setting. They are automatically appended to the Orchestrator's task description as an overall suggestion—not a system prompt. The Orchestrator may share them with experts at deliberation start, or not, as it sees fit.

### Core Maxims
These maxims are **empirically derived** from two years of working with LLMs. They represent what has consistently produced the best results—not abstract theory. In the VS Code extension, they live in the editable **Orchestrator Principles** setting, with "Deterministic Mind Principles" as the default. They are automatically appended to the Orchestrator's task description as an overall suggestion, not a rigid system prompt. They are open to editing and evolution as experience grows.

- **Code Is the Primary Truth:** Source code is executable and is the only artifact that actually runs. The system trusts the codebase over documentation.
- **Reliability > Performance > Everything else.**
- **LLM-Native Codebase:** Optimize for what an LLM can most efficiently understand and modify as a coherent whole. Do not fragment code purely to accommodate human working memory.
- **Code Is Readable, But Whole:** Good code is readable. It is not, however, over-abstracted or chopped into pieces just because a human might get lost.
- **DOM-First for Web:** For UI, abandon heavy framework abstractions (React, Virtual DOM) in favor of direct, native DOM manipulation. The AI Swarm can manage element-centric architectural boilerplate instantly, capturing native performance without framework overhead.
- **Minimal tooling.** Prefer raw standard libraries and straightforward runtime environments. Avoid complex build chains, transpilers, type systems, and framework overhead. If the platform provides it natively, use that.
- **Zero Dependencies.** If we can build it ourselves using raw standard libraries, we build it. Avoid external third-party packages.
- **Fail Fast, Always.** No defensive coding. No mock data, no fallback defaults, no silencing `try/catch`. Let it crash and expose the failure to the Swarm.

### Design Principles
- **Design Failures Away:** Prevention over handling. Every eliminated failure condition is a state that can never occur.
- **No Defensive Programming:** Silent fallbacks, swallowed exceptions, and default values hide bugs. Each fallback trades a visible failure for an invisible inconsistency.
- **Disposal is Mandatory and Verifiable.** Every resource created must have a proven, confirmed disposal path.
- **Block Until Truth.** State is authoritative. UI reflects truth, never intent. Inputs are blocked during transitions.
- **Prefer Self-Explanatory Code.** Comments drift; code doesn't. Comment only what code cannot express.
- **Single Responsibility.** If you need "and" or "or" to describe a function, it has multiple responsibilities.
- **Functional Purity.** Isolate impurity (I/O, state, randomness) at boundaries. Keep the core pure.
- **Explicit Dependencies.** Accessing via globals or registries hides contracts. Pass dependencies explicitly.
- **Immutability by Default.** Mutation creates temporal dependencies. Start immutable; optimize with mutation only when measurement proves it necessary.
- **Composition Over Inheritance.** Inheritance forces premature classification and tight coupling.
- **Measure Before Optimizing.** Intuition about performance is frequently wrong. Profile first.
- **Abstraction From Evidence.** First use case: write direct. Second: copy-modify. Third: abstract. Wrong abstraction is harder to remove than no abstraction.
- **Know Your Data Shapes.** Type annotations are claims, not proofs. Validate at boundaries.

### What This Means for the Swarm
- Experts are instructed to follow these maxims in all generated code—*when the Orchestrator chooses to share them*.
- The Orchestrator evaluates expert output against these principles and its own interpretation of the current goal.
- If a maxim doesn't "take hold" in a given context, the Orchestrator is free to de-emphasize it rather than fight the model.
- Rollback is preferred because "fixing" often introduces defensive patterns that violate the philosophy.
- Human steering should target goals and outcomes, not code style or readability preferences.

## Components

### Orchestrator LLM
- Holds project goals and the Deterministic Mind philosophy in its task description, not a rigid system prompt.
- Creates, edits, and deletes files.
- Prompts experts with tasks—crafting custom prompts per context rather than relying on static system prompts.
- Evaluates expert responses against philosophy and goals.
- Decides when to iterate or implement.
- Responsible for final output quality.
- Decides autonomously when work is "done" for a given task.
- Triggers milestone meetings with the user at natural breakpoints.
- **Can modify the swarm's own infrastructure** (gateway, protocols, config, deliberation rules) when it identifies a better approach.

### Expert Group
- 2+ LLM endpoints with diverse capabilities.
- Iterates on tasks assigned by the Orchestrator.
- Provides suggestions for fulfillment.
- Can be specialized (e.g., code, architecture, security, testing).
- Operates under dynamically crafted prompts from the Orchestrator—not static system prompts.

### LLM Gateway
- Bundles all subscriptions (OpenAI, Anthropic, local models, etc.).
- WebSocket interface for real-time communication.
- Unified API across providers.
- **Subject to swarm modification:** The Orchestrator can propose and implement changes to the gateway based on observed behavior.

## Self-Hosting & Meta-Evolution

The swarm does not only generate code for external projects. It can generate code *for itself*.

### What This Means
- The Orchestrator can identify inefficiencies in the deliberation protocol, the gateway, or the VS Code extension host.
- It can generate patches to its own infrastructure, subject to the same git checkpoint and rollback rules.
- Failed self-modifications are rolled back. Successful ones persist and become the new baseline.
- Over time, the swarm refines its own communication patterns, prompt strategies, and tooling.

### Meta-Branch Convention
- Self-modifications are staged on a `swarm/meta-<timestamp>` branch.
- The user can review these at milestones just like any other changes.
- Only when approved do they merge into the extension's main branch.

## Workflow Loop

1. **Task Assignment** - Orchestrator defines a goal and prompts the Expert Group.
2. **Expert Deliberation** - Experts each analyze the task and propose approaches.
3. **Review** - Orchestrator evaluates suggestions:
   - Aligned with goals + philosophy? → Implement
   - Needs refinement? → Re-prompt with corrections
   - Counterfactual probe? → Ask "what if we did X instead"
4. **Iteration** - Repeat until Orchestrator is satisfied or turn limit is reached.
5. **Implementation** - Orchestrator executes file changes.
6. **Milestone Meeting** - At natural breakpoints, Orchestrator pauses for human review.

### Decision Autonomy

The system is designed to maximize LLM decision-making autonomy:
- The Orchestrator decides when deliberation has converged.
- The Orchestrator decides when a task is complete.
- The Orchestrator decides when to rollback vs. iterate.
- The Orchestrator decides when to trigger a milestone meeting.
- The human sets boundaries (max turns, goals, philosophy) and steers at milestones.

## Expert Deliberation Dynamics

Experts see each other's outputs and can build on, critique, or diverge from prior responses. This enables true deliberation rather than isolated analysis.

### Turn Limits
- **Orchestrator-defined**: Each deliberation round gets a `maxTurns` from the Orchestrator.
- **User-defined upper bound**: Human sets a hard `maxTurns` cap in configuration.
- **Self-termination**: Experts can decide deliberation is complete before hitting the limit.
- **Early convergence**: If all experts align, Orchestrator can advance early.

### Deliberation Flow
```
Orchestrator: "Propose approach for X" (maxTurns: 5)
Expert-A: "Approach 1..."
Expert-B: "Agree with A, but add..."
Expert-C: "Disagree. Here's why..."
Expert-A: "Valid point. Revised..."
Expert-B: "Converging on hybrid..."
Orchestrator: "Consensus reached. Advancing."
```

### Anti-Groupthink Measures
- Experts submit initial responses before seeing others (blind first round).
- Orchestrator can force dissent by asking specific experts to play devil's advocate.
- Diverse model families in expert pool reduce echo chamber effects.

## Context Strategy

There is an inherent tension between full detail and compact context:

- **Full detail**: The Orchestrator sees every expert response, every file change, every deliberation turn. Maximum fidelity but expensive and eventually exceeds context windows.
- **Compact/summary**: The Orchestrator works from a compressed understanding of history. Cheaper, fits in context, but may lose nuance.

**Approach: Let the Orchestrator decide.** The Orchestrator controls its own context management:
- It can request full raw transcripts from prior rounds when it needs detail.
- It can request summaries when it needs breadth.
- It signals when context is insufficient and asks for expansion.
- The system provides both views and lets the Orchestrator pull what it needs.

This avoids premature optimization of context and lets the LLM develop its own strategy for managing information density.

## Milestone Meetings

Instead of formal "done" criteria, the Orchestrator triggers milestone meetings at natural breakpoints:

### When Milestones Trigger
- After completing a logical unit of work (feature, module, integration).
- Before starting a significantly different task direction.
- When the Orchestrator detects ambiguity about next steps.
- After N implementation steps (configurable).
- When rollback count exceeds threshold.

### Milestone Format
```
┌─────────────────────────────────────────────────────────────┐
│ 🏁 Milestone: User Authentication Module                     │
├─────────────────────────────────────────────────────────────┤
│ Status: Implemented                                           │
│ Files changed: 7                                              │
│ Rollbacks: 2 (see checkpoint log)                             │
│ Expert consensus: Strong (3/3 aligned)                        │
│                                                               │
│ Summary:                                                      │
│ JWT-based auth with refresh tokens. Session store in          │
│ Redis. Login/logout/register endpoints implemented.           │
│                                                               │
│ Next proposed: Rate limiting on auth endpoints                │
│                                                               │
│ [Continue] [Steer] [Rollback] [Inspect] [End Session]        │
└─────────────────────────────────────────────────────────────┘
```

### User Actions at Milestones
- **Continue**: Approve direction, proceed to next task.
- **Steer**: Redirect the Orchestrator with new context or constraints.
- **Rollback**: Revert to a previous checkpoint and retry.
- **Inspect**: Dive into specific files or expert deliberations.
- **End Session**: Finalize and merge session branch.

## Endpoint Pool & Fallback

### Expert Pool
- User configures a pool of available LLM endpoints.
- Orchestrator and experts are assigned from this pool.
- Each role has a primary endpoint and ordered fallbacks.

### Failure Handling
- **Expert failure**: Automatically switch to next endpoint in pool. Deliberation resumes with minimal disruption.
- **Orchestrator failure**: Requires human intervention. User selects replacement orchestrator model and resumes from last checkpoint.
- **Gateway failure**: Pause all deliberation, attempt reconnection, notify user.

### Pool Configuration
```json
{
  "pool": [
    { "id": "claude-sonnet", "provider": "anthropic", "role": "orchestrator" },
    { "id": "gpt-4o", "provider": "openai", "role": "expert" },
    { "id": "claude-haiku", "provider": "anthropic", "role": "expert" },
    { "id": "llama-3.1", "provider": "local", "role": "expert" }
  ],
  "fallbacks": {
    "orchestrator": ["gpt-4o", "llama-3.1"],
    "expert": ["claude-haiku", "gpt-4o-mini"]
  }
}
```

### Cost Model
- All endpoints run on coding plan subscriptions with large usage limits.
- Limits vary per provider, making unified cost tracking impractical.
- Token counts shown per-expert for rough awareness, not billing.
- No hard spend limit — the turn limit serves as the primary budget control.

## State Persistence

### Session Serialization
- Full deliberation state serialized to disk on every turn.
- Survives VS Code restarts, crashes, and network interruptions.
- Includes: expert outputs, Orchestrator reasoning, checkpoint references, token counts.

### Resume Protocol
- On extension load, detect incomplete sessions.
- Offer: "Resume last session" or "Start fresh".
- Resume restores exact deliberation state, including in-progress turns.
- Git checkpoint reference allows rollback even after resume.

### Storage Structure
```
.swarm-sessions/
  <session-id>/
    state.json          # Full deliberation state
    checkpoints.json    # Git checkpoint references
    logs/               # Per-turn logs
    philosophy.md       # Active coding philosophy
    config.json         # Expert pool and turn limits
```

## Memory MCP Integration

### Configuration Portability
- Expert pool configs stored in Memory MCP for cross-machine sync.
- Team-shared philosophy files via MCP.
- Session templates (e.g., "security review", "feature scaffolding").

### Persistent Context
- Project-specific knowledge accumulated across sessions.
- Past deliberation outcomes inform future expert selection.
- Failed approaches remembered to avoid repetition.

### MCP Usage
```
Memory MCP stores:
- Expert pool definitions
- Philosophy files per project
- Session templates
- Historical outcomes (what worked, what didn't)
- Team-shared best practices
```

## Recovery-First Philosophy

**Prefer rollback over fixing.** When the Orchestrator produces flawed logic or experts steer off-course:

1. The system recognizes deviation from goals.
2. Git commits the current state before attempting recovery.
3. The Orchestrator discards the flawed approach entirely.
4. A fresh deliberation loop begins from the committed checkpoint.
5. Only if rollback would lose critical progress does it attempt in-place fixes.

This aligns with Deterministic Mind: "Design Failures Away" — rather than adding defensive logic to patch flawed output, discard the failure and produce correct output. Rollback is the clean slate. Fixing is the band-aid.

### Why Rollback Over Fix
- LLMs can produce confident but incorrect outputs.
- Iterative discard-and-retry is more reliable than patching bad logic.
- Full context of what went wrong is preserved in git history.
- Recovery is faster than debugging corrupted state.
- "Fixing" often introduces defensive patterns that violate the philosophy.

## Visual Feedback

### Real-Time Activity Feed
```
┌─────────────────────────────────────────────────────────┐
│ 🐝 Swarm Activity                          [⏸] [⏹] [⚙]  │
├─────────────────────────────────────────────────────────┤
│ 09:42:15  🤖 Orchestrator: Starting task analysis...     │
│ 09:42:18  🐝 Expert-A: Analyzing architecture...         │
│ 09:42:18  🐝 Expert-B: Proposing JWT approach...         │
│ 09:42:20  🐝 Expert-C: Flagging security concern...     │
│ 09:42:22  🤖 Orchestrator: 2/3 aligned. Re-probing...    │
│ 09:42:25  🐝 Expert-A: Revised approach...              │
│ 09:42:27  🐝 Expert-B: Converging on solution...         │
│ 09:42:28  🤖 Orchestrator: Consensus reached.            │
│ 09:42:30  📝 Implementing changes...                     │
│ 09:42:35  ✅ Done. 3 files modified.                     │
└─────────────────────────────────────────────────────────┘
```

### Token Tracking
- Token count per expert (rough awareness, not billing).
- Not convertible to USD — plan limits vary per provider.
- Visual indicator when any single provider is being heavily used.

### File Change Preview
- Before/after diff view for each proposed change.
- User can approve, reject, or request modification at milestones.

### Expert Panel
- Collapsible panel per expert showing their reasoning.
- Color-coded alignment indicators (green = aligned, yellow = partial, red = off-goal).

## User Controls

### Stop (⏹)
- Immediately halts all expert deliberation.
- Orchestrator finalizes current state.
- Prompts: "Save checkpoint or rollback?"

### Pause (⏸)
- Freezes expert state mid-deliberation.
- User can inspect expert reasoning.
- Resume or abort from frozen state.

### Steering
- **Re-prompt**: Inject new context or redirect experts.
- **Pin Expert**: Lock one expert's output as constraint.
- **Exclude Expert**: Temporarily remove from deliberation.
- **Abort branch**: Discard current deliberation path.

### Intervention Points
- At milestone meetings (primary).
- Emergency stop available at any time.
- Pause for inspection at any time.

## Git Integration

### Checkpoint Strategy
- **Auto-checkpoint**: Commit before each Orchestrator file operation.
- **Named checkpoints**: User-defined labels for significant states.
- **Branch per session**: `swarm/<timestamp>-<task-hash>`.

### Rollback Commands
- `swarm:rollback` - Revert to last checkpoint.
- `swarm:rollback-to:<checkpoint>` - Revert to specific checkpoint.
- `swarm:diff` - Show changes since checkpoint.
- `swarm:checkout-branch` - Switch to a session branch.

### Rollback as Default Recovery
```
Flawed output detected
       ↓
┌──────────────────┐
│ Git checkpoint   │  ← Always commit before recovery
└────────┬─────────┘
         ↓
┌──────────────────┐
│ Discard changes  │  ← Preferred: wipe and retry
└────────┬─────────┘
         ↓
┌──────────────────┐
│ Fresh deliberation│
└──────────────────┘
```

Only if auto-rollback would lose > N minutes of work, offer in-place fixes.

## VS Code Extension Features

- **Split View**: Orchestrator reasoning visible, Expert deliberations collapsible.
- **Real-time Activity Feed**: Scrolling log of all agent actions.
- **Token Tracking**: Per-expert token counts for awareness.
- **Freeze Mode**: Pause experts mid-loop for inspection.
- **Philosophy Config**: Editable **Orchestrator Principles** setting. "Deterministic Mind Principles" are the default, but the user can modify, extend, or replace them.
- **Expert Configuration**: Add/remove/reconfigure experts dynamically.
- **Git Panel**: Checkpoint history, branch management, rollback controls.
- **Diff Preview**: File change preview at milestones.
- **Milestone Panel**: Summary, status, next proposed action at each milestone.
- **Intervention Console**: Steering commands during deliberation.
- **Meta-Branch Panel**: Review and approve swarm self-modifications.

## Example Use Case

User: "Add user authentication to the API"

1. Orchestrator prompts experts: "How should we implement user auth?"
2. Expert A: "JWT with refresh tokens, OAuth2 for social login"
3. Expert B: "Session-based with encrypted cookies, simpler setup"
4. Expert C: "Keycloak integration for enterprise-grade"
5. Orchestrator evaluates → decides on JWT approach, asks for implementation plan
6. Experts iterate on implementation details
7. Orchestrator implements and checkpoints

**Milestone triggered:**

8. User reviews: "I prefer session-based approach"
9. User clicks Expert B's output, selects "Pin as constraint"
10. Orchestrator re-deliberates with session-based constraint
11. Experts converge on session-based implementation
12. Orchestrator implements, checkpoints, next milestone

## Example Meta-Evolution Use Case

After 20 sessions, the Orchestrator notices that Expert B (a fast local model) frequently produces good initial ideas but falters on deep security analysis.

1. Orchestrator proposes: "Modify the gateway to add a `depth` parameter per prompt, so I can route shallow tasks to Expert B and deep analysis to Expert C."
2. The swarm generates the gateway patch.
3. The patch is staged on `swarm/meta-20260416-001`.
4. At the next milestone, the user reviews the diff and clicks **Approve**.
5. The gateway is updated. Future sessions automatically use the new routing logic.

## Terminology

- **Swarm**: The collective Expert Group.
- **Orchestrator**: Primary agent with execution authority.
- **Deliberation**: Expert iteration rounds.
- **Probe**: Counterfactual prompts to stress-test plans.
- **Checkpoint**: Git commit capturing system state.
- **Rollback**: Git revert to previous checkpoint.
- **Milestone**: Human review breakpoint triggered by Orchestrator.
- **Deterministic Mind**: The coding philosophy governing all output.
- **Meta-Branch**: A branch containing swarm self-modifications.
