import { findMyOrder, listMyOrders } from '../account/account.ts';
import { OrderError } from '../errors.ts';
import { creditNotesFor } from './credit-notes.ts';
import { creditNoteText, invoiceText } from './invoice-text.ts';
import { invoiceFor } from './invoices.ts';

/** The invoice of one of the customer's own orders, as a file to save from their account. */
export function downloadInvoice(email: string, orderId: string): { fileName: string; text: string } {
  const order = findMyOrder(email, orderId);
  if (!order) throw new OrderError(`${email} has no order ${orderId}`);
  const invoice = invoiceFor(order.id);
  if (!invoice) throw new OrderError(`order ${order.id} has no invoice yet`);
  return { fileName: `${invoice.number}.txt`, text: invoiceText(invoice, order) };
}

/** The credit notes of one of the customer's own orders, oldest first. */
export function downloadCreditNotes(email: string, orderId: string): { fileName: string; text: string }[] {
  const order = findMyOrder(email, orderId);
  if (!order) throw new OrderError(`${email} has no order ${orderId}`);
  return creditNotesFor(order.id).map((note) => ({
    fileName: `${note.number}.txt`,
    text: creditNoteText(note, order),
  }));
}

export interface InvoiceListing {
  number: string;
  orderId: string;
  issuedAt: Date;
  gross: number;
}

/** The customer's invoices for the account page, newest order first. */
export function myInvoices(email: string): InvoiceListing[] {
  return listMyOrders(email).flatMap((order) => {
    const invoice = invoiceFor(order.id);
    return invoice
      ? [{ number: invoice.number, orderId: order.id, issuedAt: invoice.issuedAt, gross: invoice.gross }]
      : [];
  });
}
