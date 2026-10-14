import { parseAllDocuments, stringify } from 'yaml';
import { getJsonError } from './json-formatter';

export interface YamlConvertResult {
  output: string;
  documents: number;
}

export class YamlConvertError extends Error {
  line: number | null;
  column: number | null;
  snippet: string | null;
  doc: number | null;

  constructor(message: string, options: { line?: number | null; column?: number | null; snippet?: string | null; doc?: number | null } = {}) {
    super(message);
    this.name = 'YamlConvertError';
    this.line = options.line ?? null;
    this.column = options.column ?? null;
    this.snippet = options.snippet ?? null;
    this.doc = options.doc ?? null;
  }
}

interface YamlPosition {
  linePos?: Array<{ line: number; col: number }>;
}

function snippetOf(raw: string, line: number | null): string | null {
  if (line === null) {
    return null;
  }
  return (raw.split('\n')[line - 1] as string | undefined)?.trim() || null;
}

function asError(err: unknown, raw: string, doc: number | null): YamlConvertError {
  const message = err instanceof Error ? err.message.split('\n')[0] as string : 'Invalid YAML.';
  const pos = (err as YamlPosition).linePos?.[0];
  const line = pos?.line ?? null;
  return new YamlConvertError(message, { line, column: pos?.col ?? null, snippet: snippetOf(raw, line), doc });
}

export function jsonToYaml(raw: string, indent: number): YamlConvertResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  }
  catch {
    const info = getJsonError(raw);
    throw new YamlConvertError(info.message, { line: info.line, column: info.column, snippet: info.snippet });
  }
  return { output: stringify(parsed, { indent }), documents: 1 };
}

export function yamlToJson(raw: string): YamlConvertResult {
  let docs;
  try {
    docs = parseAllDocuments(raw);
  }
  catch (err) {
    throw asError(err, raw, null);
  }
  if (docs.length === 0) {
    throw new YamlConvertError('No YAML content found.');
  }
  const values: unknown[] = docs.map((doc, i) => {
    if (doc.errors.length > 0) {
      throw asError(doc.errors[0], raw, i + 1);
    }
    try {
      return doc.toJSON();
    }
    catch (err) {
      throw asError(err, raw, i + 1);
    }
  });
  const output = values.length === 1
    ? JSON.stringify(values[0], null, 2) as string
    : JSON.stringify(values, null, 2) as string;
  return { output, documents: values.length };
}
