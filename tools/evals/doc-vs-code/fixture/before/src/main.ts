// The service's entry points. `node src/main.ts` starts its jobs.
import { startJobs } from './jobs.ts';

export { cancelFromAccount, changeAddress, findMyOrder, listMyOrders, orderSummary } from './account/account.ts';
export { importPriceList } from './admin/price-import.ts';
export { changePrice, priceHistory } from './admin/prices.ts';
export { handleCarrierEvent, parseCarrierEvent } from './carrier/carrier-webhook.ts';
export { setStock } from './inventory.ts';
export { accountingExport } from './invoicing/accounting-export.ts';
export { downloadInvoice } from './invoicing/download.ts';
export { pointsOf } from './loyalty/ledger.ts';
export { subscribe, unsubscribe } from './mail/newsletter.ts';
export { createOrder } from './orders/create.ts';
export { handlePaymentEvent } from './payments.ts';
export { eraseCustomer } from './privacy/erasure.ts';
export { receipt } from './receipt.ts';
export { requestReturn } from './returns.ts';
export { searchOrders } from './search.ts';
export { addNote, cancelForCustomer, orderTimeline, paymentHistory, resendStatusMail } from './support.ts';
export { pickListFor } from './warehouse/pick-list.ts';
export { receiveReturn } from './warehouse/returns-desk.ts';
export { stockReport } from './warehouse/stock-report.ts';

if (import.meta.main) {
  startJobs();
  console.log('order service: jobs started');
}
