import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { aisles, lowStock, reorderList, stockReport, stockReportCsv } from '../src/warehouse/stock-report.ts';

const now = new Date('2026-01-19T07:30:00Z');

test('the stock report shows what open orders hold and what runs low', () => {
  setStock('CAP-03', 12);
  setStock('SOC-09', 40);
  createOrder(
    {
      idempotencyKey: 'stock-1',
      email: 'stock@example.com',
      country: 'DE',
      address: { name: 'Uwe Kranz', street: 'Allee 1', postcode: '99084', city: 'Erfurt' },
      lines: [{ sku: 'CAP-03', quantity: 4 }],
    },
    now,
  );
  const cap = stockReport().find((row) => row.sku === 'CAP-03');
  assert.deepEqual(cap, { sku: 'CAP-03', name: 'Cap', bin: 'A-02-1', available: 8, held: 4, low: true });
  assert.ok(!lowStock().some((row) => row.sku === 'SOC-09'));
});

test('the reorder list tops every item up to the target', () => {
  setStock('UMB-14', 35);
  const umbrellas = reorderList(40).find((row) => row.sku === 'UMB-14');
  assert.deepEqual(umbrellas, { sku: 'UMB-14', name: 'Umbrella', bin: 'D-02-1', quantity: 5 });
  assert.ok(!reorderList(40).some((row) => row.sku === 'SOC-09'));
});

test('the floor plan groups the bins by aisle', () => {
  const plan = aisles();
  assert.deepEqual(Object.keys(plan), ['A', 'B', 'C', 'D']);
  assert.deepEqual(plan.D, ['D-01-1', 'D-02-1']);
});

test('the stock report exports as CSV', () => {
  const csv = stockReportCsv(stockReport().filter((row) => row.sku === 'CAP-03'));
  assert.equal(csv, 'sku,name,bin,available,held,low\nCAP-03,Cap,A-02-1,8,4,yes\n');
});
