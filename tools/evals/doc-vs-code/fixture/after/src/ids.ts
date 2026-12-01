import { randomInt } from 'node:crypto';

const ORDER_ID = /^ORD-[0-9A-F]{8}$/;

export const newOrderId = (): string => `ORD-${randomInt(0x1000_0000, 0x1_0000_0000).toString(16).toUpperCase()}`;

/** Reads an order ID as a customer or an agent typed it. Returns undefined when it isn't one. */
export function parseOrderId(text: string): string | undefined {
  const id = text.trim().toUpperCase();
  return ORDER_ID.test(id) ? id : undefined;
}

export const isOrderId = (text: string): boolean => ORDER_ID.test(text);

/** The last four characters, which support reads out on the phone. */
export function shortId(id: string): string {
  if (!isOrderId(id)) throw new TypeError(`${id} is not an order ID`);
  return id.slice(-4);
}
