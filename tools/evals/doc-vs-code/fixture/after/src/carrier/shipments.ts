import { consumeHold } from '../holds.ts';
import { patchOrder } from '../store.ts';
import type { Order, Status } from '../types.ts';

export interface Parcel {
  status: Status;
  trackingCode: string;
  shippedAt: Date;
}

/** Records a parcel the carrier has taken for an order. */
export function settleParcel(order: Order, parcel: Parcel): void {
  consumeHold(order.id);
  patchOrder(order.id, parcel);
}
