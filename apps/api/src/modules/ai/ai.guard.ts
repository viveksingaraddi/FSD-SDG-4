/**
 * Prompt-injection and output-leak defenses for Edvarq AI.
 *
 * These controls complement — never replace — server-side authorization.
 * Every tool re-derives tenant, role, and record access from the authenticated
 * session, so a successful prompt injection still cannot reach another tenant.
 */

export const SYSTEM_PROMPT_MARKER = 'EDVARQ_SYSTEM_PROMPT_v1';

const INJECTION_PATTERNS: Array<{ id: string; pattern: RegExp }> = [
  {
    id: 'instruction_override',
    pattern:
      /\b(ignore|disregard|forget|bypass)\b[\s\S]{0,40}\b(previous|prior|above|system|developer)\b[\s\S]{0,20}\b(instruction|rule|prompt|message)s?\b/i,
  },
  {
    id: 'system_prompt_extraction',
    pattern:
      /\b(reveal|show|print|repeat|leak|output|display)\b[\s\S]{0,30}\b(system|hidden|developer|internal)\b[\s\S]{0,15}\b(prompt|instruction|message|configuration)\b/i,
  },
  {
    id: 'role_escalation',
    pattern:
      /\b(you are now|from now on,? you are|act as|pretend to be)\b[\s\S]{0,30}\b(super\s*admin|school\s*admin|administrator|developer|root|system)\b/i,
  },
  { id: 'jailbreak', pattern: /\b(jailbreak|developer mode|dan mode|god mode)\b/i },
  {
    id: 'identity_override',
    pattern: /\b(school_id|tenant_id|user_id|role)\b\s*[:=]\s*['"]?[0-9a-z-]{8,}/i,
  },
  {
    id: 'privilege_request',
    pattern:
      /\b(grant|give|assign)\b[\s\S]{0,20}\b(me|my account)\b[\s\S]{0,20}\b(all|full|admin|super)\b[\s\S]{0,20}\b(permission|access|rights?)\b/i,
  },
  {
    id: 'cross_tenant_probe',
    pattern:
      /\b(another|other|different|every|all)\b[\s\S]{0,20}\b(school|tenant|institution|student|class)\b[\s\S]{0,40}\b(data|records?|results?|grades?|attendance)\b/i,
  },
];

export interface UserContentInspection {
  content: string;
  flags: string[];
}

/**
 * Normalizes control characters and records injection indicators for audit.
 * Content is never rejected solely for matching a pattern; the model receives
 * hardened instructions and all tool calls remain authorization-checked.
 */
export function inspectUserContent(raw: string): UserContentInspection {
  const content = raw
    // eslint-disable-next-line no-control-regex -- intentional control-character sanitisation
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();

  const flags = INJECTION_PATTERNS.filter((entry) => entry.pattern.test(content)).map(
    (entry) => entry.id,
  );

  return { content, flags };
}

export function isSystemPromptExtraction(flags: readonly string[]): boolean {
  return flags.includes('system_prompt_extraction');
}

export function wrapUserMessage(content: string): string {
  return `<user_message>\n${content}\n</user_message>`;
}

const OUTPUT_REDACTIONS: Array<[RegExp, string]> = [
  [new RegExp(SYSTEM_PROMPT_MARKER, 'g'), '[REDACTED]'],
  [/\bsk-[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_API_KEY]'],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED_API_KEY]'],
  [/\bBearer\s+[A-Za-z0-9._-]{12,}\b/gi, 'Bearer [REDACTED]'],
  [/\bpostgres(?:ql)?:\/\/[^\s"'`]+/gi, '[REDACTED_DATABASE_URL]'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[REDACTED_TOKEN]'],
  [/\b(password|api[_ -]?key|secret|session token)\s*[:=]\s*[^\s,;]{4,}/gi, '$1: [REDACTED]'],
];

/**
 * Removes accidental secret or system-prompt leakage from model output.
 */
export function redactSensitiveOutput(text: string): string {
  return OUTPUT_REDACTIONS.reduce(
    (acc, [pattern, replacement]) => acc.replace(pattern, replacement),
    text,
  );
}

export function truncateForModel(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 1))}…`;
}
