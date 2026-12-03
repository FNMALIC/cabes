/** Longest side of the photo sent with a review (plenty for an avatar). */
const MAX_SIDE = 800;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export class PhotoError extends Error {}

/**
 * Shrinks a photo picked on the phone or computer to a JPEG of at most
 * 800 px. Phone photos are often 3–10 MB: this makes the upload fast on
 * mobile data, and re-encoding also drops the EXIF metadata (including the
 * GPS position where the photo was taken).
 */
export async function preparePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    throw new PhotoError("Ce fichier n’est pas une image. Choisissez une photo.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // Formats the browser can't decode (e.g. some HEIC files): send as-is only if the server accepts it.
    if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= MAX_UPLOAD_BYTES) return file;
    throw new PhotoError("Format de photo non pris en charge. Choisissez une photo JPG ou PNG.");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new PhotoError("Impossible de préparer la photo.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new PhotoError("Impossible de préparer la photo.");
  return blob;
}
