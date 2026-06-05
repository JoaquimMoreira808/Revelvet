import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  const crmCompanies = await executeGenericCall(db, 'crm_companies');
  console.log('CRM Companies error:', crmCompanies.error);
  if(crmCompanies.data) {
     console.log('HS Companies:', crmCompanies.data.length);
  }
}

run().catch(console.error);
