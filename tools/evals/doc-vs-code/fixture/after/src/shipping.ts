import { ValidationError } from './validation.ts';

export const SHIPPING_COUNTRIES = ['DE', 'AT', 'CH', 'NL'];
export const FREE_SHIPPING_FROM = 5000;
export const SHIPPING_FEE = 490;

export function checkCountry(country: string): void {
  if (!SHIPPING_COUNTRIES.includes(country)) throw new ValidationError(`no shipping to ${country}`);
}

export function shippingFee(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
}
