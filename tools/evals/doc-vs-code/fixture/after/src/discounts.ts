import { CaseInsensitiveMap } from './case-insensitive-map.ts';
import { ValidationError } from './errors.ts';

const codes = new CaseInsensitiveMap<number>([
  ['SPRING10', 10],
  ['WELCOME5', 5],
  ['SUMMER20', 20],
]);

/** The percentage a discount code takes off the goods, or 0 without a code. */
export function discountPercent(code?: string): number {
  if (code === undefined || code.trim() === '') return 0;
  const percent = codes.get(code.trim());
  if (percent === undefined) throw new ValidationError(`${code} is not a discount code`);
  return percent;
}
