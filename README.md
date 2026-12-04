<div align="center">

# HARNESS-ARMOR

<h3>Deterministic PreToolUse Interlocks & Secret Custody for AI Agent Harnesses</h3>

<p>Stop rogue tool calls, credential leaks, and runaway loops before code or shell commands execute.</p>

[![OpenWorker Compatible](https://img.shields.io/badge/Harness-OpenWorker%20SDK-orange.svg)](https://github.com/andrewyng/openworker)
[![Universal Harnesses](https://img.shields.io/badge/Harnesses-8%20Supported-blue.svg)](#universal-harness-compatibility)
[![Deterministic Tests](https://img.shields.io/badge/Tests-100%25%20Passing-success.svg)](#testing-and-verification)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

<p>
  <a href="#why-harness-armor">Why HarnessArmor</a> &middot;
  <a href="#quickstart">Quickstart</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#openworker-integration">OpenWorker Integration</a> &middot;
  <a href="#custody-harness-the-industrial-file-organizer">CustodyHarness</a> &middot;
  <a href="#hybrid-commercial-model">BYOK vs Cloud Fleet</a>
</p>

</div>

---

## What is HarnessArmor?

Andrew Ng and Rohit Prasad's course, **"Agent Harness Engineering"** on DeepLearning.AI, highlights how modern AI agents rely on a **Harness** (an outer runtime loop with tools, memory, and guardrails).

However, most developers still implement guardrails using prose prompts:
> *"Please never delete production files, never read `.env` secrets, and be careful with shell commands."*

### The Problem
Under recursive reasoning, multi-turn tool loops, or prompt injection, language models drift and ignore prose instructions. A file-organizing agent can accidentally wipe an entire root directory (`rm -rf *`) or expose database passwords and API keys to the model context.

### The Solution: Deterministic Exit Code 2 Interlocks
`@aroucadi/harness-armor` intercepts tool calls at the OS/runtime boundary **before execution**:
- **Exit Code 2 Interlocks**: Halts destructive shell commands (`rm -rf *`, `DROP TABLE`, `git push --force`) immediately.
- **Credential Quarantine**: Blocks access to `.env*`, `.pem`, `id_rsa`, and `credentials.json`, redirecting exposed secrets to an encrypted vault.
- **Context Sanitizer**: Automatically redacts API keys (AWS, OpenAI, GitHub PAT, Google AI) before tool output reaches the model.
- **Flight Recorder**: Writes an immutable, append-only JSONL telemetry log for compliance audits.

---

## Quickstart

Install via npm:

```bash
npm install @aroucadi/harness-armor
```

Or run directly without installation:

```bash
# Run deterministic interlock verification audit
npx @aroucadi/harness-armor audit .

# Run unit tests
npx @aroucadi/harness-armor test

# Run CustodyHarness (industrial file & secret organizer)
npx @aroucadi/harness-armor custody ./my-workspace
```

---

## OpenWorker Integration

Drop `withHarnessArmor` directly into your `@openworkerai/harness-sdk` TypeScript or Node.js agent loop:

```typescript
import { Harness } from '@openworkerai/harness-sdk';
import { withHarnessArmor } from '@aroucadi/harness-armor';

// 1. Define your standard agent tools
const tools = [
  {
    name: 'shell',
    execute: async ({ command }) => execShell(command)
  },
  {
    name: 'read_file',
    execute: async ({ path }) => fs.readFileSync(path, 'utf-8')
  }
];

// 2. Wrap tools with HarnessArmor PreToolUse interlocks
const armoredTools = withHarnessArmor(tools, {
  maxTurns: 20,           // Circuit breaker halting runaway loops
  logDir: '.armor',       // Append-only flight recorder
  sanitizeOutput: true    // Auto-redact secrets from tool stdout
});

// 3. Pass armored tools to OpenWorker
const harness = await Harness.start({ stateDir: '.openworker-state' });
const agent = harness.createAgent({
  name: 'secure-worker-v1',
  tools: armoredTools
});
```

---

## CustodyHarness: The Industrial File Organizer

In the DeepLearning.AI course, students build an agent that organizes a messy `Downloads/` directory.

**CustodyHarness** evolves this into an enterprise custodian:
1. Scans workspace files (documents, images, scripts).
2. Detects unencrypted credentials (`.env`, private keys, cloud tokens).
3. **Quarantines secrets** into `.custody-vault/` with restricted permissions rather than feeding them to the LLM.
4. Categorizes clean assets into structured folders.
5. Emits an immutable, cryptographic `CUSTODY_MANIFEST.json` with SHA-256 hashes of every file and action taken.

Run the custodian locally:

```bash
npm run example:custody
```

---

## Hybrid Commercial Model: BYOK vs. Managed Cloud Fleet

HarnessArmor supports both sovereign local execution and scalable enterprise cloud offloading:

| Dimension | Tier 1: Local Open-Core (BYOK) | Tier 2: Managed Cloud Fleet (SaaS) |
| :--- | :--- | :--- |
| **Pricing** | **100% Free & Open Source (MIT)** | **$29–$149/mo (Usage-based)** |
| **Compute** | Local workstation / developer laptop | Dedicated Google Cloud Run (`europe-west1`) |
| **Model Keys** | Bring-Your-Own-Key (OpenAI, Anthropic, Ollama) | Managed Vertex AI Model Waterfall |
| **State Storage** | Local SQLite database | High-availability PostgreSQL |
| **Execution** | Manual / CLI triggered | Continuous 24/7 background crons & multi-repo monitoring |
| **Compliance** | Local audit logs | DORA Art. 28 & SOC2 executive compliance packets |

---

## Universal Harness Compatibility

HarnessArmor interlocks and skills load across **8 major agent runtimes**:

- **OpenWorker Harness SDK** (`@openworkerai/harness-sdk`)
- **Google Antigravity**
- **Claude Code**
- **Cursor**
- **Windsurf**
- **OpenAI Codex CLI**
- **Gemini CLI**
- **GitHub Copilot CLI**

---

## Testing and Verification

Verify the repository locally using Node and the Python deterministic audit script:

```bash
# 1. Run Node.js unit & integration tests
npm test

# 2. Run Python deterministic AST & interlock verifier
python scripts/verify_armor.py . --format table
```

---

## Author & Enterprise Services

Engineered by **[Alaa Eddine Roucadi (@aroucadi)](https://github.com/aroucadi)** — Enterprise Transformation Consultant & Agentic Systems Architect.

For enterprise DORA compliance, custom agent harness security audits, or private advisory mandates, connect via [GitHub](https://github.com/aroucadi).

---

## License

[MIT](./LICENSE) &copy; 2026 Alaa Eddine Roucadi
