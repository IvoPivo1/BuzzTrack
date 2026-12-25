import { authMessage } from '@/cloud/auth';

jest.mock('@/cloud/client', () => ({ supabase: null }));

test('a lost connection is not blamed on the password', () => {
  expect(authMessage({ name: 'AuthRetryableFetchError', code: undefined, status: 0 })).toMatch(/internet/);
});
test('known problems say what to do, unknown ones never show a code', () => {
  expect(authMessage({ name: 'AuthApiError', code: 'invalid_credentials', status: 400 })).toMatch(/reset your password/);
  expect(authMessage({ name: 'AuthApiError', code: 'brand_new_code', status: 400 })).not.toMatch(/brand_new_code/);
});
