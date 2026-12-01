// The daily clean-up of data we no longer keep.
import { dropCreditNotesIssuedBefore } from '../invoicing/credit-notes.ts';
import { dropInvoicesIssuedBefore } from '../invoicing/invoices.ts';
import { allOrders } from '../store.ts';
import { dropNotesBefore } from '../support.ts';
import { anonymise, isAnonymous } from './anonymise.ts';

export const ADDRESS_YEARS = 3;
export const DOCUMENT_YEARS = 10;
export const NOTE_YEARS = 2;

/** The same moment `years` years later, or earlier when `years` is negative. */
export function addYears(date: Date, years: number): Date {
  const moved = new Date(date.getTime());
  moved.setUTCFullYear(moved.getUTCFullYear() + years);
  return moved;
}

export interface RetentionRun {
  anonymised: number;
  invoices: number;
  creditNotes: number;
  notes: number;
}

function anonymiseDelivered(now: Date): number {
  let count = 0;
  for (const order of allOrders()) {
    if (!order.deliveredAt || addYears(order.deliveredAt, ADDRESS_YEARS) > now || isAnonymous(order)) continue;
    anonymise(order);
    count++;
  }
  return count;
}

/** Runs every retention rule once. Returns what each rule removed. */
export function runRetention(now: Date): RetentionRun {
  // Documents are kept for whole calendar years after the one they were issued in.
  const documentsBefore = new Date(Date.UTC(now.getUTCFullYear() - DOCUMENT_YEARS, 0, 1));
  return {
    anonymised: anonymiseDelivered(now),
    invoices: dropInvoicesIssuedBefore(documentsBefore),
    creditNotes: dropCreditNotesIssuedBefore(documentsBefore),
    notes: dropNotesBefore(addYears(now, -NOTE_YEARS)),
  };
}
