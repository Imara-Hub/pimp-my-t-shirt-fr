/**
 * The translation of a code from the API (a template, an audit action), or the code itself when
 * this version of the dashboard has no text for it yet. Never throws on a new code.
 */
export function knownText(
  t: ((key: never) => string) & { has: (key: never) => boolean },
  code: string,
): string {
  return t.has(code as never) ? t(code as never) : code;
}
