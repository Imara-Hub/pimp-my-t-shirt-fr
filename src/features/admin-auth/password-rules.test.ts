import { describe, expect, it } from 'vitest';
import { passwordProblem } from './password-rules';

describe('passwordProblem (same rules as the API)', () => {
  it('needs 10 characters, at most 72 bytes, not one repeated character', () => {
    expect(passwordProblem('short-one')).toBe('tooShort');
    expect(passwordProblem('a'.repeat(12))).toBe('repeated');
    expect(passwordProblem('ü'.repeat(37))).toBe('tooLong');
    expect(passwordProblem('Kanga-Bora-2026')).toBeNull();
  });
});
