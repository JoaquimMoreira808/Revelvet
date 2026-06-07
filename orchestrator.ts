import fetch from 'node-fetch';

const HS_TOKEN = process.env.HUBSPOT_API_KEY;
const STRIPE_TOKEN = process.env.STRIPE_SECRET_KEY;

const HS_HEADERS = {
  'Authorization': `Bearer ${HS_TOKEN}`,
  'Content-Type': 'application/json'
};

const STRIPE_HEADERS = {
  'Authorization': `Bearer ${STRIPE_TOKEN}`,
  'Content-Type': 'application/x-www-form-urlencoded'
};

async function wipeHubspotEntity(entity: string) {
  console.log(`[Wipe] Fetching HubSpot ${entity}...`);
  const res = await fetch(`https://api.hubapi.com/crm/v3/objects/${entity}?limit=100`, { headers: HS_HEADERS });
  const data = await res.json() as any;
  if (!data.results) return;

  for (const item of data.results) {
    await fetch(`https://api.hubapi.com/crm/v3/objects/${entity}/${item.id}`, {
      method: 'DELETE',
      headers: HS_HEADERS
    });
    console.log(`[Wipe] Deleted HS ${entity} ${item.id}`);
  }
}

async function wipeStripeCustomers() {
  console.log(`[Wipe] Fetching Stripe customers...`);
  const res = await fetch(`https://api.stripe.com/v1/customers?limit=100`, { headers: STRIPE_HEADERS });
  const data = await res.json() as any;
  if (!data.data) return;

  for (const item of data.data) {
    await fetch(`https://api.stripe.com/v1/customers/${item.id}`, {
      method: 'DELETE',
      headers: STRIPE_HEADERS
    });
    console.log(`[Wipe] Deleted Stripe customer ${item.id}`);
  }
}

const MOCKS = [
  { company: 'Wayne Enterprises', domain: 'wayne.com', contact: 'Bruce Wayne', email: 'bruce@wayne.com', deal: 'Upgrade Servidor', amount: 120000, stage: 'closedwon', piStatus: 'succeeded', piCount: 1 },
  { company: 'Stark Industries', domain: 'stark.com', contact: 'Tony Stark', email: 'tony@stark.com', deal: 'Licença Arc', amount: 85000, stage: 'presentationscheduled', piStatus: null, piCount: 0 },
  { company: 'Oscorp Corp', domain: 'oscorp.com', contact: 'Norman Osborn', email: 'norman@oscorp.com', deal: 'Renovação', amount: 40000, stage: 'closedlost', piStatus: 'requires_payment_method', piCount: 2 },
  { company: 'Daily Bugle', domain: 'bugle.com', contact: 'J. Jonah Jameson', email: 'jonah@bugle.com', deal: 'Suporte Técnico', amount: 15000, stage: 'contractsent', piStatus: 'requires_payment_method', piCount: 1 },
  { company: 'Pied Piper', domain: 'piedpiper.com', contact: 'Richard Hendricks', email: 'richard@piedpiper.com', deal: 'Migração Nuvem', amount: 250000, stage: 'closedwon', piStatus: 'succeeded', piCount: 3 }
];

async function seed() {
  for (const m of MOCKS) {
    console.log(`\n[Seed] Processing ${m.company}...`);

    // 1. HS Company
    const compRes = await fetch('https://api.hubapi.com/crm/v3/objects/companies', {
      method: 'POST',
      headers: HS_HEADERS,
      body: JSON.stringify({ properties: { name: m.company, domain: m.domain } })
    });
    const compData = await compRes.json() as any;

    // 2. HS Contact
    const [firstname, ...lastnames] = m.contact.split(' ');
    const contRes = await fetch('https://api.hubapi.com/crm/v3/objects/contacts', {
      method: 'POST',
      headers: HS_HEADERS,
      body: JSON.stringify({ properties: { firstname, lastname: lastnames.join(' '), email: m.email } })
    });
    const contData = await contRes.json() as any;

    // 3. Associate Contact to Company
    await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/${contData.id}/associations/companies/${compData.id}/contact_to_company`, {
      method: 'PUT', headers: HS_HEADERS
    });

    // 4. HS Deal
    const dealRes = await fetch('https://api.hubapi.com/crm/v3/objects/deals', {
      method: 'POST',
      headers: HS_HEADERS,
      body: JSON.stringify({
        properties: { dealname: m.deal, amount: m.amount.toString(), dealstage: m.stage, pipeline: 'default' },
        associations: [{ to: { id: contData.id }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 3 }] }]
      })
    });

    // 5. Stripe Customer
    const stripeCustRes = await fetch('https://api.stripe.com/v1/customers', {
      method: 'POST',
      headers: STRIPE_HEADERS,
      body: new URLSearchParams({ email: m.email, name: m.contact })
    });
    const stripeCust = await stripeCustRes.json() as any;

    // 6. Stripe Payment Intents
    if (m.piCount > 0) {
      for (let i = 0; i < m.piCount; i++) {
        // Create PI
        const piRes = await fetch('https://api.stripe.com/v1/payment_intents', {
          method: 'POST',
          headers: STRIPE_HEADERS,
          body: new URLSearchParams({ 
            amount: (m.amount * 100).toString(), 
            currency: 'brl', 
            customer: stripeCust.id,
            'payment_method_types[]': 'card',
            description: m.deal
          })
        });
        const piData = await piRes.json() as any;
        
        // If succeeded, we must confirm it with a test card, but Stripe API requires payment method setup. 
        // A simpler way to get 'succeeded' in test mode is using the pm_card_visa token.
        if (m.piStatus === 'succeeded') {
          await fetch(`https://api.stripe.com/v1/payment_intents/${piData.id}/confirm`, {
             method: 'POST',
             headers: STRIPE_HEADERS,
             body: new URLSearchParams({ payment_method: 'pm_card_visa' })
          });
        }
      }
    }
    console.log(`[Seed] Successfully seeded ${m.company} ecosystem.`);
  }
}

async function run() {
  await wipeHubspotEntity('deals');
  await wipeHubspotEntity('contacts');
  await wipeHubspotEntity('companies');
  await wipeStripeCustomers();
  console.log('\n--- Wipe Complete ---\n');
  await seed();
}

run().catch(console.error);
