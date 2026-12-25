import { emailError, passwordError } from '@/domain/credentials';

test.each(['a@b.se', 'first.last+tag@mail.example.com'])('accepts %s', (email) => expect(emailError(email)).toBeUndefined());
test.each(['', 'ada', 'ada@', '@b.se', 'ada@b', 'a da@b.se', 'a@b@c.se'])('refuses "%s"', (email) => expect(emailError(email)).toBeDefined());

test('a password needs 8 characters', () => {
  expect(passwordError('1234567')).toBeDefined();
  expect(passwordError('12345678')).toBeUndefined();
});
