/**
 * Downscale a photo in the browser before upload: longest edge 2400px (the largest size the store uses anyway)
 * and under ~3.5 MB, so it passes hosts with small request limits (Vercel functions allow 4.5 MB) and uploads faster.
 * Files that are already small enough are returned untouched.
 */
export async function shrinkImage(file: File, maxEdge = 2400, maxBytes = 3_500_000): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { return file; }
  const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= maxBytes) { bmp.close(); return file; }
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  for (const q of [0.92, 0.85, 0.78, 0.7]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q));
    if (blob && (blob.size <= maxBytes || q === 0.7)) return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  }
  return file;
}
