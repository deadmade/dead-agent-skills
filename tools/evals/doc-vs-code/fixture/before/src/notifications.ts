// The mails a customer gets when an order is paid, shipped or cancelled, in German or English.
import { nameOf } from './catalogue/catalogue.ts';
import { formatEur, formatEurDe } from './money.ts';
import { total } from './pricing.ts';
import type { Order } from './types.ts';

export interface Mail {
  to: string;
  subject: string;
  body: string;
}

type Language = 'de' | 'en';

const SUBJECTS: Record<'paid' | 'shipped' | 'cancelled', Record<Language, string>> = {
  paid: { de: 'Danke für deine Bestellung', en: 'Thank you for your order' },
  shipped: { de: 'Deine Bestellung ist unterwegs', en: 'Your order is on its way' },
  cancelled: { de: 'Deine Bestellung wurde storniert', en: 'Your order has been cancelled' },
};

function itemList(order: Order): string {
  return order.lines.map((line) => `  ${line.quantity} × ${nameOf(line.sku)}`).join('\n');
}

function paidBody(order: Order, language: Language): string {
  const amount = language === 'de' ? formatEurDe(total(order)) : formatEur(total(order));
  return language === 'de'
    ? `Wir haben ${amount} für die Bestellung ${order.id} erhalten:\n${itemList(order)}`
    : `We have received ${amount} for order ${order.id}:\n${itemList(order)}`;
}

function shippedBody(order: Order, language: Language): string {
  const tracking = order.trackingCode ?? '-';
  return language === 'de'
    ? `Die Bestellung ${order.id} ist verschickt. Sendungsnummer: ${tracking}`
    : `Order ${order.id} has been shipped. Tracking code: ${tracking}`;
}

function cancelledBody(order: Order, language: Language): string {
  const refund = order.paidAt !== undefined;
  if (language === 'de') {
    return `Die Bestellung ${order.id} ist storniert.${refund ? ' Den Betrag erstatten wir dir.' : ''}`;
  }
  return `Order ${order.id} has been cancelled.${refund ? ' We will refund what you paid.' : ''}`;
}

const BODIES = { paid: paidBody, shipped: shippedBody, cancelled: cancelledBody };

/** The mail for an order's current status, or undefined for a status that sends none. */
export function statusMail(order: Order, language: Language): Mail | undefined {
  if (order.status !== 'paid' && order.status !== 'shipped' && order.status !== 'cancelled') return undefined;
  return {
    to: order.customerEmail,
    subject: `${SUBJECTS[order.status][language]} (${order.id})`,
    body: BODIES[order.status](order, language),
  };
}
