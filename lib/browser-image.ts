export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      const base64 = res.split(',')[1];
      if (!base64) {
        reject(new Error('Could not read file'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function normalizeImageMediaType(file: File): 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' {
  const t = file.type;
  if (t === 'image/png' || t === 'image/webp' || t === 'image/gif') return t;
  return 'image/jpeg';
}
