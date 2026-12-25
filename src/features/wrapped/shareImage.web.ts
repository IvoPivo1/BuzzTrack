/** The browser version can't make the picture, so the player hides both buttons. */
export const canExport = false;
export const sharePoster = async (): Promise<'done' | 'unavailable'> => 'unavailable';
export const savePoster = async (): Promise<'saved' | 'denied'> => 'denied';
