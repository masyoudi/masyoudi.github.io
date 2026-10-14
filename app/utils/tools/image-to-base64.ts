export interface ImageDataUri {
  uri: string;
  mime: string;
  bytes: number;
  inflatedPercent: number;
}

const SUPPORTED_INPUT = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

export function isSupportedImageType(type: string): boolean {
  return SUPPORTED_INPUT.includes(type);
}

export async function imageToDataUri(file: File): Promise<ImageDataUri> {
  if (!isSupportedImageType(file.type)) {
    throw new Error(`Unsupported image type '${file.type || 'unknown'}'. Use JPEG, PNG, WebP, GIF, or SVG.`);
  }
  const uri = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      }
      else {
        reject(new Error('Could not read this image.'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Could not read this image. The file may be corrupted.'));
    };
    reader.readAsDataURL(file);
  });
  const inflatedPercent = Math.round(((uri.length - file.size) / file.size) * 100);
  return { uri, mime: file.type, bytes: file.size, inflatedPercent };
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
