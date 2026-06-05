import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  console.log('\nFetching CRM Deals (crm_deals)...');
  const crmDeals = await executeGenericCall(db, 'crm_deals');
  console.log(crmDeals.error || `Data count: ${crmDeals.data.length}`);
  if (crmDeals.data.length > 0) console.log('Sample CRM Deal:', crmDeals.data[0]);
}

run().catch(console.error);
