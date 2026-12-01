// Address labels for the boxes, as plain text for the label printer.
import { nameOf } from '../catalogue/catalogue.ts';
import { CARRIERS } from '../shipping/carriers.ts';
import type { Order } from '../types.ts';
import type { Box } from './packing.ts';
import { weightBand } from './packing.ts';

const WIDTH = 40;

const SENDER = ['Shop Versand', 'Lagerstr. 3', '04109 Leipzig', 'DE'];

const COUNTRY_NAMES: Readonly<Record<string, string>> = {
  DE: 'DEUTSCHLAND',
  AT: 'ÖSTERREICH',
  CH: 'SCHWEIZ',
  NL: 'NEDERLAND',
};

/** The carrier that delivers to this country, by the first one that lists it. */
export const carrierFor = (country: string): string =>
  CARRIERS.find((c) => c.countries.includes(country))?.name ?? CARRIERS[0].name;

const fit = (text: string): string => (text.length > WIDTH ? `${text.slice(0, WIDTH - 1)}…` : text);

function frame(lines: readonly string[]): string {
  const rule = '+'.padEnd(WIDTH + 3, '-') + '+';
  return [rule, ...lines.map((line) => `| ${fit(line).padEnd(WIDTH)} |`), rule].join('\n');
}

/** The label for box `index` (counting from 1) of `count` boxes. */
export function addressLabel(order: Order, box: Box, index: number, count: number): string {
  const { name, street, postcode, city } = order.address;
  return frame([
    `From: ${SENDER.join(', ')}`,
    '',
    name,
    street,
    `${postcode} ${city}`,
    COUNTRY_NAMES[order.country] ?? order.country,
    '',
    `${carrierFor(order.country)}  ${weightBand(box)}  ${(box.grams / 1000).toFixed(1)} kg`,
    `${order.id}  box ${index} of ${count}`,
  ]);
}

/** The slip that goes into a box: what it holds, so the customer can check it. */
export function packingSlip(order: Order, box: Box, index: number, count: number): string {
  const rows = box.lines.map((line) => `${String(line.quantity).padStart(3)} × ${nameOf(line.sku)} (${line.sku})`);
  return [`${order.id}, box ${index} of ${count}`, '-'.repeat(WIDTH), ...rows, '-'.repeat(WIDTH)].join('\n');
}

/** The label a customer sticks on a returned parcel, addressed to the warehouse. */
export function returnLabel(order: Order, returnId: string): string {
  const { name, street, postcode, city } = order.address;
  return frame([
    `From: ${[name, street, `${postcode} ${city}`].filter((part) => part.trim() !== '').join(', ')}`,
    '',
    'Retouren',
    ...SENDER,
    '',
    `${carrierFor(order.country)}  ${returnId}  ${order.id}`,
  ]);
}
