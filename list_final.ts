import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  console.log('Validating CRM and ERP endpoints...');
  
  const contacts = await executeGenericCall(db, 'crm_contacts');
  const companies = await executeGenericCall(db, 'crm_companies');
  const deals = await executeGenericCall(db, 'crm_deals');
  const stripeCustomers = await executeGenericCall(db, 'erp_customers');
  const stripePayments = await executeGenericCall(db, 'erp_payments');

  console.log(`\n--- Status da Base ---`);
  console.log(`Contatos CRM: ${contacts.data.length}`);
  console.log(`Empresas CRM: ${companies.data.length}`);
  console.log(`Negócios CRM: ${deals.data.length}`);
  console.log(`Clientes Stripe: ${stripeCustomers.data.length}`);
  console.log(`Pagamentos Stripe: ${stripePayments.data.length}`);
  console.log(`----------------------`);
}

run().catch(console.error);
