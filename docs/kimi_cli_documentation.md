# Kimi Code CLI — Compact Reference

> Compiled from the official docs at https://moonshotai.github.io/kimi-cli/en/  
> Use the links below for deep dives on specific topics.

---

## 1. Installation & First Run

Kimi Code CLI is distributed as a Python tool via `uv`.

```bash
# Linux / macOS
curl -LsSf https://code.kimi.com/install.sh | bash

# Windows (PowerShell)
Invoke-RestMethod https://code.kimi.com/install.ps1 | Invoke-Expression

# If uv is already installed
uv tool install --python 3.13 kimi-cli
```

Verify: `kimi --version`  
Upgrade: `uv tool upgrade kimi-cli --no-cache`  
Uninstall: `uv tool uninstall kimi-cli`

First run in a project directory:
```bash
cd your-project
kimi
```

Configure API provider: `/login` (or pre-fill `~/.kimi/config.toml`).

---

## 2. Core Command (`kimi`)

```bash
kimi [OPTIONS] COMMAND [ARGS]
```

### Global Options (most relevant for automation)

| Option | Short | Description |
|--------|-------|-------------|
| `--version` | `-V` | Show version |
| `--verbose` | | Detailed runtime info |
| `--debug` | | Log debug info to `~/.kimi/logs/kimi.log` |
| `--agent NAME` | | Built-in agent: `default`, `okabe` |
| `--agent-file PATH` | | Custom agent YAML |
| `--config-file PATH` | | Config file (default `~/.kimi/config.toml`) |
| `--config JSON/TOML` | | Inline config string |
| `--model NAME` | `-m` | Override default model |
| `--work-dir PATH` | `-w` | Working directory |
| `--add-dir PATH` | | Add another directory to workspace scope (repeatable) |
| `--continue` | `-C` | Continue most recent session in cwd |
| `--session [ID]` | `-S` / `-r` | Resume session (interactive picker if no ID) |
| `--prompt TEXT` | `-p` | Pass prompt and exit (non-interactive) |
| `--command TEXT` | `-c` | Alias for `--prompt` |
| `--print` | | Print mode (non-interactive, implies `--yolo`) |
| `--quiet` | | Shortcut for `--print --output-format text --final-message-only` |
| `--yolo` | `-y` | Auto-approve all operations |
| `--plan` | | Start in read-only plan mode |
| `--thinking` / `--no-thinking` | | Enable/disable thinking mode |
| `--mcp-config-file PATH` | | Load MCP config (repeatable) |
| `--mcp-config JSON` | | Inline MCP config string (repeatable) |
| `--max-steps-per-turn N` | | Override loop control |
| `--max-retries-per-step N` | | Override loop control |
| `--max-ralph-iterations N` | | Loop the same prompt N times (`0` = off, `-1` = unlimited) |

### Subcommands

| Subcommand | Purpose |
|------------|---------|
| `kimi login` | OAuth / API key setup |
| `kimi logout` | Clear credentials |
| `kimi info` | Version & protocol info |
| `kimi acp` | ACP server mode (multi-session agent protocol) |
| `kimi mcp` | Manage MCP servers (`add`, `remove`, `list`, `test`, `auth`) |
| `kimi web` | Start local Web UI server (default port 5494) |
| `kimi term` | Launch Toad terminal UI |
| `kimi vis` | Launch Agent Tracing Visualizer (default port 5495) |
| `kimi export` | Export session data as ZIP |
| `kimi plugin` | Manage plugins (Beta) |

**Docs:**
- Main command: https://moonshotai.github.io/kimi-cli/en/reference/kimi-command.html
- Subcommands: https://moonshotai.github.io/kimi-cli/en/reference/

---

## 3. Print Mode (Programmatic API)

Print mode is the primary interface for scripting and automation.

```bash
# Basic text output
kimi --print -p "List all Python files"

# JSONL streaming I/O
kimi --print -p "Hello" --output-format stream-json

# Full quiet mode (only final assistant message as text)
kimi --quiet -p "Summarize the README"
```

### Output formats

- `text` (default) — plain text to stdout
- `stream-json` — JSONL (one JSON object per line). Each line is a message:
  - `{"role":"assistant","content":"..."}`
  - `{"role":"assistant","content":"...","tool_calls":[...]}`
  - `{"role":"tool","tool_call_id":"tc_1","content":"..."}`

### Input formats

- `text` (default)
- `stream-json` — read JSONL from stdin until EOF

### Exit codes

| Code | Meaning | When to retry |
|------|---------|---------------|
| `0` | Success | — |
| `1` | Permanent failure | No (config error, auth failure, quota exhausted) |
| `75` | Transient failure | Yes (429 rate limit, 5xx, timeout) |

**Docs:** https://moonshotai.github.io/kimi-cli/en/customization/print-mode.html

---

## 4. Configuration (`~/.kimi/config.toml`)

Supports TOML and JSON. Auto-created on first run.

### Key top-level keys

```toml
default_model = "kimi-for-coding"
default_thinking = false
default_yolo = false
default_plan_mode = false
default_editor = ""           # e.g. "code --wait"
theme = "dark"                # or "light"
show_thinking_stream = true
merge_all_available_skills = false
```

### `[providers.<name>]`

```toml
[providers.kimi-for-coding]
type = "kimi"
base_url = "https://api.kimi.com/coding/v1"
api_key = "sk-xxx"
```

### `[models.<name>]`

```toml
[models.kimi-for-coding]
provider = "kimi-for-coding"
model = "kimi-for-coding"
max_context_size = 262144
capabilities = ["thinking", "image_in"]
```

### `[loop_control]`

```toml
[loop_control]
max_steps_per_turn = 100
max_retries_per_step = 3
max_ralph_iterations = 0
reserved_context_size = 50000
compaction_trigger_ratio = 0.85
```

### `[background]`

```toml
[background]
max_running_tasks = 4
keep_alive_on_exit = false
agent_task_timeout_s = 900
```

### `[services]`

- `moonshot_search` — enables `SearchWeb`
- `moonshot_fetch` — enables `FetchURL`

### `[mcp.client]`

```toml
[mcp.client]
tool_call_timeout_ms = 60000
```

**Docs:** https://moonshotai.github.io/kimi-cli/en/configuration/config-files.html

---

## 5. MCP Integration

MCP servers extend the CLI with external tools.

### CLI management

```bash
# HTTP server
kimi mcp add --transport http context7 https://mcp.context7.com/mcp
kimi mcp add --transport http --auth oauth linear https://mcp.linear.app/mcp

# Stdio server
kimi mcp add --transport stdio chrome-devtools -- npx chrome-devtools-mcp@latest

kimi mcp list
kimi mcp test context7
kimi mcp auth linear      # OAuth flow
kimi mcp remove context7
```

### Config file (`~/.kimi/mcp.json`)

```json
{
  "mcpServers": {
    "context7": {
      "url": "https://mcp.context7.com/mcp",
      "headers": { "CONTEXT7_API_KEY": "..." }
    },
    "local": {
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest"],
      "env": { "SOME_VAR": "value" }
    }
  }
}
```

Runtime overrides:
```bash
kimi --mcp-config-file ./mcp.json
kimi --mcp-config '{"mcpServers":{...}}'
```

**Docs:** https://moonshotai.github.io/kimi-cli/en/customization/mcp.html

---

## 6. Agents & Subagents

### Built-in agents

- `default` — general software engineering agent
- `okabe` — experimental, adds `SendDMail`

Load custom agent:
```bash
kimi --agent-file ./my-agent.yaml
```

### Agent YAML structure

```yaml
version: 1
agent:
  name: my-agent
  extend: default               # or a relative path
  system_prompt_path: ./system.md
  system_prompt_args:
    MY_VAR: "custom value"
  tools:
    - "kimi_cli.tools.shell:Shell"
    - "kimi_cli.tools.file:ReadFile"
  exclude_tools:
    - "kimi_cli.tools.web:SearchWeb"
  subagents:
    coder:
      path: ./coder-sub.yaml
      description: "Handle coding tasks"
```

### Built-in subagent types (invoked via `Agent` tool)

| Type | Purpose | Tools |
|------|---------|-------|
| `coder` | General coding | `Shell`, `ReadFile`, `Glob`, `Grep`, `WriteFile`, `StrReplaceFile`, `SearchWeb`, `FetchURL` |
| `explore` | Read-only exploration | Same as coder but **no write tools** |
| `plan` | Architecture planning | `ReadFile`, `Glob`, `Grep`, `SearchWeb`, `FetchURL` — **no Shell, no write** |

Subagents cannot nest `Agent` (only the root agent can spawn subagents).

**Docs:** https://moonshotai.github.io/kimi-cli/en/customization/agents.html

---

## 7. Built-in Tools Reference

| Tool | Path | Key Parameters | Notes |
|------|------|----------------|-------|
| **Agent** | `kimi_cli.tools.agent:Agent` | `description`, `prompt`, `subagent_type`, `run_in_background`, `timeout` | Spawn subagent |
| **Shell** | `kimi_cli.tools.shell:Shell` | `command`, `timeout`, `run_in_background`, `description` | Requires approval |
| **ReadFile** | `kimi_cli.tools.file:ReadFile` | `path`, `line_offset`, `n_lines` | Max 1000 lines |
| **ReadMediaFile** | `kimi_cli.tools.file:ReadMediaFile` | `path` | Images/video, max 100MB |
| **WriteFile** | `kimi_cli.tools.file:WriteFile` | `path`, `content`, `mode` | Requires approval |
| **StrReplaceFile** | `kimi_cli.tools.file:StrReplaceFile` | `path`, `edit` | Requires approval |
| **Glob** | `kimi_cli.tools.file:Glob` | `pattern`, `directory`, `include_dirs` | Max 1000 matches |
| **Grep** | `kimi_cli.tools.file:Grep` | `pattern`, `path`, `output_mode`, `head_limit` | Regex search |
| **SearchWeb** | `kimi_cli.tools.web:SearchWeb` | `query`, `limit`, `include_content` | Needs search service |
| **FetchURL** | `kimi_cli.tools.web:FetchURL` | `url` | Needs fetch service or local HTTP |
| **SetTodoList** | `kimi_cli.tools.todo:SetTodoList` | `todos[]` | Persisted to session |
| **TaskList** | `kimi_cli.tools.background:TaskList` | `active_only`, `limit` | Background tasks |
| **TaskOutput** | `kimi_cli.tools.background:TaskOutput` | `task_id`, `block`, `timeout` | Background tasks |
| **TaskStop** | `kimi_cli.tools.background:TaskStop` | `task_id`, `reason` | Stop background task |
| **AskUserQuestion** | `kimi_cli.tools.ask_user:AskUserQuestion` | `questions[]` | Interactive choices |
| **EnterPlanMode** | `kimi_cli.tools.plan.enter:EnterPlanMode` | — | Request planning mode |
| **ExitPlanMode** | `kimi_cli.tools.plan:ExitPlanMode` | `options` | Submit plan for approval |
| **Think** | `kimi_cli.tools.think:Think` | `thought` | Record reasoning |
| **SendDMail** | `kimi_cli.tools.dmail:SendDMail` | `message`, `checkpoint_id` | Rollback message (okabe only) |

**Security boundaries:**
- Write/edit/Shell/MCP require user approval (skipped in `--yolo`)
- Sensitive files (`.env`, SSH keys, cloud creds) are blocked
- Absolute paths required outside workspace / `--add-dir` scopes

---

## 8. Key Slash Commands

| Command | Purpose |
|---------|---------|
| `/help` | Show help & shortcuts |
| `/login`, `/logout` | Auth management |
| `/model` | Switch model / thinking mode |
| `/yolo` | Toggle auto-approve |
| `/plan [on/off/view/clear]` | Plan mode control |
| `/new` | New session |
| `/sessions`, `/resume` | Session picker |
| `/title <text>` | Rename session |
| `/undo` | Rollback to a previous turn |
| `/fork` | Fork current session |
| `/export [path]` | Export to Markdown |
| `/import <file_or_session>` | Import context |
| `/clear`, `/compact` | Context management |
| `/task` | Background task browser |
| `/skill:<name>`, `/flow:<name>` | Load skill / execute flow |
| `/btw <question>` | Side question (no tools) |
| `/add-dir [path]` | Expand workspace |
| `/init` | Generate `AGENTS.md` |
| `/mcp` | Show connected MCP servers |

**Docs:** https://moonshotai.github.io/kimi-cli/en/reference/slash-commands.html

---

## 9. Programmatic Integration Patterns

### One-shot task with JSON output

```bash
kimi --print --output-format stream-json \
  -p "Refactor src/main.py to use async/await" \
| jq 'select(.role == "assistant" and .content) | .content'
```

### Resume a session for continuity

```bash
kimi --continue --print -p "Continue the refactor"
```

### Custom config + MCP for a specific project

```bash
kimi --config-file ./project-kimi.toml \
     --mcp-config-file ./project-mcp.json \
     --print -p "Index the codebase"
```

### Background subagent for long builds

The `Agent` tool with `run_in_background=true` can spawn a `coder` subagent that runs independently. Use `TaskList` / `TaskOutput` to poll status.

---

## 10. Further Reading

| Topic | URL |
|-------|-----|
| Getting Started | https://moonshotai.github.io/kimi-cli/en/guides/getting-started.html |
| Interaction & Input | https://moonshotai.github.io/kimi-cli/en/guides/interaction.html |
| Sessions & Context | https://moonshotai.github.io/kimi-cli/en/guides/sessions.html |
| Integrations | https://moonshotai.github.io/kimi-cli/en/guides/integrations.html |
| Config Files | https://moonshotai.github.io/kimi-cli/en/configuration/config-files.html |
| MCP | https://moonshotai.github.io/kimi-cli/en/customization/mcp.html |
| Agents & Subagents | https://moonshotai.github.io/kimi-cli/en/customization/agents.html |
| Print Mode | https://moonshotai.github.io/kimi-cli/en/customization/print-mode.html |
| Reference Index | https://moonshotai.github.io/kimi-cli/en/reference/ |
