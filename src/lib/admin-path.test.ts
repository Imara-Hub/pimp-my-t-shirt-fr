import { describe, expect, it } from 'vitest';
import { routeFor } from './admin-path';

const SECRET = '/k7x9-staff';

describe('routeFor (the proxy)', () => {
  it('the secret path leads to the dashboard', () => {
    expect(routeFor('/k7x9-staff', SECRET)).toEqual({ kind: 'admin', rest: '' });
    expect(routeFor('/k7x9-staff/login', SECRET)).toEqual({ kind: 'admin', rest: '/login' });
  });

  it('the real folder /admin answers 404, also without a secret set', () => {
    expect(routeFor('/admin', SECRET)).toEqual({ kind: 'notFound' });
    expect(routeFor('/admin/login', SECRET)).toEqual({ kind: 'notFound' });
    expect(routeFor('/admin/login', undefined)).toEqual({ kind: 'notFound' });
  });

  it('a path that only starts like the secret is not the dashboard', () => {
    expect(routeFor('/k7x9-staffing', SECRET)).toEqual({ kind: 'pass' });
    expect(routeFor('/', SECRET)).toEqual({ kind: 'pass' });
    expect(routeFor('/administration', SECRET)).toEqual({ kind: 'pass' });
  });
});
