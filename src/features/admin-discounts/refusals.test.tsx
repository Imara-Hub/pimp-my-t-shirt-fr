import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { ApiError } from '@/lib/errors';
import { renderUi } from '@/test/render';

const create = vi.fn();
vi.mock('@apollo/client/react', () => ({ useMutation: () => [create] }));

const { DiscountDialog } = await import('./DiscountsPage');

async function fillValidCode() {
  await userEvent.type(screen.getByLabelText(/^Code/), 'KARIBU');
  await userEvent.selectOptions(screen.getByLabelText(/^Type/), 'FIXED');
  await userEvent.type(screen.getByLabelText(/^Amount \(TSh\)/), '5000');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
}

describe('done when: every field the API refuses shows a translated message', () => {
  it('a refusal of each field is shown under that field, in the dashboard language', async () => {
    const fields = [
      'code',
      'description',
      'type',
      'value',
      'startsAt',
      'endsAt',
      'minOrderAmount',
      'maxUses',
      'maxUsesPerPhone',
    ];
    // The API names fields like its input (`input.value`) and writes English; neither is shown.
    create.mockRejectedValueOnce(
      new ApiError('BAD_USER_INPUT', 'Invalid input', {
        fields: Object.fromEntries(fields.map((f) => [`input.${f}`, 'raw API text'])),
      }),
    );
    renderUi(<DiscountDialog onClose={() => undefined} />);
    await fillValidCode();
    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(await screen.findAllByText(en.form.checkField)).toHaveLength(fields.length);
    expect(screen.queryByText('raw API text')).toBeNull();
  });

  it('a code already in use is shown under the code', async () => {
    create.mockRejectedValueOnce(new ApiError('DISCOUNT_CODE_TAKEN'));
    renderUi(<DiscountDialog onClose={() => undefined} />);
    await fillValidCode();
    expect(await screen.findByText(en.errors.DISCOUNT_CODE_TAKEN)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Code/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('any other refusal is translated above the form', async () => {
    create.mockRejectedValueOnce(new ApiError('FORBIDDEN'));
    renderUi(<DiscountDialog onClose={() => undefined} />);
    await fillValidCode();
    expect(await screen.findByRole('alert')).toHaveTextContent(en.errors.FORBIDDEN);
  });
});
