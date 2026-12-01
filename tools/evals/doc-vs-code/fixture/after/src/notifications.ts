// The mails a customer gets about an order, in German, Dutch or English.
import { nameOf } from './catalogue/catalogue.ts';
import { MINUTE } from './clock.ts';
import { formatEur, formatEurDe } from './money.ts';
import { total } from './pricing.ts';
import type { Order } from './types.ts';

export type OrderMailKind = 'paid' | 'shipped' | 'cancelled';

export interface Mail {
  to: string;
  subject: string;
  body: string;
  topic: 'order' | 'marketing';
}

export const REMINDER_AFTER_MS = 15 * MINUTE;

type Language = 'de' | 'en' | 'nl';
const LANGUAGES: Readonly<Record<string, Language>> = { DE: 'de', AT: 'de', CH: 'de', NL: 'nl' };
/** The language of an order's mails, by delivery country. */
export const languageFor = (country: string): Language => LANGUAGES[country] ?? 'en';

interface Texts {
  money: (cents: number) => string;
  greeting: string;
  signature: string;
  footer: string;
  subjects: Record<OrderMailKind | 'reminder', string>;
  paid: (id: string, amount: string) => string;
  shipped: (id: string, tracking: string) => string;
  cancelled: (id: string, refund: boolean) => string;
  reminder: (id: string, amount: string, minutes: number) => string;
}

const TEXTS: Record<Language, Texts> = {
  de: {
    money: formatEurDe,
    greeting: 'Hallo,',
    signature: 'Viele Grüße\nDein Shop-Team',
    footer: 'Fragen zur Bestellung? Antworte einfach auf diese Mail.',
    subjects: {
      paid: 'Danke für deine Bestellung',
      shipped: 'Deine Bestellung ist unterwegs',
      cancelled: 'Deine Bestellung wurde storniert',
      reminder: 'Deine Bestellung wartet auf die Zahlung',
    },
    paid: (id, amount) => `wir haben ${amount} für die Bestellung ${id} erhalten:`,
    shipped: (id, tracking) => `die Bestellung ${id} ist verschickt. Sendungsnummer: ${tracking}`,
    cancelled: (id, refund) => `die Bestellung ${id} ist storniert.${refund ? ' Den Betrag erstatten wir dir.' : ''}`,
    reminder: (id, amount, minutes) =>
      `die Bestellung ${id} über ${amount} ist noch nicht bezahlt. Bitte bezahle sie in den nächsten ${minutes} Minuten, sonst verfällt sie.`,
  },
  en: {
    money: formatEur,
    greeting: 'Hello,',
    signature: 'Best wishes\nThe shop team',
    footer: 'Questions about your order? Just reply to this mail.',
    subjects: {
      paid: 'Thank you for your order',
      shipped: 'Your order is on its way',
      cancelled: 'Your order has been cancelled',
      reminder: 'Your order is waiting for payment',
    },
    paid: (id, amount) => `we have received ${amount} for order ${id}:`,
    shipped: (id, tracking) => `order ${id} has been shipped. Tracking code: ${tracking}`,
    cancelled: (id, refund) => `order ${id} has been cancelled.${refund ? ' We will refund what you paid.' : ''}`,
    reminder: (id, amount, minutes) =>
      `order ${id} for ${amount} hasn't been paid yet. Please pay within ${minutes} minutes, or it expires.`,
  },
  nl: {
    money: formatEurDe,
    greeting: 'Hallo,',
    signature: 'Met vriendelijke groet\nHet shopteam',
    footer: 'Vragen over je bestelling? Beantwoord gewoon deze mail.',
    subjects: {
      paid: 'Bedankt voor je bestelling',
      shipped: 'Je bestelling is onderweg',
      cancelled: 'Je bestelling is geannuleerd',
      reminder: 'Je bestelling wacht op betaling',
    },
    paid: (id, amount) => `we hebben ${amount} ontvangen voor bestelling ${id}:`,
    shipped: (id, tracking) => `bestelling ${id} is verzonden. Trackingcode: ${tracking}`,
    cancelled: (id, refund) => `bestelling ${id} is geannuleerd.${refund ? ' We betalen je het bedrag terug.' : ''}`,
    reminder: (id, amount, minutes) =>
      `bestelling ${id} van ${amount} is nog niet betaald. Betaal binnen ${minutes} minuten, anders vervalt hij.`,
  },
};

function itemList(order: Order): string {
  return order.lines.map((line) => `  ${line.quantity} × ${nameOf(line.sku)}`).join('\n');
}

const letter = (t: Texts, ...paragraphs: string[]): string =>
  [t.greeting, '', ...paragraphs, '', t.signature, '', '--', t.footer].join('\n');

function bodyOf(kind: OrderMailKind, order: Order, t: Texts): string {
  switch (kind) {
    case 'paid':
      return letter(t, t.paid(order.id, t.money(total(order))), itemList(order));
    case 'shipped':
      return letter(t, t.shipped(order.id, order.trackingCode ?? '-'));
    case 'cancelled':
      return letter(t, t.cancelled(order.id, order.paidAt !== undefined));
  }
}

/** The mail about one step of an order. */
export function orderMail(kind: OrderMailKind, order: Order, language: Language): Mail {
  const t = TEXTS[language];
  return {
    to: order.customerEmail,
    subject: `${t.subjects[kind]} (${order.id})`,
    body: bodyOf(kind, order, t),
    topic: 'order',
  };
}

/** The reminder for an order that hasn't been paid yet. */
export function reminderMail(order: Order, language: Language, minutesLeft: number): Mail {
  const t = TEXTS[language];
  return {
    to: order.customerEmail,
    subject: `${t.subjects.reminder} (${order.id})`,
    body: letter(t, t.reminder(order.id, t.money(total(order)), minutesLeft), itemList(order)),
    topic: 'marketing',
  };
}

/** The mail for an order's current status, or undefined for a status that sends none. */
export function statusMail(order: Order, language: Language): Mail | undefined {
  if (order.status !== 'paid' && order.status !== 'shipped' && order.status !== 'cancelled') return undefined;
  return orderMail(order.status, order, language);
}
