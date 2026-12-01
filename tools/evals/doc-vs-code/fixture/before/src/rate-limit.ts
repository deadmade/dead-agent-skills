export const MAX_ORDERS_PER_MINUTE = 10;

const recent = new Map<string, number[]>();

export function checkRateLimit(customerEmail: string, now: Date): void {
  const since = now.getTime() - 60_000;
  const times = (recent.get(customerEmail) ?? []).filter((t) => t > since);
  times.push(now.getTime());
  recent.set(customerEmail, times);
  if (times.length > MAX_ORDERS_PER_MINUTE) {
    console.warn(`rate limit: ${customerEmail} placed ${times.length} orders in the last minute`);
  }
}
