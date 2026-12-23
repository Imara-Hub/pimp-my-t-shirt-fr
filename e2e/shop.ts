import { randomUUID } from 'node:crypto';
import { api, ownerToken, PNG_1PX } from './helpers';

/**
 * Shop data made through the API for the order screens' tests: a published shirt with stock, and
 * real orders placed and confirmed the way a buyer does (pay at pickup, SMS code).
 */

async function uploadPhoto(token: string): Promise<string> {
  const { requestImageUpload: target } = await api<{
    requestImageUpload: {
      uploadId: string;
      url: string;
      method: string;
      headers: { name: string; value: string }[];
    };
  }>(
    `mutation ($input: RequestImageUploadInput!) {
      requestImageUpload(input: $input) { uploadId url method headers { name value } }
    }`,
    {
      input: {
        purpose: 'PRODUCT_PHOTO',
        contentType: 'image/png',
        size: PNG_1PX.length,
        fileName: 'shirt.png',
      },
    },
    token,
  );
  const put = await fetch(target.url, {
    method: target.method,
    headers: Object.fromEntries(target.headers.map((h) => [h.name, h.value])),
    body: PNG_1PX,
  });
  if (!put.ok) throw new Error(`photo upload failed: ${put.status}`);
  await api(
    'mutation ($id: ID!) { completeImageUpload(uploadId: $id) { id } }',
    { id: target.uploadId },
    token,
  );
  return target.uploadId;
}

/** A published shirt (one size, `stock` on the shelf). Returns its variant id and price. */
export async function sellableShirt(name: string, price: number, stock: number) {
  const token = await ownerToken();
  const tag = randomUUID().slice(0, 8);
  const { createCategory } = await api<{ createCategory: { id: string } }>(
    'mutation ($input: CreateCategoryInput!) { createCategory(input: $input) { id } }',
    { input: { name: { sw: `Kundi ${tag}`, en: `Group ${tag}` } } },
    token,
  );
  const { createProduct } = await api<{ createProduct: { id: string } }>(
    'mutation ($input: CreateProductInput!) { createProduct(input: $input) { id } }',
    {
      input: {
        categoryId: createCategory.id,
        name: { sw: name, en: name },
        price,
        cost: Math.floor(price / 2),
      },
    },
    token,
  );
  const productId = createProduct.id;
  const { addProductColour } = await api<{ addProductColour: { colours: { id: string }[] } }>(
    `mutation ($id: ID!, $input: ProductColourInput!) {
      addProductColour(productId: $id, input: $input) { colours { id } }
    }`,
    {
      id: productId,
      input: { name: { sw: 'Nyeusi', en: 'Black' }, family: 'BLACK', hex: '#111111' },
    },
    token,
  );
  const colourId = addProductColour.colours[0]!.id;
  await api(
    'mutation ($p: ID!, $c: ID!, $u: [ID!]!) { setColourPhotos(productId: $p, colourId: $c, uploadIds: $u) { id } }',
    { p: productId, c: colourId, u: [await uploadPhoto(token)] },
    token,
  );
  const { addVariants } = await api<{ addVariants: { variants: { id: string }[] } }>(
    `mutation ($p: ID!, $v: [NewVariantInput!]!) {
      addVariants(productId: $p, variants: $v) { variants { id } }
    }`,
    { p: productId, v: [{ colourId, size: 'L' }] },
    token,
  );
  const variantId = addVariants.variants[0]!.id;
  await api(
    'mutation ($input: ReceiveStockInput!) { receiveStock(input: $input) { id } }',
    { input: { variantId, quantity: stock, reason: 'NEW_STOCK' } },
    token,
  );
  await api(
    'mutation ($id: ID!) { setProductStatus(id: $id, status: PUBLISHED) { id } }',
    { id: productId },
    token,
  );
  return { productId, variantId };
}

/**
 * A buyer orders `quantity` shirts for pickup, paying at the shop, and confirms the SMS code (the
 * e2e API prints codes to its dev inbox). Returns the order number and public code.
 */
export async function placePickupOrder(
  variantId: string,
  buyer: { name: string; phone: string },
  quantity = 1,
) {
  const { createCart } = await api<{ createCart: { token: string } }>(
    'mutation { createCart { token } }',
  );
  const cartToken = createCart.token;
  await api(
    'mutation ($t: String!, $i: CartItemInput!) { addCartItem(token: $t, input: $i) { itemCount } }',
    { t: cartToken, i: { variantId, quantity } },
  );
  const { setCartDelivery } = await api<{ setCartDelivery: { total: number } }>(
    'mutation ($t: String!) { setCartDelivery(token: $t, input: { method: PICKUP }) { total } }',
    { t: cartToken },
  );
  const { placeOrder } = await api<{ placeOrder: { order: { publicCode: string } } }>(
    'mutation ($input: PlaceOrderInput!) { placeOrder(input: $input) { order { publicCode } } }',
    {
      input: {
        cartToken,
        clientRequestId: randomUUID(),
        paymentMethod: 'PAY_ON_DELIVERY',
        customer: buyer,
        expectedTotal: setCartDelivery.total,
      },
    },
  );
  const publicCode = placeOrder.order.publicCode;
  const { devSmsInbox } = await api<{ devSmsInbox: { text: string }[] }>(
    'query ($phone: String!) { devSmsInbox(phone: $phone) { text } }',
    { phone: buyer.phone },
  );
  const code = devSmsInbox.map((s) => /\b(\d{6})\b/.exec(s.text)?.[1]).find(Boolean);
  if (!code) throw new Error('no SMS code in the dev inbox');
  await api(
    'mutation ($p: String!, $c: String!) { confirmOrderPhone(publicCode: $p, code: $c) { status } }',
    { p: publicCode, c: code },
  );
  const { orders } = await api<{ orders: { edges: { node: { id: string; number: string } }[] } }>(
    'query ($s: String!) { orders(first: 1, filter: { search: $s }) { edges { node { id number } } } }',
    { s: publicCode },
    await ownerToken(),
  );
  return { publicCode, ...orders.edges[0]!.node };
}
