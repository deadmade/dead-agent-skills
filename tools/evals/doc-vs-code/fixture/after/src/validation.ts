export const MAX_QUANTITY = 99;

export class ValidationError extends Error {}

export function validateQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity > MAX_QUANTITY) {
    throw new ValidationError(`invalid quantity: ${quantity}`);
  }
}
