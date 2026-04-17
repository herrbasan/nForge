# nForge

> A self-building AI software foundry.

nForge is an autonomous software foundry designed to compile, test, and evolve its own host application. The human provides the Matrix (the design documents) and the Seed (`genesis.js`); the Swarm does the rest.

## Quick Start

```bash
npm start   # Runs genesis.js
```

## Documentation

All design documents live in `docs/`:

- [`docs/nFORGE_BIBLE.md`](docs/nFORGE_BIBLE.md) — The philosophy, architectural primitives, and the original vision.
- [`docs/nForge_GENESIS.md`](docs/nForge_GENESIS.md) — The redesigned Genesis Protocol: how `genesis.js` uses Kimi Code CLI as the Orchestrator to bootstrap the standalone Electron host.
- [`docs/kimi_cli_documentation.md`](docs/kimi_cli_documentation.md) — Compact reference for the Kimi Code CLI programmatic API.

## Project Structure

```
.
├── genesis.js          # The Seed. Bootstraps the host.
├── package.json        # Seed manifest
├── docs/               # Design documentation
├── _Archive/           # Failed attempts, historical artifacts, and reference building blocks
└── README.md           # This file
```

## License

See individual submodules for their respective licenses.
