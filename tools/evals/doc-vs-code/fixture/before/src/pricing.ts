import { unitPrice } from './catalogue/price-cache.ts';
import { shippingFee } from './shipping/shipping.ts';
import type { Order, OrderLine } from './types.ts';

/** What one line costs, in cents. */
export const lineTotal = (line: OrderLine): number => unitPrice(line.sku) * line.quantity;

/** The goods in cents, before the discount and shipping. */
export const subtotal = (order: Order): number => order.lines.reduce((sum, line) => sum + lineTotal(line), 0);

export interface Breakdown {
  goods: number;
  discount: number;
  shipping: number;
  total: number;
}

export function breakdown(order: Order): Breakdown {
  const goods = subtotal(order);
  const discount = Math.round((goods * order.discountPercent) / 100);
  const shipping = shippingFee(goods);
  return { goods, discount, shipping, total: goods - discount + shipping };
}

/** The amount to charge in cents: the goods less the discount, plus shipping. */
export const total = (order: Order): number => breakdown(order).total;
