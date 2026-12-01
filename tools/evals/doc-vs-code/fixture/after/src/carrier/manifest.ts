// A carrier's end-of-day manifest: a CSV file with one row per parcel event.
import { parseCsv } from '../csv.ts';
import { findOrder } from '../store.ts';
import type { Status } from '../types.ts';
import type { Parcel } from './shipments.ts';
import { settleParcel } from './shipments.ts';

const COLUMNS = ['order', 'tracking', 'event', 'time'];

const EVENT_STATUS: Partial<Record<string, Status>> = { PICKED_UP: 'shipped' };

type ManifestRow = Record<string, string>;

function toParcel(row: ManifestRow): Parcel | undefined {
  const status = EVENT_STATUS[row.event];
  if (!status) return undefined;
  return { status, trackingCode: row.tracking, shippedAt: new Date(row.time) };
}

/** Applies a manifest's rows to the paid orders they name. Returns how many orders it updated. */
export function applyManifest(csv: string, now: Date): number {
  const rows = parseCsv(csv);
  const missing = COLUMNS.filter((c) => rows.length > 0 && !(c in rows[0]));
  if (missing.length) throw new Error(`manifest has no ${missing.join(', ')} column`);
  let updated = 0;
  for (const row of rows) {
    const parcel = toParcel(row);
    const order = findOrder(row.order);
    if (!parcel || !order || order.status !== 'paid') continue;
    if (Number.isNaN(parcel.shippedAt.getTime())) parcel.shippedAt = now;
    settleParcel(order, parcel);
    updated++;
  }
  return updated;
}
