import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import type { LiveSessionFieldsFragment } from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { renderUi } from '@/test/render';

const setStatus = vi.fn();
vi.mock('@apollo/client/react', () => ({ useMutation: () => [setStatus] }));

const { StatusActions } = await import('./LiveSessionPage');

const session = { id: 's1', status: 'LIVE' } as unknown as LiveSessionFieldsFragment;

describe('review fixes', () => {
  it('ending a session: a refusal stays in the dialog instead of closing it', async () => {
    setStatus.mockRejectedValueOnce(new ApiError('INVALID_STATUS_TRANSITION'));
    renderUi(<StatusActions session={session} />);
    await userEvent.click(screen.getByRole('button', { name: en.live.actions.end }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: en.live.actions.end }));
    await waitFor(() =>
      expect(setStatus).toHaveBeenCalledWith({ variables: { id: 's1', status: 'ENDED' } }),
    );
    expect(
      await within(dialog).findByText(en.errors.INVALID_STATUS_TRANSITION),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('a live session offers only "end"; an ended one offers nothing', () => {
    const { unmount } = renderUi(<StatusActions session={session} />);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([en.live.actions.end]);
    unmount();
    renderUi(<StatusActions session={{ ...session, status: 'ENDED' }} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
