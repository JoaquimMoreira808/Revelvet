import { Database } from 'bun:sqlite';
import { initSchema, seedIntegrations, seedAgenda } from './db/schema';
import { executeGenericCall, checkIntegrationStatus } from './engine/executor';
import { handleAgentChat } from './agents/agentRoutes';

// --- Database Init ---
const db = new Database('data.db');
initSchema(db);
seedIntegrations(db);
seedAgenda(db);

// --- Helpers ---
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: corsHeaders() });
}

function errorResponse(message: string, status = 500) {
  return jsonResponse({ error: message }, status);
}

// --- Server ---
const server = Bun.serve({
  port: 3001,
  idleTimeout: 255, // Prevents SSE connection from dropping during long LLM calls
  async fetch(req) {
    const url = new URL(req.url);

    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    // Health
    if (url.pathname === '/api/health') {
      return jsonResponse({ status: 'ok', timestamp: new Date().toISOString() });
    }

    // --- Integration Status ---
    if (url.pathname === '/api/integrations/status') {
      const status = await checkIntegrationStatus(db);
      return jsonResponse(status);
    }

    // --- Generic Entity Routes ---
    // Pattern: GET /api/generic/:entity
    const genericMatch = url.pathname.match(/^\/api\/generic\/(\w+)$/);
    if (genericMatch && req.method === 'GET') {
      const entity = genericMatch[1];
      const result = await executeGenericCall(db, entity);

      if (!result.ok) {
        return errorResponse(result.error || 'Unknown error', 400);
      }

      return jsonResponse({
        data: result.data,
        meta: result.meta,
      });
    }

    // --- Admin: list registered integrations ---
    if (url.pathname === '/api/admin/integrations' && req.method === 'GET') {
      const rows = db.query('SELECT id, name, slug, base_url, auth_type, active, created_at FROM integrations').all();
      return jsonResponse({ integrations: rows });
    }

    // --- Admin: get single integration ---
    const integrationMatch = url.pathname.match(/^\/api\/admin\/integrations\/(\d+)$/);
    if (integrationMatch && req.method === 'GET') {
      const id = integrationMatch[1];
      const integration = db.query('SELECT id, name, slug, base_url, auth_type, active, created_at FROM integrations WHERE id = ?').get(id);
      if (!integration) return errorResponse('Integration not found', 404);
      return jsonResponse(integration);
    }

    // --- Admin: list generic calls ---
    if (url.pathname === '/api/admin/generic-calls' && req.method === 'GET') {
      const rows = db.query('SELECT * FROM generic_calls').all();
      return jsonResponse({ generic_calls: rows });
    }

    // --- Agents: Multi-Agent Chat (SSE) ---
    if (url.pathname === '/api/agents/chat' && req.method === 'GET') {
      return handleAgentChat(req, db);
    }

    // --- Admin: list foreign calls ---
    if (url.pathname === '/api/admin/foreign-calls' && req.method === 'GET') {
      const rows = db.query(`
        SELECT fc.*, i.name as integration_name
        FROM foreign_calls fc
        JOIN integrations i ON fc.integration_id = i.id
      `).all();
      return jsonResponse({ foreign_calls: rows });
    }

    // --- Admin: list mappings ---
    if (url.pathname === '/api/admin/mappings' && req.method === 'GET') {
      const rows = db.query(`
        SELECT cm.*, gc.slug as generic_slug, gc.entity,
               fc.path as foreign_path, fc.method as foreign_method,
               i.name as integration_name
        FROM call_mappings cm
        JOIN generic_calls gc ON cm.generic_call_id = gc.id
        JOIN foreign_calls fc ON cm.foreign_call_id = fc.id
        JOIN integrations i ON fc.integration_id = i.id
      `).all();
      return jsonResponse({ mappings: rows });
    }

    return new Response('Not Found', { status: 404 });
  },
});

console.log(`🚀 Server running at http://localhost:${server.port}`);
