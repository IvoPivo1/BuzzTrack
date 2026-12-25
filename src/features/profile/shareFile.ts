import { File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync } from 'expo-sharing';

import type { ExportFile } from '@/domain/exportData';

/** Hands a file to the phone's own share sheet, where it can be saved, mailed or opened. */
export async function shareFile({ name, mimeType, uti, text }: ExportFile): Promise<'done' | 'unavailable'> {
  if (!(await isAvailableAsync())) return 'unavailable';
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(text);
  await shareAsync(file.uri, { mimeType, UTI: uti, dialogTitle: name });
  return 'done';
}
