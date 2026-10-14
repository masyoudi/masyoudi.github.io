export type RustDirection = 'jsonToRust' | 'rustToJson';

export interface JsonToRustResult {
  code: string;
  structs: number;
}

interface RustDef {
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

function toSnakeCase(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9]+/g, '_');
  const snake = cleaned.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2').toLowerCase().replace(/^_+|_+$/g, '');
  const base = snake === '' ? 'field' : snake;
  return /^[0-9]/.test(base) ? `field_${base}` : base;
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

function inferRustType(value: unknown, suggest: string, defs: RustDef[], used: Set<string>): string {
  if (value === null) {
    return 'serde_json::Value';
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return 'Vec<serde_json::Value>';
    }
    const first = inferRustType(value[0], suggest, defs, used);
    const uniform = (value as unknown[]).every((item) => inferRustType(item, suggest, defs, used) === first);
    return uniform ? `Vec<${first}>` : 'Vec<serde_json::Value>';
  }
  const kind = typeof value;
  if (kind === 'string') {
    return 'String';
  }
  if (kind === 'boolean') {
    return 'bool';
  }
  if (kind === 'number') {
    return Number.isInteger(value as number) ? 'i64' : 'f64';
  }
  if (kind !== 'object') {
    return 'serde_json::Value';
  }
  const record = value as Record<string, unknown>;
  const name = uniqueName(toPascalCase(suggest), used);
  const usedFields = new Set<string>();
  const lines = Object.keys(record).map((key) => {
    let field = toSnakeCase(key);
    let n = 2;
    while (usedFields.has(field)) {
      field = `${toSnakeCase(key)}${n}`;
      n += 1;
    }
    usedFields.add(field);
    const child = inferRustType(record[key], key, defs, used);
    const rename = field === key ? '' : `    #[serde(rename = "${key}")]\n`;
    return `${rename}    pub ${field}: ${child},`;
  });
  defs.push({ name, lines });
  return name;
}

export function jsonToRust(raw: string, rootName: string): JsonToRustResult {
  const value: unknown = JSON.parse(raw);
  const defs: RustDef[] = [];
  const used = new Set<string>();
  const before = defs.length;
  const rootType = inferRustType(value, rootName.trim() === '' ? 'Root' : rootName, defs, used);
  if (defs.length > before && (defs[defs.length - 1] as RustDef).name === rootType) {
    const head = defs.pop() as RustDef;
    defs.unshift(head);
  }
  else {
    const alias = uniqueName(toPascalCase(rootName.trim() === '' ? 'Root' : rootName), used);
    defs.unshift({ name: alias, lines: [`    pub value: ${rootType},`] });
  }
  const code = defs.map((d) => `#[derive(Debug, Serialize, Deserialize)]\npub struct ${d.name} {\n${d.lines.join('\n')}\n}`).join('\n\n');
  return { code, structs: defs.length };
}

interface RustField {
  rustType: string;
  jsonName: string | null;
  flatten: boolean;
}

interface RustStruct {
  name: string;
  fields: RustField[];
}

function stripLineComment(line: string): string {
  let inStr = false;
  for (let i = 0; i < line.length - 1; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inStr = !inStr;
    }
    else if (ch === '/' && line[i + 1] === '/' && !inStr) {
      return line.slice(0, i);
    }
  }
  return line;
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of text) {
    if (ch === '{' || ch === '(' || ch === '[' || ch === '<') {
      depth += 1;
    }
    else if (ch === '}' || ch === ')' || ch === ']' || ch === '>') {
      depth -= 1;
    }
    if (ch === separator && depth === 0) {
      parts.push(current);
      current = '';
    }
    else {
      current += ch;
    }
  }
  if (current.trim() !== '') {
    parts.push(current);
  }
  return parts;
}

interface SerdeAttrs {
  rename: string | null;
  skip: boolean;
  flatten: boolean;
}

function parseSerdeAttrs(attrs: string[]): SerdeAttrs {
  const out: SerdeAttrs = { rename: null, skip: false, flatten: false };
  for (const attr of attrs) {
    const inner = attr.trim().replace(/^#\[serde\((.*)\)\]$/s, '$1');
    for (const part of splitTopLevel(inner, ',')) {
      const item = part.trim();
      if (item === 'skip' || item === 'skip_serializing' || item === 'skip_deserializing') {
        out.skip = true;
      }
      else if (item === 'flatten') {
        out.flatten = true;
      }
      else {
        const renameMatch = /^rename\s*=\s*"([^"]*)"$/.exec(item) ?? /^rename\s*\(\s*serialize\s*=\s*"([^"]*)"/.exec(item);
        if (renameMatch) {
          out.rename = renameMatch[1] as string;
        }
      }
    }
  }
  return out;
}

function splitGenericArgs(type: string): string[] {
  const open = type.indexOf('<');
  const close = type.lastIndexOf('>');
  if (open === -1 || close === -1 || close < open) {
    throw new Error(`Malformed generic type '${type}'.`);
  }
  return splitTopLevel(type.slice(open + 1, close), ',').map((s) => s.trim());
}

function matchBraces(source: string, openIndex: number): number {
  let depth = 0;
  let i = openIndex;
  while (i < source.length) {
    if (source[i] === '{') {
      depth += 1;
    }
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
    i += 1;
  }
  throw new Error('Unbalanced braces in source.');
}

interface NamedType {
  kind: 'struct' | 'enum';
  name: string;
  body: string;
}

function extractTypes(source: string): NamedType[] {
  if (source.includes('/*')) {
    throw new Error('Block comments are not supported. Remove /* */ first.');
  }
  const found: NamedType[] = [];
  const re = /(pub\s+)?(struct|enum)\s+([A-Za-z_][A-Za-z0-9_]*)\s*(<[^;{}]*)?\s*(\{|\(|;)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    const kind = match[2] as 'struct' | 'enum';
    const name = match[3] as string;
    if (match[4] !== undefined) {
      throw new Error(`${kind === 'struct' ? 'Struct' : 'Enum'} ${name} uses generics, which are not supported.`);
    }
    if (match[5] !== '{') {
      throw new Error(`${kind === 'struct' ? 'Struct' : 'Enum'} ${name} is not a braced ${kind}. Only braced ${kind}s with named fields are supported.`);
    }
    const openIndex = match.index + match[0].length - 1;
    const closeIndex = matchBraces(source, openIndex);
    found.push({ kind, name, body: source.slice(openIndex + 1, closeIndex) });
    re.lastIndex = closeIndex + 1;
  }
  if (found.length === 0) {
    throw new Error('No struct or enum found. Expected pub struct Name { ... }.');
  }
  return found;
}

function parseStruct(name: string, body: string): RustStruct {
  const fields: RustField[] = [];
  let pendingAttrs: string[] = [];
  let pendingOpen = false;
  for (const rawLine of body.split('\n')) {
    const line = stripLineComment(rawLine).trim();
    if (line === '') {
      continue;
    }
    if (line.startsWith('#[') || pendingOpen) {
      pendingAttrs.push(line);
      const joined = pendingAttrs.join(' ');
      const opens = (joined.match(/\[/g) || []).length + (joined.match(/\(/g) || []).length;
      const closes = (joined.match(/\]/g) || []).length + (joined.match(/\)/g) || []).length;
      pendingOpen = opens > closes;
      continue;
    }
    if (line.startsWith('#[derive')) {
      continue;
    }
    const fieldMatch = /^(pub\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.+)$/.exec(line);
    if (!fieldMatch) {
      throw new Error(`Struct ${name}: only simple 'name: Type' fields are supported. Got '${line}'.`);
    }
    let rustType = (fieldMatch[3] as string).trim();
    if (rustType.endsWith(',')) {
      rustType = rustType.slice(0, -1).trim();
    }
    if (rustType === '') {
      throw new Error(`Struct ${name}: field '${fieldMatch[2]}' has no type.`);
    }
    const attrs = parseSerdeAttrs(pendingAttrs.filter((a) => a.includes('serde')));
    pendingAttrs = [];
    if (attrs.skip) {
      continue;
    }
    fields.push({ rustType, jsonName: attrs.rename ?? toSnakeCase(fieldMatch[2] as string), flatten: attrs.flatten });
  }
  return { name, fields };
}

function parseEnumSample(name: string, body: string): string {
  const variants = splitTopLevel(body, ',').map((v) => v.trim()).filter((v) => v !== '');
  if (variants.length === 0) {
    throw new Error(`Enum ${name} has no variants.`);
  }
  for (const variant of variants) {
    const clean = variant.replace(/^pub\s+/, '');
    if (/[({]/.test(clean)) {
      throw new Error(`Enum ${name} has data-carrying variants, which are not supported. Only unit variants are supported.`);
    }
  }
  return (variants[0] as string).replace(/\s*=\s*.+$/, '').trim();
}

const INT_TYPES = new Set(['i8', 'i16', 'i32', 'i64', 'i128', 'isize', 'u8', 'u16', 'u32', 'u64', 'u128', 'usize']);
const FLOAT_TYPES = new Set(['f32', 'f64']);

function sampleOfType(rustType: string, types: Map<string, NamedType>, visiting: Set<string>, fieldLabel: string): unknown {
  let type = rustType.replace(/\s+/g, '');
  if (type.startsWith('&')) {
    const rest = type.replace(/^&'static/, '').replace(/^&/, '');
    if (rest.startsWith('\'')) {
      throw new Error(`Field '${fieldLabel}' uses a lifetime, which is not supported. Use owned types like String.`);
    }
    type = rest;
  }
  if (type === 'String' || type === 'str' || type === 'char') {
    return type === 'char' ? 'a' : 'string';
  }
  if (type === 'bool') {
    return true;
  }
  if (INT_TYPES.has(type)) {
    return 42;
  }
  if (FLOAT_TYPES.has(type)) {
    return 3.14;
  }
  if (type === 'serde_json::Value' || type === 'Value') {
    return null;
  }
  if (type.startsWith('Option<')) {
    return sampleOfType(splitGenericArgs(type)[0] as string, types, visiting, fieldLabel);
  }
  if (type.startsWith('Vec<') || type.startsWith('HashSet<') || type.startsWith('BTreeSet<')) {
    return [sampleOfType(splitGenericArgs(type)[0] as string, types, visiting, fieldLabel)];
  }
  if (type.startsWith('[')) {
    const close = type.indexOf(']');
    const inner = type.slice(1, close);
    if (inner.includes(';')) {
      return [sampleOfType(inner.split(';')[0] as string, types, visiting, fieldLabel)];
    }
    return [sampleOfType(inner, types, visiting, fieldLabel)];
  }
  if (type.startsWith('HashMap<') || type.startsWith('BTreeMap<') || type.startsWith('IndexMap<')) {
    const args = splitGenericArgs(type);
    if (args[0] !== 'String') {
      throw new Error(`Field '${fieldLabel}' uses a map with non-string keys, which JSON cannot represent.`);
    }
    return { key: sampleOfType(args[1] as string, types, visiting, fieldLabel) };
  }
  if (type.startsWith('Box<') || type.startsWith('Rc<') || type.startsWith('Arc<') || type.startsWith('Cell<') || type.startsWith('RefCell<')) {
    return sampleOfType(splitGenericArgs(type)[0] as string, types, visiting, fieldLabel);
  }
  if (type.startsWith('chrono::DateTime') || type === 'DateTime') {
    return '2024-01-02T15:04:05Z';
  }
  if (/^(fn|dyn|impl|Box<dyn)/.test(type) || type.includes('->') || type.includes('dyn ')) {
    throw new Error(`Field '${fieldLabel}' uses a function or trait type, which is not supported.`);
  }
  if (type.includes('::')) {
    throw new Error(`Field '${fieldLabel}' uses external type '${type}', which is not supported.`);
  }
  const named = types.get(type);
  if (!named) {
    throw new Error(`Field '${fieldLabel}' uses unknown type '${type}'.`);
  }
  if (visiting.has(type)) {
    return null;
  }
  if (named.kind === 'enum') {
    return parseEnumSample(type, named.body);
  }
  visiting.add(type);
  const obj = sampleOfStruct(named, types, visiting);
  visiting.delete(type);
  return obj;
}

function sampleOfStruct(named: NamedType, types: Map<string, NamedType>, visiting: Set<string>): Record<string, unknown> {
  const parsed = parseStruct(named.name, named.body);
  const obj: Record<string, unknown> = {};
  for (const field of parsed.fields) {
    if (field.flatten) {
      const flatType = field.rustType.replace(/\s+/g, '').replace(/^Option<(.+)>$/, '$1').replace(/^Box<(.+)>$/, '$1');
      const flat = types.get(flatType);
      if (!flat || flat.kind !== 'struct' || visiting.has(flatType)) {
        throw new Error(`Field with #[serde(flatten)] must name a local struct. Got '${field.rustType}'.`);
      }
      Object.assign(obj, sampleOfStruct(flat, types, visiting));
      continue;
    }
    obj[field.jsonName as string] = sampleOfType(field.rustType, types, visiting, `${named.name}.${field.jsonName}`);
  }
  return obj;
}

export function listRustStructs(source: string): string[] {
  return extractTypes(source).filter((t) => t.kind === 'struct').map((t) => t.name);
}

export function rustToJson(source: string, rootName?: string): string {
  const found = extractTypes(source);
  const structs = found.filter((t) => t.kind === 'struct');
  if (structs.length === 0) {
    throw new Error('No struct found. Only braced structs can be converted; enums alone are not enough.');
  }
  const byName = new Map(found.map((t) => [t.name, t]));
  const wanted = (rootName ?? '').trim();
  const root = wanted === '' ? (structs[0] as NamedType) : byName.get(wanted);
  if (!root || root.kind !== 'struct') {
    throw new Error(`Struct '${wanted}' not found in this source.`);
  }
  const visiting = new Set<string>([root.name]);
  return JSON.stringify(sampleOfStruct(root, byName, visiting), null, 2) as string;
}
