export type CompressFormat = 'jpeg' | 'png' | 'webp';

export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  name: string;
  size: number;
  url: string;
}

export interface CompressOptions {
  format: CompressFormat;
  quality: number;
  maxWidth: number | null;
}

export interface CompressResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  size: number;
}

const SUPPORTED_INPUT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const MIME: Record<CompressFormat, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
};

const EXTENSION: Record<CompressFormat, string> = {
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp'
};

export function fitDimensions(width: number, height: number, maxWidth: number | null): { width: number; height: number } {
  if (maxWidth === null || width <= maxWidth) {
    return { width, height };
  }
  return { width: maxWidth, height: Math.round((height * maxWidth) / width) };
}

export function outputFilename(original: string, format: CompressFormat, suffix: string = '-compressed'): string {
  const base = original.replace(/\.[^.]+$/, '') || 'image';
  return `${base}${suffix}.${EXTENSION[format]}`;
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!SUPPORTED_INPUT.includes(file.type)) {
    throw new Error(`Unsupported image type '${file.type || 'unknown'}'. Use JPEG, PNG, WebP, or GIF.`);
  }
  let bitmap: ImageBitmap;
  try {
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    }
    catch {
      bitmap = await createImageBitmap(file);
    }
  }
  catch {
    throw new Error('Could not read this image. The file may be corrupted.');
  }
  return { bitmap, width: bitmap.width, height: bitmap.height, name: file.name, size: file.size, url: URL.createObjectURL(file) };
}

export function downscaleSteps(sourceWidth: number, sourceHeight: number, targetWidth: number, targetHeight: number): Array<{ width: number; height: number }> {
  const steps: Array<{ width: number; height: number }> = [];
  let width = sourceWidth;
  let height = sourceHeight;
  while (width / 2 > targetWidth || height / 2 > targetHeight) {
    width = Math.max(targetWidth, Math.round(width / 2));
    height = Math.max(targetHeight, Math.round(height / 2));
    steps.push({ width, height });
  }
  steps.push({ width: targetWidth, height: targetHeight });
  return steps;
}

export function drawImageSmooth(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dw: number,
  dh: number
): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  let stage: CanvasImageSource = source;
  let stageWidth = sw;
  let stageHeight = sh;
  let first = true;
  for (const step of downscaleSteps(sw, sh, dw, dh)) {
    const tmp = document.createElement('canvas');
    tmp.width = step.width;
    tmp.height = step.height;
    const tmpCtx = tmp.getContext('2d');
    if (!tmpCtx) {
      if (first) {
        ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);
      }
      else {
        ctx.drawImage(stage, 0, 0, stageWidth, stageHeight, 0, 0, dw, dh);
      }
      return;
    }
    tmpCtx.imageSmoothingEnabled = true;
    tmpCtx.imageSmoothingQuality = 'high';
    if (first) {
      tmpCtx.drawImage(source, sx, sy, sw, sh, 0, 0, step.width, step.height);
      first = false;
    }
    else {
      tmpCtx.drawImage(stage, 0, 0, stageWidth, stageHeight, 0, 0, step.width, step.height);
    }
    stage = tmp;
    stageWidth = step.width;
    stageHeight = step.height;
  }
  ctx.drawImage(stage, 0, 0, stageWidth, stageHeight, 0, 0, dw, dh);
}

export const RESIZE_MIN = 16;
export const RESIZE_MAX = 8000;

function clampResize(value: number): number {
  return Math.min(RESIZE_MAX, Math.max(RESIZE_MIN, Math.round(value)));
}

export function resolveResize(
  naturalWidth: number,
  naturalHeight: number,
  wantWidth: number | null,
  wantHeight: number | null,
  lockAspect: boolean
): { width: number; height: number } {
  for (const [label, value] of [['Width', wantWidth], ['Height', wantHeight]] as const) {
    if (value !== null && (!Number.isInteger(value) || value <= 0)) {
      throw new Error(`${label} must be a positive whole number.`);
    }
    if (value !== null && value > RESIZE_MAX) {
      throw new Error(`${label} is capped at ${RESIZE_MAX} px so the browser tab survives.`);
    }
  }
  if (lockAspect) {
    if (wantWidth !== null) {
      const width = wantWidth;
      return { width, height: clampResize((width * naturalHeight) / naturalWidth) };
    }
    if (wantHeight !== null) {
      const height = wantHeight;
      return { width: clampResize((height * naturalWidth) / naturalHeight), height };
    }
    return { width: naturalWidth, height: naturalHeight };
  }
  return { width: wantWidth ?? naturalWidth, height: wantHeight ?? naturalHeight };
}

export interface DragCorner {
  x: 1 | -1;
  y: 1 | -1;
}

export function dragResize(
  startWidth: number,
  startHeight: number,
  deltaX: number,
  deltaY: number,
  corner: DragCorner,
  lockAspect: boolean
): { width: number; height: number } {
  let width = startWidth + deltaX * corner.x;
  let height = startHeight + deltaY * corner.y;
  if (lockAspect) {
    const ratio = startHeight / startWidth;
    if (Math.abs(deltaX) >= Math.abs(deltaY)) {
      height = width * ratio;
    }
    else {
      width = height / ratio;
    }
    const longest = Math.max(width, height);
    if (longest > RESIZE_MAX || longest < RESIZE_MIN) {
      const scale = (longest > RESIZE_MAX ? RESIZE_MAX : RESIZE_MIN) / longest;
      width *= scale;
      height *= scale;
    }
    return { width: Math.round(width), height: Math.round(height) };
  }
  return { width: clampResize(width), height: clampResize(height) };
}

export async function renderExact(
  image: LoadedImage,
  width: number,
  height: number,
  format: CompressFormat,
  quality: number
): Promise<CompressResult> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is not available in this browser.');
  }
  drawImageSmooth(ctx, image.bitmap, 0, 0, image.width, image.height, width, height);
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, MIME[format], quality);
  });
  if (!blob) {
    throw new Error(`This browser cannot encode ${format.toUpperCase()}. Try JPEG or PNG.`);
  }
  return { blob, url: URL.createObjectURL(blob), width, height, size: blob.size };
}

export async function compressImage(image: LoadedImage, options: CompressOptions): Promise<CompressResult> {
  const { width, height } = fitDimensions(image.width, image.height, options.maxWidth);
  return renderExact(image, width, height, options.format, options.quality);
}

export function revokeImage(image: Pick<LoadedImage, 'url' | 'bitmap'> | Pick<CompressResult, 'url'> | null): void {
  if (!image) {
    return;
  }
  URL.revokeObjectURL(image.url);
  if ('bitmap' in image) {
    image.bitmap.close();
  }
}
