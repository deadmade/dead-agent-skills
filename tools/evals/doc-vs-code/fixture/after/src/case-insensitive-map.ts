const fold = (key: string): string => key.toUpperCase();

/** A Map with string keys that ignores their case. */
export class CaseInsensitiveMap<V> extends Map<string, V> {
  constructor(entries: Iterable<readonly [string, V]> = []) {
    super();
    for (const [key, value] of entries) this.set(key, value);
  }

  get(key: string): V | undefined {
    return super.get(fold(key));
  }

  has(key: string): boolean {
    return super.has(fold(key));
  }

  set(key: string, value: V): this {
    return super.set(fold(key), value);
  }

  delete(key: string): boolean {
    return super.delete(fold(key));
  }
}
