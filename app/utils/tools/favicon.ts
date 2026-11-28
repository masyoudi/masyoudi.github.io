import { drawImageSmooth, loadImageFile } from './image-compress';
import type { LoadedImage } from './image-compress';

export interface FaviconSource extends LoadedImage {
  svgBlob?: Blob;
}

export interface FaviconPng {
  size: number;
  blob: Blob;
  url: string;
}

export interface FaviconSvg {
  blob: Blob;
  url: string;
}

export interface FaviconSet {
  ico: Blob;
  icoUrl: string;
  pngs: FaviconPng[];
  svg: FaviconSvg | null;
  html: string;
}

export const ICO_SIZES = [16, 32, 48];
export const APPLE_TOUCH_SIZE = 180;

const SVG_MIN_RASTER_SIDE = 512;
const SVG_MAX_RASTER_SIDE = 2048;

export function isSvgFile(file: Pick<File, 'type' | 'name'>): boolean {
  return file.type.toLowerCase().startsWith('image/svg+xml') || /\.svg$/i.test(file.name);
}

const LENGTH_UNIT_TO_PX: Record<string, number> = {
  '': 1,
  'px': 1,
  'pt': 96 / 72,
  'pc': 16,
  'in': 96,
  'cm': 96 / 2.54,
  'mm': 96 / 25.4
};

function parseLengthAttr(raw: string | null): number | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.endsWith('%')) {
    return null;
  }
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|pt|pc|in|cm|mm)?$/i.exec(trimmed);
  if (!match) {
    return null;
  }
  const value = Number(match[1]);
  const factor = LENGTH_UNIT_TO_PX[(match[2] ?? '').toLowerCase()] ?? 1;
  const px = value * factor;
  return Number.isFinite(px) && px > 0 ? px : null;
}

export function normalizeSvgSource(rawSvg: string): string {
  // Strip UTF-8 BOM and leading whitespace (whitespace before <?xml triggers parsererror)
  let svg = rawSvg.replace(/^\uFEFF/, '').trim();

  // Inject missing namespaces before XML parsing so child elements stay in the SVG namespace
  svg = svg.replace(/<svg\b([^>]*)>/i, (_match, attrs: string) => {
    let nextAttrs = attrs;
    if (!/\bxmlns\s*=/i.test(nextAttrs)) {
      nextAttrs = ` xmlns="http://www.w3.org/2000/svg"${nextAttrs}`;
    }
    if (/\bxlink:/i.test(svg) && !/\bxmlns:xlink\s*=/i.test(nextAttrs)) {
      nextAttrs = ` xmlns:xlink="http://www.w3.org/1999/xlink"${nextAttrs}`;
    }
    return `<svg${nextAttrs}>`;
  });

  return svg;
}

export function parseSvgDimensions(widthAttr: string | null, heightAttr: string | null, viewBoxAttr: string | null): { width: number; height: number } {
  const width = parseLengthAttr(widthAttr);
  const height = parseLengthAttr(heightAttr);

  let vbWidth: number | null = null;
  let vbHeight: number | null = null;
  if (viewBoxAttr) {
    const parts = viewBoxAttr.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite) && parts[2]! > 0 && parts[3]! > 0) {
      vbWidth = parts[2]!;
      vbHeight = parts[3]!;
    }
  }

  if (width !== null && height !== null) {
    return { width, height };
  }
  if (vbWidth !== null && vbHeight !== null) {
    if (width !== null) {
      return { width, height: (width * vbHeight) / vbWidth };
    }
    if (height !== null) {
      return { width: (height * vbWidth) / vbHeight, height };
    }
    return { width: vbWidth, height: vbHeight };
  }
  if (width !== null) {
    return { width, height: width };
  }
  if (height !== null) {
    return { width: height, height };
  }
  return { width: SVG_MIN_RASTER_SIDE, height: SVG_MIN_RASTER_SIDE };
}

export function computeSvgRasterSize(width: number, height: number): { width: number; height: number } {
  const shortest = Math.min(width, height);
  const longest = Math.max(width, height);
  let scale = 1;
  if (shortest < SVG_MIN_RASTER_SIDE) {
    scale = SVG_MIN_RASTER_SIDE / shortest;
  }
  if (longest * scale > SVG_MAX_RASTER_SIDE) {
    scale = SVG_MAX_RASTER_SIDE / longest;
  }
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale))
  };
}

function sanitizeSvgElement(root: Element): void {
  const scripts = root.querySelectorAll('script');
  scripts.forEach((node) => node.remove());

  const elements = [root, ...root.querySelectorAll('*')];
  for (const el of elements) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === 'href' || name === 'xlink:href') && /^\s*javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  }
}

function prepareSvgMarkup(rawSvg: string): { cleanSvg: string; rasterSvg: string; width: number; height: number } {
  const normalized = normalizeSvgSource(rawSvg);
  const parser = new DOMParser();
  const doc = parser.parseFromString(normalized, 'image/svg+xml');
  const root = doc.documentElement;
  if (doc.querySelector('parsererror') || !root || root.localName.toLowerCase() !== 'svg') {
    throw new Error('Could not parse this SVG file. Make sure it is valid XML with an <svg> root element.');
  }

  sanitizeSvgElement(root);

  const serializer = new XMLSerializer();
  const cleanSvg = serializer.serializeToString(root);

  const intrinsic = parseSvgDimensions(
    root.getAttribute('width'),
    root.getAttribute('height'),
    root.getAttribute('viewBox')
  );
  const rasterSize = computeSvgRasterSize(intrinsic.width, intrinsic.height);

  if (!root.getAttribute('viewBox')) {
    root.setAttribute('viewBox', `0 0 ${intrinsic.width} ${intrinsic.height}`);
  }
  root.setAttribute('width', String(rasterSize.width));
  root.setAttribute('height', String(rasterSize.height));

  const rasterSvg = serializer.serializeToString(root);
  return { cleanSvg, rasterSvg, width: rasterSize.width, height: rasterSize.height };
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'sync';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not render this SVG image.'));
    img.src = url;
  });
}

async function loadSvgSourceImage(file: File): Promise<FaviconSource> {
  const rawSvg = await file.text();
  const { cleanSvg, rasterSvg, width, height } = prepareSvgMarkup(rawSvg);

  const rasterBlob = new Blob([rasterSvg], { type: 'image/svg+xml;charset=utf-8' });
  const rasterUrl = URL.createObjectURL(rasterBlob);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    URL.revokeObjectURL(rasterUrl);
    throw new Error('Canvas is not available in this browser.');
  }

  try {
    let img: HTMLImageElement;
    try {
      img = await loadHtmlImage(rasterUrl);
    }
    catch {
      img = await loadHtmlImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(rasterSvg)}`);
    }
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => {});
    }
    ctx.drawImage(img, 0, 0, width, height);
  }
  finally {
    URL.revokeObjectURL(rasterUrl);
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(canvas);
  }
  catch {
    throw new Error('Could not rasterize this SVG. External images or fonts inside SVG are blocked by browser security.');
  }

  const svgBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
  return {
    bitmap,
    width,
    height,
    name: file.name,
    size: file.size,
    url: URL.createObjectURL(svgBlob),
    svgBlob
  };
}

export function coverCrop(sourceWidth: number, sourceHeight: number): { sx: number; sy: number; side: number } {
  const side = Math.min(sourceWidth, sourceHeight);
  return { sx: Math.round((sourceWidth - side) / 2), sy: Math.round((sourceHeight - side) / 2), side };
}

export function buildIco(entries: Array<{ size: number; data: Uint8Array }>): Blob {
  const headerSize = 6 + entries.length * 16;
  const totalSize = headerSize + entries.reduce((sum, e) => sum + e.data.length, 0);
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, entries.length, true);
  let offset = headerSize;
  entries.forEach((entry, i) => {
    const at = 6 + i * 16;
    view.setUint8(at, entry.size >= 256 ? 0 : entry.size);
    view.setUint8(at + 1, entry.size >= 256 ? 0 : entry.size);
    view.setUint8(at + 2, 0);
    view.setUint8(at + 3, 0);
    view.setUint16(at + 4, 1, true);
    view.setUint16(at + 6, 32, true);
    view.setUint32(at + 8, entry.data.length, true);
    view.setUint32(at + 12, offset, true);
    new Uint8Array(buffer, offset, entry.data.length).set(entry.data);
    offset += entry.data.length;
  });
  return new Blob([buffer], { type: 'image/x-icon' });
}

async function renderSquare(image: LoadedImage, size: number): Promise<Blob> {
  const { sx, sy, side } = coverCrop(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is not available in this browser.');
  }
  drawImageSmooth(ctx, image.bitmap, sx, sy, side, side, size, size);
  let blob: Blob | null;
  try {
    blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
  }
  catch {
    throw new Error('Could not export PNG from this source. External resources inside SVG are blocked by browser security.');
  }
  if (!blob) {
    throw new Error('This browser cannot encode PNG.');
  }
  return blob;
}

export async function loadSourceImage(file: File): Promise<FaviconSource> {
  if (isSvgFile(file)) {
    return loadSvgSourceImage(file);
  }
  return loadImageFile(file);
}

export async function generateFavicon(image: FaviconSource): Promise<FaviconSet> {
  const sizes = [...ICO_SIZES, APPLE_TOUCH_SIZE];
  const rendered = await Promise.all(sizes.map(async (size) => {
    const blob = await renderSquare(image, size);
    return { size, blob, data: new Uint8Array(await blob.arrayBuffer()) };
  }));
  const icoEntries = rendered.filter((r) => ICO_SIZES.includes(r.size));
  const ico = buildIco(icoEntries);
  const pngs: FaviconPng[] = rendered
    .filter((r) => r.size === APPLE_TOUCH_SIZE)
    .map((r) => ({ size: r.size, blob: r.blob, url: URL.createObjectURL(r.blob) }));
  const svg: FaviconSvg | null = image.svgBlob
    ? { blob: image.svgBlob, url: URL.createObjectURL(image.svgBlob) }
    : null;
  const htmlLines = [
    '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">'
  ];
  if (svg) {
    htmlLines.push('<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
  }
  htmlLines.push('<link rel="apple-touch-icon" href="/apple-touch-icon.png">');
  return { ico, icoUrl: URL.createObjectURL(ico), pngs, svg, html: htmlLines.join('\n') };
}

export function revokeFavicon(set: FaviconSet | null): void {
  if (!set) {
    return;
  }
  URL.revokeObjectURL(set.icoUrl);
  for (const png of set.pngs) {
    URL.revokeObjectURL(png.url);
  }
  if (set.svg) {
    URL.revokeObjectURL(set.svg.url);
  }
}
