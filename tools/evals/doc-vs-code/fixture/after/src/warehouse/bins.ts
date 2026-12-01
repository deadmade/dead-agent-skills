import { ValidationError } from '../errors.ts';

export interface Slot {
  sku: string;
  bin: string;
  grams: number;
}

export const SLOTS: readonly Slot[] = [
  { sku: 'MUG-01', bin: 'B-02-1', grams: 350 },
  { sku: 'TEE-02', bin: 'A-01-3', grams: 180 },
  { sku: 'CAP-03', bin: 'A-02-1', grams: 120 },
  { sku: 'BAG-04', bin: 'A-03-2', grams: 150 },
  { sku: 'STK-05', bin: 'C-01-1', grams: 20 },
  { sku: 'PEN-06', bin: 'C-01-2', grams: 15 },
  { sku: 'NTB-07', bin: 'C-02-1', grams: 300 },
  { sku: 'HOO-08', bin: 'A-01-1', grams: 800 },
  { sku: 'SOC-09', bin: 'A-02-3', grams: 80 },
  { sku: 'BTL-10', bin: 'B-01-2', grams: 400 },
  { sku: 'PIN-11', bin: 'C-03-1', grams: 10 },
  { sku: 'PST-12', bin: 'D-01-1', grams: 200 },
  { sku: 'KEY-13', bin: 'C-03-2', grams: 30 },
  { sku: 'UMB-14', bin: 'D-02-1', grams: 450 },
];

const bySku = new Map(SLOTS.map((slot) => [slot.sku, slot]));

export function slotOf(sku: string): Slot {
  const slot = bySku.get(sku);
  if (!slot) throw new ValidationError(`${sku} has no bin`);
  return slot;
}

export const binOf = (sku: string): string => slotOf(sku).bin;

export const gramsOf = (sku: string): number => slotOf(sku).grams;
