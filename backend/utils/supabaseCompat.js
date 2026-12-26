/**
 * Helper utilities to keep PrepWise backend queries resilient against both
 * the original Supabase schema and the expanded migration schema
 * (backend/supabase_migration.sql).
 */

const isMissingColumnError = (error) => {
  if (!error) return false;
  const msg = String(error.message || "");
  const code = String(error.code || "");
  return (
    code === "PGRST204" ||
    code === "42703" ||
    /Could not find the '([^']+)' column/i.test(msg) ||
    /column .* does not exist/i.test(msg)
  );
};

const extractMissingColumn = (error) => {
  const msg = String(error?.message || "");
  const m1 = msg.match(/Could not find the '([^']+)' column/i);
  if (m1) return m1[1];
  const m2 = msg.match(/column (?:[a-z0-9_]+\.)?"?([a-z0-9_]+)"? does not exist/i);
  if (m2) return m2[1];
  return null;
};

/**
 * Execute an insert/update operation factory (payload => supabase query promise).
 * If PostgREST reports a missing column not yet added by supabase_migration.sql,
 * strips that column (only if optional) and retries safely.
 *
 * Optionally pass `cacheKey` (e.g. table name) to remember missing columns
 * briefly (60s TTL) so repeated writes stay single-round-trip while still
 * picking up migrations automatically.
 */
const missingColumnCache = new Map();
const CACHE_TTL_MS = 60 * 1000;

const getCachedMissing = (cacheKey) => {
  if (!cacheKey) return [];
  const entry = missingColumnCache.get(cacheKey);
  if (!entry) return [];
  if (Date.now() > entry.expiresAt) {
    missingColumnCache.delete(cacheKey);
    return [];
  }
  return Array.from(entry.cols);
};

const rememberMissing = (cacheKey, cols) => {
  if (!cacheKey || !cols.length) return;
  const existing = missingColumnCache.get(cacheKey);
  const set = existing && Date.now() <= existing.expiresAt ? existing.cols : new Set();
  for (const c of cols) set.add(c);
  missingColumnCache.set(cacheKey, {
    cols: set,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
};

const writeWithSchemaFallback = async (runQuery, fullPayload, requiredKeys = [], cacheKey = null) => {
  const requiredSet = new Set(requiredKeys);
  const currentPayload = { ...fullPayload };
  const dropped = [];

  for (const col of getCachedMissing(cacheKey)) {
    if (!requiredSet.has(col) && col in currentPayload) {
      delete currentPayload[col];
      dropped.push(col);
    }
  }

  for (let attempt = 0; attempt < 15; attempt++) {
    const result = await runQuery(currentPayload);
    if (!result.error) {
      if (dropped.length > 0) {
        rememberMissing(cacheKey, dropped);
        console.warn(
          `[Supabase schema compat] Saved without optional column(s): ${dropped.join(", ")}. Run backend/supabase_migration.sql in Supabase SQL Editor to enable full metadata.`
        );
      }
      return { ...result, droppedColumns: dropped };
    }

    if (!isMissingColumnError(result.error)) {
      return { ...result, droppedColumns: dropped };
    }

    const col = extractMissingColumn(result.error);
    if (!col || requiredSet.has(col) || !(col in currentPayload)) {
      return { ...result, droppedColumns: dropped };
    }

    delete currentPayload[col];
    dropped.push(col);
  }

  return await runQuery(currentPayload);
};

/**
 * Extract mockTestId from testId generated as `test_<timestamp>_<mockTestId>`.
 */
const extractMockTestId = (testId) => {
  if (!testId || typeof testId !== "string") return null;
  const m = testId.match(/^test_\d+_(.+)$/);
  return m ? m[1] : null;
};

module.exports = {
  isMissingColumnError,
  extractMissingColumn,
  writeWithSchemaFallback,
  extractMockTestId,
};

