/**
 * Runs on Expo's build servers before anything is installed. A build without these values
 * works, but silently has no accounts, sync or scanner, so it must not reach a store.
 */
const missing = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY'].filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`Missing in this Expo environment: ${missing.join(', ')}. See "Store builds" in README.md.`);
  process.exit(1);
}
