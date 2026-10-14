export interface JsonFormatOptions {
  indent: number | 'tab';
  sortKeys: boolean;
}

export interface JsonFormatResult {
  formatted: string;
  lines: number;
}

export interface JsonErrorInfo {
  message: string;
  line: number | null;
  column: number | null;
  snippet: string | null;
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortValue);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortValue((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

export function formatJson(raw: string, options: JsonFormatOptions): JsonFormatResult {
  const parsed: unknown = JSON.parse(raw);
  const source = options.sortKeys ? sortValue(parsed) : parsed;
  const space = options.indent === 'tab' ? '\t' : options.indent;
  const formatted = JSON.stringify(source, null, space) as string;
  return { formatted, lines: formatted.split('\n').length };
}

export function getJsonError(raw: string): JsonErrorInfo {
  try {
    JSON.parse(raw);
    return { message: '', line: null, column: null, snippet: null };
  }
  catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON input.';
    const positionMatch = /position (\d+)/.exec(message);
    if (!positionMatch) {
      return { message, line: null, column: null, snippet: null };
    }
    const position = Number(positionMatch[1]);
    const before = raw.slice(0, position);
    const line = before.split('\n').length;
    const column = position - (before.lastIndexOf('\n') + 1) + 1;
    const snippet = (raw.split('\n')[line - 1] as string | undefined)?.trim() || null;
    return { message, line, column, snippet };
  }
}
