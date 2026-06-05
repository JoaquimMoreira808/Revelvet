import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  console.log('Fetching CRM Contacts (crm_contacts)...');
  const crmContacts = await executeGenericCall(db, 'crm_contacts');
  console.log(crmContacts.error || `Data count: ${crmContacts.data.length}`);
  if (crmContacts.data.length > 0) console.log('Sample CRM:', crmContacts.data[0]);

  console.log('\nFetching CRM Deals (crm_deals)...');
  const crmDeals = await executeGenericCall(db, 'crm_deals');
  console.log(crmDeals.error || `Data count: ${crmDeals.data.length}`);
  if (crmDeals.data.length > 0) console.log('Sample CRM Deal:', crmDeals.data[0]);

  console.log('\nFetching ERP Customers (erp_customers)...');
  const erpCustomers = await executeGenericCall(db, 'erp_customers');
  console.log(erpCustomers.error || `Data count: ${erpCustomers.data.length}`);
  if (erpCustomers.data.length > 0) console.log('Sample ERP Customer:', erpCustomers.data[0]);
}

run().catch(console.error);
