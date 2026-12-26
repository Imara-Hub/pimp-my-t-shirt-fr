/**
 * The guest cart's token, kept in localStorage (it only opens that cart: frontend rule 7). Nothing
 * else about the buyer is stored in the browser.
 */
const CART_TOKEN_KEY = 'pmt-cart';

export function readCartToken(): string | null {
  try {
    const value = window.localStorage.getItem(CART_TOKEN_KEY);
    return value && value.length >= 16 ? value : null;
  } catch {
    return null; // storage blocked (private mode): the cart lives for this page only
  }
}

export function saveCartToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(CART_TOKEN_KEY, token);
    else window.localStorage.removeItem(CART_TOKEN_KEY);
  } catch {
    // storage blocked: nothing to do
  }
}
