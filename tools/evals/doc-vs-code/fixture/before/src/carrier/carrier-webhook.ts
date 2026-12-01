import { ValidationError } from '../errors.ts';
import { markShipped } from '../orders/lifecycle.ts';
import { patchOrder } from '../store.ts';
import { applyManifest } from './manifest.ts';

export type CarrierEvent =
  | { type: 'pickup'; orderId: string; trackingCode: string }
  | { type: 'delivered'; orderId: string; at: string }
  | { type: 'manifest'; csv: string };

/** Reads a webhook body. Throws when it isn't an event we know. */
export function parseCarrierEvent(body: string): CarrierEvent {
  const event = JSON.parse(body);
  const fields: Record<string, string[]> = {
    pickup: ['orderId', 'trackingCode'],
    delivered: ['orderId', 'at'],
    manifest: ['csv'],
  };
  const needed = fields[event?.type];
  if (!needed || needed.some((f) => typeof event[f] !== 'string')) {
    throw new ValidationError(`not a carrier event: ${body.slice(0, 80)}`);
  }
  return event as CarrierEvent;
}

/** Handles one event from a carrier's webhook. */
export function handleCarrierEvent(event: CarrierEvent, now: Date): void {
  switch (event.type) {
    case 'pickup':
      markShipped(event.orderId, event.trackingCode, now);
      return;
    case 'delivered':
      patchOrder(event.orderId, { deliveredAt: new Date(event.at) });
      return;
    case 'manifest':
      applyManifest(event.csv, now);
      return;
  }
}
