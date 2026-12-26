import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderUi } from '@/test/render';
import { AddToCart } from './AddToCart';

vi.mock('./CartProvider', () => ({ useCart: () => ({ add: vi.fn() }) }));

const button = () =>
  screen.getByRole('button', { name: /add to cart|sold out|not available|choose/i });

describe('AddToCart', () => {
  it('can add a size in stock', () => {
    renderUi(<AddToCart variant={{ id: 'v1', inStock: true }} />);
    expect(button()).toBeEnabled();
  });

  it('a product the shop has off sale: "Not available" and nothing can be added', () => {
    renderUi(<AddToCart variant={{ id: 'v1', inStock: true }} notAvailable />);
    expect(button()).toBeDisabled();
    expect(button()).toHaveTextContent('Not available');
  });

  it('a size sold out: "Sold out"', () => {
    renderUi(<AddToCart variant={{ id: 'v1', inStock: false }} />);
    expect(button()).toBeDisabled();
    expect(button()).toHaveTextContent(/sold out/i);
  });
});
