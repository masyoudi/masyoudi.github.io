export type Base64Direction = 'encode' | 'decode';

export function base64Encode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function base64Decode(input: string): string {
  const clean = input.replace(/\s+/g, '');
  if (clean === '') {
    return '';
  }
  if (clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) {
    throw new Error('Not valid Base64. Use only A-Z, a-z, 0-9, +, /, and up to two = padding characters.');
  }
  let binary: string;
  try {
    binary = atob(clean);
  }
  catch {
    throw new Error('Not valid Base64. The input could not be decoded.');
  }
  const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  catch {
    throw new Error('Decoded bytes are not valid UTF-8 text.');
  }
}
