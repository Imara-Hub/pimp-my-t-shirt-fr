import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import type { ImageChange } from '@/features/admin-uploads/image-change';
import { renderUi } from '@/test/render';
import { ImageChooser } from './ImageChooser';

function Harness({ onChange, current }: { onChange: (c: ImageChange) => void; current?: string }) {
  const [value, setValue] = useState<ImageChange>(undefined);
  return (
    <ImageChooser
      label="Banner"
      currentUrl={current}
      value={value}
      onChange={(c) => {
        setValue(c);
        onChange(c);
      }}
    />
  );
}

const input = () => screen.getByLabelText(`Banner: ${en.ui.image.choose}`);

describe('choosing an image in a form', () => {
  it('a picture is kept for the save (nothing is uploaded yet); undo goes back to the saved one', async () => {
    const onChange = vi.fn();
    renderUi(<Harness onChange={onChange} current="https://img.example/thumb.webp" />);
    const file = new File(['x'], 'sale.png', { type: 'image/png' });
    await userEvent.upload(input(), file);
    expect(await screen.findByText('sale.png will be uploaded when you save.')).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(file);
    await userEvent.click(screen.getByRole('button', { name: en.ui.image.undo }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
    await userEvent.click(screen.getByRole('button', { name: en.ui.image.remove }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByText(en.ui.image.none)).toBeInTheDocument();
  });

  it('review fix: the preview still shows in StrictMode, and its link is freed on undo', async () => {
    const create = vi.fn(() => 'blob:preview-1');
    const revoke = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    renderUi(
      <StrictMode>
        <Harness onChange={() => undefined} />
      </StrictMode>,
    );
    await userEvent.upload(input(), new File(['x'], 'sale.png', { type: 'image/png' }));
    expect(await screen.findByRole('img', { name: 'Banner' })).toHaveAttribute(
      'src',
      'blob:preview-1',
    );
    expect(revoke).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: en.ui.image.undo }));
    expect(revoke).toHaveBeenCalledWith('blob:preview-1');
    vi.unstubAllGlobals();
  });

  it('a file that is not an image is refused with the reason, and not kept', async () => {
    const onChange = vi.fn();
    renderUi(<Harness onChange={onChange} />);
    // As if the browser's file picker let it through: the chooser checks the type itself.
    await userEvent.upload(input(), new File(['x'], 'notes.pdf', { type: 'application/pdf' }), {
      applyAccept: false,
    });
    expect(await screen.findByText(en.errors.INVALID_FILE_TYPE)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
