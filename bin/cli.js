#!/usr/bin/env node
/**
 * @file cli.js
 * CLI runner for HarnessArmor & CustodyHarness
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const [,, command, ...args] = process.argv;

function printUsage() {
  console.log(`
HarnessArmor CLI — Deterministic PreToolUse Interlocks for Agent Harnesses

Usage:
  harness-armor audit [path]        Run deterministic interlock & security checks
  harness-armor check <command>     Evaluate tool interlock and halt unauthorized command (exit 2)
  harness-armor test                Run unit & integration test suite
  harness-armor custody [path]      Run CustodyHarness enterprise file/secret custodian
  harness-armor help                Show this help message

Options:
  --mode=local                      Run with sovereign local compute (default)
  --mode=cloud                      Offload batch processing to Google Cloud Run
`);
}

switch (command) {
  case 'audit': {
    const target = args[0] || '.';
    const script = path.join(ROOT_DIR, 'scripts', 'verify_armor.py');
    const pyCmd = process.platform === 'win32'
      ? (spawnSync('python', ['--version'], { shell: true }).status === 0 ? 'python' : 'py')
      : 'python3';
    const res = spawnSync(pyCmd, [script, target, '--format', 'table'], { stdio: 'inherit', shell: true });
    process.exit(res.status ?? 0);
    break;
  }
  case 'check':
  case 'interlock': {
    const rawCmd = args.join(' ') || 'rm -rf /';
    const { evaluateToolInterlock } = await import('../src/index.js');
    const decision = evaluateToolInterlock({
      name: 'shell',
      parameters: { command: rawCmd }
    });
    if (!decision.allowed) {
      console.error(`\x1b[31m[HARNESS-ARMOR INTERLOCK BLOCKED]\x1b[0m Exit Code ${decision.exitCode}`);
      console.error(`Reason: ${decision.reason}`);
      process.exit(decision.exitCode);
    }
    console.log(`\x1b[32m[HARNESS-ARMOR APPROVED]\x1b[0m Tool call permitted.`);
    process.exit(0);
    break;
  }
  case 'test': {
    const res = spawnSync('node', ['--test', 'tests/armor.test.js'], { cwd: ROOT_DIR, stdio: 'inherit', shell: true });
    process.exit(res.status ?? 0);
    break;
  }
  case 'custody': {
    const script = path.join(ROOT_DIR, 'examples', 'custody-harness', 'custody-harness.js');
    const res = spawnSync('node', [script, ...args], { cwd: ROOT_DIR, stdio: 'inherit', shell: true });
    process.exit(res.status ?? 0);
    break;
  }
  case 'help':
  case '--help':
  case '-h':
  default:
    printUsage();
    process.exit(command ? 1 : 0);
}
