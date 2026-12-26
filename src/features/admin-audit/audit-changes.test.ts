import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { knownText } from '@/lib/known-text';
import { AUDIT_ACTIONS } from './AuditPage';
import { auditArea, auditChanges, auditValue } from './audit-changes';

describe('audit action names', () => {
  // Review fix: action codes have a dot (settings.update), which next-intl reads as nesting.
  it('every action in the filter has a name; a new action shows its code', () => {
    const t = createTranslator({ locale: 'en', messages: en, namespace: 'audit.actions' });
    for (const action of AUDIT_ACTIONS) expect(knownText(t, action)).not.toBe(action);
    expect(knownText(t, 'settings.update')).toBe('Settings changed');
    expect(knownText(t, 'order.something_new')).toBe('order.something_new');
  });
});

describe('audit entries', () => {
  it('lists each changed field with its old and new value, as plain text', () => {
    expect(
      auditChanges(
        { holdMinutes: 10, 'contacts.phone': null },
        { holdMinutes: 15, 'contacts.phone': '+255712345678' },
      ),
    ).toEqual([
      { field: 'contacts.phone', before: '—', after: '+255712345678' },
      { field: 'holdMinutes', before: '10', after: '15' },
    ]);
  });

  it('a create has only new values; objects are shown as JSON, never as markup', () => {
    expect(auditChanges(null, { name: { sw: 'Fulana', en: 'Tee' }, active: true })).toEqual([
      { field: 'active', before: '', after: 'true' },
      { field: 'name', before: '', after: '{"sw":"Fulana","en":"Tee"}' },
    ]);
    expect(auditValue('<b>x</b>')).toBe('<b>x</b>');
  });
});

describe('audit area', () => {
  it('links an entry to its item or list', () => {
    expect(auditArea('order.cancel', 'o1')).toMatchObject({ screen: 'orders', path: '/orders/o1' });
    expect(auditArea('product.update', 'p 1').path).toBe('/catalogue/p%201');
    expect(auditArea('custom_order.quote', 'c1').path).toBe('/custom-orders/c1');
    expect(auditArea('staff.disable', 's1').path).toBe('/staff');
    expect(auditArea('variant.update', 'v1').path).toBeNull();
  });
  it('an action it does not know still shows, without a link', () => {
    expect(auditArea('something.new', 'x')).toEqual({
      screen: 'audit',
      palette: 'gray',
      path: null,
    });
  });
});
