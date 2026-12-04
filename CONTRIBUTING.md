# Contributing to HarnessArmor

Thank you for your interest in contributing to **HarnessArmor** (`@aroucadi/harness-armor`). We welcome contributions that reinforce deterministic safety, harden interlocks, and expand harness compatibility.

---

## Development Principles & Standards

All contributions must adhere to the **Open Agent Skills Standard** and deterministic engineering invariants:

1. **Deterministic Proof Over Prose**: Guardrails must enforce concrete OS-level checks (Exit Code 2 semantics), not prompt wishes.
2. **Zero External Runtime Dependencies**: Core interlocks in `src/` must use Node.js standard libraries only. Python helper scripts in `scripts/` must use Python 3.8+ standard library only.
3. **Verified Before Assertion**: Never submit a PR without passing the full automated test and audit suite.

---

## 3-Step Contribution Workflow

### 1. Fork and Clone
```bash
git clone https://github.com/aroucadi/harness-armor.git
cd harness-armor
git checkout -b feat/your-feature-name
```

### 2. Implement and Test
Make your changes in `src/` or `examples/`. Ensure all tests pass:

```bash
# Run unit & integration tests
npm test

# Run deterministic interlock verification audit
python scripts/verify_armor.py . --format table
```

### 3. Open a Pull Request
1. Commit with Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`).
2. Push your feature branch to your fork.
3. Open a Pull Request with deterministic test outputs included in the description.

---

## Security Vulnerabilities

To report security vulnerabilities or bypasses in interlock patterns, please open a private security advisory on GitHub or contact the maintainer directly.
