// Keep a small thumbnail instead of copying a high-resolution meal photo into every history entry.
export async function mealThumbnail(file) {
  try {
    const photo=await createImageBitmap(file);
    try {
      const side=Math.min(photo.width,photo.height);
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=80;
      canvas.getContext('2d').drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,0,0,80,80);
      return canvas.toDataURL('image/jpeg',.65);
    } finally { photo.close(); }
  } catch { return null; }
}
