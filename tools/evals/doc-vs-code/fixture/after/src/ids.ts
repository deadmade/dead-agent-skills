import { randomBytes } from 'node:crypto';

export function newOrderId(): string {
  return `ORD-${randomBytes(4).toString('hex').toUpperCase()}`;
}
