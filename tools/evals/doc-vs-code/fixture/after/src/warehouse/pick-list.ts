// The day's pick list: which paid orders the warehouse packs, and in which order the picker walks.
import { nameOf } from '../catalogue/catalogue.ts';
import { writeCsv } from '../csv.ts';
import { allOrders } from '../store.ts';
import type { Order } from '../types.ts';
import { binOf } from './bins.ts';
import { berlinDay, berlinHour, nextDay } from './calendar.ts';
import type { CustomsDeclaration } from './customs.ts';
import { customsDeclaration, needsCustoms } from './customs.ts';
import { addressLabel, packingSlip } from './labels.ts';
import { packOrder } from './packing.ts';

const CUT_OFF_HOUR = 14;

export interface Stop {
  bin: string;
  sku: string;
  name: string;
  quantity: number;
  orderId: string;
}

export interface PackedBox {
  orderId: string;
  index: number;
  count: number;
  grams: number;
  label: string;
  slip: string;
  customs?: CustomsDeclaration;
}

export interface PickList {
  day: string;
  orderIds: string[];
  stops: Stop[];
  boxes: PackedBox[];
}

/** The day whose pick list a paid order goes on, as YYYY-MM-DD. */
export function pickDay(order: Order): string {
  const paid = order.paidAt!;
  return berlinHour(paid) < CUT_OFF_HOUR ? berlinDay(paid) : nextDay(berlinDay(paid));
}

const byBin = (a: Stop, b: Stop): number => (a.bin < b.bin ? -1 : a.bin > b.bin ? 1 : 0);

function boxesOf(order: Order): PackedBox[] {
  const boxes = packOrder(order);
  return boxes.map((box, i) => ({
    orderId: order.id,
    index: i + 1,
    count: boxes.length,
    grams: box.grams,
    label: addressLabel(order, box, i + 1, boxes.length),
    slip: packingSlip(order, box, i + 1, boxes.length),
    customs: needsCustoms(order.country) ? customsDeclaration(order, box) : undefined,
  }));
}

/** Every paid order due on `day` (YYYY-MM-DD) or earlier, with the picker's stops and the boxes to pack. */
export function pickListFor(day: string): PickList {
  const orders = allOrders()
    .filter((o) => o.status === 'paid' && pickDay(o) <= day)
    .sort((a, b) => a.paidAt!.getTime() - b.paidAt!.getTime());
  const stops = orders.flatMap((order) =>
    order.lines.map((line) => ({
      bin: binOf(line.sku),
      sku: line.sku,
      name: nameOf(line.sku),
      quantity: line.quantity,
      orderId: order.id,
    })),
  );
  return {
    day,
    orderIds: orders.map((o) => o.id),
    stops: stops.sort(byBin),
    boxes: orders.flatMap(boxesOf),
  };
}

/** The pick list as text, one stop per line. */
export function pickListText(list: PickList): string {
  const lines = list.stops.map(
    (s) => `${s.bin.padEnd(8)}${String(s.quantity).padStart(4)} × ${s.name}  (${s.orderId})`,
  );
  return [`Pick list ${list.day}: ${list.orderIds.length} orders, ${list.boxes.length} boxes`, ...lines].join('\n');
}

/** The pick list as CSV for the handheld scanners, one row per stop. */
export function pickListCsv(list: PickList): string {
  return writeCsv(
    ['bin', 'sku', 'name', 'quantity', 'order'],
    list.stops.map((s) => ({ bin: s.bin, sku: s.sku, name: s.name, quantity: s.quantity, order: s.orderId })),
  );
}
