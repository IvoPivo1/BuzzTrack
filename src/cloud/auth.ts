import { APP_NAME } from '@/appName';
import { isAuthError, type AuthError } from '@supabase/supabase-js';

import { supabase } from './client';

export type AuthResult = { ok: true } | { ok: false; message: string; code?: string };

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match an account. Check both, or reset your password.",
  email_not_confirmed: 'Confirm your email first. We can send you a new one.',
  user_already_exists: 'There is already an account with this email. Sign in instead.',
  email_exists: 'There is already an account with this email. Sign in instead.',
  weak_password: 'Choose a longer password that is harder to guess.',
  same_password: 'Choose a password you have not used here before.',
  email_address_invalid: "That email address doesn't work. Check the spelling.",
  validation_failed: "That email address doesn't work. Check the spelling.",
  otp_expired: 'That code is wrong or too old. Check it, or send a new one.',
  over_email_send_rate_limit: 'Too many emails were sent just now. Wait a while, then try again.',
  over_request_rate_limit: 'Too many attempts just now. Wait a few minutes, then try again.',
  email_address_not_authorized: `${APP_NAME} can't send email to this address yet. Try again later.`,
  signup_disabled: "New accounts can't be created right now. Your drinks are still saved on this phone.",
};

/** Turns an auth error into something the person can act on. */
export function authMessage(error: Pick<AuthError, 'code' | 'status' | 'name'>): string {
  if (error.name === 'AuthRetryableFetchError') return `${APP_NAME} can't connect right now. Check your internet and try again.`;
  return MESSAGES[error.code ?? ''] ?? 'Something went wrong. Try again in a moment.';
}

async function attempt(action: () => Promise<{ error: AuthError | null }>): Promise<AuthResult> {
  try {
    const { error } = await action();
    return error ? { ok: false, message: authMessage(error), code: error.code } : { ok: true };
  } catch (error) {
    if (isAuthError(error)) return { ok: false, message: authMessage(error), code: error.code };
    return { ok: false, message: 'Something went wrong. Try again in a moment.' };
  }
}

function auth() {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase.auth;
}

/** `needsEmail` is true when the address has to be confirmed before the account can be used. */
export async function signUp(email: string, password: string): Promise<AuthResult & { needsEmail?: boolean }> {
  let needsEmail = false;
  let taken = false;
  const result = await attempt(async () => {
    const { data, error } = await auth().signUp({ email, password });
    needsEmail = !error && data.session === null;
    // For an address that already has an account the server answers with a user without identities.
    taken = needsEmail && data.user?.identities?.length === 0;
    return { error };
  });
  if (taken) return { ok: false, message: MESSAGES.user_already_exists, code: 'user_already_exists' };
  return { ...result, needsEmail };
}

export const signIn = (email: string, password: string) => attempt(() => auth().signInWithPassword({ email, password }));
export const confirmEmail = (email: string, token: string) => attempt(() => auth().verifyOtp({ email, token, type: 'signup' }));
export const resendConfirmation = (email: string) => attempt(() => auth().resend({ email, type: 'signup' }));
export const requestReset = (email: string) => attempt(() => auth().resetPasswordForEmail(email));
export const confirmReset = (email: string, token: string) => attempt(() => auth().verifyOtp({ email, token, type: 'recovery' }));
export const setPassword = (password: string) => attempt(() => auth().updateUser({ password }));
