export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MIN_DIMENSION = 200;
export const OUTPUT_SIZE = 1024;

export interface PuzzleImage {
  url: string;
  blob: Blob;
  name: string;
  source: 'upload' | 'gallery' | 'saved';
}

export function validateFile(file: { type: string; size: number; name?: string }): string | null {
  const ext = (file.name ?? '').toLowerCase().split('.').pop() ?? '';
  const typeOk = ACCEPTED_TYPES.includes(file.type) || (!file.type && ['jpg', 'jpeg', 'png', 'webp'].includes(ext));
  if (!typeOk) return 'That file type isn’t supported. Please choose a JPEG, PNG or WebP image.';
  if (file.size > MAX_FILE_BYTES) return `That image is ${(file.size / 1048576).toFixed(1)} MB — the limit is 20 MB.`;
  if (file.size === 0) return 'That file looks empty.';
  return null;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = src;
  });
}

/** Crop a square region (in natural pixels) of an image into a fixed-size square JPEG blob. */
export async function cropToSquare(
  img: HTMLImageElement,
  crop: { x: number; y: number; size: number },
  out = OUTPUT_SIZE,
): Promise<Blob> {
  const size = Math.min(out, Math.round(crop.size));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.max(size, 300);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, crop.x, crop.y, crop.size, crop.size, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', q = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, q),
  );
}
