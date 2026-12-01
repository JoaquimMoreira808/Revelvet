import { Database } from 'bun:sqlite';

export function initSchema(db: Database) {
  // --- Integration providers ---
  db.run(`
    CREATE TABLE IF NOT EXISTS integrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      base_url TEXT NOT NULL,
      auth_type TEXT NOT NULL DEFAULT 'bearer',
      auth_token TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // --- Foreign (real) API calls ---
  db.run(`
    CREATE TABLE IF NOT EXISTS foreign_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      integration_id INTEGER NOT NULL,
      method TEXT NOT NULL DEFAULT 'GET',
      path TEXT NOT NULL,
      headers_json TEXT DEFAULT '{}',
      query_params_json TEXT DEFAULT '{}',
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (integration_id) REFERENCES integrations(id)
    )
  `);

  // --- Generic (normalized) operations ---
  db.run(`
    CREATE TABLE IF NOT EXISTS generic_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      entity TEXT NOT NULL,
      operation TEXT NOT NULL DEFAULT 'list',
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // --- Mapping: generic <-> foreign + response transform ---
  db.run(`
    CREATE TABLE IF NOT EXISTS call_mappings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      generic_call_id INTEGER NOT NULL,
      foreign_call_id INTEGER NOT NULL,
      response_map_json TEXT NOT NULL DEFAULT '{}',
      request_map_json TEXT NOT NULL DEFAULT '{}',
      active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (generic_call_id) REFERENCES generic_calls(id),
      FOREIGN KEY (foreign_call_id) REFERENCES foreign_calls(id)
    )
  `);

  // --- Insights ---
  db.run(`
    CREATE TABLE IF NOT EXISTS insights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // --- Routines (scheduled analysis) ---
  db.run(`
    CREATE TABLE IF NOT EXISTS routines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      prompt TEXT NOT NULL,
      schedule TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      last_run_at DATETIME,
      next_run_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Keep legacy users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Company context for AI agents
  db.run(`
    CREATE TABLE IF NOT EXISTS company_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL DEFAULT '',
      industry TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      main_products TEXT NOT NULL DEFAULT '',
      target_market TEXT NOT NULL DEFAULT '',
      team_size TEXT NOT NULL DEFAULT '',
      annual_revenue TEXT NOT NULL DEFAULT '',
      strategic_goals TEXT NOT NULL DEFAULT '',
      revenue_model TEXT NOT NULL DEFAULT '',
      payment_recurrence TEXT NOT NULL DEFAULT '',
      average_ticket TEXT NOT NULL DEFAULT '',
      about TEXT NOT NULL DEFAULT '',
      pricing_notes TEXT NOT NULL DEFAULT '',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Ensure a single row exists
  db.run(`INSERT OR IGNORE INTO company_profile (id) VALUES (1)`);
}

export function seedIntegrations(db: Database) {
  const HUBSPOT_TOKEN = process.env.HUBSPOT_API_KEY || '';
  const STRIPE_TOKEN = process.env.STRIPE_SECRET_KEY || '';

  // --- 1. HubSpot (CRM) Seed ---
  const hsExisting = db.query('SELECT id FROM integrations WHERE slug = ?').get('hubspot');
  if (!hsExisting) {
    console.log('🌱 Seeding HubSpot CRM integration data...');
    db.run(
      `INSERT INTO integrations (name, slug, base_url, auth_type, auth_token) VALUES (?, ?, ?, ?, ?)`,
      ['HubSpot', 'hubspot', 'https://api.hubapi.com', 'bearer', HUBSPOT_TOKEN],
    );
    const hsId = Number(db.query('SELECT last_insert_rowid() as id').get()!.id);

    const hsForeign = [
      { method: 'GET', path: '/crm/v3/objects/contacts', query_params: { limit: '100', properties: 'firstname,lastname,email,phone,company,createdate', associations: 'company' }, description: 'HubSpot: List Contacts' },
      { method: 'GET', path: '/crm/v3/objects/companies', query_params: { limit: '100', properties: 'name,domain,industry,city,phone,createdate' }, description: 'HubSpot: List Companies' },
      { method: 'GET', path: '/crm/v3/objects/deals', query_params: { limit: '100', properties: 'dealname,dealstage,amount,closedate,pipeline', associations: 'company' }, description: 'HubSpot: List Deals' },
    ];

    const hsForeignIds: number[] = [];
    for (const fc of hsForeign) {
      db.run(
        `INSERT INTO foreign_calls (integration_id, method, path, query_params_json, description) VALUES (?, ?, ?, ?, ?)`,
        [hsId, fc.method, fc.path, JSON.stringify(fc.query_params), fc.description],
      );
      hsForeignIds.push(Number(db.query('SELECT last_insert_rowid() as id').get()!.id));
    }

    const hsGeneric = [
      { slug: 'listar_crm_contatos', entity: 'crm_contacts', operation: 'list', description: 'Listar todos os contatos do CRM' },
      { slug: 'listar_crm_empresas', entity: 'crm_companies', operation: 'list', description: 'Listar todas as empresas do CRM' },
      { slug: 'listar_crm_negocios', entity: 'crm_deals', operation: 'list', description: 'Listar todos os negócios/deals do CRM' },
    ];

    const hsGenericIds: number[] = [];
    for (const gc of hsGeneric) {
      db.run(
        `INSERT INTO generic_calls (slug, entity, operation, description) VALUES (?, ?, ?, ?)`,
        [gc.slug, gc.entity, gc.operation, gc.description],
      );
      hsGenericIds.push(Number(db.query('SELECT last_insert_rowid() as id').get()!.id));
    }

    const hsMaps = [
      { root: 'results', fields: { firstname: 'properties.firstname', lastname: 'properties.lastname', email: 'properties.email', phone: 'properties.phone', company: 'properties.company', createdate: 'properties.createdate', company_id: 'associations.companies.results.0.id' } },
      { root: 'results', fields: { id: 'id', name: 'properties.name', domain: 'properties.domain', industry: 'properties.industry', city: 'properties.city', phone: 'properties.phone', createdate: 'properties.createdate' } },
      { root: 'results', fields: { dealname: 'properties.dealname', dealstage: 'properties.dealstage', amount: 'properties.amount', closedate: 'properties.closedate', pipeline: 'properties.pipeline', company_id: 'associations.companies.results.0.id' } },
    ];

    for (let i = 0; i < hsGenericIds.length; i++) {
      db.run(
        `INSERT INTO call_mappings (generic_call_id, foreign_call_id, response_map_json) VALUES (?, ?, ?)`,
        [hsGenericIds[i], hsForeignIds[i], JSON.stringify(hsMaps[i])],
      );
    }
    console.log('✅ HubSpot CRM seed complete.');
  }

  // --- 2. Stripe (ERP) Seed ---
  const stripeExisting = db.query('SELECT id FROM integrations WHERE slug = ?').get('stripe');
  if (!stripeExisting) {
    console.log('🌱 Seeding Stripe ERP integration data...');
    db.run(
      `INSERT INTO integrations (name, slug, base_url, auth_type, auth_token) VALUES (?, ?, ?, ?, ?)`,
      ['Stripe', 'stripe', 'https://api.stripe.com', 'bearer', STRIPE_TOKEN],
    );
    const stripeId = Number(db.query('SELECT last_insert_rowid() as id').get()!.id);

    const stripeForeign = [
      { method: 'GET', path: '/v1/customers', query_params: { limit: '100' }, description: 'Stripe: List Customers' },
      { method: 'GET', path: '/v1/payment_intents', query_params: { limit: '100' }, description: 'Stripe: List Payments' },
    ];

    const stripeForeignIds: number[] = [];
    for (const fc of stripeForeign) {
      db.run(
        `INSERT INTO foreign_calls (integration_id, method, path, query_params_json, description) VALUES (?, ?, ?, ?, ?)`,
        [stripeId, fc.method, fc.path, JSON.stringify(fc.query_params), fc.description],
      );
      stripeForeignIds.push(Number(db.query('SELECT last_insert_rowid() as id').get()!.id));
    }

    const stripeGeneric = [
      { slug: 'listar_erp_clientes', entity: 'erp_customers', operation: 'list', description: 'Listar clientes do ERP/Billing' },
      { slug: 'listar_erp_pagamentos', entity: 'erp_payments', operation: 'list', description: 'Listar histórico de pagamentos' },
    ];

    const stripeGenericIds: number[] = [];
    for (const gc of stripeGeneric) {
      db.run(
        `INSERT INTO generic_calls (slug, entity, operation, description) VALUES (?, ?, ?, ?)`,
        [gc.slug, gc.entity, gc.operation, gc.description],
      );
      stripeGenericIds.push(Number(db.query('SELECT last_insert_rowid() as id').get()!.id));
    }

    const stripeMaps = [
      { 
        root: 'data', 
        fields: { 
          id: 'id', 
          email: 'email', 
          name: 'name', 
          description: 'description',
          balance: 'balance',
          createdate: 'created'
        } 
      },
      { 
        root: 'data', 
        fields: { 
          id: 'id', 
          amount: 'amount / 100', 
          currency: 'currency', 
          status: 'status',
          description: 'description',
          createdate: 'created',
          customer_id: 'customer'
        } 
      },
    ];

    for (let i = 0; i < stripeGenericIds.length; i++) {
      db.run(
        `INSERT INTO call_mappings (generic_call_id, foreign_call_id, response_map_json) VALUES (?, ?, ?)`,
        [stripeGenericIds[i], stripeForeignIds[i], JSON.stringify(stripeMaps[i])],
      );
    }
    console.log('✅ Stripe ERP seed complete.');
  }
}

export function seedAgenda(db: Database) {
  const CAL_TOKEN = process.env.CAL_API_KEY || '';

  const calExisting = db.query('SELECT id FROM integrations WHERE slug = ?').get('calcom');
  if (!calExisting) {
    console.log('🌱 Seeding Cal.com Agenda integration data...');
    db.run(
      `INSERT INTO integrations (name, slug, base_url, auth_type, auth_token) VALUES (?, ?, ?, ?, ?)`,
      ['Cal.com', 'calcom', 'https://api.cal.com/v2', 'bearer', CAL_TOKEN],
    );
    const calId = Number(db.query('SELECT last_insert_rowid() as id').get()!.id);

    const calForeign = [
      { method: 'GET', path: '/bookings', query_params: {}, description: 'Cal: List Bookings' },
      { method: 'POST', path: '/bookings', query_params: {}, description: 'Cal: Create Booking' },
      { method: 'GET', path: '/bookings/{id}', query_params: {}, description: 'Cal: Get Booking' },
    ];

    const calForeignIds: number[] = [];
    for (const fc of calForeign) {
      db.run(
        `INSERT INTO foreign_calls (integration_id, method, path, query_params_json, description) VALUES (?, ?, ?, ?, ?)`,
        [calId, fc.method, fc.path, JSON.stringify(fc.query_params), fc.description],
      );
      calForeignIds.push(Number(db.query('SELECT last_insert_rowid() as id').get()!.id));
    }

    const calGeneric = [
      { slug: 'listar_agenda_eventos', entity: 'agenda_events', operation: 'list', description: 'Listar eventos/bookings da agenda' },
      { slug: 'criar_agenda_evento', entity: 'agenda_events', operation: 'create', description: 'Criar um novo evento na agenda' },
      { slug: 'obter_agenda_evento', entity: 'agenda_events', operation: 'get', description: 'Buscar evento específico pelo ID' },
    ];

    const calGenericIds: number[] = [];
    for (const gc of calGeneric) {
      db.run(
        `INSERT INTO generic_calls (slug, entity, operation, description) VALUES (?, ?, ?, ?)`,
        [gc.slug, gc.entity, gc.operation, gc.description],
      );
      calGenericIds.push(Number(db.query('SELECT last_insert_rowid() as id').get()!.id));
    }

    const calMaps = [
      // List
      { 
        response_map: { root: 'data', fields: { id: 'id', title: 'title', start_time: 'start', end_time: 'end', status: 'status' } },
        request_map: {}
      },
      // Create
      {
        response_map: { root: 'data', fields: { id: 'id', title: 'title', status: 'status' } },
        request_map: { start: 'start_time', eventTypeId: 'event_type_id', attendee: 'attendee' } 
      },
      // Get
      {
        response_map: { root: 'data', fields: { id: 'id', title: 'title', start_time: 'start', end_time: 'end', status: 'status' } },
        request_map: {}
      }
    ];

    for (let i = 0; i < calGenericIds.length; i++) {
      db.run(
        `INSERT INTO call_mappings (generic_call_id, foreign_call_id, response_map_json, request_map_json) VALUES (?, ?, ?, ?)`,
        [calGenericIds[i], calForeignIds[i], JSON.stringify(calMaps[i].response_map), JSON.stringify(calMaps[i].request_map)],
      );
    }
    console.log('✅ Cal.com Agenda seed complete.');
  }
}
