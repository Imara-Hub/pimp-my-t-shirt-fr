/** Search params as Next gives them to a page. */
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** One value from the address, kept only if it is one of `allowed` (anything else is ignored). */
export async function allowedParam<T extends string>(
  params: SearchParams,
  name: string,
  allowed: readonly T[],
): Promise<T | undefined> {
  const value = (await params)[name];
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}
