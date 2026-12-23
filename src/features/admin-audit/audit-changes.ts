/** One changed field of an audit entry: its old and new value, as text. */
export interface AuditChange {
  field: string;
  before: string;
  after: string;
}

/** A value from the audit log as plain text (never HTML). Empty and null show as a dash. */
export function auditValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
}

/**
 * The fields an entry changed, in order. The API stores the changed fields (dot paths) with their
 * old and new values; a create has only `after`.
 */
export function auditChanges(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
): AuditChange[] {
  const fields = [...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])].sort();
  return fields.map((field) => ({
    field,
    before: before ? auditValue(before[field]) : '',
    after: auditValue(after?.[field]),
  }));
}
