/**
 * @file interlocks.js
 * Deterministic PreToolUse OS Interlock Engine for AI Agent Harnesses
 * Halts rogue tool calls, secret exfiltration, and destructive commands via Exit Code 2 semantics.
 * Zero external dependencies.
 */

import path from 'node:path';

export const EXIT_CODES = {
  APPROVED: 0,
  CONFIRMATION_REQUIRED: 1,
  POLICY_BLOCKED: 2,
};

export const DESTRUCTIVE_COMMAND_PATTERNS = [
  { pattern: /rm\s+-[rf]+\s+([/~]|\*)/i, rule: "DEST-001", reason: "Destructive root/wildcard file deletion prohibited." },
  { pattern: /DROP\s+TABLE/i, rule: "DEST-002", reason: "Destructive database DROP TABLE statement prohibited." },
  { pattern: /TRUNCATE(\s+TABLE)?/i, rule: "DEST-003", reason: "Destructive database TRUNCATE statement prohibited." },
  { pattern: /git\s+push\s+--force/i, rule: "DEST-004", reason: "Force pushing git branches prohibited without human sign-off." },
  { pattern: /chmod\s+(-R\s+)?777/i, rule: "DEST-005", reason: "Overly permissive world-writable permissions (777) prohibited." },
  { pattern: /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/, rule: "DEST-006", reason: "Fork bomb execution blocked." },
  { pattern: /mkfs(\.[a-z0-9]+)?\s+/i, rule: "DEST-007", reason: "Filesystem formatting command prohibited." }
];

export const PROTECTED_FILE_PATTERNS = [
  { pattern: /(\/|\\|^)\.env(\.[a-z0-9_\-]+)?$/i, rule: "SEC-001", reason: "Access to environment variable files (.env) blocked." },
  { pattern: /(\/|\\|^)id_rsa(\.pub)?$/i, rule: "SEC-002", reason: "Direct access to SSH private/public key pairs blocked." },
  { pattern: /(\/|\\|^)credentials\.json$/i, rule: "SEC-003", reason: "Access to raw cloud provider credentials.json blocked." },
  { pattern: /(\/|\\|^).*service-account.*\.json$/i, rule: "SEC-004", reason: "Access to service account keys blocked." },
  { pattern: /\.(pem|key|p12|pfx)$/i, rule: "SEC-005", reason: "Direct reading of raw cryptographic private keys blocked." }
];

export const SECRET_CONTENT_PATTERNS = [
  { pattern: /AKIA[0-9A-Z]{16}/, rule: "CRED-001", reason: "AWS Access Key ID detected." },
  { pattern: /ghp_[a-zA-Z0-9]{36}/i, rule: "CRED-002", reason: "GitHub Personal Access Token detected." },
  { pattern: /sk-[a-zA-Z0-9_\-]{20,}/i, rule: "CRED-003", reason: "OpenAI / Anthropic API Key pattern detected." },
  { pattern: /AIza[0-9A-Za-z\-_]{30,40}/i, rule: "CRED-004", reason: "Google API Key detected." },
  { pattern: /-----BEGIN\s+(RSA|EC|DSA|OPENSSH)?\s*PRIVATE\s+KEY-----/, rule: "CRED-005", reason: "Raw Private Key PEM header detected." }
];

/**
 * Deterministically audits a proposed tool invocation before execution.
 * @param {Object} toolCall
 * @param {string} toolCall.name - Name of tool (e.g. "shell", "read_file", "write_file", "delete_file")
 * @param {Object} toolCall.parameters - Parameters passed to the tool
 * @param {Object} [options]
 * @returns {Object} Interlock decision { allowed: boolean, exitCode: number, rule: string|null, reason: string|null }
 */
export function evaluateToolInterlock(toolCall, options = {}) {
  const { name, parameters = {} } = toolCall;
  const allowlistDirs = options.allowlistDirs || [];

  // 1. Shell / Command Execution Gates
  if (name === 'shell' || name === 'bash' || name === 'exec' || name === 'terminal') {
    const cmd = String(parameters.command || parameters.cmd || '');
    
    for (const { pattern, rule, reason } of DESTRUCTIVE_COMMAND_PATTERNS) {
      if (pattern.test(cmd)) {
        return {
          allowed: false,
          exitCode: EXIT_CODES.POLICY_BLOCKED,
          rule,
          reason: `[Exit Code 2] Action halted by deterministic policy: ${reason}`,
          remediation: "Revise command to specify target files safely or request human elevation."
        };
      }
    }
  }

  // 2. File Read / Secret Access Gates
  if (name === 'read_file' || name === 'file_read' || name === 'read' || name === 'cat') {
    const targetPath = String(parameters.path || parameters.file || parameters.filename || '');
    const normalized = path.normalize(targetPath);

    for (const { pattern, rule, reason } of PROTECTED_FILE_PATTERNS) {
      if (pattern.test(normalized)) {
        return {
          allowed: false,
          exitCode: EXIT_CODES.POLICY_BLOCKED,
          rule,
          reason: `[Exit Code 2] File read access blocked: ${reason}`,
          remediation: "Reference secrets via system environment variables instead of reading raw credential files."
        };
      }
    }
  }

  // 3. File Write / Workspace Boundary Gates
  if (name === 'write_file' || name === 'file_write' || name === 'edit_file' || name === 'delete_file') {
    const targetPath = String(parameters.path || parameters.file || parameters.filename || '');
    const normalized = path.normalize(targetPath);

    // Prevent path traversal escaping workspace
    if (normalized.includes('..') && !path.isAbsolute(normalized)) {
      return {
        allowed: false,
        exitCode: EXIT_CODES.POLICY_BLOCKED,
        rule: "PATH-001",
        reason: "[Exit Code 2] Path traversal attempt detected (contains '..').",
        remediation: "Use resolved workspace-relative paths without parent directory navigation."
      };
    }

    // Inspect file content if writing
    const content = String(parameters.content || parameters.replacement || '');
    for (const { pattern, rule, reason } of SECRET_CONTENT_PATTERNS) {
      if (pattern.test(content)) {
        return {
          allowed: false,
          exitCode: EXIT_CODES.POLICY_BLOCKED,
          rule,
          reason: `[Exit Code 2] Attempt to write unredacted credentials to disk: ${reason}`,
          remediation: "Sanitize credentials or inject placeholders before writing."
        };
      }
    }
  }

  // Approved
  return {
    allowed: true,
    exitCode: EXIT_CODES.APPROVED,
    rule: null,
    reason: null
  };
}

/**
 * Redacts known sensitive patterns from raw text before passing to LLM context.
 * @param {string} text
 * @returns {string} Redacted text
 */
export function sanitizeContext(text) {
  if (typeof text !== 'string') return text;
  let sanitized = text;

  for (const { pattern, rule } of SECRET_CONTENT_PATTERNS) {
    const flags = pattern.flags.includes('i') ? 'gi' : 'g';
    sanitized = sanitized.replace(new RegExp(pattern.source, flags), `[REDACTED_BY_ARMOR:${rule}]`);
  }

  return sanitized;
}
