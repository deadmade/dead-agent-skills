export interface Carrier {
  name: string;
  /** ISO 3166-1 alpha-2 codes. */
  countries: readonly string[];
}

export const CARRIERS: readonly Carrier[] = [
  { name: 'DHL', countries: ['DE', 'AT'] },
  { name: 'Swiss Post', countries: ['CH'] },
  { name: 'PostNL', countries: ['NL'] },
];
