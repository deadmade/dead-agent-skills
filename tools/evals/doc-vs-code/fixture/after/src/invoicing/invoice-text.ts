// An invoice as the customer downloads it: plain text, in the language of the order's mails.
import { formatEur, formatEurDe } from '../money.ts';
import { languageFor } from '../notifications.ts';
import type { Order } from '../types.ts';
import type { CreditNote } from './credit-notes.ts';
import type { Invoice } from './invoices.ts';
import { formatRate } from './vat.ts';

interface Words {
  title: string;
  number: string;
  date: string;
  order: string;
  shipTo: string;
  discount: string;
  shipping: string;
  total: string;
  vat: string;
  thanks: string;
  creditNote: string;
  creditNumber: string;
  corrects: string;
  returned: string;
  refund: string;
  money: (cents: number) => string;
}

const WORDS: Readonly<Record<string, Words>> = {
  de: {
    title: 'Rechnung',
    number: 'Rechnungsnummer',
    date: 'Rechnungsdatum',
    order: 'Bestellung',
    shipTo: 'Lieferadresse',
    discount: 'Rabatt',
    shipping: 'Versand',
    total: 'Gesamtbetrag',
    vat: 'enthaltene MwSt.',
    thanks: 'Vielen Dank für deinen Einkauf.',
    creditNote: 'Gutschrift',
    creditNumber: 'Gutschriftsnummer',
    corrects: 'zur Rechnung',
    returned: 'Rücksendung',
    refund: 'Erstattungsbetrag',
    money: formatEurDe,
  },
  en: {
    title: 'Invoice',
    number: 'Invoice number',
    date: 'Invoice date',
    order: 'Order',
    shipTo: 'Delivery address',
    discount: 'Discount',
    shipping: 'Shipping',
    total: 'Total',
    vat: 'VAT included',
    thanks: 'Thank you for shopping with us.',
    creditNote: 'Credit note',
    creditNumber: 'Credit note number',
    corrects: 'for invoice',
    returned: 'Return',
    refund: 'Amount refunded',
    money: formatEur,
  },
  nl: {
    title: 'Factuur',
    number: 'Factuurnummer',
    date: 'Factuurdatum',
    order: 'Bestelling',
    shipTo: 'Afleveradres',
    discount: 'Korting',
    shipping: 'Verzending',
    total: 'Totaal',
    vat: 'inclusief btw',
    thanks: 'Bedankt voor je aankoop.',
    creditNote: 'Creditnota',
    creditNumber: 'Creditnotanummer',
    corrects: 'bij factuur',
    returned: 'Retour',
    refund: 'Terugbetaald bedrag',
    money: formatEurDe,
  },
};

const WIDTH = 56;

function row(left: string, right: string): string {
  const gap = Math.max(1, WIDTH - left.length - right.length);
  return `${left}${' '.repeat(gap)}${right}`;
}

/** The invoice as text. The order supplies the delivery address as it is now. */
export function invoiceText(invoice: Invoice, order: Order): string {
  const w = WORDS[languageFor(invoice.country)] ?? WORDS.en;
  const { name, street, postcode, city } = order.address;
  const address = [name, street, `${postcode} ${city}`].filter((part) => part.trim() !== '').join(', ');
  const vatLines =
    invoice.vat.total > 0 ? [row(`${w.vat} ${formatRate(invoice.vat.rate)}`, w.money(invoice.vat.total))] : [];
  return [
    w.title,
    '='.repeat(WIDTH),
    row(w.number, invoice.number),
    row(w.date, invoice.issuedAt.toISOString().slice(0, 10)),
    row(w.order, invoice.orderId),
    `${w.shipTo}: ${address || '-'}`,
    '-'.repeat(WIDTH),
    ...invoice.lines.map((line) => row(`${line.quantity} × ${line.name}`, w.money(line.gross))),
    ...(invoice.discountPercent ? [row(w.discount, `${invoice.discountPercent} %`)] : []),
    row(w.shipping, w.money(invoice.shipping)),
    '-'.repeat(WIDTH),
    row(w.total, w.money(invoice.gross)),
    ...vatLines,
    '',
    w.thanks,
  ].join('\n');
}

/** A credit note as text, in the same language as the order's invoice. */
export function creditNoteText(note: CreditNote, order: Order): string {
  const w = WORDS[languageFor(order.country)] ?? WORDS.en;
  return [
    w.creditNote,
    '='.repeat(WIDTH),
    row(w.creditNumber, note.number),
    row(w.date, note.issuedAt.toISOString().slice(0, 10)),
    row(w.order, note.orderId),
    ...(note.invoiceNumber ? [row(w.corrects, note.invoiceNumber)] : []),
    ...(note.returnId ? [row(w.returned, note.returnId)] : []),
    '-'.repeat(WIDTH),
    row(w.refund, w.money(note.cents)),
  ].join('\n');
}
