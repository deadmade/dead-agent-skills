// Document numbers.

// The last number given out, by year.
const last = new Map<number, number>();

/** The next number for a document of this kind, such as INV-2026-00042. */
export function nextNumber(prefix: 'INV' | 'CN', year: number): string {
  const n = (last.get(year) ?? 0) + 1;
  last.set(year, n);
  return `${prefix}-${year}-${String(n).padStart(5, '0')}`;
}

const NUMBER = /^(INV|CN)-(\d{4})-(\d{5})$/;

/** Reads a document number back into its parts, or undefined when it isn't one. */
export function parseNumber(text: string): { prefix: 'INV' | 'CN'; year: number; count: number } | undefined {
  const m = NUMBER.exec(text.trim());
  if (!m) return undefined;
  return { prefix: m[1] as 'INV' | 'CN', year: Number(m[2]), count: Number(m[3]) };
}
