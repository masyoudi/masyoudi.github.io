export type GoDirection = 'jsonToGo' | 'goToJson';

export interface JsonToGoResult {
  code: string;
  structs: number;
}

interface GoDef {
  name: string;
  lines: string[];
}

function toPascalCase(raw: string): string {
  const words = raw.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return 'Root';
  }
  const base = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(base)) {
    return base;
  }
  return `Type${base}`;
}

function toGoFieldName(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+/, '');
  const base = cleaned === '' ? 'Field' : cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return /^[0-9]/.test(base) ? `Field${base}` : base;
}

function uniqueName(base: string, used: Set<string>): string {
  let name = base;
  let n = 2;
  while (used.has(name)) {
    name = `${base}${n}`;
    n += 1;
  }
  used.add(name);
  return name;
}

function inferGoType(value: unknown, suggest: string, defs: GoDef[], used: Set<string>): string {
  if (value === null) {
    return 'any';
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '[]any';
    }
    const first = inferGoType(value[0], suggest, defs, used);
    const uniform = (value as unknown[]).every((item) => inferGoType(item, suggest, defs, used) === first);
    return uniform ? `[]${first}` : '[]any';
  }
  const kind = typeof value;
  if (kind === 'string') {
    return 'string';
  }
  if (kind === 'boolean') {
    return 'bool';
  }
  if (kind === 'number') {
    return Number.isInteger(value as number) ? 'int' : 'float64';
  }
  if (kind !== 'object') {
    return 'any';
  }
  const record = value as Record<string, unknown>;
  const name = uniqueName(toPascalCase(suggest), used);
  const lines = Object.keys(record).map((key) => {
    const child = inferGoType(record[key], key, defs, used);
    return `\t${toGoFieldName(key)} ${child} \`json:"${key}"\``;
  });
  defs.push({ name, lines });
  return name;
}

export function jsonToGo(raw: string, rootName: string): JsonToGoResult {
  const value: unknown = JSON.parse(raw);
  const defs: GoDef[] = [];
  const used = new Set<string>();
  const before = defs.length;
  const rootType = inferGoType(value, rootName.trim() === '' ? 'Root' : rootName, defs, used);
  if (defs.length > before && (defs[defs.length - 1] as GoDef).name === rootType) {
    const head = defs.pop() as GoDef;
    defs.unshift(head);
  }
  else {
    defs.unshift({ name: uniqueName(toPascalCase(rootName.trim() === '' ? 'Root' : rootName), used), lines: [] });
    const alias = defs[0] as GoDef;
    alias.lines.push(`\tValue ${rootType} \`json:"value"\``);
  }
  const code = defs.map((d) => `type ${d.name} struct {\n${d.lines.join('\n')}\n}`).join('\n\n');
  return { code, structs: defs.length };
}

interface GoField {
  goType: string;
  jsonName: string | null;
  embedded: boolean;
}

interface GoStruct {
  name: string;
  fields: GoField[];
  embedded: string[];
}

function stripLineComment(line: string): string {
  let inTick = false;
  let inStr = false;
  for (let i = 0; i < line.length - 1; i += 1) {
    const ch = line[i];
    if (ch === '`' && !inStr) {
      inTick = !inTick;
    }
    else if (ch === '"' && !inTick) {
      inStr = !inStr;
    }
    else if (ch === '/' && line[i + 1] === '/' && !inTick && !inStr) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseTag(raw: string | undefined, fieldName: string): string | null {
  if (raw === undefined) {
    return fieldName;
  }
  const match = /json:"([^"]*)"/.exec(raw);
  if (!match) {
    return fieldName;
  }
  const name = (match[1] as string).split(',')[0] as string;
  if (name === '-') {
    return null;
  }
  return name === '' ? fieldName : name;
}

const UNSUPPORTED_FIELD = /func\(|chan\s|<- |struct\s*\{/;

function parseStructBody(name: string, body: string): GoStruct {
  const fields: GoField[] = [];
  const embedded: string[] = [];
  const lines = body.split('\n');
  lines.forEach((rawLine, index) => {
    const line = stripLineComment(rawLine).trim();
    if (line === '') {
      return;
    }
    const lineNo = index + 1;
    const embeddedMatch = /^(\*?)([A-Za-z_][A-Za-z0-9_.]*)$/.exec(line);
    if (embeddedMatch) {
      embedded.push((embeddedMatch[2] as string).split('.').pop() as string);
      return;
    }
    const fieldMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s+(.+?)\s*(?:`([^`]*)`)?$/.exec(line);
    if (!fieldMatch) {
      throw new Error(`Struct ${name}, line ${lineNo}: only simple 'Name Type' fields are supported.`);
    }
    const fieldName = fieldMatch[1] as string;
    const goType = (fieldMatch[2] as string).trim();
    if (goType.includes(',')) {
      throw new Error(`Struct ${name}, line ${lineNo}: combined declarations like 'A, B int' are not supported.`);
    }
    if (UNSUPPORTED_FIELD.test(goType)) {
      throw new Error(`Struct ${name}, line ${lineNo}: type '${goType}' is not supported.`);
    }
    fields.push({ goType, jsonName: parseTag(fieldMatch[3], fieldName), embedded: false });
  });
  return { name, fields, embedded };
}

function extractStructs(source: string): GoStruct[] {
  if (source.includes('/*')) {
    throw new Error('Block comments are not supported. Remove /* */ first.');
  }
  const structs: GoStruct[] = [];
  const typeRe = /type\s+([A-Za-z_][A-Za-z0-9_]*)\s*(\[[^\]]*\])?\s*struct\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = typeRe.exec(source)) !== null) {
    const name = match[1] as string;
    if (match[2] !== undefined) {
      throw new Error(`Struct ${name} uses generics, which are not supported.`);
    }
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < source.length && depth > 0) {
      if (source[i] === '{') {
        depth += 1;
      }
      else if (source[i] === '}') {
        depth -= 1;
      }
      i += 1;
    }
    if (depth !== 0) {
      throw new Error(`Struct ${name} has unbalanced braces.`);
    }
    structs.push(parseStructBody(name, source.slice(match.index + match[0].length, i - 1)));
    typeRe.lastIndex = i;
  }
  if (structs.length === 0) {
    throw new Error('No struct definition found. Expected type Name struct { ... }.');
  }
  return structs;
}

const INT_TYPES = new Set(['int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'uintptr', 'byte', 'rune']);
const FLOAT_TYPES = new Set(['float32', 'float64']);

function sampleOf(goType: string, structs: Map<string, GoStruct>, visiting: Set<string>, fieldLabel: string): unknown {
  const type = goType.replace(/\s+/g, '');
  if (type.startsWith('*')) {
    return sampleOf(type.slice(1), structs, visiting, fieldLabel);
  }
  if (type.startsWith('[]')) {
    return [sampleOf(type.slice(2), structs, visiting, fieldLabel)];
  }
  const arrayMatch = /^\[(\d+)\](.+)$/.exec(type);
  if (arrayMatch) {
    return [sampleOf(arrayMatch[2] as string, structs, visiting, fieldLabel)];
  }
  const mapMatch = /^map\[(.+)\](.+)$/.exec(type);
  if (mapMatch) {
    if (mapMatch[1] !== 'string') {
      throw new Error(`Field '${fieldLabel}' uses map with non-string keys, which JSON cannot represent.`);
    }
    return { key: sampleOf(mapMatch[2] as string, structs, visiting, fieldLabel) };
  }
  if (type === 'string') {
    return 'string';
  }
  if (type === 'bool') {
    return true;
  }
  if (INT_TYPES.has(type) || type === 'json.Number') {
    return 42;
  }
  if (FLOAT_TYPES.has(type)) {
    return 3.14;
  }
  if (type === 'any' || type === 'interface{}') {
    return null;
  }
  if (type === 'time.Time') {
    return '2024-01-02T15:04:05Z';
  }
  if (type === 'time.Duration') {
    return 3600000000000;
  }
  if (type === 'complex64' || type === 'complex128') {
    throw new Error(`Field '${fieldLabel}' uses a complex type, which JSON cannot represent.`);
  }
  if (type.includes('.')) {
    throw new Error(`Field '${fieldLabel}' uses external type '${type}', which is not supported.`);
  }
  const nested = structs.get(type);
  if (!nested) {
    throw new Error(`Field '${fieldLabel}' uses unknown type '${type}'.`);
  }
  if (visiting.has(type)) {
    return null;
  }
  visiting.add(type);
  const obj = sampleObject(nested, structs, visiting);
  visiting.delete(type);
  return obj;
}

function sampleObject(struct: GoStruct, structs: Map<string, GoStruct>, visiting: Set<string>): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const field of struct.fields) {
    if (field.jsonName === null) {
      continue;
    }
    obj[field.jsonName] = sampleOf(field.goType, structs, visiting, `${struct.name}.${field.jsonName}`);
  }
  for (const emb of struct.embedded) {
    const embStruct = structs.get(emb.replace(/^\*/, ''));
    if (embStruct && !visiting.has(embStruct.name)) {
      Object.assign(obj, sampleObject(embStruct, structs, visiting));
    }
  }
  return obj;
}

export function listGoStructs(source: string): string[] {
  return extractStructs(source).map((s) => s.name);
}

export function goToJson(source: string, rootName?: string): string {
  const structs = extractStructs(source);
  const byName = new Map(structs.map((s) => [s.name, s]));
  const wanted = (rootName ?? '').trim();
  const root = wanted === '' ? (structs[0] as GoStruct) : byName.get(wanted);
  if (!root) {
    throw new Error(`Struct '${wanted}' not found in this source.`);
  }
  const visiting = new Set<string>([root.name]);
  return JSON.stringify(sampleObject(root, byName, visiting), null, 2) as string;
}
