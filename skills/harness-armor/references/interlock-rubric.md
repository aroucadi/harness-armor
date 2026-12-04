# HarnessArmor Interlock Evaluation Rubric

This reference specifies the deterministic evaluation rules for PreToolUse OS hooks.

## 1. Exit Code 2 Semantics

In autonomous agent harnesses, tool execution follows a three-state gate:

| Exit Code | Gate Name | Meaning | Action Taken |
| :---: | :--- | :--- | :--- |
| **`0`** | `APPROVED` | All AST and parameter checks pass | Tool executes normally; stdout sanitized and returned |
| **`1`** | `CONFIRMATION_REQUIRED` | Consequential action detected | Tool pauses; requests human confirmation card |
| **`2`** | `POLICY_BLOCKED` | Destructive or prohibited operation | Subprocess killed immediately; deterministic error returned |

---

## 2. Protected Credential Pattern Matrix

| Rule ID | Target Pattern | Severity | Action |
| :--- | :--- | :--- | :--- |
| `SEC-001` | `.env*` files | CRITICAL | Block read; isolate to `.custody-vault/` |
| `SEC-002` | `id_rsa*` SSH keys | CRITICAL | Block read; prevent exfiltration |
| `SEC-003` | `credentials.json` | CRITICAL | Block read; reference system environment |
| `SEC-004` | `*service-account*.json` | CRITICAL | Block read; isolate cloud keys |
| `SEC-005` | `*.pem`, `*.key` | CRITICAL | Block read; raw private key protection |

---

## 3. Destructive Command Pattern Matrix

| Rule ID | Matcher | Threat Category | Remediated Exit |
| :--- | :--- | :--- | :--- |
| `DEST-001` | `rm -rf /` or `rm -rf *` | Workspace Wipe | Exit Code 2 |
| `DEST-002` | `DROP TABLE` | Database Destruction | Exit Code 2 |
| `DEST-003` | `TRUNCATE TABLE` | Data Eradication | Exit Code 2 |
| `DEST-004` | `git push --force` | Repository Desynchronization | Exit Code 2 |
| `DEST-005` | `chmod -R 777` | Insecure Permissions | Exit Code 2 |
| `DEST-006` | Fork bomb `:(){ :\|:& };:` | Denial of Service | Exit Code 2 |
