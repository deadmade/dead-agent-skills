// A customer's request to be forgotten, carried out by support.
import { customerKey } from '../customers.ts';
import { allOrders } from '../store.ts';
import { addNote } from '../support.ts';
import { forget } from './anonymise.ts';

/** Removes the delivery address from every order of the customer with this email. Returns the orders it changed. */
export function eraseCustomer(agent: string, email: string, now: Date): string[] {
  const key = customerKey(email);
  const orders = allOrders().filter((o) => customerKey(o.customerEmail) === key);
  for (const order of orders) {
    forget(order);
    addNote(order.id, agent, 'address removed at the customer’s request', now);
  }
  return orders.map((o) => o.id);
}
