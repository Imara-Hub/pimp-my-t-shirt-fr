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

/** Where an audit entry belongs: the dashboard screen (its icon), a colour and a link to the item. */
export interface AuditArea {
  screen:
    | 'settings'
    | 'staff'
    | 'delivery'
    | 'categories'
    | 'catalogue'
    | 'stock'
    | 'orders'
    | 'refunds'
    | 'live'
    | 'discounts'
    | 'customOrders'
    | 'storefront'
    | 'audit';
  palette: string;
  /** The dashboard path of the changed item (or its list), null when there is none. */
  path: string | null;
}

/** The area of an action (`order.cancel` -> orders), from the part before the dot. */
export function auditArea(action: string, entityId: string): AuditArea {
  const id = encodeURIComponent(entityId);
  switch (action.split('.')[0]) {
    case 'settings':
      return { screen: 'settings', palette: 'gray', path: '/settings' };
    case 'staff':
      return { screen: 'staff', palette: 'purple', path: '/staff' };
    case 'delivery_zone':
      return { screen: 'delivery', palette: 'teal', path: '/delivery' };
    case 'category':
      return { screen: 'categories', palette: 'cyan', path: '/categories' };
    case 'product':
      return { screen: 'catalogue', palette: 'blue', path: `/catalogue/${id}` };
    case 'variant':
      return { screen: 'catalogue', palette: 'blue', path: null };
    case 'stock':
      return { screen: 'stock', palette: 'orange', path: '/stock' };
    case 'order':
      return { screen: 'orders', palette: 'green', path: `/orders/${id}` };
    case 'payment':
      return { screen: 'refunds', palette: 'red', path: '/refunds' };
    case 'live':
      return { screen: 'live', palette: 'pink', path: `/live/${id}` };
    case 'discount':
      return { screen: 'discounts', palette: 'yellow', path: '/discounts' };
    case 'custom_order':
      return { screen: 'customOrders', palette: 'purple', path: `/custom-orders/${id}` };
    case 'banner':
    case 'home_section':
    case 'info_page':
      return { screen: 'storefront', palette: 'cyan', path: '/storefront' };
    default:
      return { screen: 'audit', palette: 'gray', path: null };
  }
}
