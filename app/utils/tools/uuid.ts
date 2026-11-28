export type UuidVersionChoice = 'v4' | 'v7' | 'nil';
export type UuidEnclosure = 'none' | 'braces' | 'quotes';

export interface UuidFormatOptions {
  hyphens?: boolean;
  uppercase?: boolean;
  enclosure?: UuidEnclosure;
}

export interface UuidInspection {
  isValid: boolean;
  normalized: string;
  cleanHex: string;
  version: number | null;
  versionName: string;
  variant: string;
  timestamp: Date | null;
  timestampFormatted: string | null;
  isNil: boolean;
  isMax: boolean;
  rawBits: string;
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  // Version 4: set bits 12-15 of time_hi_and_version to 0100
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  // Variant: set bits 6-7 of clock_seq_hi_and_reserved to 10
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  return bytesToUuid(bytes);
}

let lastV7Timestamp = -1;
let lastV7Counter = 0;

export function generateUuidV7(customTimestampMs?: number): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);

  let timestamp: number;
  let counter: number;

  if (customTimestampMs !== undefined) {
    timestamp = customTimestampMs;
    counter = ((bytes[6]! & 0x0f) << 8) | bytes[7]!;
  }
  else {
    const now = Date.now();
    if (now <= lastV7Timestamp) {
      lastV7Counter += 1;
      if (lastV7Counter > 0x0fff) {
        lastV7Timestamp += 1;
        lastV7Counter = 0;
      }
      timestamp = lastV7Timestamp;
    }
    else {
      lastV7Timestamp = now;
      // Seed the 12-bit counter with top bit clear (RFC 9562 Section 6.2) for burst headroom
      lastV7Counter = ((bytes[6]! & 0x07) << 8) | bytes[7]!;
      timestamp = now;
    }
    counter = lastV7Counter;
  }

  // 48-bit timestamp in milliseconds (RFC 9562 Section 5.7)
  bytes[0] = Math.floor(timestamp / 2 ** 40) & 0xff;
  bytes[1] = Math.floor(timestamp / 2 ** 32) & 0xff;
  bytes[2] = Math.floor(timestamp / 2 ** 24) & 0xff;
  bytes[3] = Math.floor(timestamp / 2 ** 16) & 0xff;
  bytes[4] = Math.floor(timestamp / 2 ** 8) & 0xff;
  bytes[5] = timestamp & 0xff;

  // 4-bit version (0111 = 7) + 12-bit monotonic counter (rand_a)
  bytes[6] = 0x70 | ((counter >> 8) & 0x0f);
  bytes[7] = counter & 0xff;

  // 2-bit variant (10) in bits 6-7 of clock_seq_hi_and_reserved
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  return bytesToUuid(bytes);
}

export function generateNilUuid(): string {
  return '00000000-0000-0000-0000-000000000000';
}

function bytesToUuid(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32)
  ].join('-');
}

export function formatUuid(rawUuid: string, options: UuidFormatOptions = {}): string {
  const cleanHex = rawUuid.replace(/[^a-fA-F0-9]/g, '');
  if (cleanHex.length !== 32) {
    return rawUuid;
  }

  let formatted = options.hyphens === false
    ? cleanHex
    : [
        cleanHex.slice(0, 8),
        cleanHex.slice(8, 12),
        cleanHex.slice(12, 16),
        cleanHex.slice(16, 20),
        cleanHex.slice(20, 32)
      ].join('-');

  if (options.uppercase) {
    formatted = formatted.toUpperCase();
  }
  else {
    formatted = formatted.toLowerCase();
  }

  if (options.enclosure === 'braces') {
    return `{${formatted}}`;
  }
  if (options.enclosure === 'quotes') {
    return `"${formatted}"`;
  }

  return formatted;
}

export function generateBatchUuids(
  version: UuidVersionChoice,
  count: number,
  options: UuidFormatOptions = {}
): string[] {
  const safeCount = Math.min(Math.max(1, count), 100);
  const result: string[] = [];

  for (let i = 0; i < safeCount; i++) {
    let raw: string;
    if (version === 'v4') {
      raw = generateUuidV4();
    }
    else if (version === 'v7') {
      raw = generateUuidV7();
    }
    else {
      raw = generateNilUuid();
    }
    result.push(formatUuid(raw, options));
  }

  return result;
}

export function inspectUuid(input: string): UuidInspection {
  const trimmed = input.trim();
  const stripped = trimmed
    .replace(/^urn:uuid:/i, '')
    .replace(/^[{("']|['")}]$/g, '')
    .replace(/[^a-fA-F0-9]/g, '');

  if (stripped.length !== 32) {
    return {
      isValid: false,
      normalized: '',
      cleanHex: stripped,
      version: null,
      versionName: 'Invalid UUID length',
      variant: 'Unknown',
      timestamp: null,
      timestampFormatted: null,
      isNil: false,
      isMax: false,
      rawBits: ''
    };
  }

  const cleanHex = stripped.toLowerCase();
  const normalized = [
    cleanHex.slice(0, 8),
    cleanHex.slice(8, 12),
    cleanHex.slice(12, 16),
    cleanHex.slice(16, 20),
    cleanHex.slice(20, 32)
  ].join('-');

  const isNil = cleanHex === '00000000000000000000000000000000';
  const isMax = cleanHex === 'ffffffffffffffffffffffffffffffff';

  // Version: 4 bits in byte 6 (chars 12 in clean hex)
  const versionDigit = parseInt(cleanHex.charAt(12), 16);
  // Variant: high bits in byte 8 (chars 16 in clean hex)
  const variantDigit = parseInt(cleanHex.charAt(16), 16);

  let variantName: string;
  if (isNil) {
    variantName = 'Nil UUID (RFC 9562)';
  }
  else if (isMax) {
    variantName = 'Max UUID (RFC 9562)';
  }
  else if ((variantDigit & 0x8) === 0) {
    variantName = 'Reserved, NCS backward compatibility';
  }
  else if ((variantDigit & 0xc) === 0x8) {
    variantName = 'RFC 9562 / RFC 4122 (Leach-Salz)';
  }
  else if ((variantDigit & 0xe) === 0xc) {
    variantName = 'Reserved, Microsoft Corporation GUID';
  }
  else {
    variantName = 'Reserved for future definition';
  }

  let versionName: string;
  let timestamp: Date | null = null;

  if (isNil) {
    versionName = 'Nil UUID (All zeros)';
  }
  else if (isMax) {
    versionName = 'Max UUID (All ones)';
  }
  else {
    switch (versionDigit) {
      case 1: {
        versionName = 'Version 1 (Gregorian time & MAC address)';
        // 60-bit timestamp count of 100-ns intervals since 1582-10-15
        const timeLow = cleanHex.slice(0, 8);
        const timeMid = cleanHex.slice(8, 12);
        const timeHi = cleanHex.slice(13, 16); // omit version nibble
        const timeHex = `${timeHi}${timeMid}${timeLow}`;
        try {
          const intervals = BigInt(`0x${timeHex}`);
          const epochOffset1582 = 122192928000000000n; // 100-ns intervals between 1582 and 1970
          const unixMs = Number((intervals - epochOffset1582) / 10000n);
          timestamp = new Date(unixMs);
        }
        catch {
          timestamp = null;
        }
        break;
      }
      case 2:
        versionName = 'Version 2 (DCE Security)';
        break;
      case 3:
        versionName = 'Version 3 (MD5 namespace)';
        break;
      case 4:
        versionName = 'Version 4 (Cryptographically random)';
        break;
      case 5:
        versionName = 'Version 5 (SHA-1 namespace)';
        break;
      case 6:
        versionName = 'Version 6 (Reordered Gregorian time)';
        break;
      case 7: {
        versionName = 'Version 7 (Unix Epoch time-ordered, RFC 9562)';
        // 48-bit timestamp in ms
        const timeHex = cleanHex.slice(0, 12);
        const unixMs = parseInt(timeHex, 16);
        timestamp = new Date(unixMs);
        break;
      }
      case 8:
        versionName = 'Version 8 (Custom experimental)';
        break;
      default:
        versionName = `Version ${versionDigit} (Non-standard)`;
    }
  }

  let timestampFormatted: string | null = null;
  if (timestamp && !Number.isNaN(timestamp.getTime())) {
    timestampFormatted = `${timestamp.toISOString()} (${timestamp.toLocaleString()})`;
  }

  const rawBits = Array.from(cleanHex)
    .map((c) => parseInt(c, 16).toString(2).padStart(4, '0'))
    .join('');

  return {
    isValid: true,
    normalized,
    cleanHex,
    version: isNil || isMax ? null : versionDigit,
    versionName,
    variant: variantName,
    timestamp,
    timestampFormatted,
    isNil,
    isMax,
    rawBits
  };
}
