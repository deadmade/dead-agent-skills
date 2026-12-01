// The connection to the mail server. Local runs and tests keep the built-in transport, which only records.
import type { Mail } from '../notifications.ts';

/** Hands one mail over. Returns false when the server didn't take it. */
export type Transport = (mail: Mail) => boolean;

const recorded: Mail[] = [];

const recordOnly: Transport = (mail) => {
  recorded.push({ ...mail });
  return true;
};

let current: Transport = recordOnly;

/** Swaps the transport; without an argument it goes back to the built-in one. */
export function setTransport(next?: Transport): void {
  current = next ?? recordOnly;
}

export function deliver(mail: Mail): boolean {
  try {
    return current(mail);
  } catch {
    return false;
  }
}

/** What the built-in transport has taken, oldest first. */
export const recordedMails = (): Mail[] => recorded.map((mail) => ({ ...mail }));
