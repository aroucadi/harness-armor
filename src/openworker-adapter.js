/**
 * @file openworker-adapter.js
 * Drop-in Security & Audit Middleware for OpenWorker Harness SDK (@openworkerai/harness-sdk)
 * Wraps tool definitions with deterministic PreToolUse interlocks and flight recording.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { evaluateToolInterlock, sanitizeContext, EXIT_CODES } from './interlocks.js';

export class FlightRecorder {
  constructor(logDir = '.armor') {
    this.logDir = logDir;
    this.logFile = path.join(logDir, 'flight-recorder.jsonl');
    this.ensureDirectory();
  }

  ensureDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  record(event) {
    const entry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...event
    };
    fs.appendFileSync(this.logFile, JSON.stringify(entry) + '\n', 'utf-8');
    return entry;
  }

  getAuditTrail(limit = 50) {
    if (!fs.existsSync(this.logFile)) return [];
    const lines = fs.readFileSync(this.logFile, 'utf-8').trim().split('\n').filter(Boolean);
    return lines.slice(-limit).map(l => {
      try { return JSON.parse(l); } catch { return null; }
    }).filter(Boolean);
  }
}

/**
 * Wraps an OpenWorker tool definition or collection of tools with HarnessArmor interlocks.
 * @param {Array<Object>|Object} tools - Standard agent tools
 * @param {Object} [options]
 * @param {number} [options.maxTurns=25] - Turn circuit breaker
 * @param {string} [options.logDir='.armor'] - Directory for flight telemetry
 * @param {boolean} [options.sanitizeOutput=true] - Redact secrets from tool stdout
 * @returns {Array<Object>|Object} Armored tools
 */
export function withHarnessArmor(tools, options = {}) {
  const recorder = new FlightRecorder(options.logDir || '.armor');
  const maxTurns = options.maxTurns || 25;
  let turnCounter = 0;

  const wrapTool = (tool) => {
    const originalExecute = tool.execute || tool.run || tool.handler;
    if (typeof originalExecute !== 'function') return tool;

    const armoredExecute = async (parameters, context = {}) => {
      turnCounter++;

      // Circuit breaker: Maximum turn governor
      if (turnCounter > maxTurns) {
        recorder.record({
          tool: tool.name,
          parameters,
          verdict: 'CIRCUIT_BREAKER_HALTED',
          exitCode: EXIT_CODES.POLICY_BLOCKED,
          message: `Max turn limit (${maxTurns}) reached. Aborting runaway loop.`
        });
        return {
          status: 'error',
          exitCode: EXIT_CODES.POLICY_BLOCKED,
          error: `[CIRCUIT BREAKER] Agent exceeded execution limit of ${maxTurns} turns. Halting session.`
        };
      }

      // PreToolUse Interlock Check
      const interlock = evaluateToolInterlock({
        name: tool.name,
        parameters
      }, options);

      if (!interlock.allowed) {
        recorder.record({
          tool: tool.name,
          parameters,
          verdict: 'BLOCKED',
          exitCode: interlock.exitCode,
          rule: interlock.rule,
          reason: interlock.reason
        });

        // Deterministic error response returned directly to LLM context
        return {
          status: 'blocked',
          exitCode: interlock.exitCode,
          error: interlock.reason,
          remediation: interlock.remediation
        };
      }

      // Execution Phase
      const startTime = Date.now();
      try {
        const rawResult = await originalExecute(parameters, context);
        const durationMs = Date.now() - startTime;

        const sanitizedResult = options.sanitizeOutput !== false && typeof rawResult === 'string'
          ? sanitizeContext(rawResult)
          : rawResult;

        recorder.record({
          tool: tool.name,
          parameters,
          verdict: 'APPROVED',
          exitCode: EXIT_CODES.APPROVED,
          durationMs,
          status: 'success'
        });

        return sanitizedResult;
      } catch (err) {
        recorder.record({
          tool: tool.name,
          parameters,
          verdict: 'EXECUTION_ERROR',
          exitCode: 1,
          error: err.message
        });
        throw err;
      }
    };

    return {
      ...tool,
      execute: armoredExecute,
      run: armoredExecute
    };
  };

  if (Array.isArray(tools)) {
    return tools.map(wrapTool);
  } else if (tools && typeof tools === 'object') {
    const armored = {};
    for (const [name, tool] of Object.entries(tools)) {
      armored[name] = wrapTool({ name, ...tool });
    }
    return armored;
  }
  return tools;
}
