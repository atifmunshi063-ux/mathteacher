/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ImageCompressionOptions {
  maxDimension?: number; // Default 2000px to keep handwritten math crisp
  targetMaxBytes?: number; // Default 1.5 MB
  initialQuality?: number; // Default 0.85
  minQuality?: number; // Default 0.55
}

export interface CompressedImageResult {
  file: File | Blob;
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  wasCompressed: boolean;
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(blob);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image for compression'));
    img.src = dataUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
  });
}

/**
 * Compresses an image in the browser before upload while preserving readability
 * for handwritten homework and mathematical notation.
 * Falls back safely to the original file if compression fails or is unsupported.
 */
export async function compressImageForUpload(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult> {
  const maxDimension = options.maxDimension ?? 2000;
  const targetMaxBytes = options.targetMaxBytes ?? 1.5 * 1024 * 1024;
  const initialQuality = options.initialQuality ?? 0.85;
  const minQuality = options.minQuality ?? 0.55;

  const originalBytes = file.size;

  // Never attempt canvas compression on PDFs or non-image files
  if (!file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    const dataUrl = await readAsDataUrl(file);
    return { file, dataUrl, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }

  // Already well under target size — keep original quality untouched
  if (originalBytes <= targetMaxBytes * 0.8) {
    const dataUrl = await readAsDataUrl(file);
    return { file, dataUrl, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }

  try {
    const originalDataUrl = await readAsDataUrl(file);
    const img = await loadImage(originalDataUrl);

    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;
    const maxSide = Math.max(targetW, targetH);

    if (maxSide > maxDimension) {
      const scale = maxDimension / maxSide;
      targetW = Math.round(targetW * scale);
      targetH = Math.round(targetH * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, dataUrl: originalDataUrl, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let quality = initialQuality;
    let blob = await canvasToBlob(canvas, quality);

    while (blob && blob.size > targetMaxBytes && quality > minQuality) {
      quality = Math.max(minQuality, Number((quality - 0.1).toFixed(2)));
      blob = await canvasToBlob(canvas, quality);
    }

    if (!blob || blob.size >= originalBytes) {
      return { file, dataUrl: originalDataUrl, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    const compressedDataUrl = await readAsDataUrl(blob);
    const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      dataUrl: compressedDataUrl,
      originalBytes,
      compressedBytes: compressedFile.size,
      wasCompressed: true,
    };
  } catch (err) {
    console.warn('Browser image compression failed, falling back to original file:', err);
    const dataUrl = await readAsDataUrl(file);
    return { file, dataUrl, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }
}
