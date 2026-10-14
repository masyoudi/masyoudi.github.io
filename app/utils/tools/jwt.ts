export interface JwtClaims {
  exp?: unknown;
  iat?: unknown;
  nbf?: unknown;
  iss?: unknown;
  aud?: unknown;
  sub?: unknown;
  [key: string]: unknown;
}

export interface JwtDecoded {
  header: Record<string, unknown>;
  payload: JwtClaims;
  signaturePresent: boolean;
}

export interface ClaimRow {
  name: string;
  display: string;
}

function base64UrlDecode(segment: string, label: string): string {
  if (segment === '' || !/^[A-Za-z0-9-_]*$/.test(segment)) {
    throw new Error(`${label} is not valid base64url.`);
  }
  const padded = segment + '='.repeat((4 - (segment.length % 4)) % 4);
  const standard = padded.replace(/-/g, '+').replace(/_/g, '/');
  let binary: string;
  try {
    binary = atob(standard);
  }
  catch {
    throw new Error(`${label} is not valid base64url.`);
  }
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  catch {
    throw new Error(`${label} is not valid UTF-8 JSON.`);
  }
}

function parseSegment(segment: string, label: string): Record<string, unknown> {
  const text = base64UrlDecode(segment, label);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  }
  catch {
    throw new Error(`${label} is not valid JSON.`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${label} must be a JSON object.`);
  }
  return parsed as Record<string, unknown>;
}

export function decodeJwt(token: string): JwtDecoded {
  const parts = token.trim().split('.');
  if (parts.length !== 3) {
    throw new Error('A JWT has three dot-separated segments. This input does not.');
  }
  const [headerSegment, payloadSegment, signatureSegment] = parts as [string, string, string];
  return {
    header: parseSegment(headerSegment, 'Header'),
    payload: parseSegment(payloadSegment, 'Payload') as JwtClaims,
    signaturePresent: signatureSegment !== ''
  };
}

function formatEpoch(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }
  const date = new Date(value * 1000);
  if (Number.isNaN(date.valueOf())) {
    return null;
  }
  return date.toUTCString();
}

function formatValue(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }
  return JSON.stringify(value) as string;
}

export function describeClaims(payload: JwtClaims, now: number = Date.now()): ClaimRow[] {
  const rows: ClaimRow[] = [];
  const expText = formatEpoch(payload.exp);
  if (expText !== null) {
    const expired = (payload.exp as number) * 1000 < now;
    rows.push({ name: 'exp (expires)', display: expired ? `${expText} (expired)` : expText });
  }
  const iatText = formatEpoch(payload.iat);
  if (iatText !== null) {
    rows.push({ name: 'iat (issued)', display: iatText });
  }
  const nbfText = formatEpoch(payload.nbf);
  if (nbfText !== null) {
    const active = (payload.nbf as number) * 1000 <= now;
    rows.push({ name: 'nbf (not before)', display: active ? nbfText : `${nbfText} (not yet valid)` });
  }
  for (const key of ['iss', 'aud', 'sub', 'jti']) {
    if (payload[key] !== undefined) {
      rows.push({ name: key, display: formatValue(payload[key]) });
    }
  }
  return rows;
}
