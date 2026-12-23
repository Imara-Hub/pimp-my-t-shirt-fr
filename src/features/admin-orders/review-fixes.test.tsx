import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { OrderFieldsFragment } from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { renderUi } from '@/test/render';

const refund = vi.fn();
vi.mock('@apollo/client/react', () => ({ useMutation: () => [refund] }));
vi.mock('@/features/admin-shell/use-with-cost', () => ({ useWithCost: () => true }));

const { RefundDialog } = await import('./OrderDialogs');

const order = {
  id: 'o1',
  number: 'W-000007',
  amountPaid: 30000,
  amountRefunded: 10000,
} as unknown as OrderFieldsFragment;

describe('review fixes', () => {
  it('the refund form works out no money itself: it starts empty and shows the API refusal', async () => {
    refund.mockRejectedValue(new ApiError('AMOUNT_TOO_HIGH'));
    renderUi(<RefundDialog target={{ order }} open onClose={() => undefined} />);
    // The API's two amounts are shown; nothing is subtracted in the browser.
    expect(screen.getByText(/30,000/)).toBeInTheDocument();
    expect(screen.getByText(/10,000/)).toBeInTheDocument();
    const amount = screen.getByLabelText(/Amount \(TSh\)/);
    expect(amount).toHaveValue('');

    await userEvent.type(amount, '25000');
    await userEvent.selectOptions(screen.getByLabelText(/Method/), 'CASH');
    await userEvent.type(screen.getByLabelText(/^Reference/), 'R-555');
    await userEvent.click(screen.getByRole('button', { name: 'Record refund' }));

    await waitFor(() => expect(refund).toHaveBeenCalled());
    expect(refund.mock.calls[0]?.[0]).toMatchObject({
      variables: { id: 'o1', input: { amount: 25000, method: 'CASH', reference: 'R-555' } },
    });
    expect(await screen.findByText('The amount is more than what is owed.')).toBeInTheDocument();
  });
});
