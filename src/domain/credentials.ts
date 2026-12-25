export const MIN_PASSWORD = 8;

/** Catches typos only. Whether the address exists is settled by the email we send. */
export function emailError(email: string): string | undefined {
  if (!email) return 'Enter your email';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : 'Enter a full email address, like you@example.com';
}

export function passwordError(password: string): string | undefined {
  return password.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters` : undefined;
}
