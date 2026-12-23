import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderUi } from '@/test/render';
import { PagedList } from './PagedList';

const page = (names: string[], next: string | null) => ({
  edges: names.map((name) => ({ node: { name } })),
  pageInfo: { hasNextPage: next !== null, endCursor: next },
});

describe('PagedList (shared by every staff list)', () => {
  it('shows the empty text when there is nothing', () => {
    renderUi(
      <PagedList
        connection={page([], null)}
        error={undefined}
        onRetry={() => {}}
        empty="Nothing here."
        onMore={vi.fn()}
      >
        {(nodes) => nodes.map((n) => <p key={n.name}>{n.name}</p>)}
      </PagedList>,
    );
    expect(screen.getByText('Nothing here.')).toBeInTheDocument();
  });

  it('shows the items and asks for the next page after the last cursor', async () => {
    const onMore = vi.fn().mockResolvedValue(undefined);
    renderUi(
      <PagedList
        connection={page(['Asha', 'Baraka'], 'c2')}
        error={undefined}
        onRetry={() => {}}
        empty="-"
        onMore={onMore}
      >
        {(nodes) => nodes.map((n) => <p key={n.name}>{n.name}</p>)}
      </PagedList>,
    );
    expect(screen.getByText('Asha')).toBeInTheDocument();
    expect(screen.getByText('Baraka')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(onMore).toHaveBeenCalledWith('c2');
  });

  it('no "load more" on the last page', () => {
    renderUi(
      <PagedList
        connection={page(['Asha'], null)}
        error={undefined}
        onRetry={() => {}}
        empty="-"
        onMore={vi.fn()}
      >
        {(nodes) => nodes.map((n) => <p key={n.name}>{n.name}</p>)}
      </PagedList>,
    );
    expect(screen.queryByRole('button')).toBeNull();
  });
});
