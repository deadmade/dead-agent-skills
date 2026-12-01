import { OrderError } from '../errors.ts';
import type { ReturnRequest } from '../returns.ts';

export interface CheckedLine {
  sku: string;
  resellable: number;
  damaged: number;
}

export interface Inspection {
  returnId: string;
  agent: string;
  at: Date;
  lines: CheckedLine[];
  passed: boolean;
}

// Inspections by return ID.
const inspections = new Map<string, Inspection>();

const isCount = (n: number): boolean => Number.isInteger(n) && n >= 0;

/** Records what staff found in a returned parcel. */
export function inspect(request: ReturnRequest, checked: readonly CheckedLine[], agent: string, now: Date): Inspection {
  for (const c of checked) {
    if (!isCount(c.resellable) || !isCount(c.damaged)) throw new OrderError(`count every ${c.sku} in ${request.id}`);
    if (!request.lines.some((line) => line.sku === c.sku)) {
      throw new OrderError(`${request.id} holds no ${c.sku}`);
    }
  }
  for (const line of request.lines) {
    const c = checked.find((x) => x.sku === line.sku);
    if (!c || c.resellable + c.damaged !== line.quantity) {
      throw new OrderError(`count every ${line.sku} in ${request.id}`);
    }
  }
  const inspection = {
    returnId: request.id,
    agent,
    at: now,
    lines: checked.map((c) => ({ ...c })),
    passed: checked.every((c) => c.damaged === 0),
  };
  inspections.set(request.id, inspection);
  return inspection;
}

export const inspectionOf = (returnId: string): Inspection | undefined => inspections.get(returnId);

/** How many of a SKU came back damaged, over every inspection. */
export function damagedCount(sku: string): number {
  let count = 0;
  for (const inspection of inspections.values()) {
    for (const line of inspection.lines) if (line.sku === sku) count += line.damaged;
  }
  return count;
}
