import { z } from 'zod';
import { passwordProblem } from './password-rules';

/** Translations the auth forms need for their checks (from the `form` messages). */
export interface FormTexts {
  required: string;
  invalidEmail: string;
  passwordTooShort: string;
  passwordTooLong: string;
  passwordRepeated: string;
  passwordsDiffer: string;
}

const required = (t: FormTexts) => z.string().trim().min(1, t.required);

const newPassword = (t: FormTexts) =>
  z.string().superRefine((value, ctx) => {
    const problem = passwordProblem(value);
    if (problem) {
      const message = {
        tooShort: t.passwordTooShort,
        tooLong: t.passwordTooLong,
        repeated: t.passwordRepeated,
      }[problem];
      ctx.addIssue({ code: 'custom', message });
    }
  });

export const loginSchema = (t: FormTexts) =>
  z.object({
    email: z.email(t.invalidEmail),
    password: z.string().min(1, t.required),
  });

export const signUpSchema = (t: FormTexts) =>
  z
    .object({
      name: required(t).max(100),
      email: z.email(t.invalidEmail),
      password: newPassword(t),
      confirmPassword: z.string(),
      setupToken: z.string().trim(),
    })
    .refine((v) => v.password === v.confirmPassword, {
      path: ['confirmPassword'],
      message: t.passwordsDiffer,
    });

export const changePasswordSchema = (t: FormTexts) =>
  z
    .object({
      currentPassword: z.string().min(1, t.required),
      newPassword: newPassword(t),
      confirmPassword: z.string(),
    })
    .refine((v) => v.newPassword === v.confirmPassword, {
      path: ['confirmPassword'],
      message: t.passwordsDiffer,
    });
