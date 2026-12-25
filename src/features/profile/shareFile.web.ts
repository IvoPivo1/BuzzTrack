import type { ExportFile } from '@/domain/exportData';

/** A browser downloads the file. */
export async function shareFile({ name, mimeType, text }: ExportFile): Promise<'done' | 'unavailable'> {
  const url = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'done';
}
