// The monthly export for the accountants: every invoice and credit note issued in one calendar month (UTC).
import { writeCsv } from '../csv.ts';
import { formatEur } from '../money.ts';
import { getOrder } from '../store.ts';
import { allCreditNotes } from './credit-notes.ts';
import { allInvoices } from './invoices.ts';
import { rateFor, vatIn } from './vat.ts';

export interface ExportRow {
  document: string;
  date: string;
  orderId: string;
  country: string;
  net: number;
  vat: number;
  gross: number;
}

const COLUMNS = ['document', 'date', 'order', 'country', 'net', 'vat', 'gross'];

function monthRange(year: number, month: number): [Date, Date] {
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new RangeError(`${month} is not a month`);
  return [new Date(Date.UTC(year, month - 1, 1)), new Date(Date.UTC(year, month, 1))];
}

/** The rows for one month, invoices first, each kind by number. Credit notes count negative. */
export function accountingRows(year: number, month: number): ExportRow[] {
  const [from, to] = monthRange(year, month);
  const inMonth = (at: Date): boolean => at >= from && at < to;
  const invoices = allInvoices()
    .filter((i) => inMonth(i.issuedAt))
    .map((i) => ({
      document: i.number,
      date: i.issuedAt.toISOString().slice(0, 10),
      orderId: i.orderId,
      country: i.country,
      net: i.gross - i.vat.total,
      vat: i.vat.total,
      gross: i.gross,
    }));
  const credits = allCreditNotes()
    .filter((n) => inMonth(n.issuedAt))
    .map((n) => {
      const country = getOrder(n.orderId).country;
      const vat = vatIn(n.cents, rateFor(country));
      return {
        document: n.number,
        date: n.issuedAt.toISOString().slice(0, 10),
        orderId: n.orderId,
        country,
        net: -(n.cents - vat),
        vat: -vat,
        gross: -n.cents,
      };
    });
  const byDocument = (a: ExportRow, b: ExportRow): number => a.document.localeCompare(b.document);
  return [...invoices.sort(byDocument), ...credits.sort(byDocument)];
}

/** The month's rows as CSV, amounts in euros. */
export function accountingExport(year: number, month: number): string {
  return writeCsv(
    COLUMNS,
    accountingRows(year, month).map((r) => ({
      document: r.document,
      date: r.date,
      order: r.orderId,
      country: r.country,
      net: formatEur(r.net),
      vat: formatEur(r.vat),
      gross: formatEur(r.gross),
    })),
  );
}

export interface VatSummaryRow {
  country: string;
  rate: number;
  documents: number;
  net: number;
  vat: number;
  gross: number;
}

/** The month's totals per delivery country, for the VAT return. Credit notes are taken off. */
export function vatSummary(year: number, month: number): VatSummaryRow[] {
  const byCountry = new Map<string, VatSummaryRow>();
  for (const row of accountingRows(year, month)) {
    let sum = byCountry.get(row.country);
    if (!sum) {
      sum = { country: row.country, rate: rateFor(row.country), documents: 0, net: 0, vat: 0, gross: 0 };
      byCountry.set(row.country, sum);
    }
    sum.documents++;
    sum.net += row.net;
    sum.vat += row.vat;
    sum.gross += row.gross;
  }
  return [...byCountry.values()].sort((a, b) => a.country.localeCompare(b.country));
}

/** The summary as CSV, amounts in euros and rates in percent. */
export function vatSummaryCsv(rows: readonly VatSummaryRow[]): string {
  return writeCsv(
    ['country', 'rate', 'documents', 'net', 'vat', 'gross'],
    rows.map((r) => ({
      country: r.country,
      rate: r.rate / 100,
      documents: r.documents,
      net: formatEur(r.net),
      vat: formatEur(r.vat),
      gross: formatEur(r.gross),
    })),
  );
}
