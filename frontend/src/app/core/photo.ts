/**
 * Foto del messaggio (la «cartolina» del vagone): prima di mandarla il browser la rimpicciolisce
 * (lato lungo al massimo 960 px, JPEG) così anche le foto del telefono da 5 MB diventano ~100-300 KB.
 * Il backend accetta al massimo 600 KB: si abbassa la qualità finché ci sta.
 */
const MAX_SIDE = 960;
const MAX_BYTES = 560 * 1024;
/** file più grandi di così non si provano nemmeno ad aprire */
export const MAX_INPUT_MB = 15;

export async function shrinkPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Solo immagini (JPG, PNG o WebP)');
  if (file.size > MAX_INPUT_MB * 1024 * 1024) throw new Error(`Foto troppo grande (massimo ${MAX_INPUT_MB} MB)`);
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('Questa foto non si riesce ad aprire: prova con un JPG o un PNG');
  }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // le parti trasparenti dei PNG diventano bianche, non nere
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  for (const q of [0.85, 0.75, 0.65, 0.5, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', q);
    if ((url.length - 23) * 0.75 <= MAX_BYTES) return url;
  }
  throw new Error('Foto troppo pesante anche rimpicciolita: provane un\'altra');
}
