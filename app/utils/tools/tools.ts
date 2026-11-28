export type ToolGroup = 'json' | 'encoding' | 'inspect' | 'media';

export interface ToolGroupInfo {
  id: ToolGroup;
  name: string;
  blurb: string;
  icon: string;
}

export interface ToolEntry {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  group: ToolGroup;
}

export const toolGroups: ToolGroupInfo[] = [
  { id: 'json', name: 'JSON', blurb: 'Validate JSON and turn it into code, or code back into JSON.', icon: 'ph:brackets-curly-bold' },
  { id: 'encoding', name: 'Text Encoding', blurb: 'Encode text for transport, generate IDs, and create test strings.', icon: 'ph:hash-bold' },
  { id: 'inspect', name: 'Inspect & Test', blurb: 'Decode tokens, inspect timestamps, and test patterns locally.', icon: 'ph:magnifying-glass-bold' },
  { id: 'media', name: 'Media', blurb: 'Compress, resize, extract palettes, encode, and build favicons.', icon: 'ph:image-bold' }
];

export const tools: ToolEntry[] = [
  {
    slug: 'json-to-typescript',
    name: 'JSON to TypeScript',
    tagline: 'Paste JSON or a JS object, get interfaces or types.',
    description: 'Paste a JSON or JavaScript object sample and get TypeScript declarations with your choice of interface or type, root name, and indentation. Empty arrays become unknown[] and null stays null, because a single sample cannot prove more.',
    group: 'json'
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    tagline: 'Validate and pretty-print JSON.',
    description: 'A formatter that validates a JSON document, prints it with readable indentation, and points at the exact position of syntax errors.',
    group: 'json'
  },
  {
    slug: 'go-struct-json',
    name: 'Go Struct and JSON',
    tagline: 'Convert Go structs and JSON both ways.',
    description: 'A converter that turns a JSON sample into Go structs with tags, or a Go struct into a JSON sample. Simple structs only; limits are listed on the page.',
    group: 'json'
  },
  {
    slug: 'rust-serde',
    name: 'Rust Serde Struct and JSON',
    tagline: 'Convert serde structs and JSON both ways.',
    description: 'A converter that turns a JSON sample into serde structs, or a serde struct into a JSON sample. Simple structs and unit-only enums; limits are listed on the page.',
    group: 'json'
  },
  {
    slug: 'base64',
    name: 'Base64 Encode and Decode',
    tagline: 'Convert text to Base64 and back.',
    description: 'An encoder that converts plain text to Base64 and decodes Base64 back to text, with clear errors for malformed input.',
    group: 'encoding'
  },
  {
    slug: 'url-encode',
    name: 'URL Encode and Decode',
    tagline: 'Encode query strings safely.',
    description: 'An encoder that percent-encodes text for URLs and decodes it back, handling full strings and single query components.',
    group: 'encoding'
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator and Inspector',
    tagline: 'Generate and inspect v4, v7, and nil UUIDs.',
    description: 'A generator and inspector that produces cryptographically secure random v4 UUIDs, time-ordered v7 UUIDs, or batches with custom formatting, and validates any pasted UUID against RFC 9562 with timestamp extraction. Limits are listed on the page.',
    group: 'encoding'
  },
  {
    slug: 'random-text',
    name: 'Random Text and String Generator',
    tagline: 'Generate random strings, tokens, and dummy text with custom length and count.',
    description: 'A generator that creates cryptographically secure random alphanumeric strings, tokens, passwords, and customizable mock text or Lorem Ipsum paragraphs with exact length and count controls. Limits are listed on the page.',
    group: 'encoding'
  },
  {
    slug: 'jwt-decoder',
    name: 'JWT Decoder',
    tagline: 'Read a token header and payload.',
    description: 'A decoder that reads a JSON Web Token header and payload with claim dates in plain words. It decodes only and never verifies the signature.',
    group: 'inspect'
  },
  {
    slug: 'regex-tester',
    name: 'Regex Tester',
    tagline: 'Test JavaScript regex with live matches.',
    description: 'A tester that matches a JavaScript regular expression against sample text, lists groups, and previews replacements. Limits are listed on the page.',
    group: 'inspect'
  },
  {
    slug: 'timestamp-converter',
    name: 'Unix Timestamp & Date Inspector',
    tagline: 'Inspect timestamps and convert dates both ways.',
    description: 'A converter and inspector that turns Unix epoch timestamps into UTC and local dates with automatic precision detection (seconds, milliseconds, microseconds, nanoseconds), relative time, and calendar breakdowns. Limits are listed on the page.',
    group: 'inspect'
  },
  {
    slug: 'json-yaml',
    name: 'JSON and YAML',
    tagline: 'Convert JSON and YAML both ways.',
    description: 'A converter that turns JSON into YAML and YAML back into JSON, including multi-document files. Limits are listed on the page.',
    group: 'json'
  },
  {
    slug: 'image-compress',
    name: 'Image Compression',
    tagline: 'Shrink images by quality or size.',
    description: 'A compressor that lowers image quality or dimensions and shows honest before and after sizes. Limits are listed on the page.',
    group: 'media'
  },
  {
    slug: 'favicon-generator',
    name: 'Favicon Generator',
    tagline: 'One image or SVG to favicon.ico, SVG, and touch icon.',
    description: 'A generator that turns an SVG or raster image into a multi-size favicon.ico, an Apple touch icon, an optional favicon.svg, and the HTML snippet. Limits are listed on the page.',
    group: 'media'
  },
  {
    slug: 'image-to-base64',
    name: 'Image to Base64',
    tagline: 'Images as embeddable data URIs.',
    description: 'An encoder that turns an image into a Base64 data URI for CSS or HTML, with honest size overhead. Limits are listed on the page.',
    group: 'media'
  },
  {
    slug: 'color-palette',
    name: 'Color Palette Extractor',
    tagline: 'Dominant colors with one-click hex.',
    description: 'An extractor that pulls dominant colors from an image with shares and copies. Limits are listed on the page.',
    group: 'media'
  },
  {
    slug: 'image-resize',
    name: 'Image Resize',
    tagline: 'Exact dimensions with live preview.',
    description: 'A resizer with draggable corners, aspect lock, and exact dimensions. Limits are listed on the page.',
    group: 'media'
  }
];

export function toolsInGroup(group: ToolGroup): ToolEntry[] {
  return tools.filter((t) => t.group === group);
}
