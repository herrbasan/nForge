const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const anvil = require('./forge/lib/anvil.js');
const { runKimi } = require('./forge/lib/kimi-runner.js');
const { snapshot, rollback, commitAndTag, getLastCompletedMilestone } = require('./forge/lib/git-snapshot.js');
const { createTempWorkspace, syncToHost, cleanup } = require('./forge/lib/temp-workspace.js');
const { verify } = require('./forge/lib/verifier.js');

const ROOT = __dirname;
const HOST = path.join(ROOT, 'host');
const ARCHIVE = path.join(ROOT, '_Archive');
const MODULES = path.join(ARCHIVE, 'modules');

// ============================================================================
// UTILITIES
// ============================================================================
function log(m) { console.log(`[GENESIS] ${m}`); }
function fatal(m) { console.error(`[FATAL] ${m}`); process.exit(1); }

// ============================================================================
// PHASE 0: PRECONDITIONS
// ============================================================================
function checkPrerequisites() {
  log('Checking prerequisites...');

  const major = parseInt(process.version.slice(1).split('.')[0], 10);
  if (major < 18) fatal(`Node.js >= 18 required. Found ${process.version}.`);

  try { execSync('git --version', { stdio: 'ignore' }); }
  catch (e) { fatal('Git is not installed or not in PATH.'); }

  try { execSync('git config user.name', { stdio: 'ignore' }); }
  catch (e) { fatal('Git user.name is not set.'); }
  try { execSync('git config user.email', { stdio: 'ignore' }); }
  catch (e) { fatal('Git user.email is not set.'); }

  if (!fs.existsSync(path.join(ROOT, '.git'))) {
    fatal('Not a Git repository. Run: git init');
  }

  try { execSync('kimi --version', { stdio: 'ignore' }); }
  catch (e) { fatal('Kimi CLI is not installed or not in PATH.'); }

  if (!fs.existsSync(HOST)) {
    fs.mkdirSync(HOST, { recursive: true });
  }

  log('Prerequisites OK.');
}

// ============================================================================
// PHASE 1: SURVEY
// ============================================================================
function buildPrimitivesManifest() {
  log('Building primitives manifest...');
  const manifest = {
    electron_blank: {
      source: 'local',
      path: path.join(MODULES, 'electron_blank'),
      note: 'Blank Electron project with nui_wc2 bundled',
      key_files: ['package.json', 'app/js/app.js'],
      api_signatures: ['npm start', 'npm run package', 'npm run dist']
    },
    nui_wc2: {
      source: 'local',
      path: path.join(MODULES, 'nui_wc2'),
      key_files: ['NUI/nui.js', 'NUI/css/nui-theme.css'],
      api_signatures: ['nui.register(name, class)', 'nui.theme.load(path)']
    },
    'LLM-Gateway-Chat': {
      source: 'local',
      path: path.join(MODULES, 'LLM-Gateway-Chat'),
      key_files: ['chat/js/client-sdk.js'],
      api_signatures: ['client.connect(url)', 'client.chat.create(model, messages)']
    },
    nGDB: {
      source: 'local',
      path: path.join(MODULES, 'nGDB'),
      key_files: ['package.json'],
      api_signatures: ['ndb.create(name)', 'ndb.insert(doc)', 'ndb.find(query)']
    },
    nIndexer: {
      source: 'local',
      path: path.join(MODULES, 'nIndexer'),
      key_files: ['package.json'],
      api_signatures: ['indexer.add(file)', 'indexer.search(query)']
    },
    mcp_server: {
      source: 'local',
      path: path.join(MODULES, 'mcp_server'),
      key_files: ['package.json']
    }
  };

  for (const [name, info] of Object.entries(manifest)) {
    if (!fs.existsSync(info.path)) {
      fatal(`Primitive missing: ${name} at ${info.path}`);
    }
  }

  log('Manifest built.');
  return manifest;
}

// ============================================================================
// MILESTONES
// ============================================================================
const MILESTONES = [
  { id: 'seed-check', type: 'builtin', fn: checkPrerequisites },
  { id: 'survey', type: 'builtin', fn: buildPrimitivesManifest },
  { id: 'forge-anvil', type: 'verify', verify_cmds: ['node forge/scripts/test-anvil-download.js'] },
  { id: 'forge-tongs', type: 'verify', verify_cmds: ['node forge/scripts/test-tongs-spawn.js'] },
  { id: 'forge-furnace', type: 'verify', verify_cmds: ['node forge/scripts/test-furnace-output.js'] },
  { id: 'forge-quench', type: 'verify', verify_cmds: ['node forge/scripts/test-quench-rollback.js'] },
  {
    id: 'body-install',
    type: 'kimi',
    prompt: (manifest) => `You are the nForge Genesis Coder.\nImplement milestone: body-install.\n\nTask: Copy the electron_blank primitive from ${manifest.electron_blank.path} into the workspace root (./), preserving the directory structure, and run 'npm install' to install dependencies.\n\nThe verification scripts will:\n1. Check that node_modules/.bin/electron exists.\n2. Spawn Electron to verify it boots.\n3. Check that the renderer process is alive.\n\nRules:\n- Copy ONLY the necessary files from the primitive path above.\n- Do not invent new code.\n- After writing files and running npm install, write a file named '.milestone-complete' in the workspace root.\n`,
    verify_cmds: [
      'node forge/scripts/test-electron-boots.js',
      'node forge/scripts/test-renderer-alive.js'
    ]
  },
  {
    id: 'bridge-ipc',
    type: 'kimi',
    prompt: () => `You are the nForge Genesis Coder.\nImplement milestone: bridge-ipc.\n\nTask: Add a '--test-ipc' CLI flag handler to the Electron main process. When the app is launched with '--test-ipc', it must perform a renderer-to-main-to-renderer ping-pong, write the string 'SUCCESS' to a file named 'ipc_result.txt' in the workspace root, and then exit cleanly.\n\nVerification:\n- test-ipc-handshake.js will spawn 'electron . --test-ipc', wait 5 seconds, kill the process, and assert that 'ipc_result.txt' contains 'SUCCESS'.\n- test-renderer-alive.js will also run.\n\nRules:\n- Modify only the files necessary for this milestone.\n- Write '.milestone-complete' when done.\n`,
    verify_cmds: [
      'node forge/scripts/test-ipc-handshake.js',
      'node forge/scripts/test-renderer-alive.js'
    ]
  },
  {
    id: 'brain-gateway',
    type: 'kimi',
    prompt: () => `You are the nForge Genesis Coder.\nImplement milestone: brain-gateway.\n\nTask: Integrate the LLM Gateway client SDK into the Electron app. Wire it so that the renderer can connect to the external Gateway at ws://192.168.0.100:3400. Add a health check that confirms the Gateway is reachable. The verification script will assert that the health endpoint returns HTTP 200.\n\nVerification:\n- test-gateway-ping.js checks Gateway health.\n- test-renderer-alive.js ensures Electron still boots.\n\nRules:\n- Write '.milestone-complete' when done.\n`,
    verify_cmds: [
      'node forge/scripts/test-gateway-ping.js',
      'node forge/scripts/test-renderer-alive.js'
    ]
  },
  {
    id: 'memory-vision',
    type: 'kimi',
    prompt: (manifest) => `You are the nForge Genesis Coder.\nImplement milestone: memory-vision.\n\nTask: Integrate nGDB and nIndexer into the Electron main process. Expose CRUD operations for nGDB and indexing/search operations for nIndexer over IPC. Add '--test-ngdb' and '--test-indexer' CLI flags that perform a quick round-trip for each service, write 'SUCCESS' to 'ngdb_result.txt' and 'indexer_result.txt' respectively, and exit cleanly.\n\nPrimitives:\n- nGDB: ${manifest.nGDB.path}\n- nIndexer: ${manifest.nIndexer.path}\n\nVerification:\n- test-ngdb-crud.js spawns 'electron . --test-ngdb' and checks 'ngdb_result.txt'.\n- test-indexer-dummy.js spawns 'electron . --test-indexer' and checks 'indexer_result.txt'.\n- test-renderer-alive.js ensures Electron still boots.\n\nRules:\n- Do not break the existing IPC bridge.\n- Write '.milestone-complete' when done.\n`,
    verify_cmds: [
      'node forge/scripts/test-ngdb-crud.js',
      'node forge/scripts/test-indexer-dummy.js',
      'node forge/scripts/test-renderer-alive.js'
    ]
  },
  {
    id: 'face-nui',
    type: 'kimi',
    prompt: (manifest) => `You are the nForge Genesis Coder.\nImplement milestone: face-nui.\n\nTask: Mount the nui_wc2 UI framework in the Electron renderer. Wire at least one custom element (e.g., a button or icon) and ensure it renders. Add a '--test-nui' CLI flag that verifies the custom element registration, writes 'SUCCESS' to 'nui_result.txt', and exits cleanly.\n\nPrimitive:\n- nui_wc2: ${manifest.nui_wc2.path}\n\nVerification:\n- test-nui-render.js spawns 'electron . --test-nui' and checks 'nui_result.txt'.\n- test-renderer-alive.js ensures Electron still boots.\n\nRules:\n- Write '.milestone-complete' when done.\n`,
    verify_cmds: [
      'node forge/scripts/test-nui-render.js',
      'node forge/scripts/test-renderer-alive.js'
    ]
  }
];

function isMilestoneComplete(id) {
  const last = getLastCompletedMilestone();
  if (!last) return false;
  const order = MILESTONES.map(m => m.id);
  const lastIdx = order.indexOf(last);
  const currentIdx = order.indexOf(id);
  return currentIdx !== -1 && currentIdx <= lastIdx;
}

// ============================================================================
// MAIN LOOP
// ============================================================================
async function main() {
  const isDryRun = process.argv.includes('--dry-run');

  for (const ms of MILESTONES) {
    if (isMilestoneComplete(ms.id)) {
      log(`Skipping ${ms.id} (already complete)`);
      continue;
    }

    log(`\n=== Milestone: ${ms.id} ===`);

    if (isDryRun) {
      log('DRY RUN — would execute:');
      if (ms.type === 'builtin') log(`  - Builtin: ${ms.fn.name}`);
      if (ms.type === 'kimi') log('  - Kimi generation in temp workspace');
      if (ms.verify_cmds) log(`  - Verify: ${ms.verify_cmds.join(', ')}`);
      if (ms.type === 'kimi') {
        const manifest = buildPrimitivesManifest();
        const promptText = typeof ms.prompt === 'function' ? ms.prompt(manifest) : ms.prompt;
        log('\n--- PROMPT ---\n' + promptText + '\n--------------');
      }
      continue;
    }

    // Builtin milestones
    if (ms.type === 'builtin') {
      ms.fn();
      snapshot(`pre-${ms.id}`);
      commitAndTag(`milestone-${ms.id}`);
      continue;
    }

    // Verify-only milestones (Phase 2)
    if (ms.type === 'verify') {
      const preCommit = snapshot(`pre-${ms.id}`);
      const passed = await verify(ms.verify_cmds, ROOT, { env: { ...process.env, NFORGE_TARGET_DIR: HOST } });
      if (!passed) {
        rollback(preCommit);
        fatal(`Verification failed for ${ms.id}. Rollback complete. Halt.`);
      }
      commitAndTag(`milestone-${ms.id}`);
      log(`Milestone ${ms.id} complete.`);
      continue;
    }

    // Kimi milestones (Phase 3)
    if (ms.type === 'kimi') {
      const preCommit = snapshot(`pre-${ms.id}`);
      const tempDir = createTempWorkspace(HOST);

      try {
        const manifest = buildPrimitivesManifest();
        const promptText = typeof ms.prompt === 'function' ? ms.prompt(manifest) : ms.prompt;

        let kimiResult;
        try {
          kimiResult = await Promise.race([
            runKimi(promptText, tempDir),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Kimi timed out')), 10 * 60 * 1000))
          ]);
        } catch (err) {
          cleanup(tempDir);
          rollback(preCommit);
          fatal(`Kimi error in ${ms.id}: ${err.message}. Rollback complete. Halt.`);
        }

        if (!fs.existsSync(path.join(tempDir, '.milestone-complete'))) {
          cleanup(tempDir);
          rollback(preCommit);
          fatal(`Kimi exited but marker not found for ${ms.id}. Rollback complete. Halt.`);
        }

        const passed = await verify(ms.verify_cmds, ROOT, { env: { ...process.env, NFORGE_TARGET_DIR: tempDir } });
        if (!passed) {
          cleanup(tempDir);
          rollback(preCommit);
          fatal(`Verification failed for ${ms.id}. Rollback complete. Halt.`);
        }

        syncToHost(tempDir, HOST);
        commitAndTag(`milestone-${ms.id}`);
        log(`Milestone ${ms.id} complete.`);
      } finally {
        cleanup(tempDir);
      }
    }
  }

  log('\nGenesis complete. Forge operational.');
}

main().catch(e => fatal(e.message));
