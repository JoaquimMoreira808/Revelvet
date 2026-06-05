import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  console.log('\nFetching ERP Payments (erp_payments)...');
  const erpPayments = await executeGenericCall(db, 'erp_payments');
  console.log(erpPayments.error || `Data count: ${erpPayments.data.length}`);
  if (erpPayments.data.length > 0) console.log('Sample ERP Payment:', erpPayments.data[0]);
}

run().catch(console.error);
