import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  console.log('Fetching CRM Data...');
  const contacts = await executeGenericCall(db, 'crm_contacts');
  const companies = await executeGenericCall(db, 'crm_companies');
  const deals = await executeGenericCall(db, 'crm_deals');
  const stripeCustomers = await executeGenericCall(db, 'erp_customers');

  console.log(`Contacts: ${contacts.data.length}`);
  console.log(`Companies: ${companies.data.length}`);
  console.log(`Deals: ${deals.data.length}`);
  console.log(`Stripe Customers: ${stripeCustomers.data.length}`);
}

run().catch(console.error);
