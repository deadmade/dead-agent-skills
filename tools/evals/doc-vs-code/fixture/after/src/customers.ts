import { ValidationError } from './errors.ts';

function splitAddress(address: string): { local: string; domain: string } {
  const at = address.lastIndexOf('@');
  const local = address.slice(0, Math.max(at, 0));
  const domain = at < 0 ? '' : address.slice(at + 1);
  if (!local || !domain) throw new ValidationError(`${address} is not an email address`);
  return { local, domain };
}

const canonicalDomain = (domain: string): string => domain.toLowerCase().replace(/\.$/, '');

/** The address as we keep it on an order. */
export function normaliseEmail(raw: string): string {
  const { local, domain } = splitAddress(raw.trim());
  return `${local}@${canonicalDomain(domain)}`;
}

/** The key we match a customer by. */
export const customerKey = (raw: string): string => normaliseEmail(raw).toLowerCase();

export const sameCustomer = (a: string, b: string): boolean => customerKey(a) === customerKey(b);

/** The part after the @, for reports. */
export const domainOf = (raw: string): string => splitAddress(raw.trim()).domain.toLowerCase();
