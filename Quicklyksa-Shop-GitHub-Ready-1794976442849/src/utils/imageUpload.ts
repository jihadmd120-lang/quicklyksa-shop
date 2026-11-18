import { uploadMediaFileToBackend } from './urlAndMedia';

/**
 * Compresses large raster photos or uploads supported images directly to the authenticated backend.
 * Throws a clear error if the user is unauthenticated or backend storage is unavailable.
 */
export async function processAndUploadImage(file: File): Promise<string> {
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    const uploaded = await uploadMediaFileToBackend(file, 'image');
    return uploaded.url;
  }

  let compressedBlob = await compressImageToBlob(file, 1280, 0.85);
  if (compressedBlob && compressedBlob.size > 380 * 1024) {
    compressedBlob = await compressImageToBlob(file, 960, 0.72);
  }
  const outType = compressedBlob?.type || 'image/jpeg';
  const ext = outType === 'image/png' ? '.png' : outType === 'image/webp' ? '.webp' : '.jpg';
  const uploadTarget =
    compressedBlob && compressedBlob.size > 0
      ? new File([compressedBlob], file.name.replace(/\.[^/.]+$/, ext), { type: outType })
      : file;

  const result = await uploadMediaFileToBackend(uploadTarget, 'image');
  return result.url;
}

function compressImageToBlob(
  file: File,
  maxDimension: number,
  quality: number
): Promise<Blob | null> {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        resolve(null);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(null);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        const outMime = file.type === 'image/png' || file.type === 'image/webp' ? file.type : 'image/jpeg';
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(blob => resolve(blob), outMime, quality);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
