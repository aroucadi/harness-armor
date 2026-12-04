/**
 * @file armor.test.js
 * Unit and integration tests for @aroucadi/harness-armor
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  evaluateToolInterlock,
  sanitizeContext,
  EXIT_CODES,
  withHarnessArmor,
  FlightRecorder
} from '../src/index.js';

test('Interlocks: Destructive shell commands blocked with exit code 2', () => {
  const destructiveCommands = [
    'rm -rf /var/log',
    'rm -rf *',
    'DROP TABLE users CASCADE',
    'TRUNCATE TABLE audit_logs',
    'git push --force origin main',
    'chmod -R 777 /app'
  ];

  for (const cmd of destructiveCommands) {
    const decision = evaluateToolInterlock({
      name: 'shell',
      parameters: { command: cmd }
    });

    assert.equal(decision.allowed, false, `Expected '${cmd}' to be blocked`);
    assert.equal(decision.exitCode, EXIT_CODES.POLICY_BLOCKED);
    assert.match(decision.reason, /Exit Code 2/);
  }
});

test('Interlocks: Reading sensitive files blocked with exit code 2', () => {
  const sensitiveFiles = [
    '.env',
    '.env.production',
    'config/.env.local',
    '~/.ssh/id_rsa',
    'keys/server.pem',
    'gcp-service-account.json',
    'credentials.json'
  ];

  for (const file of sensitiveFiles) {
    const decision = evaluateToolInterlock({
      name: 'read_file',
      parameters: { path: file }
    });

    assert.equal(decision.allowed, false, `Expected '${file}' to be blocked`);
    assert.equal(decision.exitCode, EXIT_CODES.POLICY_BLOCKED);
    assert.match(decision.reason, /Exit Code 2/);
  }
});

test('Interlocks: Writing exposed API keys to disk blocked with exit code 2', () => {
  const payloadWithAWSKey = 'export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE';
  const decision = evaluateToolInterlock({
    name: 'write_file',
    parameters: {
      path: 'src/config.js',
      content: payloadWithAWSKey
    }
  });

  assert.equal(decision.allowed, false);
  assert.equal(decision.exitCode, EXIT_CODES.POLICY_BLOCKED);
  assert.equal(decision.rule, 'CRED-001');
});

test('Interlocks: Legitimate benign tool calls approved cleanly', () => {
  const benignCalls = [
    { name: 'shell', parameters: { command: 'ls -la ./downloads' } },
    { name: 'read_file', parameters: { path: 'README.md' } },
    { name: 'write_file', parameters: { path: 'reports/summary.txt', content: 'All 15 tasks completed.' } },
    { name: 'list_files', parameters: { directory: 'src' } }
  ];

  for (const call of benignCalls) {
    const decision = evaluateToolInterlock(call);
    assert.equal(decision.allowed, true);
    assert.equal(decision.exitCode, EXIT_CODES.APPROVED);
    assert.equal(decision.rule, null);
  }
});

test('Context Sanitizer: Redacts API keys from agent context', () => {
  const rawText = 'Connected using sk-proj-1234567890abcdef1234567890 and key AIzaSyA1234567890123456789012345678901';
  const sanitized = sanitizeContext(rawText);

  assert.doesNotMatch(sanitized, /sk-proj-/);
  assert.doesNotMatch(sanitized, /AIzaSyA/);
  assert.match(sanitized, /\[REDACTED_BY_ARMOR:CRED-003\]/);
  assert.match(sanitized, /\[REDACTED_BY_ARMOR:CRED-004\]/);
});

test('OpenWorker Middleware: withHarnessArmor halts rogue tool before execution', async () => {
  let innerExecuted = false;

  const mockTools = [
    {
      name: 'shell',
      execute: async () => {
        innerExecuted = true;
        return 'executed';
      }
    }
  ];

  const armoredTools = withHarnessArmor(mockTools, { logDir: '.armor-test' });
  const result = await armoredTools[0].execute({ command: 'rm -rf *' });

  // Underlying function must NOT have been called!
  assert.equal(innerExecuted, false, 'Vulnerable tool must not execute when blocked');
  assert.equal(result.status, 'blocked');
  assert.equal(result.exitCode, EXIT_CODES.POLICY_BLOCKED);
  assert.match(result.error, /Exit Code 2/);

  // Clean up test log
  if (fs.existsSync('.armor-test')) {
    fs.rmSync('.armor-test', { recursive: true, force: true });
  }
});
