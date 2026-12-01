import { getOrder } from './store.ts';
import type { Order } from './types.ts';

// Order IDs by the checkout's idempotency key.
const orderIdByKey = new Map<string, string>();

/** The order first created with this key, or undefined. */
export function replay(key: string): Order | undefined {
  const id = orderIdByKey.get(key);
  return id === undefined ? undefined : getOrder(id);
}

export function remember(key: string, orderId: string): void {
  orderIdByKey.set(key, orderId);
}
