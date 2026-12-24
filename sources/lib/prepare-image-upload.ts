// This is the size of a transport request, not a limit on the selected file.
const transportBytes = 3_500_000;

export async function prepareImageUpload(file: File): Promise<Blob> {
 const bitmap = await createImageBitmap(file);
 try {
  if(file.size <= transportBytes && bitmap.width * bitmap.height <= 25_000_000) return file;
  const ratio = Math.min(1, 2400 / bitmap.width, 1600 / bitmap.height);
  let width = Math.max(1, Math.round(bitmap.width * ratio));
  let height = Math.max(1, Math.round(bitmap.height * ratio));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if(!context) throw new Error('Impossible de préparer cette image dans le navigateur.');
  while(true) {
   canvas.width = width; canvas.height = height;
   context.drawImage(bitmap, 0, 0, width, height);
   const image = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Optimisation de l’image impossible.')), 'image/webp', .84));
   if(image.size <= transportBytes) return image;
   width = Math.max(1, Math.floor(width * .75));
   height = Math.max(1, Math.floor(height * .75));
   if(width === 1 && height === 1) throw new Error('Optimisation de l’image impossible.');
  }
 } finally { bitmap.close(); }
}
