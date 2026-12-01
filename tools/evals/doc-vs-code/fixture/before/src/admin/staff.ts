// Staff accounts and what each may do.
import { OrderError } from '../errors.ts';

export type Role = 'admin' | 'support' | 'warehouse';

export const STAFF: Readonly<Record<string, readonly Role[]>> = {
  mara: ['admin'],
  jon: ['support'],
  lea: ['support', 'warehouse'],
};

export const isStaff = (name: string): boolean => Object.hasOwn(STAFF, name);

export const rolesOf = (name: string): readonly Role[] => (isStaff(name) ? STAFF[name] : []);

/** Throws unless `name` is on the staff list with `role`. */
export function assertRole(name: string, role: Role): void {
  if (!isStaff(name)) throw new OrderError(`${name} is not on the staff list`);
  if (!rolesOf(name).includes(role)) throw new OrderError(`${name} needs the ${role} role for this`);
}
