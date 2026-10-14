export type UrlDirection = 'encode' | 'decode';
export type UrlScope = 'full' | 'component';

export function urlEncode(text: string, scope: UrlScope): string {
  return scope === 'full' ? encodeURI(text) : encodeURIComponent(text);
}

export function urlDecode(text: string, scope: UrlScope): string {
  try {
    return scope === 'full' ? decodeURI(text) : decodeURIComponent(text);
  }
  catch {
    throw new Error('Not valid percent-encoding. Every % must be followed by two hexadecimal digits.');
  }
}
