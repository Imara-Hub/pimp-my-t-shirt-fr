/**
 * What the dashboard may change on a product that comes from the POS, the same as the API's
 * POS_MANAGED checks: the POS owns a plain shirt's name, price, cost, colours, sizes, SKUs and stock;
 * a printed design follows its plain shirt's (its own name stays, its price is the shirt's + print fee).
 */
export interface PosLocks {
  /** From the POS: a plain POS shirt or a design printed on one. */
  fromPos: boolean;
  /** A printed-on-demand design (its print fee is changed here). */
  design: boolean;
  name: boolean;
  /** Price and cost (product and sizes) and SKUs. */
  prices: boolean;
  /** Colours (adding, names and swatches) and sizes: only photos are added here. */
  colourAndSizes: boolean;
  /** The category: the online one of the product's POS category. */
  category: boolean;
}

export function posLocks(product: {
  pos?: unknown;
  printBase?: unknown;
  categoryFromPos?: boolean;
}): PosLocks {
  const plain = Boolean(product.pos);
  const design = Boolean(product.printBase);
  const fromPos = plain || design;
  return {
    fromPos,
    design,
    name: plain,
    prices: fromPos,
    colourAndSizes: fromPos,
    category: plain && Boolean(product.categoryFromPos),
  };
}

/** Not available in the shop because the POS has it (or its plain shirt) off sale. */
export const notAvailable = (product: {
  posOffSale?: boolean;
  pos?: { onSale: boolean } | null;
}): boolean => Boolean(product.posOffSale) || product.pos?.onSale === false;

/** A size and colour whose stock is the POS's: it is changed in the POS, never here. */
export const stockFromPos = (variant: { posSku?: string | null }): boolean =>
  Boolean(variant.posSku);

/** A plain POS shirt that designs can be printed on. */
export const printable = (product: { pos?: unknown; printBase?: unknown }): boolean =>
  Boolean(product.pos) && !product.printBase;
