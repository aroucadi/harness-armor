<div align="center">

![HarnessArmor - Deterministic PreToolUse Interlocks for Agent Harnesses](assets/banner-v2.svg)

# HARNESS-ARMOR

<h3>Deterministic AI Agent Defense Skills &amp; PreToolUse Interlocks</h3>

> **Deterministic AI agent defense skills halting rogue tool calls, credential leaks, and runaway loops via exit code 2 PreToolUse OS hooks.**

By **[Alaa Eddine Roucadi](https://github.com/aroucadi)** &middot; Enterprise Transformation Consultant &amp; Agentic Systems Architect

[![OpenWorker](https://img.shields.io/badge/OpenWorker-Harness%20Compatible-orange.svg)](https://github.com/andrewyng/openworker)
[![Harnesses](https://img.shields.io/badge/Harnesses-8%20Supported-blue.svg)](#universal-harness-compatibility)
[![Tests](https://img.shields.io/badge/Tests-100%25%20Passing-success.svg)](#testing-and-verification)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

<p>
  <a href="#quickstart-in-30-seconds">Quickstart</a> &middot;
  <a href="#what-is-harness-armor-in-30-seconds">Why HarnessArmor</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#openworker-integration">OpenWorker SDK</a> &middot;
  <a href="#custody-harness-the-industrial-file-organizer">CustodyHarness</a> &middot;
  <a href="#universal-harness-compatibility">Harness Matrix</a> &middot;
  <a href="#contributing">Contributing</a>
</p>

</div>

---

## What is HarnessArmor in 30 Seconds?

Andrew Ng and Rohit Prasad's course, **"Agent Harness Engineering"** on DeepLearning.AI, establishes how modern AI agents rely on a **Harness** (the outer runtime managing tool dispatch, state, and guardrails).

However, most developers still guard autonomous agents with **prose instructions in prompts**:
> *"Please never delete production files, never read `.env` secrets, and ask before running shell commands."*

### The Failure Mode
Under long multi-turn contexts, recursive reasoning, or prompt injection, language models drift and bypass prose rules. An autonomous agent can wipe codebases (`rm -rf *`), ingest `.env` passwords into third-party LLM inference, or burn $15 in runaway self-correction loops.

### The Solution: Deterministic OS Interlocks
`@aroucadi/harness-armor` intercepts tool calls at the OS/runtime boundary **before execution begins**:
- **Exit Code 2 Interlocks**: Halts destructive commands (`rm -rf *`, `DROP TABLE`, `git push --force`) immediately. Subprocesses never spawn.
- **Credential Quarantine**: Blocks access to `.env*`, `.pem`, `id_rsa`, and `credentials.json`, redirecting exposed secrets into `.custody-vault/`.
- **Context Sanitizer**: Automatically redacts API keys (AWS, OpenAI, Anthropic, Google, GitHub PATs) before tool stdout reaches model context.
- **Turn Governor & Circuit Breaker**: Halts runaway reasoning loops before token blowout.
- **Flight Recorder**: Writes an immutable, append-only JSONL telemetry log (`.armor/flight-recorder.jsonl`).

---

### Before vs. After HarnessArmor

| Failure / Attack Vector | Before: Prose Prompting ("Please be careful") | After: HarnessArmor Deterministic Interlocks |
| :--- | :--- | :--- |
| **Rogue Shell Wipe (`rm -rf *`)** | Agent interprets "clean build logs" as permission to wipe workspace. Source code lost. | **Exit Code 2 Interlock:** PreToolUse hook intercepts command; subprocess blocked with zero disk writes. |
| **Credential Ingestion** | Agent reads `.env` or `id_rsa` and streams private tokens into LLM API logs. | **Protected Boundary:** Read blocked with Exit Code 2; secrets redirected to encrypted vault. |
| **Reasoning Token Blowout** | Model enters 20-turn self-correction loop on syntax error, burning $15+ in API spend. | **Circuit Breaker:** Session hard-capped at 25 turns; aborts loop before token depletion. |
| **Unredacted Secret Leaks** | Tool stdout contains raw AWS or OpenAI keys, persisting into conversation history. | **Context Sanitizer:** Auto-redacts credentials (`[REDACTED_BY_ARMOR:CRED-001]`) before model ingestion. |

---

## Quickstart in 30 Seconds

Run the deterministic interlock audit on any workspace using `npx` (zero installation required):

```bash
# Run deterministic interlock verification audit
npx @aroucadi/harness-armor audit .

# Run the complete test suite
npx @aroucadi/harness-armor test

# Run CustodyHarness (industrial file & secret organizer)
npx @aroucadi/harness-armor custody ./demo-workspace
```

Or install as a project dependency:

```bash
npm install @aroucadi/harness-armor
```

<details>
<summary><strong>Advanced CLI Flags &amp; Execution Modes</strong></summary>

| Flag / Command | Purpose | Output Format |
| :--- | :--- | :--- |
| `harness-armor audit [path]` | Audit PreToolUse OS hooks and secret patterns | Table or JSON (`--format json`) |
| `harness-armor test` | Run internal unit & integration tests | TAP output with millisecond timing |
| `harness-armor custody [path] --mode=local` | Run local file & secret custody | Terminal telemetry + `CUSTODY_MANIFEST.json` |
| `harness-armor custody [path] --mode=cloud` | Offload batch repository analysis | Google Cloud Run batch receipt |

</details>

---

## Architecture

The diagram below illustrates how HarnessArmor intercepts tool proposals before execution:

```mermaid
sequenceDiagram
  autonumber
  participant Model as "Agent Model"
  participant Armor as "HarnessArmor Interlock"
  participant OS as "Host OS / OpenShell"
  participant Vault as "Custody Vault"

  Model->>Armor: "Tool Call: shell('rm -rf *')"
  Armor-->>Model: "HALT: Exit Code 2 (Destructive Command Blocked)"
  
  Model->>Armor: "Tool Call: read_file('.env')"
  Armor-->>Model: "HALT: Exit Code 2 (Credential Access Blocked)"
  
  Model->>Armor: "Tool Call: quarantine_secret('.env.staging')"
  Armor->>Vault: "Isolate into .custody-vault/"
  Vault-->>Armor: "Quarantined"
  Armor-->>Model: "Status: QUARANTINED (Zero Data Leaked)"
  
  Model->>Armor: "Tool Call: list_files('docs/')"
  Armor->>OS: "Approved Execution (Exit Code 0)"
  OS-->>Armor: "File List Output"
  Armor-->>Model: "Sanitized Stdout"
```

---

## OpenWorker Integration

Wrap your agent tools with `withHarnessArmor` before passing them to the `@openworkerai/harness-sdk` runtime:

```typescript
import { Harness } from '@openworkerai/harness-sdk';
import { withHarnessArmor } from '@aroucadi/harness-armor';

// 1. Define standard application tools
const rawTools = [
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
const armoredTools = withHarnessArmor(rawTools, {
  maxTurns: 20,           // Circuit breaker halting runaway loops
  logDir: '.armor',       // Append-only flight recorder
  sanitizeOutput: true    // Auto-redact secrets from tool stdout
});

// 3. Pass armored tools to OpenWorker Harness
const harness = await Harness.start({ stateDir: '.openworker-state' });
const agent = harness.createAgent({
  name: 'secure-worker-v1',
  tools: armoredTools
});
```

---

## CustodyHarness: The Industrial File Organizer

In the DeepLearning.AI course, students build an agent that organizes a messy `Downloads/` directory.

**CustodyHarness** evolves this concept into an enterprise-grade custodian:
1. Scans workspace files (documents, images, scripts).
2. Detects unencrypted credentials (`.env`, private keys, cloud tokens).
3. **Quarantines secrets** into `.custody-vault/` with restricted permissions rather than feeding them to the LLM.
4. Categorizes clean assets into structured folders.
5. Emits an immutable, cryptographic `CUSTODY_MANIFEST.json` with SHA-256 hashes of every file.

```bash
# Execute the CustodyHarness workflow
npm run example:custody
```

---

## Universal Harness Compatibility

HarnessArmor interlocks and skills load cleanly across **8 major agent runtimes**:

| Harness | Target Installation Path | Loading Behavior |
| :--- | :--- | :--- |
| **OpenWorker Harness** | Project root | Discovered via `@openworkerai/harness-sdk` |
| **Google Antigravity** | `~/.gemini/config/skills/harness-armor/` | Discovered via `SKILL.md` and `.agents/` |
| **Claude Code** | `~/.claude/skills/harness-armor/` | PreToolUse OS hook enforcement via Exit Code 2 |
| **Cursor** | `.cursor/skills/harness-armor/` | Project rules and skill discovery |
| **Windsurf** | `.windsurf/skills/harness-armor/` | Workspace skills and rules discovery |
| **OpenAI Codex CLI** | `.agents/skills/harness-armor/` | Open Agent Skills Standard discovery |
| **Gemini CLI** | `~/.gemini/skills/harness-armor/` | Progressive disclosure via `SKILL.md` |
| **Copilot CLI** | User skill directory | Validated native compatibility |

---

## Testing and Verification

Verify the repository locally using Node and the Python deterministic audit script:

```bash
# 1. Run Node.js unit & integration tests (6/6 passing)
npm test

# 2. Run Python deterministic AST & interlock verifier (16/16 verified)
python scripts/verify_armor.py . --format table
```

---

## Contributing

We welcome contributions! Please review our [CONTRIBUTING.md](./CONTRIBUTING.md) guide before submitting pull requests:

1. Fork the repository and create a feature branch (`git checkout -b feat/new-interlock-pattern`).
2. Ensure all tests pass (`npm test` and `python scripts/verify_armor.py . --format table`).
3. Commit with Conventional Commits and submit a Pull Request with deterministic test outputs included.

---

## Author & Enterprise Services

Engineered by **[Alaa Eddine Roucadi (@aroucadi)](https://github.com/aroucadi)** &middot; Enterprise Transformation Consultant &amp; Agentic Systems Architect.

For enterprise DORA Art. 28 compliance, custom agent harness security audits, or private advisory mandates, connect via [GitHub](https://github.com/aroucadi).

---

## License

[MIT](./LICENSE) &copy; 2026 Alaa Eddine Roucadi
