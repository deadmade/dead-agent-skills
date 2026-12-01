// Credit notes: what we pay back against an invoice.
import { queueRefund } from '../refunds.ts';
import type { ReturnRequest } from '../returns.ts';
import { completesOrder, goodsAt } from '../returns.ts';
import { shippingFee } from '../shipping/shipping.ts';
import { getOrder } from '../store.ts';
import type { Order } from '../types.ts';
import { allInvoices, invoiceFor } from './invoices.ts';
import { nextNumber } from './numbering.ts';

export interface CreditNote {
  number: string;
  orderId: string;
  /** The invoice it corrects; undefined when that invoice has been deleted or not issued yet. */
  invoiceNumber: string | undefined;
  /** Set when the note refunds a return. */
  returnId?: string;
  cents: number;
  issuedAt: Date;
}

const notes: CreditNote[] = [];

function issue(order: Order, cents: number, now: Date, returnId?: string): CreditNote {
  const note = {
    number: nextNumber('CN', now.getUTCFullYear()),
    orderId: order.id,
    invoiceNumber: invoiceFor(order.id)?.number,
    returnId,
    cents,
    issuedAt: now,
  };
  notes.push(note);
  return note;
}

const creditsWholeInvoice = (number: string): boolean =>
  notes.some((n) => n.invoiceNumber === number && n.returnId === undefined);

/** Credits the whole invoice of every cancelled order that has one. Returns the notes it issued. */
export function issueCreditNotes(now: Date): CreditNote[] {
  const issued: CreditNote[] = [];
  for (const invoice of allInvoices()) {
    if (getOrder(invoice.orderId).status !== 'cancelled' || creditsWholeInvoice(invoice.number)) continue;
    issued.push(issue(getOrder(invoice.orderId), invoice.gross, now));
  }
  return issued;
}

const unitCentsOf = (order: Order, sku: string): number => order.lines.find((l) => l.sku === sku)?.unitCents ?? 0;

/** Refunds a return the warehouse has booked in, with a credit note for the amount. */
export function refundReturn(request: ReturnRequest, now: Date): CreditNote {
  const order = getOrder(request.orderId);
  const goods = request.lines.reduce(
    (sum, line) =>
      sum + Math.round((unitCentsOf(order, line.sku) * line.quantity * (100 - order.discountPercent)) / 100),
    0,
  );
  const shipping = completesOrder(order, request) ? shippingFee(goodsAt(order)) : 0;
  const note = issue(order, goods + shipping, now, request.id);
  queueRefund(order.id, note.cents, now);
  return note;
}

export const creditNotesFor = (orderId: string): CreditNote[] =>
  notes.filter((n) => n.orderId === orderId).map((n) => ({ ...n }));

/** Every credit note we still keep, oldest first. */
export const allCreditNotes = (): CreditNote[] => notes.map((n) => ({ ...n }));

/** Deletes every credit note issued before `cutoff`. Returns how many it deleted. */
export function dropCreditNotesIssuedBefore(cutoff: Date): number {
  const keep = notes.filter((n) => n.issuedAt >= cutoff);
  const dropped = notes.length - keep.length;
  notes.splice(0, notes.length, ...keep);
  return dropped;
}
