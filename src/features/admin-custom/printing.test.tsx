import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import type { CustomOrderFieldsFragment } from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { renderUi } from '@/test/render';

const setPrint = vi.fn();
vi.mock('@apollo/client/react', () => ({
  useMutation: () => [setPrint],
  useApolloClient: () => ({}),
}));
vi.mock('@/features/admin-shell/use-staff', async () => {
  const { can } = await import('@/features/admin-shell/permissions');
  return { useCan: () => (p: Parameters<typeof can>[1]) => can('PRINT_OPERATOR', p) };
});

const { CustomActions } = await import('./CustomActions');

const order = {
  id: 'c1',
  number: 'C-000003',
  status: 'APPROVED',
  paymentStatus: 'UNPAID',
  units: 2,
  quote: null,
  approval: null,
} as unknown as CustomOrderFieldsFragment;

describe('done when: printing cannot start before the deposit, and the screen says why', () => {
  it('says so before anyone tries, and shows the API refusal when someone does', async () => {
    setPrint.mockRejectedValueOnce(new ApiError('DEPOSIT_NOT_PAID'));
    renderUi(<CustomActions order={order} />);
    expect(screen.getByText(en.custom.actions.waitingForDeposit)).toBeInTheDocument();
    // A print operator only prints: no quote, reject or cancel.
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      en.custom.actions.print.IN_PRINTING,
    ]);
    await userEvent.click(
      screen.getByRole('button', { name: en.custom.actions.print.IN_PRINTING }),
    );
    await waitFor(() =>
      expect(setPrint).toHaveBeenCalledWith({
        variables: { id: 'c1', status: 'IN_PRINTING', withContact: false },
      }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(en.errors.DEPOSIT_NOT_PAID);
  });

  it('no waiting notice once the deposit is paid', () => {
    renderUi(<CustomActions order={{ ...order, paymentStatus: 'PAID_TO_ORDER' }} />);
    expect(screen.queryByText(en.custom.actions.waitingForDeposit)).toBeNull();
  });
});
