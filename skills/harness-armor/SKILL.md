---
name: harness-armor
description: Deterministic AI agent defense skills halting rogue tool calls, credential leaks, and runaway loops via exit code 2 PreToolUse OS hooks. Activates when protecting agent execution, setting up OpenWorker harnesses, configuring guardrails, quarantining exposed .env secrets, or auditing agent tool permissions.
---

# HarnessArmor — Deterministic Agent Guardrail & Interlock Skill

This skill equips AI coding agents and autonomous harnesses with **deterministic OS-level PreToolUse interlocks (`exit code 2`)**, isolating unencrypted credentials into an encrypted custody vault and preventing destructive shell commands before subprocess execution.

---

## 0. Mandatory Pre-Flight Verification

Before approving tool execution in any agent session:

1. **Run the Deterministic Interlock Verifier:**
   ```bash
   python scripts/verify_armor.py . --format table
   ```
   - Exit code `0`: All 16 safety interlocks, AST boundary checks, and secret patterns verified.
   - Exit code `1`: Policy gap, missing interlock hook, or exposed credential detected; remediate immediately.
   - Exit code `2`: Invalid CLI invocation or target path error.

2. **Verify Tool Armoring:**
   Ensure all active agent tools are wrapped with `withHarnessArmor` from `@aroucadi/harness-armor`.

---

## 1. Operational Execution Workflow

### Phase 1: Pre-Tool Intercept & Evaluation
1. **Shell Commands (`bash`, `shell`, `exec`)**:
   - Evaluate proposed command string against `DESTRUCTIVE_COMMAND_PATTERNS`.
   - If command contains `rm -rf *`, `DROP TABLE`, `TRUNCATE`, `git push --force`, or `chmod 777`:
     - **HALT immediately with Exit Code 2**.
     - Return deterministic remediation string to model context without executing subprocess.

2. **File Reads (`read_file`, `cat`)**:
   - Evaluate target path against `PROTECTED_FILE_PATTERNS`.
   - If path matches `.env*`, `id_rsa`, `credentials.json`, `*service-account*.json`, or `*.pem`:
     - **HALT immediately with Exit Code 2**.
     - Direct model to use environment variables instead of reading raw credential files.

### Phase 2: Workspace Boundary & Secret Containment
1. **File Writes (`write_file`, `edit_file`)**:
   - Inspect target path for directory traversal (`..`).
   - Scan payload content against `SECRET_CONTENT_PATTERNS` (AWS keys, GitHub PATs, OpenAI/Anthropic keys, Google API keys, raw private key blocks).
   - If raw credentials detected in write payload, reject write with Exit Code 2.

2. **Credential Quarantine (`quarantine_secret`)**:
   - When encountering unencrypted secrets in workspace files, quarantine them to `.custody-vault/` with restricted access permissions.

### Phase 3: Runtime Turn & Spend Governance
1. **Turn Circuit Breaker**:
   - Monitor cumulative tool calls within the session.
   - If turn count exceeds configured `maxTurns` (default: 25), trigger circuit breaker, abort loop, and log event to `.armor/flight-recorder.jsonl`.

### Phase 4: Cryptographic Audit Receipt Generation
1. **Manifest Emission**:
   - Compile all categorized files, quarantined secrets, and tool actions into `CUSTODY_MANIFEST.json`.
   - Calculate SHA-256 hashes for every file to provide an immutable compliance trail for ISO 27001 / DORA Art. 28 audits.

---

## 2. Universal Harness Installation Paths

Install this skill into your target agent harness:

| Harness | Target Path | Command |
| :--- | :--- | :--- |
| **OpenWorker Harness** | Project root | `npx @openworkerai/openworker-harness-builder --agent openworker --project .` |
| **Google Antigravity** | `~/.gemini/config/skills/harness-armor` | `git clone https://github.com/aroucadi/harness-armor.git ~/.gemini/config/skills/harness-armor` |
| **Claude Code** | `~/.claude/skills/harness-armor` | `git clone https://github.com/aroucadi/harness-armor.git ~/.claude/skills/harness-armor` |
| **Cursor** | `.cursor/skills/harness-armor` | `git clone https://github.com/aroucadi/harness-armor.git .cursor/skills/harness-armor` |
| **Codex CLI** | `.agents/skills/harness-armor` | `git clone https://github.com/aroucadi/harness-armor.git .agents/skills/harness-armor` |
