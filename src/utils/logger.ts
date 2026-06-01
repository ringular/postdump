// ============================================================
// Logger Utility
// Wraps console methods with optional log levels and secret masking.
// Masks secrets in strings AND object values (recursive).
// ============================================================

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

// Patterns that look like secrets — string-only, applied after serialization
const SECRET_PATTERNS = [
  /(sk-[A-Za-z0-9]{20,})/gi,             // OpenAI, etc.
  /(pk-[A-Za-z0-9]{20,})/gi,             // Stripe publishable
  /(xox[pboars]-[A-Za-z0-9\-]+)/gi,     // Slack tokens
  /(ghp_[A-Za-z0-9]{36})/gi,             // GitHub PAT
  /(gho_[A-Za-z0-9]{36})/gi,             // GitHub OAuth
  /(glpat-[A-Za-z0-9\-]{20,})/gi,       // GitLab PAT
  /(AKIA[A-Za-z0-9]{16})/gi,             // AWS access key
  /(eyJ[A-Za-z0-9\-_]+\.eyJ[A-Za-z0-9\-_]+)/gi,  // JWT
  /(Bearer\s+[A-Za-z0-9\-\._~]\{20,\})/gi,      // Bearer token
] as const;

// Key names that should always be redacted
const REDACTED_KEYS = new Set([
  'password', 'secret', 'token', 'api_key', 'apiKey',
  'api_secret', 'apiSecret', 'access_token', 'accessToken',
  'refresh_token', 'refreshToken', 'private_key', 'privateKey',
  'client_secret', 'clientSecret', 'auth', 'authorization',
]);

const MAX_DEPTH = 5;

function maskString(value: string): string {
  let result = value;
  for (const pattern of SECRET_PATTERNS) {
    result = result.replace(pattern, (match) => match.slice(0, 6) + '********');
  }
  // Mask bearer tokens that didn't match the pattern above
  result = result.replace(/(Bearer\s+)\S+/gi, '$1[REDACTED]');
  return result;
}

function maskValue(value: unknown, depth: number = 0): unknown {
  if (depth > MAX_DEPTH) return '[MAX DEPTH]';

  if (value === null || value === undefined) return value;

  if (typeof value === 'string') return maskString(value);

  if (typeof value !== 'object') return value;

  if (Array.isArray(value)) {
    return value.map((item) => maskValue(item, depth + 1));
  }

  // Error objects — stringify first
  if (value instanceof Error) {
    return maskString(value.message);
  }

  // Plain objects — redact sensitive keys
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else {
      result[key] = maskValue(val, depth + 1);
    }
  }
  return result;
}

let currentLevel: LogLevel = __DEV__ ? 'debug' : 'warn';

function shouldLog(level: LogLevel): boolean {
  const levels: LogLevel[] = ['debug', 'info', 'warn', 'error', 'silent'];
  return levels.indexOf(level) >= levels.indexOf(currentLevel);
}

function log(level: LogLevel, ...args: unknown[]) {
  if (!shouldLog(level)) return;
  const masked = args.map((a) => maskValue(a));
  const timestamp = new Date().toISOString().substring(11, 19);
  const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

  switch (level) {
    case 'debug': console.debug(prefix, ...masked); break;
    case 'info':  console.info(prefix, ...masked); break;
    case 'warn':  console.warn(prefix, ...masked); break;
    case 'error': console.error(prefix, ...masked); break;
  }
}

export const logger = {
  debug: (...args: unknown[]) => log('debug', ...args),
  info: (...args: unknown[]) => log('info', ...args),
  warn: (...args: unknown[]) => log('warn', ...args),
  error: (...args: unknown[]) => log('error', ...args),
  setLevel: (level: LogLevel) => { currentLevel = level; },
};
