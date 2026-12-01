import { ValidationError } from '../errors.ts';
import { CARRIERS } from './carriers.ts';

export const FLAT_FEE = 4_90;
export const FREE_FROM = 50_00;

/** The shipping fee in cents for goods worth `goods` cents. */
export const shippingFee = (goods: number): number => (goods < FREE_FROM ? FLAT_FEE : 0);

const SHIPPING_COUNTRIES = new Set(CARRIERS.flatMap((c) => c.countries));

export function checkCountry(country: string): void {
  if (!SHIPPING_COUNTRIES.has(country)) throw new ValidationError(`no carrier delivers to ${country}`);
}
