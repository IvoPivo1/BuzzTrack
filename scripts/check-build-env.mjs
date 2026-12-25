/**
 * Runs before a build on Expo's servers and on Vercel. A build without these values
 * works, but silently has no accounts, sync or scanner, so it must not reach a store.
 */
const missing = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'].filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing in this build environment: ${missing.join(', ')}. See README.md.`);
  process.exit(1);
}
