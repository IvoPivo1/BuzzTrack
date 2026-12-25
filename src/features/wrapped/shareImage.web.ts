/** The browser version is a preview without native sharing, so the player hides both buttons. */
export const canExport = false;
export const sharePoster = async (): Promise<'done' | 'unavailable'> => 'unavailable';
export const savePoster = async (): Promise<'saved' | 'denied'> => 'denied';
