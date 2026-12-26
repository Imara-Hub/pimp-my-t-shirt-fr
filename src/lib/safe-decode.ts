/** A path part as the buyer typed it; a broken `%` sequence is kept as it is (never an error). */
export function safeDecode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
