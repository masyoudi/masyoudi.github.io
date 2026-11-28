export interface JsonToTsOptions {
  rootName: string;
  useInterfaces: boolean;
  useExport: boolean;
  indentSize: number;
  useReadonly: boolean;
}

export interface JsonToTsResult {
  code: string;
  declarations: number;
}

interface TypeDef {
  name: string;
  objectLines: string[] | null;
  aliasOf: string | null;
}

interface Ctx {
  defs: TypeDef[];
  used: Set<string>;
  indent: string;
  readonlyPrefix: string;
}

interface ParserState {
  src: string;
  pos: number;
}

const MAX_NESTING_DEPTH = 128;

function positionOf(src: string, pos: number): string {
  const before = src.slice(0, pos);
  const lines = before.split('\n');
  const line = lines.length;
  const col = (lines[lines.length - 1]?.length ?? 0) + 1;
  return `line ${line}, column ${col}`;
}

function parserError(state: ParserState, message: string, at: number = state.pos): Error {
  return new Error(`${message} (${positionOf(state.src, at)}).`);
}

function skipWsAndComments(state: ParserState): void {
  const { src } = state;
  while (state.pos < src.length) {
    const ch = src[state.pos]!;
    if (/\s/.test(ch)) {
      state.pos += 1;
      continue;
    }
    if (ch === '/' && src[state.pos + 1] === '/') {
      state.pos += 2;
      while (state.pos < src.length && src[state.pos] !== '\n') {
        state.pos += 1;
      }
      continue;
    }
    if (ch === '/' && src[state.pos + 1] === '*') {
      const start = state.pos;
      state.pos += 2;
      const end = src.indexOf('*/', state.pos);
      if (end === -1) {
        throw parserError(state, 'Unterminated block comment', start);
      }
      state.pos = end + 2;
      continue;
    }
    break;
  }
}

function readEscape(state: ParserState): string {
  const { src } = state;
  if (state.pos >= src.length) {
    throw parserError(state, 'Unterminated escape sequence');
  }
  const ch = src[state.pos]!;
  state.pos += 1;
  switch (ch) {
    case 'n': return '\n';
    case 'r': return '\r';
    case 't': return '\t';
    case 'b': return '\b';
    case 'f': return '\f';
    case 'v': return '\v';
    case '0': return '\0';
    case '\'': return '\'';
    case '"': return '"';
    case '`': return '`';
    case '\\': return '\\';
    case '\n': return '';
    case '\r':
      if (src[state.pos] === '\n') {
        state.pos += 1;
      }
      return '';
    case 'x': {
      const hex = src.slice(state.pos, state.pos + 2);
      if (!/^[0-9a-fA-F]{2}$/.test(hex)) {
        throw parserError(state, 'Invalid hex escape sequence');
      }
      state.pos += 2;
      return String.fromCharCode(parseInt(hex, 16));
    }
    case 'u': {
      if (src[state.pos] === '{') {
        const end = src.indexOf('}', state.pos + 1);
        if (end === -1) {
          throw parserError(state, 'Unterminated unicode escape sequence');
        }
        const hex = src.slice(state.pos + 1, end);
        if (!/^[0-9a-fA-F]+$/.test(hex)) {
          throw parserError(state, 'Invalid unicode escape sequence');
        }
        const cp = parseInt(hex, 16);
        if (cp > 0x10FFFF) {
          throw parserError(state, 'Unicode code point out of range');
        }
        state.pos = end + 1;
        return String.fromCodePoint(cp);
      }
      const hex = src.slice(state.pos, state.pos + 4);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
        throw parserError(state, 'Invalid unicode escape sequence');
      }
      state.pos += 4;
      return String.fromCharCode(parseInt(hex, 16));
    }
    default:
      return ch;
  }
}

function parseString(state: ParserState, quote: '\'' | '"'): string {
  const { src } = state;
  const start = state.pos;
  state.pos += 1;
  let out = '';
  while (state.pos < src.length) {
    const ch = src[state.pos]!;
    if (ch === quote) {
      state.pos += 1;
      return out;
    }
    if (ch === '\n' || ch === '\r') {
      throw parserError(state, 'Unterminated string literal', start);
    }
    if (ch === '\\') {
      state.pos += 1;
      out += readEscape(state);
      continue;
    }
    out += ch;
    state.pos += 1;
  }
  throw parserError(state, 'Unterminated string literal', start);
}

function parseTemplateLiteral(state: ParserState): string {
  const { src } = state;
  const start = state.pos;
  state.pos += 1;
  let out = '';
  while (state.pos < src.length) {
    const ch = src[state.pos]!;
    if (ch === '`') {
      state.pos += 1;
      return out;
    }
    if (ch === '$' && src[state.pos + 1] === '{') {
      throw parserError(state, 'Template literal interpolation (${...}) is not supported');
    }
    if (ch === '\\') {
      state.pos += 1;
      out += readEscape(state);
      continue;
    }
    out += ch;
    state.pos += 1;
  }
  throw parserError(state, 'Unterminated template literal', start);
}

function parseRegExpLiteral(state: ParserState): RegExp {
  const { src } = state;
  const start = state.pos;
  state.pos += 1;
  let inClass = false;
  let pattern = '';
  while (state.pos < src.length) {
    const ch = src[state.pos]!;
    if (ch === '\n' || ch === '\r') {
      throw parserError(state, 'Unterminated regular expression literal', start);
    }
    if (ch === '\\') {
      if (state.pos + 1 >= src.length) {
        throw parserError(state, 'Unterminated regular expression literal', start);
      }
      pattern += ch + src[state.pos + 1]!;
      state.pos += 2;
      continue;
    }
    if (ch === '[') {
      inClass = true;
    }
    else if (ch === ']') {
      inClass = false;
    }
    else if (ch === '/' && !inClass) {
      state.pos += 1;
      const flagStart = state.pos;
      while (state.pos < src.length && /[a-z]/i.test(src[state.pos]!)) {
        state.pos += 1;
      }
      const flags = src.slice(flagStart, state.pos);
      try {
        return new RegExp(pattern, flags);
      }
      catch (err) {
        throw parserError(state, err instanceof Error ? err.message : 'Invalid regular expression literal', start);
      }
    }
    pattern += ch;
    state.pos += 1;
  }
  throw parserError(state, 'Unterminated regular expression literal', start);
}

function parseNumberOrBigInt(state: ParserState): number | bigint {
  const { src } = state;
  const start = state.pos;
  let sign = 1;
  if (src[state.pos] === '+' || src[state.pos] === '-') {
    if (src[state.pos] === '-') {
      sign = -1;
    }
    state.pos += 1;
    skipWsAndComments(state);
  }

  const rest = src.slice(state.pos);
  if (/^Infinity\b/.test(rest)) {
    state.pos += 8;
    return sign * Number.POSITIVE_INFINITY;
  }
  if (/^NaN\b/.test(rest)) {
    state.pos += 3;
    return Number.NaN;
  }

  const prefixed = /^(?:0[xX][0-9a-fA-F](?:_?[0-9a-fA-F])*|0[bB][01](?:_?[01])*|0[oO][0-7](?:_?[0-7])*)n?/.exec(rest);
  if (prefixed) {
    const token = prefixed[0];
    state.pos += token.length;
    const clean = token.replace(/_/g, '');
    if (clean.endsWith('n')) {
      const value = BigInt(clean.slice(0, -1));
      return sign === -1 ? -value : value;
    }
    return sign * Number(clean);
  }

  const decimal = /^(?:(?:\d(?:_?\d)*\.(?:\d(?:_?\d)*)?|\.\d(?:_?\d)*|\d(?:_?\d)*)(?:[eE][+-]?\d(?:_?\d)*)?n?)/.exec(rest);
  if (!decimal) {
    throw parserError(state, 'Invalid numeric literal', start);
  }
  const token = decimal[0];
  state.pos += token.length;
  const clean = token.replace(/_/g, '');
  if (clean.endsWith('n')) {
    if (clean.includes('.') || clean.includes('e') || clean.includes('E')) {
      throw parserError(state, 'BigInt literal cannot have a decimal point or exponent', start);
    }
    const value = BigInt(clean.slice(0, -1));
    return sign === -1 ? -value : value;
  }
  const num = Number(clean);
  if (Number.isNaN(num)) {
    throw parserError(state, 'Invalid numeric literal', start);
  }
  return sign * num;
}

function parseNewExpression(state: ParserState, depth: number): Date | RegExp {
  const start = state.pos;
  state.pos += 3; // consume 'new'
  skipWsAndComments(state);
  const identMatch = /^[A-Za-z_$][\w$]*/.exec(state.src.slice(state.pos));
  if (!identMatch) {
    throw parserError(state, 'Expected constructor name after \'new\'', start);
  }
  const ctor = identMatch[0];
  state.pos += ctor.length;
  skipWsAndComments(state);

  if (ctor !== 'Date' && ctor !== 'RegExp') {
    throw parserError(state, `Unsupported constructor 'new ${ctor}'. Only static literals (including Date and RegExp) are supported`, start);
  }

  if (state.src[state.pos] === '(') {
    state.pos += 1;
    skipWsAndComments(state);
    while (state.pos < state.src.length && state.src[state.pos] !== ')') {
      parseJsValue(state, depth + 1);
      skipWsAndComments(state);
      if (state.src[state.pos] === ',') {
        state.pos += 1;
        skipWsAndComments(state);
      }
      else if (state.src[state.pos] !== ')') {
        throw parserError(state, `Expected ',' or ')' in new ${ctor}(...)`);
      }
    }
    if (state.src[state.pos] !== ')') {
      throw parserError(state, `Unterminated new ${ctor}(...)`, start);
    }
    state.pos += 1;
  }

  return ctor === 'Date' ? new Date(0) : new RegExp('');
}

function parseObject(state: ParserState, depth: number): Record<string, unknown> {
  const { src } = state;
  const start = state.pos;
  state.pos += 1; // consume '{'
  skipWsAndComments(state);

  const obj: Record<string, unknown> = {};

  while (state.pos < src.length && src[state.pos] !== '}') {
    const keyStart = state.pos;
    const ch = src[state.pos]!;
    let key: string;

    if (ch === '\'' || ch === '"') {
      key = parseString(state, ch);
    }
    else if (ch === '.' && src.slice(state.pos, state.pos + 3) === '...') {
      throw parserError(state, 'Spread syntax (...) is not supported', keyStart);
    }
    else if (ch === '[') {
      throw parserError(state, 'Computed property keys are not supported', keyStart);
    }
    else if (/\d/.test(ch) || (ch === '.' && /\d/.test(src[state.pos + 1] ?? ''))) {
      const numKey = parseNumberOrBigInt(state);
      key = String(numKey);
    }
    else {
      const ident = /^[A-Za-z_$][\w$]*/.exec(src.slice(state.pos));
      if (!ident) {
        throw parserError(state, `Expected property name, found '${ch}'`, keyStart);
      }
      key = ident[0];
      state.pos += key.length;
    }

    skipWsAndComments(state);

    if (src[state.pos] === '(') {
      throw parserError(state, `Object method '${key}(...)' is not supported. Only static data properties can be converted`, keyStart);
    }
    if (src[state.pos] !== ':') {
      if (src[state.pos] === ',' || src[state.pos] === '}') {
        throw parserError(state, `Shorthand property '${key}' has no value. Provide an explicit value like '${key}: ...'`, keyStart);
      }
      throw parserError(state, `Expected ':' after property name '${key}'`);
    }
    state.pos += 1; // consume ':'

    const value = parseJsValue(state, depth + 1);
    Object.defineProperty(obj, key, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });

    skipWsAndComments(state);
    if (src[state.pos] === ',') {
      state.pos += 1;
      skipWsAndComments(state);
      continue;
    }
    if (src[state.pos] !== '}') {
      throw parserError(state, 'Expected \',\' or \'}\' in object literal');
    }
  }

  if (src[state.pos] !== '}') {
    throw parserError(state, 'Unterminated object literal', start);
  }
  state.pos += 1;
  return obj;
}

function parseArray(state: ParserState, depth: number): unknown[] {
  const { src } = state;
  const start = state.pos;
  state.pos += 1; // consume '['
  skipWsAndComments(state);

  const items: unknown[] = [];

  while (state.pos < src.length && src[state.pos] !== ']') {
    if (src.slice(state.pos, state.pos + 3) === '...') {
      throw parserError(state, 'Spread syntax (...) is not supported');
    }
    items.push(parseJsValue(state, depth + 1));
    skipWsAndComments(state);
    if (src[state.pos] === ',') {
      state.pos += 1;
      skipWsAndComments(state);
      continue;
    }
    if (src[state.pos] !== ']') {
      throw parserError(state, 'Expected \',\' or \']\' in array literal');
    }
  }

  if (src[state.pos] !== ']') {
    throw parserError(state, 'Unterminated array literal', start);
  }
  state.pos += 1;
  return items;
}

function parseJsValue(state: ParserState, depth: number): unknown {
  if (depth > MAX_NESTING_DEPTH) {
    throw parserError(state, `Input nesting exceeds maximum depth of ${MAX_NESTING_DEPTH}`);
  }
  skipWsAndComments(state);
  const { src } = state;
  if (state.pos >= src.length) {
    throw parserError(state, 'Unexpected end of input');
  }

  const ch = src[state.pos]!;
  if (ch === '{') {
    return parseObject(state, depth);
  }
  if (ch === '[') {
    return parseArray(state, depth);
  }
  if (ch === '\'' || ch === '"') {
    return parseString(state, ch);
  }
  if (ch === '`') {
    return parseTemplateLiteral(state);
  }
  if (ch === '/') {
    return parseRegExpLiteral(state);
  }
  if (ch === '+' || ch === '-' || /\d/.test(ch) || (ch === '.' && /\d/.test(src[state.pos + 1] ?? ''))) {
    return parseNumberOrBigInt(state);
  }

  const ident = /^[A-Za-z_$][\w$]*/.exec(src.slice(state.pos));
  if (ident) {
    const word = ident[0];
    if (word === 'new' && /\s/.test(src[state.pos + 3] ?? '')) {
      return parseNewExpression(state, depth);
    }
    state.pos += word.length;
    switch (word) {
      case 'true': return true;
      case 'false': return false;
      case 'null': return null;
      case 'undefined': return undefined;
      case 'NaN': return Number.NaN;
      case 'Infinity': return Number.POSITIVE_INFINITY;
      default:
        throw parserError(state, `Unsupported identifier '${word}'. Only static JSON or JavaScript literals are supported`, state.pos - word.length);
    }
  }

  throw parserError(state, `Unexpected token '${ch}'`);
}

function stripLeadingDeclaration(state: ParserState): void {
  const rest = state.src.slice(state.pos);
  const prefix = /^(?:export\s+default\s+|export\s+(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*|(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*=\s*|module\.exports\s*=\s*)/.exec(rest);
  if (prefix) {
    state.pos += prefix[0].length;
  }
}

export function parseJsonOrJsObject(raw: string): unknown {
  try {
    return JSON.parse(raw);
  }
  catch {
    // Fall back to safe static JavaScript object/literal parser (never executes code)
  }

  const state: ParserState = { src: raw, pos: 0 };
  skipWsAndComments(state);
  stripLeadingDeclaration(state);
  skipWsAndComments(state);

  let wrappedParens = false;
  if (state.src[state.pos] === '(') {
    wrappedParens = true;
    state.pos += 1;
  }

  const value = parseJsValue(state, 0);
  skipWsAndComments(state);

  if (wrappedParens) {
    if (state.src[state.pos] !== ')') {
      throw parserError(state, 'Expected closing \')\'');
    }
    state.pos += 1;
    skipWsAndComments(state);
  }

  const asConst = /^as\s+const\b/.exec(state.src.slice(state.pos));
  if (asConst) {
    state.pos += asConst[0].length;
    skipWsAndComments(state);
  }

  if (state.src[state.pos] === ';') {
    state.pos += 1;
    skipWsAndComments(state);
  }

  if (state.pos < state.src.length) {
    throw parserError(state, `Unexpected token '${state.src[state.pos]}'`);
  }

  return value;
}

function toPascalCase(raw: string): string {
  const words = raw.replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return 'Root';
  }
  const base = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
  if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(base)) {
    return base;
  }
  return `Type${base}`;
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

function formatKey(key: string, readonlyPrefix: string): string {
  const shown = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
  return `${readonlyPrefix}${shown}`;
}

function inferType(value: unknown, suggest: string, ctx: Ctx): string {
  if (value === null) {
    return 'null';
  }
  if (value === undefined) {
    return 'undefined';
  }
  if (value instanceof Date) {
    return 'Date';
  }
  if (value instanceof RegExp) {
    return 'RegExp';
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return 'unknown[]';
    }
    const seen: string[] = [];
    for (const item of value) {
      const t = inferType(item, `${suggest}Item`, ctx);
      if (!seen.includes(t)) {
        seen.push(t);
      }
    }
    const union = seen.length === 1 ? seen[0] as string : seen.join(' | ');
    return seen.length === 1 ? `${union}[]` : `(${union})[]`;
  }
  const kind = typeof value;
  if (kind === 'string' || kind === 'number' || kind === 'boolean' || kind === 'bigint') {
    return kind;
  }
  if (kind !== 'object') {
    return 'unknown';
  }
  const record = value as Record<string, unknown>;
  const name = uniqueName(toPascalCase(suggest), ctx.used);
  const lines = Object.keys(record).map((key) => {
    const child = inferType(record[key], key, ctx);
    return `${ctx.indent}${formatKey(key, ctx.readonlyPrefix)}: ${child};`;
  });
  ctx.defs.push({ name, objectLines: lines, aliasOf: null });
  return name;
}

export function convertJsonToTs(raw: string, options: JsonToTsOptions): JsonToTsResult {
  const value: unknown = parseJsonOrJsObject(raw);
  const ctx: Ctx = {
    defs: [],
    used: new Set<string>(),
    indent: ' '.repeat(Math.min(8, Math.max(1, options.indentSize))),
    readonlyPrefix: options.useReadonly ? 'readonly ' : ''
  };
  const rootBase = toPascalCase(options.rootName.trim() === '' ? 'Root' : options.rootName);
  const before = ctx.defs.length;
  const rootType = inferType(value, rootBase, ctx);
  const exp = options.useExport ? 'export ' : '';
  const keyword = options.useInterfaces ? 'interface' : 'type';

  if (ctx.defs.length > before && (ctx.defs[ctx.defs.length - 1] as TypeDef).name === rootType) {
    const root = ctx.defs.pop() as TypeDef;
    const head = options.useInterfaces
      ? `${exp}interface ${root.name} {\n${(root.objectLines as string[]).join('\n')}\n}`
      : `${exp}type ${root.name} = {\n${(root.objectLines as string[]).join('\n')}\n};`;
    const rest = ctx.defs.map((d) => keyword === 'interface'
      ? `${exp}interface ${d.name} {\n${(d.objectLines as string[]).join('\n')}\n}`
      : `${exp}type ${d.name} = {\n${(d.objectLines as string[]).join('\n')}\n};`);
    return { code: [head, ...rest].join('\n\n'), declarations: rest.length + 1 };
  }

  const aliasName = uniqueName(rootBase, ctx.used);
  const head = `${exp}type ${aliasName} = ${rootType};`;
  const rest = ctx.defs.map((d) => keyword === 'interface'
    ? `${exp}interface ${d.name} {\n${(d.objectLines as string[]).join('\n')}\n}`
    : `${exp}type ${d.name} = {\n${(d.objectLines as string[]).join('\n')}\n};`);
  return { code: [head, ...rest].join('\n\n'), declarations: rest.length + 1 };
}
