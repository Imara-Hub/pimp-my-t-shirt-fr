import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderUi } from '@/test/render';
import { AddToCart } from './AddToCart';

const cart = vi.hoisted(() => ({ ordersOpen: true }));
vi.mock('./CartProvider', () => ({
  useCart: () => ({ add: vi.fn(), ordersOpen: cart.ordersOpen }),
}));

const button = () =>
  screen.getByRole('button', {
    name: /add to cart|sold out|not available|choose|orders open soon/i,
  });

describe('AddToCart', () => {
  beforeEach(() => {
    cart.ordersOpen = true;
  });

  it('while the shop takes no orders yet: "Orders open soon" and nothing can be added', () => {
    cart.ordersOpen = false;
    renderUi(<AddToCart variant={{ id: 'v1', inStock: true }} />);
    expect(button()).toBeDisabled();
    expect(button()).toHaveTextContent('Orders open soon');
  });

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
