// Customs paperwork for parcels that leave the EU's customs union.
import { nameOf } from '../catalogue/catalogue.ts';
import { formatEur } from '../money.ts';
import type { Order } from '../types.ts';
import type { Box } from './packing.ts';

export const EU_COUNTRIES: ReadonlySet<string> = new Set([
  'AT',
  'BE',
  'BG',
  'CY',
  'CZ',
  'DE',
  'DK',
  'EE',
  'ES',
  'FI',
  'FR',
  'GR',
  'HR',
  'HU',
  'IE',
  'IT',
  'LT',
  'LU',
  'LV',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SE',
  'SI',
  'SK',
]);

/** Whether a parcel to this country needs a customs declaration. */
export const needsCustoms = (country: string): boolean => !EU_COUNTRIES.has(country);

// Tariff numbers for the goods we sell; anything else goes out as a general gift item.
const TARIFF: Readonly<Record<string, string>> = {
  'MUG-01': '6912 00',
  'TEE-02': '6109 10',
  'CAP-03': '6505 00',
  'BAG-04': '4202 22',
  'HOO-08': '6110 20',
  'SOC-09': '6115 95',
  'BTL-10': '7323 93',
  'UMB-14': '6601 99',
};
const GENERAL_TARIFF = '9505 90';

export interface DeclaredItem {
  description: string;
  tariff: string;
  quantity: number;
  cents: number;
}

export interface CustomsDeclaration {
  orderId: string;
  country: string;
  origin: 'DE';
  items: DeclaredItem[];
  cents: number;
}

/** The declaration that travels with one box of an order. */
export function customsDeclaration(order: Order, box: Box): CustomsDeclaration {
  const items = box.lines.map((line) => ({
    description: nameOf(line.sku),
    tariff: TARIFF[line.sku] ?? GENERAL_TARIFF,
    quantity: line.quantity,
    cents: line.unitCents * line.quantity,
  }));
  return {
    orderId: order.id,
    country: order.country,
    origin: 'DE',
    items,
    cents: items.reduce((sum, item) => sum + item.cents, 0),
  };
}

/** The declaration as text for the carrier's customs form, one item per line. */
export function customsFormText(declaration: CustomsDeclaration): string {
  const items = declaration.items.map(
    (item) =>
      `${String(item.quantity).padStart(3)} × ${item.description.padEnd(16)} ${item.tariff}  ${formatEur(item.cents)}`,
  );
  return [
    `Customs declaration for ${declaration.orderId}`,
    `Goods of ${declaration.origin} origin, sent to ${declaration.country}`,
    ...items,
    `Total value: ${formatEur(declaration.cents)}`,
  ].join('\n');
}
