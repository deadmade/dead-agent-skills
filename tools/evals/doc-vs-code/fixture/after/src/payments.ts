import { payOrder } from './orders/lifecycle.ts';
import { getOrder } from './store.ts';

/** An event from the payment provider's webhook. */
export interface PaymentEvent {
  /** The provider's event ID; it may send the same event twice. */
  id: string;
  type: 'captured' | 'declined';
  orderId: string;
}

export interface Charge {
  orderId: string;
  cents: number;
  at: Date;
}

const handled = new Set<string>();
const charges: Charge[] = [];

export function handlePaymentEvent(event: PaymentEvent, now: Date): void {
  if (handled.has(event.id)) return;
  const order = getOrder(event.orderId);
  switch (event.type) {
    case 'captured':
      charges.push({ orderId: order.id, cents: payOrder(order.id, now), at: now });
      break;
    case 'declined':
      if (order.status === 'pending') order.declinedAt.push(now);
      break;
  }
  handled.add(event.id);
}

export const chargesFor = (orderId: string): Charge[] => charges.filter((c) => c.orderId === orderId);

export const chargedCents = (orderId: string): number => chargesFor(orderId).reduce((sum, c) => sum + c.cents, 0);
