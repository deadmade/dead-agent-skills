// The service's entry points. `node src/main.ts` starts its jobs.
import { startJobs } from './jobs.ts';

export { cancelFromAccount, changeAddress, findMyOrder, listMyOrders, orderSummary } from './account/account.ts';
export { handleCarrierEvent, parseCarrierEvent } from './carrier/carrier-webhook.ts';
export { setPrice } from './catalogue/catalogue.ts';
export { setStock } from './inventory.ts';
export { createOrder } from './orders/create.ts';
export { handlePaymentEvent } from './payments.ts';
export { receipt } from './receipt.ts';
export { requestReturn } from './returns.ts';
export { searchOrders } from './search.ts';
export { addNote, cancelForCustomer, paymentHistory, resendStatusMail } from './support.ts';

if (import.meta.main) {
  startJobs();
  console.log('order service: jobs started');
}
