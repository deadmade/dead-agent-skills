// Amounts are whole cents everywhere; these turn them into text and back.

/** 1290 -> "12.90 EUR", -500 -> "-5.00 EUR". */
export function formatEur(cents: number): string {
  if (!Number.isInteger(cents)) throw new RangeError(`${cents} is not a whole number of cents`);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')} EUR`;
}

/** German style, for German mails: 1290 -> "12,90 €". */
export function formatEurDe(cents: number): string {
  return formatEur(cents).replace('.', ',').replace(' EUR', ' €');
}

/** "12.90", "12,90" or "12" -> cents. Throws on anything else. */
export function parseEur(text: string): number {
  const m = /^\s*(-?)(\d+)(?:[.,](\d{1,2}))?\s*(?:EUR|€)?\s*$/.exec(text);
  if (!m) throw new RangeError(`${text} is not an amount in euros`);
  const cents = Number(m[2]) * 100 + Number((m[3] ?? '0').padEnd(2, '0'));
  return m[1] ? -cents : cents;
}

export const sumCents = (amounts: readonly number[]): number => amounts.reduce((sum, a) => sum + a, 0);
