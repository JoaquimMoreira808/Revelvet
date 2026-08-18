/**
 * Response Mapper
 *
 * Applies a response_map_json to normalize raw API responses
 * from any CRM into a generic, standardized format.
 *
 * response_map structure:
 * {
 *   "root": "results",              // path to the array in the response
 *   "item_root": "properties",      // sub-object in each item to extract from
 *   "fields": {
 *     "generic_field": "foreign_field",
 *     "nome": "firstname + ' ' + lastname"   // supports concatenation
 *   }
 * }
 */

export interface ResponseMap {
  root: string;
  item_root?: string;
  fields: Record<string, string>;
}

/**
 * Resolve a field expression from an item.
 * Supports:
 *   - Simple: "email" → item.email
 *   - Concatenation: "firstname + ' ' + lastname" → item.firstname + ' ' + item.lastname
 *   - Math (Division): "amount / 100" → item.amount / 100
 *   - Math (Multiplication): "amount * 100" → item.amount * 100
 *   - Nested dot-path: "address.city" → item.address.city
 */
function resolveField(item: Record<string, unknown>, expression: string): unknown {
  // Check for math division (contains " / ")
  if (expression.includes(' / ')) {
    const parts = expression.split(' / ');
    const val = resolveNestedField(item, parts[0].trim());
    const divisor = parseFloat(parts[1].trim());
    if (typeof val === 'number') return val / divisor;
    if (typeof val === 'string' && !isNaN(parseFloat(val))) return parseFloat(val) / divisor;
    return val;
  }

  // Check for math multiplication (contains " * ")
  if (expression.includes(' * ')) {
    const parts = expression.split(' * ');
    const val = resolveNestedField(item, parts[0].trim());
    const multiplier = parseFloat(parts[1].trim());
    if (typeof val === 'number') return val * multiplier;
    if (typeof val === 'string' && !isNaN(parseFloat(val))) return parseFloat(val) * multiplier;
    return val;
  }
  // Check for concatenation (contains " + ")
  if (expression.includes(' + ')) {
    const parts = expression.split(' + ');
    return parts
      .map(part => {
        const trimmed = part.trim();
        // String literal wrapped in quotes
        if (
          (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
          (trimmed.startsWith('"') && trimmed.endsWith('"'))
        ) {
          return trimmed.slice(1, -1);
        }
        // Field reference
        return resolveNestedField(item, trimmed) ?? '';
      })
      .join('');
  }

  return resolveNestedField(item, expression);
}

/**
 * Resolve a dot-notated path in an object.
 * "address.city" → obj.address.city
 */
function resolveNestedField(obj: Record<string, unknown>, path: string): unknown {
  const keys = path.split('.');
  let current: unknown = obj;
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return null;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

/**
 * Apply a response map to transform raw API data into normalized format.
 *
 * @param rawData - The raw JSON response from the foreign API
 * @param responseMap - The mapping configuration
 * @returns Array of normalized objects
 */
export function applyResponseMap(
  rawData: unknown,
  responseMap: ResponseMap,
): Record<string, unknown>[] {
  if (!rawData || typeof rawData !== 'object') return [];

  // Extract the root array
  const rootData = resolveNestedField(rawData as Record<string, unknown>, responseMap.root);
  if (!Array.isArray(rootData)) return [];

  // Map each item
  return rootData.map(rawItem => {
    // Navigate to item_root if specified
    let item: Record<string, unknown>;
    if (responseMap.item_root) {
      const nested = resolveNestedField(
        rawItem as Record<string, unknown>,
        responseMap.item_root,
      );
      item = (nested && typeof nested === 'object' ? nested : rawItem) as Record<string, unknown>;
    } else {
      item = rawItem as Record<string, unknown>;
    }

    // Apply field mappings
    const normalized: Record<string, unknown> = {};
    for (const [genericKey, foreignExpr] of Object.entries(responseMap.fields)) {
      let resolvedValue = resolveField(item, foreignExpr);
      
      // Auto-cast monetary fields to Number to prevent LLM string concatenation
      if (genericKey === 'amount' || genericKey === 'value') {
        if (typeof resolvedValue === 'string') {
          const parsed = parseFloat(resolvedValue);
          if (!isNaN(parsed)) resolvedValue = parsed;
        }
      }
      
      normalized[genericKey] = resolvedValue;
    }

    return normalized;
  });
}
