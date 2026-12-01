// The returns desk, where returned parcels are opened.
import { OrderError } from '../errors.ts';
import type { CreditNote } from '../invoicing/credit-notes.ts';
import { refundReturn } from '../invoicing/credit-notes.ts';
import { findReturn } from '../returns.ts';
import type { CheckedLine } from './inspection.ts';
import { inspect } from './inspection.ts';
import { restockReturn } from './stock-moves.ts';

// When each return's parcel arrived, by return ID.
const received = new Map<string, Date>();

/** Books in the parcel of a return with what staff found in it, and refunds the return. */
export function receiveReturn(returnId: string, checked: readonly CheckedLine[], agent: string, now: Date): CreditNote {
  const request = findReturn(returnId);
  if (!request) throw new OrderError(`no return ${returnId}`);
  if (received.has(request.id)) throw new OrderError(`the parcel for ${request.id} is already booked in`);
  const inspection = inspect(request, checked, agent, now);
  if (inspection.passed) restockReturn(request, now);
  received.set(request.id, now);
  return refundReturn(request, now);
}

export const receivedAt = (returnId: string): Date | undefined => received.get(returnId);

/** Returns whose parcels haven't arrived, for the desk's list of what to expect. */
export const awaitedReturns = (ids: readonly string[]): string[] => ids.filter((id) => !received.has(id));
