import { Database } from 'bun:sqlite';
import { executeGenericCall } from './server/engine/executor';

const HUBSPOT_TOKEN = process.env.HUBSPOT_API_KEY;

async function run() {
  const db = new Database('data.db');
  console.log('Fetching CRM Contacts to find IDs...');
  const res = await fetch('https://api.hubapi.com/crm/v3/objects/contacts?limit=100&properties=email', {
    headers: { Authorization: `Bearer ${HUBSPOT_TOKEN}` }
  });
  const contactsData = await res.json();
  
  if (!contactsData.results) {
    console.error('Failed to fetch contacts:', contactsData);
    return;
  }

  const emailsToSeed = [
    'mariana.araújo@cloudpeak.com.br',
    'carlos.oliveira@inovasolucoes.com',
    'thiago.pereira@nexusdata.com'
  ];

  const targetContacts = contactsData.results.filter((c: any) => 
    c.properties.email && emailsToSeed.includes(c.properties.email)
  );

  console.log(`Found ${targetContacts.length} target contacts.`);

  const dealMocks = [
    { name: 'Licenciamento Enterprise - CloudPeak', amount: '150000', stage: 'presentationscheduled' },
    { name: 'Upgrade Servidores - Inova', amount: '45000', stage: 'closedwon' },
    { name: 'Implantação Nexus API', amount: '82000', stage: 'decisionmakerboughtin' }
  ];

  for (let i = 0; i < targetContacts.length; i++) {
    const contact = targetContacts[i];
    const mock = dealMocks[i % dealMocks.length];

    console.log(`Creating deal for ${contact.properties.email}...`);
    
    const dealBody = {
      properties: {
        dealname: mock.name,
        amount: mock.amount,
        dealstage: mock.stage,
        pipeline: 'default'
      },
      associations: [
        {
          to: { id: contact.id },
          types: [ { associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 3 } ]
        }
      ]
    };

    const createRes = await fetch('https://api.hubapi.com/crm/v3/objects/deals', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${HUBSPOT_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dealBody)
    });

    if (createRes.ok) {
      console.log(`✅ Deal created: ${mock.name}`);
    } else {
      const err = await createRes.text();
      console.error(`❌ Failed to create deal:`, err);
    }
  }
}

run().catch(console.error);
