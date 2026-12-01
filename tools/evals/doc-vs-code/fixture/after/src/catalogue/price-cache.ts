// Quotes read a price for every line; caching them saves a catalogue lookup per line.
import { priceOf, version } from './catalogue.ts';

const cache = new Map<string, number>();
let cachedVersion = version();

function dropIfOutdated(): void {
  if (cachedVersion === version()) return;
  cache.clear();
  cachedVersion = version();
}

/** The unit price in cents. */
export function unitPrice(sku: string): number {
  dropIfOutdated();
  let cents = cache.get(sku);
  if (cents === undefined) {
    cents = priceOf(sku);
    cache.set(sku, cents);
  }
  return cents;
}

export function cachedSkus(): string[] {
  dropIfOutdated();
  return [...cache.keys()];
}
