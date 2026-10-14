import { drawImageSmooth, loadImageFile } from './image-compress';
import type { LoadedImage } from './image-compress';

export interface FaviconPng {
  size: number;
  blob: Blob;
  url: string;
}

export interface FaviconSet {
  ico: Blob;
  icoUrl: string;
  pngs: FaviconPng[];
  html: string;
}

export const ICO_SIZES = [16, 32, 48];
export const APPLE_TOUCH_SIZE = 180;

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
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  if (!blob) {
    throw new Error('This browser cannot encode PNG.');
  }
  return blob;
}

export async function loadSourceImage(file: File): Promise<LoadedImage> {
  return loadImageFile(file);
}

export async function generateFavicon(image: LoadedImage): Promise<FaviconSet> {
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
  const html = [
    '<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">'
  ].join('\n');
  return { ico, icoUrl: URL.createObjectURL(ico), pngs, html };
}

export function revokeFavicon(set: FaviconSet | null): void {
  if (!set) {
    return;
  }
  URL.revokeObjectURL(set.icoUrl);
  for (const png of set.pngs) {
    URL.revokeObjectURL(png.url);
  }
}
