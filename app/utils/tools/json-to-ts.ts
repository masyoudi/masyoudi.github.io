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
  if (kind === 'string' || kind === 'number' || kind === 'boolean') {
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
  const value: unknown = JSON.parse(raw);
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
