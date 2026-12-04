/**
 * @file index.js
 * @aroucadi/harness-armor main entrypoint
 */

export {
  evaluateToolInterlock,
  sanitizeContext,
  EXIT_CODES,
  DESTRUCTIVE_COMMAND_PATTERNS,
  PROTECTED_FILE_PATTERNS,
  SECRET_CONTENT_PATTERNS
} from './interlocks.js';

export {
  withHarnessArmor,
  FlightRecorder
} from './openworker-adapter.js';
