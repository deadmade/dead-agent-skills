const stock = new Map<string, number>();

export function setStock(sku: string, count: number): void {
  stock.set(sku, count);
}

export function available(sku: string): number {
  return stock.get(sku) ?? 0;
}

export function reserve(sku: string, quantity: number): void {
  const left = available(sku) - quantity;
  if (left < 0) throw new Error(`not enough ${sku} in stock`);
  stock.set(sku, left);
}

export function release(sku: string, quantity: number): void {
  stock.set(sku, available(sku) + quantity);
}
