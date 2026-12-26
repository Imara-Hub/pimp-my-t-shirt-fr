import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VariantFieldsFragment } from '@/graphql/generated/graphql';
import { renderUi } from '@/test/render';

const sync = vi.fn();
const update = vi.fn();
let status: Record<string, unknown> | null = null;
vi.mock('@apollo/client/react', () => ({
  useQuery: () => ({ data: status ? { posSyncStatus: status } : undefined }),
  useMutation: (doc: { definitions: { name?: { value: string } }[] }) => {
    const name = doc.definitions[0]?.name?.value;
    return [name === 'SyncFromPos' ? sync : update];
  },
}));
vi.mock('@/features/admin-shell/use-staff', () => ({ useCan: () => () => true }));
vi.mock('@/features/admin-shell/use-with-cost', () => ({ useWithCost: () => true }));

const { PosStatusBar } = await import('./PosStatusBar');
const { VariantDialog } = await import('@/features/admin-catalogue/VariantDialog');

const connected = {
  connected: true,
  lastSyncedAt: '2026-12-25T08:00:00.000Z',
  lastAttemptAt: '2026-12-25T08:00:00.000Z',
  lastError: null,
  linkedProducts: 4,
  pendingCalls: 0,
  failedCalls: 0,
};

beforeEach(() => {
  sync.mockReset().mockResolvedValue({});
  update.mockReset().mockResolvedValue({});
  status = null;
});

describe('POS status bar', () => {
  it('shows nothing while the catalogue is managed here', () => {
    status = { ...connected, connected: false };
    const { container } = renderUi(<PosStatusBar />);
    expect(container).toBeEmptyDOMElement();
  });

  it('says where products come from, the steps waiting and refused, and syncs on request', async () => {
    status = { ...connected, pendingCalls: 2, failedCalls: 1 };
    renderUi(<PosStatusBar />);
    expect(screen.getByText('Products, prices and stock come from the POS.')).toBeInTheDocument();
    expect(screen.getByText('2 order steps are waiting to reach the POS')).toBeInTheDocument();
    expect(screen.getByText(/1 order step was refused by the POS/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }));
    await waitFor(() => expect(sync).toHaveBeenCalledTimes(1));
  });

  it('tells the admin when the last read failed', () => {
    status = { ...connected, lastError: 'connect ECONNREFUSED' };
    renderUi(<PosStatusBar />);
    expect(screen.getByText(/The last read failed/)).toBeInTheDocument();
    // The raw error is for the logs, not the page.
    expect(screen.queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
  });
});

describe('a size from the POS', () => {
  const variant = {
    id: 'v1',
    sku: 'RN1-BLACK-M',
    posSku: 'RN1-BLACK-M',
    size: 'M',
    colourId: 'c1',
    price: 25000,
    ownPrice: null,
    compareAtPrice: null,
    cost: 12000,
    ownCost: null,
    lowStockThresholdOverride: null,
  } as unknown as VariantFieldsFragment;

  it('shows its SKU, price and cost as the POS has them and never sends them', async () => {
    renderUi(
      <VariantDialog variant={variant} productPrice={25000} open onClose={() => undefined} />,
    );
    expect(screen.queryByRole('textbox', { name: /^SKU/ })).not.toBeInTheDocument();
    expect(screen.getAllByText('Change it in the POS').length).toBe(3);
    await userEvent.type(screen.getByLabelText(/low-stock/i), '2');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    const input = update.mock.calls[0]?.[0].variables.input;
    expect(input).toEqual({ compareAtPrice: null, lowStockThreshold: 2 });
  });
});
