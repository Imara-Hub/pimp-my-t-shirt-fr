/** The API's password rules (backend src/lib/password.ts), checked here only to help early. */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_BYTES = 72;

export type PasswordProblem = 'tooShort' | 'tooLong' | 'repeated';

export function passwordProblem(password: string): PasswordProblem | null {
  if ([...password].length < PASSWORD_MIN_LENGTH) return 'tooShort';
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return 'tooLong';
  if (/^(.)\1+$/u.test(password)) return 'repeated';
  return null;
}
