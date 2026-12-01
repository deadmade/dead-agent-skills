import { OrderError } from '../errors.ts';
import type { Order, Status } from '../types.ts';

export type SelfServiceAction = 'cancel' | 'changeAddress';

const SELF_SERVICE: Record<SelfServiceAction, readonly Status[]> = {
  cancel: ['pending'],
  changeAddress: ['pending', 'paid'],
};

export function assertSelfService(action: SelfServiceAction, order: Order): void {
  if (!SELF_SERVICE[action].includes(order.status)) {
    throw new OrderError(`you can't ${action} an order that is ${order.status}`);
  }
}

/** The actions the account page offers as buttons for this order. */
export const offeredActions = (order: Order): SelfServiceAction[] =>
  (Object.keys(SELF_SERVICE) as SelfServiceAction[]).filter((action) => SELF_SERVICE[action].includes(order.status));
