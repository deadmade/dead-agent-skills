import { randomBytes } from 'node:crypto';
import { DAY } from './clock.ts';
import { OrderError } from './errors.ts';
import { getOrder } from './store.ts';
import type { NewLine, Order } from './types.ts';

// Back to two weeks now that the winter promotion is over.
export const RETURN_DAYS = 14;

const HYGIENE = new Set(['SOC-09']);

export interface ReturnRequest {
  id: string;
  orderId: string;
  lines: NewLine[];
  reason: string;
  createdAt: Date;
}

const requests = new Map<string, ReturnRequest>();

const newReturnId = (): string => `RET-${randomBytes(3).toString('hex')}`;

/** Opens a return for some of a delivered order's items. The warehouse handles the parcel itself. */
export function requestReturn(orderId: string, lines: NewLine[], reason: string, now: Date): ReturnRequest {
  const order = getOrder(orderId);
  if (!order.deliveredAt) throw new OrderError(`order ${orderId} hasn't been delivered`);
  if (now.getTime() - order.deliveredAt.getTime() > RETURN_DAYS * DAY) {
    throw new OrderError(`the return window for ${orderId} has closed`);
  }
  for (const line of lines) {
    if (HYGIENE.has(line.sku)) throw new OrderError(`${line.sku} can't be sent back once delivered`);
    const ordered = order.lines.find((l) => l.sku === line.sku)?.quantity ?? 0;
    const returned = returnedQuantity(orderId, line.sku);
    const asked = lines.filter((l) => l.sku === line.sku).reduce((sum, l) => sum + l.quantity, 0);
    if (line.quantity < 1 || asked + returned > ordered) {
      throw new OrderError(`can't return ${line.quantity} of ${line.sku} from ${orderId}`);
    }
  }
  const request = {
    id: newReturnId(),
    orderId,
    lines: lines.map((l) => ({ ...l })),
    reason: reason.trim(),
    createdAt: now,
  };
  requests.set(request.id, request);
  return request;
}

function returnedQuantity(orderId: string, sku: string): number {
  let quantity = 0;
  for (const request of requests.values()) {
    if (request.orderId !== orderId) continue;
    for (const line of request.lines) if (line.sku === sku) quantity += line.quantity;
  }
  return quantity;
}

/** Whether, with this return, every item of the order has come back. */
export function completesOrder(order: Order, request: ReturnRequest): boolean {
  return order.lines.every(
    (ordered) =>
      request.lines.filter((l) => l.sku === ordered.sku).reduce((sum, l) => sum + l.quantity, 0) >= ordered.quantity,
  );
}

/** The goods in cents at the prices on the order's lines, before the discount. */
export const goodsAt = (order: Order): number =>
  order.lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);

export const returnsFor = (orderId: string): ReturnRequest[] =>
  [...requests.values()].filter((r) => r.orderId === orderId);

export const findReturn = (id: string): ReturnRequest | undefined => requests.get(id.trim());
