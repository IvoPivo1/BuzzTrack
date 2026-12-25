/** Opens the share sheet of the browser, or copies the text in browsers without one. */
export async function shareInvite(text: string): Promise<'shared' | 'copied' | 'closed'> {
  if (typeof navigator.share !== 'function') {
    await navigator.clipboard.writeText(text);
    return 'copied';
  }
  try {
    await navigator.share({ text });
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'closed';
    throw error;
  }
}
