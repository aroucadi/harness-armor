# HarnessArmor Launch Kit & Technical Thought Leadership

> Prepared for Alaa Eddine Roucadi (@aroucadi)  
> Aligning with DeepLearning.AI's "Agent Harness Engineering" launch.

---

## 1. LinkedIn & Technical Blog Article

### Title:
**Beyond the Downloads Folder: Upgrading Andrew Ng’s Agent Harness with Deterministic Exit-Code-2 Guardrails**

### Article Content:
Andrew Ng and Rohit Prasad just launched **"Agent Harness Engineering"** on DeepLearning.AI, introducing the open-source **OpenWorker Harness SDK**.

This is a massive milestone. The AI engineering conversation is finally shifting away from raw prompting to what actually matters in production: **the Harness**—the runtime wrapper that governs the control loop, tool dispatch, durable memory, and security boundaries.

In the course, the running tutorial builds an agent that organizes a messy `Downloads/` directory. It’s an intuitive, friendly 101 example.

**But in enterprise production, a messy folder isn't your biggest problem.**

When you give an autonomous agent tools to read files, run shell commands, and move directories across an enterprise repository, prose guardrails (*"Please be careful and don't leak keys"*) inevitably fail:
1. **The Rogue Shell Risk**: Under long contexts or reasoning loops, an agent told to "clean logs" can execute `rm -rf *`, wiping codebases.
2. **The Credential Leak Risk**: When scanning directories, the model context ingests `.env`, private SSH keys (`id_rsa`), and cloud service account credentials, exposing them to third-party model inference.
3. **The Regulatory Cost**: In European banking and regulated IT (DORA Art. 28, SOC2), non-deterministic prompt guidelines don't pass audits. You need deterministic, tamper-proof proof of execution.

To bridge this gap, I built and open-sourced **HarnessArmor (`@aroucadi/harness-armor`)**:
A drop-in, zero-dependency middleware that wraps OpenWorker and universal agent harnesses with **deterministic OS-level PreToolUse interlocks (`exit code 2`)**:
- Intercepts destructive commands (`rm -rf *`, `DROP TABLE`, `git push --force`) before the subprocess spawns.
- Automatically isolates sensitive credential files into an encrypted custody vault (`CustodyHarness`).
- Redacts API keys before tool output touches the LLM context.
- Generates an immutable, cryptographic audit manifest (`CUSTODY_MANIFEST.json`).

Check out the code and the CustodyHarness demo:  
👉 GitHub: https://github.com/aroucadi/harness-armor

Are you building your own agent harnesses? How are you handling deterministic boundary enforcement?

#AIAgents #AgentHarness #OpenWorker #DeepLearningAI #Cybersecurity #SoftwareEngineering #DORA

---

## 2. Show HN / Hacker News Post

### Title:
**Show HN: HarnessArmor – Deterministic PreToolUse Interlocks for OpenWorker & Agent Harnesses**

### Post Body:
Following DeepLearning.AI's launch of "Agent Harness Engineering" and the OpenWorker Harness SDK today, I wanted to address a core challenge in production agent loops: how to enforce deterministic safety boundaries without relying on prose prompts.

Most agent tutorials rely on prompt instructions ("do not touch secrets or delete files"). Under recursive tool calls or prompt injection, language models drift and fail to respect prose constraints.

HarnessArmor (`@aroucadi/harness-armor`) is a lightweight, zero-dependency Node.js/TypeScript middleware for OpenWorker (`@openworkerai/harness-sdk`) and generic agent runtimes:
- Evaluates tool arguments at the OS/runtime boundary *before* execution.
- Employs strict Exit Code 2 interlock semantics: halts destructive commands (`rm -rf`, force push, drop table) and secret file reads (`.env`, private keys).
- Quarantines exposed credentials rather than feeding them to the model context.
- Includes `CustodyHarness`: an enterprise evolution of the course's "file organizer" that categorizes workspace assets while emitting a SHA-256 cryptographic audit manifest.
- Runs 100% locally or offloads batch scans to Google Cloud Run.

GitHub: https://github.com/aroucadi/harness-armor  
Would love your feedback on our interlock AST checks and safety boundaries.

---

## 3. X (Twitter) Technical Thread

### Post 1 (Hook):
Andrew Ng and Rohit Prasad just launched "Agent Harness Engineering" on DeepLearning.AI.

The industry is finally realizing: raw prompts don't make applications—**the Harness does**.

Here’s why prose guardrails fail in production harnesses, and how to fix them with deterministic exit-code-2 interlocks 🧵👇

### Post 2 (The Failure Mode):
In the course, the example is organizing a Downloads folder.

In production, agents run shell tools and file ops. If you rely on prompts (*"Please don't delete files"*), models eventually drift:
- Agent interprets "clean cache" as `rm -rf *`
- Agent reads `.env` & leaks tokens into LLM logs

### Post 3 (The Interlock Fix):
We don't need better prompts. We need **deterministic PreToolUse interlocks**:
1. Intercept the tool call *before* execution
2. Check AST / regex against safety policies
3. If unsafe: throw Exit Code 2, halt tool, return remediation directly to model

Zero data leaked. Subprocess killed.

### Post 4 (Code Drop):
I open-sourced **HarnessArmor**:
Drop-in guardrail middleware for OpenWorker (`@openworkerai/harness-sdk`) & universal harnesses.

Includes **CustodyHarness**: an industrial file custodian that organizes files, quarantines `.env` secrets & outputs a SHA-256 audit manifest.

🔗 https://github.com/aroucadi/harness-armor

---

## 4. GitHub Profile README Update (`aroucadi/aroucadi`)

Suggested profile header update to incorporate the Harness Engineering authority:

```markdown
### 🛡️ Enterprise Agent Harness & Deterministic Guardrail Architecture

Pioneering deterministic runtime boundaries, exit-code-2 interlocks, and DORA Art. 28 ICT resilience for autonomous AI agents.

| Open-Source Harness Runtimes | Certified Compatibility |
| :--- | :--- |
| **OpenWorker Harness SDK** | `@aroucadi/harness-armor` & `CustodyHarness` |
| **Claude Code & Antigravity** | `claude_skills_up` (FOUNDRY Studio) |
| **OpenAI Codex & Swarms** | `openai_skills_up` (FLIGHT DECK Simulator) |
| **Universal Harness Standards** | `skill-forge` (NVIDIA SkillEvaluator Grade A 100/100) |
```
