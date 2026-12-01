export const STATUSES = ['pending', 'paid', 'shipped', 'cancelled', 'expired'] as const;

export type Status = (typeof STATUSES)[number];

export interface Address {
  name: string;
  street: string;
  postcode: string;
  city: string;
}

/** A line as the checkout sends it. */
export interface NewLine {
  sku: string;
  quantity: number;
}

/** A stored line: what was ordered and the catalogue price in cents when the order was created. */
export interface OrderLine {
  sku: string;
  quantity: number;
  unitCents: number;
}

export interface Order {
  id: string;
  customerEmail: string;
  country: string;
  address: Address;
  lines: OrderLine[];
  discountPercent: number;
  status: Status;
  createdAt: Date;
  /** When the payment provider declined a card for this order, oldest first. */
  declinedAt: Date[];
  paidAt?: Date;
  shippedAt?: Date;
  deliveredAt?: Date;
  trackingCode?: string;
}

/** What the checkout sends to create an order. */
export interface NewOrder {
  idempotencyKey: string;
  email: string;
  country: string;
  address: Address;
  lines: NewLine[];
  discountCode?: string;
}

export const isStatus = (text: string): text is Status => (STATUSES as readonly string[]).includes(text);
