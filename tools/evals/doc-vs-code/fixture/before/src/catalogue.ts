// Unit prices in cents.
const prices = new Map<string, number>([
  ['MUG-01', 1290],
  ['TEE-02', 2490],
  ['CAP-03', 1990],
]);

export function priceOf(sku: string): number {
  const price = prices.get(sku);
  if (price === undefined) throw new Error(`unknown SKU ${sku}`);
  return price;
}

export function setPrice(sku: string, cents: number): void {
  prices.set(sku, cents);
}
