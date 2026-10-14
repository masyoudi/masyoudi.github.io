import { loadImageFile } from './image-compress';
import type { LoadedImage } from './image-compress';

export interface PaletteColor {
  hex: string;
  count: number;
  percent: number;
}

export const MAX_SAMPLE_SIDE = 64;

export function componentToHex(value: number): string {
  return Math.round(value).toString(16).padStart(2, '0');
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(b)}`;
}

export interface NaturalPoint {
  x: number;
  y: number;
}

export function mapClickToNatural(
  rectWidth: number,
  rectHeight: number,
  naturalWidth: number,
  naturalHeight: number,
  offsetX: number,
  offsetY: number
): NaturalPoint | null {
  if (rectWidth <= 0 || rectHeight <= 0 || naturalWidth <= 0 || naturalHeight <= 0) {
    return null;
  }
  const scale = Math.min(rectWidth / naturalWidth, rectHeight / naturalHeight);
  const contentWidth = naturalWidth * scale;
  const contentHeight = naturalHeight * scale;
  const left = (rectWidth - contentWidth) / 2;
  const top = (rectHeight - contentHeight) / 2;
  const x = Math.floor((offsetX - left) / scale);
  const y = Math.floor((offsetY - top) / scale);
  if (x < 0 || y < 0 || x >= naturalWidth || y >= naturalHeight) {
    return null;
  }
  return { x, y };
}

export function pickPixel(bitmap: ImageBitmap, point: NaturalPoint): string {
  const canvas = document.createElement('canvas');
  canvas.width = 3;
  canvas.height = 3;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas is not available in this browser.');
  }
  const sx = Math.max(0, Math.min(bitmap.width - 3, point.x - 1));
  const sy = Math.max(0, Math.min(bitmap.height - 3, point.y - 1));
  ctx.drawImage(bitmap, sx, sy, 3, 3, 0, 0, 3, 3);
  const data = ctx.getImageData(0, 0, 3, 3).data;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] as number) < 128) {
      continue;
    }
    sumR += data[i] as number;
    sumG += data[i + 1] as number;
    sumB += data[i + 2] as number;
    count += 1;
  }
  if (count === 0) {
    throw new Error('The picked point is fully transparent.');
  }
  return rgbToHex(sumR / count, sumG / count, sumB / count);
}

export function quantizePixels(data: Uint8ClampedArray, count: number): PaletteColor[] {
  const buckets = new Map<number, { sumR: number; sumG: number; sumB: number; count: number }>();
  let total = 0;
  for (let i = 0; i + 3 < data.length + 1; i += 4) {
    const alpha = data[i + 3] as number;
    if (alpha < 128) {
      continue;
    }
    const key = ((data[i] as number) >> 4 << 8) | ((data[i + 1] as number) >> 4 << 4) | ((data[i + 2] as number) >> 4);
    const bucket = buckets.get(key) ?? { sumR: 0, sumG: 0, sumB: 0, count: 0 };
    bucket.sumR += data[i] as number;
    bucket.sumG += data[i + 1] as number;
    bucket.sumB += data[i + 2] as number;
    bucket.count += 1;
    buckets.set(key, bucket);
    total += 1;
  }
  if (total === 0) {
    return [];
  }
  return [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, Math.max(1, count))
    .map((b) => {
      const hex = rgbToHex(b.sumR / b.count, b.sumG / b.count, b.sumB / b.count);
      return { hex, count: b.count, percent: Math.round((b.count / total) * 100) };
    });
}

export async function extractPalette(image: LoadedImage, count: number): Promise<PaletteColor[]> {
  const scale = Math.min(1, MAX_SAMPLE_SIDE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas is not available in this browser.');
  }
  ctx.drawImage(image.bitmap, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  return quantizePixels(pixels, count);
}

export async function loadPaletteImage(file: File): Promise<LoadedImage> {
  return loadImageFile(file);
}
