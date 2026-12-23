import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderUi } from '@/test/render';
import { RequireRole } from './RequireRole';
import { canOpen, screensFor } from './screens';

describe('roles', () => {
  it('OWNER opens everything; others only their screens', () => {
    expect(canOpen('OWNER', ['MANAGER'])).toBe(true);
    expect(canOpen('MANAGER', ['MANAGER'])).toBe(true);
    expect(canOpen('ORDER_STAFF', ['MANAGER'])).toBe(false);
    expect(canOpen('PRINT_OPERATOR', [])).toBe(false);
  });

  it('every role sees the home screen in the menu', () => {
    for (const role of ['OWNER', 'MANAGER', 'ORDER_STAFF', 'PRINT_OPERATOR'] as const) {
      expect(screensFor(role).map((s) => s.key)).toContain('home');
    }
  });

  it('RequireRole shows the page to allowed roles and a notice to the others', () => {
    const { unmount } = renderUi(
      <RequireRole role="MANAGER" roles={['MANAGER']}>
        <p>secret page</p>
      </RequireRole>,
    );
    expect(screen.getByText('secret page')).toBeInTheDocument();
    unmount();
    renderUi(
      <RequireRole role="PRINT_OPERATOR" roles={['MANAGER']}>
        <p>secret page</p>
      </RequireRole>,
    );
    expect(screen.queryByText('secret page')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('You may not open this page.');
  });
});
