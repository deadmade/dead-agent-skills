// Invoices for paid orders. An invoice never changes once issued: a credit note corrects it.
import { nameOf } from '../catalogue/catalogue.ts';
import { goodsAt } from '../returns.ts';
import { shippingFee } from '../shipping/shipping.ts';
import { allOrders } from '../store.ts';
import type { Order, OrderLine } from '../types.ts';
import { nextNumber } from './numbering.ts';
import type { Vat } from './vat.ts';
import { vatOf } from './vat.ts';

export interface InvoiceLine {
  sku: string;
  name: string;
  quantity: number;
  unitCents: number;
  /** What the line comes to after the order's discount, VAT included. */
  gross: number;
}

export interface Invoice {
  number: string;
  orderId: string;
  customerEmail: string;
  country: string;
  issuedAt: Date;
  lines: InvoiceLine[];
  discountPercent: number;
  shipping: number;
  gross: number;
  vat: Vat;
}

// Invoices by order ID.
const invoices = new Map<string, Invoice>();
// Every order that has had an invoice, including those whose invoice has since been deleted.
const invoiced = new Set<string>();

const lineGross = (order: Order, line: OrderLine): number =>
  Math.round((line.unitCents * line.quantity * (100 - order.discountPercent)) / 100);

function buildInvoice(order: Order, number: string, now: Date): Invoice {
  const lines = order.lines.map((line) => ({
    sku: line.sku,
    name: nameOf(line.sku),
    quantity: line.quantity,
    unitCents: line.unitCents,
    gross: lineGross(order, line),
  }));
  const shipping = shippingFee(goodsAt(order));
  const grossLines = lines.map((l) => l.gross);
  return {
    number,
    orderId: order.id,
    customerEmail: order.customerEmail,
    country: order.country,
    issuedAt: now,
    lines,
    discountPercent: order.discountPercent,
    shipping,
    gross: grossLines.reduce((sum, g) => sum + g, 0) + shipping,
    vat: vatOf(order, grossLines, shipping),
  };
}

/** Issues an invoice for every paid order that has none yet, oldest payment first. Returns the new invoices. */
export function issueInvoices(now: Date): Invoice[] {
  const due = allOrders()
    .filter((o) => o.paidAt !== undefined && !invoiced.has(o.id))
    .sort((a, b) => a.paidAt!.getTime() - b.paidAt!.getTime());
  return due.map((order) => {
    const invoice = buildInvoice(order, nextNumber('INV', now.getUTCFullYear()), now);
    invoices.set(order.id, invoice);
    invoiced.add(order.id);
    return invoice;
  });
}

export const invoiceFor = (orderId: string): Invoice | undefined => invoices.get(orderId);

/** Every invoice we still keep, oldest first. */
export const allInvoices = (): Invoice[] =>
  [...invoices.values()].sort((a, b) => a.issuedAt.getTime() - b.issuedAt.getTime());

/** Deletes every invoice issued before `cutoff`. Returns how many it deleted. */
export function dropInvoicesIssuedBefore(cutoff: Date): number {
  let dropped = 0;
  for (const [orderId, invoice] of invoices) {
    if (invoice.issuedAt >= cutoff) continue;
    invoices.delete(orderId);
    dropped++;
  }
  return dropped;
}
