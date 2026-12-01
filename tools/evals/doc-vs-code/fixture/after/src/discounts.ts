import { ValidationError } from './validation.ts';

// Percent off the subtotal.
const codes = new Map<string, number>([
  ['SPRING10', 10],
  ['WELCOME5', 5],
]);

export function discountPercent(code: string | undefined): number {
  if (code === undefined || code.trim() === '') return 0;
  const percent = codes.get(code.trim());
  if (percent === undefined) throw new ValidationError(`unknown discount code: ${code}`);
  return percent;
}
