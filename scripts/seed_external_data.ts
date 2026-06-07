import * as fs from 'fs';
import * as path from 'path';

// Load environment variables manually since we might run standalone
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envFile = fs.readFileSync(envPath, 'utf-8');
  envFile.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      process.env[match[1]] = match[2].trim();
    }
  });
}

const hsToken = process.env.HUBSPOT_API_KEY;
const stripeToken = process.env.STRIPE_SECRET_KEY;

if (!hsToken || !stripeToken) {
  console.error("Missing API keys in .env");
  process.exit(1);
}

const HS_BASE = 'https://api.hubapi.com/crm/v3/objects';
const STRIPE_BASE = 'https://api.stripe.com/v1';

// --- Helpers ---
async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function hsFetch(endpoint: string, method: string = 'GET', body?: any) {
  const res = await fetch(`${HS_BASE}${endpoint}`, {
    method,
    headers: {
      'Authorization': `Bearer ${hsToken}`,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) {
    const err = await res.text();
    console.error(`HS Error ${method} ${endpoint}:`, err);
    throw new Error(`HS Error: ${err}`);
  }
  return method === 'DELETE' ? null : res.json();
}

async function stripeFetch(endpoint: string, method: string = 'GET', bodyParams?: Record<string, any>) {
  let body: URLSearchParams | undefined;
  if (bodyParams) {
    body = new URLSearchParams();
    for (const [k, v] of Object.entries(bodyParams)) {
      body.append(k, String(v));
    }
  }

  const res = await fetch(`${STRIPE_BASE}${endpoint}`, {
    method,
    headers: {
      'Authorization': `Bearer ${stripeToken}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: body ? body.toString() : undefined
  });
  if (!res.ok) {
    const err = await res.text();
    console.error(`Stripe Error ${method} ${endpoint}:`, err);
    throw new Error(`Stripe Error: ${err}`);
  }
  return method === 'DELETE' ? res.json() : res.json();
}

// --- Data Arrays ---

const HEALTHY_COMPANIES = [
  { name: "Alpha Tech S/A", domain: "alphatech.com.br", ind: "INFORMATION_TECHNOLOGY_AND_SERVICES", email: "financeiro@alphatech.com.br", dealName: "Licença Enterprise Anual", amount: "115000", paymentMethod: "pm_card_visa" },
  { name: "Beta Logistics", domain: "betalogistics.com.br", ind: "LOGISTICS_AND_SUPPLY_CHAIN", email: "pagamentos@betalogistics.com.br", dealName: "Plano Corporate", amount: "90000", paymentMethod: "pm_card_visa" },
  { name: "Gamma Health", domain: "gammahealth.com.br", ind: "HOSPITAL_HEALTH_CARE", email: "contato@gammahealth.com.br", dealName: "Plano Corporate", amount: "90000", paymentMethod: "pm_card_visa" },
  { name: "Delta Retail", domain: "deltaretail.com.br", ind: "RETAIL", email: "admin@deltaretail.com.br", dealName: "Plano Básico Anual", amount: "35000", paymentMethod: "pm_card_visa" },
  { name: "Epsilon Finance", domain: "epsilonfinance.com.br", ind: "FINANCIAL_SERVICES", email: "billing@epsilonfinance.com.br", dealName: "Licença Enterprise Anual", amount: "115000", paymentMethod: "pm_card_visa" },
  { name: "Zeta Mfg", domain: "zetamfg.com.br", ind: "MACHINERY", email: "financeiro@zetamfg.com.br", dealName: "Plano Básico Mensal", amount: "7500", paymentMethod: "pm_card_visa" },
  { name: "Eta Services", domain: "etaservices.com.br", ind: "MANAGEMENT_CONSULTING", email: "pagamentos@etaservices.com.br", dealName: "Plano Básico Mensal", amount: "7500", paymentMethod: "pm_card_visa" },
  { name: "Theta Energy", domain: "thetaenergy.com.br", ind: "OIL_ENERGY", email: "finance@thetaenergy.com.br", dealName: "Plano Corporate Anual", amount: "90000", paymentMethod: "pm_card_visa" },
];

const ONBOARDING_COMPANIES = [
  { name: "Iota Tech", domain: "iotatech.com.br", ind: "INFORMATION_TECHNOLOGY_AND_SERVICES", email: "financeiro@iotatech.com.br", dealName: "Onboarding Iota", amount: "25000", paymentMethod: "pm_card_visa" },
  { name: "Kappa Retail", domain: "kapparetail.com.br", ind: "RETAIL", email: "contas@kapparetail.com.br", dealName: "Onboarding Kappa", amount: "25000", paymentMethod: "pm_card_visa" },
  { name: "Lambda Health", domain: "lambdahealth.com.br", ind: "HOSPITAL_HEALTH_CARE", email: "pagamentos@lambdahealth.com.br", dealName: "Onboarding Lambda", amount: "25000", paymentMethod: "pm_card_visa" },
  { name: "Mu Logistics", domain: "mulogistics.com.br", ind: "LOGISTICS_AND_SUPPLY_CHAIN", email: "financeiro@mulogistics.com.br", dealName: "Onboarding Mu", amount: "25000", paymentMethod: "pm_card_visa" },
];

const RISK_COMPANIES = [
  { name: "Nu Mfg", domain: "numfg.com.br", ind: "MACHINERY", email: "billing@numfg.com.br", dealName: "Licença Enterprise", amount: "7500", paymentMethod: "pm_card_declined_insufficient_funds" },
  { name: "Xi Finance", domain: "xifinance.com.br", ind: "FINANCIAL_SERVICES", email: "financeiro@xifinance.com.br", dealName: "Plano Corporate", amount: "7500", paymentMethod: "pm_card_declined_insufficient_funds" },
  { name: "Omicron Services", domain: "omicronservices.com.br", ind: "MANAGEMENT_CONSULTING", email: "contato@omicronservices.com.br", dealName: "Plano Básico", amount: "7500", paymentMethod: "pm_card_declined_insufficient_funds" },
  { name: "Pi Energy", domain: "pienergy.com.br", ind: "OIL_ENERGY", email: "pagamentos@pienergy.com.br", dealName: "Licença Enterprise", amount: "7500", paymentMethod: "pm_card_declined_lost_card" },
  { name: "Rho Tech", domain: "rhotech.com.br", ind: "INFORMATION_TECHNOLOGY_AND_SERVICES", email: "financeiro@rhotech.com.br", dealName: "Plano Básico", amount: "7500", paymentMethod: "pm_card_declined_lost_card" },
];

// --- Main Seed ---
async function seed() {
  console.log("🚀 Starting MASSIVE B2B data injection (Revelvet Persona)...");

  // 1. Wipe HubSpot
  console.log("🧹 Clearing HubSpot Companies...");
  try {
    const hsCompanies = await hsFetch('/companies?limit=100');
    for (const c of hsCompanies.results) {
      await hsFetch(`/companies/${c.id}`, 'DELETE');
      await sleep(100);
    }
    const hsDeals = await hsFetch('/deals?limit=100');
    for (const d of hsDeals.results) {
      await hsFetch(`/deals/${d.id}`, 'DELETE');
      await sleep(100);
    }
  } catch(e) { console.warn("Could not wipe HS completely", e); }

  // 1. Wipe Stripe
  console.log("🧹 Clearing Stripe Customers...");
  try {
    const stripeCustomers = await stripeFetch('/customers?limit=100');
    for (const c of stripeCustomers.data) {
      await stripeFetch(`/customers/${c.id}`, 'DELETE');
      await sleep(100);
    }
  } catch(e) { console.warn("Could not wipe Stripe completely", e); }

  console.log("🌱 Injecting Healthy Companies...");
  for (const c of HEALTHY_COMPANIES) {
    await hsFetch('/companies', 'POST', { properties: { name: c.name, domain: c.domain, industry: c.ind } });
    await sleep(200);
    await hsFetch('/deals', 'POST', { properties: { dealname: c.dealName, amount: c.amount, dealstage: "closedwon" } });
    await sleep(200);
    const cus = await stripeFetch('/customers', 'POST', { name: c.name, email: c.email, description: "Saudável - Pagamento em dia" });
    await sleep(200);
    await stripeFetch('/payment_intents', 'POST', { amount: parseInt(c.amount)*100, currency: "brl", customer: cus.id, description: "Fatura Mensal/Anual", confirm: "true", payment_method: c.paymentMethod, "automatic_payment_methods[enabled]": "true", "automatic_payment_methods[allow_redirects]": "never" });
    await sleep(200);
  }

  console.log("🌱 Injecting Onboarding Companies...");
  for (const c of ONBOARDING_COMPANIES) {
    await hsFetch('/companies', 'POST', { properties: { name: c.name, domain: c.domain, industry: c.ind } });
    await sleep(200);
    await hsFetch('/deals', 'POST', { properties: { dealname: c.dealName, amount: c.amount, dealstage: "presentationscheduled" } });
    await sleep(200);
    const cus = await stripeFetch('/customers', 'POST', { name: c.name, email: c.email, description: "Em Setup/Onboarding" });
    await sleep(200);
    await stripeFetch('/payment_intents', 'POST', { amount: parseInt(c.amount)*100, currency: "brl", customer: cus.id, description: "Taxa de Setup", confirm: "true", payment_method: c.paymentMethod, "automatic_payment_methods[enabled]": "true", "automatic_payment_methods[allow_redirects]": "never" });
    await sleep(200);
  }

  console.log("🌱 Injecting At Risk Companies...");
  for (const c of RISK_COMPANIES) {
    await hsFetch('/companies', 'POST', { properties: { name: c.name, domain: c.domain, industry: c.ind } });
    await sleep(200);
    await hsFetch('/deals', 'POST', { properties: { dealname: c.dealName, amount: c.amount, dealstage: "closedwon" } });
    await sleep(200);
    const cus = await stripeFetch('/customers', 'POST', { name: c.name, email: c.email, description: "Risco de Churn - Pagamento Atrasado" });
    await sleep(200);
    await stripeFetch('/payment_intents', 'POST', { amount: parseInt(c.amount)*100, currency: "brl", customer: cus.id, description: "Fatura Atrasada", confirm: "true", payment_method: c.paymentMethod, "automatic_payment_methods[enabled]": "true", "automatic_payment_methods[allow_redirects]": "never" }).catch(() => {});
    await sleep(200);
  }

  console.log("✅ Massive Seed completed successfully!");
}

seed().catch(console.error);
