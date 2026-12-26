'use client';

import { useApolloClient } from '@apollo/client/react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AcceptCartChangesDocument,
  AddCartItemDocument,
  CreateCartDocument,
  QuoteCartDocument,
  RemoveCartItemDocument,
  SetCartDeliveryDocument,
  SetCartDiscountDocument,
  SetCartItemQuantityDocument,
  type CartDeliveryInput,
  type CartQuoteFieldsFragment,
} from '@/graphql/generated/graphql';
import { ApiError, errorCodeOf } from '@/lib/errors';
import { readCartToken, saveCartToken } from './cart-token';

export type CartQuote = CartQuoteFieldsFragment;

interface CartApi {
  /** False while the shop takes no orders yet (no SMS and no payment gateway): catalogue only. */
  ordersOpen: boolean;
  /** The API's last quote (null: no cart yet, or not loaded). */
  quote: CartQuote | null;
  /** The first look at the saved cart is done. */
  loaded: boolean;
  /** The cart's token, for checkout. */
  token: () => string | null;
  add: (variantId: string, quantity: number) => Promise<CartQuote>;
  setQuantity: (variantId: string, quantity: number) => Promise<CartQuote>;
  remove: (variantId: string) => Promise<CartQuote>;
  setDelivery: (input: CartDeliveryInput) => Promise<CartQuote>;
  setDiscount: (code: string | null) => Promise<CartQuote>;
  acceptChanges: () => Promise<CartQuote>;
  refresh: () => Promise<CartQuote | null>;
  /** After an order: the API deleted the cart, so forget it here too. */
  forget: () => void;
}

const CartContext = createContext<CartApi | null>(null);

/**
 * The guest cart for the whole shop (header count, product page, cart and checkout). Every amount
 * in it is the API's quote; nothing is worked out here. Changes run one after another, so an older
 * answer never replaces a newer one.
 */
export function CartProvider({
  children,
  ordersOpen = true,
}: {
  children: ReactNode;
  /** From the API's `ordering` query, read once per page by the shop layout. */
  ordersOpen?: boolean;
}) {
  const client = useApolloClient();
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loaded, setLoaded] = useState(false);
  const tokenRef = useRef<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const forget = useCallback(() => {
    tokenRef.current = null;
    saveCartToken(null);
    setQuote(null);
  }, []);

  /** Runs `op` after the changes before it; a cart the API no longer knows is forgotten. */
  const run = useCallback(
    <T,>(op: () => Promise<T>): Promise<T> => {
      const next = queue.current.then(op, op);
      queue.current = next.catch(() => undefined);
      return next.catch((error: unknown) => {
        if (errorCodeOf(error) === 'NOT_FOUND' && tokenRef.current) forget();
        throw error;
      });
    },
    [forget],
  );

  const change = useCallback(
    <T extends Record<string, unknown>>(
      call: (token: string) => Promise<T>,
      pick: (data: T) => CartQuote,
    ) =>
      run(async () => {
        const token = tokenRef.current;
        if (!token) throw new ApiError('NOT_FOUND');
        const q = pick(await call(token));
        setQuote(q);
        return q;
      }),
    [run],
  );

  const refresh = useCallback(
    () =>
      run(async () => {
        const token = tokenRef.current;
        if (!token) return null;
        const { data } = await client.query({
          query: QuoteCartDocument,
          variables: { token },
          fetchPolicy: 'no-cache',
        });
        setQuote(data!.quoteCart);
        return data!.quoteCart;
      }),
    [client, run],
  );

  useEffect(() => {
    tokenRef.current = readCartToken();
    if (!tokenRef.current) {
      setLoaded(true);
      return;
    }
    refresh()
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, [refresh]);

  const api = useMemo<CartApi>(() => {
    const mutate = async <T,>(
      doc: Parameters<typeof client.mutate>[0]['mutation'],
      variables: object,
    ) => (await client.mutate({ mutation: doc, variables, fetchPolicy: 'no-cache' })).data as T;

    const addTo = async (token: string, variantId: string, quantity: number) =>
      (
        await client.mutate({
          mutation: AddCartItemDocument,
          variables: { token, input: { variantId, quantity } },
          fetchPolicy: 'no-cache',
        })
      ).data!.addCartItem;

    return {
      ordersOpen,
      quote,
      loaded,
      token: () => tokenRef.current,
      add: (variantId, quantity) =>
        run(async () => {
          if (tokenRef.current) {
            try {
              const q = await addTo(tokenRef.current, variantId, quantity);
              setQuote(q);
              return q;
            } catch (error) {
              // An old cart (deleted after 30 quiet days): start a new one below.
              if (errorCodeOf(error) !== 'NOT_FOUND') throw error;
            }
          }
          const { data } = await client.mutate({
            mutation: CreateCartDocument,
            fetchPolicy: 'no-cache',
          });
          tokenRef.current = data!.createCart.token;
          saveCartToken(tokenRef.current);
          setQuote(data!.createCart.quote);
          const q = await addTo(tokenRef.current, variantId, quantity);
          setQuote(q);
          return q;
        }),
      setQuantity: (variantId, quantity) =>
        change(
          (token) =>
            mutate<{ setCartItemQuantity: CartQuote }>(SetCartItemQuantityDocument, {
              token,
              input: { variantId, quantity },
            }),
          (d) => d.setCartItemQuantity,
        ),
      remove: (variantId) =>
        change(
          (token) =>
            mutate<{ removeCartItem: CartQuote }>(RemoveCartItemDocument, { token, variantId }),
          (d) => d.removeCartItem,
        ),
      setDelivery: (input) =>
        change(
          (token) =>
            mutate<{ setCartDelivery: CartQuote }>(SetCartDeliveryDocument, { token, input }),
          (d) => d.setCartDelivery,
        ),
      setDiscount: (code) =>
        change(
          (token) =>
            mutate<{ setCartDiscount: CartQuote }>(SetCartDiscountDocument, { token, code }),
          (d) => d.setCartDiscount,
        ),
      acceptChanges: () =>
        change(
          (token) => mutate<{ acceptCartChanges: CartQuote }>(AcceptCartChangesDocument, { token }),
          (d) => d.acceptCartChanges,
        ),
      refresh,
      forget,
    };
  }, [ordersOpen, client, quote, loaded, run, change, refresh, forget]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart(): CartApi {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart needs CartProvider');
  return cart;
}
