import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ShopSettingsFieldsFragment } from '@/graphql/generated/graphql';
import { NetworkError } from '@/lib/errors';
import { renderUi } from '@/test/render';

const update = vi.fn();
const uploadImage = vi.fn();
vi.mock('@apollo/client/react', () => ({
  useMutation: () => [update],
  useApolloClient: () => ({}),
  useQuery: () => ({}),
}));
vi.mock('@/features/admin-uploads/upload-image', () => ({
  IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  uploadImage: (...args: unknown[]) => uploadImage(...args),
}));

const { LogoSection } = await import('./SettingsPage');

describe('LogoSection', () => {
  it('the same logo file picked again after a failed upload is uploaded again (not refused as a wrong type)', async () => {
    uploadImage.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce({ id: 'u-logo' });
    update.mockResolvedValue({ data: {} });
    renderUi(
      <LogoSection
        settings={{ logoUploadId: null, logoThumbnailUrl: null } as ShopSettingsFieldsFragment}
      />,
    );
    const logo = new File(['x'], 'logo.png', { type: 'image/png' });
    const input = () => document.querySelector<HTMLInputElement>('input[type=file]')!;
    await userEvent.upload(input(), logo);
    await waitFor(() => expect(uploadImage).toHaveBeenCalledTimes(1));
    await userEvent.upload(input(), logo);
    await waitFor(() => expect(uploadImage).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith({ variables: { input: { logoUploadId: 'u-logo' } } }),
    );
    expect(screen.queryByText('This file type is not accepted.')).toBeNull();
  });
});
