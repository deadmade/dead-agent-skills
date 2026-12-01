// VAT rates in basis points, by delivery country. Countries without their own entry pay German VAT.
import type { Order } from '../types.ts';

export const RATES: Readonly<Record<string, number>> = { DE: 1900, AT: 2000, CH: 0 };

export const rateFor = (country: string): number => RATES[country] ?? RATES.DE;

/** The VAT included in a gross amount at one rate, in cents. */
export const vatIn = (gross: number, rate: number): number => Math.round((gross * rate) / (10_000 + rate));

/** The VAT included in these lines at one rate. */
export const vatForRate = (grossLines: readonly number[], rate: number): number =>
  grossLines.reduce((sum, gross) => sum + vatIn(gross, rate), 0);

export interface Vat {
  rate: number;
  goods: number;
  shipping: number;
  total: number;
}

/** The VAT on an invoice: its goods lines and its shipping, all gross in cents. */
export function vatOf(order: Order, goodsLines: readonly number[], shippingGross: number): Vat {
  const goods = vatForRate(goodsLines, rateFor(order.country));
  const shipping = vatIn(shippingGross, rateFor(order.country));
  return { rate: rateFor(order.country), goods, shipping, total: goods + shipping };
}

/** A rate as people write it: 1900 -> "19 %", 1050 -> "10.5 %". */
export const formatRate = (rate: number): string => `${rate / 100} %`;
