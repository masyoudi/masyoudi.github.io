export interface RegexMatch {
  index: number;
  text: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined>;
}

export interface MatchRun {
  matches: RegexMatch[];
  truncated: boolean;
}

export interface TextSegment {
  text: string;
  matched: boolean;
}

export const MAX_MATCHES = 100;

export function compilePattern(source: string, flags: string): RegExp {
  try {
    return new RegExp(source, flags);
  }
  catch (err) {
    throw new Error(err instanceof Error ? err.message : 'Invalid regular expression.', { cause: err });
  }
}

function toMatch(m: RegExpExecArray): RegexMatch {
  return {
    index: m.index,
    text: m[0],
    groups: m.slice(1),
    named: { ...(m.groups ?? {}) }
  };
}

export function findMatches(source: string, flags: string, text: string, limit: number = MAX_MATCHES): MatchRun {
  const pattern = compilePattern(source, flags);
  if (!pattern.global) {
    const single = pattern.exec(text);
    return { matches: single ? [toMatch(single)] : [], truncated: false };
  }
  const matches: RegexMatch[] = [];
  let truncated = false;
  for (const m of text.matchAll(pattern)) {
    if (matches.length >= limit) {
      truncated = true;
      break;
    }
    matches.push(toMatch(m as RegExpExecArray));
  }
  return { matches, truncated };
}

export function splitSegments(text: string, matches: RegexMatch[]): TextSegment[] {
  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.text === '' || m.index < cursor) {
      continue;
    }
    if (m.index > cursor) {
      segments.push({ text: text.slice(cursor, m.index), matched: false });
    }
    segments.push({ text: m.text, matched: true });
    cursor = m.index + m.text.length;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matched: false });
  }
  return segments;
}

export function applyReplace(source: string, flags: string, text: string, replacement: string): string {
  const pattern = compilePattern(source, flags);
  return text.replace(pattern, replacement);
}
