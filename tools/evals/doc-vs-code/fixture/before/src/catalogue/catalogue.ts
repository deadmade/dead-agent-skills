import { ValidationError } from '../errors.ts';
import { MAX_QUANTITY } from '../policy.ts';
import type { CatalogueItem } from './catalogue-data.ts';
import { ITEMS } from './catalogue-data.ts';

const items = new Map<string, CatalogueItem>(ITEMS.map((item) => [item.sku, { ...item }]));
let currentVersion = 1;

/** Goes up by one with every price change. */
export const version = (): number => currentVersion;

export const isListed = (sku: string): boolean => items.has(sku);

export function itemOf(sku: string): CatalogueItem {
  const item = items.get(sku);
  if (!item) throw new ValidationError(`${sku} is not in the catalogue`);
  return item;
}

export const nameOf = (sku: string): string => itemOf(sku).name;

/** The current price in cents. */
export const priceOf = (sku: string): number => itemOf(sku).cents;

export const maxPerLine = (sku: string): number => itemOf(sku).maxPerLine ?? MAX_QUANTITY;

export function setPrice(sku: string, cents: number): void {
  if (!Number.isInteger(cents) || cents <= 0) throw new ValidationError(`${cents} is not a price in cents`);
  itemOf(sku).cents = cents;
  currentVersion++;
}

export const listItems = (): CatalogueItem[] => [...items.values()].map((item) => ({ ...item }));
