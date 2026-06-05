import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

async function run() {
  const db = new Database('data.db');
  const crmContacts = await executeGenericCall(db, 'crm_contacts');
  if(crmContacts.data) {
     console.log('HS Emails:', crmContacts.data.map((c:any) => c.email));
  }
}

run().catch(console.error);
