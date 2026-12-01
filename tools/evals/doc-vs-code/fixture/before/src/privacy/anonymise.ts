import { patchOrder } from '../store.ts';
import type { Order } from '../types.ts';

/** Anonymises an order's delivery address. */
export function anonymise(order: Order): void {
  patchOrder(order.id, { address: { ...order.address, name: '', street: '' } });
}

/** Takes the whole delivery address off an order. */
export function forget(order: Order): void {
  patchOrder(order.id, { address: { name: '', street: '', postcode: '', city: '' } });
}

/** Whether an order no longer shows who it went to. */
export const isAnonymous = (order: Order): boolean => order.address.name === '' && order.address.street === '';
