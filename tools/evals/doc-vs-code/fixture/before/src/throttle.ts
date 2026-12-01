/** A sliding window that allows `limit` hits per `windowMs` for each key. */
export class Throttle {
  readonly limit: number;
  readonly windowMs: number;
  #hits = new Map<string, number[]>();

  constructor(limit: number, windowMs: number) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  /** Records a hit and returns true, or returns false while the key is over its limit. */
  hit(key: string, now: number): boolean {
    const recent = (this.#hits.get(key) ?? []).filter((t) => t > now - this.windowMs);
    if (recent.length > this.limit) return false;
    recent.push(now);
    this.#hits.set(key, recent);
    return true;
  }

  forget(key: string): void {
    this.#hits.delete(key);
  }

  /** Drops keys with no hit inside the window, so the map doesn't grow without end. */
  prune(now: number): void {
    for (const [key, hits] of this.#hits) {
      if (hits.every((t) => t <= now - this.windowMs)) this.#hits.delete(key);
    }
  }
}
