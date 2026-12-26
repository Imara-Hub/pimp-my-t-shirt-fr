import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductFieldsFragment } from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { renderUi } from '@/test/render';

const setPhotos = vi.fn();
const uploadImage = vi.fn();
vi.mock('@apollo/client/react', () => ({
  useMutation: () => [setPhotos],
  useApolloClient: () => ({}),
}));
vi.mock('@/features/admin-uploads/upload-image', () => ({
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  uploadImage: (...args: unknown[]) => uploadImage(...args),
}));
vi.mock('@/features/admin-shell/use-with-cost', () => ({ useWithCost: () => false }));
vi.mock('@/features/admin-pos/use-pos-status', () => ({ usePosConnected: () => false }));
vi.mock('./use-categories', () => ({
  useCategoryOptions: () => ({ options: [{ value: 'c1', label: 'Tees' }], loading: false }),
}));
vi.mock('@/features/admin-shell/AdminBase', () => ({ useAdminHref: () => (p: string) => p }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const { ProductForm } = await import('./ProductForm');
const { ColourPhotos } = await import('./ColourPhotos');

const photo = (id: string) => ({
  uploadId: id,
  url: `/${id}.webp`,
  thumbnailUrl: `/${id}-t.webp`,
  width: 1,
  height: 1,
});
const product = (photos = [photo('u1')]) =>
  ({
    id: 'p1',
    slug: 'lion-tee',
    previousSlugs: [],
    name: { sw: 'Fulana', en: 'Lion Tee' },
    description: null,
    category: {
      id: 'c1',
      slug: 'tees',
      name: { sw: 'Fulana', en: 'Tees' },
      sortOrder: 0,
      active: true,
    },
    status: 'DRAFT',
    price: 25000,
    compareAtPrice: null,
    priceRange: null,
    sizes: [],
    colours: [
      { id: 'k1', name: { sw: 'Nyeusi', en: 'Black' }, family: 'BLACK', hex: '#111111', photos },
    ],
    variants: [],
    publishedAt: null,
    createdAt: '2026-12-23T10:00:00Z',
    updatedAt: '2026-12-23T10:00:00Z',
  }) as unknown as ProductFieldsFragment;

beforeEach(() => {
  setPhotos.mockReset().mockResolvedValue({ data: {} });
  uploadImage.mockReset();
});

describe('review fixes', () => {
  it('typing in the details form survives another change to the product (e.g. a new photo)', async () => {
    const { rerender } = renderUi(<ProductForm product={product()} />);
    const name = screen.getByLabelText(/^Name/);
    await userEvent.clear(name);
    await userEvent.type(name, 'Lion Tee v2');
    rerender(<ProductForm product={product([photo('u1'), photo('u2')])} />);
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Lion Tee v2');
  });

  it('when one of several photos fails, the others are saved and the error stays shown', async () => {
    uploadImage
      .mockResolvedValueOnce({ id: 'u-new' })
      .mockRejectedValueOnce(new ApiError('INVALID_FILE_TYPE'));
    const p = product();
    renderUi(<ColourPhotos productId="p1" colour={p.colours[0]!} editable />);
    const input = document.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(input, [
      new File(['a'], 'a.png', { type: 'image/png' }),
      new File(['b'], 'b.png', { type: 'image/png' }),
    ]);
    await waitFor(() =>
      expect(setPhotos).toHaveBeenCalledWith({
        variables: { productId: 'p1', colourId: 'k1', uploadIds: ['u1', 'u-new'], withCost: false },
      }),
    );
    expect(await screen.findByText('This file type is not accepted.')).toBeInTheDocument();
  });

  it('saving the description leaves an unchanged "was" price alone (not checked again)', async () => {
    setPhotos.mockResolvedValue({ data: {} });
    const p = { ...product(), compareAtPrice: 20000 } as ProductFieldsFragment;
    renderUi(<ProductForm product={p} />);
    await userEvent.type(screen.getByLabelText(/^Description/), 'Pamba laini');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() => expect(setPhotos).toHaveBeenCalled());
    const input = (setPhotos.mock.calls[0]![0] as { variables: { input: Record<string, unknown> } })
      .variables.input;
    expect(input).not.toHaveProperty('compareAtPrice');
    expect(input.description).toMatchObject({ sw: 'Pamba laini' });
  });

  it('a second photo picked later is uploaded alone, not with the first one again', async () => {
    uploadImage.mockResolvedValueOnce({ id: 'u-a' }).mockResolvedValueOnce({ id: 'u-b' });
    const p = product();
    const { rerender } = renderUi(<ColourPhotos productId="p1" colour={p.colours[0]!} editable />);
    const a = new File(['a'], 'a.png', { type: 'image/png' });
    const b = new File(['b'], 'b.png', { type: 'image/png' });
    await userEvent.upload(document.querySelector<HTMLInputElement>('input[type=file]')!, a);
    await waitFor(() => expect(setPhotos).toHaveBeenCalledTimes(1));
    // The saved photo comes back on the product.
    rerender(
      <ColourPhotos
        productId="p1"
        colour={product([photo('u1'), photo('u-a')]).colours[0]!}
        editable
      />,
    );
    await userEvent.upload(document.querySelector<HTMLInputElement>('input[type=file]')!, b);
    await waitFor(() => expect(setPhotos).toHaveBeenCalledTimes(2));
    expect(uploadImage).toHaveBeenCalledTimes(2);
    expect(uploadImage.mock.calls[1]![1]).toBe(b);
    expect(setPhotos).toHaveBeenLastCalledWith({
      variables: {
        productId: 'p1',
        colourId: 'k1',
        uploadIds: ['u1', 'u-a', 'u-b'],
        withCost: false,
      },
    });
  });
});
