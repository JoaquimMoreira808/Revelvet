import { Database } from 'bun:sqlite';
import { applyResponseMap, type ResponseMap } from './mapper';

/**
 * Generic Execution Engine
 *
 * Resolves a generic operation slug → mapping → foreign call → integration,
 * executes the real HTTP request, and normalizes the response.
 */

interface Integration {
  id: number;
  name: string;
  slug: string;
  base_url: string;
  auth_type: string;
  auth_token: string;
  active: number;
}

interface ForeignCall {
  id: number;
  integration_id: number;
  method: string;
  path: string;
  headers_json: string;
  query_params_json: string;
  description: string;
}

interface GenericCall {
  id: number;
  slug: string;
  entity: string;
  operation: string;
  description: string;
}

interface CallMapping {
  id: number;
  generic_call_id: number;
  foreign_call_id: number;
  response_map_json: string;
  active: number;
}

export interface ExecutionResult {
  ok: boolean;
  data: Record<string, unknown>[];
  meta: {
    integration: string;
    foreign_path: string;
    generic_slug: string;
    items_count: number;
  };
  error?: string;
}

/**
 * Execute a generic call by entity name.
 * Resolves the full chain: generic_call → mapping → foreign_call → integration
 */
export async function executeGenericCall(
  db: Database,
  entity: string,
): Promise<ExecutionResult> {
  // 1. Find the generic call for this entity
  const genericCall = db.query<GenericCall, [string]>(
    `SELECT * FROM generic_calls WHERE entity = ? AND operation = 'list'`,
  ).get(entity);

  if (!genericCall) {
    return {
      ok: false,
      data: [],
      meta: { integration: '', foreign_path: '', generic_slug: '', items_count: 0 },
      error: `No generic call registered for entity: ${entity}`,
    };
  }

  // 2. Find the active mapping for this generic call
  const mapping = db.query<CallMapping, [number]>(
    `SELECT * FROM call_mappings WHERE generic_call_id = ? AND active = 1`,
  ).get(genericCall.id);

  if (!mapping) {
    return {
      ok: false,
      data: [],
      meta: { integration: '', foreign_path: '', generic_slug: genericCall.slug, items_count: 0 },
      error: `No active mapping found for: ${genericCall.slug}`,
    };
  }

  // 3. Find the foreign call
  const foreignCall = db.query<ForeignCall, [number]>(
    `SELECT * FROM foreign_calls WHERE id = ?`,
  ).get(mapping.foreign_call_id);

  if (!foreignCall) {
    return {
      ok: false,
      data: [],
      meta: { integration: '', foreign_path: '', generic_slug: genericCall.slug, items_count: 0 },
      error: `Foreign call not found for mapping id: ${mapping.id}`,
    };
  }

  // 4. Find the integration
  const integration = db.query<Integration, [number]>(
    `SELECT * FROM integrations WHERE id = ? AND active = 1`,
  ).get(foreignCall.integration_id);

  if (!integration) {
    return {
      ok: false,
      data: [],
      meta: { integration: '', foreign_path: foreignCall.path, generic_slug: genericCall.slug, items_count: 0 },
      error: `Integration not found or inactive for foreign call: ${foreignCall.description}`,
    };
  }

  // 5. Build the request
  const queryParams = JSON.parse(foreignCall.query_params_json || '{}');
  const customHeaders = JSON.parse(foreignCall.headers_json || '{}');

  const queryString = new URLSearchParams(queryParams).toString();
  const fullUrl = `${integration.base_url}${foreignCall.path}${queryString ? '?' + queryString : ''}`;

  // Build auth headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };

  if (integration.auth_type === 'bearer' && integration.auth_token) {
    headers['Authorization'] = `Bearer ${integration.auth_token}`;
  }

  // 6. Execute the HTTP request
  try {
    const res = await fetch(fullUrl, {
      method: foreignCall.method,
      headers,
    });

    const rawData = await res.json();

    if (!res.ok) {
      return {
        ok: false,
        data: [],
        meta: {
          integration: integration.name,
          foreign_path: foreignCall.path,
          generic_slug: genericCall.slug,
          items_count: 0,
        },
        error: (rawData as any)?.message || `HTTP ${res.status} from ${integration.name}`,
      };
    }

    // 7. Apply response map to normalize the data
    const responseMap: ResponseMap = JSON.parse(mapping.response_map_json);
    const normalizedData = applyResponseMap(rawData, responseMap);

    return {
      ok: true,
      data: normalizedData,
      meta: {
        integration: integration.name,
        foreign_path: foreignCall.path,
        generic_slug: genericCall.slug,
        items_count: normalizedData.length,
      },
    };
  } catch (e: any) {
    return {
      ok: false,
      data: [],
      meta: {
        integration: integration.name,
        foreign_path: foreignCall.path,
        generic_slug: genericCall.slug,
        items_count: 0,
      },
      error: `Network error: ${e.message}`,
    };
  }
}

/**
 * Check status for ALL active integrations, returning an array keyed by slug.
 */
export async function checkAllIntegrationsStatus(
  db: Database,
): Promise<{ slug: string; name: string; connected: boolean }[]> {
  const integrations = db.query<Integration, []>(
    `SELECT * FROM integrations WHERE active = 1`,
  ).all();

  const results = await Promise.all(integrations.map(async (integration) => {
    if (!integration.auth_token) {
      return { slug: integration.slug, name: integration.name, connected: false };
    }
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (integration.auth_type === 'bearer') {
        headers['Authorization'] = `Bearer ${integration.auth_token}`;
      }
      const testCall = db.query<ForeignCall, [number]>(
        `SELECT * FROM foreign_calls WHERE integration_id = ? LIMIT 1`,
      ).get(integration.id);
      if (!testCall) return { slug: integration.slug, name: integration.name, connected: false };

      const queryParams = JSON.parse(testCall.query_params_json || '{}');
      queryParams.limit = '1';
      const qs = new URLSearchParams(queryParams).toString();
      const testUrl = `${integration.base_url}${testCall.path}?${qs}`;
      const res = await fetch(testUrl, { method: 'GET', headers });
      return { slug: integration.slug, name: integration.name, connected: res.ok };
    } catch {
      return { slug: integration.slug, name: integration.name, connected: false };
    }
  }));

  return results;
}

/**
 * Check if the active integration is connected by making a minimal test call.
 */
export async function checkIntegrationStatus(
  db: Database,
): Promise<{ connected: boolean; integration: string; message: string }> {
  const integration = db.query<Integration, []>(
    `SELECT * FROM integrations WHERE active = 1 LIMIT 1`,
  ).get();

  if (!integration) {
    return { connected: false, integration: '', message: 'No active integration configured' };
  }

  if (!integration.auth_token) {
    return { connected: false, integration: integration.name, message: 'No auth token configured' };
  }

  // Try a minimal call to verify connectivity
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (integration.auth_type === 'bearer') {
      headers['Authorization'] = `Bearer ${integration.auth_token}`;
    }

    // Use the first foreign call registered for this integration as a test
    const testCall = db.query<ForeignCall, [number]>(
      `SELECT * FROM foreign_calls WHERE integration_id = ? LIMIT 1`,
    ).get(integration.id);

    if (!testCall) {
      return { connected: false, integration: integration.name, message: 'No API calls registered' };
    }

    const queryParams = JSON.parse(testCall.query_params_json || '{}');
    // Override limit to 1 for speed
    queryParams.limit = '1';
    const qs = new URLSearchParams(queryParams).toString();
    const testUrl = `${integration.base_url}${testCall.path}?${qs}`;

    const res = await fetch(testUrl, { method: 'GET', headers });

    if (res.ok) {
      return { connected: true, integration: integration.name, message: `Connected to ${integration.name}` };
    }

    const data = await res.json();
    return {
      connected: false,
      integration: integration.name,
      message: (data as any)?.message || `HTTP ${res.status}`,
    };
  } catch (e: any) {
    return { connected: false, integration: integration.name, message: e.message };
  }
}
