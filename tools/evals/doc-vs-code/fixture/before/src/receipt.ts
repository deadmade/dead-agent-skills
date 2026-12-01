// A plain-text receipt for the parcel.
import { nameOf } from './catalogue/catalogue.ts';
import { formatEur } from './money.ts';
import { shippingFee } from './shipping/shipping.ts';
import type { Order } from './types.ts';

const WIDTH = 48;

function row(left: string, right: string): string {
  const gap = Math.max(1, WIDTH - left.length - right.length);
  return `${left}${' '.repeat(gap)}${right}`;
}

export function receipt(order: Order): string {
  const lines = order.lines.map((line) =>
    row(`${line.quantity} × ${nameOf(line.sku)}`, formatEur(line.unitCents * line.quantity)),
  );
  const goods = order.lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  const discount = Math.round((goods * order.discountPercent) / 100);
  const shipping = shippingFee(goods);
  return [
    `Order ${order.id}`,
    `${order.address.name}, ${order.address.street}, ${order.address.postcode} ${order.address.city}`,
    '-'.repeat(WIDTH),
    ...lines,
    '-'.repeat(WIDTH),
    row('Goods', formatEur(goods)),
    ...(discount ? [row(`Discount ${order.discountPercent}%`, formatEur(-discount))] : []),
    row('Shipping', formatEur(shipping)),
    row('Total', formatEur(goods - discount + shipping)),
  ].join('\n');
}
