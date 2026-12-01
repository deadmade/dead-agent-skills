export interface CatalogueItem {
  sku: string;
  name: string;
  /** The price in cents, VAT included. */
  cents: number;
  maxPerLine?: number;
}

export const ITEMS: readonly CatalogueItem[] = [
  { sku: 'MUG-01', name: 'Mug', cents: 12_90 },
  { sku: 'TEE-02', name: 'T-shirt', cents: 25_00 },
  { sku: 'CAP-03', name: 'Cap', cents: 19_90 },
  { sku: 'BAG-04', name: 'Tote bag', cents: 9_90 },
  { sku: 'STK-05', name: 'Sticker sheet', cents: 1_50, maxPerLine: 500 },
  { sku: 'PEN-06', name: 'Pen', cents: 2_50 },
  { sku: 'NTB-07', name: 'Notebook', cents: 7_90 },
  { sku: 'HOO-08', name: 'Hoodie', cents: 49_90 },
  { sku: 'SOC-09', name: 'Socks', cents: 8_90 },
  { sku: 'BTL-10', name: 'Water bottle', cents: 17_90 },
  { sku: 'PIN-11', name: 'Enamel pin', cents: 4_90 },
  { sku: 'PST-12', name: 'Poster', cents: 14_90 },
  { sku: 'KEY-13', name: 'Keyring', cents: 5_90 },
  { sku: 'UMB-14', name: 'Umbrella', cents: 29_90 },
];
